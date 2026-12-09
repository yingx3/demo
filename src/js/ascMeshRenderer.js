import * as Cesium from 'cesium'

import { CustomPrimitive, generateModelMatrix } from '../../Simulation-extracted/Util.js'
import CommandShader from '../../Simulation-extracted/DebrisFlow/shaders/Command.glsl?raw'
import meshVertexShader from './shaders/ascMesh.vert.glsl?raw'
import meshFragmentShader from './shaders/ascMesh.frag.glsl?raw'
import { parseASC, resampleASCToSize } from '../utils/ascConverter.js'
import { buildAscVolumeModel } from './ascVolumeModel.js'
import { buildAscMeshGeometry } from './ascMeshGeometry.js'
import { applyBilinearCorrection } from './ascTerrainAlignment.js'
import { buildAscMeshTransform } from './ascMeshTransform.js'

export class AscMeshRenderer {
  constructor({ viewer, result, options = {} }) {
    if (!viewer?.scene?.context) {
      throw new Error('Cesium viewer context is required for ASC mesh rendering')
    }
    this.viewer = viewer
    this.result = result
    this.options = options
    this.model = buildAscVolumeModel(result, {
      maxDimension: options.maxDimension || 512,
    })
    this.verticalExaggeration = Math.max(0.1, Number(options.verticalExaggeration) || 1)
    this.threshold = Math.max(0.001, Number(options.threshold) || 0.02)
    this.frameDurationMs = Math.max(80, Number(options.frameDurationMs) || 420)
    this.currentIndex = -1
    this.primitive = null
    this.playing = false
    this.playToken = 0
    this.frameLoadToken = 0
  }

  async load() {
    const [terrainText, firstFrameText] = await Promise.all([
      this.fetchText(this.model.terrainUrl),
      this.fetchText(this.model.frameUrls[0]),
    ])
    this.terrainGrid = parseASC(terrainText)
    await this.alignTerrainToViewer(this.terrainGrid)
    const firstGeometry = await this.buildFrameGeometry(firstFrameText)
    this.createPrimitive(firstGeometry)
    this.currentIndex = 0
    return this
  }

