import * as Cesium from 'cesium'

import { CustomPrimitive, generateModelMatrix } from '../../Simulation-extracted/Util.js'
import CommandShader from '../../Simulation-extracted/DebrisFlow/shaders/Command.glsl?raw'
import meshVertexShader from './shaders/ascMesh.vert.glsl?raw'
import meshFragmentShader from './shaders/ascMesh.frag.glsl?raw'
import { parseASC, resampleASCToSize } from '../utils/ascConverter.js'
import { buildAscVolumeModel } from './ascVolumeModel.js'
import { buildAscMeshGeometry } from './ascMeshGeometry.js'
import { applySampledTerrainCells, buildWetSampleMask } from './ascTerrainSampling.js'
import { buildAscMeshTransform } from './ascMeshTransform.js'
import { interpolateDepthFrames, resolveAscMeshPlayback } from './ascMeshPlayback.js'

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
    this.verticalExaggeration = Math.max(0.1, Number(options.verticalExaggeration) || 2.5)
    this.threshold = Math.max(0.001, Number(options.threshold) || 0.02)
    this.frameDurationMs = Math.max(80, Number(options.frameDurationMs) || 420)
    this.transitionSteps = Math.max(0, Math.min(2, Number(options.transitionSteps ?? 1)))
    this.onDataUpdate = options.onDataUpdate
    this.terrainGrid = null
    this.frameStates = []
    this.currentIndex = -1
    this.playing = false
    this.playToken = 0
    this.rafId = 0
    this.playStartedAt = 0
  }

  async load() {
    const [terrainText, ...frameTexts] = await Promise.all([
      this.fetchText(this.model.terrainUrl),
      ...this.model.frameUrls.map(url => this.fetchText(url)),
    ])
    this.terrainGrid = parseASC(terrainText)
    const sourceGrids = frameTexts.map(parseASC)
    await this.alignTerrainToViewer(this.terrainGrid, sourceGrids)
    const displayGrids = this.buildTransitionGrids(sourceGrids)
    for (let index = 0; index < displayGrids.length; index++) {
      const geometry = await this.buildFrameGeometry(displayGrids[index])
      const state = geometry ? this.createPrimitive(geometry) : null
      this.frameStates.push(state)
      this.options.onLoadProgress?.(index + 1, displayGrids.length)
    }

    if (!this.frameStates.some(Boolean)) {
      throw new Error('ASC mesh contains no renderable frames')
    }
    this.setFrameVisual(0)
    return this
  }

  buildTransitionGrids(grids) {
    if (!grids.length) return []
    const output = [grids[0]]
    for (let index = 0; index < grids.length; index++) {
      const first = grids[index]
      const second = grids[(index + 1) % grids.length]
      if (this.transitionSteps > 0 && grids.length > 1) {
        for (let step = 1; step <= this.transitionSteps; step++) {
          const ratio = step / (this.transitionSteps + 1)
          output.push({
            ncols: first.ncols,
            nrows: first.nrows,
            values: interpolateDepthFrames(first.values, second.values, ratio),
          })
        }
      }
      if (index < grids.length - 1) output.push(second)
    }
    return output
  }

  async fetchText(url) {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`ASC mesh frame load failed (${response.status}): ${url}`)
    }
    return response.text()
  }

  async alignTerrainToViewer(terrainGrid, sourceGrids) {
    if (this.options.alignToCesiumTerrain === false || !this.viewer.terrainProvider) return
    const padding = Math.max(0, Number(this.options.terrainSamplePaddingCells ?? 3))
    const { mask, indices, count } = buildWetSampleMask(
      sourceGrids.map(grid => grid.values),
      terrainGrid.ncols,
      terrainGrid.nrows,
      this.threshold,
      padding,
    )
    if (!count) return

    const [west, south, east, north] = this.model.bbox
    const cartographics = indices.map(index => {
      const row = Math.floor(index / terrainGrid.ncols)
      const col = index % terrainGrid.ncols
      const lon = west + (col / Math.max(1, terrainGrid.ncols - 1)) * (east - west)
      const lat = north - (row / Math.max(1, terrainGrid.nrows - 1)) * (north - south)
      return Cesium.Cartographic.fromDegrees(lon, lat)
    })

    let sampled = []
    try {
      const provider = this.viewer.terrainProvider
      if (provider.readyPromise) await provider.readyPromise
      const level = Math.max(1, Number(this.options.terrainSampleLevel) || 13)
      sampled = await Cesium.sampleTerrain(provider, level, cartographics)
    } catch (error) {
      console.warn('[AscMeshRenderer] Cesium terrain sampling failed:', error)
      return
    }

    const heights = sampled.map(point => point?.height)
    const applied = applySampledTerrainCells(terrainGrid.values, mask, heights)
    terrainGrid.values = applied.values
    this.terrainSampleInfo = {
      count,
      missing: applied.missing,
      level: Math.max(1, Number(this.options.terrainSampleLevel) || 13),
    }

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
  prepareGrid(grid) {
    return resampleASCToSize(
      grid.values,
      grid.ncols,
      grid.nrows,
      this.model.width,
      this.model.height,
      false,
    )
  }

  async buildFrameGeometry(depthGrid) {
    if (depthGrid.ncols !== this.terrainGrid.ncols || depthGrid.nrows !== this.terrainGrid.nrows) {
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

    return new Cesium.Geometry({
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
  }

  createPrimitive(geometry) {
    const transform = buildAscMeshTransform(
      this.model.centerLon,
      this.model.centerLat,
      this.model.terrainMin,
    )
    const modelMatrix = generateModelMatrix(transform.position, transform.rotation, transform.scale)

    const state = { primitive: null, flowActive: 0, time: 0 }
    const primitive = new CustomPrimitive({
      commandType: 'Draw',
      geometry,
      attributeLocations: Cesium.GeometryPipeline.createAttributeLocations(geometry),
      modelMatrix,
      pass: Cesium.Pass.OPAQUE,
      uniformMap: {
        uOpacity: () => 1.0,
        uTime: () => state.time,
        uFlowActive: () => state.flowActive,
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

    primitive.show = false
    state.primitive = primitive
    this.viewer.scene.primitives.add(primitive)
    return state
  }

  setFrameVisual(index) {
    for (let frameIndex = 0; frameIndex < this.frameStates.length; frameIndex++) {
      const state = this.frameStates[frameIndex]
      if (state) state.primitive.show = frameIndex === index
    }
    this.currentIndex = index
  }

  setAmbientFlow(index, ambientTimeMs) {
    for (let frameIndex = 0; frameIndex < this.frameStates.length; frameIndex++) {
      const state = this.frameStates[frameIndex]
      if (!state) continue
      state.flowActive = frameIndex === index ? 1 : 0
      state.time = frameIndex === index ? Math.max(0, ambientTimeMs) / 1000 : 0
    }
  }

  setFrame(index) {
    this.pause()
    const count = this.frameStates.length
    const safeIndex = Math.max(0, Math.min(count - 1, Math.floor(Number(index) || 0)))
    this.setFrameVisual(safeIndex)
    if (safeIndex === count - 1) this.setAmbientFlow(safeIndex, 0)
    else this.setAmbientFlow(-1, 0)
    this.onDataUpdate?.({ index: safeIndex, frameCount: count })
  }

  play(frameDurationMs = this.frameDurationMs) {
    this.pause()
    this.frameDurationMs = Math.max(80, Number(frameDurationMs) || this.frameDurationMs)
    this.playing = true
    this.playStartedAt = performance.now()
    const token = ++this.playToken
    const effectiveFrameDuration = this.frameDurationMs / (this.transitionSteps + 1)
    const tick = now => {
      if (!this.playing || token !== this.playToken) return
      const frame = resolveAscMeshPlayback(
        now - this.playStartedAt,
        this.frameStates.length,
        effectiveFrameDuration,
      )
      this.setFrameVisual(frame.currentIndex)
      if (frame.finished) this.setAmbientFlow(frame.currentIndex, frame.ambientTime)
      else this.setAmbientFlow(-1, 0)
      this.onDataUpdate?.({ index: frame.currentIndex, frameCount: this.frameStates.length })
      this.rafId = requestAnimationFrame(tick)
    }
    this.rafId = requestAnimationFrame(tick)
  }

  pause() {
    this.playing = false
    this.playToken += 1
    if (this.rafId) {
      cancelAnimationFrame(this.rafId)
      this.rafId = 0
    }
  }

  destroy() {
    this.pause()
    for (const state of this.frameStates) {
      if (!state?.primitive) continue
      try {
        this.viewer.scene.primitives.remove(state.primitive)
      } catch (error) {}
    }
    this.frameStates = []
  }
}

export default AscMeshRenderer