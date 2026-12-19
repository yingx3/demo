-- 2026-12-20
-- 地震动设备显示名称统一。可重复执行；不修改设备编号、坐标和历史数据。

UPDATE monitoring_feed_devices
SET name = CASE device_id
             WHEN '5200369' THEN '易贡369站'
             WHEN '5200374' THEN '色东普374站'
             WHEN '5200375' THEN '色东普375站'
             WHEN '5200376' THEN '色东普376站'
             ELSE name
           END,
    updated_at = now()
WHERE device_type = 'seismic'
  AND device_id IN ('5200369', '5200374', '5200375', '5200376');