  async fetchText(url) {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`ASC mesh frame load failed (${response.status}): ${url}`)
    }
    return response.text()
  }

  async alignTerrainToViewer(terrainGrid) {
    if (this.options.alignToCesiumTerrain === false || !this.viewer.terrainProvider) return
    const sampleCols = 17
    const sampleRows = 17
    const samples = []
    const sourceHeights = []
    const [west, south, east, north] = this.model.bbox
    for (let r = 0; r < sampleRows; r++) {
      const row = Math.round((r / (sampleRows - 1)) * (terrainGrid.nrows - 1))
      const lat = north - (r / (sampleRows - 1)) * (north - south)
      for (let c = 0; c < sampleCols; c++) {
        const col = Math.round((c / (sampleCols - 1)) * (terrainGrid.ncols - 1))
        const lon = west + (c / (sampleCols - 1)) * (east - west)
        sourceHeights.push(terrainGrid.values[row * terrainGrid.ncols + col])
        samples.push(Cesium.Cartographic.fromDegrees(lon, lat))
      }
    }
    let sampled = []
    try {
      sampled = await Cesium.sampleTerrainMostDetailed(
        this.viewer.terrainProvider,
        samples.map(point => Cesium.Cartographic.clone(point)),
      )
    } catch (error) {
      console.warn('[AscMeshRenderer] Cesium terrain alignment failed:', error)
      return
    }
    const correction = new Float32Array(sampled.length)
    let valid = 0
    for (let i = 0; i < sampled.length; i++) {
      const height = sampled[i]?.height
      if (Number.isFinite(height)) {
        correction[i] = height - sourceHeights[i]
        valid += 1
      }
    }
    if (valid < sampled.length * 0.5) return
    terrainGrid.values = applyBilinearCorrection(
      terrainGrid.values,
      terrainGrid.ncols,
      terrainGrid.nrows,
      correction,
      sampleCols,
      sampleRows,
    )
    let terrainMin = Infinity
    let terrainMax = -Infinity
    for (const value of terrainGrid.values) {
      if (!Number.isFinite(value)) continue
      if (value < terrainMin) terrainMin = value
      if (value > terrainMax) terrainMax = value
    }
    if (Number.isFinite(terrainMin) && Number.isFinite(terrainMax)) {
      this.model.terrainMin = terrainMin
      this.model.terrainMax = terrainMax
      this.model.volumeMin = terrainMin
      this.model.volumeMax = terrainMax + this.model.globalMax
      this.model.verticalSpan = this.model.volumeMax - this.model.volumeMin
    }
  }
  prepareGrid(grid, min, max) {
    const resampled = resampleASCToSize(
      grid.values,
      grid.ncols,
      grid.nrows,
      this.model.width,
      this.model.height,
      false,
    )
    return resampled
  }

  async buildFrameGeometry(frameText) {
    const depthGrid = parseASC(frameText)
    if (
      depthGrid.ncols !== this.terrainGrid.ncols ||
      depthGrid.nrows !== this.terrainGrid.nrows
    ) {
      throw new Error('terrain and flow mesh grids do not match')
    }
    const terrainValues = this.prepareGrid(this.terrainGrid)
    const depthValues = this.prepareGrid(depthGrid)
    const mesh = buildAscMeshGeometry({
      terrain: terrainValues,
      depth: depthValues,
      ncols: this.model.width,
      nrows: this.model.height,
      cellsize: this.model.widthMeters / this.model.width,
      terrainMin: this.model.terrainMin,
      globalMax: this.model.globalMax,
      verticalExaggeration: this.verticalExaggeration,
      threshold: this.threshold,
    })
    if (!mesh.positions.length) return null

    const geometry = new Cesium.Geometry({
      attributes: {
        position: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.FLOAT,
          componentsPerAttribute: 3,
          values: mesh.positions,
        }),
        normal: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.FLOAT,
          componentsPerAttribute: 3,
          values: mesh.normals,
        }),
        depth: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.FLOAT,
          componentsPerAttribute: 1,
          values: mesh.depths,
        }),
      },
      primitiveType: Cesium.PrimitiveType.TRIANGLES,
      boundingSphere: Cesium.BoundingSphere.fromVertices(mesh.positions),
    })
    geometry._meshStats = mesh
    return geometry
  }

  createPrimitive(geometry) {
    const transform = buildAscMeshTransform(
      this.model.centerLon,
      this.model.centerLat,
      this.model.terrainMin,
    )
    const modelMatrix = generateModelMatrix(
      transform.position,
      transform.rotation,
      transform.scale,
    )
    const attributeLocations = geometry
      ? Cesium.GeometryPipeline.createAttributeLocations(geometry)
      : {}
    this.primitive = new CustomPrimitive({
      commandType: 'Draw',
      geometry,
      attributeLocations,
      modelMatrix,
      pass: Cesium.Pass.OPAQUE,
      uniformMap: {
        uOpacity: () => 1.0,
      },
      vertexShaderSource: new Cesium.ShaderSource({
        sources: [meshVertexShader],
      }),
      fragmentShaderSource: new Cesium.ShaderSource({
        sources: [CommandShader, meshFragmentShader],
      }),
      rawRenderState: {
        depthTest: { enabled: true },
        depthMask: true,
        cull: { enabled: false },
      },
    })
    this.primitive.show = !!geometry
    this.viewer.scene.primitives.add(this.primitive)
  }

  applyGeometry(geometry) {
    if (!geometry) {
      if (this.primitive) this.primitive.show = false
      return
    }
    const command = this.primitive?.commandToExecute
    if (command?.vertexArray) {
      const oldVertexArray = command.vertexArray
      this.primitive.geometry = geometry
      this.primitive.attributeLocations = Cesium.GeometryPipeline.createAttributeLocations(geometry)
      this.primitive.setGeometry(this.viewer.scene.context, geometry)
      try { oldVertexArray.destroy() } catch (error) {}
    } else if (this.primitive) {
      this.primitive.geometry = geometry
      this.primitive.attributeLocations = Cesium.GeometryPipeline.createAttributeLocations(geometry)
    }
    if (this.primitive) this.primitive.show = true
  }

  async loadFrame(index) {
    const token = ++this.frameLoadToken
    const text = await this.fetchText(this.model.frameUrls[index])
    if (token !== this.frameLoadToken) return
    const geometry = await this.buildFrameGeometry(text)
    if (token !== this.frameLoadToken) return
    this.applyGeometry(geometry)
    this.currentIndex = index
  }

  async setFrame(index) {
    this.pause()
    const count = this.model.frameUrls.length
    const safeIndex = Math.max(0, Math.min(count - 1, Math.floor(Number(index) || 0)))
    await this.loadFrame(safeIndex)
  }

  play(frameDurationMs = this.frameDurationMs) {
    this.pause()
    this.frameDurationMs = Math.max(80, Number(frameDurationMs) || this.frameDurationMs)
    this.playing = true
    const token = ++this.playToken
    const loop = async () => {
      while (this.playing && token === this.playToken) {
        const nextIndex = (this.currentIndex + 1) % this.model.frameUrls.length
        try {
          await this.loadFrame(nextIndex)
        } catch (error) {
          console.warn('[AscMeshRenderer] frame update failed:', error)
        }
        await new Promise(resolve => setTimeout(resolve, this.frameDurationMs))
      }
    }
    loop()
  }

  pause() {
    this.playing = false
    this.playToken += 1
    this.frameLoadToken += 1
  }

  destroy() {
    this.pause()
    if (this.primitive && this.viewer?.scene?.primitives) {
      try { this.viewer.scene.primitives.remove(this.primitive) } catch (error) {}
    }
    this.primitive = null
  }
}

export default AscMeshRenderer