-- 2026-12-19
-- 新增监测设备死数据源：
--   气象 CHGS01、地震动 5200369、GNSS 四站 ZMN01/ZMN03/ZMN31/ZMN32
-- 死数据表与实时表完全隔离；设备数据源开关按设备单独配置，不在前端暴露。
-- 可重复执行，不覆盖已有 source_mode 配置。

CREATE TABLE IF NOT EXISTS monitoring_feed_device_sources (
  device_type varchar(16) NOT NULL CHECK (device_type IN ('weather', 'seismic', 'gnss')),
  device_id varchar(32) NOT NULL,
  source_mode varchar(8) NOT NULL DEFAULT 'live' CHECK (source_mode IN ('live', 'dead')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (device_type, device_id)
);

COMMENT ON TABLE monitoring_feed_device_sources IS '监测设备数据源选择（每设备独立 live/dead 开关，不对前端暴露）';

INSERT INTO monitoring_feed_device_sources (device_type, device_id, source_mode)
VALUES
  ('weather', 'CHGS01', 'dead'),
  ('seismic', '5200369', 'dead'),
  ('gnss', 'ZMN01', 'dead'),
  ('gnss', 'ZMN03', 'dead'),
  ('gnss', 'ZMN31', 'dead'),
  ('gnss', 'ZMN32', 'dead')
ON CONFLICT (device_type, device_id) DO NOTHING;

-- 气象 CHGS01 死数据表
CREATE TABLE IF NOT EXISTS monitoring_feed_dead_weather_chgs01 (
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
  source varchar(32) NOT NULL DEFAULT 'dead',
  raw jsonb,
  collected_at timestamptz NOT NULL DEFAULT now(),
  data_origin varchar(16) NOT NULL DEFAULT 'copied' CHECK (data_origin IN ('copied', 'generated')),
  PRIMARY KEY (station_id, obs_time)
);

COMMENT ON TABLE monitoring_feed_dead_weather_chgs01 IS '气象 CHGS01 死数据历史（旧表快照 + 7 天逻辑补数）';

-- 地震动 5200369 死数据表
CREATE TABLE IF NOT EXISTS monitoring_feed_dead_seismic_5200369_telemetry (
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
  data_origin varchar(16) NOT NULL DEFAULT 'copied' CHECK (data_origin IN ('copied', 'generated')),
  UNIQUE (device_id, recorded_at)
);

CREATE INDEX IF NOT EXISTS idx_mf_dead_seismic_5200369_tel_time
  ON monitoring_feed_dead_seismic_5200369_telemetry (device_id, recorded_at DESC);

COMMENT ON TABLE monitoring_feed_dead_seismic_5200369_telemetry IS '地震动 5200369 死数据遥测（旧表快照 + 7 天逻辑补数）';

CREATE TABLE IF NOT EXISTS monitoring_feed_dead_seismic_5200369_waveforms (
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
  waveform_mv jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  data_origin varchar(16) NOT NULL DEFAULT 'copied' CHECK (data_origin IN ('copied', 'generated'))
);

CREATE INDEX IF NOT EXISTS idx_mf_dead_seismic_5200369_wave_time
  ON monitoring_feed_dead_seismic_5200369_waveforms (device_id, direction, start_time DESC);

COMMENT ON TABLE monitoring_feed_dead_seismic_5200369_waveforms IS '地震动 5200369 死数据波形元数据及数据库内存放模板波形';

CREATE TABLE IF NOT EXISTS monitoring_feed_dead_seismic_5200369_samples (
  waveform_id bigint NOT NULL REFERENCES monitoring_feed_dead_seismic_5200369_waveforms(id) ON DELETE CASCADE,
  sample_index integer NOT NULL,
  sample_time timestamptz NOT NULL,
  voltage_mv double precision NOT NULL,
  PRIMARY KEY (waveform_id, sample_index)
);

CREATE INDEX IF NOT EXISTS idx_mf_dead_seismic_5200369_samples_time
  ON monitoring_feed_dead_seismic_5200369_samples (sample_time);

COMMENT ON TABLE monitoring_feed_dead_seismic_5200369_samples IS '地震动 5200369 死数据逐采样点波形（复制旧表样本数据）';

-- GNSS 四站各自独立的死数据表
DO $$
DECLARE
  station_key text;
  table_name text;
BEGIN
  FOREACH station_key IN ARRAY ARRAY['zmn01', 'zmn03', 'zmn31', 'zmn32']
  LOOP
    table_name := 'monitoring_feed_dead_gnss_' || station_key;
    EXECUTE format(
      'CREATE TABLE IF NOT EXISTS %I (
        station_id varchar(32) NOT NULL,
        record_time timestamptz NOT NULL,
        x double precision NOT NULL,
        y double precision NOT NULL,
        z double precision NOT NULL,
        latitude double precision,
        longitude double precision,
        height_m double precision,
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
        data_origin varchar(16) NOT NULL DEFAULT ''copied'' CHECK (data_origin IN (''copied'', ''generated'')),
        collected_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (station_id, record_time)
      )',
      table_name
    );
    EXECUTE format(
      'COMMENT ON TABLE %I IS ''GNSS %s 死数据历史（原始 ECEF + 元数据固定值 + 7 天补齐）''',
      table_name,
      upper(station_key)
    );
  END LOOP;
END $$;