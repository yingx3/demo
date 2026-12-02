import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildSdpAlphaRunPayload,
  buildSdpAlphaSdpParams,
  validateSdpAlphaChainInputs,
} from './sdpAlphaChain.js'

test('builds SDP parameters for the source stage', () => {
  assert.deepEqual(
    buildSdpAlphaSdpParams({ iceContent: '0.35', name: '  色东普全过程  ' }),
    { ice_content: 0.35, name: '色东普全过程' },
  )
})

test('requires z.asc before the full chain can run', () => {
  assert.match(validateSdpAlphaChainInputs({ zFile: null }), /z\.asc/)
  assert.equal(validateSdpAlphaChainInputs({ zFile: { name: 'z.asc' } }), '')
})

test('builds the alpha dynamics run payload', () => {
  assert.deepEqual(buildSdpAlphaRunPayload({
    jobId: 'alpha_job',
    timeStep: 5,
    duration: 300,
    name: '全过程',
    thicknessRatio: 80,
  }), {
    jobId: 'alpha_job',
    timeStep: 5,
    duration: 300,
    name: '全过程',
    sourceThicknessRatio: 80,
  })
})
