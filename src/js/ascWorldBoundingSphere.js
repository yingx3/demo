import * as Cesium from 'cesium'

export function transformBoundingSphereToWorld(localBoundingSphere, modelMatrix) {
  return Cesium.BoundingSphere.transform(
    localBoundingSphere,
    modelMatrix,
    new Cesium.BoundingSphere(),
  )
}
