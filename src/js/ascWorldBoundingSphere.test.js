import assert from 'node:assert/strict'
import * as Cesium from 'cesium'

import { transformBoundingSphereToWorld } from './ascWorldBoundingSphere.js'

const localBounds = new Cesium.BoundingSphere(new Cesium.Cartesian3(0, 0, 0), 2)
const translation = Cesium.Matrix4.fromTranslation(new Cesium.Cartesian3(1000, -2000, 3000))
const translatedBounds = transformBoundingSphereToWorld(localBounds, translation)

assert.deepEqual(
  [translatedBounds.center.x, translatedBounds.center.y, translatedBounds.center.z],
  [1000, -2000, 3000],
)
assert.equal(translatedBounds.radius, 2)
assert.deepEqual([localBounds.center.x, localBounds.center.y, localBounds.center.z], [0, 0, 0])

const scale = Cesium.Matrix4.fromScale(new Cesium.Cartesian3(2, 3, 4))
const scaledBounds = transformBoundingSphereToWorld(localBounds, scale)
assert.equal(scaledBounds.radius, 8)

console.log('PASS: ASC bounds are transformed from model space into world space')
