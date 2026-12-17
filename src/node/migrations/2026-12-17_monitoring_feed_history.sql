-- 2026-12-17
-- 新增监测设备历史数据表：气象 CHGS01、地震动 5200369、GNSS 四站
-- 仅新增 monitoring_feed_* 表，不修改原有 weather_obs、weatherstation、
-- dzd_device_data、displacement_data 等业务表。
-- 可重复执行。

CREATE TABLE IF NOT EXISTS monitoring_feed_devices (
  device_type varchar(16) NOT NULL CHECK (device_type IN ('weather', 'seismic', 'gnss')),
  device_id varchar(32) NOT NULL,
  name varchar(128),
  longitude double precision,
  latitude double precision,
  height_m double precision,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (device_type, device_id)
);

COMMENT ON TABLE monitoring_feed_devices IS '新接入监测设备注册表：CHGS01、5200369、ZMN01/ZMN03/ZMN31/ZMN32';

CREATE TABLE IF NOT EXISTS monitoring_feed_weather_history (
  station_id varchar(32) NOT NULL,
  obs_time timestamptz NOT NULL,
  temperature_c double precision,
  humidity_pct double precision,
  pressure_hpa double precision,
  light_lux double precision,
  wind_speed_ms double precision,
  wind_direction_deg double precision,
  precipitation_mm double precision,
  rain_total_mm double precision,
  source varchar(32) NOT NULL DEFAULT 'sensecap-chgs01',
  raw jsonb,
  collected_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (station_id, obs_time)
);

CREATE INDEX IF NOT EXISTS idx_monitoring_feed_weather_time
  ON monitoring_feed_weather_history (obs_time DESC);

COMMENT ON TABLE monitoring_feed_weather_history IS '气象 CHGS01 历史观测（约 5 分钟一条）';

CREATE TABLE IF NOT EXISTS monitoring_feed_seismic_telemetry (
  id bigserial PRIMARY KEY,
  device_id varchar(32) NOT NULL,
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
  raw jsonb,
  collected_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (device_id, recorded_at)
);

CREATE INDEX IF NOT EXISTS idx_monitoring_feed_seismic_telemetry_device_time
  ON monitoring_feed_seismic_telemetry (device_id, recorded_at DESC);

COMMENT ON TABLE monitoring_feed_seismic_telemetry IS '地震动设备 5200369 遥测历史（电压/倾角/位置/4G 信号）';

CREATE TABLE IF NOT EXISTS monitoring_feed_seismic_waveforms (
  id bigserial PRIMARY KEY,
  device_id varchar(32) NOT NULL,
  direction varchar(4) NOT NULL CHECK (direction IN ('X', 'Y', 'Z')),
  file_name varchar(255) NOT NULL UNIQUE,
  file_time_utc varchar(32),
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  sample_rate_hz double precision NOT NULL DEFAULT 250,
  point_count integer NOT NULL,
  min_mv double precision,
  max_mv double precision,
  mean_mv double precision,
  rms_mv double precision,
  file_size_bytes bigint,
  file_mtime timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_monitoring_feed_seismic_waveforms_device_time
  ON monitoring_feed_seismic_waveforms (device_id, direction, start_time DESC);

COMMENT ON TABLE monitoring_feed_seismic_waveforms IS '地震动 5200369 波形文件历史元数据';

CREATE TABLE IF NOT EXISTS monitoring_feed_seismic_samples (
  waveform_id bigint NOT NULL REFERENCES monitoring_feed_seismic_waveforms(id) ON DELETE CASCADE,
  sample_index integer NOT NULL,
  sample_time timestamptz NOT NULL,
  voltage_mv double precision NOT NULL,
  PRIMARY KEY (waveform_id, sample_index)
);

CREATE INDEX IF NOT EXISTS idx_monitoring_feed_seismic_samples_time
  ON monitoring_feed_seismic_samples (sample_time);

COMMENT ON TABLE monitoring_feed_seismic_samples IS '地震动 5200369 逐采样点波形历史；数据量较大，可按需启用/清理';

CREATE TABLE IF NOT EXISTS monitoring_feed_gnss_history (
  station_id varchar(32) NOT NULL,
  record_time timestamptz NOT NULL,
  time_gpst varchar(48),
  latitude double precision,
  longitude double precision,
  height_m double precision,
  x double precision,
  y double precision,
  z double precision,
  de_mm double precision,
  dn_mm double precision,
  du_mm double precision,
  horizontal_displacement_mm double precision,
  q integer,
  q_label varchar(16),
  ns integer,
  ratio double precision,
  age double precision,
  sigma_2d_mm double precision,
  sigma_u_mm double precision,
  collected_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (station_id, record_time)
);

CREATE INDEX IF NOT EXISTS idx_monitoring_feed_gnss_station_time
  ON monitoring_feed_gnss_history (station_id, record_time DESC);

COMMENT ON TABLE monitoring_feed_gnss_history IS 'GNSS 四站 ZMN01/ZMN03/ZMN31/ZMN32 位移历史（每历元一行）';
-- 采集同步游标：Node 后台任务用增量读取 JSONL spool 文件，避免重复遍历历史数据
CREATE TABLE IF NOT EXISTS monitoring_feed_ingest_state (
  source_name varchar(64) PRIMARY KEY,
  file_name varchar(255) NOT NULL,
  byte_offset bigint NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE monitoring_feed_ingest_state IS 'monitoring_feed 采集数据增量同步游标（内部运行表）';