-- 2026-12-18
-- 三个无真实数据流的模拟地震站：每站一张独立历史表（遥测 + 波形数据）
-- 参考 monitoring_feed_seismic_telemetry / waveforms / samples 和 5200369 历史数据。
-- 不修改 5200369 的数据表和原有 31/32 旧设备表。
-- 可重复执行。

INSERT INTO monitoring_feed_devices (device_type, device_id, name, longitude, latitude, height_m, metadata, active)
VALUES
  (
    'seismic', '5200374', '色东普374站', 94.92959444, 29.77321667, 3149,
    '{"source":"synthetic_history","templateDeviceId":"5200369","historyTable":"monitoring_feed_seismic_history_5200374","directions":["X","Y","Z"],"synthetic":true,"heightSource":"OpenTopoData SRTM30m","heightApprox":true}'::jsonb,
    true
  ),
  (
    'seismic', '5200375', '色东普375站', 94.93275833, 29.76556111, 3059,
    '{"source":"synthetic_history","templateDeviceId":"5200369","historyTable":"monitoring_feed_seismic_history_5200375","directions":["X","Y","Z"],"synthetic":true,"heightSource":"OpenTopoData SRTM30m","heightApprox":true}'::jsonb,
    true
  ),
  (
    'seismic', '5200376', '色东普376站', 94.92926389, 29.76200278, 3089,
    '{"source":"synthetic_history","templateDeviceId":"5200369","historyTable":"monitoring_feed_seismic_history_5200376","directions":["X","Y","Z"],"synthetic":true,"heightSource":"OpenTopoData SRTM30m","heightApprox":true}'::jsonb,
    true
  )
ON CONFLICT (device_type, device_id) DO UPDATE SET
  name = EXCLUDED.name,
  longitude = EXCLUDED.longitude,
  latitude = EXCLUDED.latitude,
  height_m = EXCLUDED.height_m,
  metadata = EXCLUDED.metadata,
  active = EXCLUDED.active,
  updated_at = now();

CREATE TABLE IF NOT EXISTS monitoring_feed_seismic_history_5200374 (
  id bigserial PRIMARY KEY,
  device_id varchar(32) NOT NULL,
  record_type varchar(16) NOT NULL CHECK (record_type IN ('telemetry', 'waveform')),
  recorded_at timestamptz NOT NULL,
  battery_v double precision,
  tilt_deg double precision,
  latitude double precision,
  longitude double precision,
  height_m double precision,
  signal_intensity_dbm double precision,
  sinr_db double precision,
  gps_intensity double precision,
  memory_value double precision,
  charging_status varchar(32),
  charging_value double precision,
  direction varchar(4) NOT NULL DEFAULT '' CHECK (direction IN ('', 'X', 'Y', 'Z')),
  file_name varchar(255),
  file_time_utc varchar(32),
  start_time timestamptz,
  end_time timestamptz,
  sample_rate_hz double precision NOT NULL DEFAULT 250,
  point_count integer NOT NULL DEFAULT 0,
  min_mv double precision,
  max_mv double precision,
  mean_mv double precision,
  rms_mv double precision,
  waveform_mv jsonb,
  raw jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  collected_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (device_id, record_type, recorded_at, direction)
);

