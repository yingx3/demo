import * as Cesium from 'cesium'

import { CustomPrimitive, RenderUtil, generateModelMatrix } from '../../Simulation-extracted/Util.js'
import CommandShader from '../../Simulation-extracted/DebrisFlow/shaders/Command.glsl?raw'
import volumeVertexShader from './shaders/ascVolume.vert.glsl?raw'
import volumeFragmentShader from './shaders/ascVolume.frag.glsl?raw'
import paletteShader from './shaders/ascPalette.glsl?raw'
import { parseASC, resampleASCToSize } from '../utils/ascConverter.js'
import { buildAscVolumeModel, normalizeRasterValues } from './ascVolumeModel.js'
import { transformBoundingSphereToWorld } from './ascWorldBoundingSphere.js'
import { mergeTerrainWithSampledGrid } from './ascTerrainAlignment.js'
import { interpolatePaletteInfo, normalizePaletteInfo, resolveFrameTime } from './ascPalettes.js'
import { clampPlaybackFrameIndex } from '../utils/dynamicsPlayback.js'

function assertGridMatches(source, expected, label) {
  if (
    source.ncols !== expected.ncols ||
    source.nrows !== expected.nrows ||
    Math.abs(Number(source.cellsize) - Number(expected.cellsize)) > 1e-6
  ) {
    throw new Error(`${label} grid does not match the ASC result grid`)
  }
}

export class AscVolumeRenderer {
  constructor({ viewer, result, options = {} }) {
    if (!viewer?.scene?.context) {
      throw new Error('Cesium viewer context is required for ASC volume rendering')
    }
    this.viewer = viewer
    this.result = result
    this.options = options
    this.model = null
    this.mode = options.mode === 'surface' ? 'surface' : 'volume'
    this.opacity = Number.isFinite(Number(options.opacity)) ? Number(options.opacity) : 0.86
    this.density = Number.isFinite(Number(options.density)) ? Number(options.density) : 0.12
    this.maxSteps = Math.max(32, Math.min(128, Number(options.maxSteps) || 96))
    this.frameDurationMs = Math.max(60, Number(options.frameDurationMs) || 240)
    this.frameBlend = 0
    this.currentIndex = 0
    this.nextIndex = 0
    this.currentTexture = null
    this.nextTexture = null
    this.terrainTexture = null
    this.primitive = null
    this.playing = false
    this.rafId = 0
    this.playStartedAt = 0
    this.frameLoadGeneration = 0
    this.destroyed = false
    this.onDataUpdate = options.onDataUpdate
    this.paletteProvider = typeof options.paletteProvider === 'function' ? options.paletteProvider : null
    this.activePalette = null
  }

  async load() {
    this.model = buildAscVolumeModel(this.result, {
      maxDimension: this.options.maxDimension || 512,
    })
    const urls = [this.model.terrainUrl, this.model.frameUrls[0], this.model.frameUrls[1] || this.model.frameUrls[0]]
    const [terrainText, firstFrameText, secondFrameText] = await Promise.all(
      urls.map(url => this.fetchText(url)),
    )
    const terrainGrid = parseASC(terrainText)
    await this.alignTerrainToViewer(terrainGrid)
    const firstFrameGrid = parseASC(firstFrameText)
    const secondFrameGrid = parseASC(secondFrameText)
    assertGridMatches(terrainGrid, firstFrameGrid, 'terrain')
    assertGridMatches(secondFrameGrid, firstFrameGrid, 'next flow frame')

    this.terrainTexture = this.createFloatTexture(
      this.normalizeGrid(terrainGrid, this.model.terrainMin, this.model.terrainMax),
    )
    this.currentTexture = this.createFloatTexture(this.normalizeGrid(firstFrameGrid, 0, this.model.globalMax))
    this.nextTexture = this.createFloatTexture(this.normalizeGrid(secondFrameGrid, 0, this.model.globalMax))
    this.currentIndex = 0
    this.nextIndex = this.model.frameUrls.length > 1 ? 1 : 0
    this.updatePalette(0, 0)
    this.buildPrimitive()
    return this
  }

