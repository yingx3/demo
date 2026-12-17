// 本文件由 backend/scripts/generate_ice_rock_risk_metadata.py 根据交付包 CSV 生成，请勿手工修改。
export const ICE_ROCK_RASTER_METADATA = {
  "glacier_velocity_2017_2018_ma": {
    "title": "冰川表面流速 (2017–2018)",
    "unit": "m/a",
    "min": 0.017,
    "max": 1878.08,
    "nodata": -3.4028230607370965e+38,
    "description": "Millan(2022) 50 m 冰川表面流速，步骤三核心判识输入（阈值 0.6006 m/a）",
    "source": "原始文件：Glacier1.tif；坐标系：EPSG:32646 → EPSG:4326"
  },
  "spi": {
    "title": "河流功率指数 (SPI)",
    "unit": "无量纲",
    "min": -3.8531,
    "max": 19.7742,
    "nodata": -3.4028234663852886e+38,
    "description": "30 m 地形水文侵蚀动力因子，步骤二崩滑易发性输入",
    "source": "原始文件：SPI.tif；坐标系：EPSG:32646 → EPSG:4326"
  },
  "terrain_roughness": {
    "title": "地形粗糙度",
    "unit": "无量纲",
    "min": 1.0,
    "max": 34.1245,
    "nodata": -3.4028234663852886e+38,
    "description": "30 m 地表起伏粗糙度，步骤二崩滑易发性输入",
    "source": "原始文件：地形粗糙度.tif；坐标系：EPSG:32646 → EPSG:4326"
  },
  "relief_amplitude": {
    "title": "地形起伏度",
    "unit": "m",
    "min": 0.0,
    "max": 2937.9417,
    "nodata": -3.4028234663852886e+38,
    "description": "30 m 局部高程起伏度，步骤二崩滑易发性输入",
    "source": "原始文件：地形起伏度.tif；坐标系：EPSG:32646 → EPSG:4326"
  },
  "dissection_depth": {
    "title": "地表切割深度",
    "unit": "m",
    "min": 0.0,
    "max": 3023.7937,
    "nodata": -3.4028234663852886e+38,
    "description": "30 m 沟谷下切深度，步骤二崩滑易发性输入",
    "source": "原始文件：地表切割深度.tif；坐标系：EPSG:32646 → EPSG:4326"
  },
  "elev_cv": {
    "title": "高程变异系数",
    "unit": "无量纲",
    "min": 0.0,
    "max": 0.2133,
    "nodata": -3.4028234663852886e+38,
    "description": "30 m 高程空间变异系数，步骤二崩滑易发性输入",
    "source": "原始文件：高程变异系数.tif；坐标系：EPSG:32646 → EPSG:4326"
  },
  "local_relief": {
    "title": "相对高差",
    "unit": "m",
    "min": 0.0,
    "max": 3750.0,
    "nodata": 65535.0,
    "description": "区域相对高差因子，步骤二完整因子模型输入",
    "source": "原始文件：高差.tif；坐标系：EPSG:4326 → EPSG:4326"
  },
  "uplift_zone_code": {
    "title": "构造隆升块编码",
    "unit": "编码",
    "min": 1.0,
    "max": 2.0,
    "nodata": 0.0,
    "description": "构造隆升分区离散编码（1=弱/非隆升区，2=强隆升区），最邻近重采样保真",
    "source": "原始文件：隆升块tif1.tif；坐标系：EPSG:32646 → EPSG:4326",
    "categories": {
      "1": "弱/非隆升区",
      "2": "强隆升区"
    }
  },
  "human_influence_hii": {
    "title": "人类影响指数 (HII)",
    "unit": "指数",
    "min": 0.0,
    "max": 20.0,
    "nodata": -128.0,
    "description": "原投影为 EPSG:4008(Clarke 1866)，已规范重投影为 EPSG:4326；取值范围 0–20",
    "source": "原始文件：人类影响因子-HII.tif；坐标系：EPSG:4008 → EPSG:4326"
  },
  "slope_landslide_susc_3lvl": {
    "title": "斜坡单元滑坡易发性（3级）",
    "unit": "等级",
    "min": 1,
    "max": 3,
    "nodata": 0,
    "description": "基于 10,604 个斜坡单元生成的滑坡易发性三级栅格：1=低易发，2=中易发，3=高易发；0 为 NoData。",
    "categories": {
      "1": "低易发",
      "2": "中易发",
      "3": "高易发"
    }
  },
  "ice_rock_avalanche_zones_code": {
    "title": "冰岩崩风险区编码栅格",
    "unit": "编码",
    "min": 0,
    "max": 4,
    "nodata": 255,
    "description": "冰岩崩风险区判定编码：0=未入选，1=自动筛选(92)，2=历史补入(7)，3=自动且历史重合(2)，4=高易发有冰缺流速(46)；255 为 NoData。",
    "categories": {
      "0": "未入选",
      "1": "自动筛选",
      "2": "历史补入",
      "3": "自动且历史重合",
      "4": "高易发有冰缺流速"
    }
  }
}

