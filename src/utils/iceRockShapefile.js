import shp from 'shpjs'
import { parseCsv } from './iceRockRiskChain.js'

const rawFile = item => item?.raw || item
const extensionOf = name => {
  const match = String(name || '').match(/\.([^.]+)$/)
  return match ? match[1].toLowerCase() : ''
}
const stemOf = name => String(name || '').replace(/\.[^.]+$/, '')

export async function parseShapefileFiles(inputFiles, label = 'SHP') {
  const files = Array.from(inputFiles || []).map(rawFile).filter(Boolean)
  if (!files.length) throw new Error(`请上传${label}`)

  const zipFiles = files.filter(file => extensionOf(file.name) === 'zip')
  if (zipFiles.length) {
    if (zipFiles.length !== 1 || files.length !== 1) {
      throw new Error(`${label}：ZIP 与其他文件不能混合上传`)
    }
    const parsed = await shp(await zipFiles[0].arrayBuffer())
    if (Array.isArray(parsed)) {
      if (parsed.length !== 1) {
        throw new Error(`${label}：ZIP 中应只包含一个 SHP 图层，当前包含 ${parsed.length} 个`)
      }
      return parsed[0]
    }
    if (!parsed?.features?.length) throw new Error(`${label}：ZIP 中未解析到有效要素`)
    return parsed
  }

  const byExtension = extension => files.filter(file => extensionOf(file.name) === extension)
  const shpFiles = byExtension('shp')
  if (!shpFiles.length) throw new Error(`${label}：缺少 .shp 文件`)
  if (shpFiles.length > 1) {
    throw new Error(`${label}：一次只能上传一个 SHP 图层，当前有 ${shpFiles.length} 个 .shp`)
  }

  const shpFile = shpFiles[0]
  const stem = stemOf(shpFile.name).toLowerCase()
  const companion = extension => {
    const compatible = byExtension(extension)
    return compatible.find(file => stemOf(file.name).toLowerCase() === stem) || (compatible.length === 1 ? compatible[0] : null)
  }
  const dbfFile = companion('dbf')
  if (!dbfFile) throw new Error(`${label}：缺少同名 .dbf 属性表，无法读取要素属性`)

  const prjFile = companion('prj')
  const cpgFile = companion('cpg')
  const [shpBuffer, dbfBuffer, prjText, cpgText] = await Promise.all([
    shpFile.arrayBuffer(),
    dbfFile.arrayBuffer(),
    prjFile ? prjFile.text() : Promise.resolve(''),
    cpgFile ? cpgFile.text() : Promise.resolve(''),
  ])

  const geojson = await shp({
    shp: new Uint8Array(shpBuffer),
    dbf: new Uint8Array(dbfBuffer),
    prj: prjText || undefined,
    cpg: cpgText || undefined,
  })
  if (!geojson?.features?.length) throw new Error(`${label}：未解析到有效要素`)
  return geojson
}

export async function readCsvUpload(inputFiles, label = 'CSV') {
  const files = Array.from(inputFiles || []).map(rawFile).filter(Boolean)
  if (!files.length) throw new Error(`请上传${label}`)
  const csvFiles = files.filter(file => extensionOf(file.name) === 'csv')
  if (!csvFiles.length) throw new Error(`${label}：请上传 .csv 文件`)
  const file = csvFiles[csvFiles.length - 1]
  const rows = parseCsv(await file.text())
  if (!rows.length) throw new Error(`${label}：CSV 中没有有效数据行`)
  return rows
}