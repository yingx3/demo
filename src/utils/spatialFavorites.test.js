import assert from 'node:assert/strict'

import {
  BUILTIN_SPATIAL_FAVORITES,
  addCustomFavoritePoint,
  parseCustomFavoritePoints,
  removeCustomFavoritePoint,
} from './spatialFavorites.js'

assert.deepEqual(BUILTIN_SPATIAL_FAVORITES.map(point => point.key), ['yigong', 'sedongpu'])
assert.deepEqual(parseCustomFavoritePoints('not-json'), [])
assert.equal(parseCustomFavoritePoints(JSON.stringify([
  { key: 'bad', name: '', lon: 1, lat: 2 },
  { key: 'ok', name: '测试点', lon: 94.6, lat: 29.8 },
])).length, 1)

const added = addCustomFavoritePoint([], { name: '测试点', lon: 94.6, lat: 29.8, key: 'custom_1' })
assert.equal(added.error, undefined)
assert.equal(added.point.builtin, false)
assert.equal(added.points.length, 1)

assert.match(
  addCustomFavoritePoint([], { name: '易贡', lon: 94.6, lat: 29.8, key: 'custom_2' }).error,
  /已存在/,
)
assert.match(
  addCustomFavoritePoint(added.points, { name: '重复坐标', lon: 94.6, lat: 29.8, key: 'custom_3' }).error,
  /坐标/,
)

assert.deepEqual(removeCustomFavoritePoint(added.points, 'custom_1'), [])
assert.deepEqual(removeCustomFavoritePoint(added.points, 'yigong'), added.points)

console.log('PASS: spatial favorite points support validated add/remove and parsing')