export const ICE_ROCK_LAYER_FIELD_LABELS = {
  "slope_units_10604": {
    "su_id": "斜坡单元编号 SU_ID",
    "area_km2": "斜坡单元面积（km²）",
    "susc_lvl": "滑坡易发等级代码（1=低/2=中/3=高）",
    "susc_cn": "滑坡易发等级",
    "ice_code": "冰岩崩风险区代码",
    "ice_cn": "冰岩崩风险区类别"
  },
  "ice_rock_avalanche_zones_101": {
    "su_id": "斜坡单元编号 SU_ID",
    "area_km2": "单元面积（km²）",
    "susc_lvl": "滑坡易发等级代码（1=低/2=中/3=高）",
    "susc_cn": "滑坡易发等级",
    "n_ice": "冰川像元数（50 m）",
    "n_speed": "有效流速像元数（50 m）",
    "v_mean": "冰川平均流速（m/a）",
    "v_max": "冰川最大流速（m/a）",
    "hist_n": "历史冰岩崩记录数（条）",
    "limit_v": "流速下限阈值（m/a）",
    "pass_v": "是否达流速阈值（0=否/1=是）",
    "auto_flag": "是否自动筛选入选（0=否/1=是）",
    "ice_code": "冰岩崩风险区代码",
    "ice_cn": "冰岩崩风险区类别",
    "steep_patch_id": "代表陡斑编号",
    "src_max_v_x_utm46n": "源斑最大流速点 X（UTM 46N，m）",
    "src_max_v_y_utm46n": "源斑最大流速点 Y（UTM 46N，m）",
    "src_patch_v_max": "代表源斑最大流速（m/a）",
    "src_patch_area_km2": "陡坡源斑面积（km²）",
    "rear_catchment_area_km2": "后端汇水面积（km²）",
    "rear_gentle_total_km2": "后端缓坡总面积（km²）",
    "rear_gentle_max_patch_km2": "后端最大连片缓坡面积（km²）",
    "rear_catchment_ratio": "后端汇水面积比",
    "has_continuous_gentle": "具备连续缓坡（≥1 ha，0=否/1=是）",
    "rear_ratio_gt4": "后端汇水面积比 > 4（0=否/1=是）"
  },
  "historical_ice_rock_events_11": {
    "ira_id": "历史冰岩崩编号",
    "orig_id": "原编录 ID",
    "su_id": "所在斜坡单元 SU_ID",
    "name_en": "地点名称",
    "haz_type": "灾害类型",
    "ev_date": "发生时间",
    "src_vol_m": "文献源体积（百万 m³）",
    "cascade": "链式过程",
    "v_max_ma": "冰川最大流速（m/a）",
    "susc_lvl": "滑坡易发等级代码（1=低/2=中/3=高）",
    "ice_code": "风险区代码",
    "lon": "经度（°E）",
    "lat": "纬度（°N）",
    "susc_cn": "滑坡易发等级",
    "ice_cn": "风险区类别",
    "auto_selected_cn": "是否自动入选",
    "trigger_factors": "诱发因素"
  },
  "glacier_inventory_study_area": {
    "glims_id": "GLIMS 冰川编号",
    "fcgi_id": "第二次中国冰川编目编号 FCGI",
    "glc_name": "冰川名称",
    "area_km2": "冰川面积（km²）",
    "elev_max": "最高高程（m）",
    "elev_min": "最低高程（m）",
    "elev_mean": "平均高程（m）",
    "slp_mean": "平均坡度（°）"
  },
  "risk_sources_and_review_pts_20": {
    "pt_id": "点位编号 PT_ID",
    "su_id": "所属斜坡单元 SU_ID",
    "ref_id": "跨批关联主键",
    "name": "风险源名称",
    "orig_type": "原始风险源类型",
    "type_cn": "风险源类型",
    "origin": "来源代码",
    "origin_cn": "点位来源",
    "auto_flag": "是否自动筛选入选（0=否/1=是）",
    "v_max": "冰川最大流速（m/a）",
    "rear_rat": "后端汇水面积比",
    "has_flat": "具备后端连续缓坡（0=否/1=是）",
    "r_gt4": "汇水面积比 > 4（0=否/1=是）",
    "lon": "经度（°E）",
    "lat": "纬度（°N）",
    "vol_m3": "第五步待填体积（m³）",
    "q_m3s": "第五步待填流量（m³/s）",
    "origin_category": "来源类别",
    "time_or_source_note": "时间或来源说明",
    "ref_volume_10k_m3": "参考失稳体积（万 m³）",
    "ref_volume_m3": "参考失稳体积（m³）",
    "ref_volume_source": "参考体积来源说明"
  },
  "review_targets_evidence_2": {
    "su_id": "斜坡单元编号 SU_ID",
    "unit_code": "核查单元编号",
    "evid_type": "地形证据类型代码",
    "evid_cn": "地形证据名称",
    "evid_desc": "地形证据说明",
    "area_km2": "证据区面积（km²）",
    "src_km2": "陡坡源斑面积（km²）",
    "rear_km2": "后端汇水区面积（km²）",
    "flat_km2": "后端缓坡面积（km²）",
    "ratio": "后端汇水面积比",
    "v_max_ma": "冰川最大流速（m/a）"
  }
}

export const ICE_ROCK_VALUE_LABELS = {
  "slope_units_10604": {
    "susc_lvl": {
      "1": "低易发",
      "2": "中易发",
      "3": "高易发"
    },
    "ice_code": {
      "0": "未入选",
      "1": "自动筛选",
      "2": "历史补入",
      "3": "自动且历史重合",
      "4": "高易发有冰缺流速"
    }
  },
  "ice_rock_avalanche_zones_101": {
    "susc_lvl": {
      "1": "低易发",
      "2": "中易发",
      "3": "高易发"
    },
    "ice_code": {
      "1": "自动筛选",
      "2": "历史补入",
      "3": "自动且历史重合"
    },
    "pass_v": {
      "0": "否",
      "1": "是"
    },
    "auto_flag": {
      "0": "否",
      "1": "是"
    },
    "has_continuous_gentle": {
      "0": "否",
      "1": "是"
    },
    "rear_ratio_gt4": {
      "0": "否",
      "1": "是"
    }
  },
  "historical_ice_rock_events_11": {
    "susc_lvl": {
      "1": "低易发",
      "2": "中易发",
      "3": "高易发"
    },
    "ice_code": {
      "2": "历史补入",
      "3": "自动且历史重合"
    }
  },
  "risk_sources_and_review_pts_20": {
    "auto_flag": {
      "0": "否",
      "1": "是"
    },
    "has_flat": {
      "0": "否",
      "1": "是"
    },
    "r_gt4": {
      "0": "否",
      "1": "是"
    }
  },
  "review_targets_evidence_2": {
    "evid_type": {
      "source_patch": "陡坡源斑",
      "rear_catch": "后端汇水",
      "rear_gentle": "后端缓坡"
    }
  }
}

