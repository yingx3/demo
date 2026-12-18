/**
 * 冰岩崩—滑坡 20 处风险源点的 V-Q 演示预置值。
 *
 * 说明：
 * - vol_m3 / q_m3s 仅用于平台演示，使点位弹窗可以直接展示堵江试算结论；
 * - PT-01～06、PT-12～18 的 vol_m3 优先采用已有参考失稳体积（m³）；
 * - 其余缺少数值参考体积的点位使用演示体积；
 * - 所有 q_m3s 均为演示主河年径流值，后续应替换为正式水文数据；
 * - 人工 V-Q 试算仍可覆盖这里的预置值，且不会修改本文件或原始交付包。
 */
export const ICE_ROCK_VQ_PRESETS = Object.freeze({
  '1': { vol_m3: 1000000, q_m3s: 1200, vol_source: 'reference' },
  '2': { vol_m3: 11000000, q_m3s: 1400, vol_source: 'reference' },
  '3': { vol_m3: 50000000, q_m3s: 1600, vol_source: 'reference' },
  '4': { vol_m3: 139000000, q_m3s: 1800, vol_source: 'reference' },
  '5': { vol_m3: 50000000, q_m3s: 1500, vol_source: 'reference' },
  '6': { vol_m3: 91000000, q_m3s: 1300, vol_source: 'reference' },
  '7': { vol_m3: 1500000, q_m3s: 3000, vol_source: 'demo' },
  '8': { vol_m3: 120000, q_m3s: 400, vol_source: 'demo' },
  '9': { vol_m3: 160000, q_m3s: 400, vol_source: 'demo' },
  '10': { vol_m3: 210000, q_m3s: 400, vol_source: 'demo' },
  '11': { vol_m3: 45000, q_m3s: 400, vol_source: 'demo' },
  '12': { vol_m3: 32288200, q_m3s: 650, vol_source: 'reference' },
  '13': { vol_m3: 36542400, q_m3s: 700, vol_source: 'reference' },
  '14': { vol_m3: 30320500, q_m3s: 600, vol_source: 'reference' },
  '15': { vol_m3: 57620200, q_m3s: 800, vol_source: 'reference' },
  '16': { vol_m3: 55996500, q_m3s: 750, vol_source: 'reference' },
  '17': { vol_m3: 20405300, q_m3s: 550, vol_source: 'reference' },
  '18': { vol_m3: 36852400, q_m3s: 700, vol_source: 'reference' },
  '19': { vol_m3: 600000, q_m3s: 1500, vol_source: 'demo' },
  '20': { vol_m3: 900000, q_m3s: 1800, vol_source: 'demo' },
})