CREATE INDEX IF NOT EXISTS idx_mf_seismic_hist_5200374_time
  ON monitoring_feed_seismic_history_5200374 (record_type, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_mf_seismic_hist_5200374_wave
  ON monitoring_feed_seismic_history_5200374 (record_type, direction, start_time DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_mf_seismic_hist_5200374_file
  ON monitoring_feed_seismic_history_5200374 (file_name) WHERE file_name IS NOT NULL;

CREATE TABLE IF NOT EXISTS monitoring_feed_seismic_history_5200375 (
  id bigserial PRIMARY KEY,
  device_id varchar(32) NOT NULL,
  record_type varchar(16) NOT NULL CHECK (record_type IN ('telemetry', 'waveform')),
  recorded_at timestamptz NOT NULL,
  battery_v double precision,
  tilt_deg double precision,
  latitude double precision,
  longitude double precision,
  height_m double precision,
  signal_intensity_dbm double precision,
  sinr_db double precision,
  gps_intensity double precision,
  memory_value double precision,
  charging_status varchar(32),
  charging_value double precision,
  direction varchar(4) NOT NULL DEFAULT '' CHECK (direction IN ('', 'X', 'Y', 'Z')),
  file_name varchar(255),
  file_time_utc varchar(32),
  start_time timestamptz,
  end_time timestamptz,
  sample_rate_hz double precision NOT NULL DEFAULT 250,
  point_count integer NOT NULL DEFAULT 0,
  min_mv double precision,
  max_mv double precision,
  mean_mv double precision,
  rms_mv double precision,
  waveform_mv jsonb,
  raw jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  collected_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (device_id, record_type, recorded_at, direction)
);

CREATE INDEX IF NOT EXISTS idx_mf_seismic_hist_5200375_time
  ON monitoring_feed_seismic_history_5200375 (record_type, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_mf_seismic_hist_5200375_wave
  ON monitoring_feed_seismic_history_5200375 (record_type, direction, start_time DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_mf_seismic_hist_5200375_file
  ON monitoring_feed_seismic_history_5200375 (file_name) WHERE file_name IS NOT NULL;

CREATE TABLE IF NOT EXISTS monitoring_feed_seismic_history_5200376 (
  id bigserial PRIMARY KEY,
  device_id varchar(32) NOT NULL,
  record_type varchar(16) NOT NULL CHECK (record_type IN ('telemetry', 'waveform')),
  recorded_at timestamptz NOT NULL,
  battery_v double precision,
  tilt_deg double precision,
  latitude double precision,
  longitude double precision,
  height_m double precision,
  signal_intensity_dbm double precision,
  sinr_db double precision,
  gps_intensity double precision,
  memory_value double precision,
  charging_status varchar(32),
  charging_value double precision,
  direction varchar(4) NOT NULL DEFAULT '' CHECK (direction IN ('', 'X', 'Y', 'Z')),
  file_name varchar(255),
  file_time_utc varchar(32),
  start_time timestamptz,
  end_time timestamptz,
  sample_rate_hz double precision NOT NULL DEFAULT 250,
  point_count integer NOT NULL DEFAULT 0,
  min_mv double precision,
  max_mv double precision,
  mean_mv double precision,
  rms_mv double precision,
  waveform_mv jsonb,
  raw jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  collected_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (device_id, record_type, recorded_at, direction)
);

CREATE INDEX IF NOT EXISTS idx_mf_seismic_hist_5200376_time
  ON monitoring_feed_seismic_history_5200376 (record_type, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_mf_seismic_hist_5200376_wave
  ON monitoring_feed_seismic_history_5200376 (record_type, direction, start_time DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_mf_seismic_hist_5200376_file
  ON monitoring_feed_seismic_history_5200376 (file_name) WHERE file_name IS NOT NULL;

COMMENT ON TABLE monitoring_feed_seismic_history_5200374 IS '色东普374站（5200374）模拟历史：遥测与 X/Y/Z 波形数组';
COMMENT ON TABLE monitoring_feed_seismic_history_5200375 IS '色东普375站（5200375）模拟历史：遥测与 X/Y/Z 波形数组';
COMMENT ON TABLE monitoring_feed_seismic_history_5200376 IS '色东普376站（5200376）模拟历史：遥测与 X/Y/Z 波形数组';

-- 色东普三站大概高程（SRTM 30m 查询值，用于显示与地图定位）
UPDATE monitoring_feed_seismic_history_5200374 SET height_m = 3149 WHERE height_m IS DISTINCT FROM 3149;
UPDATE monitoring_feed_seismic_history_5200375 SET height_m = 3059 WHERE height_m IS DISTINCT FROM 3059;
UPDATE monitoring_feed_seismic_history_5200376 SET height_m = 3089 WHERE height_m IS DISTINCT FROM 3089;