export const ICE_ROCK_SUPPLEMENTAL_RECORDS = {
  "ice_rock_avalanche_zones_101": {
    "keyField": "su_id",
    "records": {
      "348": {
        "steep_patch_id": 2,
        "src_max_v_x_utm46n": 673725,
        "src_max_v_y_utm46n": 3380675,
        "src_patch_v_max": 37.57969284057617,
        "src_patch_area_km2": 0.0175,
        "rear_catchment_area_km2": 0.115,
        "rear_gentle_total_km2": 0.0175,
        "rear_gentle_max_patch_km2": 0.0175,
        "rear_catchment_ratio": 6.571428571428571,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "610": {
        "steep_patch_id": 12,
        "src_max_v_x_utm46n": 683675,
        "src_max_v_y_utm46n": 3376225,
        "src_patch_v_max": 96.95418548583984,
        "src_patch_area_km2": 0.01,
        "rear_catchment_area_km2": 0.0375,
        "rear_gentle_total_km2": 0.0175,
        "rear_gentle_max_patch_km2": 0.01,
        "rear_catchment_ratio": 3.75,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "632": {
        "steep_patch_id": 10,
        "src_max_v_x_utm46n": 683525,
        "src_max_v_y_utm46n": 3376175,
        "src_patch_v_max": 59.666259765625,
        "src_patch_area_km2": 0.015,
        "rear_catchment_area_km2": 8.3675,
        "rear_gentle_total_km2": 2.09,
        "rear_gentle_max_patch_km2": 0.4375,
        "rear_catchment_ratio": 557.8333333333334,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "1221": {
        "steep_patch_id": 16,
        "src_max_v_x_utm46n": 646175,
        "src_max_v_y_utm46n": 3366075,
        "src_patch_v_max": 13.691332817077637,
        "src_patch_area_km2": 0.01,
        "rear_catchment_area_km2": 0.0725,
        "rear_gentle_total_km2": 0.0275,
        "rear_gentle_max_patch_km2": 0.025,
        "rear_catchment_ratio": 7.25,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "1400": {
        "steep_patch_id": 23,
        "src_max_v_x_utm46n": 612475,
        "src_max_v_y_utm46n": 3363125,
        "src_patch_v_max": 67.9146957397461,
        "src_patch_area_km2": 0.215,
        "rear_catchment_area_km2": 0.065,
        "rear_gentle_total_km2": 0.01,
        "rear_gentle_max_patch_km2": 0.005,
        "rear_catchment_ratio": 0.3023255813953488,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "1412": {
        "steep_patch_id": 22,
        "src_max_v_x_utm46n": 665975,
        "src_max_v_y_utm46n": 3363225,
        "src_patch_v_max": 222.18821716308597,
        "src_patch_area_km2": 0.03,
        "rear_catchment_area_km2": 0.23,
        "rear_gentle_total_km2": 0.0025,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 7.666666666666667,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 1
      },
      "1523": {
        "steep_patch_id": 17,
        "src_max_v_x_utm46n": 662775,
        "src_max_v_y_utm46n": 3364575,
        "src_patch_v_max": 16.050037384033203,
        "src_patch_area_km2": 0.03,
        "rear_catchment_area_km2": 0.005,
        "rear_gentle_total_km2": 0.0025,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 0.1666666666666666,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "1586": {
        "steep_patch_id": 33,
        "src_max_v_x_utm46n": 667425,
        "src_max_v_y_utm46n": 3360575,
        "src_patch_v_max": 73.88790130615234,
        "src_patch_area_km2": 0.075,
        "rear_catchment_area_km2": 0.5650000000000001,
        "rear_gentle_total_km2": 0.0475,
        "rear_gentle_max_patch_km2": 0.04,
        "rear_catchment_ratio": 7.533333333333333,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "1628": {
        "steep_patch_id": 34,
        "src_max_v_x_utm46n": 602175,
        "src_max_v_y_utm46n": 3359425,
        "src_patch_v_max": 13.936349868774414,
        "src_patch_area_km2": 0.0125,
        "rear_catchment_area_km2": 0.8325,
        "rear_gentle_total_km2": 0.08,
        "rear_gentle_max_patch_km2": 0.0275,
        "rear_catchment_ratio": 66.6,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "1695": {
        "steep_patch_id": 47,
        "src_max_v_x_utm46n": 602075,
        "src_max_v_y_utm46n": 3358425,
        "src_patch_v_max": 107.365966796875,
        "src_patch_area_km2": 0.145,
        "rear_catchment_area_km2": 0.185,
        "rear_gentle_total_km2": 0.015,
        "rear_gentle_max_patch_km2": 0.01,
        "rear_catchment_ratio": 1.2758620689655171,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "1830": {
        "steep_patch_id": 45,
        "src_max_v_x_utm46n": 600225,
        "src_max_v_y_utm46n": 3358425,
        "src_patch_v_max": 40.43515396118164,
        "src_patch_area_km2": 0.0375,
        "rear_catchment_area_km2": 0.045,
        "rear_gentle_total_km2": 0.0025,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 1.2,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "1965": {
        "steep_patch_id": 53,
        "src_max_v_x_utm46n": 603575,
        "src_max_v_y_utm46n": 3353975,
        "src_patch_v_max": 68.97026062011719,
        "src_patch_area_km2": 0.095,
        "rear_catchment_area_km2": 0.16,
        "rear_gentle_total_km2": 0.0125,
        "rear_gentle_max_patch_km2": 0.005,
        "rear_catchment_ratio": 1.6842105263157894,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "2049": {
        "steep_patch_id": 55,
        "src_max_v_x_utm46n": 603275,
        "src_max_v_y_utm46n": 3352625,
        "src_patch_v_max": 42.22970962524414,
        "src_patch_area_km2": 0.03,
        "rear_catchment_area_km2": 0,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "2058": {
        "steep_patch_id": 56,
        "src_max_v_x_utm46n": 641375,
        "src_max_v_y_utm46n": 3352675,
        "src_patch_v_max": 123.978515625,
        "src_patch_area_km2": 0.025,
        "rear_catchment_area_km2": 0.065,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 2.6,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "2274": {
        "steep_patch_id": 61,
        "src_max_v_x_utm46n": 603825,
        "src_max_v_y_utm46n": 3349325,
        "src_patch_v_max": 37.18876647949219,
        "src_patch_area_km2": 0.1125,
        "rear_catchment_area_km2": 0.02,
        "rear_gentle_total_km2": 0.0025,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 0.1777777777777777,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "2574": {
        "steep_patch_id": 65,
        "src_max_v_x_utm46n": 748925,
        "src_max_v_y_utm46n": 3345575,
        "src_patch_v_max": 271.3145446777344,
        "src_patch_area_km2": 0.055,
        "rear_catchment_area_km2": 0.055,
        "rear_gentle_total_km2": 0.0375,
        "rear_gentle_max_patch_km2": 0.03,
        "rear_catchment_ratio": 1,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "3556": {
        "steep_patch_id": 69,
        "src_max_v_x_utm46n": 670675,
        "src_max_v_y_utm46n": 3331425,
        "src_patch_v_max": 41.53728485107422,
        "src_patch_area_km2": 0.015,
        "rear_catchment_area_km2": 0.005,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0.3333333333333333,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "3649": {
        "steep_patch_id": 78,
        "src_max_v_x_utm46n": 685225,
        "src_max_v_y_utm46n": 3329575,
        "src_patch_v_max": 150.19801330566406,
        "src_patch_area_km2": 0.04,
        "rear_catchment_area_km2": 0.0275,
        "rear_gentle_total_km2": 0.0175,
        "rear_gentle_max_patch_km2": 0.0175,
        "rear_catchment_ratio": 0.6875,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "4110": {
        "steep_patch_id": 84,
        "src_max_v_x_utm46n": 685725,
        "src_max_v_y_utm46n": 3327275,
        "src_patch_v_max": 167.92257690429688,
        "src_patch_area_km2": 0.5425,
        "rear_catchment_area_km2": 0.6725,
        "rear_gentle_total_km2": 0.06,
        "rear_gentle_max_patch_km2": 0.02,
        "rear_catchment_ratio": 1.23963133640553,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "4602": {
        "steep_patch_id": 104,
        "src_max_v_x_utm46n": 738325,
        "src_max_v_y_utm46n": 3317625,
        "src_patch_v_max": 11.362360954284668,
        "src_patch_area_km2": 0.2025,
        "rear_catchment_area_km2": 0.52,
        "rear_gentle_total_km2": 0.2875,
        "rear_gentle_max_patch_km2": 0.2775,
        "rear_catchment_ratio": 2.567901234567901,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "4832": {
        "steep_patch_id": 109,
        "src_max_v_x_utm46n": 720375,
        "src_max_v_y_utm46n": 3315025,
        "src_patch_v_max": 5.289039134979248,
        "src_patch_area_km2": 0.1025,
        "rear_catchment_area_km2": 0.1375,
        "rear_gentle_total_km2": 0.0225,
        "rear_gentle_max_patch_km2": 0.0175,
        "rear_catchment_ratio": 1.3414634146341464,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "5223": {
        "steep_patch_id": 129,
        "src_max_v_x_utm46n": 695325,
        "src_max_v_y_utm46n": 3310525,
        "src_patch_v_max": 91.5468978881836,
        "src_patch_area_km2": 0.025,
        "rear_catchment_area_km2": 0.0025,
        "rear_gentle_total_km2": 0.0025,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 0.1,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "5335": {
        "steep_patch_id": 134,
        "src_max_v_x_utm46n": 791425,
        "src_max_v_y_utm46n": 3307975,
        "src_patch_v_max": 267.9882202148437,
        "src_patch_area_km2": 0.32,
        "rear_catchment_area_km2": 0.2925,
        "rear_gentle_total_km2": 0.01,
        "rear_gentle_max_patch_km2": 0.005,
        "rear_catchment_ratio": 0.9140625,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "5446": {
        "steep_patch_id": 138,
        "src_max_v_x_utm46n": 693125,
        "src_max_v_y_utm46n": 3307675,
        "src_patch_v_max": 119.0912857055664,
        "src_patch_area_km2": 0.01,
        "rear_catchment_area_km2": 0.04,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 4,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "5497": {
        "steep_patch_id": 144,
        "src_max_v_x_utm46n": 783275,
        "src_max_v_y_utm46n": 3306375,
        "src_patch_v_max": 114.0742645263672,
        "src_patch_area_km2": 0.345,
        "rear_catchment_area_km2": 0.235,
        "rear_gentle_total_km2": 0.145,
        "rear_gentle_max_patch_km2": 0.1175,
        "rear_catchment_ratio": 0.6811594202898551,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "5580": {
        "steep_patch_id": 143,
        "src_max_v_x_utm46n": 791325,
        "src_max_v_y_utm46n": 3305025,
        "src_patch_v_max": 963.8187866210938,
        "src_patch_area_km2": 0.8825000000000001,
        "rear_catchment_area_km2": 0.1375,
        "rear_gentle_total_km2": 0.02,
        "rear_gentle_max_patch_km2": 0.0125,
        "rear_catchment_ratio": 0.1558073654390935,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "5598": {
        "steep_patch_id": 146,
        "src_max_v_x_utm46n": 790925,
        "src_max_v_y_utm46n": 3305825,
        "src_patch_v_max": 17.16176986694336,
        "src_patch_area_km2": 0.015,
        "rear_catchment_area_km2": 0.1275,
        "rear_gentle_total_km2": 0.0275,
        "rear_gentle_max_patch_km2": 0.0275,
        "rear_catchment_ratio": 8.5,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "5610": {
        "steep_patch_id": 152,
        "src_max_v_x_utm46n": 695525,
        "src_max_v_y_utm46n": 3304525,
        "src_patch_v_max": 20.25893211364746,
        "src_patch_area_km2": 0.0125,
        "rear_catchment_area_km2": 0.0125,
        "rear_gentle_total_km2": 0.0125,
        "rear_gentle_max_patch_km2": 0.0125,
        "rear_catchment_ratio": 1,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "5639": {
        "steep_patch_id": 163,
        "src_max_v_x_utm46n": 691425,
        "src_max_v_y_utm46n": 3303725,
        "src_patch_v_max": 213.61248779296875,
        "src_patch_area_km2": 0.01,
        "rear_catchment_area_km2": 0.175,
        "rear_gentle_total_km2": 0.01,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 17.5,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 1
      },
      "5662": {
        "steep_patch_id": 162,
        "src_max_v_x_utm46n": 795225,
        "src_max_v_y_utm46n": 3303825,
        "src_patch_v_max": 60.17847442626953,
        "src_patch_area_km2": 0.0225,
        "rear_catchment_area_km2": 0.0025,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0.1111111111111111,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "5722": {
        "steep_patch_id": 164,
        "src_max_v_x_utm46n": 795425,
        "src_max_v_y_utm46n": 3303525,
        "src_patch_v_max": 80.03699493408203,
        "src_patch_area_km2": 0.045,
        "rear_catchment_area_km2": 0.0775,
        "rear_gentle_total_km2": 0.005,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 1.7222222222222223,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "5750": {
        "steep_patch_id": 156,
        "src_max_v_x_utm46n": 793525,
        "src_max_v_y_utm46n": 3304025,
        "src_patch_v_max": 41.69734191894531,
        "src_patch_area_km2": 0.2025,
        "rear_catchment_area_km2": 0,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "5863": {
        "steep_patch_id": 171,
        "src_max_v_x_utm46n": 696575,
        "src_max_v_y_utm46n": 3301225,
        "src_patch_v_max": 86.05148315429688,
        "src_patch_area_km2": 0.1025,
        "rear_catchment_area_km2": 0.545,
        "rear_gentle_total_km2": 0.13,
        "rear_gentle_max_patch_km2": 0.1,
        "rear_catchment_ratio": 5.317073170731708,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "5988": {
        "steep_patch_id": 183,
        "src_max_v_x_utm46n": 686625,
        "src_max_v_y_utm46n": 3299475,
        "src_patch_v_max": 58.94987869262695,
        "src_patch_area_km2": 0.05,
        "rear_catchment_area_km2": 0.355,
        "rear_gentle_total_km2": 0.05,
        "rear_gentle_max_patch_km2": 0.045,
        "rear_catchment_ratio": 7.1,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "6071": {
        "steep_patch_id": 191,
        "src_max_v_x_utm46n": 688775,
        "src_max_v_y_utm46n": 3298425,
        "src_patch_v_max": 227.3516387939453,
        "src_patch_area_km2": 0.17,
        "rear_catchment_area_km2": 0.1525,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0.8970588235294118,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "6519": {
        "steep_patch_id": 195,
        "src_max_v_x_utm46n": 807775,
        "src_max_v_y_utm46n": 3293975,
        "src_patch_v_max": 12.352030754089355,
        "src_patch_area_km2": 0.0375,
        "rear_catchment_area_km2": 0.0025,
        "rear_gentle_total_km2": 0.0025,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 0.0666666666666666,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "6621": {
        "steep_patch_id": 204,
        "src_max_v_x_utm46n": 821675,
        "src_max_v_y_utm46n": 3291525,
        "src_patch_v_max": 19.83157539367676,
        "src_patch_area_km2": 0.01,
        "rear_catchment_area_km2": 0,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "6624": {
        "steep_patch_id": 200,
        "src_max_v_x_utm46n": 821525,
        "src_max_v_y_utm46n": 3292775,
        "src_patch_v_max": 33.66139602661133,
        "src_patch_area_km2": 0.0725,
        "rear_catchment_area_km2": 0.015,
        "rear_gentle_total_km2": 0.01,
        "rear_gentle_max_patch_km2": 0.005,
        "rear_catchment_ratio": 0.2068965517241379,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "6891": {
        "steep_patch_id": 210,
        "src_max_v_x_utm46n": 798925,
        "src_max_v_y_utm46n": 3288075,
        "src_patch_v_max": 53.8142204284668,
        "src_patch_area_km2": 0.0575,
        "rear_catchment_area_km2": 0.04,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0.6956521739130435,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "6910": {
        "steep_patch_id": 205,
        "src_max_v_x_utm46n": 820375,
        "src_max_v_y_utm46n": 3288825,
        "src_patch_v_max": 17.59002113342285,
        "src_patch_area_km2": 0.015,
        "rear_catchment_area_km2": 0.005,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0.3333333333333333,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "7250": {
        "steep_patch_id": 213,
        "src_max_v_x_utm46n": 707025,
        "src_max_v_y_utm46n": 3284075,
        "src_patch_v_max": 41.145484924316406,
        "src_patch_area_km2": 0.255,
        "rear_catchment_area_km2": 0.1,
        "rear_gentle_total_km2": 0.0075,
        "rear_gentle_max_patch_km2": 0.005,
        "rear_catchment_ratio": 0.392156862745098,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "7414": {
        "steep_patch_id": 228,
        "src_max_v_x_utm46n": 693075,
        "src_max_v_y_utm46n": 3281775,
        "src_patch_v_max": 21.553800582885746,
        "src_patch_area_km2": 0.0125,
        "rear_catchment_area_km2": 0.1775,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 14.2,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 1
      },
      "7478": {
        "steep_patch_id": 233,
        "src_max_v_x_utm46n": 704975,
        "src_max_v_y_utm46n": 3281225,
        "src_patch_v_max": 72.51573944091797,
        "src_patch_area_km2": 0.155,
        "rear_catchment_area_km2": 0.645,
        "rear_gentle_total_km2": 0.08,
        "rear_gentle_max_patch_km2": 0.0325,
        "rear_catchment_ratio": 4.161290322580645,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "7515": {
        "steep_patch_id": 238,
        "src_max_v_x_utm46n": 698975,
        "src_max_v_y_utm46n": 3280675,
        "src_patch_v_max": 100.6197738647461,
        "src_patch_area_km2": 0.5275,
        "rear_catchment_area_km2": 0.0625,
        "rear_gentle_total_km2": 0.02,
        "rear_gentle_max_patch_km2": 0.01,
        "rear_catchment_ratio": 0.1184834123222748,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "7545": {
        "steep_patch_id": 240,
        "src_max_v_x_utm46n": 701275,
        "src_max_v_y_utm46n": 3280475,
        "src_patch_v_max": 29.338512420654297,
        "src_patch_area_km2": 1.52,
        "rear_catchment_area_km2": 0.0675,
        "rear_gentle_total_km2": 0.02,
        "rear_gentle_max_patch_km2": 0.01,
        "rear_catchment_ratio": 0.0444078947368421,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "7600": {
        "steep_patch_id": 243,
        "src_max_v_x_utm46n": 700425,
        "src_max_v_y_utm46n": 3279775,
        "src_patch_v_max": 33.149288177490234,
        "src_patch_area_km2": 0.4475,
        "rear_catchment_area_km2": 0.1525,
        "rear_gentle_total_km2": 0.08,
        "rear_gentle_max_patch_km2": 0.0425,
        "rear_catchment_ratio": 0.3407821229050279,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "7608": {
        "steep_patch_id": 236,
        "src_max_v_x_utm46n": 693625,
        "src_max_v_y_utm46n": 3281175,
        "src_patch_v_max": 30.81881523132324,
        "src_patch_area_km2": 0.01,
        "rear_catchment_area_km2": 0.3175,
        "rear_gentle_total_km2": 0.005,
        "rear_gentle_max_patch_km2": 0.005,
        "rear_catchment_ratio": 31.75,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 1
      },
      "7895": {
        "steep_patch_id": 246,
        "src_max_v_x_utm46n": 782625,
        "src_max_v_y_utm46n": 3275825,
        "src_patch_v_max": 6.3407392501831055,
        "src_patch_area_km2": 0.075,
        "rear_catchment_area_km2": 0.1175,
        "rear_gentle_total_km2": 0.0025,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 1.5666666666666669,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "8138": {
        "steep_patch_id": 252,
        "src_max_v_x_utm46n": 796925,
        "src_max_v_y_utm46n": 3273275,
        "src_patch_v_max": 17.678180694580078,
        "src_patch_area_km2": 0.0125,
        "rear_catchment_area_km2": 0.2025,
        "rear_gentle_total_km2": 0.0075,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 16.2,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 1
      },
      "8247": {
        "steep_patch_id": 266,
        "src_max_v_x_utm46n": 795025,
        "src_max_v_y_utm46n": 3272725,
        "src_patch_v_max": 42.53361511230469,
        "src_patch_area_km2": 0.25,
        "rear_catchment_area_km2": 0.2475,
        "rear_gentle_total_km2": 0.0525,
        "rear_gentle_max_patch_km2": 0.03,
        "rear_catchment_ratio": 0.99,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 0
      },
      "8256": {
        "steep_patch_id": 269,
        "src_max_v_x_utm46n": 797775,
        "src_max_v_y_utm46n": 3271275,
        "src_patch_v_max": 11.363500595092772,
        "src_patch_area_km2": 0.02,
        "rear_catchment_area_km2": 0.2925,
        "rear_gentle_total_km2": 0.05,
        "rear_gentle_max_patch_km2": 0.015,
        "rear_catchment_ratio": 14.625,
        "has_continuous_gentle": 1,
        "rear_ratio_gt4": 1
      },
      "8347": {
        "steep_patch_id": 282,
        "src_max_v_x_utm46n": 810675,
        "src_max_v_y_utm46n": 3269125,
        "src_patch_v_max": 19.66577911376953,
        "src_patch_area_km2": 0.0375,
        "rear_catchment_area_km2": 0.0025,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0.0666666666666666,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "8389": {
        "steep_patch_id": 284,
        "src_max_v_x_utm46n": 811425,
        "src_max_v_y_utm46n": 3268525,
        "src_patch_v_max": 22.81258201599121,
        "src_patch_area_km2": 0.0775,
        "rear_catchment_area_km2": 0,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "8393": {
        "steep_patch_id": 283,
        "src_max_v_x_utm46n": 841825,
        "src_max_v_y_utm46n": 3268725,
        "src_patch_v_max": 21.103578567504883,
        "src_patch_area_km2": 0.1275,
        "rear_catchment_area_km2": 0.0475,
        "rear_gentle_total_km2": 0.0025,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 0.3725490196078431,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "8738": {
        "steep_patch_id": 287,
        "src_max_v_x_utm46n": 795175,
        "src_max_v_y_utm46n": 3264375,
        "src_patch_v_max": 76.828125,
        "src_patch_area_km2": 0.4425,
        "rear_catchment_area_km2": 0.0375,
        "rear_gentle_total_km2": 0.0075,
        "rear_gentle_max_patch_km2": 0.005,
        "rear_catchment_ratio": 0.0847457627118644,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "8963": {
        "steep_patch_id": 289,
        "src_max_v_x_utm46n": 690125,
        "src_max_v_y_utm46n": 3260525,
        "src_patch_v_max": 1.6222155094146729,
        "src_patch_area_km2": 0.045,
        "rear_catchment_area_km2": 0.035,
        "rear_gentle_total_km2": 0.0025,
        "rear_gentle_max_patch_km2": 0.0025,
        "rear_catchment_ratio": 0.7777777777777778,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      },
      "9403": {
        "steep_patch_id": 292,
        "src_max_v_x_utm46n": 686625,
        "src_max_v_y_utm46n": 3254025,
        "src_patch_v_max": 1.0107536315917969,
        "src_patch_area_km2": 0.01,
        "rear_catchment_area_km2": 0.005,
        "rear_gentle_total_km2": 0,
        "rear_gentle_max_patch_km2": 0,
        "rear_catchment_ratio": 0.5,
        "has_continuous_gentle": 0,
        "rear_ratio_gt4": 0
      }
    }
  },
  "historical_ice_rock_events_11": {
    "keyField": "ira_id",
    "records": {
      "IRA-01": {
        "susc_cn": "中易发",
        "ice_cn": "历史补入",
        "auto_selected_cn": "否",
        "trigger_factors": "Freeze-thaw weathering, heavy precipitation"
      },
      "IRA-02": {
        "susc_cn": "低易发",
        "ice_cn": "历史补入",
        "auto_selected_cn": "否",
        "trigger_factors": "Heavy precipitation and pre-earthquake activity (M8.5)"
      },
      "IRA-03": {
        "susc_cn": "中易发",
        "ice_cn": "历史补入",
        "auto_selected_cn": "否",
        "trigger_factors": "Earthquake (M6.9)"
      },
      "IRA-04": {
        "susc_cn": "中易发",
        "ice_cn": "历史补入",
        "auto_selected_cn": "否"
      },
      "IRA-05": {
        "susc_cn": "中易发",
        "ice_cn": "历史补入",
        "auto_selected_cn": "否",
        "trigger_factors": "Positive air temperature anomalies, high meltwater inputand long-term seismic activity"
      },
      "IRA-06": {
        "susc_cn": "中易发",
        "ice_cn": "历史补入",
        "auto_selected_cn": "否",
        "trigger_factors": "Rising temperatures, high meltwater input and special geological conditions"
      },
      "IRA-07": {
        "susc_cn": "中易发",
        "ice_cn": "历史补入",
        "auto_selected_cn": "否",
        "trigger_factors": "Rising temperatures and high liquid water input from melting and precipitation"
      },
      "IRA-08": {
        "susc_cn": "高易发",
        "ice_cn": "自动且历史重合",
        "auto_selected_cn": "是",
        "trigger_factors": "Rising temperatures and high liquid water input from melting and precipitation"
      },
      "IRA-09": {
        "susc_cn": "高易发",
        "ice_cn": "自动且历史重合",
        "auto_selected_cn": "是",
        "trigger_factors": "Rising temperatures and high liquid water input from melting and precipitation"
      },
      "IRA-10": {
        "susc_cn": "高易发",
        "ice_cn": "自动且历史重合",
        "auto_selected_cn": "是"
      },
      "IRA-11": {
        "susc_cn": "中易发",
        "ice_cn": "历史补入",
        "auto_selected_cn": "否",
        "trigger_factors": "Earthquake (M8.5)"
      }
    }
  },
  "risk_sources_and_review_pts_20": {
    "keyField": "pt_id",
    "records": {
      "1": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Sep 2007/Jul 2010/Sep 2010",
        "ref_volume_10k_m3": 100,
        "ref_volume_m3": 1000000,
        "ref_volume_source": "历史冰岩崩编录 Source_vol=1 百万m³"
      },
      "2": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Jul 1953",
        "ref_volume_10k_m3": 1100,
        "ref_volume_m3": 11000000,
        "ref_volume_source": "历史冰岩崩编录 Source_vol=11 百万m³"
      },
      "3": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Oct and Dec 2017/Dec 1973/Jun 1977/Nov 2014",
        "ref_volume_10k_m3": 5000,
        "ref_volume_m3": 50000000,
        "ref_volume_source": "历史冰岩崩编录 Source_vol=50 百万m³"
      },
      "4": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Oct 2018",
        "ref_volume_10k_m3": 13900,
        "ref_volume_m3": 139000000,
        "ref_volume_source": "历史冰岩崩编录 Source_vol=139 百万m³"
      },
      "5": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Mar 2021/Oct 2019",
        "ref_volume_10k_m3": 5000,
        "ref_volume_m3": 50000000,
        "ref_volume_source": "历史冰岩崩编录 Source_vol=50 百万m³"
      },
      "6": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Apr 2000/1900",
        "ref_volume_10k_m3": 9100,
        "ref_volume_m3": 91000000,
        "ref_volume_source": "历史冰岩崩编录 Source_vol=91 百万m³"
      },
      "7": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Aug 2015/Jun 1985/Jun 1986/1989~1990",
        "ref_volume_10k_m3": "1~5×100(区间)",
        "ref_volume_source": "历史冰岩崩编录 Source_vol=1~5 百万m³"
      },
      "8": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Jul 1983",
        "ref_volume_source": "历史编录未载明体积"
      },
      "9": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Jul 1984",
        "ref_volume_source": "历史编录未载明体积"
      },
      "10": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "May 2017",
        "ref_volume_source": "历史编录未载明体积"
      },
      "11": {
        "origin_category": "历史冰岩崩/岩崩",
        "time_or_source_note": "Aug 1950",
        "ref_volume_source": "历史编录未载明体积"
      },
      "12": {
        "origin_category": "前期调查隐伏风险源",
        "time_or_source_note": "前期野外/遥感调查",
        "ref_volume_10k_m3": 3228.82,
        "ref_volume_m3": 32288200,
        "ref_volume_source": "第1批合作组《文件说明.docx》表2调查体积"
      },
      "13": {
        "origin_category": "前期调查隐伏风险源",
        "time_or_source_note": "前期野外/遥感调查",
        "ref_volume_10k_m3": 3654.24,
        "ref_volume_m3": 36542400,
        "ref_volume_source": "第1批合作组《文件说明.docx》表2调查体积"
      },
      "14": {
        "origin_category": "前期调查隐伏风险源",
        "time_or_source_note": "前期野外/遥感调查",
        "ref_volume_10k_m3": 3032.05,
        "ref_volume_m3": 30320500,
        "ref_volume_source": "第1批合作组《文件说明.docx》表2调查体积"
      },
      "15": {
        "origin_category": "前期调查隐伏风险源",
        "time_or_source_note": "前期野外/遥感调查",
        "ref_volume_10k_m3": 5762.02,
        "ref_volume_m3": 57620200,
        "ref_volume_source": "第1批合作组《文件说明.docx》表2调查体积"
      },
      "16": {
        "origin_category": "前期调查隐伏风险源",
        "time_or_source_note": "前期野外/遥感调查",
        "ref_volume_10k_m3": 5599.65,
        "ref_volume_m3": 55996500,
        "ref_volume_source": "第1批合作组《文件说明.docx》表2调查体积"
      },
      "17": {
        "origin_category": "前期调查隐伏风险源",
        "time_or_source_note": "前期野外/遥感调查",
        "ref_volume_10k_m3": 2040.53,
        "ref_volume_m3": 20405300,
        "ref_volume_source": "第1批合作组《文件说明.docx》表2调查体积"
      },
      "18": {
        "origin_category": "前期调查隐伏风险源",
        "time_or_source_note": "前期野外/遥感调查",
        "ref_volume_10k_m3": 3685.24,
        "ref_volume_m3": 36852400,
        "ref_volume_source": "第1批合作组《文件说明.docx》表2调查体积"
      },
      "19": {
        "origin_category": "本次新增重点核查点",
        "time_or_source_note": "2026-12 模型筛选",
        "ref_volume_source": "待结合高分影像/现场核查后估算"
      },
      "20": {
        "origin_category": "本次新增重点核查点",
        "time_or_source_note": "2026-12 模型筛选",
        "ref_volume_source": "待结合高分影像/现场核查后估算"
      }
    }
  }
}

export const ICE_ROCK_VECTOR_LAYER_META = {
  "slope_units_10604": {
    "title": "斜坡单元",
    "description": "全区 10,604 个斜坡单元，字段释义来自配套《SHP字段对照表.csv》。"
  },
  "ice_rock_avalanche_zones_101": {
    "title": "冰岩崩风险区",
    "description": "步骤三识别出的 101 个冰岩崩风险单元，并补充展示《点尺度逐单元核查_101条.csv》中的源斑与后端汇水指标。"
  },
  "historical_ice_rock_events_11": {
    "title": "历史冰岩崩事件",
    "description": "11 处历史冰岩崩/岩崩记录，并补充展示《历史冰岩崩核对表_11条.csv》中的诱发因素。"
  },
  "glacier_inventory_study_area": {
    "title": "研究区冰川编目",
    "description": "研究区裁剪的 3,126 条第二次中国冰川编目记录。"
  },
  "risk_sources_and_review_pts_20": {
    "title": "风险源与待核查点",
    "description": "20 处风险源与待核查点，并补充展示《风险源与待核查点属性总表_20处.csv》中的来源和参考体积信息。"
  },
  "review_targets_evidence_2": {
    "title": "后端汇水核查地形证据",
    "description": "SU_5863 与 SU_7478 两处重点核查单元的陡坡源斑、后端汇水和后端缓坡地形证据。"
  }
}

export const ICE_ROCK_PENDING_FIELDS = {
  "risk_sources_and_review_pts_20": {
    "vol_m3": "待第五步填写",
    "q_m3s": "待第五步填写"
  }
}
