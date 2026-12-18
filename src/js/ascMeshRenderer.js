import * as Cesium from 'cesium'

import { CustomPrimitive, generateModelMatrix } from '../../Simulation-extracted/Util.js'
import CommandShader from '../../Simulation-extracted/DebrisFlow/shaders/Command.glsl?raw'
import meshVertexShader from './shaders/ascMesh.vert.glsl?raw'
import meshFragmentShader from './shaders/ascMesh.frag.glsl?raw'
import paletteShader from './shaders/ascPalette.glsl?raw'
import { parseASC, resampleASCToSize } from '../utils/ascConverter.js'
import { buildAscVolumeModel } from './ascVolumeModel.js'
import { buildAscMeshGeometry } from './ascMeshGeometry.js'
import { buildAscMeshTransform } from './ascMeshTransform.js'
import { transformBoundingSphereToWorld } from './ascWorldBoundingSphere.js'
import { mergeTerrainWithSampledGrid } from './ascTerrainAlignment.js'
import { interpolateDepthFrames } from './ascMeshPlayback.js'
import {
  clampPlaybackFrameIndex,
  displayToLogicalFrame,
  logicalToDisplayFrame,
  playbackEndDisplayIndex,
  resolvePlaybackDisplayStep,
} from '../utils/dynamicsPlayback.js'
import { interpolatePaletteInfo, normalizePaletteInfo, resolveFrameTime } from './ascPalettes.js'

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
    this.paletteProvider = typeof options.paletteProvider === 'function' ? options.paletteProvider : null
    this.frameLabels = this.model.frameLabels || []
    this.framePaletteInfos = []
    this.terrainGrid = null
    this.preparedTerrainGrid = null
    this.frameStates = []
    this.currentIndex = -1
    this.playing = false
    this.playToken = 0
    this.rafId = 0
    this.playStartedAt = 0
    this.destroyed = false
  }

  get logicalFrameCount() {
    return this.model?.frameUrls?.length || 0
  }

  logicalToDisplayIndex(index) {
    return logicalToDisplayFrame(index, this.logicalFrameCount, this.transitionSteps)
  }

  displayToLogicalIndex(displayIndex) {
    return displayToLogicalFrame(displayIndex, this.logicalFrameCount, this.transitionSteps)
  }

  async load() {
    const [terrainText, ...frameTexts] = await Promise.all([
      this.fetchText(this.model.terrainUrl),
      ...this.model.frameUrls.map(url => this.fetchText(url)),
    ])
    this.preparedTerrainGrid = null
    this.terrainGrid = parseASC(terrainText)
    const sourceGrids = frameTexts.map(parseASC)
    await this.alignTerrainToViewer(this.terrainGrid)
    const displayGrids = this.buildTransitionGrids(sourceGrids)
    for (let index = 0; index < displayGrids.length; index++) {
      const geometry = await this.buildFrameGeometry(displayGrids[index])
      const palette = displayGrids[index].palette || null
      this.framePaletteInfos.push(palette)
      const state = geometry ? this.createPrimitive(geometry, palette) : null
      this.frameStates.push(state)
      this.options.onLoadProgress?.(index + 1, displayGrids.length)
    }

    if (!this.frameStates.some(Boolean)) {
      throw new Error('ASC mesh contains no renderable frames')
    }
    this.setFrameVisual(0)
    return this
  }

  /** 首帧优先：先显示第 1 帧，再按顺序后台准备其余帧和过渡帧。 */
  async loadProgressive({ onFirstFrame, onProgress } = {}) {
    if (this.destroyed) return this
    const logicalCount = this.logicalFrameCount
    if (!logicalCount) throw new Error('ASC mesh contains no renderable frames')
    const transitionSteps = Math.max(0, Number(this.transitionSteps) || 0)
    const displayCount = logicalCount + Math.max(0, logicalCount - 1) * transitionSteps
    this.frameStates = new Array(displayCount).fill(null)
    this.framePaletteInfos = new Array(displayCount).fill(null)

    const paletteCache = new Array(logicalCount)
    const getPalette = index => {
      if (!(index in paletteCache)) paletteCache[index] = this.resolvePalette(index)
      return paletteCache[index]
    }
    const report = payload => {
      onProgress?.({
        logicalTotal: logicalCount,
        displayTotal: displayCount,
        ...payload,
      })
    }
    const buildDisplayState = async (grid, frameIndex, displayIndex, palette) => {
      if (this.destroyed) return null
      const decorated = this.decorateFrame(grid, frameIndex, palette)
      this.framePaletteInfos[displayIndex] = decorated.palette || null
      const geometry = await this.buildFrameGeometry(decorated)
      if (this.destroyed) return null
      const state = geometry ? this.createPrimitive(geometry, decorated.palette) : null
      this.frameStates[displayIndex] = state
      return state
    }

    const [terrainText, firstFrameText] = await Promise.all([
      this.fetchText(this.model.terrainUrl),
      this.fetchText(this.model.frameUrls[0]),
    ])
    if (this.destroyed) return this
    this.preparedTerrainGrid = null
    this.terrainGrid = parseASC(terrainText)
    await this.alignTerrainToViewer(this.terrainGrid)
    if (this.destroyed) return this

    let previousGrid = parseASC(firstFrameText)
    const firstPalette = getPalette(0)
    const firstState = await buildDisplayState(previousGrid, 0, 0, firstPalette)
    if (this.destroyed) return this
    if (firstState) {
      this.setFrameVisual(0)
      onFirstFrame?.({
        logicalIndex: 0,
        displayIndex: 0,
        frameCount: logicalCount,
        displayFrameCount: displayCount,
        palette: firstPalette,
      })
    }
    report({
      phase: firstState ? 'first-frame' : 'frames',
      logicalLoaded: 1,
      displayBuilt: firstState ? 1 : 0,
      index: 0,
      displayIndex: 0,
    })

    const pending = new Map()
    let nextFetch = 1
    const concurrency = Math.max(1, Math.min(3, logicalCount - 1))
    const schedule = () => {
      while (nextFetch < logicalCount && pending.size < concurrency) {
        const index = nextFetch
        nextFetch += 1
        pending.set(
          index,
          this.fetchText(this.model.frameUrls[index]).then(
            text => ({ ok: true, text }),
            error => ({ ok: false, error }),
          ),
        )
      }
    }
    schedule()

    for (let frameIndex = 1; frameIndex < logicalCount; frameIndex += 1) {
      const fetched = await pending.get(frameIndex)
      pending.delete(frameIndex)
      schedule()
      if (this.destroyed) return this
      if (!fetched?.ok) {
        throw fetched?.error || new Error(`ASC mesh frame load failed: ${this.model.frameUrls[frameIndex]}`)
      }
      const currentGrid = parseASC(fetched.text)
      const previousPalette = getPalette(frameIndex - 1)
      const currentPalette = getPalette(frameIndex)

      if (transitionSteps > 0) {
        for (let step = 1; step <= transitionSteps; step += 1) {
          if (this.destroyed) return this
          const ratio = step / (transitionSteps + 1)
          const displayIndex = (frameIndex - 1) * (transitionSteps + 1) + step
          const interpolated = {
            ncols: previousGrid.ncols,
            nrows: previousGrid.nrows,
            values: interpolateDepthFrames(
              previousGrid.values,
              currentGrid.values,
              ratio,
            ),
          }
          const palette = interpolatePaletteInfo(previousPalette, currentPalette, ratio)
          await buildDisplayState(interpolated, frameIndex - 1, displayIndex, palette)
        }
      }
      if (this.destroyed) return this
      const displayIndex = frameIndex * (transitionSteps + 1)
      await buildDisplayState(currentGrid, frameIndex, displayIndex, currentPalette)
      previousGrid = currentGrid
      report({
        phase: 'frames',
        logicalLoaded: frameIndex + 1,
        displayBuilt: displayIndex + 1,
        index: frameIndex,
        displayIndex,
      })
    }

    if (this.destroyed) return this
    if (!this.frameStates.some(Boolean)) {
      throw new Error('ASC mesh contains no renderable frames')
    }
    return this
  }

  buildTransitionGrids(grids) {
    if (!grids.length) return []
    const output = [this.decorateFrame(grids[0], 0)]
    for (let index = 0; index < grids.length - 1; index++) {
      const first = grids[index]
      const second = grids[index + 1]
      const firstPalette = this.resolvePalette(index)
      const secondIndex = index + 1
      const secondPalette = this.resolvePalette(secondIndex)
      if (this.transitionSteps > 0) {
        for (let step = 1; step <= this.transitionSteps; step++) {
          const ratio = step / (this.transitionSteps + 1)
          output.push(this.decorateFrame({
            ncols: first.ncols,
            nrows: first.nrows,
            values: interpolateDepthFrames(first.values, second.values, ratio),
          }, index, interpolatePaletteInfo(firstPalette, secondPalette, ratio)))
        }
      }
      output.push(this.decorateFrame(second, secondIndex, secondPalette))
    }
    return output
  }

  decorateFrame(grid, index, palette = this.resolvePalette(index)) {
    return {
      ...grid,
      frameTime: resolveFrameTime(this.frameLabels, index, this.model.frameFiles[index]),
      palette,
    }
  }

  resolvePalette(index) {
    if (!this.paletteProvider) return null
    const frameTime = resolveFrameTime(this.frameLabels, index, this.model.frameFiles[index])
    const source = this.paletteProvider(frameTime, index, this.model.frameFiles[index])
    if (!source) return null
    return normalizePaletteInfo(source, frameTime)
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
    const sampleCols = Math.max(9, Math.min(65, Number(this.options.terrainSampleCols) || 33))
    const sampleRows = Math.max(9, Math.min(65, Number(this.options.terrainSampleRows) || 33))
    const [west, south, east, north] = this.model.bbox
    const samples = []

    for (let row = 0; row < sampleRows; row++) {
      const lat = north - (row / (sampleRows - 1)) * (north - south)
      for (let col = 0; col < sampleCols; col++) {
        const lon = west + (col / (sampleCols - 1)) * (east - west)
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
      console.warn('[AscMeshRenderer] Cesium terrain sampling failed:', error)
      return
    }

    if (this.destroyed) return
    const sampledHeights = sampled.map(point => Number(point?.height))
    const valid = sampledHeights.filter(Number.isFinite).length
    if (valid < sampledHeights.length * 0.25) {
      console.warn('[AscMeshRenderer] Cesium terrain alignment skipped: insufficient samples')
      return
    }

    terrainGrid.values = mergeTerrainWithSampledGrid(
      terrainGrid.values,
      terrainGrid.ncols,
      terrainGrid.nrows,
      sampledHeights,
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
  }  prepareGrid(grid) {
    return resampleASCToSize(
      grid.values,
      grid.ncols,
      grid.nrows,
      this.model.width,
      this.model.height,
      false,
    )
  }

  getPreparedTerrainGrid() {
    if (!this.preparedTerrainGrid) {
      this.preparedTerrainGrid = this.prepareGrid(this.terrainGrid)
    }
    return this.preparedTerrainGrid
  }

  async buildFrameGeometry(depthGrid) {
    if (depthGrid.ncols !== this.terrainGrid.ncols || depthGrid.nrows !== this.terrainGrid.nrows) {
      throw new Error('terrain and flow mesh grids do not match')
    }
    const terrainValues = this.getPreparedTerrainGrid()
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
      minWetCells: Math.max(1, Number(this.options.minWetCells) || 4),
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

  createPrimitive(geometry, palette = null) {
    const transform = buildAscMeshTransform(
      this.model.centerLon,
      this.model.centerLat,
      this.model.terrainMin,
    )
    const modelMatrix = generateModelMatrix(transform.position, transform.rotation, transform.scale)

    const uniformMap = {
      uOpacity: () => 1.0,
    }
    const fragmentSources = [CommandShader, meshFragmentShader]
    const defines = []
    if (palette?.rgb?.length) {
      defines.push('ASC_USE_PALETTE')
      fragmentSources.splice(1, 0, paletteShader)
      palette.rgb.forEach((color, index) => {
        uniformMap[`uPalette${index}`] = () => new Cesium.Cartesian3(color[0], color[1], color[2])
      })
    }

    const primitive = new CustomPrimitive({
      commandType: 'Draw',
      geometry,
      attributeLocations: Cesium.GeometryPipeline.createAttributeLocations(geometry),
      modelMatrix,
      pass: Cesium.Pass.TRANSLUCENT,
      boundingVolume: transformBoundingSphereToWorld(geometry.boundingSphere, modelMatrix),
      uniformMap,
      vertexShaderSource: new Cesium.ShaderSource({
        sources: [meshVertexShader],
      }),
      fragmentShaderSource: new Cesium.ShaderSource({
        sources: fragmentSources,
        ...(defines.length ? { defines } : {}),
      }),
      rawRenderState: {
        depthTest: { enabled: true },
        depthMask: false,
        cull: { enabled: false },
      },
    })

    primitive.show = false
    this.viewer.scene.primitives.add(primitive)
    return primitive
  }

  setFrameVisual(index) {
    for (let frameIndex = 0; frameIndex < this.frameStates.length; frameIndex++) {
      const primitive = this.frameStates[frameIndex]
      if (primitive) primitive.show = frameIndex === index
    }
    this.currentIndex = index
  }

  setFrame(index) {
    this.pause()
    const logicalIndex = clampPlaybackFrameIndex(index, this.logicalFrameCount)
    const displayIndex = this.logicalToDisplayIndex(logicalIndex)
    this.setFrameVisual(displayIndex)
    this.emitDataUpdate(logicalIndex, displayIndex, { playing: false, ended: false })
    return logicalIndex
  }

  play(frameDurationMs = this.frameDurationMs) {
    this.pause()
    this.frameDurationMs = Math.max(80, Number(frameDurationMs) || this.frameDurationMs)
    const logicalCount = this.logicalFrameCount
    if (!logicalCount) return

    const maxDisplayIndex = playbackEndDisplayIndex(logicalCount, this.transitionSteps)
    const startDisplayIndex = Math.max(
      0,
      Math.min(maxDisplayIndex, this.currentIndex < 0 ? 0 : this.currentIndex),
    )

    if (startDisplayIndex >= maxDisplayIndex) {
      this.setFrameVisual(maxDisplayIndex)
      this.playing = false
      this.emitDataUpdate(
        displayToLogicalFrame(maxDisplayIndex, logicalCount, this.transitionSteps),
        maxDisplayIndex,
        { playing: false, ended: true },
      )
      return
    }

    this.playing = true
    this.playStartedAt = performance.now()
    const token = ++this.playToken
    const effectiveFrameDuration = this.frameDurationMs / (this.transitionSteps + 1)
    let lastReportedDisplayIndex = -1
    const tick = now => {
      if (!this.playing || token !== this.playToken) return
      const step = resolvePlaybackDisplayStep(
        now - this.playStartedAt,
        startDisplayIndex,
        maxDisplayIndex,
        effectiveFrameDuration,
      )
      if (step.displayIndex !== lastReportedDisplayIndex) {
        lastReportedDisplayIndex = step.displayIndex
        this.setFrameVisual(step.displayIndex)
        const logicalIndex = displayToLogicalFrame(
          step.displayIndex,
          logicalCount,
          this.transitionSteps,
        )
        this.emitDataUpdate(logicalIndex, step.displayIndex, {
          playing: !step.ended,
          ended: step.ended,
        })
      }
      if (step.ended) {
        this.playing = false
        this.rafId = 0
        return
      }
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

  emitDataUpdate(index, displayIndex = this.logicalToDisplayIndex(index), extra = {}) {
    const logicalCount = this.logicalFrameCount
    const safeLogicalIndex = clampPlaybackFrameIndex(index, logicalCount)
    const safeDisplayIndex = Math.max(
      0,
      Math.min(this.frameStates.length - 1, Math.floor(Number(displayIndex) || 0)),
    )
    const palette = this.framePaletteInfos[safeDisplayIndex] || null
    this.onDataUpdate?.({
      index: safeLogicalIndex,
      displayIndex: safeDisplayIndex,
      frameCount: logicalCount,
      frameTime: palette?.frameTime ?? null,
      palette,
      playing: this.playing,
      ...extra,
    })
  }

  destroy() {
    this.destroyed = true
    this.pause()
    for (const primitive of this.frameStates) {
      if (!primitive) continue
      try {
        this.viewer.scene.primitives.remove(primitive)
      } catch (error) {}
    }
    this.frameStates = []
    this.framePaletteInfos = []
    this.terrainGrid = null
    this.preparedTerrainGrid = null
  }
}

export default AscMeshRenderer