  async fetchText(url) {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`ASC volume frame load failed (${response.status}): ${url}`)
    }
    return response.text()
  }

  async alignTerrainToViewer(terrainGrid) {
    if (this.options.alignToCesiumTerrain === false || !this.viewer.terrainProvider) {
      return
    }
    const sampleCols = Math.max(9, Math.min(65, Number(this.options.terrainSampleCols) || 33))
    const sampleRows = Math.max(9, Math.min(65, Number(this.options.terrainSampleRows) || 33))
    const samples = []
    const [west, south, east, north] = this.model.bbox

    for (let r = 0; r < sampleRows; r++) {
      const lat = north - (r / (sampleRows - 1)) * (north - south)
      for (let c = 0; c < sampleCols; c++) {
        const lon = west + (c / (sampleCols - 1)) * (east - west)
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
      console.warn('[AscVolumeRenderer] Cesium terrain alignment failed:', error)
      return
    }

    const sampledHeights = sampled.map(point => Number(point?.height))
    const valid = sampledHeights.filter(Number.isFinite).length
    if (valid < sampledHeights.length * 0.25) {
      console.warn('[AscVolumeRenderer] Cesium terrain alignment skipped: insufficient samples')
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
  }  normalizeGrid(grid, min, max) {
    const resampled = resampleASCToSize(
      grid.values,
      grid.ncols,
      grid.nrows,
      this.model.width,
      this.model.height,
      false,
    )
    return normalizeRasterValues(resampled, min, max)
  }

  createFloatTexture(data) {
    return RenderUtil.createTexture({
      context: this.viewer.scene.context,
      width: this.model.width,
      height: this.model.height,
      pixelFormat: Cesium.PixelFormat.RED,
      pixelDatatype: Cesium.PixelDatatype.FLOAT,
      sampler: new Cesium.Sampler({
        minificationFilter: Cesium.TextureMinificationFilter.LINEAR,
        magnificationFilter: Cesium.TextureMagnificationFilter.LINEAR,
        wrapS: Cesium.TextureWrap.CLAMP_TO_EDGE,
        wrapT: Cesium.TextureWrap.CLAMP_TO_EDGE,
      }),
      source: { arrayBufferView: data },
      flipY: false,
    })
  }

  buildPrimitive() {
    const model = this.model
    const modelMatrix = generateModelMatrix(
      [model.centerLon, model.centerLat, model.volumeMin + model.verticalSpan / 2],
      [90, 0, 0],
      [model.widthMeters, model.verticalSpan, model.heightMeters],
    )
    const boxGeometry = Cesium.BoxGeometry.fromDimensions({
      vertexFormat: Cesium.VertexFormat.POSITION_AND_ST,
      dimensions: new Cesium.Cartesian3(1, 1, 1),
    })
    const geometry = Cesium.BoxGeometry.createGeometry(boxGeometry)
    const attributeLocations = Cesium.GeometryPipeline.createAttributeLocations(geometry)

    const uniformMap = {
      terrainTexture: () => this.terrainTexture,
      depthCurrentTexture: () => this.currentTexture,
      depthNextTexture: () => this.nextTexture,
      uGridSize: () => new Cesium.Cartesian2(model.width, model.height),
      uTerrainMin: () => model.terrainMin,
      uTerrainMax: () => model.terrainMax,
      uGlobalMax: () => model.globalMax,
      uViewMinHeight: () => model.volumeMin,
      uViewMaxHeight: () => model.volumeMax,
      uVerticalSpan: () => model.verticalSpan,
      uWorldWidth: () => model.widthMeters,
      uWorldHeight: () => model.heightMeters,
      uFrameBlend: () => this.frameBlend,
      uOpacity: () => this.opacity,
      uDensity: () => this.density,
      uMode: () => (this.mode === 'surface' ? 0 : 1),
      uMaxSteps: () => this.maxSteps,
    }
    const fragmentSources = [CommandShader, volumeFragmentShader]
    const defines = []
    if (this.activePalette?.rgb?.length) {
      defines.push('ASC_USE_PALETTE')
      fragmentSources.splice(1, 0, paletteShader)
      this.activePalette.rgb.forEach((color, index) => {
        uniformMap[`uPalette${index}`] = () => new Cesium.Cartesian3(color[0], color[1], color[2])
      })
    }

    this.primitive = new CustomPrimitive({
      commandType: 'Draw',
      geometry,
      attributeLocations,
      modelMatrix,
      boundingVolume: transformBoundingSphereToWorld(geometry.boundingSphere, modelMatrix),
      pass: Cesium.Pass.TRANSLUCENT,
      uniformMap,
      vertexShaderSource: new Cesium.ShaderSource({
        sources: [volumeVertexShader],
      }),
      fragmentShaderSource: new Cesium.ShaderSource({
        sources: fragmentSources,
        ...(defines.length ? { defines } : {}),
      }),
      rawRenderState: {
        depthTest: { enabled: true },
        depthMask: false,
        cull: { enabled: false },
        blending: Cesium.BlendingState.ALPHA_BLEND,
      },
    })

    this.viewer.scene.primitives.add(this.primitive)
  }

  setMode(mode) {
    this.mode = mode === 'volume' ? 'volume' : 'surface'
  }

  setOpacity(opacity) {
    const value = Number(opacity)
    if (Number.isFinite(value)) this.opacity = Math.min(1, Math.max(0, value))
  }

  setDensity(density) {
    const value = Number(density)
    if (Number.isFinite(value)) this.density = Math.max(0.0001, value)
  }

  async setFrame(index) {
    if (!this.model?.frameUrls?.length) return false
    this.pause()
    const count = this.model.frameUrls.length
    const safeIndex = clampPlaybackFrameIndex(index, count)
    const nextIndex = (safeIndex + 1) % count
    const generation = ++this.frameLoadGeneration
    const [currentGrid, nextGrid] = await Promise.all([
      this.fetchText(this.model.frameUrls[safeIndex]),
      this.fetchText(this.model.frameUrls[nextIndex]),
    ])
    if (this.destroyed || generation !== this.frameLoadGeneration) return false
    const current = this.createFloatTexture(this.normalizeGrid(parseASC(currentGrid), 0, this.model.globalMax))
    const next = this.createFloatTexture(this.normalizeGrid(parseASC(nextGrid), 0, this.model.globalMax))
    if (this.destroyed || generation !== this.frameLoadGeneration) {
      current.destroy()
      next.destroy()
      return false
    }
    this.replaceFrameTextures(current, next, safeIndex, nextIndex)
    this.frameBlend = 0
    this.updatePalette(safeIndex, 0)
    this.emitDataUpdate(safeIndex, { playing: false, ended: false })
    return true
  }

  replaceFrameTextures(current, next, currentIndex, nextIndex) {
    const oldCurrent = this.currentTexture
    const oldNext = this.nextTexture
    this.currentTexture = current
    this.nextTexture = next
    this.currentIndex = currentIndex
    this.nextIndex = nextIndex
    if (oldCurrent && oldCurrent !== this.currentTexture) oldCurrent.destroy()
    if (oldNext && oldNext !== this.nextTexture && oldNext !== this.currentTexture) oldNext.destroy()
  }

  async loadNextTexture(index) {
    const generation = ++this.frameLoadGeneration
    const text = await this.fetchText(this.model.frameUrls[index])
    if (this.destroyed || generation !== this.frameLoadGeneration) return
    const texture = this.createFloatTexture(this.normalizeGrid(parseASC(text), 0, this.model.globalMax))
    const previous = this.nextTexture
    this.nextTexture = texture
    this.nextIndex = index
    if (previous && previous !== this.currentTexture && previous !== this.nextTexture) {
      previous.destroy()
    }
  }

  advanceTo(index) {
    this.updatePalette(index, this.frameBlend)
    if (index === this.currentIndex) return
    const previousCurrent = this.currentTexture
    this.currentTexture = this.nextTexture
    this.currentIndex = index
    if (previousCurrent && previousCurrent !== this.currentTexture) previousCurrent.destroy()
    this.nextIndex = index
    const nextIndex = (index + 1) % this.model.frameUrls.length
    this.loadNextTexture(nextIndex).catch(error => {
      console.warn('[AscVolumeRenderer] next frame load failed:', error)
    })
  }

  play(frameDurationMs = this.frameDurationMs) {
    this.pause()
    this.frameDurationMs = Math.max(60, Number(frameDurationMs) || this.frameDurationMs)
    const count = this.model?.frameUrls?.length || 0
    if (!count) return
    const startPosition = Math.max(
      0,
      Math.min(count - 1, this.currentIndex + (Number(this.frameBlend) || 0)),
    )
    if (startPosition >= count - 1) {
      this.playing = false
      this.frameBlend = 0
      this.emitDataUpdate(count - 1, { playing: false, ended: true })
      return
    }
    this.playing = true
    this.playStartedAt = performance.now()
    let lastReportedIndex = -1
    const tick = now => {
      if (!this.playing || !this.model) return
      const position = startPosition + (now - this.playStartedAt) / this.frameDurationMs
      if (position >= count - 1) {
        this.playing = false
        this.rafId = 0
        this.frameBlend = 0
        this.emitDataUpdate(count - 1, { playing: false, ended: true })
        this.setFrame(count - 1).catch(error => {
          console.warn('[AscVolumeRenderer] final frame load failed:', error)
        })
        return
      }
      const index = Math.floor(position)
      this.frameBlend = position - index
      this.advanceTo(index)
      if (index !== lastReportedIndex) {
        lastReportedIndex = index
        this.emitDataUpdate(index, { playing: true, ended: false })
      }
      this.rafId = requestAnimationFrame(tick)
    }
    this.rafId = requestAnimationFrame(tick)
  }

  pause() {
    this.playing = false
    if (this.rafId) {
      cancelAnimationFrame(this.rafId)
      this.rafId = 0
    }
  }

  resolvePalette(index) {
    if (!this.paletteProvider) return null
    const labels = this.model?.frameLabels || []
    const frameFiles = this.model?.frameFiles || []
    const frameTime = resolveFrameTime(labels, index, frameFiles[index])
    const source = this.paletteProvider(frameTime, index, frameFiles[index])
    return normalizePaletteInfo(source, frameTime)
  }

  updatePalette(index, blend) {
    if (!this.paletteProvider || !this.model) {
      this.activePalette = null
      return
    }
    const count = this.model.frameUrls.length
    const nextIndex = count > 1 ? (index + 1) % count : index
    const first = this.resolvePalette(index)
    const second = this.resolvePalette(nextIndex)
    this.activePalette = interpolatePaletteInfo(first, second, blend)
  }

  emitDataUpdate(index, extra = {}) {
    if (!this.onDataUpdate) return
    this.onDataUpdate({
      index,
      frameCount: this.model?.frameUrls?.length || 0,
      frameTime: this.activePalette?.frameTime ?? null,
      palette: this.activePalette,
      playing: this.playing,
      ...extra,
    })
  }

  destroy() {
    this.destroyed = true
    this.frameLoadGeneration += 1
    this.pause()
    if (this.primitive && this.viewer?.scene?.primitives) {
      try {
        this.viewer.scene.primitives.remove(this.primitive)
      } catch (error) {
        console.warn('[AscVolumeRenderer] primitive remove failed:', error)
      }
    }
    this.primitive = null
    for (const texture of [this.terrainTexture, this.currentTexture, this.nextTexture]) {
      try {
        texture?.destroy?.()
      } catch (error) {
        console.warn('[AscVolumeRenderer] texture destroy failed:', error)
      }
    }
    this.terrainTexture = null
    this.currentTexture = null
    this.nextTexture = null
  }
}

export default AscVolumeRenderer
