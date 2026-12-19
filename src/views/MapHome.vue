<template>
  <div class="map-home-overlay">
    <!-- [新增] 点击地图上的标记点弹出的信息卡片 -->
    <div
      v-if="disasterInfoVisible"
      class="disaster-info-card"
      :style="{
        left: disasterInfoPos.left + 'px',
        top: disasterInfoPos.top + 'px',
      }"
    >
      <div class="disaster-info-header">
        <span class="disaster-info-title">{{ disasterInfoTitle }}</span>
        <span class="disaster-info-close" @click="hideDisasterInfo">×</span>
      </div>
      <div class="disaster-info-body">
        <div
          v-for="row in disasterInfoRows"
          :key="row.label"
          class="disaster-info-row"
        >
          <span class="disaster-info-label">{{ row.label }}</span>
          <span class="disaster-info-value">{{ row.value }}</span>
        </div>
      </div>
      <!-- [新增] 已落库的点支持直接删除 -->
      <div v-if="disasterInfoCanDelete" class="disaster-info-footer">
        <el-button type="danger" size="small" @click="deleteCurrentPoint">
          删除此点
        </el-button>
      </div>
    </div>
    <zh-jc></zh-jc>
    <le-th
      ref="leThRef"
      :generate-cesium-terrain-fallback="generateCesiumTerrainFallback"
      @openLayers="openLayers"
      @timeSelected="handleTimeSelected"
      @yjLayers="yjLayers"
      @alphaLayers="alphaLayers"
      @proLayers="proLayers"
      @kuijueLayers="kuijueLayers"
      @breachPointPickStart="startKuijueBreachPointPick"
      @terrainDrawStart="startTerrainDraw"
      @terrainDrawCancel="cancelTerrainDraw"
      @terrainFeaturesChange="renderTerrainFeatureFootprints"
      @floodLayers="floodLayers"
      @floodLayersTest="floodLayersTest"
      @forecast="foreCast"
      @seismicResult="handleSeismicResult"
      @fullRiskAnalysis="handleFullRiskAnalysis"
      @bedding_parallel="showBeddingFos"
      @bedding_inverted="showBeddingFos"
      @bedding_wedget="showBeddingFos"
      @dataLayerToggle="toggleDataLayer"
      @dangerLevelFileChange="changeDangerLevelFile"
      @dangerLevelRefresh="loadDangerLevelFiles"
      @monitoringDeviceSelect="handleMonitoringDeviceSelect"
      :data-layer-checked="dataLayerIds"
      :danger-level-files="dangerLevelFiles"
      :danger-level-selected="selectedDangerLevelFile"
    ></le-th>
    <zy-ml
      :time="selectedTime"
      @checkedLayers="checkedLayers"
      @openRiskSourceAction="handleRiskSourceAction"
      :checked-ids="selectedIds"
    ></zy-ml>
    <monitoring-feed-popup ref="monitoringFeedPopupRef" />
    <div
      v-if="kuijueBreachPicking"
      class="kuijue-breach-pick-overlay"
      @click="handleKuijueBreachPick"
      @contextmenu.prevent="cancelKuijueBreachPick"
    >
      <div class="kuijue-breach-pick-tip">
        在地图上单击选择溃口位置，右键或 Esc 取消
      </div>
    </div>
    <!-- 人口密度图层图例：放在左侧模型面板之外，跟随地图覆盖层缩放 -->
    <div v-if="populationLegendVisible" class="population-density-legend">
      <div class="population-density-title">林芝市人口密度等级</div>
      <div class="population-density-unit">（单位：人/平方公里）</div>
      <div
        v-for="item in POPULATION_LEGEND_ITEMS"
        :key="item.label"
        class="population-density-row"
      >
        <span
          class="population-density-swatch"
          :style="{ background: item.color }"
        ></span>
        <span class="population-density-label">{{ item.label }}</span>
      </div>
    </div>
    <div class="control">
      <div class="control_specific">
        <!-- <a href="#" @click="magnify"
          ><img src="../assets/img/magnify.png" alt=""
        /></a>
        <a href="#" @click="shrink"
          ><img src="../assets/img/shrink.png" alt=""
        /></a>
        <a href="#" @click="move"
          ><img src="../assets/img/move.png" alt=""
        /></a> -->
        <!-- 测量距离 -->
        <a-popover
          placement="left"
          trigger="hover"
          :open="popoverStatus_hover['popover_measure']"
          @openChange="open => handleHoverChange('popover_measure', open)"
          color="rgba(255,255,255,0.4)"
        >
          <template #content>
            <div>测量距离</div>
          </template>
          <a href="#" @click="measure"
            ><img src="../assets/img/measure.png" alt="" /></a
        ></a-popover>
        <!-- 测量面积 -->
        <a-popover
          placement="left"
          trigger="hover"
          :open="popoverStatus_hover['popover_polygon']"
          @openChange="open => handleHoverChange('popover_polygon', open)"
          color="rgba(255, 255, 255, 0.4)"
        >
          <template #content> <div>测量面积</div> </template
          ><a href="#" @click="polygon"
            ><img src="../assets/img/polygon.png" alt="" /></a
        ></a-popover>

        <!-- 设置位置 -->
        <a-popover
          placement="left"
          style="width: 500px"
          trigger="hover"
          :open="popoverStatus_hover['popover_setPosition']"
          color="rgba(255, 255, 255, 0.4)"
          @openChange="open => handleHoverChange('popover_setPosition', open)"
          overlayClassName="setPositionPopover"
        >
          <template #content>
            <div>空间定位</div>
          </template>
          <a-popover
            placement="left"
            trigger="click"
            :open="popoverStatus_click['popover_setPosition']"
            @openChange="open => handleClickChange('popover_setPosition', open)"
          >
            <template #content>
              <div>
                <el-form :model="form_setPosition" style="width: 300px">
                  <div class="set-position-favorites">
                    <div class="set-position-favorites-title">常用点位</div>
                    <div class="set-position-favorites-list">
                      <div
                        v-for="point in spatialFavoritePoints"
                        :key="point.key"
                        class="set-position-favorite-item"
                      >
                        <button
                          type="button"
                          class="set-position-favorite-chip"
                          @click="selectFavoriteSetPosition(point)"
                        >
                          <span>{{ point.name }}</span>
                          <small>{{ point.lon.toFixed(4) }}, {{ point.lat.toFixed(4) }}</small>
                        </button>
                        <button
                          v-if="!point.builtin"
                          type="button"
                          class="set-position-favorite-delete"
                          title="删除这个常用点位"
                          aria-label="删除常用点位"
                          @click.stop="removeFavoriteSetPosition(point)"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                  <el-form-item label="经度" style="margin-bottom: 5px"
                    ><el-input
                      v-model.number="form_setPosition.longitude"
                      placeholder="十进制度，如 94.65348"
                    ></el-input></el-form-item
                  ><el-form-item label="纬度" style="margin-bottom: 5px"
                    ><el-input
                      v-model.number="form_setPosition.latitude"
                      placeholder="十进制度，如 29.83353"
                    ></el-input></el-form-item
                  ><el-form-item label="常用点位名称" style="margin-bottom: 5px"
                    ><el-input
                      v-model="favoritePointName"
                      maxlength="24"
                      placeholder="例如：易贡滑坡观测点"
                    ></el-input></el-form-item
                  ><div style="font-size: 12px; line-height: 16px; color: #8a8a8a; margin-bottom: 6px">
                    坐标采用十进制度（WGS84）：经度 -180~180，纬度 -90~90。可仅定位，也可填写名称后保存为常用点位。
                  </div>
                  <el-form-item style="margin-top: 10px; margin-bottom: 0">
                    <div class="set-position-actions">
                      <el-button type="primary" size="small" @click="submit_setPosition()"
                        >定位</el-button
                      >
                      <el-button type="success" size="small" @click="saveFavoriteSetPosition()"
                        >保存常用点</el-button
                      >
                      <el-button size="small" @click="cancelSetPosition()">取消</el-button>
                    </div>
                  </el-form-item>
                </el-form>
              </div>
            </template>
            <a href="#"> <img src="../assets/img/position.png" alt="" /></a>
          </a-popover>
        </a-popover>

        <!-- 添加属性 -->
        <a-popover
          placement="left"
          trigger="hover"
          :open="popoverStatus_hover['popover_attribute']"
          @openChange="open => handleHoverChange('popover_attribute', open)"
          color="rgba(255, 255, 255, 0.4)"
        >
          <template #content>
            <div>添加属性</div>
          </template>
          <a href="#" @click="addattribute">
            <img src="../assets/img/flag.png" alt="" /></a
        ></a-popover>

        <!-- 查询属性 -->
        <a-popover
          placement="left"
          trigger="hover"
          :open="popoverStatus_hover['popover_searchattribute']"
          @openChange="
            open => handleHoverChange('popover_searchattribute', open)
          "
          color="rgba(255, 255, 255, 0.4)"
        >
          <template #content>
            <div>查询属性</div>
          </template>
          <a href="#" @click="searchdisaster">
            <img src="../assets/img/table.png" alt="" /></a
        ></a-popover>
        <!-- 清除实体 -->
        <a-popover
          placement="left"
          trigger="hover"
          :open="popoverStatus_hover['popover_cleanentity']"
          @openChange="open => handleHoverChange('popover_cleanentity', open)"
          color="rgba(255, 255, 255, 0.4)"
        >
          <template #content>
            <div>清除实体</div>
          </template>
          <a href="#" @click="cleanentity">
            <img src="../assets/img/clean.png" alt="" /></a
        ></a-popover>
        <!-- [新增] 全部灾害点：查看平台中所有点（含用户新建的点），可逐条删除 -->
        <a-popover
          placement="left"
          trigger="hover"
          :open="popoverStatus_hover['popover_allpoints']"
          @openChange="open => handleHoverChange('popover_allpoints', open)"
          color="rgba(255, 255, 255, 0.4)"
        >
          <template #content>
            <div>全部灾害点</div>
          </template>
          <a href="#" @click="showAllPoints">
            <img src="../assets/img/global.png" alt="" /></a
        ></a-popover>
        <!-- 重置 -->
        <!-- <a href="#"> <img src="./assets/img/roll.png" alt="" /></a> -->

        <el-dialog
          v-model="dialogVisible_disaster"
          title="添加属性"
          width="500"
        >
          <el-form :model="form">
            <el-form-item label="名称"
              ><el-input v-model="form.name"></el-input></el-form-item
            ><el-form-item label="断层密度"
              ><el-input v-model="form.dcmd"></el-input></el-form-item
            ><el-form-item label="隆升速率"
              ><el-input v-model="form.lssl"></el-input></el-form-item
            ><el-form-item label="坡度"
              ><el-input v-model="form.slope"></el-input></el-form-item
            ><el-form-item label="河流下切速率"
              ><el-input v-model="form.hlxqsl"></el-input></el-form-item
            ><el-form-item label="坡体后端汇水面积"
              ><el-input v-model="form.pthhsmj"></el-input></el-form-item
            ><el-form-item label="高差"
              ><el-input v-model="form.elevation"></el-input></el-form-item
            ><el-form-item label="潜在滑坡体积规模"
              ><el-select v-model="form.scale" teleport=".top-container"
                ><el-option label="小型" value="small" /><el-option
                  label="中型"
                  value="middle" /><el-option
                  label="大型"
                  value="big" /><el-option
                  label="特大型"
                  value="heavy" /></el-select
            ></el-form-item>
            <el-form-item
              ><el-button @click="submit_disaster">提交</el-button
              ><el-button @click="dialogVisible_disaster = false"
                >取消</el-button
              ></el-form-item
            ></el-form
          ></el-dialog
        >
        <el-dialog
          v-model="dialogVisible_searchdisaster"
          title="查询属性"
          width="500"
        >
          <el-form :model="form_disastersearch">
            <el-form-item label="区划查询" style="width: 500px">
              <div class="flex-container">
                <el-select
                  v-model="form_disastersearch.location"
                  teleport=".top-container"
                  ><el-option label="林芝市" value="林芝市"> </el-option
                  ><el-option label="朗县" value="朗县"> </el-option
                  ><el-option label="察隅县" value="察隅县"> </el-option
                  ><el-option label="工布江达县" value="工布江达县"> </el-option
                  ><el-option label="米林县" value="米林县"> </el-option
                  ><el-option label="墨脱县" value="墨脱县"> </el-option
                  ><el-option label="波密县" value="波密县">
                  </el-option></el-select
                ><el-button
                  @click="locationsearch"
                  v-on:click.middle="locationsearchqxz"
                  title="左键查询灾害点，中键查询气象站"
                  >查询</el-button
                >
              </div>
            </el-form-item>
            <el-form-item label="属性查询" style="width: 500px">
              <div class="flex-container">
                <el-select
                  v-model="form_disastersearch.attribute"
                  teleport=".top-container"
                >
                  <el-option label="地点" value="地点"></el-option
                  ><el-option label="坡度" value="slope"></el-option
                  ><el-option label="规模" value="scale"></el-option></el-select
                ><el-input
                  v-model="form_disastersearch.attributevalue"
                  :placeholder="attributeValueHint()"
                ></el-input
                ><el-button @click="attributesearch_disaster" v-on:click.middle="attributesearch_qxz" title="左键查询灾害点，中键查询气象站">查询</el-button>
              </div>
            </el-form-item>
            <!-- [新增] 查看全部点：含用户新建的点，并支持在属性表中删除 -->
            <div style="display: flex; justify-content: flex-end; gap: 8px">
              <el-button type="primary" plain @click="showAllPoints"
                >查看全部点</el-button
              >
              <el-button @click="clearSearchCondition">清空查询条件</el-button>
            </div>
          </el-form>
        </el-dialog>

        <el-dialog
          v-model="dialogVisible_checkattribute"
          title="属性表"
          width="980"
        >
          <div class="dynamic-table-container">
            <!-- 搜索和过滤区域 -->
            <div class="table-controls">
              <el-input
                v-model="searchKeyword"
                placeholder="输入关键字搜索"
                style="width: 300px; margin-right: 20px"
              />
              <el-button type="primary">搜索</el-button>
            </div>

            <!-- 数据表格 -->
            <el-table
              v-loading="loading"
              :data="tableData"
              stripe
              style="width: 100%"
            >
              <el-table-column
                prop="name"
                label="名称"
                width="80"
                sortable="custom"
                align="center"
              />
              <el-table-column
                prop="dcmd"
                label="断层密度"
                width="80"
                align="center"
              />
              <el-table-column
                prop="lssl"
                label="隆升速率"
                width="80"
                align="center"
              />
              <el-table-column
                prop="slope"
                label="坡度"
                width="80"
                align="center"
              />

              <el-table-column
                prop="hlxqsl"
                label="河流下切速率"
                width="140"
                align="center"
              />

              <el-table-column
                prop="pthhsmj"
                label="坡体后汇水面积"
                width="140"
                align="center"
              />

              <el-table-column
                prop="elevation"
                label="高差"
                width="80"
                align="center"
              />

              <el-table-column
                prop="scale"
                label="潜在滑坡体积规模"
                width="140"
                align="center"
              />
              <!-- [新增] 操作列：可删除平台中的灾害点（含用户新建的点） -->
              <el-table-column label="操作" width="90" align="center" fixed="right">
                <template #default="{ row }">
                  <el-button type="danger" link @click="deletePoint(row)">
                    删除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>

            <!-- 分页组件 -->
            <div class="pagination-container">
              <el-pagination
                v-model:current-page="pagination.currentPage"
                v-model:page-size="pagination.pageSize"
                :page-sizes="[5, 10, 20, 50]"
                layout="total, sizes, prev, pager, next, jumper"
              />
            </div>

            <!-- 错误提示 -->
            <el-alert
              v-if="errorMessage"
              :title="errorMessage"
              type="error"
              show-icon
              closable
              class="error-alert"
            />
          </div>
        </el-dialog>

        <el-dialog
          v-model="dialogVisible_checkqxz"
          title="站点信息"
          width="415"
        >
          <div class="dynamic-table-container">
            <!-- 搜索和过滤区域 -->
            <div class="table-controls">
              <el-input
                v-model="searchKeyword"
                placeholder="输入关键字搜索"
                style="width: 300px; margin-right: 20px"
              />
              <el-button type="primary">搜索</el-button>
            </div>
            <!-- 数据表格 -->
            <el-table
              v-loading="loading"
              :data="tableData_qxz"
              stripe
              style="width: 100%"
            >
              <el-table-column
                prop="z_name"
                label="站点名称"
                width="80"
                sortable="custom"
                align="center"
              />
              <el-table-column
                prop="jyl"
                label="降雨量"
                width="80"
                align="center"
              />
              <el-table-column
                prop="wind"
                label="风速"
                width="80"
                align="center"
              />
            </el-table>

            <!-- 分页组件 -->
            <div class="pagination-container">
              <el-pagination
                v-model:current-page="pagination.currentPage"
                v-model:page-size="pagination.pageSize"
                :page-sizes="[5, 10, 20, 50]"
                layout="total, sizes, prev, pager, next, jumper"
              />
            </div>

            <!-- 错误提示 -->
            <el-alert
              v-if="errorMessage"
              :title="errorMessage"
              type="error"
              show-icon
              closable
              class="error-alert"
            />
          </div>
        </el-dialog>
      </div>
    </div>

    <div
      class="chart-container"
      :class="{ 'show-chart': chartVisible, 'hide-chart': !chartVisible }"
    >
      <div class="chart-close-btn" @click="chartVisible = false">
        <el-icon><Close /></el-icon>
      </div>

      <div class="chart-body">
        <div id="displacement-chart"></div>
      </div>
    </div>
    <dynamics-playback-bar
      :visible="dynamicsPlayback.visible"
      :label="dynamicsPlayback.label"
      :frame-count="dynamicsPlayback.frameCount"
      :current-index="dynamicsPlayback.currentIndex"
      :playing="dynamicsPlayback.playing"
      @toggle="toggleDynamicsPlayback"
      @scrub-start="beginDynamicsPlaybackScrub"
      @seek="seekDynamicsPlayback"
      @scrub-end="endDynamicsPlaybackScrub"
    />
  </div>
  <el-dialog
    v-model="popupVisible"
    title="设备详情"
    width="600px"
    :before-close="hidePopup"
  >
    <div v-if="currentEntity">
      <p><strong>设备 ID:</strong> {{ currentEntity.properties.deviceid }}</p>
      <p>
        <strong>泥石流检测结果:</strong>
        {{ detectionResult ? '检测到风险！' : '未检测到' }}
      </p>
      <el-button @click="showWaveform">查看波形与检测点</el-button>
      <div
        id="waveform-chart"
        style="width: 100%; height: 300px; margin-top: 20px"
      ></div>
    </div>
  </el-dialog>
  <!-- 地震仪原数据波形弹窗（冰川泥石流监测预警 / 冰岩崩坡体位移监测预警 共用）
       只展示原始波形，不再提供「比率 / 结果」切换 -->
  <el-dialog
    v-model="drawer"
    width="1080px"
    top="10vh"
    align-center
    :close-on-click-modal="true"
    class="seismic-wave-dialog"
  >
    <template #header>
      <div class="seismic-wave-head">
        <span class="seismic-wave-title">地震仪原数据</span>
        <span class="seismic-wave-subtitle">{{ seismicWaveMeta }}</span>
      </div>
    </template>
    <div id="seismic-chart" class="seismic-wave-chart"></div>
  </el-dialog>
  <!-- 两阶段计算结果重叠展示控制 -->
  <div
    class="risk-result-layer-switch"
    v-if="riskResultStage1Available && riskResultStage2Loaded"
  >
    <div class="risk-result-layer-title">结果图层</div>
    <div class="risk-result-layer-actions">
      <button
        :class="{ active: riskResultDisplayMode === 'stage1' }"
        @click="setRiskResultDisplayMode('stage1')"
      >易发性</button>
      <button
        :class="{ active: riskResultDisplayMode === 'stage2' }"
        @click="setRiskResultDisplayMode('stage2')"
      >堵江结果</button>
      <button
        :class="{ active: riskResultDisplayMode === 'overlay' }"
        @click="setRiskResultDisplayMode('overlay')"
      >叠加</button>
    </div>
    <div v-if="riskResultDisplayMode === 'overlay'" class="risk-result-layer-hint">
      浅色边界：易发性背景　实色区域：堵江判识结果
    </div>
  </div>
  <!-- 冰岩崩—滑坡风险源结果联动控制 -->
  <div
    class="risk-result-layer-switch ice-rock-result-switch"
    :class="{ 'with-glacier-switch': riskResultStage1Available && riskResultStage2Loaded }"
    v-if="iceRockRiskResultAvailable"
  >
    <div class="risk-result-layer-actions ice-rock-stage-actions">
      <button
        :class="{ active: iceRockRiskDisplayMode === 'stage1' }"
        @click="setIceRockRiskDisplayMode('stage1')"
      >1 崩滑</button>
      <button
        :class="{ active: iceRockRiskDisplayMode === 'stage2' }"
        @click="setIceRockRiskDisplayMode('stage2')"
      >2 冰岩崩</button>
      <button
        :class="{ active: iceRockRiskDisplayMode === 'stage3' }"
        @click="setIceRockRiskDisplayMode('stage3')"
      >3 堵江</button>
    </div>
    <!-- <div class="risk-result-layer-hint">
      {{ iceRockRiskDisplayMode === 'stage1' ? '斜坡单元崩滑易发底图' : iceRockRiskDisplayMode === 'stage2' ? '101 个冰岩崩风险区 · 按滑坡易发等级分色' : '20 处风险点 · 按堵江试算结论分色' }}
    </div> -->
  </div>
  <!-- 地形因子图层图例（随图层勾选自动显示） -->
  <div class="map-legend" v-if="legendLayers.length">
    <div class="legend-item" v-for="lg in legendLayers" :key="lg.id">
      <div class="legend-title">{{ lg.title }}<span class="legend-unit" v-if="lg.unit">（{{ lg.unit }}）</span></div>
      <div v-if="lg.items?.length" class="legend-discrete">
        <div v-for="item in lg.items" :key="item.label" class="legend-discrete-row">
          <span class="legend-discrete-swatch" :class="'legend-discrete-swatch--' + (item.shape || 'square')" :style="{ background: item.color, color: item.color }"></span>
          <span>{{ item.label }}</span>
        </div>
      </div>
      <template v-else>
        <div class="legend-bar" :style="{ background: lg.gradient }"></div>
        <div class="legend-ticks"><span v-for="t in lg.ticks" :key="t">{{ t }}</span></div>
      </template>
    </div>
  </div>
  <!-- 气象站近 7 天气象数据表格弹窗（点击气象站时显示，3 小时间隔） -->
  <el-dialog
    v-model="weatherTableVisible"
    :title="weatherTableTitle"
    width="860px"
    top="8vh"
    append-to-body
    draggable
    :modal="false"
    modal-penetrable
    :lock-scroll="false"
    :close-on-click-modal="false"
    class="weather-history-dialog"
    @opened="onWeatherDialogOpened"
  >
    <!-- [新增] 近 7 天气象趋势折线图（ECharts：温度/湿度/风速/降水） -->
    <div ref="weatherChartRef" style="width: 100%; height: 280px; margin-bottom: 10px"></div>
    <el-table
      :data="weatherTableRows"
      v-loading="weatherTableLoading"
      max-height="300"
      size="small"
      stripe
      empty-text="暂无历史数据（等待采集器回填）"
    >
      <el-table-column prop="time_label" label="时间" min-width="130" />
      <el-table-column prop="temperature_c" label="温度(℃)" min-width="105" />
      <el-table-column prop="wind_speed_ms" label="风速(m/s)" min-width="110" />
      <el-table-column prop="humidity_pct" label="湿度(%)" min-width="100" />
      <el-table-column prop="precipitation_mm" label="降水(mm)" min-width="105" />
    </el-table>
  </el-dialog>
  <!-- 历史灾害点 / 古灾害链：点击事件点后的详情卡片（平台统一样式，居中显示） -->
  <el-dialog
    v-model="legacyEventVisible"
    width="620px"
    align-center
    append-to-body
    :close-on-click-modal="true"
    class="legacy-event-dialog"
  >
    <template #header>
      <div class="legacy-event-head">
        <span class="legacy-event-title" v-text="legacyEventTitle"></span>
        <span
          v-if="legacyEventBadge"
          class="legacy-event-badge"
          :style="{ background: legacyEventBadgeColor || '#38e1ff' }"
          v-text="legacyEventBadge"
        ></span>
      </div>
    </template>
    <div class="legacy-event-body">
      <div
        v-for="sec in legacyEventSections"
        :key="sec.title"
        class="legacy-event-section"
      >
        <div class="legacy-event-section-title" v-text="sec.title"></div>
        <div class="legacy-event-grid">
          <div
            v-for="row in sec.rows"
            :key="row.label"
            class="legacy-event-row"
            :class="{ 'legacy-event-row--wide': row.wide }"
          >
            <span class="legacy-event-label" v-text="row.label"></span>
            <span class="legacy-event-value" v-text="row.value"></span>
          </div>
        </div>
      </div>
      <div
        v-if="legacyEventHint"
        class="legacy-event-hint"
        v-text="legacyEventHint"
      ></div>
    </div>
  </el-dialog>
  <!-- 风险源判识模型规则表：由资源目录第 3 组打开 -->
  <el-dialog
    v-model="riskSourceRuleDialogVisible"
    width="min(1100px, 88vw)"
    top="7vh"
    append-to-body
    class="risk-source-rule-dialog"
  >
    <template #header>
      <div class="risk-source-dialog-head">
        <span class="risk-source-dialog-title">{{ riskSourceRuleTitle }}</span>
        <span class="risk-source-dialog-subtitle">冰川泥石流灾害链风险源判识模型 · 规则配置</span>
      </div>
    </template>
    <div v-if="riskSourceRuleType === 'summary'" class="risk-source-rule-summary">
      <div class="risk-source-flow">
        <div class="risk-source-flow-step"><b>01</b><span>母流域易发性</span><small>极高 → A1；高 → A2；中及以下 → A3</small></div>
        <div class="risk-source-flow-arrow">→</div>
        <div class="risk-source-flow-step"><b>02</b><span>沟谷细化与汇入口</span><small>关联 601 条沟谷、515 个正式汇入口</small></div>
        <div class="risk-source-flow-arrow">→</div>
        <div class="risk-source-flow-step"><b>03</b><span>CF 堵江判据</span><small>计算 FR、CF、K 与临界流量</small></div>
        <div class="risk-source-flow-arrow">→</div>
        <div class="risk-source-flow-step"><b>04</b><span>Ⅰ–Ⅳ级分级</span><small>A 发生条件 × B 堵江条件矩阵</small></div>
      </div>
      <div class="risk-source-formula-grid">
        <div><span>主河 / 泥石流单宽流量比</span><code>FR = (Qm / Bm) / (Qb / Bb)</code></div>
        <div><span>堵江综合判据</span><code>CF = ln(FR) − 0.883 × [1 − cos(θπ/180)]² − 2.587 × (γb / γm)</code></div>
        <div><span>临界流量比</span><code>K = exp(−8.572 − CF)</code></div>
        <div><span>判定条件</span><code>CF &lt; −8.572 或 K &gt; 1 → 可能堵江</code></div>
      </div>
      <div class="risk-source-note">
        <strong>数据口径：</strong>601 条细化沟谷中 515 条为正式 CF 评价沟谷，其余 86 条未直接汇入三大受纳主河或人工复核排除，<code>cf_val / fr_val / k_ratio / haz_lvl</code> 保持空值，不按 0 处理。
      </div>
    </div>
    <template v-else>
      <div v-if="riskSourceRuleError" class="risk-source-error">{{ riskSourceRuleError }}</div>
      <el-table
        v-else
        v-loading="riskSourceRuleLoading"
        :data="riskSourceRuleRows"
        height="560"
        size="small"
        border
        stripe
        empty-text="暂无规则数据"
      >
        <el-table-column
          v-for="column in riskSourceRuleColumns"
          :key="column"
          :prop="column"
          :label="column"
          min-width="140"
          show-overflow-tooltip
        />
      </el-table>
    </template>
  </el-dialog>

</template>
<script setup>
// import wkb from 'wkb'
// import wkx from 'wkx'
import * as Cesium from 'cesium'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'
import { Close } from '@element-plus/icons-vue'
import {
  watch,
  nextTick,
  ref,
  inject,
  computed,
  onMounted,
  onUpdated,
  onBeforeUnmount,
} from 'vue'
import { reactive } from 'vue'
import { getGeojson } from '../common/api/api.js'
import { isForecastEntity } from './mapPickGuards.js'
import { basinCodeMatches } from '../utils/glacierRiskChain'
import {
  BUILTIN_SPATIAL_FAVORITES,
  addCustomFavoritePoint,
  parseCustomFavoritePoints,
  removeCustomFavoritePoint,
} from '../utils/spatialFavorites.js'
import {
  extractRiskSourceLineStrings,
  riskSourceOverlayPriority,
} from '../utils/riskSourceOverlay.js'
import { buildAvainitFrames } from '../utils/avainitFrames.js'
import {
  AVAINIT_REGION_DYNAMICS_ALPHA,
  AVAINIT_REGION_FADE_END_ALPHA,
  AVAINIT_REGION_FADE_MID_PROGRESS,
  AVAINIT_REGION_FADE_MS,
  AVAINIT_REGION_FADE_START_ALPHA,
  AVAINIT_REGION_ORANGE_COLOR,
  AVAINIT_REGION_ORANGE_YELLOW_COLOR,
  AVAINIT_REGION_RED_COLOR,
  avainitRegionFadeAlpha,
  avainitRegionFadeOutlineAlpha,
  avainitRegionFadeProgress,
} from '../utils/avainitRegionFade.js'
import {
  clampPlaybackFrameIndex,
  displayToLogicalFrame,
  logicalToDisplayFrame,
  playbackEndDisplayIndex,
} from '../utils/dynamicsPlayback.js'
import { kuijuePaletteForScenario } from '../js/ascPalettes.js'
import {
  computeCesiumFallbackPlan,
  fillMissingHeights,
  serializeAsciiGrid,
} from '../utils/cesiumFallbackTerrain.js'
import proj4 from 'proj4'
import Dialog from '../js/dialog.js'
import { createGullyDamResultLayerManager, GULLY_DAM_RESULT_LEGEND_ID } from '../js/gullyDamResultLayer.js'
import { createIceRockRiskLayerManager, ICE_ROCK_RISK_LEGEND_ID } from '../js/iceRockRiskLayer.js'
import {
  attachDzdDevicePopup,
  buildDzdCameraView,
  disposeDzdDeviceOverlay,
  removeDzdDevicePopup,
  resolveDzdWaveFile,
} from '../js/dzdDeviceLifecycle.js'
import { createMonitoringFeedLayerManager } from '../js/monitoringFeedLayers.js'
import ZhJc from '../components/ZhJc.vue'
import LeTh from '../components/LeTh.vue'
import ZyMl from '../components/ZyMl.vue'
import MonitoringFeedPopup from '../components/MonitoringFeedPopup.vue'
import DynamicsPlaybackBar from '../components/DynamicsPlaybackBar.vue'
import { useSquareStore } from '../stores/squareStore'
// import { EventBus } from '@/event-bus'
import { emitter } from '../eventBus.js'
// import { Buffer } from 'buffer'
import { en, vi } from 'element-plus/es/locale/index.mjs'
import Heatmap3d from '../js/heatmap3d.js'
import axios from 'axios'
import MeasureDistance from '../js/MeasureDistance.js'
import MeasureArea from '../js/MeasureArea.js'
import MeasureManager from '../js/MeasureManager.js'
import RainEffectManager from '../js/RainEffectManager.js'
import { KrigingInstance } from '../js/krigingInstance.js'
import turf, { point } from 'turf'
import {
  parseWKB,
  parseWKBMultiLineString,
  parseWKBMultiPolygon,
  parseLineStringWKB,
} from '../utils/wkb.js'
import { createFloodLayer, updateTexture } from '../services/textureService.js'
import {
  loadHeatmap as svcLoadHeatmap,
  loadHeatmapFlood as svcLoadHeatmapFlood,
} from '../services/heatmapService.js'
import {
  fetchAllDevices,
  fetchLatestRecords,
  getLatestDevicesByIds,
  calculateDebrisFlow,
  addLayerDZDdevice,
  removeLayerDZDdevice,
  // [新增] 地震动波形接口（数据源与 TCPClient.java 的 CSV 输出一致）
  fetchDzdStatus,
  fetchDzdFiles,
  fetchDzdWave,
  predictDzd,
} from '../services/deviceService.js'
import {
  RISK_SOURCE_WMS_URL,
  RISK_SOURCE_WFS_URL,
  RISK_SOURCE_LAYER_MAP,
  RISK_SOURCE_LAYER_BY_WMS_NAME,
  RISK_SOURCE_LAYER_IDS,
  RISK_SOURCE_LEGENDS,
  RISK_SOURCE_FIELD_LABELS,
  RISK_SOURCE_PARENT_CHILDREN,
  RISK_SOURCE_RULE_MAP,
  riskSourceImageUrl,
  riskSourceThumbnailUrl,
  riskSourceRuleUrl,
} from '../config/riskSourceCatalog'
import {
  GEOSERVER_WMS_BESPOKE_LEGEND_LAYERS,
  geoserverWmsBaseName,
  getGeoserverWmsFieldLabels,
  getGeoserverWmsLabel,
  getGeoserverWmsLegend,
  isPlatformGeoserverWmsLayer,
} from '../config/geoserverWmsCatalog.js'
import {
  buildIceRockPointPopup,
  buildIceRockRasterPopup,
  buildIceRockVectorPopup,
} from '../utils/iceRockRiskPopup'
import {
  ICE_ROCK_SUSC_COLORS,
  ICE_ROCK_VQ_GRADE_COLORS,
  ICE_ROCK_VQ_GRADE_LABELS,
  ICE_ROCK_VQ_GRADE_ORDER,
} from '../utils/iceRockRiskChain.js'
import {
  getSeismicMarkerVisual,
  getSeismicPulseRadii,
} from './seismicMarkerVisual.js'
import { ElMessageBox } from 'element-plus'
// import { Popover } from 'ant-design-vue'

// import type { TableColumnCtx } from 'element-plus'
// import * as WKB from 'wkb'
// import * as wkx from 'wkx'

const viewer = inject('cesiumViewer')
const heatmapLayer = ref(null)
const layer17_guid = ref(null)
const monitoringFeedPopupRef = ref(null)
const monitoringFeedLayerManager = createMonitoringFeedLayerManager({
  Cesium,
  viewer,
  onOpen: async (kind, payload) => {
    const popup = monitoringFeedPopupRef.value
    if (!popup) return
    if (kind === 'weather') await popup.openWeather()
    else if (kind === 'seismic') await popup.openSeismic(payload)
    else if (kind === 'gnss') await popup.openGnss(payload)
  },
})

const handleMonitoringDeviceSelect = async payload => {
  const kind = ['gnss', 'seismic', 'weather'].includes(payload?.kind) ? payload.kind : 'gnss'
  const id = String(payload?.id || '').trim()
  if (!id) return
  const focused = await monitoringFeedLayerManager.focusDevice(kind, id)
  if (!focused) return
  const popup = monitoringFeedPopupRef.value
  if (!popup) return
  if (kind === 'gnss') await popup.openGnss({ stationId: id })
  else if (kind === 'seismic') await popup.openSeismic({ deviceId: id })
  else await popup.openWeather({ stationId: id })
}
onBeforeUnmount(() => {
  monitoringFeedLayerManager.cleanup()
  monitoringFeedPopupRef.value?.closeAll?.()
})
const layer4_guid = ref(null)
const layer5_guid = ref(null)
const entityInterval = ref(null)
const isChartVisible = ref(true) // 控制图表显示的标志

const data = ref(null)
const dialogs = ref()
// 气象站近 7 天数据表格弹窗（新增）
const weatherTableVisible = ref(false)
const weatherTableLoading = ref(false)
const weatherTableTitle = ref('近 7 天气象数据')
const weatherTableRows = ref([])
const weatherChartRef = ref(null) // [新增] 近 7 天趋势图容器
let weatherChartInstance = null // [新增] ECharts 实例
let weatherDialogResizeObserver = null
const dujiangImagePopup = ref(null) // 堵江点图片弹窗
const dujiangClickHandler = ref(null) // 堵江点点击事件处理器
// 历史灾害点 / 古灾害链：事件详情卡片（平台统一样式，居中显示）
const legacyEventVisible = ref(false)
const legacyEventTitle = ref('')
const legacyEventBadge = ref('')
const legacyEventBadgeColor = ref('')
const legacyEventSections = ref([])
const legacyEventHint = ref('')
const showLegacyEventPopup = ({
  title = '事件详情',
  badge = '',
  badgeColor = '',
  sections = [],
  hint = '',
}) => {
  legacyEventTitle.value = title
  legacyEventBadge.value = badge
  legacyEventBadgeColor.value = badgeColor
  legacyEventSections.value = (sections || [])
    .map(sec => ({
      title: sec.title || '',
      rows: (sec.rows || [])
        .map(r => (Array.isArray(r) ? { label: r[0], value: r[1] } : r))
        .filter(Boolean),
    }))
    .filter(sec => sec.rows.length)
  legacyEventHint.value = hint
  legacyEventVisible.value = true
}
// 获取 store 实例
const squareStore = useSquareStore()
const leftlong = ref(97.51465187373286)
const leftlat = ref(31.043538628515304)
const rightlong = ref(97.59842422060389)
const rightlat = ref(31.17398632290709)

const selectedIds = ref([])

//存储选中的时间
const selectedTime = ref([])

const hd = ref('')
const gray = ref('')
const rgb = ref('')
const redGradient = ref('')
const dangerLevel = ref('')
const pname = ref([])

// ---- 「数值计算模型集」里的静态数据卡片：与资源目录共用同一套加载逻辑 ----
// 卡片管辖的叶子节点（区域灾害本底数据 / 冰川泥石流风险源 / 人口分布 / 脆弱性 / 危险性 / 风险评估）
const DATA_LAYER_IDS = [
  611, 612, 613, 621, 622, 623, 732,
  721, 722, 723, 781, 782,
  741, 742, 743, 744, 745, 751, 752, 753, 754, 761, 762, 763, 77, 771, 783,
  ...RISK_SOURCE_LAYER_IDS,
]
// 父节点 -> 子节点：取消父节点勾选时一并卸载
const CATALOG_PARENT_CHILDREN = {
  // 基础地理空间数据 / 地形因子 / 设备 / 冰川 / 水文数据：取消父节点时一并卸载子图层
  1: [11, 12, 114, 115, 116],
  2: [21, 22, 23, 24],
  3: [31, 32, 33, 34, 35],
  4: [17],
  5: [16],
  6: [611, 612, 613, 621, 622, 623],
  61: [611, 612, 613],
  62: [621, 622, 623],
  7: [721, 722, 723, 731, 732, 733, 741, 742, 743, 744, 745,
      751, 752, 753, 754, 761, 762, 763, 77, 781, 782],
  71: [741, 742, 743, 744, 745, 761, 762, 763],
  72: [721, 722, 723],
  73: [731, 732, 733],
  75: [751, 752, 753, 754],
  78: [781, 782],
  ...RISK_SOURCE_PARENT_CHILDREN,
}
const dataLayerIds = ref([]) // 卡片当前勾选的叶子节点
// 灾害危险区划（风险源模型输出的 dangerLevel PNG）列表与当前选中项
const dangerLevelFiles = ref([])
const selectedDangerLevelFile = ref('')
let dangerLevelLayer = null
// 假设已处理的 p 值集合
const processedPValues = ref([])

// Cesium 容器引用
const cesiumContainer = ref(null)

const floodPrimitive = ref(null)
const frontTexture = ref(null)
const backTexture = ref(null)

const dialogVisible_disaster = ref(false)
const dialogVisible_searchdisaster = ref(false)
const dialogVisible_checkattribute = ref(false)
const dialogVisible_checkqxz = ref(false)

const chartVisible = ref(false) // displacement chart visibility
let displacementChart = null
let forecastHandler = null
let forecastEntityId = null
const currentPointId = ref(null) // current clicked point id
const form = reactive({
  name: '111',
  dcmd: '222',
  lssl: '333',
  slope: '444',
  hlxqsl: '555',
  pthhsmj: '666',
  elevation: '777',
  scale: '888',
  longitude: '',
  latitude: '',
})
const form_disastersearch = reactive({
  location: '林芝市',
  attribute: '地点',
  attributevalue: '林芝',
})

// 响应式数据
const drawer = ref(false)
const popupVisible = ref(false)
const currentEntity = ref(null)
const currentRecords = ref([])
const detectionResult = ref(false)
const resultArray = ref([])
const tableData = ref([
  {
    name: '',
    dcmd: '',
    lssl: '',
    slope: '',
    hlxqsl: '',
    pthhsmj: '',
    elevation: '',
    scale: '',
  },
])
const tableData_qxz = ref([
  {
    z_name: '',
    jyl: '',
    wind: '',
  },
])
//设置相机位置
const form_setPosition = reactive({
  longitude: 94.65348,
  latitude: 29.833531,
  height: 29515,
})

const SPATIAL_FAVORITES_STORAGE_KEY = 'zhlxt.spatialFavoritePoints.v1'
const favoritePointName = ref('')

const loadCustomSpatialFavoritePoints = () => {
  try {
    if (typeof localStorage === 'undefined') return []
    return parseCustomFavoritePoints(localStorage.getItem(SPATIAL_FAVORITES_STORAGE_KEY) || '')
  } catch (error) {
    return []
  }
}

const customSpatialFavoritePoints = ref(loadCustomSpatialFavoritePoints())
const spatialFavoritePoints = computed(() => [
  ...BUILTIN_SPATIAL_FAVORITES,
  ...customSpatialFavoritePoints.value,
])

const persistCustomSpatialFavoritePoints = () => {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SPATIAL_FAVORITES_STORAGE_KEY, JSON.stringify(customSpatialFavoritePoints.value))
    }
  } catch (error) {
    console.warn('[setPosition] 常用点位保存失败:', error)
  }
}
//「设置位置」的定位点实体：同一时间只保留最新一次确认生成的点位
const SET_POSITION_MARKER_ID = 'setPositionMarker'
let setPositionEntity = null

/**
 * 在地图上生成/刷新「设置位置」定位点（十进制度 WGS84，经度在前）。
 * 重复确认时先移除上一个点，避免点位越点越多；「清除实体」也会一并清掉。
 */
const upsertSetPositionMarker = (lon, lat) => {
  const v = viewer.value
  if (!v || !v.entities) return
  const exists = setPositionEntity || v.entities.getById(SET_POSITION_MARKER_ID)
  if (exists) {
    try {
      v.entities.remove(exists)
    } catch (e) {
      console.warn('[setPosition] 移除旧定位点失败:', e)
    }
  }
  setPositionEntity = v.entities.add({
    id: SET_POSITION_MARKER_ID,
    name: '目标位置 ' + lon.toFixed(5) + ', ' + lat.toFixed(5),
    position: Cesium.Cartesian3.fromDegrees(lon, lat),
    // 图钉样式与「历史堵江点 / 历史未堵江点 / 地震动设备」完全一致（同一张 positionBlue.png、同样 32px、底部锚点、贴地）
    billboard: {
      image: '/CS/img/positionBlue.png',
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      width: 32,
      height: 32,
    },
    // 文字沿用「地震动设备」的标签样式，保证整个平台标注风格统一
    label: {
      text: '目标位置 ' + lon.toFixed(5) + ', ' + lat.toFixed(5),
      font: '12px sans-serif',
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      outlineWidth: 2,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      pixelOffset: new Cesium.Cartesian2(0, -34),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
    },
  })
}
const loading = ref(false)
const errorMessage = ref('')
const searchKeyword = ref('')
const sortParams = reactive({
  prop: 'date',
  order: 'descending',
})

// 分页配置
const pagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
})

const boxStyle = ref({
  left: '0px',
  top: '0px',
  width: '0px',
  height: '0px',
  display: 'none',
  position: 'absolute',
  border: '2px solid red',
  backgroundColor: 'rgba(255,0,0,0.2)',
  pointerEvents: 'none',
})

const md = ref(null)
// [新增] 测量工具状态：'' | 'distance' | 'area'；实例复用以避免事件/内存泄漏
const activeMeasureTool = ref('')
let areaMeasureInstance = null
// const id =ref(null)
const popoverStatus_hover = ref({
  popover_measure: false,
  popover_polygon: false,
  popover_setPosition: false,
  popover_attribute: false,
  popover_searchattribute: false,
  popover_cleanentity: false,
  popover_allpoints: false,
})
const popoverStatus_click = ref({
  popover_measure: false,
  popover_polygon: false,
  popover_setPosition: false,
})
const clicked = ref(false)
const hovered = ref(false)
const hide = () => {
  clicked.value = false
  hovered.value = false
}
const handleHoverChange = (popoverKey, visible) => {
  // 步骤1：遍历对象，把所有 Popover 状态设为 false（关闭所有）
  Object.keys(popoverStatus_hover.value).forEach(key => {
    popoverStatus_hover.value[key] = false
  })
  // this.popoverKey = popoverKey
  // 步骤2：只把当前触发的 Popover 设为 visible（显示/隐藏当前）
  // console.log(popoverKey,visible)
  popoverStatus_hover.value[popoverKey] = visible
}
const handleClickChange = (popoverKey, visible) => {
  Object.keys(popoverStatus_click.value).forEach(key => {
    popoverStatus_click.value[key] = false
  })
  popoverStatus_click.value[popoverKey] = visible
}
const submit_setPosition = (favoriteName = '', successMessage = '') => {
  const lon = Number(form_setPosition.longitude)
  const lat = Number(form_setPosition.latitude)
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    ElMessage.error('请输入十进制度（WGS84）的经纬度数字，例如 94.65348 / 29.83353')
    return
  }
  if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
    ElMessage.error('经纬度超出范围（经度 -180~180，纬度 -90~90）')
    return
  }
  handleClickChange('popover_setPosition', false)

  // 确认后：在地图上生成定位点（取消则不生成）
  upsertSetPositionMarker(lon, lat)

  // 2. 相机跳转到目标区域：保留原来的斜俯视姿态，但把相机沿视线反方向后退，
  //    让「输入的经纬度」正好落在视野中心。
  //    原因：原来把相机直接放在该点上，俯角 -48.92°、垂直视场角 60°，
  //    相机正下方（-90°）落在取景范围之外，跳过去反而看不到这个点。
  const camAlt = Number(form_setPosition.height)
  const cameraAltitude = Number.isFinite(camAlt) && camAlt > 0 ? camAlt : 30000
  const headingDeg = 2.02 // 航向角
  const pitchDeg = 48.92 // 俯角（向下为正）
  const groundH = getGroundHeightMeters(lon, lat, 3000)
  const aboveGround = Math.max(500, cameraAltitude - (Number.isFinite(groundH) ? groundH : 3000))
  // 视线在地面上的水平投影长度：h / tan(俯角)
  const backDistance = aboveGround / Math.tan(Cesium.Math.toRadians(pitchDeg))
  const headingRad = Cesium.Math.toRadians(headingDeg)
  const cosLat = Math.max(0.05, Math.cos(Cesium.Math.toRadians(lat)))
  const camLat = lat + (-backDistance * Math.cos(headingRad)) / 111320
  const camLon = lon + (-backDistance * Math.sin(headingRad)) / (111320 * cosLat)
  viewer.value.camera.setView({
    // 位置：经纬度转笛卡尔坐标（视线中心对准目标点）
    destination: Cesium.Cartesian3.fromDegrees(camLon, camLat, cameraAltitude),
    // 姿态：heading/pitch/roll（弧度值）
    orientation: {
      heading: headingRad, // 航向角
      pitch: Cesium.Math.toRadians(-pitchDeg), // 俯仰角
      roll: Cesium.Math.toRadians(360.0), // 翻滚角
    },
  })
  ElMessage({
    message:
      successMessage ||
      (favoriteName
        ? `已定位到常用点位「${favoriteName}」：${lon.toFixed(5)}, ${lat.toFixed(5)}`
        : `已在 ${lon.toFixed(5)}, ${lat.toFixed(5)} 生成定位点并跳转（WGS84 十进制度）`),
    type: 'success',
  })
}

const selectFavoriteSetPosition = point => {
  form_setPosition.longitude = point.lon
  form_setPosition.latitude = point.lat
  submit_setPosition(point.name)
}

const saveFavoriteSetPosition = () => {
  const lon = Number(form_setPosition.longitude)
  const lat = Number(form_setPosition.latitude)
  const result = addCustomFavoritePoint(customSpatialFavoritePoints.value, {
    name: favoritePointName.value,
    lon,
    lat,
  })
  if (result.error) {
    ElMessage({ message: result.error, type: 'warning' })
    return
  }
  customSpatialFavoritePoints.value = result.points
  persistCustomSpatialFavoritePoints()
  favoritePointName.value = ''
  form_setPosition.longitude = result.point.lon
  form_setPosition.latitude = result.point.lat
  submit_setPosition(result.point.name, `已保存并定位到常用点位「${result.point.name}」`)
}

const removeFavoriteSetPosition = point => {
  if (!point || point.builtin) return
  customSpatialFavoritePoints.value = removeCustomFavoritePoint(customSpatialFavoritePoints.value, point.key)
  persistCustomSpatialFavoritePoints()
  ElMessage({ message: `已删除常用点位「${point.name}」`, type: 'success' })
}

const cancelSetPosition = () => {
  favoritePointName.value = ''
  handleClickChange('popover_setPosition', false)
}
onMounted(() => {
  // [新增] 注册"点击标记点查看属性"的拾取器
  nextTick(() => ensureDisasterPickHandler())
  // 预先读取「灾害危险区划」静态图层列表（模型集数据卡片使用）
  loadDangerLevelFiles()
  // viewer 由 MapLayout 初始化并通过 provide/inject 注入，此处无需再初始化 Cesium
  // 「冰川灾害链」模块已移除：不再初始化入口按钮（逻辑仍保留在 initChainButton/runChainCase 中）
  // initChainButton()
})

// 「地震动」目录下的设备树节点与 monitoring-feed 设备 ID 映射。
const SEISMIC_TREE_DEVICE_MAP = Object.freeze({
  341: '5200369',
  342: '5200374',
  343: '5200375',
  344: '5200376',
})
const resolveActiveSeismicDeviceIds = ids => {
  const active = new Set()
  const list = Array.isArray(ids) ? ids : []
  if (list.includes(34)) Object.values(SEISMIC_TREE_DEVICE_MAP).forEach(id => active.add(id))
  for (const [treeId, deviceId] of Object.entries(SEISMIC_TREE_DEVICE_MAP)) {
    if (list.includes(Number(treeId))) active.add(deviceId)
  }
  return [...active]
}

// 「GNSS」目录下的站点树节点与 monitoring-feed 站号映射。
const GNSS_TREE_STATION_MAP = Object.freeze({
  351: 'ZMN01',
  352: 'ZMN03',
  353: 'ZMN31',
  354: 'ZMN32',
})
const resolveActiveGnssStationIds = ids => {
  const active = new Set()
  const list = Array.isArray(ids) ? ids : []
  if (list.includes(35)) Object.values(GNSS_TREE_STATION_MAP).forEach(id => active.add(id))
  for (const [treeId, stationId] of Object.entries(GNSS_TREE_STATION_MAP)) {
    if (list.includes(Number(treeId))) active.add(stationId)
  }
  return [...active]
}

//选中与未选中图层
const checkedLayers = (ps, node) => {
  console.log('[checkedLayers] ps:', ps, 'node:', node)
  selectedIds.value = [...new Set(ps.filter(id => Number.isFinite(id) && id !== 0))]
  // 与「数值计算模型集」数据卡片同步：卡片只管这些叶子节点
  dataLayerIds.value = ps.filter(id => DATA_LAYER_IDS.includes(id))
  // 取消勾选：叶子节点直接卸载；父节点（如「灾害链风险源数据」「风险评估数据」）一并卸载其下所有子图层
  const offIds =
    node === null || node === undefined
      ? []
      : [node, ...(CATALOG_PARENT_CHILDREN[node] || [])]
  offIds.forEach(offId => {
    removeRiskSourceLayer(offId)
    switch (offId) {
    case 11:
      removeLayer1()
      break
    case 12:
      removeLayer2()
      break
    case 16:
      removeLayer_river()
      break
    case 17:
      removeLayer_glacier()
      break
    case 611:
      removeLayer_dangerLevel()
      break
    case 612:
      removeLayer4()
      break
    case 613:
      removeLayer5()
      break
    case 131:
      viewer.value.entities.removeById('2')
      break
    case 132:
      viewer.value.entities.removeById('3')
      break
    case 133:
      viewer.value.entities.removeById('4')
      break
    case 134:
      viewer.value.entities.removeById('5')
      break
    case 135:
      viewer.value.entities.removeById('6')
      break
    case 136:
      viewer.value.entities.removeById('7')
      break
    case 137:
      clearInterval(entityInterval.value)
      entityInterval.value = null
      // viewer.value.entities.removeAll()
      break
    case 21:
      removeLayer_dem()
      break
    case 22:
      removeLayer_slope()
      break
    case 23:
      removeLayer_aspect()
      break
    case 24:
      removeLayer_relief()
      break
    case 31:
      removeAllStations()
      break
    case 32:
      removeLayer_DZDdevice()
      break
    case 33:
      monitoringFeedLayerManager.removeWeatherLayer()
      monitoringFeedPopupRef.value?.closeWeather?.()
      break
    case 34:
      monitoringFeedLayerManager.removeSeismicLayer()
      monitoringFeedPopupRef.value?.closeSeismic?.()
      break
    case 35:
      monitoringFeedLayerManager.removeGnssLayer()
      monitoringFeedPopupRef.value?.closeGnss?.()
      break
    case 114:
      removeLayer_building()
      break
    case 115:
      removeLayer_population()
      break
    case 116:
      removeLayer_tianditu_road()
      break
    case 621:
      removeLayer_621()
      break
    case 622:
      removeLayer_622()
      break
    case 623:
      removeLayer_623()
      break
    case 711:
      removeLayer_HP_pop_Vulnerability()
      break
    case 712:
      removeLayer_NSL_pop_Vulnerability()
      break
    case 713:
      removeLayer_SH_pop_Vulnerability()
      break
    case 721:
      removeLayer_HP_Danger()
      break
    case 722:
      removeLayer_NSL_Danger()
      break
    case 723:
      removeLayer_SH_Danger()
      break
    case 731:
      removeLayer_domestic_build()
      break
    case 732:
      removeLayer_linzhi_pop()
      break
    case 733:
      removeLayer_motuo_traffic()
      break
    case 741:
      removeLayer_build_one()
      break
    case 742:
      removeLayer_build_two()
      break
    case 743:
      removeLayer_build_three()
      break
    case 744:
      removeLayer_build_masonry()
      break
    case 745:
      removeLayer_building_risk()
      break
    case 751:
      removeLayer_roadrisk_h()
      break
    case 752:
      removeLayer_roadrisk_m()
      break
    case 753:
      removeLayer_roadrisk_s()
      break
    case 754:
      removeLayer_road_risk()
      break
    case 761:
      removeLayer_bridge_d()
      break
    case 762:
      removeLayer_bridge_s()
      break
    case 763:
      removeLayer_bridge()
      break
    case 77:
      removeLayer_pop_risk()
      break
    case 781:
      removeLayer_linzi_hazard()
      break
    case 782:
      removeLayer_yigong_hazard()
      break
    case 771:
      removeLayer_linzhi_population_risk_result()
      break
    case 783:
      removeLayer_linzhi_hazard_assessment_result()
      break
      default:
        break
    }
  })

  // 取消勾选时从已处理集合中移除这些节点ID，确保重新勾选时可再次加载
  if (offIds.length) {
    processedPValues.value = processedPValues.value.filter(id => !offIds.includes(id))
  }

  // 计算差集：当前循环中新增的 p 值
  const newPValues = ps.filter(p => !processedPValues.value.includes(p))
  // console.log(ps)
  if (ps.length === 0) {
    console.warn('[checkedLayers] ps 为空，即将清除所有图层，node:', node)
    squareStore.closeSquare()
    setTrigrsResultLegend(false)
    processedPValues.value = []
    removeAllRiskSourceLayers()
    removeLayer1()
    removeLayer2()
    removeLayer4()
    removeLayer5()
    removeLayer_dem()
    removeLayer_slope()
    removeLayer_aspect()
    removeLayer_relief()
    removeLayer_DZDdevice()
    monitoringFeedLayerManager.removeAll()
    monitoringFeedPopupRef.value?.closeAll?.()
    removeLayer_river()
    removeLayer_glacier()
    // 停止动态图层定时器
    if (entityInterval.value) {
      clearInterval(entityInterval.value)
      entityInterval.value = null
    }
    // 只移除树图层管理的实体，避免误伤模型结果
    ;['2','3','4','5','6','7','h0','h1','h2','h3','h4','h5','h6','h7'].forEach(id => {
      if (viewer.value.entities.getById(id)) {
        viewer.value.entities.removeById(id)
      }
    })
  } else {
    // 遍历新增的 p 值并执行相应操作
    newPValues.forEach(p => {
      if (RISK_SOURCE_LAYER_MAP.has(Number(p))) {
        addRiskSourceLayer(p)
        return
      }
      switch (p) {
        case 11:
          addLayer1()
          // flyToWithRangeCheck(viewer.value, 95.0, 29.735)
          break
        case 12:
          addLayer2()
          // flyToWithRangeCheck(viewer.value, 95.0, 29.735)
          break
        case 16:
          addLayer_river()
          break
        case 17:
          addLayer_glacier()
          break
        case 131:
          // console.log('3小时图层打开')
          const match = hd.value.match(/^([^_]+)_/)
          console.log(match)
          if (match[1] === 'dangerLevel') {
            squareStore.openSquare()
            squareStore.openRisk()
          }
          const imgUrl = `/ng/${pname.value[0]}`
          viewer.value.entities.add({
            id: '2',
            rectangle: {
              coordinates: Cesium.Rectangle.fromDegrees(
                leftlong.value,
                leftlat.value,
                rightlong.value,
                rightlat.value,
              ),
              material: new Cesium.ImageMaterialProperty({
                image: imgUrl,
                repeat: new Cesium.Cartesian2(1.0, 1.0), // 图像重复方式
              }),
            },
          })
          flyToWithRangeCheck(viewer.value, leftlong.value, leftlat.value - 0.4)
          break
        case 132:
          // console.log('6小时图层打开')
          const match132 = hd.value.match(/^([^_]+)_/)
          if (match132[1] === 'dangerLevel') {
            squareStore.openSquare()
            squareStore.openRisk()
          }
          const imgUrl132 = `/ng/${pname.value[1]}`
          viewer.value.entities.add({
            id: '3',
            rectangle: {
              coordinates: Cesium.Rectangle.fromDegrees(
                leftlong.value,
                leftlat.value,
                rightlong.value,
                rightlat.value,
              ),
              material: new Cesium.ImageMaterialProperty({
                image: imgUrl132,
                repeat: new Cesium.Cartesian2(1.0, 1.0), // 图像重复方式
              }),
            },
          })
          flyToWithRangeCheck(viewer.value, leftlong.value, leftlat.value - 0.4)
          break
        case 137:
          const match137 = hd.value.match(/^([^_]+)_/)
          if (match137[1] === 'dangerLevel') {
            squareStore.openSquare()
            squareStore.openRisk()
          }
          // 获取 pname 的个数
          const pnameCount = pname.value.length
          // 当前的 pname 对应的图片地址
          // 定义一个初始 ID（从 h0 开始）
          let entityId = 'h0'
          // 定义定时加载函数
          let currentEntityIndex = 0
          entityInterval.value = setInterval(() => {
            // 删除上一个实体，如果有的话
            const existingEntity = viewer.value.entities.getById(entityId)
            if (existingEntity) {
              viewer.value.entities.removeById(entityId) // 删除当前实体
            }
            const imgUrl137 = `/ng/${pname.value[currentEntityIndex]}`
            // 使用 Cesium.Resource 加载图像
            const imageResource = new Cesium.Resource({
              url: imgUrl137,
            })
            imageResource
              .fetchImage()
              .then(image => {
                if (image && image.width > 0 && image.height > 0) {
                  // 如果图像有效，继续添加实体
                  viewer.value.entities.add({
                    id: entityId, // 使用当前的 entityId
                    rectangle: {
                      coordinates: Cesium.Rectangle.fromDegrees(
                        leftlong.value,
                        leftlat.value,
                        rightlong.value,
                        rightlat.value,
                      ),
                      material: new Cesium.ImageMaterialProperty({
                        image: imgUrl137,
                        repeat: new Cesium.Cartesian2(1.0, 1.0), // 图像重复方式
                      }),
                    },
                  })

                  // 飞行至目标位置
                  flyToWithRangeCheck(
                    viewer.value,
                    leftlong.value,
                    leftlat.value - 0.4,
                  )

                  // 更新 entityId 和索引
                  entityId = `h${currentEntityIndex + 1}` // id 从 h1 开始
                  currentEntityIndex++

                  // 如果加载到最后一个实体，重置索引，重新循环
                  if (currentEntityIndex >= pnameCount) {
                    currentEntityIndex = 0
                  }
                } else {
                  console.error('图像无效或尺寸为零：', imgUrl137)
                }
              })
              .catch(error => {
                console.error('图像加载失败：', error)
              })
          }, 3000) // 每隔 3 秒执行一次

          break
        case 21:
          addLayer_dem()
          break
        // default:
        case 22:
          addLayer_slope()
          break
        case 23:
          addLayer_aspect()
          break
        case 24:
          addLayer_relief()
          break
        case 31:
          addLayer_weatherstation()
          break
        case 32:
          // 使用 deviceService 中的封装方法，回调由本文件处理弹窗展示
          addlayer_DZDdevice()
          break
        case 33:
          monitoringFeedLayerManager.addWeatherLayer()
          break
        case 34:
          // 「地震动」父节点的勾选由下方 setSeismicDevices 按子节点统一同步，
          // 避免父节点和子节点重复加载。
          break
        case 35:
          // 「GNSS」父节点的勾选由下方 setGnssStations 按子节点统一同步，
          // 避免父节点和子节点重复加载。
          break
        case 114:
          addLayer_building()
          break
        case 115:
          addLayer_population()
          break
        case 116:
          addLayer_tianditu_road()
          break
        case 611:
          addLayer_dangerLevel()
          break
        case 612:
          addLayer4()
          break
        case 613:
          addLayer5()
          break
        case 621:
          addLayer_621()
          break
        case 622:
          addLayer_622()
          break
        case 623:
          addLayer_623()
          break
        case 711:
          addLayer_HP_pop_Vulnerability()
          break
        case 712:
          addLayer_NSL_pop_Vulnerability()
          break
        case 713:
          addLayer_SH_pop_Vulnerability()
          break
        case 721:
          addLayer_HP_Danger()
          break
        case 722:
          addLayer_NSL_Danger()
          break
        case 723:
          addLayer_SH_Danger()
          break
        case 731:
          addLayer_domestic_build()
          break
        case 732:
          addLayer_linzhi_pop()
          break
        case 733:
          addLayer_motuo_traffic()
          break
        case 741:
          addLayer_build_one()
          break
        case 742:
          addLayer_build_two()
          break
        case 743:
          addLayer_build_three()
          break
        case 744:
          addLayer_build_masonry()
          break
        case 745:
          addLayer_building_risk()
          break
        case 751:
          addLayer_roadrisk_h()
          break
        case 752:
          addLayer_roadrisk_m()
          break
        case 753:
          addLayer_roadrisk_s()
          break
        case 754:
          addLayer_road_risk()
          break
        case 761:
          addLayer_bridge_d()
          break
        case 762:
          addLayer_bridge_s()
          break
        case 763:
          addLayer_bridge()
          break
        case 77:
          addLayer_pop_risk()
          break
        case 781:
          addLayer_linzi_hazard()
          break
        case 782:
          addLayer_yigong_hazard()
          break
        case 771:
          addLayer_linzhi_population_risk_result()
          break
        case 783:
          addLayer_linzhi_hazard_assessment_result()
          break
      }
    })
    processedPValues.value = [
      ...new Set([...processedPValues.value, ...newPValues]),
    ]
    for (const p of ps) {
      if (p === 133) {
        const match = hd.value.match(/^([^_]+)_/)
        if (match[1] == 'dangerLevel') {
          // console.log('111')
          squareStore.openSquare()
          squareStore.openRisk()
        }
        var imgUrl = `/ng/${pname.value[2]}`
        viewer.value.entities.add({
          id: '4',
          rectangle: {
            coordinates: Cesium.Rectangle.fromDegrees(
              leftlong.value,
              leftlat.value,
              rightlong.value,
              rightlat.value,
            ),
            material: new Cesium.ImageMaterialProperty({
              image: imgUrl,
              repeat: new Cesium.Cartesian2(1.0, 1.0), // 图像重复方式
            }),
          },
        })
        flyToWithRangeCheck(viewer.value, leftlong.value, leftlat.value - 0.4)
      }
      if (p !== 133) {
        // console.log('111')
        viewer.value.entities.removeById('4')
      }
      if (p === 134) {
        const match = hd.value.match(/^([^_]+)_/)
        if (match[1] == 'dangerLevel') {
          // console.log('111')
          squareStore.openSquare()
          squareStore.openRisk()
        }
        var imgUrl = `/ng/${pname.value[3]}`
        viewer.value.entities.add({
          id: '5',
          rectangle: {
            coordinates: Cesium.Rectangle.fromDegrees(
              leftlong.value,
              leftlat.value,
              rightlong.value,
              rightlat.value,
            ),
            material: new Cesium.ImageMaterialProperty({
              image: imgUrl,
              repeat: new Cesium.Cartesian2(1.0, 1.0), // 图像重复方式
            }),
          },
        })
        flyToWithRangeCheck(viewer.value, leftlong.value, leftlat.value - 0.4)
      }
      if (p !== 134) {
        // console.log('111')
        viewer.value.entities.removeById('5')
      }
      if (p === 135) {
        const match = hd.value.match(/^([^_]+)_/)
        if (match[1] == 'dangerLevel') {
          // console.log('111')
          squareStore.openSquare()
          squareStore.openRisk()
        }
        var imgUrl = `/ng/${pname.value[4]}`
        viewer.value.entities.add({
          id: '6',
          rectangle: {
            coordinates: Cesium.Rectangle.fromDegrees(
              leftlong.value,
              leftlat.value,
              rightlong.value,
              rightlat.value,
            ),
            material: new Cesium.ImageMaterialProperty({
              image: imgUrl,
              repeat: new Cesium.Cartesian2(1.0, 1.0), // 图像重复方式
            }),
          },
        })
        flyToWithRangeCheck(viewer.value, leftlong.value, leftlat.value - 0.4)
      }
      if (p !== 135) {
        // console.log('111')
        viewer.value.entities.removeById('6')
      }
      if (p === 136) {
        const match = hd.value.match(/^([^_]+)_/)
        if (match[1] == 'dangerLevel') {
          // console.log('111')
          squareStore.openSquare()
          squareStore.openRisk()
        }
        var imgUrl = `/ng/${pname.value[5]}`
        viewer.value.entities.add({
          id: '7',
          rectangle: {
            coordinates: Cesium.Rectangle.fromDegrees(
              leftlong.value,
              leftlat.value,
              rightlong.value,
              rightlat.value,
            ),
            material: new Cesium.ImageMaterialProperty({
              image: imgUrl,
              repeat: new Cesium.Cartesian2(1.0, 1.0), // 图像重复方式
            }),
          },
        })
        flyToWithRangeCheck(viewer.value, leftlong.value, leftlat.value - 0.4)
      }
      if (p !== 136) {
        // console.log('111')
        viewer.value.entities.removeById('7')
      }
    }
  }
  const activeSeismicDeviceIds = resolveActiveSeismicDeviceIds(selectedIds.value)
  monitoringFeedLayerManager.setSeismicDevices(activeSeismicDeviceIds)
  if (!activeSeismicDeviceIds.length) monitoringFeedPopupRef.value?.closeSeismic?.()

  const activeGnssStationIds = resolveActiveGnssStationIds(selectedIds.value)
  monitoringFeedLayerManager.setGnssStations(activeGnssStationIds)
  if (!activeGnssStationIds.length) monitoringFeedPopupRef.value?.closeGnss?.()
}
// ---- 灾害危险区划（风险源模型输出的 dangerLevel_*.png，静态图层）----
/** 读取可用列表（后端扫描静态目录，返回时间、降雨历时与地理范围） */
const loadDangerLevelFiles = async () => {
  try {
    // 注意：MapHome 里没有引入 modelService，这里直接用 axios（与本文件其它接口一致）
    const resp = await axios.get('/testapi/admin/user/danger_level_list', {
      params: { limit: 40 },
      timeout: 30000,
    })
    dangerLevelFiles.value = Array.isArray(resp?.data?.items) ? resp.data.items : []
    if (dangerLevelFiles.value.length) {
      // 默认选中列表首项（第一位是平台固定危险区划）
      const exists = dangerLevelFiles.value.some(it => it.file === selectedDangerLevelFile.value)
      if (!selectedDangerLevelFile.value || !exists) {
        selectedDangerLevelFile.value = dangerLevelFiles.value[0].file
      }
    }
    return dangerLevelFiles.value.length
  } catch (e) {
    console.warn('[dangerLevel] 灾害危险区划列表读取失败:', e)
    return 0
  }
}

const removeLayer_dangerLevel = () => {
  const layers = viewer.value?.scene?.imageryLayers
  if (layers) {
    for (let i = layers.length - 1; i >= 0; i--) {
      const layer = layers.get(i)
      if (layer.dangerLevelTag) {
        try {
          layers.remove(layer, true)
        } catch (e) {
          console.warn('[dangerLevel] 移除图层失败:', e)
        }
      }
    }
  }
  dangerLevelLayer = null
  setTrigrsResultLegend(false)
}

const addLayer_dangerLevel = async fileName => {
  try {
  // 列表可能因为后端刚启动/未重启而为空：勾选时按需再拉一次
  if (!dangerLevelFiles.value.length) {
    await loadDangerLevelFiles()
  }
  const name = fileName || selectedDangerLevelFile.value
  let meta = dangerLevelFiles.value.find(item => item.file === name)
  if (!meta && dangerLevelFiles.value.length) {
    // 之前选中的结果文件已被清理时，回退到列表首项（通常为固定危险区划）
    meta = dangerLevelFiles.value[0]
    selectedDangerLevelFile.value = meta.file
  }
  if (!meta) {
    ElMessage({
      message:
        '暂无可用的灾害危险区划结果：请确认后端已启动（接口 /danger_level_list 可访问），' +
        '或先运行「风险源定量识别与表征模型」生成结果',
      type: 'warning',
      duration: 6000,
    })
    return
  }
  if (!viewer.value || !viewer.value.scene) {
    ElMessage({ message: '地图尚未初始化完成，请稍后再试', type: 'warning' })
    return
  }
  removeLayer_dangerLevel()
  const [west, south, east, north] = meta.bbox
  const rectangle = Cesium.Rectangle.fromDegrees(west, south, east, north)
  // 注意：当前 Cesium 版本要求 SingleTileImageryProvider 必须给 tileWidth/tileHeight
  const tileW = Number(meta.width) || 1024
  const tileH = Number(meta.height) || 1024
  const layer = viewer.value.scene.imageryLayers.addImageryProvider(
    new Cesium.SingleTileImageryProvider({
      url: meta.url,
      rectangle,
      tileWidth: tileW,
      tileHeight: tileH,
    }),
  )
  layer.dangerLevelTag = true
  dangerLevelLayer = layer
  selectedDangerLevelFile.value = meta.file || name
  const trigrsResultFile = String(meta.file || meta.url || name || '')
  setTrigrsResultLegend(trigrsResultFile.includes('dangerLevel_'))
  flyToResultRect(rectangle, 2000, 1.5)
  ElMessage({
    message: '已加载灾害危险区划：' + meta.timeText + (meta.durationText ? ' · ' + meta.durationText : ''),
    type: 'success',
    duration: 2500,
  })
  } catch (e) {
    // 该函数由 checkedLayers 触发（异步），这里兜住异常避免出现 Uncaught (in promise)
    console.error('[dangerLevel] 加载灾害危险区划失败:', e)
    ElMessage({
      message: '加载灾害危险区划失败：' + (e?.message || e),
      type: 'error',
      duration: 6000,
    })
  }
}

/**
 * 「数值计算模型集」数据卡片的勾选开关：与资源目录勾选走同一条管线
 * （同一个 checkedLayers → 同一套 addLayer_xxx / removeLayer_xxx）。
 */
const toggleDataLayer = ({ id, checked }) => {
  if (!DATA_LAYER_IDS.includes(id)) return
  const next = checked
    ? [...new Set([...dataLayerIds.value, id])]
    : dataLayerIds.value.filter(x => x !== id)
  dataLayerIds.value = next
  selectedIds.value = checked
    ? [...new Set([...selectedIds.value, id])]
    : selectedIds.value.filter(x => x !== id)
  const ps = [...new Set([...selectedIds.value, ...next])]
  // ps 为空时补一个无意义 id，避免触发「清空全部图层」分支
  checkedLayers(ps.length ? ps : [0], checked ? null : id)
}

/** 危险区划切换时间/降雨历时：未加载时只记录选择，加载中则立即换图 */
const changeDangerLevelFile = fileName => {
  selectedDangerLevelFile.value = fileName
  if (dangerLevelLayer) addLayer_dangerLevel(fileName)
}

// 范围检测逻辑
function flyToWithRangeCheck(
  viewer,
  targetLongitude,
  targetLatitude,
  rangeThreshold = 1,
) {
  // 获取当前相机中心的经纬度坐标
  // console.log(viewer)
  const cameraPosition = viewer.camera.positionCartographic
  const currentLongitude = Cesium.Math.toDegrees(cameraPosition.longitude)
  const currentLatitude = Cesium.Math.toDegrees(cameraPosition.latitude)

  // 计算与目标点的距离（经纬度差值）
  const longitudeDifference = Math.abs(currentLongitude - targetLongitude)
  const latitudeDifference = Math.abs(currentLatitude - targetLatitude)

  // 如果目标点在范围内，直接返回，不进行跳转
  if (
    longitudeDifference <= rangeThreshold &&
    latitudeDifference <= rangeThreshold
  ) {
    // console.log('Target location is within range, no jump performed.')
    return
  }

  // 如果超出范围，执行飞行跳转
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(
      targetLongitude,
      targetLatitude,
      50000,
    ),
    orientation: {
      heading: Cesium.Math.toRadians(0.0), //朝向
      pitch: Cesium.Math.toRadians(-40), //俯仰
      // pitch: Cesium.Math.toRadians(-90), //俯仰
      roll: 0.0, //滚转
    },
  })
}

async function loadShpFromBackend({
  filename,
  folder,
  endpoint = '/testapi/GBM',
}) {
  ElMessage.closeAll()
  ElMessage({ message: '请求后端处理 shapefile...', type: 'info', duration: 0 })

  try {
    const resp = await axios.post(
      endpoint,
      { filename, folder },
      { timeout: 120000 },
    )
    ElMessage.closeAll()

    if (!resp?.data) {
      ElMessage.error('后端返回为空')
      return null
    }

    if (resp.data.status && resp.data.status !== 'ok') {
      ElMessage.error(
        '后端处理失败：' + (resp.data.message || resp.data.status),
      )
      return null
    }

    // ✅ 获取 GeoJSON
    let geojson = resp.data.geojson || resp.data.data || resp.data
    if (typeof geojson === 'string') {
      try {
        geojson = JSON.parse(geojson)
      } catch (e) {
        console.warn('geojson 不是 JSON 字符串')
      }
    }

    // ✅ 加载到 Cesium
    const dataSource = await Cesium.GeoJsonDataSource.load(geojson, {
      clampToGround: false,
      stroke: Cesium.Color.WHITE.withAlpha(0),
      fill: Cesium.Color.WHITE.withAlpha(0),
      clampToGround: true,
    })

    debugPrintDataSourceEntities(dataSource, 3)

    // ✅ 应用易发等级符号化
    const applied = installSuscResultDataSource(dataSource)
    ElMessage.success(`图层加载完成，共 ${applied} 个实体已符号化`)
    viewer.value.flyTo(dataSource)

    return dataSource
  } catch (err) {
    ElMessage.closeAll()
    ElMessage.error('加载失败：' + (err?.message || err))
    console.error('loadShpFromBackend error', err)
    return null
  }
}

const SUSC_RESULT_LEGEND_ID = 'susc_result_legend'
const GULLY_DAM_RESULT_LEGEND_ID_VALUE = GULLY_DAM_RESULT_LEGEND_ID
let suscResultDataSource = null
let suscLegendDefinition = null
let gullyDamLegendDefinition = null
let iceRockLegendDefinition = null
const riskResultStage1Available = ref(false)
const riskResultStage2Available = ref(false)
const riskResultStage2Loaded = ref(false)
const riskResultDisplayMode = ref('stage1')
const iceRockRiskResultAvailable = ref(false)
const iceRockRiskDisplayMode = ref('stage1')
const iceRockRelatedSuId = ref('')
const iceRockRiskStats = ref(null)

const iceRockLegendForMode = (mode, stats = iceRockRiskStats.value) => {
  if (mode === 'stage2') {
    const counts = stats?.zoneSusceptibilityCounts || {}
    return {
      id: ICE_ROCK_RISK_LEGEND_ID,
      title: '冰岩崩易发等级',
      items: [
        { label: `低易发 (${counts[1] ?? 0})`, color: ICE_ROCK_SUSC_COLORS[1], shape: 'polygon' },
        { label: `中易发 (${counts[2] ?? 0})`, color: ICE_ROCK_SUSC_COLORS[2], shape: 'polygon' },
        { label: `高易发 (${counts[3] ?? 0})`, color: ICE_ROCK_SUSC_COLORS[3], shape: 'polygon' },
      ],
    }
  }
  if (mode === 'stage3') {
    const counts = stats?.pointVqCounts || {}
    return {
      id: ICE_ROCK_RISK_LEGEND_ID,
      title: '堵江试算结论',
      items: ICE_ROCK_VQ_GRADE_ORDER.map(key => ({
        label: `${ICE_ROCK_VQ_GRADE_LABELS[key]} (${counts[key] ?? 0})`,
        color: ICE_ROCK_VQ_GRADE_COLORS[key],
        shape: 'point',
      })),
    }
  }
  return {
    id: ICE_ROCK_RISK_LEGEND_ID,
    title: '斜坡与崩滑易发',
    items: [
      { label: '低易发 (4,949)', color: '#4c9be8', shape: 'polygon' },
      { label: '中易发 (3,556)', color: '#f2b84b', shape: 'polygon' },
      { label: '高易发 (2,099)', color: '#e45b5b', shape: 'polygon' },
    ],
  }
}

const getSuscResultDataSources = () => {
  const sources = new Set()
  if (suscResultDataSource) sources.add(suscResultDataSource)
  const collection = viewer.value?.dataSources
  if (collection) {
    for (let index = 0; index < collection.length; index++) {
      const source = collection.get(index)
      if (
        source?.suscResultTag ||
        source?.entities?.values?.some?.(entity => entity?.suscResultTag)
      ) {
        sources.add(source)
      }
    }
  }
  return [...sources]
}

function installSuscResultDataSource(dataSource) {
  if (!dataSource) return 0
  for (const source of getSuscResultDataSources()) {
    if (source === dataSource) continue
    try {
      viewer.value?.dataSources?.remove(source, true)
    } catch (error) {}
  }
  if (viewer.value?.dataSources && !viewer.value.dataSources.contains(dataSource)) {
    viewer.value.dataSources.add(dataSource)
  }
  dataSource.suscResultTag = true
  suscResultDataSource = dataSource
  for (const entity of dataSource.entities?.values || []) entity.suscResultTag = true
  const applied = applySuscSymbology(dataSource)
  ensureSuscResultClickHandler()
  setRiskResultDisplayMode('stage1')
  return applied
}

function refreshRiskResultLegends() {
  const base = legendLayers.value.filter(item =>
    item.id !== SUSC_RESULT_LEGEND_ID &&
    item.id !== GULLY_DAM_RESULT_LEGEND_ID_VALUE &&
    item.id !== ICE_ROCK_RISK_LEGEND_ID,
  )
  const mode = riskResultDisplayMode.value
  if (mode !== 'stage2' && riskResultStage1Available.value && suscLegendDefinition) {
    base.push(mode === 'overlay'
      ? { ...suscLegendDefinition, title: '易发性等级（叠加背景）' }
      : suscLegendDefinition)
  }
  if (mode !== 'stage1' && riskResultStage2Available.value && gullyDamLegendDefinition) {
    base.push(mode === 'overlay'
      ? { ...gullyDamLegendDefinition, title: '堵江预测等级（叠加前景）' }
      : gullyDamLegendDefinition)
  }
  if (iceRockLegendDefinition) base.push(iceRockLegendDefinition)
  legendLayers.value = base
}

function applySuscOverlayPresentation(enabled) {
  if (!suscResultDataSource?.entities) return
  const now = Cesium.JulianDate.now()
  for (const entity of suscResultDataSource.entities.values) {
    const style = entity.suscStyle
    if (!style || !entity.polygon) continue
    const levelColor = Cesium.Color.fromCssColorString(style.color)
    const fillAlpha = enabled ? 0.5 : style.alpha
    entity.polygon.fill = true
    entity.polygon.material = new Cesium.ColorMaterialProperty(levelColor.withAlpha(fillAlpha))
    entity.polygon.outline = true
    const outlineColor = levelColor.withAlpha(enabled ? 0.85 : 1.0)
    try {
      entity.polygon.outlineColor = new Cesium.ConstantProperty(outlineColor)
    } catch (err) {
      entity.polygon.outlineColor = outlineColor
    }
  }
}

function setRiskResultDisplayMode(mode) {
  const next = ['stage1', 'stage2', 'overlay'].includes(mode) ? mode : 'stage2'
  riskResultDisplayMode.value = next
  const suscVisible = next !== 'stage2'
  for (const source of getSuscResultDataSources()) source.show = suscVisible
  if (suscResultDataSource) applySuscOverlayPresentation(next === 'overlay')
  gullyDamResultManager.setOverlayMode(next === 'overlay')
  gullyDamResultManager.setVisible(next !== 'stage1')
  raiseRiskSourceOverlayLayers()
  refreshRiskResultLegends()
}

function renderSuscLegend(counts, total) {
  const items = Object.values(counts || {})
    .sort((a, b) => b.order - a.order)
    .map(item => ({
      label: item.label + '易发 · ' + item.count,
      color: item.color,
      shape: 'polygon',
    }))
  suscLegendDefinition = items.length && total
    ? { id: SUSC_RESULT_LEGEND_ID, title: '易发性等级（子流域）', items }
    : null
  riskResultStage1Available.value = Boolean(suscLegendDefinition)
  refreshRiskResultLegends()
}

let suscResultClickHandler = null

function ensureSuscResultClickHandler() {
  if (suscResultClickHandler || !viewer.value?.scene) return
  suscResultClickHandler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)
  suscResultClickHandler.setInputAction(movement => {
    if (isMapPickBlocked()) return
    const picked = viewer.value.scene.pick(movement.position)
    const entity = Cesium.defined(picked) && picked.id ? picked.id : null
    if (!entity?.suscResultTag) return
    const props = entity.properties?.getValue?.(Cesium.JulianDate.now()) || {}
    const code = props.Id ?? props.id ?? props.basin_code ?? props.sample_id ?? '—'
    const level = props.susc_class ?? props.class ?? props.susc ?? '—'
    const probability = props.probability ?? props.prob ?? props.pred ?? null
    const rows = []
    rows.push(['流域编号', code])
    rows.push(['易发性等级', level])
    if (probability !== null) rows.push(['发生概率', probability])
    const known = new Set(['Id', 'id', 'basin_code', 'sample_id', 'susc_class', 'class', 'susc', 'probability', 'prob', 'pred'])
    Object.entries(props)
      .filter(([key, value]) => !known.has(key) && value !== null && value !== undefined && value !== '')
      .slice(0, 12)
      .forEach(([key, value]) => rows.push([key, value]))
    showPointInfoPopup({
      title: '流域 ' + code,
      badge: String(level),
      badgeColor: String(level).includes('极高') || String(level).toLowerCase().includes('very high') ? '#d43030' : '#e68d1a',
      rows,
      hint: '可进入阶段二查看该流域细化沟谷与汇入口堵江判识结果。',
      actions: [
        {
          label: '编辑参数并试算',
          onClick: () => emitter.emit('risk-chain:open-basin-scenario', { ...props, Id: code }),
        },
        {
          label: '查看关联沟谷',
          onClick: () => emitter.emit('risk-chain:open-child-gullies', String(code)),
        },
      ],
    })
    viewer.value.selectedEntity = undefined
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
}

function applySuscSymbology(dataSource) {
  console.log(
    'applySuscSymbology: called',
    !!dataSource,
    dataSource?.entities?.values?.length ?? 0,
  )

  if (!dataSource?.entities) {
    console.warn('applySuscSymbology: dataSource 或 entities 缺失')
    return 0
  }

  const entities = dataSource.entities.values
  const now = Cesium.JulianDate.now()

  // 与平台「风险图例」对齐的 5 级色带：极高=红、高=橙、中=黄、低=蓝（+极低=绿）
  // 低等级透明度低、高等级透明度高，保留底图地形纹理的同时突出危险区
  const ramp = {
    // label/order 供地图图例显示与排序使用
    // 英文下划线形式
    very_low: { color: '#43a047', alpha: 0.45, label: '极低', order: 1 }, // 绿色
    verylow: { color: '#43a047', alpha: 0.45, label: '极低', order: 1 },
    low: { color: '#2a82e4', alpha: 0.55, label: '低', order: 2 }, // 蓝色
    middle: { color: '#e6c300', alpha: 0.68, label: '中', order: 3 }, // 黄色
    midlle: { color: '#e6c300', alpha: 0.68, label: '中', order: 3 }, // 容错拼写
    medium: { color: '#e6c300', alpha: 0.68, label: '中', order: 3 },
    high: { color: '#e68d1a', alpha: 0.8, label: '高', order: 4 }, // 橙色
    very_high: { color: '#d43030', alpha: 0.9, label: '极高', order: 5 }, // 红色
    veryhigh: { color: '#d43030', alpha: 0.9, label: '极高', order: 5 },

    // 中文 key（根据 debug 输出）
    极低: { color: '#43a047', alpha: 0.45, label: '极低', order: 1 },
    低: { color: '#2a82e4', alpha: 0.55, label: '低', order: 2 },
    中: { color: '#e6c300', alpha: 0.68, label: '中', order: 3 },
    中等: { color: '#e6c300', alpha: 0.68, label: '中', order: 3 },
    高: { color: '#e68d1a', alpha: 0.8, label: '高', order: 4 },
    极高: { color: '#d43030', alpha: 0.9, label: '极高', order: 5 },
  }

  // 优先查找的字段名（把 class 放首位）
  const candidateKeys = [
    'class',
    'susc_class',
    'susc class',
    'suscClass',
    'susc',
  ]

  // ASCII 归一化备用（保留 a-z0-9_）
  const normalize = s =>
    String(s || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '')

  const getClassValue = entity => {
    if (!entity.properties) return null
    const propNames =
      entity.properties.propertyNames || Object.keys(entity.properties || {})

    // 按候选字段优先读取（不做去除中文的归一化）
    for (const key of candidateKeys) {
      for (const pn of propNames) {
        try {
          if (pn === key || normalize(pn) === normalize(key)) {
            const p = entity.properties[pn]
            const raw =
              p?._value ??
              (typeof p?.getValue === 'function' ? p.getValue(now) : undefined)
            if (raw !== undefined && raw !== null) return String(raw).trim()
          }
        } catch (e) {
          // 忽略单个属性读取错误
        }
      }
    }

    // 兜底：返回第一个非 id 的属性值（原始字符串）
    for (const pn of propNames) {
      try {
        if (/^id$/i.test(pn)) continue
        const p = entity.properties[pn]
        const raw =
          p?._value ??
          (typeof p?.getValue === 'function' ? p.getValue(now) : undefined)
        if (raw !== undefined && raw !== null) return String(raw).trim()
      } catch (e) {}
    }
    return null
  }

  let applied = 0
  // 各等级块数统计（用于生成地图图例）
  const counts = {}
  const bumpCount = style => {
    const key = style.label
    if (!counts[key]) {
      counts[key] = {
        label: style.label,
        color: style.color,
        order: style.order,
        count: 0,
      }
    }
    counts[key].count++
  }
  for (const e of entities) {
    try {
      const rawVal = getClassValue(e)
      if (!rawVal) continue

      // 三种尝试顺序：原始值（支持中文）、小写原始值（支持英文字母）、下划线归一化
      const rawTrim = rawVal
      const rawLower = String(rawVal).toLowerCase()
      const keyNorm = normalize(rawLower)

      const style = ramp[rawTrim] || ramp[rawLower] || ramp[keyNorm]
      if (!style) {
        // 便于调试：若没有匹配到样式，打印一次（可删除生产环境）
        // console.debug('applySuscSymbology: 未匹配等级 key', rawVal, { rawTrim, rawLower, keyNorm });
        continue
      }

      bumpCount(style)

      const color = Cesium.Color.fromCssColorString(style.color).withAlpha(
        style.alpha,
      )
      e.suscStyle = style
      e.suscFillColor = color

      if (e.polygon) {
        // 移除高度设置，保持 clampToGround 效果
        e.polygon.material = new Cesium.ColorMaterialProperty(color)
        e.polygon.fill = true
        // 不再逐块描黑边（子流域数量多时会呈碎片网格感）：
        // 改用同色描边，既掩盖相邻色块之间的细缝，又保留等级边界
        e.polygon.outline = true
        const edgeColor = Cesium.Color.fromCssColorString(style.color)
        try {
          e.polygon.outlineColor = new Cesium.ConstantProperty(edgeColor)
        } catch (err) {
          try {
            e.polygon.outlineColor = edgeColor
          } catch (e) {}
        }
      } else if (e.polyline) {
        e.polyline.material = new Cesium.PolylineGlowMaterialProperty({
          color,
          glowPower: 0.2,
        })
        const w =
          typeof e.polyline.width?.getValue === 'function'
            ? e.polyline.width.getValue(now)
            : e.polyline.width || 3
        e.polyline.width = w || 3
      } else if (e.point) {
        e.point.color = new Cesium.ConstantProperty(color)
        if (e.billboard) e.billboard.color = color
      }
      applied++
    } catch (err) {
      console.warn('applySuscSymbology: 单个实体着色失败', e?.id, err)
    }
  }

  console.log(
    `applySuscSymbology: success, applied ${applied} / ${entities.length}`,
  )
  // 与配色一一对应的地图图例（显示各等级块数与占比）
  renderSuscLegend(counts, applied)
  return applied
}

function debugPrintDataSourceEntities(dataSource, sampleCount = 5) {
  if (!dataSource?.entities) {
    console.warn('debug: dataSource 或 entities 缺失')
    return
  }

  const entities = dataSource.entities.values
  console.log(`🧩 debug: entities total = ${entities.length}`)

  const now = Cesium.JulianDate.now()
  const max = Math.min(sampleCount, entities.length)

  for (let i = 0; i < max; i++) {
    const e = entities[i]
    console.group(`Entity [${i}] id=${e.id || '(无)'}`)
    const names = e.properties?.propertyNames || Object.keys(e.properties || {})
    console.log('属性名:', names)

    for (const n of names) {
      try {
        const p = e.properties[n]
        const val =
          p?._value ??
          (typeof p?.getValue === 'function' ? p.getValue(now) : undefined)
        console.log(`  ${n}:`, val)
      } catch (err) {
        console.warn(`  ${n} 读取失败`, err)
      }
    }

    const suspectKeys = ['susc', 'susc_class', 'class', '易发性']
    for (const k of suspectKeys) {
      try {
        const v =
          e.properties?.[k]?._value ?? e.properties?.[k]?.getValue?.(now)
        if (v !== undefined) console.log(`  → ${k} 值:`, v)
      } catch {}
    }

    console.groupEnd()
  }

  if (entities.length > max) {
    console.log(
      `（已省略 ${entities.length - max} 个实体，增加 sampleCount 可查看更多）`,
    )
  }
}

//处理LeTh组件传递的时间
const handleTimeSelected = time => {
  // console.log(time)
  // selectedTime.value = time[0]
  selectedTime.value = []
  for (let t of time) {
    selectedTime.value.push(t) //打印每个选中的时间（秒数）
    // console.log(t)
  }
  // console.log(selectedTime.value)
}

const openLayers = async params => {
  // 保留原有功能：兼容 params 为空、pnames 不是数组等情况
  // 原始逻辑：处理 pnames、判断 dangerLevel、调用 addLayer3 并设置 selectedIds
  try {
    if (!params) {
      console.warn('openLayers: params is empty')
      return
    }
    if (params.clearSuscResult) {
      if (suscResultDataSource && viewer.value?.dataSources) {
        viewer.value.dataSources.remove(suscResultDataSource, true)
      }
      suscResultDataSource = null
      suscLegendDefinition = null
      riskResultStage1Available.value = false
      refreshRiskResultLegends()
      return
    }
    if (params.clearGullyDamResult) {
      gullyDamResultManager.remove()
      riskResultStage2Loaded.value = false
      if (riskResultStage1Available.value) setRiskResultDisplayMode('stage1')
      return
    }
    if (params.gullyDamResult) {
      await gullyDamResultManager.load(params.gullyDamResult, params.gullyDamSummary)
      riskResultStage2Loaded.value = true
      setRiskResultDisplayMode(params.preserveSuscUnderlay ? 'overlay' : 'stage2')
      return
    }

    const { leftlat, leftlong, rightlat, rightlong, pnames } = params

    // 处理 pname 列表，兼容单个字符串或数组或未提供
    if (pnames) {
      if (Array.isArray(pnames)) {
        pname.value.push(...pnames)
      } else {
        pname.value.push(pnames)
      }
    } else {
      // 如果没有 pnames，不影响原有其它流程
      console.warn('openLayers: pnames is not provided')
    }
    // 与原逻辑相同：逆序排列
    if (pname.value.length > 1) pname.value.reverse()

    // 取第一个用于判断 dangerLevel / addLayer3（安全读取）
    const firstPname =
      Array.isArray(pnames) && pnames.length > 0
        ? pnames[0]
        : typeof pnames === 'string'
          ? pnames
          : pname.value[0] || null

    if (firstPname) {
      const match =
        firstPname && firstPname.match ? firstPname.match(/^([^_]+)_/) : null
      if (match && match[1] === 'dangerLevel') {
        squareStore.openSquare()
        squareStore.openRisk()
      } else {
        squareStore.closeRisk()
      }
    }

    // 仅在有完整四角坐标和第一个 pname 时调用 addLayer3（与原行为一致且更安全）
    if (
      leftlat !== undefined &&
      leftlong !== undefined &&
      rightlat !== undefined &&
      rightlong !== undefined &&
      firstPname
    ) {
      addLayer3(leftlat, leftlong, rightlat, rightlong, firstPname)
      selectedIds.value = [131]
    } else {
      // 若坐标或 pname 不完整，仍保留原行为但不调用会导致错误的代码
      console.warn(
        'openLayers: incomplete coordinates or pname, skipped addLayer3',
      )
    }
  } catch (err) {
    console.error('openLayers 原始逻辑执行错误：', err)
  }

  // 新增：兼容处理后端返回的 processResp
  if (params) {
    const pr = params.processResp
    if (pr) {
      try {
        console.log('openLayers: processResp detected', pr)

        let maybeGeo = pr.geojson ?? pr.data ?? pr.geoJson ?? pr.result ?? pr
        if (Array.isArray(maybeGeo)) {
          maybeGeo = maybeGeo.length > 0 ? maybeGeo[0] : null
        }

        if (maybeGeo) {
          let geojsonObj = null
          if (typeof maybeGeo === 'string') {
            try { geojsonObj = JSON.parse(maybeGeo) } catch (e) { geojsonObj = null }
          } else if (typeof maybeGeo === 'object') {
            geojsonObj = maybeGeo
          }

          if (geojsonObj) {
            const dataSource = await Cesium.GeoJsonDataSource.load(geojsonObj, {
              clampToGround: true, strict: false,
            })
            try { installSuscResultDataSource(dataSource) } catch (err) {
              console.warn('安装易发性结果图层失败:', err)
            }
            viewer.value.flyTo(dataSource)
            ElMessage({ message: '后端返回的 GeoJSON 已加载', type: 'success' })
            return
          }
        }

        const filename = pr.filename || pr.savedFilename || params.uploadResp?.savedFilename || params.uploadResp?.filename
        const folder = pr.folder || params.uploadResp?.folder || ''
        if (filename) {
          await loadShpFromBackend({ filename, folder, endpoint: '/testapi/GBM' })
          return
        }
        console.warn('openLayers: processResp 未包含可解析的 geojson 或 filename')
      } catch (err) {
        console.error('openLayers 处理 processResp 时出错：', err)
      }
    }
  }

  // 泥石流启动物源计算模型结果：仅最后一帧
  try {
    if (params?.sdpResult) {
      // 兼容单对象（当前）与 frames 数组（旧版，取最后一帧）
      const sdp = params.sdpResult
      const frame = (Array.isArray(sdp.frames) && sdp.frames.length)
        ? sdp.frames[sdp.frames.length - 1]
        : sdp
      if (!frame || !frame.imageBase64) {
        console.warn('[SDP] 无有效结果')
        return
      }
      const { imageBase64, minLng, minLat, maxLng, maxLat } = frame
      console.log('openLayers: SDP result', { minLng, minLat, maxLng, maxLat })

      const imLayers = viewer.value.scene.imageryLayers
      for (let i = imLayers.length - 1; i >= 0; i--) {
        const layer = imLayers.get(i)
        if (layer.sdpResultTag) imLayers.remove(layer)
      }

      const img = new Image()
      img.onload = () => {
        // 用 Canvas 去掉白色背景（NoData 区域变透明）
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const d = imageData.data
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 250 && d[i+1] > 250 && d[i+2] > 250) d[i+3] = 0
        }
        ctx.putImageData(imageData, 0, 0)
        const cleanUrl = canvas.toDataURL('image/png')

        const provider = new Cesium.SingleTileImageryProvider({
          url: cleanUrl,
          rectangle: Cesium.Rectangle.fromDegrees(minLng, minLat, maxLng, maxLat),
          tileWidth: img.width,
          tileHeight: img.height,
        })
        const addedLayer = imLayers.addImageryProvider(provider)
        addedLayer.sdpResultTag = true
        viewer.value.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees((minLng + maxLng) / 2, (minLat + maxLat) / 2, 7299),
          orientation: { heading: Cesium.Math.toRadians(56.34), pitch: Cesium.Math.toRadians(-31), roll: 0.0 },
        })
        // 清除旧图例并绘制 ZMAX 图例
        if (sdpLegendEl) { sdpLegendEl.remove(); sdpLegendEl = null }
        const legendColors = [
          { color: '#f5f0b0', label: '10–25 m', desc: '极少物源' },
          { color: '#f0c030', label: '25–50 m', desc: '少量物源' },
          { color: '#f08020', label: '50–80 m', desc: '中等物源' },
          { color: '#d03010', label: '80–110 m', desc: '大量物源' },
          { color: '#5c1010', label: '110–131 m', desc: '巨量物源' },
        ]
        sdpLegendEl = document.createElement('div')
        sdpLegendEl.style.cssText = 'position:fixed;bottom:30px;left:30px;z-index:999;background:rgba(0,0,0,0.8);border:1px solid #38e1ff;border-radius:6px;padding:10px 14px;color:#fff;font-size:12px;'
        sdpLegendEl.innerHTML = `
          <div style="font-weight:600;margin-bottom:6px;color:#38e1ff">物源深度</div>
          ${legendColors.map(c => `
            <div style="display:flex;align-items:center;gap:8px;margin:3px 0">
              <span style="width:20px;height:14px;background:${c.color};border-radius:2px;flex-shrink:0"></span>
              <span style="min-width:70px">${c.label}</span>
              <span style="color:#999;font-size:11px">${c.desc}</span>
            </div>
          `).join('')}
          <div id="sdp-legend-close" style="position:absolute;top:2px;right:8px;cursor:pointer;color:#999">×</div>
        `
        document.body.appendChild(sdpLegendEl)
        sdpLegendEl.querySelector('#sdp-legend-close').onclick = () => { sdpLegendEl.remove(); sdpLegendEl = null }

        ElMessage({ message: '泥石流起动区深度结果已加载', type: 'success' })
      }
      img.onerror = () => {
        console.error('SDP PNG 加载失败')
        ElMessage({ message: 'PNG 图片加载失败', type: 'error' })
      }
      img.src = `data:image/png;base64,${imageBase64}`
    }
  } catch (e) {
    console.error('加载 SDP 结果失败:', e)
  }
}
function showSdpResultLayer(sdpResult) {
  const sdp = (sdpResult && sdpResult.frames && sdpResult.frames.length) ? sdpResult.frames[sdpResult.frames.length - 1] : sdpResult
  if (!sdp || !sdp.imageBase64) { console.warn('[SDP] 无有效结果'); return }
  const { imageBase64, minLng, minLat, maxLng, maxLat } = sdp
  const imLayers = viewer.value.scene.imageryLayers
  for (let i = imLayers.length - 1; i >= 0; i--) { const l = imLayers.get(i); if (l.sdpResultTag) imLayers.remove(l) }
  const img = new Image()
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = img.width; canvas.height = img.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    for (let i = 0; i < d.length; i += 4) { if (d[i] > 250 && d[i+1] > 250 && d[i+2] > 250) d[i+3] = 0 }
    ctx.putImageData(ctx.getImageData(0, 0, canvas.width, canvas.height), 0, 0)
    const cleanUrl = canvas.toDataURL('image/png')
    const provider = new Cesium.SingleTileImageryProvider({ url: cleanUrl, rectangle: Cesium.Rectangle.fromDegrees(minLng, minLat, maxLng, maxLat), tileWidth: img.width, tileHeight: img.height })
    const addedLayer = imLayers.addImageryProvider(provider)
    addedLayer.sdpResultTag = true
    viewer.value.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees((minLng + maxLng) / 2, (minLat + maxLat) / 2, 7299) })
    if (sdpLegendEl) { sdpLegendEl.remove(); sdpLegendEl = null }
    const legendColors = [ { color: '#f5f0b0', label: '10–25 m', desc: '极少物源' }, { color: '#f0c030', label: '25–50 m', desc: '少量物源' }, { color: '#f08020', label: '50–80 m', desc: '中等物源' }, { color: '#d03010', label: '80–110 m', desc: '大量物源' }, { color: '#5c1010', label: '110–131 m', desc: '巨量物源' } ]
    sdpLegendEl = document.createElement('div')
    sdpLegendEl.style.cssText = 'position:fixed;bottom:30px;left:30px;z-index:999;background:rgba(0,0,0,0.8);border:1px solid #38e1ff;border-radius:6px;padding:10px 14px;color:#fff;font-size:12px;'
    sdpLegendEl.innerHTML = `<div style="font-weight:600;margin-bottom:6px;color:#38e1ff">物源深度</div>` + legendColors.map(c => `<div style="display:flex;align-items:center;gap:8px;margin:3px 0"><span style="width:20px;height:14px;background:${c.color};border-radius:2px;flex-shrink:0"></span><span style="min-width:70px">${c.label}</span><span style="color:#999;font-size:11px">${c.desc}</span></div>`).join('')
    document.body.appendChild(sdpLegendEl)
    ElMessage({ message: '泥石流起动区深度结果已加载', type: 'success' })
  }
  img.onerror = () => { console.error('SDP PNG 加载失败'); ElMessage({ message: 'PNG 图片加载失败', type: 'error' }) }
  img.src = `data:image/png;base64,${imageBase64}`
}

// 失稳源区做 3 秒浅红→深红渐显；动力学帧接管后降低填充透明度，避免遮挡结果。
let avainitRegionEntities = []
let avainitRegionAnimationSession = 0
let avainitRegionAnimationRaf = 0
let avainitRegionAnimatedJobId = ''
let avainitRegionUnstable = false

const requestAvainitSceneRender = () => {
  try {
    viewer.value?.scene?.requestRender?.()
  } catch (e) {
    /* ignore */
  }
}

const cancelAvainitRegionAnimation = () => {
  avainitRegionAnimationSession += 1
  if (avainitRegionAnimationRaf) {
    window.cancelAnimationFrame(avainitRegionAnimationRaf)
    avainitRegionAnimationRaf = 0
  }
}

const setAvainitPolygonStyle = (polygonEntity, fillColor, fillAlpha, outlineColor) => {
  if (!polygonEntity?.polygon) return
  polygonEntity.polygon.material = new Cesium.ColorMaterialProperty(
    fillColor.withAlpha(fillAlpha),
  )
  polygonEntity.polygon.outlineColor = outlineColor
}

const startAvainitPolygonAnimation = polygonEntity => {
  if (!polygonEntity?.polygon) return false
  cancelAvainitRegionAnimation()
  const session = avainitRegionAnimationSession
  const startedAt = performance.now()
  const orangeYellowColor = Cesium.Color.fromCssColorString(
    AVAINIT_REGION_ORANGE_YELLOW_COLOR,
  )
  const orangeColor = Cesium.Color.fromCssColorString(AVAINIT_REGION_ORANGE_COLOR)
  const redColor = Cesium.Color.fromCssColorString(AVAINIT_REGION_RED_COLOR)
  const colorAtProgress = progress => {
    if (progress <= AVAINIT_REGION_FADE_MID_PROGRESS) {
      const segment = progress / AVAINIT_REGION_FADE_MID_PROGRESS
      return Cesium.Color.lerp(orangeYellowColor, orangeColor, segment, new Cesium.Color())
    }
    const segment =
      (progress - AVAINIT_REGION_FADE_MID_PROGRESS) /
      (1 - AVAINIT_REGION_FADE_MID_PROGRESS)
    return Cesium.Color.lerp(orangeColor, redColor, segment, new Cesium.Color())
  }
  const stateAt = elapsed => {
    const progress = avainitRegionFadeProgress(elapsed, AVAINIT_REGION_FADE_MS)
    const baseColor = colorAtProgress(progress)
    return {
      fill: baseColor.withAlpha(avainitRegionFadeAlpha(progress)),
      outline: baseColor.withAlpha(avainitRegionFadeOutlineAlpha(progress)),
    }
  }

  polygonEntity.polygon.material = new Cesium.ColorMaterialProperty(
    new Cesium.CallbackProperty(() => {
      if (session !== avainitRegionAnimationSession) {
        return redColor.withAlpha(AVAINIT_REGION_FADE_END_ALPHA)
      }
      return stateAt(performance.now() - startedAt).fill
    }, false),
  )
  polygonEntity.polygon.outlineColor = new Cesium.CallbackProperty(() => {
    if (session !== avainitRegionAnimationSession) return redColor
    return stateAt(performance.now() - startedAt).outline
  }, false)
  requestAvainitSceneRender()

  const tick = () => {
    if (session !== avainitRegionAnimationSession) return
    requestAvainitSceneRender()
    if (performance.now() - startedAt < AVAINIT_REGION_FADE_MS) {
      avainitRegionAnimationRaf = window.requestAnimationFrame(tick)
      return
    }
    avainitRegionAnimationRaf = 0
    if (avainitRegionEntities.includes(polygonEntity)) {
      setAvainitPolygonStyle(
        polygonEntity,
        redColor,
        AVAINIT_REGION_FADE_END_ALPHA,
        redColor,
      )
    }
    requestAvainitSceneRender()
  }
  avainitRegionAnimationRaf = window.requestAnimationFrame(tick)
  return true
}

const settleAvainitRegionForFrames = () => {
  if (!avainitRegionUnstable || !avainitRegionEntities.length) return
  cancelAvainitRegionAnimation()
  const polygonEntity = avainitRegionEntities.find(entity => entity?.id === 'avainit_region')
  if (!polygonEntity?.polygon) return
  const redColor = Cesium.Color.fromCssColorString(AVAINIT_REGION_RED_COLOR)
  setAvainitPolygonStyle(
    polygonEntity,
    redColor,
    AVAINIT_REGION_DYNAMICS_ALPHA,
    redColor.withAlpha(0.9),
  )
  requestAvainitSceneRender()
}

const clearAvainitRegionEntities = ({ resetAnimatedKey = false } = {}) => {
  cancelAvainitRegionAnimation()
  const v = viewer.value
  if (v) {
    avainitRegionEntities.forEach(entity => {
      try {
        v.entities.remove(entity)
      } catch (e) {
        /* ignore */
      }
    })
    const legacy = v.entities.getById('bedding_avainit')
    if (legacy) {
      try {
        v.entities.remove(legacy)
      } catch (e) {
        /* ignore */
      }
    }
  }
  avainitRegionEntities = []
  avainitRegionUnstable = false
  if (resetAnimatedKey) avainitRegionAnimatedJobId = ''
}

// 冰岩崩启动模型：不再绘制 FoS 曲线，改为"源区轮廓 + 稳定性标记 + 启动动画"
function showBeddingFos(payload) {
  const label = payload?.mode || '冰岩崩启动模型'
  const result = payload?.result || {}
  if (!result || result.status !== 'ok') {
    ElMessage({ message: '冰岩崩启动计算结果无效', type: 'warning' })
    return
  }
  const region = result.region || {}
  const minFos = Number(result.minFos)
  const stable = result.stable !== false && !(minFos < 1)
  const unstable = !stable
  const polygon = Array.isArray(region.polygon) ? region.polygon : []
  const lon = Number(region.centroidLon)
  const lat = Number(region.centroidLat)
  const markerColor = stable ? Cesium.Color.LIME : Cesium.Color.RED
  const animationKey = String(
    result.jobId ||
      `${region.centroidLon ?? ''}|${region.centroidLat ?? ''}|${region.area ?? ''}|${polygon.length}`,
  ).trim()
  const shouldAnimateUnstable =
    unstable && (!animationKey || animationKey !== avainitRegionAnimatedJobId)
  const unstableStartColor = Cesium.Color.fromCssColorString(
    AVAINIT_REGION_ORANGE_YELLOW_COLOR,
  )
  const unstableFinalColor = Cesium.Color.fromCssColorString(AVAINIT_REGION_RED_COLOR)
  const polygonColor = stable
    ? Cesium.Color.LIME
    : shouldAnimateUnstable
      ? unstableStartColor
      : unstableFinalColor
  const polygonAlpha = stable
    ? 0.22
    : shouldAnimateUnstable
      ? AVAINIT_REGION_FADE_START_ALPHA
      : AVAINIT_REGION_FADE_END_ALPHA
  const polygonOutlineColor = stable
    ? Cesium.Color.LIME
    : shouldAnimateUnstable
      ? unstableStartColor
      : unstableFinalColor

  clearAvainitRegionEntities()
  avainitRegionUnstable = unstable
  const v = viewer.value

  // 贴地绘制源区范围
  if (v && polygon.length >= 3) {
    const cartesians = polygon.map(p =>
      Cesium.Cartesian3.fromDegrees(Number(p[0]), Number(p[1])),
    )
    const polygonEntity = v.entities.add({
      id: 'avainit_region',
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(cartesians),
        material: new Cesium.ColorMaterialProperty(polygonColor.withAlpha(polygonAlpha)),
        outline: true,
        outlineColor: polygonOutlineColor,
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      },
    })
    avainitRegionEntities.push(polygonEntity)
    if (unstable && shouldAnimateUnstable) {
      avainitRegionAnimatedJobId = animationKey
      startAvainitPolygonAnimation(polygonEntity)
    }
  }

  // 源区中心：稳定性标记
  if (v && Number.isFinite(lon) && Number.isFinite(lat)) {
    const ground = getGroundHeightMeters(lon, lat, 3000)
    avainitRegionEntities.push(
      v.entities.add({
        id: 'bedding_avainit',
        position: Cesium.Cartesian3.fromDegrees(lon, lat, ground + 60),
        point: {
          pixelSize: 14,
          color: markerColor,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text:
            label +
            (stable ? ' · 稳定' : ' · 失稳') +
            ' (minFoS=' + (Number.isFinite(minFos) ? minFos.toFixed(2) : '—') + ')',
          font: '13px sans-serif',
          fillColor: markerColor,
          showBackground: true,
          backgroundColor: new Cesium.Color(0, 0, 0, 0.6),
          pixelOffset: new Cesium.Cartesian2(0, -28),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      }),
    )
  }

  // 已用真实地形跑动力学内核时，这里只负责源区轮廓与稳定性标记
  if (payload?.skipAnimation) return

  // 失稳：用后端返回的源区 ASC，在前端合成 10 帧启动动画
  const field = result.sourceField
  if (!stable && field && field.ascText) {
    const built = buildAvainitFrames({
      ascText: field.ascText,
      azimuth: Number(region.flowAzimuth),
      frameCount: Number(result.frameCount) || 10,
      padCells: Number(field.padCells) || 0,
    })
    if (built && built.frames.length) {
      const renderBbox = Array.isArray(field.renderBbox) ? field.renderBbox : field.bbox
      const meta = {
        ncols: built.meta.ncols,
        nrows: built.meta.nrows,
        cellsize: Number(field.cellsize) || built.meta.cellsize,
        centerLon: Number(field.centerLon),
        centerLat: Number(field.centerLat),
        bbox: Array.isArray(renderBbox) ? renderBbox : null,
        field: 'solid',
        globalMax: Number(field.maxValue) || 1e-6,
      }
      if (!shouldAnimateUnstable) settleAvainitRegionForFrames()
      betaLayers(
        { result: { status: 'ok', meta, bbox: meta.bbox, frameCount: built.frames.length } },
        label + ' · 源区启动',
        { frameValues: built.frames },
      )
      return
    }
    console.warn('[avainit] source field frames unavailable')
  }

  // 兼容旧后端：直接返回 animation 的情况
  if (result.animation) {
    if (!shouldAnimateUnstable) settleAvainitRegionForFrames()
    betaLayers({ result: result.animation }, label + ' · 源区启动')
  } else if (v) {
    // 稳定：直接定位到源区
    const bbox = Array.isArray(region.bbox) ? region.bbox.map(Number) : null
    if (bbox && bbox.length === 4 && bbox.every(Number.isFinite)) {
      flyToResultRect(
        Cesium.Rectangle.fromDegrees(bbox[0], bbox[1], bbox[2], bbox[3]),
        RESULT_CAMERA_LIFT_M,
        1.5,
      )
    } else if (Number.isFinite(lon) && Number.isFinite(lat)) {
      v.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(lon, lat, 12000) })
    }
  }
}

// ---- 按案例(易贡/色东普)的冰川灾害链串联：每个案例都跑 冰岩崩→泥石流物源 并传参 ----
let chainPanelEl = null
const CHAIN_CASES = {
  yigong: { name: '易贡', loc: { lon: 95.0020, lat: 30.2354 }, ice: { melt_duration: '240', slope_angle: '45', slide_angle: '30', ice_thickness: '5', fissure_height: '10', slide_length: '50', cohesion: '20', friction_angle: '35', rock_density: '2500', permeability: '1e-05' }, collapseVolume: 1.86e8, sourceArea: 2.6e7 },
  sedongpu: { name: '色东普', loc: { lon: 94.8935, lat: 29.7429 }, ice: { melt_duration: '240', slope_angle: '50', slide_angle: '35', ice_thickness: '6', fissure_height: '12', slide_length: '60', cohesion: '22', friction_angle: '34', rock_density: '2500', permeability: '1e-05' }, collapseVolume: 0.4e8, sourceArea: 2.4e7 },
}
const chainCaseKey = { value: 'yigong' }
const chainState = { minFos: null, unstable: false, sourceBoost: 0 }

async function runChainCase() {
  const c = CHAIN_CASES[chainCaseKey.value] || CHAIN_CASES.yigong
  ElMessage({ message: c.name + ' 灾害链：冰岩崩→泥石流物源 运行中...', type: 'info', duration: 0 })
  try {
    const body = { ...c.ice }
    const res = await axios.post('/testapi/admin/user/avainit', body)
    const fos = Array.isArray(res.data.fos) ? res.data.fos : []
    const minFos = fos.length ? Math.min(...fos) : 1
    chainState.minFos = minFos
    chainState.unstable = minFos < 1
    // 参数传递：案例已知崩落体量 → 物源厚度增量(zmax_boost)
    chainState.sourceBoost = Math.min(20, Math.max(0, c.collapseVolume / c.sourceArea))
    showBeddingFos({ mode: c.name + '·冰岩崩', form: body, result: res.data, location: { longitude: String(c.loc.lon), latitude: String(c.loc.lat) } })
    const sdp = await axios.post('/testapi/admin/user/SDP_Start', { ice_content: 0.2, zmax_boost: chainState.sourceBoost })
    showSdpResultLayer(sdp.data)
    ElMessage.closeAll()
    ElMessage({ message: c.name + ' 完成：冰岩崩(' + (chainState.unstable ? '失稳' : '稳定') + ') → 泥石流物源(zmax+' + chainState.sourceBoost.toFixed(2) + 'm)', type: 'success' })
    updateChainStatus()
    return sdp.data
  } catch (e) {
    ElMessage.closeAll()
    const m = e.response?.data || e.message || e
    ElMessage({ message: c.name + ' 灾害链失败: ' + (typeof m === 'string' ? m : JSON.stringify(m)), type: 'error' })
    console.error('chain error:', e)
  }
}

function updateChainStatus() {
  if (!chainPanelEl) return
  const el = chainPanelEl.querySelector('#chain-status')
  if (!el) return
  const c = CHAIN_CASES[chainCaseKey.value]
  el.textContent = c.name + ' 冰岩崩 minFoS=' + (chainState.minFos == null ? '-' : chainState.minFos.toFixed(2)) + (chainState.unstable ? ' ·失稳' : ' ·稳定') + ' | 崩落体量 ' + (c.collapseVolume / 1e8).toFixed(2) + '×10⁸m³ | 物源厚度+' + chainState.sourceBoost.toFixed(2) + 'm'
}

function toggleChainPanel() {
  if (chainPanelEl) { chainPanelEl.remove(); chainPanelEl = null; return }
  const el = document.createElement('div')
  el.style.cssText = 'position:fixed;top:128px;left:30px;z-index:999;width:380px;background:rgba(0,0,0,0.85);border:1px solid #38e1ff;border-radius:6px;padding:10px 14px;color:#fff;font-size:13px;'
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;font-weight:600;color:#38e1ff;margin-bottom:8px"><span>冰川灾害链 · 按案例</span><span id="chain-close" style="cursor:pointer;color:#999">&times;</span></div>
    <div style="margin:4px 0;color:#fff">案例 <span style="margin-left:6px"><button id="case-yigong" style="background:#38e1ff;border:none;border-radius:3px;cursor:pointer;padding:2px 8px">易贡</button></span> <button id="case-sedongpu" style="background:#444;border:none;border-radius:3px;color:#fff;cursor:pointer;padding:2px 8px">色东普</button></div>
    <div style="margin:6px 0;color:#9cf;font-size:12px">每个案例都依次运行：①冰岩崩启动 ②(崩落体量→物源厚度) ③泥石流物源启动</div>
    <div style="margin:6px 0"><button id="chain-run" style="background:#ffaa00;border:none;border-radius:3px;color:#000;cursor:pointer;padding:4px 12px;font-weight:600">运行当前案例灾害链</button></div>
    <div id="chain-status" style="margin-top:6px;font-size:12px;color:#ffd"></div>
  `
  document.body.appendChild(el)
  chainPanelEl = el
  el.querySelector('#chain-close').onclick = () => { el.remove(); chainPanelEl = null }
  el.querySelector('#chain-run').onclick = () => { runChainCase() }
  el.querySelector('#case-yigong').onclick = () => { chainCaseKey.value = 'yigong'; updateChainStatus() }
  el.querySelector('#case-sedongpu').onclick = () => { chainCaseKey.value = 'sedongpu'; updateChainStatus() }
  updateChainStatus()
}

function initChainButton() {
  const btn = document.createElement('div')
  btn.textContent = '✦ 冰川灾害链'
  btn.style.cssText = 'position:fixed;top:88px;left:30px;z-index:998;background:rgba(0,0,0,0.75);border:1px solid #38e1ff;border-radius:6px;padding:6px 10px;color:#fff;cursor:pointer;font-size:13px;'
  btn.onclick = () => toggleChainPanel()
  document.body.appendChild(btn)
}



const area_avaflow = ref(null)
/** 冰川泥石流 GeoJSON 的 base path，由后端返回或按 area 默认 */
const avaflowOutputBase = ref('/ng/avaflow')
/** 热力图帧数，用于轮播循环 */
const avaflowFrameCount = ref(21)
const yjLayers = payload => {
  const area = typeof payload === 'string' ? payload : payload?.area
  const result = typeof payload === 'object' ? payload?.result : null
  area_avaflow.value = area
  if (result?.outputBase) avaflowOutputBase.value = result.outputBase
  else
    avaflowOutputBase.value =
      area === '波密县' ? '/ng/avaflow_bomi' : '/ng/avaflow'
  if (result?.frameCount) avaflowFrameCount.value = result.frameCount
  else avaflowFrameCount.value = 21
  if (area_avaflow.value == '巴宜区') {
    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(95.137369, 30.038497, 10556),
      //相机的姿态
      orientation: {
        heading: Cesium.Math.toRadians(250.0), //朝向
        pitch: Cesium.Math.toRadians(-35.4), //俯仰
        // pitch: Cesium.Math.toRadians(-90), //俯仰
        roll: 0.0, //滚转
      },
      complete: () => {
        // 飞行完成后启动热力图
        startHeatmapCycle()
      },
    })
  }
  if (area_avaflow.value == '波密县') {
    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(95.415357, 29.865934, 5929),
      //相机的姿态
      orientation: {
        heading: Cesium.Math.toRadians(26.0), //朝向
        pitch: Cesium.Math.toRadians(-15.77), //俯仰
        // pitch: Cesium.Math.toRadians(-90), //俯仰
        roll: 0.0, //滚转
      },
      complete: () => {
        // 飞行完成后启动热力图
        startHeatmapCycle()
      },
    })
  }
  // loadHeatmap().catch(error => {
  //   console.log('加载热力图失败', error)
  // })
  // 初始化加载
  loadHeatmap(1).catch(error => {
    console.log('初始化热力图失败', error)
  })
  // 页面卸载时清理
  window.addEventListener('beforeunload', () => {
    stopHeatmapCycle()
    if (heatmapPrimitive) {
      viewer.value.scene.primitives.remove(heatmapPrimitive)
    }
  })
  // console.log('已跳转！！！')
}

// 冰岩崩动力学模型（测试） — 独立渲染逻辑
// 冰岩崩（测试）— DebrisFlow 渲染
let sdpSim = null
let sdpLegendEl = null

let betaSim = null
let dynamics3DRenderer = null
let betaFrameTimer = null
// 每次 beta 渲染的序号：转换/采样是异步的，用序号丢弃过期的调用
let betaRunId = 0
let betaMeshProgressMessage = null

function closeBetaMeshProgressMessage() {
  try {
    betaMeshProgressMessage?.close?.()
  } catch (error) {}
  betaMeshProgressMessage = null
}

// ---- 动力学结果统一播放器状态 ----
const dynamicsPlayback = reactive({
  visible: false,
  label: '',
  frameCount: 0,
  currentIndex: 0,
  playing: false,
})
let dynamicsPlaybackAdapter = null
let dynamicsPlaybackPendingSeek = Promise.resolve(false)
let dynamicsPlaybackResumeAfterScrub = false
let dynamicsPlaybackSession = 0

function resetDynamicsPlayback() {
  dynamicsPlaybackSession += 1
  dynamicsPlaybackAdapter = null
  dynamicsPlaybackPendingSeek = Promise.resolve(false)
  dynamicsPlaybackResumeAfterScrub = false
  dynamicsPlayback.visible = false
  dynamicsPlayback.label = ''
  dynamicsPlayback.frameCount = 0
  dynamicsPlayback.currentIndex = 0
  dynamicsPlayback.playing = false
}

function registerDynamicsPlayback({ label = '动力学模拟', frameCount = 0, currentIndex = 0, adapter } = {}) {
  const count = Math.max(0, Math.floor(Number(frameCount) || 0))
  if (!count || !adapter) {
    resetDynamicsPlayback()
    return 0
  }
  const session = ++dynamicsPlaybackSession
  dynamicsPlayback.visible = true
  dynamicsPlayback.label = label
  dynamicsPlayback.frameCount = count
  dynamicsPlayback.currentIndex = clampPlaybackFrameIndex(currentIndex, count)
  dynamicsPlayback.playing = false
  dynamicsPlaybackAdapter = {
    session,
    frameCount: count,
    play: adapter.play,
    pause: adapter.pause,
    seek: adapter.seek,
  }
  return session
}

function updateDynamicsPlaybackFrame(info = {}) {
  if (!dynamicsPlayback.visible) return
  const count = Math.max(
    1,
    Math.floor(Number(info.frameCount) || Number(dynamicsPlayback.frameCount) || 1),
  )
  dynamicsPlayback.frameCount = count
  if (Number.isFinite(Number(info.index))) {
    dynamicsPlayback.currentIndex = clampPlaybackFrameIndex(info.index, count)
  }
  if (typeof info.playing === 'boolean') dynamicsPlayback.playing = info.playing
  if (info.ended) dynamicsPlayback.playing = false
}

function runDynamicsPlaybackSeek(index) {
  const adapter = dynamicsPlaybackAdapter
  if (!adapter || !dynamicsPlayback.visible) return Promise.resolve(false)
  const safeIndex = clampPlaybackFrameIndex(index, dynamicsPlayback.frameCount)
  const session = adapter.session
  dynamicsPlayback.currentIndex = safeIndex
  const task = Promise.resolve()
    .then(() => adapter.seek?.(safeIndex))
    .then(() => session === dynamicsPlaybackSession)
    .catch(error => {
      console.warn('[dynamicsPlayback] 帧定位失败:', error)
      return false
    })
  dynamicsPlaybackPendingSeek = task
  return task
}

async function toggleDynamicsPlayback() {
  const adapter = dynamicsPlaybackAdapter
  if (!adapter || !dynamicsPlayback.visible) return
  const session = adapter.session
  if (dynamicsPlayback.playing) {
    adapter.pause?.()
    if (session === dynamicsPlaybackSession) dynamicsPlayback.playing = false
    return
  }
  if (dynamicsPlayback.frameCount < 2) return
  if (dynamicsPlayback.currentIndex >= dynamicsPlayback.frameCount - 1) {
    await runDynamicsPlaybackSeek(0)
    if (session !== dynamicsPlaybackSession) return
  }
  const played = adapter.play?.()
  if (session === dynamicsPlaybackSession) {
    dynamicsPlayback.playing = played !== false && dynamicsPlayback.frameCount > 1
  }
}

function beginDynamicsPlaybackScrub() {
  const adapter = dynamicsPlaybackAdapter
  dynamicsPlaybackResumeAfterScrub = !!dynamicsPlayback.playing
  if (dynamicsPlayback.playing) {
    adapter?.pause?.()
    dynamicsPlayback.playing = false
  }
}

async function seekDynamicsPlayback(index) {
  return runDynamicsPlaybackSeek(index)
}

async function endDynamicsPlaybackScrub() {
  const shouldResume = dynamicsPlaybackResumeAfterScrub
  const session = dynamicsPlaybackAdapter?.session
  dynamicsPlaybackResumeAfterScrub = false
  await dynamicsPlaybackPendingSeek
  const adapter = dynamicsPlaybackAdapter
  if (
    !shouldResume ||
    !adapter ||
    session !== dynamicsPlaybackSession ||
    adapter.session !== session ||
    !dynamicsPlayback.visible
  ) {
    return
  }
  if (dynamicsPlayback.currentIndex >= dynamicsPlayback.frameCount - 1) return
  const played = adapter.play?.()
  if (adapter.session === dynamicsPlaybackSession) {
    dynamicsPlayback.playing = played !== false && dynamicsPlayback.frameCount > 1
  }
}

// ---- 贴地渲染状态：pro/beta 的流深帧由 Cesium 影像图层承载（自动贴合地形）----
let betaDrapeLayers = []
let betaDrapeRafId = null
let betaDrapeIndex = -1
let betaDrapeFrameCount = 0
let betaDrapeTransitionSteps = 0
let betaDrapePlaying = false
let betaDrapeLastAdvance = 0
const BETA_FLOW_LEGEND_ID = 'flowDepth'
const BETA_DRAPE_BASE_FRAME_MS = 400

function setBetaDrapeLayerAlpha(layer, value) {
  if (layer) layer.alpha = Math.max(0, Math.min(1, value))
}

function setBetaDrapeDisplayIndex(displayIndex) {
  if (!betaDrapeLayers.length) return -1
  const end = playbackEndDisplayIndex(betaDrapeFrameCount, betaDrapeTransitionSteps)
  const safeDisplay = Math.max(0, Math.min(end, Math.floor(Number(displayIndex) || 0)))
  betaDrapeIndex = safeDisplay
  betaDrapeLayers.forEach((layer, i) => {
    setBetaDrapeLayerAlpha(layer, i === safeDisplay ? 1 : 0)
  })
  return safeDisplay
}

function currentBetaDrapeLogicalIndex() {
  return displayToLogicalFrame(betaDrapeIndex, betaDrapeFrameCount, betaDrapeTransitionSteps)
}

function pauseBetaDrapePlayback() {
  betaDrapePlaying = false
  if (betaDrapeRafId) {
    cancelAnimationFrame(betaDrapeRafId)
    betaDrapeRafId = null
  }
}

function playBetaDrapePlayback() {
  if (!betaDrapeLayers.length || betaDrapeFrameCount < 2) return false
  pauseBetaDrapePlayback()
  const end = playbackEndDisplayIndex(betaDrapeFrameCount, betaDrapeTransitionSteps)
  if (betaDrapeIndex < 0) setBetaDrapeDisplayIndex(0)
  if (betaDrapeIndex >= end) return false
  const stepMs = Math.max(
    40,
    Math.round(BETA_DRAPE_BASE_FRAME_MS / (Math.max(0, betaDrapeTransitionSteps) + 1)),
  )
  betaDrapePlaying = true
  betaDrapeLastAdvance = performance.now()
  let shownDisplayIndex = betaDrapeIndex
  updateDynamicsPlaybackFrame({
    index: currentBetaDrapeLogicalIndex(),
    frameCount: betaDrapeFrameCount,
    playing: true,
  })
  const step = now => {
    betaDrapeRafId = null
    if (!betaDrapePlaying || !betaDrapeLayers.length) return
    if (now - betaDrapeLastAdvance < stepMs) {
      betaDrapeRafId = requestAnimationFrame(step)
      return
    }
    betaDrapeLastAdvance = now
    const nextDisplayIndex = Math.min(end, shownDisplayIndex + 1)
    if (nextDisplayIndex !== shownDisplayIndex) {
      shownDisplayIndex = nextDisplayIndex
      setBetaDrapeDisplayIndex(nextDisplayIndex)
      const ended = nextDisplayIndex >= end
      updateDynamicsPlaybackFrame({
        index: currentBetaDrapeLogicalIndex(),
        frameCount: betaDrapeFrameCount,
        playing: !ended,
        ended,
      })
      if (ended) {
        betaDrapePlaying = false
        return
      }
    }
    betaDrapeRafId = requestAnimationFrame(step)
  }
  betaDrapeRafId = requestAnimationFrame(step)
  return true
}

function seekBetaDrapePlayback(index) {
  if (!betaDrapeLayers.length || !betaDrapeFrameCount) return false
  pauseBetaDrapePlayback()
  const logicalIndex = clampPlaybackFrameIndex(index, betaDrapeFrameCount)
  const displayIndex = logicalToDisplayFrame(
    logicalIndex,
    betaDrapeFrameCount,
    betaDrapeTransitionSteps,
  )
  setBetaDrapeDisplayIndex(displayIndex)
  updateDynamicsPlaybackFrame({
    index: logicalIndex,
    frameCount: betaDrapeFrameCount,
    playing: false,
    ended: false,
  })
  return logicalIndex
}

/**
 * 清掉上一次的贴地渲染：移除影像图层、停掉时间轴、撤掉图例。
 */
function clearBetaDrape() {
  pauseBetaDrapePlayback()
  const layers = viewer.value?.scene?.imageryLayers
  if (layers && betaDrapeLayers.length) {
    betaDrapeLayers.forEach(layer => {
      try {
        layers.remove(layer, true)
      } catch (e) {
        console.warn('[betaLayers] 移除贴地图层失败:', e)
      }
    })
  }
  betaDrapeLayers = []
  betaDrapeIndex = -1
  betaDrapeFrameCount = 0
  betaDrapeTransitionSteps = 0
  betaDrapePlaying = false
  betaDrapeLastAdvance = 0
  // 图例（legendLayers 在文件后段声明，运行时已初始化）
  legendLayers.value = legendLayers.value.filter(l => l.id !== BETA_FLOW_LEGEND_ID)
}

/**
 * 调控范围（拦挡坝 / 护底段）：本次计算实际抬高了哪一片网格，直接画在地图上，
 * 用户就能判断它是不是压在泥石流流路上（旁边同时会弹「拦挡是否生效」的提示）。
 * 顶点来自 run_pro 写进 frames_meta.json 的 terrainEdits[].polygon（WGS84 经纬度）。
 */
let betaRegulationEntities = []

// 拦挡范围填充的“呼吸”透明度：静止时也一眼能看到（0.34 ~ 0.58 循环）
const REG_ZONE_FILL = Cesium.Color.fromCssColorString('#ffb703')
const REG_ZONE_EDGE = Cesium.Color.fromCssColorString('#ffea00')
const REG_ZONE_OUTLINE = Cesium.Color.fromCssColorString('#e8590c')
const NOTCH_ZONE_FILL = Cesium.Color.fromCssColorString('#38e1ff')
const NOTCH_ZONE_EDGE = Cesium.Color.fromCssColorString('#7ae7ff')
const NOTCH_ZONE_OUTLINE = Cesium.Color.fromCssColorString('#0b6ea8')
const regulationPulseMaterial = fillColor =>
  new Cesium.ColorMaterialProperty(
    new Cesium.CallbackProperty(
      () =>
        fillColor.withAlpha(
          0.3 + 0.2 * (0.5 + 0.5 * Math.sin(performance.now() / 420)),
        ),
      false,
    ),
  )

function clearRegulationZones() {
  const v = viewer.value
  if (v && betaRegulationEntities.length) {
    betaRegulationEntities.forEach(entity => {
      try {
        v.entities.remove(entity)
      } catch (e) {
        console.warn('[betaLayers] 移除调控范围失败:', e)
      }
    })
  }
  betaRegulationEntities = []
}

function drawRegulationZones(edits) {
  clearRegulationZones()
  const v = viewer.value
  const list = Array.isArray(edits) ? edits : []
  if (!v || (typeof v.isDestroyed === 'function' && v.isDestroyed()) || !list.length) return
  list.forEach((item, index) => {
    const ring = Array.isArray(item?.polygon) ? item.polygon : []
    const lonLat = ring
      .map(pt => [Number(pt?.[0]), Number(pt?.[1])])
      .filter(pt => Number.isFinite(pt[0]) && Number.isFinite(pt[1]))
    if (lonLat.length < 3) return
    const positions = lonLat.map(pt => Cesium.Cartesian3.fromDegrees(pt[0], pt[1]))
    const isNotch = item?.type === 'notch'
    const fillColor = isNotch ? NOTCH_ZONE_FILL : REG_ZONE_FILL
    const edgeColor = isNotch ? NOTCH_ZONE_EDGE : REG_ZONE_EDGE
    const outlineColor = isNotch ? NOTCH_ZONE_OUTLINE : REG_ZONE_OUTLINE
    try {
      // ① 面：呼吸填充（拦挡橙色 / 开槽青色）+ 描边兜底
      const entity = v.entities.add({
        id: 'betaRegulationZone_' + index,
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(positions),
          material: regulationPulseMaterial(fillColor),
          outline: true,
          outlineColor: outlineColor,
          outlineWidth: 4,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        },
      })
      betaRegulationEntities.push(entity)

      // ② 边框：Cesium 地面多边形描边宽度常被驱动限制为 1px，
      //    这里额外加一条贴地粗折线（6px 深橙 + 3px 亮黄双层），保证任何底图上都看得清
      const ring = positions.concat([positions[0]])
      betaRegulationEntities.push(
        v.entities.add({
          id: 'betaRegulationZoneEdge_' + index,
          polyline: {
            positions: ring,
            width: 5,
            material: outlineColor,
            clampToGround: true,
          },
        }),
      )
      betaRegulationEntities.push(
        v.entities.add({
          id: 'betaRegulationZoneEdgeIn_' + index,
          polyline: {
            positions: ring,
            width: 3,
            material: edgeColor,
            clampToGround: true,
          },
        }),
      )
    } catch (e) {
      console.warn('[betaLayers] 调控范围绘制失败:', e)
    }
  })
  if (betaRegulationEntities.length) {
    console.log('[betaLayers] 已标注本次调控范围:', betaRegulationEntities.length, '个')
  }
}

function cleanupBetaRenderer() {
  closeBetaMeshProgressMessage()
  resetDynamicsPlayback()
  stopHeatmapCycle()
  clearBetaDrape()
  clearRegulationZones()
  if (dynamics3DRenderer) {
    try {
      dynamics3DRenderer.destroy()
    } catch (e) {
      console.warn('[betaLayers] 三维体积渲染器清理失败:', e)
    }
    dynamics3DRenderer = null
  }
  if (betaFrameTimer) {
    clearTimeout(betaFrameTimer)
    betaFrameTimer = null
  }
  if (betaSim) {
    try {
      if (typeof betaSim.destroy === 'function') betaSim.destroy()
      else if (typeof betaSim.remove === 'function') betaSim.remove()
    } catch (e) {
      console.warn('[betaLayers] cleanup failed:', e)
    }
    betaSim = null
  }
}

/**
 * Light-weight ground height lookup for the beta renderer.
 * Reads the already-loaded globe instead of issuing a batch terrain request.
 * The old rectangles crash was caused by Vue deeply proxying the Viewer (now shallowRef), not by sampleTerrain itself.
 */
function frameUrlOf(ascBase, name) {
  return String(ascBase).replace(/\/$/, '') + '/' + encodeURIComponent(name)
}

function getGroundHeightMeters(lon, lat, fallback = 3000) {
  try {
    const carto = Cesium.Cartographic.fromDegrees(lon, lat)
    const h = viewer.value?.scene?.globe?.getHeight(carto)
    if (Number.isFinite(h)) return h
  } catch (e) {
    console.warn('[betaLayers] terrain height lookup failed:', e)
  }
  return fallback
}
/**
 * 把后端输出的 ASC 帧转成 DebrisFlow.dataSet 需要的 base64 PNG（24 位打包）。
 * 与 RiskInsight 的做法一致：一次性把全部帧交给渲染器，由 postRender 自动播放。
 */
async function buildAvaflowDataSet(frameFiles, ascBase, maxDepth, outW, outH, onProgress, mode = 'packed', paintOptions = null) {
  const { parseASC, resampleASCToSize, packNormalizedDepthToImageData, paintDepthToImageData } = await import('../utils/ascConverter.js')
  // packed：24 位打包图（给 DebrisFlow BOX 着色器用）
  // visual：带颜色的透明 PNG（给 Cesium 影像图层贴地用）
  const painter = mode === 'visual' ? paintDepthToImageData : packNormalizedDepthToImageData
  const frames = []
  // 所有帧湿区的并集（输出网格坐标，行 0 = 北），用来给相机定位
  const wet = { row0: Infinity, row1: -1, col0: Infinity, col1: -1 }
  for (let i = 0; i < frameFiles.length; i++) {
    const url = frameUrlOf(ascBase, frameFiles[i])
    const resp = await fetch(url)
    if (!resp.ok) throw new Error('帧加载失败 ' + resp.status + ': ' + frameFiles[i])
    const text = await resp.text()
    const { ncols, nrows, values } = parseASC(text)
    // flipY=false：PNG 首行放 ASC 首行（北侧）。渲染器用 flipY:false 上传该图片，
    // v=0 即北侧，正好对上 box 局部坐标（+z=南）；若翻转会南北镜像。
    const resampled = resampleASCToSize(values, ncols, nrows, outW, outH, false)
    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        if (resampled[y * outW + x] > 0.01) {
          if (y < wet.row0) wet.row0 = y
          if (y > wet.row1) wet.row1 = y
          if (x < wet.col0) wet.col0 = x
          if (x > wet.col1) wet.col1 = x
        }
      }
    }
    const { canvas, ctx, imgData } = painter(resampled, outW, outH, maxDepth, paintOptions || undefined)
    ctx.putImageData(imgData, 0, 0)
    frames.push(canvas.toDataURL('image/png'))
    onProgress && onProgress(i + 1, frameFiles.length)
  }
  return { frames, wetBbox: wet.row1 >= 0 ? wet : null }
}

// 与 buildAvaflowDataSet 相同，但直接使用内存里的栅格帧（冰岩崩启动前端合成）
async function buildAvaflowDataSetFromValues(frameValues, maxDepth, outW, outH, onProgress, mode = 'visual', paintOptions = null) {
  const { resampleASCToSize, packNormalizedDepthToImageData, paintDepthToImageData } = await import('../utils/ascConverter.js')
  const painter = mode === 'visual' ? paintDepthToImageData : packNormalizedDepthToImageData
  const frames = []
  const wet = { row0: Infinity, row1: -1, col0: Infinity, col1: -1 }
  const total = frameValues.length
  for (let i = 0; i < total; i++) {
    const { values, ncols, nrows } = frameValues[i]
    const resampled = resampleASCToSize(values, ncols, nrows, outW, outH, false)
    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        if (resampled[y * outW + x] > 0.01) {
          if (y < wet.row0) wet.row0 = y
          if (y > wet.row1) wet.row1 = y
          if (x < wet.col0) wet.col0 = x
          if (x > wet.col1) wet.col1 = x
        }
      }
    }
    const { canvas, ctx, imgData } = painter(resampled, outW, outH, maxDepth, paintOptions || undefined)
    ctx.putImageData(imgData, 0, 0)
    frames.push(canvas.toDataURL('image/png'))
    if (onProgress) onProgress(i + 1, total)
  }
  return { frames, wetBbox: wet.row1 >= 0 ? wet : null }
}

async function loadFrameImage(url) {

  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('过渡帧图片加载失败'))
    img.src = url
  })
}

/**
 * 在相邻原始帧之间生成预合成过渡帧。
 * 播放时只显示单层，alpha 始终为 1，不再依赖两层半透明叠加，因此不会出现亮度下陷。
 */
async function buildCrossfadeFrames(dataUrls, steps = 2, maxDim = 512) {
  const list = Array.isArray(dataUrls) ? dataUrls : []
  const stepCount = Math.max(0, Math.floor(Number(steps) || 0))
  if (list.length < 2 || stepCount <= 0) return list

  const images = await Promise.all(list.map(loadFrameImage))
  const srcW = images[0].naturalWidth || images[0].width
  const srcH = images[0].naturalHeight || images[0].height
  if (!(srcW > 0) || !(srcH > 0)) return list

  const scale = Math.min(1, Number(maxDim) > 0 ? Number(maxDim) / Math.max(srcW, srcH) : 1)
  const tw = Math.max(2, Math.round(srcW * scale))
  const th = Math.max(2, Math.round(srcH * scale))

  const sampler = document.createElement('canvas')
  sampler.width = tw
  sampler.height = th
  const samplerCtx = sampler.getContext('2d', { willReadFrequently: true })
  const sourceData = images.map(img => {
    samplerCtx.clearRect(0, 0, tw, th)
    samplerCtx.drawImage(img, 0, 0, tw, th)
    return samplerCtx.getImageData(0, 0, tw, th).data
  })

  const outputCanvas = document.createElement('canvas')
  outputCanvas.width = tw
  outputCanvas.height = th
  const outputCtx = outputCanvas.getContext('2d', { willReadFrequently: true })
  const output = [list[0]]

  for (let i = 0; i < list.length - 1; i++) {
    const a = sourceData[i]
    const b = sourceData[i + 1]
    for (let s = 1; s <= stepCount; s++) {
      const p = s / (stepCount + 1)
      const frame = outputCtx.createImageData(tw, th)
      const out = frame.data
      for (let k = 0; k < a.length; k += 4) {
        const aA = a[k + 3] / 255
        const bA = b[k + 3] / 255
        const oA = aA * (1 - p) + bA * p
        if (oA <= 1e-6) {
          out[k] = 0
          out[k + 1] = 0
          out[k + 2] = 0
          out[k + 3] = 0
          continue
        }
        out[k] = Math.round((a[k] * aA * (1 - p) + b[k] * bA * p) / oA)
        out[k + 1] = Math.round((a[k + 1] * aA * (1 - p) + b[k + 1] * bA * p) / oA)
        out[k + 2] = Math.round((a[k + 2] * aA * (1 - p) + b[k + 2] * bA * p) / oA)
        out[k + 3] = Math.round(oA * 255)
      }
      outputCtx.putImageData(frame, 0, 0)
      output.push(outputCanvas.toDataURL('image/png'))
    }
    output.push(list[i + 1])
  }
  return output
}

/**
 * 结果范围 → 相机要看的矩形（附带用于采样地面高度的点）。
 * 优先用湿区并集：整幅网格有十几公里，直接看整幅会把泥石流缩成一个点。
 */
function computeBetaViewRect(meta, wetBbox, outW, outH, ncols, nrows, cellsize) {
  const bbox = Array.isArray(meta.bbox) && meta.bbox.length === 4 ? meta.bbox.map(Number) : null
  const cell = Number(cellsize) > 0 ? Number(cellsize) : 30
  if (bbox && bbox.every(Number.isFinite)) {
    const [west, south, east, north] = bbox
    const lonSpan = east - west
    const latSpan = north - south
    const hasWet = wetBbox && wetBbox.col1 >= wetBbox.col0 && wetBbox.row1 >= wetBbox.row0
    const fx0 = hasWet ? wetBbox.col0 / outW : 0
    const fx1 = hasWet ? (wetBbox.col1 + 1) / outW : 1
    const fy0 = hasWet ? wetBbox.row0 / outH : 0
    const fy1 = hasWet ? (wetBbox.row1 + 1) / outH : 1
    const westX = west + fx0 * lonSpan
    const eastX = west + fx1 * lonSpan
    const northY = north - fy0 * latSpan // 打包帧第 0 行 = 北侧
    const southY = north - fy1 * latSpan
    const padX = Math.max((eastX - westX) * 0.3, 0.0025)
    const padY = Math.max((northY - southY) * 0.3, 0.0022)
    const centerLon = (westX + eastX) / 2
    const centerLat = (southY + northY) / 2
    return {
      rectangle: Cesium.Rectangle.fromDegrees(westX - padX, southY - padY, eastX + padX, northY + padY),
      centerLon,
      centerLat,
      source: hasWet ? '湿区范围' : '整个网格',
      samples: [
        [westX, southY],
        [westX, northY],
        [eastX, northY],
        [eastX, southY],
        [centerLon, centerLat],
      ],
    }
  }

  // 没有 bbox 时退回：以网格中心俯视整幅
  const lon = Number(meta.centerLon)
  const lat = Number(meta.centerLat)
  const spanM = Math.max(ncols * cell, nrows * cell) || 15000
  const halfLat = spanM / 2 / 111320
  const halfLon = halfLat / Math.max(0.2, Math.cos((lat || 30) * Math.PI / 180))
  return {
    rectangle: Cesium.Rectangle.fromDegrees(lon - halfLon, lat - halfLat, lon + halfLon, lat + halfLat),
    centerLon: lon,
    centerLat: lat,
    source: '网格中心',
    samples: [[lon, lat]],
  }
}

// 渲染完成后飞向结果矩形时，在 Cesium 默认取景距离上再抬高的米数
const RESULT_CAMERA_LIFT_M = 5500

/**
 * 飞到结果矩形，并在 Cesium 默认取景基础上抬高 lift 米。
 *
 * Cesium 对 Rectangle 的默认取景是「矩形中心正上方、俯视」，距离由视锥与矩形角点算出，
 * 直接 flyTo(rectangle) 会把结果贴在屏幕边缘，很难看清。
 * 这里用一台离屏 Camera 先把同一套默认取景复算出来（不改动当前视角），
 * 再把高度加上 lift，最后用一次 flyTo 平滑飞过去：
 * 画面内容与默认取景完全一致，只是整体看得更高。
 */
const flyToResultRect = (rectangle, lift = RESULT_CAMERA_LIFT_M, duration = 2.5) => {
  const camera = viewer.value && viewer.value.camera
  if (!camera || !rectangle) return
  try {
    const ellipsoid = Cesium.Ellipsoid.WGS84
    // 用当前相机直接计算“能完整框住 rectangle”的默认位置。
    // 旧实现用临时 Camera + flyTo(duration:0)，position 不保证立即更新，高度可能算错。
    const destination = camera.getRectangleCameraCoordinates(rectangle)
    const carto = ellipsoid.cartesianToCartographic(destination)
    if (!carto || !Number.isFinite(carto.height)) throw new Error('invalid framing')

    // 默认取景高度是相对椭球面的，高地形区域必须再叠加地形高程，
    // 否则相机可能落到地表以下，看起来就像图层/点位没渲染。
    const center = Cesium.Rectangle.center(rectangle)
    const centerLon = Cesium.Math.toDegrees(center.longitude)
    const centerLat = Cesium.Math.toDegrees(center.latitude)
    const terrainHeight = Math.max(
      0,
      getGroundHeightMeters(centerLon, centerLat, 0),
    )
    const height = carto.height + terrainHeight + lift

    camera.flyTo({
      destination: Cesium.Cartesian3.fromRadians(
        carto.longitude,
        carto.latitude,
        height,
        ellipsoid,
      ),
      orientation: { heading: 0, pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 },
      duration,
    })
    console.log(
      '[betaLayers] 相机定位: 默认取景=' +
        carto.height.toFixed(1) +
        'm + 地形=' +
        terrainHeight.toFixed(1) +
        'm + lift=' +
        lift +
        'm → ' +
        height.toFixed(1) +
        'm',
    )
  } catch (e) {
    console.warn('[betaLayers] 相机定位失败，回退默认取景:', e)
    camera.flyTo({ destination: rectangle, duration })
  }
}

// 前端固定渲染 solid（泥石流层厚度 zB-zL）
// pro / python_port 支持的输出场：total=泥石流层+水层, water=水层, solid=泥石流层(zB-zL), speed=流速
const PRO_FIELD_META = {
  total: { title: '流深', unit: 'm', colors: ['#FFC83C', '#F39220', '#D85218', '#9E2614', '#4C0C0A'] },
  water: { title: '水层深度', unit: 'm', colors: ['#FFC83C', '#F39220', '#D85218', '#9E2614', '#4C0C0A'] },
  solid: { title: '泥石流层厚度', unit: 'm', colors: ['#FFC83C', '#F39220', '#D85218', '#9E2614', '#4C0C0A'] },
  speed: { title: '流速', unit: 'm/s', colors: ['#2C7BB6', '#ABD9E9', '#FFFFBF', '#FDAE61', '#D7191C'] },
}
const proFieldMeta = field => PRO_FIELD_META[String(field || 'solid').toLowerCase()] || PRO_FIELD_META.solid

async function tryRenderDynamics3D(result, label, options = {}) {
  const meta = result?.meta || {}
  const bbox = Array.isArray(result?.bbox) ? result.bbox.map(Number) : []
  if (
    !viewer.value ||
    !result?.terrainAsc ||
    !(Number(meta.ncols) > 0) ||
    !(Number(meta.nrows) > 0) ||
    !(Number(meta.cellsize) > 0) ||
    !Number.isFinite(Number(meta.terrainMin)) ||
    !Number.isFinite(Number(meta.terrainMax)) ||
    bbox.length !== 4 ||
    !bbox.every(Number.isFinite)
  ) {
    return false
  }

  const runId = ++betaRunId
  cleanupBetaRenderer()
  clearHeatmapPrimitive()
  stopHeatmapCycle()

  const applyFlowLegend = paletteInfo => {
    const fmeta = paletteInfo
      ? { title: paletteInfo.title, unit: paletteInfo.unit || 'm', colors: paletteInfo.colors }
      : proFieldMeta(meta.field)
    const flowLegend = {
      title: fmeta.title,
      unit: fmeta.unit,
      stops: [0, 0.25, 0.5, 0.75, 1],
      colors: fmeta.colors,
      ticks: ['0', (Number(meta.globalMax) / 2).toFixed(1), Number(meta.globalMax).toFixed(1)],
    }
    legendLayers.value = legendLayers.value.filter(l => l.id !== BETA_FLOW_LEGEND_ID)
    legendLayers.value.push({ id: BETA_FLOW_LEGEND_ID, ...flowLegend, gradient: legendGradient(flowLegend) })
  }

  let firstFrameViewApplied = false
  let lastMeshProgressAt = 0
  let lastMeshProgressPercent = -1

  const closeMeshProgress = closeBetaMeshProgressMessage

  const applyFirstFrameView = paletteInfo => {
    if (runId !== betaRunId || firstFrameViewApplied) return
    firstFrameViewApplied = true
    flyToResultRect(Cesium.Rectangle.fromDegrees(bbox[0], bbox[1], bbox[2], bbox[3]))
    drawRegulationZones(meta.terrainEdits)
    applyFlowLegend(paletteInfo || null)
    try {
      viewer.value?.scene?.requestRender?.()
    } catch (error) {}
  }

  const showMeshProgress = info => {
    if (runId !== betaRunId) return
    const displayTotal = Math.max(1, Number(info?.displayTotal) || 1)
    const displayBuilt = Math.max(0, Number(info?.displayBuilt) || 0)
    const percent = Math.min(100, Math.round((displayBuilt / displayTotal) * 100))
    const isFirst = info?.phase === 'first-frame'
    const now = performance.now()
    if (
      !isFirst &&
      displayBuilt < displayTotal &&
      now - lastMeshProgressAt < 350 &&
      percent - lastMeshProgressPercent < 5
    ) {
      return
    }
    if (!isFirst && percent === lastMeshProgressPercent && displayBuilt < displayTotal) return
    lastMeshProgressAt = now
    lastMeshProgressPercent = percent
    closeMeshProgress()
    const logicalTotal = Math.max(0, Number(info?.logicalTotal) || 0)
    const logicalLoaded = Math.max(0, Number(info?.logicalLoaded) || 0)
    betaMeshProgressMessage = ElMessage({
      message: isFirst
        ? `三维首帧已显示，正在后台准备后续帧 1/${logicalTotal}`
        : `三维网格准备中 ${percent}%（${logicalLoaded}/${logicalTotal} 帧）`,
      type: 'info',
      duration: 0,
      showClose: false,
    })
  }

  const handlePlaybackDataUpdate = info => {
    if (runId !== betaRunId) return
    updateDynamicsPlaybackFrame({
      index: info?.index,
      frameCount: info?.frameCount ?? result.frameFiles?.length ?? result.frameCount,
      playing: info?.playing,
      ended: info?.ended,
    })
    options.onDataUpdate?.(info)
    if (info?.palette) applyFlowLegend(info.palette)
  }

  const finish = renderer => {
    if (runId !== betaRunId) {
      renderer.destroy()
      return true
    }
    dynamics3DRenderer = renderer
    const logicalFrameCount = Math.max(
      1,
      Math.floor(
        Number(
          renderer.logicalFrameCount ||
            renderer.model?.frameUrls?.length ||
            result.frameFiles?.length ||
            result.frameCount ||
            1,
        ),
      ),
    )
    registerDynamicsPlayback({
      label,
      frameCount: logicalFrameCount,
      currentIndex: 0,
      adapter: {
        play: () => {
          if (runId !== betaRunId) return false
          renderer.play(options.frameDurationMs || 240)
          return true
        },
        pause: () => {
          if (runId === betaRunId) renderer.pause()
        },
        seek: index => {
          if (runId !== betaRunId) return false
          return renderer.setFrame(index)
        },
      },
    })
    renderer.play(options.frameDurationMs || 240)
    dynamicsPlayback.playing = logicalFrameCount > 1
    if (!firstFrameViewApplied) {
      flyToResultRect(Cesium.Rectangle.fromDegrees(bbox[0], bbox[1], bbox[2], bbox[3]))
      // 最新三维渲染成功后同样保留拦挡/开槽调控范围示意。
      drawRegulationZones(meta.terrainEdits)
      const firstFrameTime = Number(meta.frameLabels?.[0])
      const initialPalette = options.paletteProvider
        ? options.paletteProvider(Number.isFinite(firstFrameTime) ? firstFrameTime : 0, 0, result.frameFiles?.[0])
        : null
      applyFlowLegend(initialPalette)
      firstFrameViewApplied = true
    }
    closeMeshProgress()
    ElMessage.closeAll()
    ElMessage({ message: label + ' 三维渲染完成', type: 'success', duration: 2000 })
    return true
  }

  let renderer = null
  try {
    const { AscMeshRenderer } = await import('../js/ascMeshRenderer.js')
    renderer = new AscMeshRenderer({
      viewer: viewer.value,
      result,
      options: {
        verticalExaggeration: options.verticalExaggeration ?? 2.5,
        maxDimension: options.maxDimension,
        frameDurationMs: options.frameDurationMs,
        threshold: options.threshold,
        paletteProvider: options.paletteProvider,
        onDataUpdate: handlePlaybackDataUpdate,
      },
    })
    dynamics3DRenderer = renderer
    await renderer.loadProgressive({
      onFirstFrame: info => {
        applyFirstFrameView(info?.palette || null)
      },
      onProgress: info => {
        if (runId !== betaRunId) return
        if (info?.phase === 'first-frame' && !firstFrameViewApplied) {
          applyFirstFrameView(info.palette || null)
        }
        showMeshProgress(info)
      },
    })
    return finish(renderer)
  } catch (meshError) {
    renderer?.destroy?.()
    if (dynamics3DRenderer === renderer) dynamics3DRenderer = null
    if (runId !== betaRunId) return true
    closeMeshProgress()
    firstFrameViewApplied = false
    console.warn('[betaLayers] 网格三维渲染失败，切换体积射线:', meshError)
  }

  try {
    const { AscVolumeRenderer } = await import('../js/ascVolumeRenderer.js')
    renderer = new AscVolumeRenderer({
      viewer: viewer.value,
      result,
      options: {
        mode: 'volume',
        opacity: options.opacity,
        maxSteps: options.maxSteps,
        maxDimension: options.maxDimension,
        frameDurationMs: options.frameDurationMs,
        paletteProvider: options.paletteProvider,
        onDataUpdate: handlePlaybackDataUpdate,
      },
    })
    await renderer.load()
    return finish(renderer)
  } catch (volumeError) {
    renderer?.destroy?.()
    console.warn('[betaLayers] 三维网格和体积射线均失败，回退贴地渲染:', volumeError)
    return false
  }
}
const betaLayers = async (payload, label = '冰川泥石流动力学模型', options = {}) => {
  const useDrape = options.drape !== false
  // 内存帧（冰岩崩启动动画）：跳过 ASC 拉取，直接走同一套贴地渲染
  const providedFrames =
    Array.isArray(options.frameValues) && options.frameValues.length ? options.frameValues : null
  const result = payload?.result
  if (!result || result.status !== 'ok') {
    cleanupBetaRenderer()
    clearHeatmapPrimitive()
    return
  }

  const meta = result.meta || {}
  const frameFiles = Array.isArray(result.frameFiles) ? result.frameFiles : []
  const ncols = Number(meta.ncols)
  const nrows = Number(meta.nrows)
  const cellsize = Number(meta.cellsize)
  const centerLon = Number(meta.centerLon)
  const centerLat = Number(meta.centerLat)
  const globalMax = Math.max(Number(meta.globalMax) || 0, 1e-6)

  if (!providedFrames && options.use3D !== false) {
    const rendered3D = await tryRenderDynamics3D(result, label, options)
    if (rendered3D) return
  }

  // 兼容旧任务：没有 ASC 元数据时仍使用原来的 GeoJSON heatmap 链路
  if (
    !viewer.value ||
    !(providedFrames || (result.ascBase && frameFiles.length > 0)) ||
    !(ncols > 0) ||
    !(nrows > 0) ||
    !(cellsize > 0) ||
    !Number.isFinite(centerLon) ||
    !Number.isFinite(centerLat)
  ) {
    if (!result.outputBase) {
      cleanupBetaRenderer()
      clearHeatmapPrimitive()
      return
    }

    cleanupBetaRenderer()
    stopHeatmapCycle()
    const heatmapFrameCount = Math.max(1, Number(result.frameCount) || 1)
    currentHeatmapIndex = 1
    avaflowOutputBase.value = result.outputBase
    avaflowFrameCount.value = heatmapFrameCount
    await loadHeatmap(1)

    const bbox = Array.isArray(result.bbox) ? result.bbox.map(Number) : null
    if (bbox && bbox.length === 4 && bbox.every(Number.isFinite)) {
      flyToResultRect(Cesium.Rectangle.fromDegrees(bbox[0], bbox[1], bbox[2], bbox[3]), RESULT_CAMERA_LIFT_M, 1.5)
    }
    let heatmapPlaybackSession = 0
    heatmapPlaybackSession = registerDynamicsPlayback({
      label,
      frameCount: heatmapFrameCount,
      currentIndex: 0,
      adapter: {
        play: () => {
          if (dynamicsPlaybackAdapter?.session !== heatmapPlaybackSession) return false
          startBetaHeatmapPlayback()
          return true
        },
        pause: () => {
          stopHeatmapCycle()
        },
        seek: async index => {
          if (dynamicsPlaybackAdapter?.session !== heatmapPlaybackSession) return false
          stopHeatmapCycle()
          const safeIndex = clampPlaybackFrameIndex(index, heatmapFrameCount)
          currentHeatmapIndex = safeIndex + 1
          dynamicsPlayback.currentIndex = safeIndex
          await loadHeatmap(currentHeatmapIndex)
          return safeIndex
        },
      },
    })
    startBetaHeatmapPlayback()
    return
  }

  // ---- 贴地渲染分支（影像图层）----
  // 背景：ASC 帧是整片栅格（本例 444x247），原先把它当成一个水平 BOX 渲染：
  // 只取网格中心点的一处地面高度再整体抬高 ~30m，地形起伏几百米时必然
  // 一边悬空、一边穿地，这就是“不贴地”的根因。
  // 现在把每帧流深画成带透明度的 PNG，交给 Cesium 影像图层承载：
  // 影像由 Cesium 自动贴合地形网格，天然贴地；无数据像元全透明。
  // 若缺少 bbox 或出错，则回退到下面的 BOX 渲染分支。
  if (useDrape) {
    const rawBbox = Array.isArray(result.bbox) ? result.bbox.map(Number) : null
    const hasBbox = !!(rawBbox && rawBbox.length === 4 && rawBbox.every(Number.isFinite))
    if (hasBbox) {
      let drapeOk = false
      try {
        cleanupBetaRenderer()
        clearHeatmapPrimitive()
        const runId = ++betaRunId

        const fmeta = proFieldMeta(meta.field)
        // 空场保护：某字段全场为 0（例如 zB-zL≈0 时泥石流层为空）时直接提示，不再渲染空图层
        if (!(globalMax > 1e-6)) {
          cleanupBetaRenderer()
          clearHeatmapPrimitive()
          ElMessage.closeAll()
          ElMessage({
            message:
              fmeta.title + ' 全场最大值为 0，没有可渲染内容' +
              (meta.field === 'solid' ? '（zB - zL 无物源，请检查灾前/灾后地形）' : '（请检查输入数据或改用其他渲染场）'),
            type: 'warning',
            duration: 6000,
          })
          return
        }

        const [west, south, east, north] = rawBbox
        const rect = Cesium.Rectangle.fromDegrees(west, south, east, north)
        const maxDim = 1024
        const scale = Math.max(1, Math.max(ncols, nrows) / maxDim)
        const width = Math.max(2, Math.round(ncols / scale))
        const height = Math.max(2, Math.round(nrows / scale))

        const total = providedFrames ? providedFrames.length : frameFiles.length
        const onProgress = done => {
          if (done % 5 === 0 || done === total) {
            ElMessage({ message: '帧转换中 ' + done + '/' + total, type: 'info', duration: 800 })
          }
        }
        const paintOptions = meta.field === 'speed' ? { ramp: 'speed' } : null
        const { frames: rawFrames, wetBbox } = providedFrames
          ? await buildAvaflowDataSetFromValues(
              providedFrames,
              globalMax,
              width,
              height,
              onProgress,
              'visual',
              paintOptions,
            )
          : await buildAvaflowDataSet(
              frameFiles,
              result.ascBase,
              globalMax,
              width,
              height,
              onProgress,
              'visual',
              paintOptions,
            )
        if (runId !== betaRunId) return

        // 预合成过渡帧：在相邻原始帧之间补齐过渡帧，播放时只切换单层，不再做双层 alpha 渐变
        const transitionSteps = rawFrames.length > 80 ? 0 : rawFrames.length > 40 ? 1 : 2
        const frames =
          transitionSteps > 0
            ? await buildCrossfadeFrames(rawFrames, transitionSteps, 512)
            : rawFrames
        if (runId !== betaRunId) return
        betaDrapeFrameCount = rawFrames.length
        betaDrapeTransitionSteps = transitionSteps

        const view = computeBetaViewRect(meta, wetBbox, width, height, ncols, nrows, cellsize)
        flyToResultRect(view.rectangle)

        const layerCollection = viewer.value.scene.imageryLayers
        const providers = []
        frames.forEach(url => {
          const provider = new Cesium.SingleTileImageryProvider({
            url,
            rectangle: rect,
            tileWidth: width,
            tileHeight: height,
          })
          providers.push(provider)
          const layer = layerCollection.addImageryProvider(provider)
          // 所有帧常驻且保持 show=true，用 alpha 控制显隐：
          // 这样 Cesium 会提前加载/上传全部帧纹理，切帧时不会再出现“旧帧已隐藏、新帧未就绪”的空档。
          layer.show = true
          layer.alpha = 0
          betaDrapeLayers.push(layer)
        })
        if (!betaDrapeLayers.length) throw new Error('未创建任何贴地图层')

        const waitForProviderReady = provider => {
          if (!provider || provider.ready || !provider.readyEvent?.addEventListener) {
            return Promise.resolve()
          }
          return new Promise(resolve => {
            let settled = false
            let remove = () => {}
            let timeoutId = 0
            const finish = () => {
              if (settled) return
              settled = true
              clearTimeout(timeoutId)
              try { remove() } catch (e) {}
              resolve()
            }
            remove = provider.readyEvent.addEventListener(finish)
            timeoutId = setTimeout(finish, 4000)
          })
        }
        await Promise.all(providers.map(waitForProviderReady))
        if (runId !== betaRunId) return
        // 让 Cesium 完成首轮纹理上传后再开始播放
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        if (runId !== betaRunId) return

        // 预合成帧已经包含过渡效果：进度条只记原始帧，过渡帧仅用于视觉平滑
        setBetaDrapeDisplayIndex(0)
        registerDynamicsPlayback({
          label,
          frameCount: rawFrames.length,
          currentIndex: 0,
          adapter: {
            play: () => {
              if (runId !== betaRunId) return false
              return playBetaDrapePlayback()
            },
            pause: () => {
              if (runId === betaRunId) pauseBetaDrapePlayback()
            },
            seek: index => {
              if (runId !== betaRunId) return false
              return seekBetaDrapePlayback(index)
            },
          },
        })
        playBetaDrapePlayback()

        // 图例：流深色带（复用地图右下角图例组件）
        const flowLegend = {
          title: fmeta.title,
          unit: fmeta.unit,
          stops: [0, 0.25, 0.5, 0.75, 1],
          colors: fmeta.colors,
          ticks: ['0', (globalMax / 2).toFixed(1), globalMax.toFixed(1)],
        }
        legendLayers.value = legendLayers.value.filter(l => l.id !== BETA_FLOW_LEGEND_ID)
        legendLayers.value.push({ id: BETA_FLOW_LEGEND_ID, ...flowLegend, gradient: legendGradient(flowLegend) })

        // 调控工况：把本次真正抬高过的范围画出来，方便判断拦挡是否压在流路上
        drawRegulationZones(meta.terrainEdits)

        console.log(
          '[betaLayers] 贴地渲染就绪:',
          view.source,
          width + 'x' + height,
          frames.length + ' 帧',
          'maxDepth=' + globalMax.toFixed(2) + 'm',
        )
        ElMessage.closeAll()
        ElMessage({ message: label + ' 渲染完成', type: 'success', duration: 2000 })
        drapeOk = true
      } catch (e) {
        console.error('[betaLayers] 贴地渲染失败，回退 BOX 渲染:', e)
        cleanupBetaRenderer()
      }
      if (drapeOk) return
    }
  }

  cleanupBetaRenderer()
  clearHeatmapPrimitive()

  const runId = ++betaRunId

  try {
    const Renderer = (await import('../../Simulation-extracted/DebrisFlow/index.js')).default
    const maxDim = 512
    const scale = Math.max(1, Math.max(ncols, nrows) / maxDim)
    const width = Math.max(2, Math.round(ncols / scale))
    const height = Math.max(2, Math.round(nrows / scale))
    const renderCellSize = cellsize * scale

    // ① 先把全部帧转成打包 PNG（只依赖 meta），顺便算出湿区并集用于定位相机
    const total = frameFiles.length
    const { frames: dataSet, wetBbox } = await buildAvaflowDataSet(
      frameFiles,
      result.ascBase,
      globalMax,
      width,
      height,
      done => {
        if (done % 5 === 0 || done === total) {
          ElMessage({ message: '帧转换中 ' + done + '/' + total, type: 'info', duration: 800 })
        }
      },
    )
    if (runId !== betaRunId) return

    // ② 相机自动定位。
    // 说明：sampleTerrain 本身不是根因；旧 rectangles 崩溃来自 Viewer 被 Vue 深度代理，
    // raw/Proxy 引用混入同一棵 TileAvailability 四叉树（MapLayout 已改为 shallowRef）。
    // 这里仍优先读已加载好的瓦片（globe.getHeight），避免相机尚未飞到该区域时产生大量地形请求。

    const view = computeBetaViewRect(meta, wetBbox, width, height, ncols, nrows, cellsize)
    const groundHeight = getGroundHeightMeters(view.centerLon, view.centerLat, 3000)
    console.log(
      '[betaLayers] 定位到' + view.source + ':',
      view.centerLon.toFixed(5) + ',' + view.centerLat.toFixed(5),
      '| 地面高度=' + groundHeight.toFixed(1) + 'm',
    )
    if (runId !== betaRunId) return
    flyToResultRect(view.rectangle)

    // ③ 建渲染器：网格仍定位在原始中心点上，整体抬高一点避开地形起伏
    const sim = new Renderer({
      viewer: viewer.value,
      width,
      height,
      cellSize: renderCellSize,
      rect: [ncols, nrows],
      range: [0, globalMax],
      debrisJSON: turf.featureCollection([]),
      lakeName: 'avaflow',
      deepWaterColor: '#5c3a1e',
      lightWaterColor: '#c8a050',
      renderTerrain: false,
      renderHeatMap: true,
      renderOriginData: false,
      loop: false,
    })
    betaSim = sim

    // 平面 DEM 初始化：网格按中心点地面高度定位，避免逐像元采样在线地形导致 Cesium 崩溃
    const betaThickness = 20
    // betaClearance：整体再抬 30m，免得被起伏地形和地形网格误差挡掉
    const betaClearance = 30
    await sim.initBoxFlat({
      center: Cesium.Cartesian3.fromDegrees(centerLon, centerLat, groundHeight + betaClearance + betaThickness / 2),
      terrainHeight: groundHeight + betaClearance,
      minThickness: betaThickness,
      renderDirectFrames: false,
      renderPackedFrames: true,
    })
    if (betaSim !== sim) return

    // ④ 交给 dataSet 播放：单相数据，dataSet2/3 留空即可（updateDataSets 已做空数组保护）
    sim.dataSet = dataSet
    sim.dataSet2 = []
    sim.dataSet3 = []
    sim.frame = 0
    sim.dataSetIdx = 0
    sim._dataSetApplied = false
    let lastFallbackFrame = -1
    let lastFallbackPlaying = null
    const syncFallbackPlayback = () => {
      if (runId !== betaRunId) return
      const frameCount = sim.dataSet?.length || dataSet.length || 0
      if (!frameCount) return
      const currentIndex = Math.max(0, Math.min(frameCount - 1, Number(sim.dataSetIdx) || 0))
      const playing = !sim.paused && currentIndex < frameCount - 1
      if (currentIndex === lastFallbackFrame && playing === lastFallbackPlaying) return
      lastFallbackFrame = currentIndex
      lastFallbackPlaying = playing
      updateDynamicsPlaybackFrame({ index: currentIndex, frameCount, playing })
    }
    sim.onDataUpdate = syncFallbackPlayback
    sim.onPlaybackStateChange = syncFallbackPlayback
    registerDynamicsPlayback({
      label,
      frameCount: dataSet.length,
      currentIndex: 0,
      adapter: {
        play: () => {
          if (runId !== betaRunId) return false
          sim.play()
          return true
        },
        pause: () => {
          if (runId === betaRunId) sim.pause()
        },
        seek: index => {
          if (runId !== betaRunId) return false
          return sim.setFrame(index)
        },
      },
    })
    // 每渲染帧 frame += 0.01 * renderSpeed，帧号 = frame * 2：3.0 大约 10 秒播完 41 帧
    sim.renderSpeed = 3.0
    sim.paused = false
    dynamicsPlayback.playing = dataSet.length > 1
    console.log(
      '[betaLayers] 帧数据就绪:',
      dataSet.length + ' 帧',
      width + 'x' + height,
      'globalMax=' + globalMax.toFixed(2),
    )

    ElMessage.closeAll()
    ElMessage({ message: label + ' 渲染完成', type: 'success', duration: 2000 })
  } catch (e) {
    cleanupBetaRenderer()
    console.error('[betaLayers] DebrisFlow render failed:', e)
    ElMessage.closeAll()
    ElMessage({ message: 'DebrisFlow 渲染失败: ' + (e.message || e), type: 'error' })
  }

}
// 冰川泥石流动力学模型 复用 beta 的 ASC 贴地逐帧渲染链路
const alphaLayers = payload => {
  if (payload?.historyPlayback) clearManualTerrainOverlaysForHistory()
  return betaLayers(payload, payload?.label || '冰川泥石流动力学模型', {
    use3D: payload?.use3D !== false,
    volumeMode: payload?.volumeMode,
    opacity: payload?.opacity,
  })
}
// 冰岩崩动力学模型（python_port）复用 beta 的 ASC 帧渲染链路
const proLayers = payload => {
  if (payload?.historyPlayback) clearManualTerrainOverlaysForHistory()
  if (payload?.result?.status === 'ok') settleAvainitRegionForFrames()
  return betaLayers(payload, '冰岩崩动力学模型', {
    use3D: payload?.use3D !== false,
    volumeMode: payload?.volumeMode,
    opacity: payload?.opacity,
  })
}
const kuijueLayers = payload => {
  if (payload?.historyPlayback) clearManualTerrainOverlaysForHistory()
  return betaLayers(payload, payload?.label || '堵江溃决灾害链模型', {
    use3D: payload?.use3D !== false,
    volumeMode: payload?.volumeMode,
    opacity: payload?.opacity,
    verticalExaggeration: payload?.verticalExaggeration ?? 1.0,
    minWetCells: payload?.minWetCells ?? 4,
    paletteProvider: frameTime =>
      kuijuePaletteForScenario(payload?.result?.meta?.scenarioId, frameTime),
  })
}

// ===== 断链 / 沿程调控：地图手绘封闭范围 =====
// LeTh 面板点「在地图上绘制」后进入绘制模式：左键逐点、右键结束、Esc 取消；
// 结束后把 WGS84 顶点数组回传给 LeTh 面板，随计算一起提交给后端做地形抬升。
const leThRef = ref(null)
let terrainDrawHandler = null
let terrainDrawLonLat = []
let terrainDrawPurpose = 'terrain'
let terrainDrawEntities = []
let terrainFeatureEntities = []

// 统一判断当前是否处于测量或绘制模式。
// 这些模式使用地图左键，属性弹窗处理器必须让位。
const isMapPickBlocked = () =>
  Boolean(activeMeasureTool.value || terrainDrawHandler)

// 统一判断实体是否由自己的处理器负责弹窗。
// 通用 WMS GetFeatureInfo 处理器遇到这些实体时不再抢点击。
const hasDedicatedPopup = entity =>
  Boolean(
    entity?.hasDedicatedPopup ||
    entity?.dujiangTag ||
    entity?.noDujiangTag ||
    entity?.suscResultTag ||
    entity?.riskSourcePointTag ||
    entity?.riskSourceLineTag ||
    entity?.iceRockRiskTag ||
    entity?.gullyDamTag ||
    entity?.isDzdDevice ||
    entity?.isWeatherStation ||
    entity?.isFeedWeather ||
    entity?.isFeedSeismic ||
    entity?.isFeedGnss ||
    entity?.forecastInfo ||
    entity?.riverTag ||
    entity?.glacierTag,
  )
// ===== 溃决洪水模型：地图单击选取溃口位置 =====
const kuijueBreachPicking = ref(false)
const stopKuijueBreachPick = () => {
  kuijueBreachPicking.value = false
  window.removeEventListener('keydown', onKuijueBreachPickKeydown)
}

const cancelKuijueBreachPick = () => {
  stopKuijueBreachPick()
  leThRef.value?.onKuijueBreachPickCancelled?.()
}

const onKuijueBreachPickKeydown = event => {
  if (event.key === 'Escape') {
    event.preventDefault()
    cancelKuijueBreachPick()
  }
}

const startKuijueBreachPointPick = () => {
  if (!viewer.value?.scene) return
  kuijueBreachPicking.value = true
  window.addEventListener('keydown', onKuijueBreachPickKeydown)
  ElMessage({ message: '请在地图上单击选择溃口位置', type: 'info', duration: 4000 })
}

const handleKuijueBreachPick = event => {
  event.preventDefault()
  event.stopPropagation()
  const v = viewer.value
  if (!v?.scene?.canvas) return
  const rect = v.scene.canvas.getBoundingClientRect()
  const position = new Cesium.Cartesian2(event.clientX - rect.left, event.clientY - rect.top)
  const ray = v.camera.getPickRay(position)
  let cartesian = ray ? v.scene.globe.pick(ray, v.scene) : null
  if (!cartesian) cartesian = v.camera.pickEllipsoid(position, Cesium.Ellipsoid.WGS84)
  if (!cartesian) {
    ElMessage({ message: '未获取到有效地图位置，请重新点击', type: 'warning' })
    return
  }
  const carto = Cesium.Cartographic.fromCartesian(cartesian)
  if (!carto) {
    ElMessage({ message: '溃口位置解析失败，请重新点击', type: 'warning' })
    return
  }
  const lon = Cesium.Math.toDegrees(carto.longitude)
  const lat = Cesium.Math.toDegrees(carto.latitude)
  stopKuijueBreachPick()
  leThRef.value?.onKuijueBreachPicked?.(lon, lat)
  ElMessage({ message: '溃口位置已选取', type: 'success', duration: 2200 })
}

const removeTerrainDrawEntities = () => {
  const v = viewer.value
  if (v) {
    terrainDrawEntities.forEach(entity => {
      try {
        v.entities.remove(entity)
      } catch (e) {
        /* ignore */
      }
    })
  }
  terrainDrawEntities = []
}

const TERRAIN_FEATURE_COLORS = ['#ffb703', '#38e1ff', '#ff6b6b', '#8ce99a', '#c084fc']

const clearTerrainFeatureFootprints = () => {
  const v = viewer.value
  if (v) {
    terrainFeatureEntities.forEach(entity => {
      try {
        v.entities.remove(entity)
      } catch (e) {
        /* ignore */
      }
    })
  }
  terrainFeatureEntities = []
}

const renderTerrainFeatureFootprints = features => {
  clearTerrainFeatureFootprints()
  const v = viewer.value
  if (!v || !Array.isArray(features) || !features.length) return
  features.forEach((feature, index) => {
    const ring = Array.isArray(feature?.polygon) ? feature.polygon : []
    const lonLat = ring
      .map(pt => [Number(pt?.[0]), Number(pt?.[1])])
      .filter(pt => Number.isFinite(pt[0]) && Number.isFinite(pt[1]))
    if (lonLat.length < 3) return
    const positions = lonLat.map(pt => Cesium.Cartesian3.fromDegrees(pt[0], pt[1]))
    const isNotch = feature.type === 'notch'
    const palette = isNotch
      ? ['#38e1ff', '#7ae7ff', '#3a86ff', '#00b4d8']
      : TERRAIN_FEATURE_COLORS
    const color = Cesium.Color.fromCssColorString(
      palette[index % palette.length],
    )
    const suffix = feature.id || String(index)
    try {
      terrainFeatureEntities.push(
        v.entities.add({
          id: 'terrainFeature_' + suffix,
          polygon: {
            hierarchy: new Cesium.PolygonHierarchy(positions),
            material: color.withAlpha(0.32),
            outline: true,
            outlineColor: color,
            outlineWidth: 3,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          },
        }),
      )
      terrainFeatureEntities.push(
        v.entities.add({
          id: 'terrainFeatureEdge_' + suffix,
          polyline: {
            positions: positions.concat([positions[0]]),
            width: 4,
            material: color,
            clampToGround: true,
          },
        }),
      )
      const center = Cesium.BoundingSphere.fromPoints(positions).center
      terrainFeatureEntities.push(
        v.entities.add({
          id: 'terrainFeatureLabel_' + suffix,
          position: center,
          label: {
            text:
              (isNotch ? '开槽' : '拦挡') +
              (index + 1) +
              (feature.value ? ' · ' + feature.value + 'm' : ''),
            font: '12px sans-serif',
            fillColor: color,
            outlineColor: Cesium.Color.fromCssColorString('#061b33'),
            outlineWidth: 3,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
        }),
      )
    } catch (e) {
      console.warn('[terrainFeatures] 拦挡范围绘制失败:', e)
    }
  })
}

const destroyTerrainDrawHandler = () => {
  if (terrainDrawHandler) {
    try {
      terrainDrawHandler.destroy()
    } catch (e) {
      /* ignore */
    }
    terrainDrawHandler = null
  }
  document.removeEventListener('keydown', terrainDrawKeyHandler)
}

const clearTerrainDraw = () => {
  destroyTerrainDrawHandler()
  terrainDrawLonLat = []
  removeTerrainDrawEntities()
}

// 仅在实际加载历史回放前移除当前手绘叠加层，正常模拟流程不调用。
const clearManualTerrainOverlaysForHistory = () => {
  clearTerrainDraw()
  clearTerrainFeatureFootprints()
  clearAvainitRegionEntities({ resetAnimatedKey: true })
  terrainDrawPurpose = 'terrain'
}

const renderTerrainDraw = () => {
  removeTerrainDrawEntities()
  const v = viewer.value
  if (!v || terrainDrawLonLat.length === 0) return
  const cartesians = terrainDrawLonLat.map(p => Cesium.Cartesian3.fromDegrees(p[0], p[1]))
  terrainDrawLonLat.forEach((p, index) => {
    terrainDrawEntities.push(
      v.entities.add({
        position: Cesium.Cartesian3.fromDegrees(p[0], p[1]),
        point: {
          pixelSize: 8,
          color: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.fromCssColorString('#ff9f1c'),
          outlineWidth: 2,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: String(index + 1),
          font: '12px sans-serif',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -16),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      }),
    )
  })
  if (cartesians.length >= 2) {
    terrainDrawEntities.push(
      v.entities.add({
        polyline: {
          positions: cartesians.length >= 3 ? cartesians.concat([cartesians[0]]) : cartesians,
          width: 3,
          material: Cesium.Color.fromCssColorString('#ffb703'),
          clampToGround: true,
        },
      }),
    )
  }
  if (cartesians.length >= 3) {
    terrainDrawEntities.push(
      v.entities.add({
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(cartesians),
          material: Cesium.Color.fromCssColorString('#ffb703').withAlpha(0.35),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        },
      }),
    )
  }
}

// 在多边形内采样地形，最小二乘拟合坡面，得到真实下坡方位角与坡度
const pointInPolygon = (x, y, ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = Number(ring[i][0])
    const yi = Number(ring[i][1])
    const xj = Number(ring[j][0])
    const yj = Number(ring[j][1])
    const crosses = yi > y !== yj > y
    const xCross = ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi
    if (crosses && x < xCross) inside = !inside
  }
  return inside
}

const cesiumFallbackDemCache = new Map()

/**
 * Sample a regular UTM DEM from the active Cesium terrain provider.
 * The browser writes an ASC fallback; the backend merges it with the local
 * high-resolution DEM and only uses Cesium outside the local DEM coverage.
 */
async function generateCesiumTerrainFallback(payload = {}) {
  const v = viewer.value
  if (!v?.terrainProvider) throw new Error('Cesium 地形服务尚未初始化')
  const providerName = v.terrainProvider?.constructor?.name || ''
  if (providerName === 'EllipsoidTerrainProvider') {
    throw new Error('当前球体使用椭球地形，请先配置 Cesium 地形服务')
  }

  const sourceField = payload.sourceField || {}
  let ascText = sourceField.ascText || ''
  if (!ascText) {
    const url = sourceField.ascUrl || sourceField.url
    if (!url) throw new Error('缺少源区 ASC，无法计算 Cesium 补全范围')
    const response = await fetch(url)
    if (!response.ok) throw new Error(`源区 ASC 读取失败 (${response.status})`)
    ascText = await response.text()
  }

  const sourceCrs = String(payload.sourceCrs || sourceField.crs || 'EPSG:32646').trim()
  const plan = computeCesiumFallbackPlan(ascText, {
    flowAzimuth: payload.flowAzimuth,
    downstreamExtensionM: payload.downstreamExtensionM,
    maxDomainCells: payload.maxDomainCells,
    cellSize: payload.cellSize,
  })
  const level = Math.max(1, Math.floor(Number(payload.level) || 13))
  const cacheKey = [
    sourceField.id || sourceField.jobId || sourceField.url || sourceField.ascUrl || '',
    sourceCrs,
    plan.xllcorner,
    plan.yllcorner,
    plan.ncols,
    plan.nrows,
    plan.cellsize,
    level,
  ].join('|')
  if (cesiumFallbackDemCache.has(cacheKey)) {
    payload.onProgress?.({ completed: plan.cellCount, total: plan.cellCount, percent: 100, cached: true })
    const cached = cesiumFallbackDemCache.get(cacheKey)
    return new File([cached], `cesium_fallback_${Date.now()}.asc`, { type: 'text/plain' })
  }

  const provider = v.terrainProvider
  if (provider?.readyPromise) await provider.readyPromise
  const values = new Float64Array(plan.ncols * plan.nrows)
  const batchSize = 2500
  const total = values.length
  for (let start = 0; start < total; start += batchSize) {
    const end = Math.min(total, start + batchSize)
    const cartographics = new Array(end - start)
    for (let index = start; index < end; index++) {
      const row = Math.floor(index / plan.ncols)
      const col = index % plan.ncols
      const x = plan.xllcorner + (col + 0.5) * plan.cellsize
      const y = plan.yllcorner + (plan.nrows - row - 0.5) * plan.cellsize
      let lonLat
      try {
        lonLat = proj4(sourceCrs, 'EPSG:4326', [x, y])
      } catch (error) {
        throw new Error(`地形坐标转换失败（${sourceCrs}）：${error?.message || error}`)
      }
      cartographics[index - start] = Cesium.Cartographic.fromDegrees(lonLat[0], lonLat[1])
    }
    const sampled = await Cesium.sampleTerrain(provider, level, cartographics)
    for (let offset = 0; offset < sampled.length; offset++) {
      const height = Number(sampled[offset]?.height)
      values[start + offset] = Number.isFinite(height) ? height : NaN
    }
    payload.onProgress?.({
      completed: end,
      total,
      percent: Math.round((end / total) * 100),
    })
  }

  const filled = fillMissingHeights(values, plan.nrows, plan.ncols)
  const text = serializeAsciiGrid({
    ncols: plan.ncols,
    nrows: plan.nrows,
    xllcorner: plan.xllcorner,
    yllcorner: plan.yllcorner,
    cellsize: plan.cellsize,
    values: filled,
  })
  cesiumFallbackDemCache.set(cacheKey, text)
  return new File([text], `cesium_fallback_${Date.now()}.asc`, { type: 'text/plain' })
}
const sampleDownslopeInfo = async points => {
  const v = viewer.value
  const ring = Array.isArray(points) ? points : []
  if (!v || ring.length < 3) return null
  let minLon = Infinity
  let minLat = Infinity
  let maxLon = -Infinity
  let maxLat = -Infinity
  ring.forEach(p => {
    const lon = Number(p[0])
    const lat = Number(p[1])
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
    minLon = Math.min(minLon, lon)
    maxLon = Math.max(maxLon, lon)
    minLat = Math.min(minLat, lat)
    maxLat = Math.max(maxLat, lat)
  })
  if (!Number.isFinite(minLon) || !(maxLon > minLon) || !(maxLat > minLat)) return null

  const samples = ring.map(p => [Number(p[0]), Number(p[1])])
  const steps = 5
  for (let i = 1; i < steps; i++) {
    for (let j = 1; j < steps; j++) {
      const lon = minLon + ((maxLon - minLon) * i) / steps
      const lat = minLat + ((maxLat - minLat) * j) / steps
      if (pointInPolygon(lon, lat, ring)) samples.push([lon, lat])
    }
  }
  if (samples.length < 4) return null

  let heights = null
  try {
    const cartos = samples.map(p => Cesium.Cartographic.fromDegrees(p[0], p[1]))
    const sampled = await Promise.race([
      Cesium.sampleTerrainMostDetailed(v.terrainProvider, cartos),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('terrain sampling timeout')), 4000),
      ),
    ])
    heights = sampled.map(c => c.height)
  } catch (e) {
    console.warn('[avainit] terrain sampling fallback:', e?.message || e)
    heights = samples.map(p => getGroundHeightMeters(p[0], p[1], 3000))
  }

  const valid = []
  let minH = Infinity
  let maxH = -Infinity
  samples.forEach((p, i) => {
    const h = Number(heights?.[i])
    if (!Number.isFinite(h)) return
    valid.push([p[0], p[1], h])
    minH = Math.min(minH, h)
    maxH = Math.max(maxH, h)
  })
  // 地形未加载（全场等高）时不做坡向推断，交由后端按长轴回退
  if (valid.length < 4 || maxH - minH < 1.0) return null

  const lon0 = valid.reduce((sum, p) => sum + p[0], 0) / valid.length
  const lat0 = valid.reduce((sum, p) => sum + p[1], 0) / valid.length
  const hMean = valid.reduce((sum, p) => sum + p[2], 0) / valid.length
  const mPerLat = 111320
  const mPerLon = 111320 * Math.cos((lat0 * Math.PI) / 180)
  let sx2 = 0
  let sy2 = 0
  let sxy = 0
  let sxh = 0
  let syh = 0
  valid.forEach(p => {
    const x = (p[0] - lon0) * mPerLon
    const y = (p[1] - lat0) * mPerLat
    const dh = p[2] - hMean
    sx2 += x * x
    sy2 += y * y
    sxy += x * y
    sxh += x * dh
    syh += y * dh
  })
  const det = sx2 * sy2 - sxy * sxy
  if (!(Math.abs(det) > 1e-9)) return null
  const gradEast = (sxh * sy2 - syh * sxy) / det
  const gradNorth = (syh * sx2 - sxh * sxy) / det
  const azimuth = (Math.atan2(-gradEast, -gradNorth) * 180) / Math.PI
  const slope = (Math.atan(Math.hypot(gradEast, gradNorth)) * 180) / Math.PI
  return {
    azimuth: (azimuth + 360) % 360,
    slope,
    sampleCount: valid.length,
    heightRange: maxH - minH,
  }
}

const finishTerrainDraw = async () => {
  if (terrainDrawLonLat.length < 3) {

    ElMessage({
      message: '至少需要 3 个顶点才能封闭范围，请继续绘制或按 Esc 取消',
      type: 'warning',
      duration: 3500,
    })
    return
  }
  const points = terrainDrawLonLat.map(p => [Number(p[0].toFixed(7)), Number(p[1].toFixed(7))])
  terrainDrawLonLat = points
  destroyTerrainDrawHandler()
  renderTerrainDraw()
  terrainDrawLonLat = []
  if (terrainDrawPurpose === 'avainit') {
    const terrain = await sampleDownslopeInfo(points)
    if (leThRef.value && leThRef.value.onAvainitPolygonDrawn) {
      leThRef.value.onAvainitPolygonDrawn(points, terrain)
    }
  } else if (leThRef.value && leThRef.value.onTerrainPolygonDrawn) {

    leThRef.value.onTerrainPolygonDrawn(points)
  }
  terrainDrawPurpose = 'terrain'
  removeTerrainDrawEntities()
  ElMessage({ message: '已绘制封闭范围（' + points.length + ' 个顶点）', type: 'success', duration: 3000 })
}

const terrainDrawKeyHandler = event => {
  if (event.key === 'Escape') cancelTerrainDraw()
}

const cancelTerrainDraw = () => {
  clearTerrainDraw()
  if (terrainDrawPurpose === 'avainit') {
    if (leThRef.value && leThRef.value.onAvainitDrawCancelled) {
      leThRef.value.onAvainitDrawCancelled()
    }
  } else if (leThRef.value && leThRef.value.onTerrainDrawCancelled) {
    leThRef.value.onTerrainDrawCancelled()
  }
  terrainDrawPurpose = 'terrain'
  ElMessage({ message: '已取消绘制', type: 'info', duration: 2000 })
}

const startTerrainDraw = (payload = {}) => {
  terrainDrawPurpose = payload && payload.purpose === 'avainit' ? 'avainit' : 'terrain'
  clearTerrainDraw()
  const v = viewer.value
  if (!v) return
  ElMessage({ message: '左键逐点绘制，右键结束，Esc 取消', type: 'info', duration: 5000 })
  const handler = new Cesium.ScreenSpaceEventHandler(v.scene.canvas)
  terrainDrawHandler = handler
  const pickPosition = position => {
    const ray = v.camera.getPickRay(position)
    let cartesian = ray ? v.scene.globe.pick(ray, v.scene) : null
    if (!cartesian) cartesian = v.camera.pickEllipsoid(position, v.scene.globe.ellipsoid)
    return cartesian
  }
  handler.setInputAction(event => {
    const cartesian = pickPosition(event.position)
    if (!cartesian) return
    const carto = Cesium.Cartographic.fromCartesian(cartesian)
    terrainDrawLonLat.push([
      Cesium.Math.toDegrees(carto.longitude),
      Cesium.Math.toDegrees(carto.latitude),
    ])
    renderTerrainDraw()
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
  handler.setInputAction(() => finishTerrainDraw(), Cesium.ScreenSpaceEventType.RIGHT_CLICK)
  document.addEventListener('keydown', terrainDrawKeyHandler)
}

const floodLayersTest = async payload => {
  const method = payload.renderMethod || 'debrisflow'
  console.log('[floodLayersTest] 参数:', payload, '渲染方案:', method)
  ElMessage({ message: `正在加载 ${method} 渲染器...`, type: 'info', duration: 0 })

  try {
    window.Cesium = Cesium
    let Renderer
    if (method === 'watersimulation') {
      Renderer = (await import('../../Simulation-extracted/WaterSImulation/index.js')).default
    } else if (method === 'sph') {
      Renderer = (await import('../../Simulation-extracted/SPH/index.js')).default
    } else {
      Renderer = (await import('../../Simulation-extracted/DebrisFlow/index.js')).default
    }

    // 移除旧实例
    if (sdpSim) { clearInterval(sdpSim._frameInterval); sdpSim.remove(); sdpSim = null }

    // 解析第一帧 ASC 获取头信息
    const { parseASC } = await import('../utils/ascConverter.js')
    const firstResp = await fetch('/CS/asc_data/flood_output1.asc')
    const header = parseASC(await firstResp.text())

    const centerLon = header.xllcorner + (header.ncols * header.cellsize) / 2
    const centerLat = header.yllcorner + (header.nrows * header.cellsize) / 2
    const metersPerDegLon = 111320 * Math.cos(centerLat * Math.PI / 180)
    const cellSizeM = header.cellsize * (111320 + metersPerDegLon) / 2
    const centerCart = Cesium.Cartesian3.fromDegrees(centerLon, centerLat)
    const sampled = await Cesium.sampleTerrain(viewer.value.terrainProvider, 13, [
      Cesium.Cartographic.fromCartesian(centerCart)
    ])
    const groundH = sampled[0]?.height || 3000
    const center = Cesium.Cartesian3.fromDegrees(centerLon, centerLat, groundH)

    const debrisJSON = turf.polygon([[
      [header.xllcorner, header.yllcorner],
      [header.xllcorner + header.ncols * header.cellsize, header.yllcorner],
      [header.xllcorner + header.ncols * header.cellsize, header.yllcorner + header.nrows * header.cellsize],
      [header.xllcorner, header.yllcorner + header.nrows * header.cellsize],
      [header.xllcorner, header.yllcorner],
    ]])

    if (method === 'watersimulation') {
      sdpSim = new Renderer({
        viewer: viewer.value, width: 256, height: 256,
        cellSize: cellSizeM * Math.max(header.ncols, header.nrows) / 256,
        lakeJSON: turf.featureCollection([]),
        debrisJSON: turf.featureCollection([debrisJSON]),
        deepWaterColor: '#5c3a1e', lightWaterColor: '#c8a050',
        renderHeatMap: true, renderOriginData: false, renderTerrain: false,
      })
      sdpSim.center = center; sdpSim.level = 13
      const tData = await sdpSim.initTerrain(center, 13)
      await sdpSim.genDemTexture(tData, true)
      sdpSim.initShader(); await sdpSim.initTexture()
      sdpSim.initFrameBuffer(); sdpSim.initRender()
    } else if (method === 'sph') {
      const sphCS = cellSizeM * Math.max(header.ncols, header.nrows) / 200
      sdpSim = new Renderer({
        viewer: viewer.value, width: header.ncols, height: header.nrows,
        cellSize: sphCS, rect: [header.ncols, header.nrows],
        validArea: { xmin:0, ymin:0, width:header.ncols, height:header.nrows },
        range: [0, 1], debrisJSON: turf.featureCollection([debrisJSON]),
        deepWaterColor: '#5c3a1e', lightWaterColor: '#c8a050', renderHeatMap: false,
      })
      await sdpSim.initBox({ center, level: 13 })
    } else {
      sdpSim = new Renderer({
        viewer: viewer.value, width: 2048, height: 2048,
        cellSize: cellSizeM * Math.max(header.ncols, header.nrows) / 2048,
        rect: [header.ncols, header.nrows], range: [0, 1],
        debrisJSON: turf.featureCollection([debrisJSON]),
        deepWaterColor: '#5c3a1e', lightWaterColor: '#c8a050',
        renderTerrain: false, renderHeatMap: false, renderOriginData: false,
      })
      await sdpSim.initBox({ center, level: 13 })
    }

    const totalFrames = 21; let currentFrame = 1
    const frameInterval = setInterval(async () => {
      if (!sdpSim || currentFrame > totalFrames) { clearInterval(frameInterval); return }
      if (sdpSim.loadAscAsWaterHeight) await sdpSim.loadAscAsWaterHeight(`/CS/asc_data/flood_output${currentFrame}.asc`)
      currentFrame++
    }, 600)
    sdpSim._frameInterval = frameInterval

    const terrainH = groundH + 2000
    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(centerLon, centerLat, terrainH),
      orientation: { heading: Cesium.Math.toRadians(0), pitch: Cesium.Math.toRadians(-60), roll: 0.0 },
    })
    ElMessage.closeAll()
    ElMessage({ message: `${method} 已启动`, type: 'success' })
  } catch (e) {
    ElMessage.closeAll()
    console.error('[floodLayersTest] 加载失败:', e)
    ElMessage({ message: '加载失败: ' + (e.message || e), type: 'error' })
  }
}

const floodLayers = () => {
  viewer.value.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(94.897921, 29.644425, 14336),
    //相机的姿态
    orientation: {
      heading: Cesium.Math.toRadians(20.66), //朝向
      pitch: Cesium.Math.toRadians(-28.15), //俯仰
      // pitch: Cesium.Math.toRadians(-90), //俯仰
      roll: 0.0, //滚转
    },
    complete: () => {
      // 飞行完成后启动热力图
      startHeatmapCycle_flood()
    },
  })
  // loadHeatmap().catch(error => {
  //   console.log('加载热力图失败', error)
  // })
  // 初始化加载
  loadHeatmap_flood(1).catch(error => {
    console.log('初始化热力图失败', error)
  })
  // 页面卸载时清理
  window.addEventListener('beforeunload', () => {
    stopHeatmapCycle()
    if (heatmapPrimitive) {
      viewer.value.scene.primitives.remove(heatmapPrimitive)
    }
  })
  // console.log('已跳转！！！')
}

const clearForecastEntity = () => {
  if (!viewer.value || !forecastEntityId) return
  const existing = viewer.value.entities.getById(forecastEntityId)
  if (existing) viewer.value.entities.remove(existing)
  forecastEntityId = null
}

const foreCast = params => {
  if (!viewer.value) return

  const rt = Number(params?.rt)
  const time = params?.time || '--'
  const longitude = Number(params?.lon)
  const latitude = Number(params?.lat)
  const pointId = params?.pointId
  const status =
    params?.status ||
    (Number.isFinite(rt) ? (rt < 0 ? 'no_ooa' : 'ok') : 'no_result')

  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    ElMessage({ message: '缺少有效的监测点坐标，无法定位预警点', type: 'error' })
    return
  }

  clearForecastEntity()

  if (status === 'no_result' || !Number.isFinite(rt)) {
    ElMessage({
      message: '未获得有效预测结果，请检查位移数据长度或变化趋势',
      type: 'warning',
    })
    return
  }

  let picture = 'safe'
  let forecastText = ''
  // 危险等级：红 > 橙 > 黄 > 蓝（点位样式、标签、弹窗角标都用这套配色）
  let levelLabel = '无加速变形'
  let levelColor = '#28c76f'
  if (status === 'no_ooa' || rt < 0) {
    picture = 'safe'
    levelLabel = '无加速变形'
    levelColor = '#28c76f'
    forecastText = '未检测到加速变形（OOA），暂无法计算失稳时间'
  } else if (rt < 24) {
    picture = 'warning_red'
    levelLabel = '红色预警'
    levelColor = '#ff4d4f'
    forecastText = `红色预警，预计还有${Math.round(rt)}小时发生滑坡`
  } else if (rt < 48) {
    picture = 'warning_orange'
    levelLabel = '橙色预警'
    levelColor = '#ff9f1c'
    forecastText = `橙色预警，预计还有${Math.round(rt)}小时发生滑坡`
  } else if (rt < 72) {
    picture = 'warning_yellow'
    levelLabel = '黄色预警'
    levelColor = '#f7d51d'
    forecastText = `黄色预警，预计还有${Math.round(rt)}小时发生滑坡`
  } else if (rt < 96) {
    picture = 'warning_blue'
    levelLabel = '蓝色预警'
    levelColor = '#4dabf7'
    forecastText = `蓝色预警，预计还有${Math.round(rt)}小时发生滑坡`
  } else {
    levelLabel = '超期'
    levelColor = '#9fc6e6'
    forecastText = `预计失稳时间超过96小时（约${Math.round(rt)}小时）`
  }
  if (rt >= 0) forecastText += `（预测时间：${time}）`

  const groundHeight = getGroundHeightMeters(longitude, latitude, 3000)
  const pointPosition = Cesium.Cartesian3.fromDegrees(
    longitude,
    latitude,
    groundHeight,
  )
  const entityId = `forecast-${pointId}-${Date.now()}`
  const levelCesiumColor = Cesium.Color.fromCssColorString(levelColor)
  const remainText =
    Number.isFinite(rt) && rt >= 0 ? Math.round(rt) + ' h' : '—'

  // 先把预警点实体加上，再飞相机。
  // 原来的实现把 entities.add 放在 flyTo 的 complete 回调里，一旦飞行被中断或
  // 地形尚未加载完成，complete 不触发，结果就是“计算完成但地图上什么都没有”。
  const entity = viewer.value.entities.add({
    id: entityId,
    pointId,
    name: '预警信息',
    position: pointPosition,
    billboard: {
      image: `/CS/img/${picture}.png`,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      width: 32,
      height: 32,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    // ellipse 是 geometry，贴地时 outline 会被 Cesium 禁用；
    // 这里显式给 height 并关闭 outline，避免两个控制台警告，同时保留填充警戒圈。
    ellipse: {
      semiMajorAxis: 420,
      semiMinorAxis: 420,
      height: 0,
      material: levelCesiumColor.withAlpha(0.18),
      outline: false,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
    },
    label: {
      text: `${levelLabel}｜剩余 ${remainText}`,
      font: '13px sans-serif',
      fillColor: levelCesiumColor,
      outlineColor: Cesium.Color.BLACK,
      outlineWidth: 3,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      pixelOffset: new Cesium.Cartesian2(0, -42),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  })
  entity.forecastInfo = {
    pointId,
    rt,
    time,
    status,
    levelLabel,
    levelColor,
    forecastText,
    longitude,
    latitude,
  }
  forecastEntityId = entityId

  if (!forecastHandler) {
    forecastHandler = new Cesium.ScreenSpaceEventHandler(
      viewer.value.scene.canvas,
    )
    forecastHandler.setInputAction(movement => {
      if (isMapPickBlocked()) return
      const picked = viewer.value.scene.pick(movement.position)
      if (!Cesium.defined(picked) || !picked.id) return
      if (!isForecastEntity(picked.id)) return
      currentPointId.value = picked.id.pointId
      showForecastInfoPopup(picked.id.forecastInfo, picked.id.pointId)
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
  }

  // 实体已经先加入，相机飞行只负责“取景”，不再决定实体是否存在。
  viewer.value.camera.flyToBoundingSphere(
    new Cesium.BoundingSphere(pointPosition, 1000),
    {
      offset: new Cesium.HeadingPitchRange(
        Cesium.Math.toRadians(250.0),
        Cesium.Math.toRadians(-55.0),
        18000,
      ),
      duration: 2.5,
    },
  )
}
/**
 * 预警点信息弹窗：单独设计的平台风格弹窗（深蓝卡片），
 * 展示该监测点记录的预警信息；「查看位移曲线」按钮再打开位移曲线图。
 */
const showForecastInfoPopup = (info, pointId) => {
  const f = info || {}
  const rtText =
    Number.isFinite(f.rt) && f.rt >= 0
      ? Math.round(f.rt) + ' 小时'
      : f.status === 'no_ooa'
        ? '未检测到加速变形'
        : '—'
  const lon = Number(f.longitude)
  const lat = Number(f.latitude)
  showPointInfoPopup({
    title: '监测预警点' + (pointId !== undefined && pointId !== null ? ' #' + pointId : ''),
    badge: f.levelLabel || '预警信息',
    badgeColor: f.levelColor || '',
    rows: [
      ['预警等级', f.levelLabel || '—'],
      ['预计失稳剩余时间', rtText],
      ['预测时间', f.time || '—'],
      ['监测点编号', pointId !== undefined && pointId !== null ? String(pointId) : '—'],
      [
        '点位坐标',
        Number.isFinite(lon) && Number.isFinite(lat)
          ? lon.toFixed(5) + ', ' + lat.toFixed(5)
          : '—',
      ],
      ['结论', f.forecastText || '—'],
    ],
    hint: '该弹窗为本次计算记录的预警信息，可点击下方按钮查看该点的位移曲线。',
    actions: [
      {
        label: '查看位移曲线',
        onClick: () => pointId !== undefined && pointId !== null && fetchDisplacementData(pointId),
      },
    ],
  })
}

const fetchDisplacementData = pointId => {
  if (!pointId) {
    console.log('fetchDisplacementData: pointId is empty')
    return
  }

  axios
    // 必须带前导斜杠：应用基址是 /CS，'node/...' 会被解析成 /CS/node/...，
    // 命中不了 vite 的 /node 代理，返回的是 index.html，前端只能弹一个空提示
    .get('/node/search_displ', {
      params: { pointId },
    })
    .then(response => {
      const data = response.data || {}
      if (data.success) {
        console.log('获取到的位移数据:', data.data)
        chartVisible.value = true
        nextTick(() => {
          renderDisplacementChart(data.data)
        }) // 显示图表
        console.log('图表已显示')
        ElMessage({
          message: data.message,
          type: 'success',
        })
      } else {
        ElMessage({
          message: data.message || '未找到该监测点的位移数据',
          type: data.type || 'warning',
        })
      }
    })
    .catch(error => {
      console.error('请求失败:', error)
      ElMessage({
        message: '请求数据失败',
        type: 'error',
      })
    })
}
// 图表渲染函数
const renderDisplacementChart = chartData => {
  // 分离时间和位移数据
  const times = chartData.map(item => item.record_time)
  const displacements = chartData.map(item => item.displacement)

  // 初始化ECharts实例
  const chartDom = document.getElementById('displacement-chart')
  if (!chartDom) return
  if (displacementChart) {
    displacementChart.dispose()
  }
  displacementChart = echarts.init(chartDom)

  const option = {
    title: {
      text: '位移变化趋势图',
      left: 'center',
      textStyle: {
        color: '#38e1ff', // 平台主题色
        fontSize: 18, // 【修改】标题字号从14→18，更大更醒目
        fontWeight: 'bold',
      },
      right: 10,
      buttonGap: 10,
      itemGap: 15,
    },
    tooltip: {
      trigger: 'axis',
      formatter: function (params) {
        const date = new Date(params[0].data[0])
        const formattedDate = date.toLocaleString('zh-CN', {
          timeZone: 'Asia/Shanghai',
          hour12: false,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
        return `时间: ${formattedDate}<br/>位移: ${params[0].data[1]} mm`
      },
      backgroundColor: 'rgba(7, 28, 56, 0.95)', // 平台深蓝底
      borderColor: 'rgba(56, 225, 255, 0.55)',
      borderWidth: 1,
      textStyle: { color: '#eaf6ff', fontSize: 14 }, // 【新增】tooltip文字放大
      padding: 12, // 【修改】内边距从10→12，tooltip更饱满
    },
    grid: {
      left: '3%', // 【修改】左边距从5%→3%，缩小边距扩大图表区域
      right: '3%', // 【修改】右边距从5%→3%
      bottom: '16%', // 给底部 dataZoom 滑块留位置，避免压住 x 轴日期
      top: '10%', // 【修改】上边距从15%→10%
      containLabel: true,
    },
    xAxis: {
      type: 'time',
      name: '时间',
      nameLocation: 'middle',
      nameGap: 62, // 标签旋转 30°，轴名下移，避免压住日期
      nameTextStyle: {
        color: '#9fc6e6', // 平台浅蓝文字
        fontSize: 16, // 【修改】坐标轴名称字号从12→16
      },
      axisLabel: {
        formatter: function (value) {
          return new Date(value).toLocaleString('zh-CN', {
            timeZone: 'Asia/Shanghai',
            hour12: false,
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })
        },
        rotate: 30,
        color: '#9fc6e6',
        fontSize: 14, // 【修改】坐标轴标签字号从10→14
        hideOverlap: true, // 空间不够时自动隐藏重叠的日期标签
      },
      axisLine: {
        lineStyle: {
          color: 'rgba(56, 225, 255, 0.45)',
          width: 1.5, // 【新增】坐标轴线条加宽
        },
      },
    },
    yAxis: {
      type: 'value',
      name: '位移 (mm)',
      nameGap: 30,
      nameTextStyle: {
        color: '#9fc6e6',
        fontSize: 16, // 【修改】坐标轴名称字号从12→16
      },
      axisLabel: {
        formatter: '{value} mm',
        color: '#9fc6e6',
        fontSize: 14, // 【修改】坐标轴标签字号从10→14
      },
      axisLine: {
        lineStyle: {
          color: 'rgba(56, 225, 255, 0.45)',
          width: 1.5, // 【新增】坐标轴线条加宽
        },
      },
      splitLine: {
        lineStyle: {
          color: 'rgba(56, 225, 255, 0.12)',
          width: 1.2, // 【新增】网格线加宽
        },
      },
    },
    dataZoom: [
      {
        type: 'inside',
        start: 0,
        end: 100,
        zoomLock: false,
      },
      {
        type: 'slider',
        start: 0,
        end: 100,
        height: 12, // 【修改】滑块高度从8→12，更易操作
        bottom: 5,
        // 平台深蓝 + 青色
        backgroundColor: 'rgba(4, 16, 34, 0.55)',
        borderColor: 'rgba(56, 225, 255, 0.4)',
        fillerColor: 'rgba(56, 225, 255, 0.18)',
        handleStyle: { color: '#38e1ff', borderColor: '#38e1ff' },
        moveHandleStyle: { color: 'rgba(56, 225, 255, 0.6)' },
        textStyle: { color: '#9fc6e6' },
        dataBackground: {
          lineStyle: { color: 'rgba(56, 225, 255, 0.45)' },
          areaStyle: { color: 'rgba(56, 225, 255, 0.15)' },
        },
        selectedDataBackground: {
          lineStyle: { color: '#38e1ff' },
          areaStyle: { color: 'rgba(56, 225, 255, 0.35)' },
        },
      },
    ],
    series: [
      {
        name: '位移',
        type: 'line',
        data: chartData.map(item => [item.record_time, item.displacement]),
        smooth: true,
        symbol: 'circle',
        symbolSize: 8, // 【修改】标记点尺寸从6→8
        showSymbol: false,
        emphasis: {
          showSymbol: true,
          symbolSize: 12, // 【修改】hover时标记点从8→12
        },
        itemStyle: {
          color: '#38e1ff', // 平台青色
        },
        lineStyle: {
          color: '#38e1ff',
          width: 3, // 【修改】趋势线宽度从2→3，更粗更显眼
          shadowColor: 'rgba(56, 225, 255, 0.55)',
          shadowBlur: 8,
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(56, 225, 255, 0.45)' },
            { offset: 1, color: 'rgba(56, 225, 255, 0.02)' },
          ]),
        },
      },
    ],
    // 【新增】强制图表适配容器尺寸（确保占满displacement-chart div）
    responsive: true,
    maintainAspectRatio: false,
  }
  displacementChart.setOption(option, true)
  nextTick(() => {
    displacementChart?.resize()
  })

  // 响应式调整
  // window.addEventListener('resize', function () {
  //   myChart.resize()
  // })

  // 添加点击空白处关闭图表的功能
  chartDom.onclick = function (e) {
    // 检查点击位置是否是关闭按钮区域
    const boundingRect = chartDom.getBoundingClientRect()
    const closeBtnArea = {
      x1: boundingRect.right - 30,
      x2: boundingRect.right,
      y1: boundingRect.top,
      y2: boundingRect.top + 30,
    }

    if (
      e.clientX >= closeBtnArea.x1 &&
      e.clientX <= closeBtnArea.x2 &&
      e.clientY >= closeBtnArea.y1 &&
      e.clientY <= closeBtnArea.y2
    ) {
      chartVisible.value = false
    }
  }
}
// ===== 地形因子图层图例 =====
const legendLayers = ref([])
const fullRiskBespokeLegendActive = ref(false)
const LEGEND_PRESETS = {
  dem: {
    title: "高程",
    unit: "m",
    stops: [150, 1200, 2200, 3200, 4200, 5200, 6200, 7500],
    colors: ["#1B7837", "#7FBF7B", "#E8E08E", "#D9B36C", "#B5794A", "#8C4A2F", "#E8E8E8", "#FFFFFF"],
    ticks: ["150", "3800", "7500+"],
  },
  slope: {
    title: "坡度",
    unit: "°",
    stops: [0, 5, 15, 25, 35, 45, 60],
    colors: ["#1A9850", "#A6D96A", "#FEE08B", "#FDAE61", "#F46D43", "#D73027", "#7F0000"],
    ticks: ["0", "30", "60+"],
  },
  aspect: {
    title: "坡向",
    unit: "°",
    stops: [0, 45, 90, 135, 180, 225, 270, 315, 360],
    colors: ["#FF2D2D", "#FF9900", "#FFFF00", "#33CC33", "#00E5E5", "#3399FF", "#6633CC", "#FF33CC", "#FF2D2D"],
    ticks: ["0 (N)", "180 (S)", "360 (N)"],
  },
  relief: {
    title: "地形起伏度",
    unit: "m",
    stops: [0, 30, 60, 100, 160, 300, 800],
    colors: ["#FFFFE5", "#FEE391", "#FEC44F", "#FE9929", "#D95F0E", "#993404", "#662506"],
    ticks: ["0", "400", "800+"],
  },
}
const legendGradient = preset => {
  const min = preset.stops[0]
  const max = preset.stops[preset.stops.length - 1]
  const parts = preset.stops.map((s, i) => {
    const pct = ((s - min) / (max - min)) * 100
    return `${preset.colors[i]} ${pct.toFixed(2)}%`
  })
  return `linear-gradient(90deg, ${parts.join(", ")})`
}
const setLegend = (key, visible) => {
  const preset = LEGEND_PRESETS[key]
  if (!preset) return
  const exists = legendLayers.value.some(l => l.id === key)
  if (visible) {
    if (!exists) legendLayers.value.push({ id: key, ...preset, gradient: legendGradient(preset) })
  } else if (exists) {
    legendLayers.value = legendLayers.value.filter(l => l.id !== key)
  }
}
const setRiskSourceLegend = (layerName, visible) => {
  const preset = RISK_SOURCE_LEGENDS[layerName]
  if (!preset) return
  const id = `risk-source-${layerName}`
  const exists = legendLayers.value.some(item => item.id === id)
  if (visible && !exists) {
    legendLayers.value.push({ id, ...preset })
  } else if (!visible && exists) {
    legendLayers.value = legendLayers.value.filter(item => item.id !== id)
  }
}
const TRIGRS_RESULT_LEGEND_ID = 'trigrs-risk-level-legend'
const TRIGRS_RESULT_LEGEND_ITEMS = [
  { label: '极高风险', color: '#d43030', shape: 'polygon' },
  { label: '高风险', color: '#e68d1a', shape: 'polygon' },
  { label: '中风险', color: '#e6c300', shape: 'polygon' },
  { label: '低风险', color: '#2a82e4', shape: 'polygon' },
]
const setTrigrsResultLegend = visible => {
  const exists = legendLayers.value.some(item => item.id === TRIGRS_RESULT_LEGEND_ID)
  if (visible) {
    if (!exists) {
      legendLayers.value.push({
        id: TRIGRS_RESULT_LEGEND_ID,
        title: '风险源危险等级',
        items: TRIGRS_RESULT_LEGEND_ITEMS.map(item => ({ ...item })),
      })
    }
  } else if (exists) {
    legendLayers.value = legendLayers.value.filter(item => item.id !== TRIGRS_RESULT_LEGEND_ID)
  }
}
//影像数据：Esri World Imagery（Web Mercator / EPSG:3857，与 Bing Maps Aerial 投影一致）
const ESRI_WORLD_IMAGERY_URL =
  'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'
const ESRI_WORLD_IMAGERY_RECTANGLE = Cesium.Rectangle.fromDegrees(
  94.730835,
  29.606009,
  95.417971,
  29.959721,
)
let esriWorldImageryRequestId = 0

const addLayer1 = async () => {
  const requestId = ++esriWorldImageryRequestId
  try {
    const provider = await Cesium.ArcGisMapServerImageryProvider.fromUrl(
      ESRI_WORLD_IMAGERY_URL,
      {
        enablePickFeatures: false,
      },
    )
    if (requestId !== esriWorldImageryRequestId) return
    if (!viewer.value || viewer.value.isDestroyed()) return

    const imageryLayers = viewer.value.scene.imageryLayers
    for (let i = 0; i < imageryLayers.length; i++) {
      if (imageryLayers.get(i).esriWorldImageryTag) return
    }

    // 保留原「影像数据」的易贡—波密显示范围，避免在范围外覆盖默认 Bing 底图
    const imageryLayer = new Cesium.ImageryLayer(provider, {
      rectangle: ESRI_WORLD_IMAGERY_RECTANGLE,
    })
    imageryLayer.esriWorldImageryTag = true
    imageryLayers.add(imageryLayer)

    // 影像数据（易贡—波密一带：94.73~95.42E / 29.61~29.96N）
    // 相机中心取范围中心，高度按跨度给 60 km（原来统一 7.3 km，太近）
    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(95.074, 29.783, 60000),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90), roll: 0 },
    })
  } catch (error) {
    if (requestId !== esriWorldImageryRequestId) return
    console.error('加载 Esri World Imagery 失败:', error)
    ElMessage.error(`加载影像数据失败: ${error?.message || error}`)
  }
}
const removeLayer1 = () => {
  esriWorldImageryRequestId += 1
  if (!viewer.value || viewer.value.isDestroyed()) return

  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.esriWorldImageryTag) {
      imageryLayers.remove(layer)
      break
    }
  }
}
//加载路网
const addLayer2 = () => {
  //路网
  const wmsImageryProvider1 = new Cesium.WebMapServiceImageryProvider({
    url: '/native/geoserver/tif_0610/wms',
    layers: 'tif_0610:tif2',
    // layers: 'ne:tif13',
    parameters: {
      transparent: true,
      format: 'image/png',
      // srs: 'EPSG:4326',默认4326，并且此配置不起作用
    },
    tilingScheme: new Cesium.WebMercatorTilingScheme(), //添加墨卡托投影
    // 限制显示范围
    rectangle: Cesium.Rectangle.fromDegrees(
      94.730835,
      29.606009, // 西南经度, 西南纬度
      95.417971,
      29.959721, // 东北经度, 东北纬度
    ),
  })
  // console.log(viewer.value)
  const layers = viewer.value.scene.imageryLayers

  layers.addImageryProvider(wmsImageryProvider1)
  // 影像数据（易贡—波密一带：94.73~95.42E / 29.61~29.96N）
  // 相机中心取范围中心，高度按跨度给 60 km（原来统一 7.3 km，太近）
  viewer.value.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(95.074, 29.783, 60000),
    orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90), roll: 0 },
  })
}
//移除路网
const removeLayer2 = () => {
  // 假设 viewer 是您的 Cesium Viewer 对象
  const imageryLayers = viewer.value.scene.imageryLayers

  // 遍历所有图层，找到指定的图层并移除
  for (let i = 0; i < imageryLayers.length; i++) {
    const layer = imageryLayers.get(i)
    if (
      layer.imageryProvider &&
      layer.imageryProvider.layers === 'tif_0610:tif2'
    ) {
      imageryLayers.remove(layer)
      break // 移除后退出循环
    }
  }
}
const addLayer_dem = () => {
  setLegend('dem', true)
  //影像数据
  const wmsImageryProvider = new Cesium.WebMapServiceImageryProvider({
    url: '/geoserver/ZHLXT/wms',
    layers: 'ZHLXT:dem_Level_16',
    parameters: {
      transparent: true,
      format: 'image/png',
      // format: 'application/openlayers',
      // srs: 'EPSG:4326',默认4326，并且此配置不起作用
    },
    tilingScheme: new Cesium.WebMercatorTilingScheme(), //添加墨卡托投影
    // 限制显示范围
    rectangle: Cesium.Rectangle.fromDegrees(
      92.1655311831515,
      27.55878578080392, // 西南经度, 西南纬度
      98.753326319242,
      30.663632897306222, // 东北经度, 东北纬度
    ),
  })
  const layers = viewer.value.scene.imageryLayers
  layers.addImageryProvider(wmsImageryProvider)
  focusGeoServerRectIfEnabled(Cesium.Rectangle.fromDegrees(92.1655311831515, 27.55878578080392, 98.753326319242, 30.663632897306222), 3000, 1.5)
}
const removeLayer_dem = () => {
  setLegend('dem', false)
  // 假设 viewer 是您的 Cesium Viewer 对象
  const imageryLayers = viewer.value.scene.imageryLayers

  // 遍历所有图层，找到指定的图层并移除
  for (let i = 0; i < imageryLayers.length; i++) {
    const layer = imageryLayers.get(i)

    if (layer.imageryProvider.layers === 'ZHLXT:dem_Level_16') {
      imageryLayers.remove(layer)
      break // 移除后退出循环
    }
  }
}
const addLayer_slope = () => {
  setLegend('slope', true)
  //影像数据
  const wmsImageryProvider = new Cesium.WebMapServiceImageryProvider({
    url: '/geoserver/ZHLXT/wms',
    layers: 'ZHLXT:slope_njbwf',
    parameters: {
      transparent: true,
      format: 'image/png',
      // format: 'application/openlayers',
      // srs: 'EPSG:4326',默认4326，并且此配置不起作用
    },
    tilingScheme: new Cesium.WebMercatorTilingScheme(), //添加墨卡托投影
    // 限制显示范围
    rectangle: Cesium.Rectangle.fromDegrees(
      92.1655311831515,
      27.55878578080392, // 西南经度, 西南纬度
      98.753326319242,
      30.663632897306222, // 东北经度, 东北纬度
    ),
  })
  const layers = viewer.value.scene.imageryLayers
  layers.addImageryProvider(wmsImageryProvider)
  focusGeoServerRectIfEnabled(Cesium.Rectangle.fromDegrees(92.1655311831515, 27.55878578080392, 98.753326319242, 30.663632897306222), 3000, 1.5)
}
const removeLayer_slope = () => {
  setLegend('slope', false)
  // 假设 viewer 是您的 Cesium Viewer 对象
  const imageryLayers = viewer.value.scene.imageryLayers

  // 遍历所有图层，找到指定的图层并移除
  for (let i = 0; i < imageryLayers.length; i++) {
    const layer = imageryLayers.get(i)
    if (
      layer.imageryProvider &&
      layer.imageryProvider.layers === 'ZHLXT:slope_njbwf'
    ) {
      imageryLayers.remove(layer)
      break // 移除后退出循环
    }
  }
}
const addLayer_aspect = () => {
  setLegend('aspect', true)
  //影像数据
  const wmsImageryProvider = new Cesium.WebMapServiceImageryProvider({
    url: '/geoserver/ZHLXT/wms',
    layers: 'ZHLXT:aspect_njbwf',
    parameters: {
      transparent: true,
      format: 'image/png',
      // format: 'application/openlayers',
      // srs: 'EPSG:4326',默认4326，并且此配置不起作用
    },
    tilingScheme: new Cesium.WebMercatorTilingScheme(), //添加墨卡托投影
    // 限制显示范围
    rectangle: Cesium.Rectangle.fromDegrees(
      92.1655311831515,
      27.55878578080392, // 西南经度, 西南纬度
      98.753326319242,
      30.663632897306222, // 东北经度, 东北纬度
    ),
  })
  const layers = viewer.value.scene.imageryLayers
  layers.addImageryProvider(wmsImageryProvider)
  focusGeoServerRectIfEnabled(Cesium.Rectangle.fromDegrees(92.1655311831515, 27.55878578080392, 98.753326319242, 30.663632897306222), 3000, 1.5)
}
const removeLayer_aspect = () => {
  setLegend('aspect', false)
  // 假设 viewer 是您的 Cesium Viewer 对象
  const imageryLayers = viewer.value.scene.imageryLayers

  // 遍历所有图层，找到指定的图层并移除
  for (let i = 0; i < imageryLayers.length; i++) {
    const layer = imageryLayers.get(i)
    if (
      layer.imageryProvider &&
      layer.imageryProvider.layers === 'ZHLXT:aspect_njbwf'
    ) {
      imageryLayers.remove(layer)
      break // 移除后退出循环
    }
  }
}
const addLayer_relief = () => {
  setLegend('relief', true)
  //影像数据
  const wmsImageryProvider = new Cesium.WebMapServiceImageryProvider({
    url: '/geoserver/ZHLXT/wms',
    layers: 'ZHLXT:relief_njbwf',
    parameters: {
      transparent: true,
      format: 'image/png',
      // format: 'application/openlayers',
      // srs: 'EPSG:4326',默认4326，并且此配置不起作用
    },
    tilingScheme: new Cesium.WebMercatorTilingScheme(), //添加墨卡托投影
    // 限制显示范围
    rectangle: Cesium.Rectangle.fromDegrees(
      92.1655311831515,
      27.55878578080392, // 西南经度, 西南纬度
      98.753326319242,
      30.663632897306222, // 东北经度, 东北纬度
    ),
  })
  const layers = viewer.value.scene.imageryLayers
  layers.addImageryProvider(wmsImageryProvider)
  focusGeoServerRectIfEnabled(Cesium.Rectangle.fromDegrees(92.1655311831515, 27.55878578080392, 98.753326319242, 30.663632897306222), 3000, 1.5)
}
const removeLayer_relief = () => {
  setLegend('relief', false)
  // 假设 viewer 是您的 Cesium Viewer 对象
  const imageryLayers = viewer.value.scene.imageryLayers

  // 遍历所有图层，找到指定的图层并移除
  for (let i = 0; i < imageryLayers.length; i++) {
    const layer = imageryLayers.get(i)
    if (
      layer.imageryProvider &&
      layer.imageryProvider.layers === 'ZHLXT:relief_njbwf'
    ) {
      imageryLayers.remove(layer)
      break // 移除后退出循环
    }
  }
}

//添加河流line
const addLayer_river = () => {
  ensureHydroFeatureClickHandler()
  axios.get('/node/river').then(res => {
    const data = res.data
    // console.log(data)
    // 1. 创建数据源
    const river = new Cesium.CustomDataSource('rivers')
    viewer.value.dataSources.add(river)

    // 加载所有河流
    function loadAllRivers() {
      data.forEach(river => {
        addRiverToCesium(river)
      })
    }
    // 初始化
    loadAllRivers()
    // 设置相机位置
    flyToResultRect(Cesium.Rectangle.fromDegrees(92.1655311831515, 27.55878578080392, 98.753326319242, 30.663632897306222), 3000, 1.5)
  })
}
// function addRiverToCesium(riverData) {
//   const coordinates = parseWKBToCoordinates(riverData.geom)

//   // 转换为 Cesium 笛卡尔坐标
//   const positions = []
//   for (let i = 0; i < coordinates.length; i += 2) {
//     positions.push(
//       Cesium.Cartesian3.fromDegrees(coordinates[i], coordinates[i + 1])
//     )
//   }

//   // 创建实体
//   viewer.entities.add({
//     name: riverData.Name,
//     polyline: {
//       positions: positions,
//       width: parseFloat(riverData.width) || 5, // 使用数据中的宽度或默认值
//       material: new Cesium.PolylineGlowMaterialProperty({
//         glowPower: 0.2,
//         color: Cesium.Color.CORNFLOWERBLUE,
//       }),
//       clampToGround: true,
//     },
//     properties: {
//       code: riverData.code,
//       fclass: riverData.fclass,
//       id: riverData.id,
//     },
//   })
// }
// WKB 转经纬度坐标数组（示例函数）
// function parseWKBToCoordinates(wkbString) {
//   // 实际解析需要根据你的 WKB 格式实现
//   // 这里假设是 LineString 的 WKB 格式
//   const hex = wkbString.startsWith('0x') ? wkbString.substring(2) : wkbString
//   const bytes = new Uint8Array(hex.match(/../g).map(h => parseInt(h, 16)))
//   const view = new DataView(bytes.buffer)

//   // 跳过 WKB 头部（1字节字节序 + 4字节类型）
//   const offset = 5
//   const pointCount = view.getUint32(offset, true)

//   const coordinates = []
//   for (let i = 0; i < pointCount; i++) {
//     const x = view.getFloat64(offset + 4 + i * 16, true)
//     const y = view.getFloat64(offset + 12 + i * 16, true)
//     coordinates.push(x, y)
//   }

//   return coordinates
// }

function addRiverToCesium(riverData) {
  try {
    const lines = parseWKBMultiLineString(riverData.geom)
    const style = getRiverStyle(riverData.fclass)

    lines.forEach(line => {
      const positions = line.map(point =>
        Cesium.Cartesian3.fromDegrees(point[0], point[1], point[2] || 0),
      )

      const entity = viewer.value.entities.add({
        name: riverData.Name,
        polyline: {
          positions,
          width: style.width,
          material: new Cesium.PolylineGlowMaterialProperty({
            color: style.color,
            glowPower: 0.2,
          }),
          clampToGround: !line[0][2],
        },
        properties: {
          code: riverData.code,
          fclass: riverData.fclass,
          id: riverData.id,
        },
      })

      entity.riverTag = true
      entity.hydroInfo = buildRiverHydroInfo(riverData, line)
    })
  } catch (e) {
    console.error('解析失败:', {
      error: e,
      sampleData: riverData.geom?.substring(0, 50) + '...',
    })
  }
}
// function addRiverToCesium(riverData) {
//   try {
//     const geoJSON = parseWKBMultiLineString(riverData.geom)

//     lines.forEach.forEach(line => {
//       const positions = line.map(point =>
//         Cesium.Cartesian3.fromDegrees(point[0], point[1], point[2] || 0),
//       )
//       const style = getRiverStyle(riverData.fclass)
//       const entity = viewer.value.entities.add({
//         name: riverData.Name,
//         polyline: {
//           positions,
//           // width: parseFloat(riverData.width) || 5,
//           width: style.width,
//           material: new Cesium.PolylineGlowMaterialProperty({
//             color: style.color,
//             glowPower: 0.2,
//           }),
//           // width: getRiverStyle(riverData.fclass).width,
//           clampToGround: !line[0][2],
//         },
//         properties: {
//           code: riverData.code,
//           fclass: riverData.fclass,
//           id: riverData.id,
//         },
//       })
//       // 标记为河流图层
//       entity.riverTag = true
//       entity.hydroInfo = buildRiverHydroInfo(riverData, line)
//     })
//   } catch (e) {
//     console.error('解析失败:', {
//       error: e,
//       sampleData: riverData.geom?.substring(0, 50) + '...',
//     })
//   }
// }
//样式优化
function getRiverStyle(fclass) {
  const styles = {
    river: { color: Cesium.Color.BLUE.withAlpha(0.8), width: 5 },
    canal: { color: Cesium.Color.SKYBLUE.withAlpha(0.8), width: 3 },
    stream: { color: Cesium.Color.NAVY.withAlpha(0.6), width: 2 },
  }
  return styles[fclass] || styles.river
}

//移除河流
const removeLayer_river = () => {
  const entities = viewer.value.entities.values
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i]
    if (e.riverTag) {
      viewer.value.entities.remove(e)
    }
  }
  closeDujiangImagePopup()
}
//添加冰川面
const addLayer_glacier = () => {
  ensureHydroFeatureClickHandler()
  // console.log(data)
  axios.get('/node/glacier').then(res => {
    const data = res.data
    // 相机范围由冰川数据自身决定
    let bbox = null
    const extend = (lon, lat) => {
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
      bbox = bbox
        ? [Math.min(bbox[0], lon), Math.min(bbox[1], lat), Math.max(bbox[2], lon), Math.max(bbox[3], lat)]
        : [lon, lat, lon, lat]
    }

    data.forEach(glacier => {
      try {
        const polygons = parseWKBMultiPolygon(glacier.geom) // ⬅️ 新函数（见下方）
        const style = getGlacierStyle(glacier.fclass)
        polygons.forEach(polygon => {
          // polygon 是二维数组，外环 + 若干内环
          const hierarchy = polygon.map(ring =>
            ring.map(point =>
              Cesium.Cartesian3.fromDegrees(point[0], point[1], point[2] || 0),
            ),
          )

          const entity = viewer.value.entities.add({
            name: glacier.Name || 'Glacier',
            polygon: {
              hierarchy: {
                positions: hierarchy[0], // 外环
                holes: hierarchy.slice(1).map(inner => ({ positions: inner })), // 内环
              },
              // material: Cesium.Color.ALICEBLUE.withAlpha(0.6),
              material: style,
              clampToGround: !polygon[0][0][2], // 判断有无Z坐标
            },
            properties: {
              code: glacier.code,
              id: glacier.id,
              fclass: glacier.fclass,
            },
          })

          // 添加 glacierTag 方便后续删除
          entity.glacierTag = true
          entity.hydroInfo = buildGlacierHydroInfo(glacier, polygon)
          polygon.forEach(ring => ring.forEach(pt => extend(pt[0], pt[1])))
        })
      } catch (e) {
        console.error('解析失败:', {
          error: e,
          sampleData: glacier.geom?.substring(0, 50) + '...',
        })
      }
    })
    if (bbox) {
      flyToResultRect(Cesium.Rectangle.fromDegrees(bbox[0], bbox[1], bbox[2], bbox[3]), 3000, 1.5)
    }
  }).catch(e => {
    console.error('冰川分布加载失败:', e)
  })
}
// MultiPolygon parsing moved to ../utils/wkb.js

function getGlacierStyle(fclass) {
  const styles = {
    glacier: Cesium.Color.ALICEBLUE.withAlpha(0.6),
    ice_cap: Cesium.Color.CYAN.withAlpha(0.5),
    mountain_glacier: Cesium.Color.LIGHTSKYBLUE.withAlpha(0.5),
    ice_sheet: Cesium.Color.LIGHTSTEELBLUE.withAlpha(0.5),
  }

  return styles[fclass] || Cesium.Color.ALICEBLUE.withAlpha(0.4)
}
//移除冰川面
const removeLayer_glacier = () => {
  const entities = viewer.value.entities.values
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i]
    if (e.glacierTag) {
      viewer.value.entities.remove(e)
    }
  }
  closeDujiangImagePopup()
}

// ============================================================
// GeoServer WMS 配置（发布数据后修改以下常量即可）
// ============================================================
const GEOSERVER_WMS_URL = '/geoserver/ZHLXT/wms'
const FULL_RISK_RESULT_LAYER = 'linzi_hazard' // 全域风险分析结果
const TIANDITU_KEY = '20d721cc10d01248502d5e90f817ca93' // TODO: 替换为实际的天地图 tk
const BUILDING_WMS_LAYER = 'ygBuildings' // 图层名
const POPULATION_WMS_LAYER = 'pop_LinZhi' // 图层名
const HP_pop_Vulnerability = 'HP_pop_Vulnerability' // 图层名
const NSL_pop_Vulnerability = 'NSL_pop_Vulnerability' // 图层名
const SH_pop_Vulnerability = 'SH_pop_Vulnerability' // 图层名
const HP_Danger = 'HP_Danger' // 图层名
const NSL_Danger = 'NSL_Danger' // 图层名
const SH_Danger = 'SH_Danger' // 图层名
// 73 承载体分布
// [修正] 原值 'domestic_build' 是样式名而不是图层名，GeoServer 实际图层为 ygBuildings（默认样式 BuildPolygon）
const domestic_build = 'ygBuildings'   // 731 建筑物提取
// [修正] 原值 'linzhi_pop' 是样式名而不是图层名，GeoServer 实际图层为 pop_LinZhi（默认样式 LinzhiPop）
const linzhi_pop = 'pop_LinZhi'           // 732 人口提取（栅格）
const motuo_traffic = 'motuo_traffic'     // 733 交通流量预测
// 74 建筑物风险评估
const build_one = 'build_one'             // 741 1层建筑物脆弱性
const build_two = 'build_two'             // 742 2层建筑物脆弱性
const build_three = 'build_three'         // 743 3层建筑物脆弱性
const build_masonry = 'build_masonry'     // 744 砌体建筑物脆弱性
const building_risk = 'building_risk'     // 745 总体建筑物脆弱性
// 75 道路风险评估
const roadrisk_h = 'roadrisk_h'           // 751 高等级道路
const roadrisk_m = 'roadrisk_m'           // 752 次等级道路
const roadrisk_s = 'roadrisk_s'           // 753 简单道路
const road_risk = 'road_risk'             // 754 总体道路
// 76 桥梁风险评估
const bridge_d = 'bridge_d'               // 761 双柱式桥梁脆弱性
const bridge_s = 'bridge_s'               // 762 单柱式桥梁脆弱性
const bridge = 'bridge'                   // 763 总体桥梁脆弱性
// 77 人口风险评估
const pop_risk = 'pop_risk'              // 77 人口风险评估（栅格）
// 78 危险性评估
const linzi_hazard = 'linzi_hazard'     // 781 区域危险性评估（栅格）
// [修正] 工作区未发布 yigong_hazard（易贡点危险性），暂用区域危险性评估图层顶替；
// 后续在 GeoServer 发布易贡点危险性图层后，把这里改回 'yigong_hazard' 即可
const yigong_hazard = 'linzi_hazard'     // 782 点危险性评估（栅格）
// 本底数据解析新增结果
const linzhi_population_risk_result = 'linzhi_population_risk_result' // 771 人口风险评估结果（栅格）
const linzhi_hazard_assessment_result = 'linzhi_hazard_assessment_result' // 783 危险性评估结果（矢量）
const HISTORY_SIM_WMS_LAYER = 'BCNSL_results' // 历史数据模拟
// GeoServer 图层加载时默认保持当前用户视角；改为 true 可恢复自动定位。
const AUTO_FOCUS_GEOSERVER_LAYERS = false
const STUDY_AREA_RECT = Cesium.Rectangle.fromDegrees(
  92.1550260147193, 27.422589628183562, // 西, 南
  98.8797996278891, 30.68902208298092, // 东, 北
)

// GeoServer 图层索引：只拉一次 GetCapabilities，解析出「图层名 -> 经纬度范围」，
// 用于两件事：① 图层名写错时给出明确提示；② 按图层自身范围设置相机中心与高度。
let wmsLayerIndexPromise = null
const ensureWmsLayerIndex = () => {
  if (!wmsLayerIndexPromise) {
    wmsLayerIndexPromise = fetch(
      `${GEOSERVER_WMS_URL}?service=WMS&request=GetCapabilities&version=1.1.0`,
    )
      .then(r => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
      .then(txt => {
        const doc = new DOMParser().parseFromString(txt, 'text/xml')
        const index = new Map()
        doc.querySelectorAll('Layer').forEach(layer => {
          const nameEl = layer.querySelector('Name')
          const bb = layer.querySelector('LatLonBoundingBox')
          if (!nameEl || !bb) return
          const west = Number(bb.getAttribute('minx'))
          const south = Number(bb.getAttribute('miny'))
          const east = Number(bb.getAttribute('maxx'))
          const north = Number(bb.getAttribute('maxy'))
          if (![west, south, east, north].every(Number.isFinite)) return
          index.set(nameEl.textContent.trim(), { west, south, east, north })
        })
        return index
      })
      .catch(e => {
        console.warn('[WMS] 获取 GeoServer 图层索引失败:', e)
        return null
      })
  }
  return wmsLayerIndexPromise
}

// 图层名预检：命中不到就在控制台说明原因（避免只看到 Failed to obtain image tile）
const ensureWmsLayerKnown = layerName => {
  ensureWmsLayerIndex().then(index => {
    if (!index || !index.size) return
    const name = String(layerName).replace(/^ZHLXT:/, '')
    if (!index.has(name)) {
      console.warn(
        `[WMS] 图层「${layerName}」不在 GeoServer 图层清单中：请确认已在工作区发布，` +
          '否则地图不会显示该图层（控制台会持续报 Failed to obtain image tile）',
      )
    }
  })
}

/**
 * 按「图层自身的空间范围」定位相机：
 *   - 中心：该图层经纬度 bbox 的中心；
 *   - 高度：由 bbox 尺寸交给 Cesium 计算取景高度（flyToResultRect），再叠加 lift 缓冲。
 * 取不到范围时才回退到旧的通用视角。
 */
const flyToWmsLayer = (layerName, lift = RESULT_CAMERA_LIFT_M, duration = 1.5) => {
  const name = String(layerName || '').replace(/^ZHLXT:/, '')
  ensureWmsLayerIndex().then(index => {
    const box = index && (index.get(name) || index.get('ZHLXT:' + name))
    if (box && box.east > box.west && box.north > box.south) {
      flyToResultRect(
        Cesium.Rectangle.fromDegrees(box.west, box.south, box.east, box.north),
        Math.max(lift, RESULT_CAMERA_LIFT_M),
        duration,
      )
      return
    }
    // 拿不到图层 bbox 时退回研究区中心，而不是写死一个点；
    // 高度叠加地形并留足 50km 俯视距离，避免高地形把相机压到地表以下。
    const center = Cesium.Rectangle.center(STUDY_AREA_RECT)
    const groundHeight = Math.max(
      0,
      getGroundHeightMeters(
        Cesium.Math.toDegrees(center.longitude),
        Cesium.Math.toDegrees(center.latitude),
        0,
      ),
    )
    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromRadians(
        center.longitude,
        center.latitude,
        groundHeight + 50000,
        Cesium.Ellipsoid.WGS84,
      ),
      orientation: {
        heading: 0,
        pitch: -Cesium.Math.PI_OVER_TWO,
        roll: 0,
      },
      duration,
    })
  })
}

const focusGeoServerWmsLayerIfEnabled = (
  layerName,
  lift = RESULT_CAMERA_LIFT_M,
  duration = 1.5,
) => {
  if (!AUTO_FOCUS_GEOSERVER_LAYERS) return
  flyToWmsLayer(layerName, lift, duration)
}

const focusGeoServerRectIfEnabled = (
  rectangle,
  lift = RESULT_CAMERA_LIFT_M,
  duration = 1.5,
) => {
  if (!AUTO_FOCUS_GEOSERVER_LAYERS) return
  flyToResultRect(rectangle, lift, duration)
}

// WMS imagery provider 工厂：统一配置，避免重复
const createWmsProvider = (layerName, transparent) => {
  ensureWmsLayerKnown(layerName)
  // 风险评估数据 / 历史数据模拟等 WMS 图层：点击后用平台卡片展示该点的要素信息
  ensureWmsFeatureClickHandler()
  ensureGeoserverWmsLegendSync()
  return new Cesium.WebMapServiceImageryProvider({
    url: GEOSERVER_WMS_URL,
    layers: layerName,
    parameters: {
      format: 'image/png',
      transparent: true,
      version: '1.1.0',
    },
    // 图层以 EPSG:4326 发布，使用 GeographicTilingScheme 避免投影不匹配
    tilingScheme: new Cesium.GeographicTilingScheme(),
    rectangle: STUDY_AREA_RECT,
    maximumLevel: 18,
    // 要素查询由前端自己发 GetFeatureInfo（见 ensureWmsFeatureClickHandler），
    // 关掉 Cesium 内置拾取，避免每次点击多一次请求
    enablePickFeatures: false,
  })
}

const riskSourceLayers = new Map()
let riskSourcePointClickHandler = null
let riskSourcePointOverlayDataSource = null
let riskSourcePointOverlayAddPromise = null
const riskSourcePointPendingLayerIds = new Set()

// Cesium 的 DataSourceCollection.add() 返回 Promise，入集合是异步的。
// 必须在 await 之后再 raiseToTop，否则并发勾选多个点位图层时会报
// DeveloperError: dataSource is not in this collection.
const ensureRiskSourcePointOverlayDataSource = async () => {
  const dataSources = viewer.value?.dataSources
  if (!dataSources) return null
  if (!riskSourcePointOverlayDataSource || riskSourcePointOverlayDataSource.isDestroyed?.()) {
    riskSourcePointOverlayDataSource = new Cesium.CustomDataSource('RiskSourcePointOverlay')
    riskSourcePointOverlayAddPromise = null
  }
  if (!dataSources.contains(riskSourcePointOverlayDataSource)) {
    if (!riskSourcePointOverlayAddPromise) {
      riskSourcePointOverlayAddPromise = Promise.resolve(dataSources.add(riskSourcePointOverlayDataSource))
        .finally(() => {
          riskSourcePointOverlayAddPromise = null
        })
    }
    await riskSourcePointOverlayAddPromise
  }
  if (!dataSources.contains(riskSourcePointOverlayDataSource)) return null
  try {
    const top = dataSources.length ? dataSources.get(dataSources.length - 1) : null
    if (top !== riskSourcePointOverlayDataSource) {
      dataSources.raiseToTop(riskSourcePointOverlayDataSource)
    }
  } catch (error) {}
  return riskSourcePointOverlayDataSource
}

const removeRiskSourcePointOverlayDataSourceIfEmpty = () => {
  if (!riskSourcePointOverlayDataSource) return
  if (riskSourcePointPendingLayerIds.size > 0) return
  const hasPointLayer = [...riskSourceLayers.values()]
    .some(record => record?.kind === 'point')
  if (hasPointLayer) return
  try {
    const dataSources = viewer.value?.dataSources
    if (dataSources?.contains(riskSourcePointOverlayDataSource)) {
      dataSources.remove(riskSourcePointOverlayDataSource, true)
    }
  } catch (error) {}
  riskSourcePointOverlayDataSource = null
  riskSourcePointOverlayAddPromise = null
}

const riskSourcePointTitle = (props, cfg) =>
  props.dis_name ||
  props.name ||
  props.river_name ||
  props.riv_id ||
  props.basin_code ||
  props.sample_id ||
  props.dis_id ||
  props.hls_id ||
  props.GL_ID ||
  cfg?.name ||
  '风险源点'

const buildRiskSourcePointRows = (props, cfg) => {
  if (cfg?.layerName === 'predicted_damming_points_44') {
    return [
      ['统一编号', props.basin_code || props.sample_id || '—'],
      ['沟谷名称', props.dis_name || '—'],
      ['受纳主河', props.receiver || '—'],
      ['危险等级', [props.haz_lvl, props.haz_cn].filter(Boolean).join(' ') || '—'],
      ['堵江判据 CF', fmtWmsValue(props.CF)],
      ['临界流量比 K', fmtWmsValue(props.K_ratio)],
      ['入汇角 θ', props.theta_deg === null || props.theta_deg === undefined || props.theta_deg === ''
        ? '—'
        : `${fmtWmsValue(props.theta_deg)}°`],
      ['可能堵江', props.cf_stat || '—'],
    ]
  }
  const fieldLabels = RISK_SOURCE_FIELD_LABELS[cfg?.layerName] || {}
  return Object.entries(props)
    .filter(([key, value]) =>
      !['img_rel', 'IMG_REL', 'image', 'IMAGE'].includes(key) &&
      value !== null && value !== undefined && value !== '')
    .map(([key, value]) => [fieldLabels[key] || key, fmtWmsValue(value)])
}

const showRiskSourcePointPopup = entity => {
  const cfg = entity?.riskSourceConfig
  const props = entity?.pointProps || {}
  if (!cfg) return
  const icePopup = buildIceRockPointPopup(cfg.layerName, props)
  const isPredictedDujiang = cfg.layerName === 'predicted_damming_points_44'
  const imageRelative = props.img_rel || props.IMG_REL || props.image || props.IMAGE
  const images = imageRelative
    ? [{
        name: riskSourcePointTitle(props, cfg),
        thumb: riskSourceThumbnailUrl(imageRelative),
        full: riskSourceImageUrl(imageRelative),
      }]
    : []
  const gradeColors = { I: '#ff4d4f', II: '#ff9f43', III: '#f3d34a', IV: '#27c9a5' }
  showPointInfoPopup({
    title: icePopup?.title || riskSourcePointTitle(props, cfg),
    badge: icePopup?.badge || (isPredictedDujiang ? '预测堵江点' : entity?.riskSourceLineTag ? '风险源线' : '风险源点'),
    badgeColor: icePopup?.badgeColor || (isPredictedDujiang ? (gradeColors[props.haz_lvl] || '#38e1ff') : '#38e1ff'),
    rows: icePopup?.rows || buildRiskSourcePointRows(props, cfg),
    images,
    hint: icePopup?.hint || (images.length ? '点击概念图可查看高清原图。' : ''),
  })
  viewer.value.selectedEntity = undefined
}

const ensureRiskSourcePointClickHandler = () => {
  if (riskSourcePointClickHandler || !viewer.value?.scene) return
  riskSourcePointClickHandler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)
  riskSourcePointClickHandler.setInputAction(movement => {
    if (isMapPickBlocked()) return
    const picked = viewer.value.scene.pick(movement.position)
    const entity = Cesium.defined(picked) && picked.id ? picked.id : null

    if (!entity?.riskSourcePointTag && !entity?.riskSourceLineTag) return
    showRiskSourcePointPopup(entity)
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
}

const addRiskSourcePointLayer = async cfg => {
  const entities = []
  riskSourcePointPendingLayerIds.add(cfg.id)
  let pointDataSource = null
  try {
    pointDataSource = await ensureRiskSourcePointOverlayDataSource()
    if (!pointDataSource) throw new Error('点图层容器不可用')
    const resp = await axios.get(RISK_SOURCE_WFS_URL, {
      params: {
        service: 'WFS',
        version: '1.0.0',
        request: 'GetFeature',
        typeName: cfg.layer,
        outputFormat: 'application/json',
        maxFeatures: 2000,
      },
      timeout: 30000,
    })
    const features = resp?.data?.features || []
    for (const feature of features) {
      const geometry = feature.geometry
      if (!geometry || geometry.type !== 'Point' || !Array.isArray(geometry.coordinates)) continue
      const [lon, lat] = geometry.coordinates.map(Number)
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue
      const props = feature.properties || {}
      const entity = pointDataSource.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
        name: riskSourcePointTitle(props, cfg),
        billboard: {
          image: '/ng/yellow_pin.png',
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          width: 24,
          height: 32,
        },
      })
      entity.riskSourcePointTag = true
      entity.riskSourceLayerId = cfg.id
      entity.riskSourceLayerName = cfg.layerName
      entity.riskSourceConfig = cfg
      entity.pointProps = props
      entities.push(entity)
    }
    if (!entities.length) throw new Error('没有可显示的点位要素')
    ensureRiskSourcePointClickHandler()
    riskSourceLayers.set(cfg.id, { kind: 'point', key: cfg.layerName, entities })
  } catch (error) {
    try {
      entities.forEach(entity => pointDataSource?.entities?.remove(entity))
    } catch (cleanupError) {}
    throw error
  } finally {
    riskSourcePointPendingLayerIds.delete(cfg.id)
    if (!riskSourceLayers.has(cfg.id)) removeRiskSourcePointOverlayDataSourceIfEmpty()
  }
}

const RISK_SOURCE_LINE_WIDTHS = {
  major_rivers: 4,
  river_network_68: 3,
  gully_main_channels_601: 2.5,
}

const addRiskSourceLineLayer = async cfg => {
  let primitive = null
  try {
    const resp = await axios.get(RISK_SOURCE_WFS_URL, {
      params: {
        service: 'WFS',
        version: '1.0.0',
        request: 'GetFeature',
        typeName: cfg.layer,
        outputFormat: 'application/json',
        maxFeatures: 2000,
      },
      timeout: 30000,
    })
    const features = resp?.data?.features || []
    const colorCss = RISK_SOURCE_LEGENDS[cfg.layerName]?.items?.[0]?.color || '#4cc9f0'
    const color = Cesium.Color.fromCssColorString(colorCss)
    const width = RISK_SOURCE_LINE_WIDTHS[cfg.layerName] || 2.5
    const instances = []
    for (const feature of features) {
      const lines = extractRiskSourceLineStrings(feature.geometry)
      const props = feature.properties || {}
      for (const line of lines) {
        const positions = []
        for (const point of line) {
          const lon = Number(point?.[0])
          const lat = Number(point?.[1])
          if (Number.isFinite(lon) && Number.isFinite(lat)) positions.push(lon, lat)
        }
        if (positions.length < 4) continue
        instances.push(new Cesium.GeometryInstance({
          geometry: new Cesium.GroundPolylineGeometry({
            positions: Cesium.Cartesian3.fromDegreesArray(positions),
            width,
          }),
          attributes: {
            color: Cesium.ColorGeometryInstanceAttribute.fromColor(color),
          },
          id: {
            riskSourceLineTag: true,
            riskSourceLayerId: cfg.id,
            riskSourceLayerName: cfg.layerName,
            riskSourceConfig: cfg,
            pointProps: props,
          },
        }))
      }
    }
    if (!instances.length) throw new Error('没有可显示的线要素')
    primitive = new Cesium.GroundPolylinePrimitive({
      geometryInstances: instances,
      appearance: new Cesium.PolylineColorAppearance(),
      classificationType: Cesium.ClassificationType.BOTH,
      asynchronous: false,
    })
    viewer.value.scene.groundPrimitives.add(primitive)
    riskSourceLayers.set(cfg.id, { kind: 'line', key: cfg.layerName, primitive })
    ensureRiskSourcePointClickHandler()
  } catch (error) {
    if (primitive) viewer.value?.scene?.groundPrimitives?.remove(primitive)
    throw error
  }
}

function raiseRiskSourceOverlayLayers() {
  const v = viewer.value
  if (!v?.scene) return
  const entries = [...riskSourceLayers.entries()]
    .filter(([, record]) => record?.kind === 'point' || record?.kind === 'line')
    .sort((a, b) => riskSourceOverlayPriority(a[0]) - riskSourceOverlayPriority(b[0]))
  for (const [, record] of entries) {
    if (record.kind === 'line' && record.primitive) {
      try {
        if (v.scene.groundPrimitives.contains(record.primitive)) {
          v.scene.groundPrimitives.raiseToTop(record.primitive)
        }
      } catch (error) {}
    }
  }
  if (riskSourcePointOverlayDataSource) {
    try {
      if (v.dataSources.contains(riskSourcePointOverlayDataSource)) {
        v.dataSources.raiseToTop(riskSourcePointOverlayDataSource)
      }
    } catch (error) {}
  }
}

const addRiskSourceLayer = async id => {
  const cfg = RISK_SOURCE_LAYER_MAP.get(Number(id))
  if (!cfg || riskSourceLayers.has(Number(id)) || !viewer.value?.scene) return false
  try {
    if (cfg.kind === 'point') {
      await addRiskSourcePointLayer(cfg)
    } else if (cfg.kind === 'line') {
      await addRiskSourceLineLayer(cfg)
    } else {
      const provider = new Cesium.WebMapServiceImageryProvider({
        url: RISK_SOURCE_WMS_URL,
        layers: cfg.layer,
        parameters: {
          format: 'image/png',
          transparent: true,
          version: '1.1.0',
        },
        tilingScheme: new Cesium.GeographicTilingScheme(),
        maximumLevel: 18,
        enablePickFeatures: false,
      })
      ensureWmsFeatureClickHandler()
      const layer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
      layer.riskSourceTag = cfg.id
      layer.riskSourceKey = cfg.layerName
      riskSourceLayers.set(cfg.id, layer)
    }
    raiseRiskSourceOverlayLayers()
    setRiskSourceLegend(cfg.layerName, true)
    focusGeoServerRectIfEnabled(STUDY_AREA_RECT, RESULT_CAMERA_LIFT_M, 1.5)
    ElMessage.success(cfg.name + '加载完成')
    return true
  } catch (error) {
    console.error('[riskSource] 图层加载失败:', cfg, error)
    ElMessage.error(cfg.name + '加载失败：' + (error?.message || error))
    return false
  }
}

const removeRiskSourceLayer = id => {
  const key = Number(id)
  const record = riskSourceLayers.get(key)
  if (!record) return false
  if (record.kind === 'point') {
    record.entities.forEach(entity => riskSourcePointOverlayDataSource?.entities?.remove(entity))
  } else if (record.kind === 'line') {
    if (record.primitive) viewer.value?.scene?.groundPrimitives?.remove(record.primitive)
  } else {
    viewer.value?.scene?.imageryLayers?.remove(record)
  }
  riskSourceLayers.delete(key)
  if (record.kind === 'point') removeRiskSourcePointOverlayDataSourceIfEmpty()
  raiseRiskSourceOverlayLayers()
  setRiskSourceLegend(record.key || record.riskSourceKey, false)
  return true
}

const removeAllRiskSourceLayers = () => {
  for (const id of [...riskSourceLayers.keys()]) removeRiskSourceLayer(id)
}
// 冰川泥石流灾害链风险源判识模型：规则表查看
const riskSourceRuleDialogVisible = ref(false)
const riskSourceRuleLoading = ref(false)
const riskSourceRuleError = ref('')
const riskSourceRuleTitle = ref('')
const riskSourceRuleType = ref('summary')
const riskSourceRuleColumns = ref([])
const riskSourceRuleRows = ref([])

const parseRiskSourceCsv = text => {
  const source = String(text || '').replace(/^\uFEFF/, '')
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]
    if (ch === '"') {
      if (quoted && source[i + 1] === '"') {
        field += '"'
        i++
      } else {
        quoted = !quoted
      }
    } else if (ch === ',' && !quoted) {
      row.push(field)
      field = ''
    } else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && source[i + 1] === '\n') i++
      row.push(field)
      if (row.some(value => value !== '')) rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }
  row.push(field)
  if (row.some(value => value !== '')) rows.push(row)
  return rows
}

const openRiskSourceRule = async ruleId => {
  const def = RISK_SOURCE_RULE_MAP.get(Number(ruleId))
  if (!def) return
  riskSourceRuleTitle.value = def.name
  riskSourceRuleType.value = def.type === 'summary' ? 'summary' : 'table'
  riskSourceRuleColumns.value = []
  riskSourceRuleRows.value = []
  riskSourceRuleError.value = ''
  riskSourceRuleDialogVisible.value = true
  if (def.type === 'summary') return
  riskSourceRuleLoading.value = true
  try {
    const resp = await axios.get(riskSourceRuleUrl(def.file), {
      responseType: 'text',
      timeout: 30000,
    })
    const rows = parseRiskSourceCsv(resp.data)
    if (!rows.length) throw new Error('规则表为空')
    const headers = rows.shift().map((name, index) => name || `列${index + 1}`)
    riskSourceRuleColumns.value = headers
    riskSourceRuleRows.value = rows.map(values =>
      Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])),
    )
  } catch (error) {
    console.error('[riskSource] 规则表加载失败:', def, error)
    riskSourceRuleError.value = '规则表加载失败：' + (error?.message || error)
  } finally {
    riskSourceRuleLoading.value = false
  }
}

const handleRiskSourceAction = action => {
  if (!action) return
  if (action.type === 'rule') openRiskSourceRule(action.ruleId)
}
//添加建筑数据（GeoServer WMS）
const addLayer_building = () => {
  try {
    console.log(`[建筑数据] 加前 primitives:${viewer.value.scene.primitives.length} entities:${viewer.value.entities.values.length} imageryLayers:${viewer.value.scene.imageryLayers.length}`)
    console.log(`[建筑数据] heatmapPrimitive:`, !!heatmapPrimitive, 'intervalId:', !!intervalId)

    const provider = createWmsProvider(BUILDING_WMS_LAYER, true)

    const layers = viewer.value.scene.imageryLayers
    const addedLayer = layers.addImageryProvider(provider)
    addedLayer.buildingTag = true

    console.log(`[建筑数据] 加后 primitives:${viewer.value.scene.primitives.length} entities:${viewer.value.entities.values.length} imageryLayers:${viewer.value.scene.imageryLayers.length}`)
    ElMessage.success('建筑数据加载完成')
  } catch (error) {
    console.error('加载建筑数据失败:', error)
    ElMessage.error(`加载建筑数据失败: ${error.message || error}`)
  }
}

//移除建筑数据
const removeLayer_building = () => {
  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.buildingTag) {
      imageryLayers.remove(layer)
    }
  }
  ElMessage.success('建筑数据已移除')
}

// 林芝市人口密度等级：与 GeoServer 的 ZHLXT:LinzhiPop 样式保持一致
const POPULATION_LEGEND_ITEMS = [
  { color: '#ffffff', label: '0 - 0.02' },
  { color: '#fecc5c', label: '0.02 - 0.2' },
  { color: '#fd8d3c', label: '0.2 - 1' },
  { color: '#f03b20', label: '1 - 2' },
  { color: '#bd0026', label: '> 2' },
]
const populationLegendVisible = ref(false)

const removePopulationLegend = () => {
  populationLegendVisible.value = false
}

const showPopulationLegend = () => {
  populationLegendVisible.value = true
}
//添加人口数据（GeoServer WMS）
const addLayer_population = () => {
  try {
    console.log(`[人口数据] 正在加载 WMS 图层: ${POPULATION_WMS_LAYER}`)
    const provider = createWmsProvider(POPULATION_WMS_LAYER, false)

    const layers = viewer.value.scene.imageryLayers
    const addedLayer = layers.addImageryProvider(provider)
    addedLayer.populationTag = true
    showPopulationLegend()

    focusGeoServerWmsLayerIfEnabled(POPULATION_WMS_LAYER, 3000, 1.5)
    ElMessage.success('人口数据加载完成')
  } catch (error) {
    console.error('加载人口数据失败:', error)
    ElMessage.error(`加载人口数据失败: ${error.message || error}`)
  }
}

//移除人口数据
const removeLayer_population = () => {
  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.populationTag) {
      imageryLayers.remove(layer)
      break
    }
  }
  removePopulationLegend()
  ElMessage.success('人口数据已移除')
}

//添加天地图路网（天地图 WMTS）
// 天地图 key 失效/超限时只提示一次，避免控制台与提示被刷屏
let tiandituKeyWarned = false

const addLayer_tianditu_road = () => {
  try {
    console.log('[天地图路网] 正在加载天地图路网图层')
    const provider = new Cesium.WebMapTileServiceImageryProvider({
      url: `/tianditu/cia_w/wmts?tk=${TIANDITU_KEY}`,
      layer: 'cia',
      style: 'default',
      format: 'image/png',
      tileMatrixSetID: 'w',
      // 路网注记到 13 级足够用：原来 18 级会成倍放大请求量，很容易触发天地图限流(429)
      maximumLevel: 13,
      credit: '天地图',
    })
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.tiandituRoadTag = true

    // 天地图返回 429（请求过多）或 tk 失效时，Cesium 会不停重试并刷屏：
    // 连续失败超过 3 次就自动卸载该图层并给出可操作提示
    let failures = 0
    provider.errorEvent.addEventListener(err => {
      failures += 1
      if (failures <= 3) return
      try {
        viewer.value.scene.imageryLayers.remove(addedLayer, true)
      } catch (e) {
        /* ignore */
      }
      if (!tiandituKeyWarned) {
        tiandituKeyWarned = true
        const code = err && err.statusCode ? err.statusCode : ''
        ElMessage({
          message:
            '天地图服务访问失败' + (code ? '（HTTP ' + code + '）' : '') +
            '：多为 tk 失效或当日配额用尽。已自动卸载「路网数据」图层，' +
            '请在 MapHome.vue 中把 TIANDITU_KEY 换成自己申请的天地图 key（浏览器端，域名白名单填 localhost）后重试',
          type: 'warning',
          duration: 0,
          showClose: true,
        })
      }
      console.warn('[天地图路网] 访问失败，已卸载该图层:', err)
    })

    ElMessage.success('天地图路网加载完成')
  } catch (error) {
    console.error('加载天地图路网失败:', error)
    ElMessage.error(`加载天地图路网失败: ${error.message || error}`)
  }
}
const removeLayer_tianditu_road = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) {
    if (layers.get(i).tiandituRoadTag) {
      layers.remove(layers.get(i))
      break
    }
  }
  ElMessage.success('天地图路网已移除')
}

//添加历史数据模拟（GeoServer WMS）
const addLayer_621 = () => {
  try {
    console.log(`[历史数据模拟] 正在加载 WMS 图层: ${HISTORY_SIM_WMS_LAYER}`)
    const provider = createWmsProvider(HISTORY_SIM_WMS_LAYER, true)

    const layers = viewer.value.scene.imageryLayers
    const addedLayer = layers.addImageryProvider(provider)
    addedLayer.historySimTag = true

    focusGeoServerWmsLayerIfEnabled(HISTORY_SIM_WMS_LAYER, 3000, 1.5)
    ElMessage.success('历史数据模拟加载完成')
  } catch (error) {
    console.error('加载历史数据模拟失败:', error)
    ElMessage.error(`加载历史数自动检测
    中文（简体）
    实验成果合集据模拟失败: ${error.message || error}`)
  }
}

//移除历史数据模拟
const removeLayer_621 = () => {
  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.historySimTag) {
      imageryLayers.remove(layer)
    }
  }
  ElMessage.success('历史数据模拟已移除')
}

// 历史未堵江点数据接口（点数据路径在此配置）
const NODUJIANG_DATA_URL = '/CS/json/select_nodujiang.geojson'
const DUJIANG_DATA_URL = '/CS/json/select_dujiang_glacier.geojson'

// 添加历史未堵江点（Cesium Entity 悬浮图标）
const addLayer_622 = () => {
  axios.get(NODUJIANG_DATA_URL).then(res => {
    const features = res.data.features
    console.log(`[历史未堵江点] 加载 ${features.length} 个点`)

    // 相机范围由点位数据自身决定
    let bbox = null
    const extend = (lon, lat) => {
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
      bbox = bbox
        ? [Math.min(bbox[0], lon), Math.min(bbox[1], lat), Math.max(bbox[2], lon), Math.max(bbox[3], lat)]
        : [lon, lat, lon, lat]
    }

    features.forEach(feature => {
      const [lon, lat] = feature.geometry.coordinates
      const props = feature.properties
      extend(lon, lat)

      const entity = viewer.value.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
        name: props.名称 || props.新编号 || '',
        billboard: {
          image: '/ng/yellow_pin.png',
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          width: 24,
          height: 32,
        },
      })
      entity.noDujiangTag = true
      entity.pointProps = props          // 供统一点位弹窗展示
    })

    ensurePointClickHandler()
    if (bbox) {
      flyToResultRect(Cesium.Rectangle.fromDegrees(bbox[0], bbox[1], bbox[2], bbox[3]), 3000, 1.5)
    }
    ElMessage.success('历史未堵江点加载完成')
  }).catch(error => {
    console.error('加载历史未堵江点失败:', error)
    ElMessage.error(`加载历史未堵江点失败: ${error.message || error}`)
  })
}

//移除历史未堵江点
const removeLayer_622 = () => {
  const entities = viewer.value.entities.values
  for (let i = entities.length - 1; i >= 0; i--) {
    if (entities[i].noDujiangTag) {
      viewer.value.entities.remove(entities[i])
    }
  }
  ElMessage.success('历史未堵江点已移除')
}

// ========== 堵江点现场照片 / 点位弹窗 ==========
const DUJIANG_PHOTO_BASE = '/CS/img/dujiang_photos'
// 现场照片来源：算法\platform\chains\images（已同步到 public/img/dujiang_photos）
// 照片文件名与点位「名称」不完全一致时，在这里补一条对应关系
const DUJIANG_PHOTO_ALIAS = {
  '卡贡弄巴（古乡沟）': '古乡沟',
}

/** 由候选名称拼出照片：弹窗里用小尺寸预览图，点开才是原始大图 */
const buildDujiangPhotos = names => {
  const used = new Set()
  return (names || [])
    .filter(Boolean)
    .map(n => String(n).trim())
    .filter(n => {
      if (!n || used.has(n)) return false
      used.add(n)
      return true
    })
    .map(n => ({
      name: n,
      thumb: `${DUJIANG_PHOTO_BASE}/preview/${n}.jpg`,
      full: `${DUJIANG_PHOTO_BASE}/${n}.png`,
    }))
}

/** 照片候选统一成 { thumb, full, name }（兼容直接传字符串的旧用法） */
const normalizePhotoCandidates = list =>
  (Array.isArray(list) ? list : [list])
    .filter(Boolean)
    .map(item => {
      if (typeof item === 'string') return { thumb: item, full: item, name: '' }
      const full = item.full || item.src || ''
      return {
        thumb: item.thumb || full,
        full: full || item.thumb || '',
        name: item.name || '',
      }
    })
    .filter(it => it.thumb)

// 原图查看浮层（原图单张 10~14MB，只有点击预览图时才加载）
let dujiangPhotoViewer = null
const closeDujiangPhotoViewer = () => {
  if (dujiangPhotoViewer) {
    dujiangPhotoViewer.remove()
    dujiangPhotoViewer = null
  }
}
const openDujiangPhotoViewer = photo => {
  if (!photo || !photo.full) return
  closeDujiangPhotoViewer()
  const wrap = document.createElement('div')
  wrap.style.cssText =
    'position:fixed;inset:0;z-index:10100;display:flex;flex-direction:column;align-items:center;' +
    'justify-content:center;gap:10px;background:rgba(2,8,18,.92);cursor:zoom-out;'
  wrap.innerHTML = `
    <div style="color:#9fc6e6;font-size:12px;">${photo.name || '现场照片'}｜点击任意位置关闭</div>
    <img src="${photo.full}" alt="现场原图"
         style="max-width:92vw;max-height:86vh;border:1px solid rgba(56,225,255,.45);border-radius:6px;box-shadow:0 0 30px rgba(0,0,0,.6);" />
  `
  wrap.onclick = closeDujiangPhotoViewer
  document.body.appendChild(wrap)
  dujiangPhotoViewer = wrap
}

/**
 * 统一的点位信息弹窗（历史堵江点 / 历史未堵江点 / 位移预警点）：
 * 与平台一致的深蓝 + 青色描边卡片；带现场照片时，照片紧跟标题展示（点击可看原图），
 * 下面才是属性表，并支持可选的说明文字与操作按钮。
 */
const showPointInfoPopup = ({ title, badge = '', badgeColor = '', rows = [], images = [], hint = '', actions = [] }) => {
  closeDujiangImagePopup()
  const candidates = normalizePhotoCandidates(images)
  const el = document.createElement('div')
  el.style.cssText = `
    position: fixed; right: 440px; top: 50%; transform: translateY(-50%); z-index: 10050;
    width: ${candidates.length ? 420 : 380}px; max-height: 70vh; overflow: auto;
    background: linear-gradient(180deg, rgba(7,28,56,.96), rgba(4,16,34,.96));
    border: 1px solid rgba(56,225,255,.55); border-radius: 8px;
    box-shadow: 0 0 18px rgba(56,225,255,.25); color: #eaf6ff; font-size: 13px;
  `
  const tableRows = (rows || [])
    .map(
      ([k, v]) => `<tr>
        <th style="text-align:left;padding:3px 8px 3px 0;color:#9fc6e6;font-weight:400;white-space:nowrap;vertical-align:top;">${k}</th>
        <td style="padding:3px 0;color:#eaf6ff;word-break:break-all;">${v ?? ''}</td>
      </tr>`,
    )
    .join('')
  // 现场照片放在最上面，避免被长长的属性表挤到看不见
  const mediaBlock = candidates.length
    ? `<div id="point-popup-media" style="position:relative;background:#04101f;border-bottom:1px solid rgba(56,225,255,.25);">
        <img id="point-popup-img" data-idx="0" src="${candidates[0].thumb}" alt="现场照片"
             style="display:block;width:100%;max-height:260px;object-fit:cover;cursor:zoom-in;" />
        <div id="point-popup-img-tip" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(4,16,31,.86);color:#9fc6e6;font-size:12px;">现场照片加载中…</div>
        <span style="position:absolute;right:8px;bottom:8px;font-size:11px;color:#d7f3ff;background:rgba(5,26,48,.78);border:1px solid rgba(56,225,255,.45);border-radius:10px;padding:1px 8px;pointer-events:none;">点击查看原图</span>
      </div>`
    : ''
  el.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(56,225,255,.25);">
      <span style="flex:1;font-weight:600;color:#38e1ff;">${title || '点位信息'}</span>
      ${badge ? `<span style="font-size:12px;color:#0b2c4d;background:${badgeColor || '#38e1ff'};border-radius:10px;padding:1px 8px;">${badge}</span>` : ''}
      <span id="dujiang-popup-close" style="cursor:pointer;color:#9fc6e6;font-size:16px;padding:0 4px;">×</span>
    </div>
    ${mediaBlock}
    <div style="padding:10px 12px;">
      ${tableRows ? `<table style="width:100%;border-collapse:collapse;">${tableRows}</table>` : '<div style="color:#9fc6e6;">暂无属性信息</div>'}
      ${hint ? `<div style="margin-top:8px;color:#9fc6e6;font-size:12px;line-height:17px;">${hint}</div>` : ''}
      ${actions && actions.length ? '<div id="point-popup-actions" style="margin-top:10px;display:flex;gap:8px;"></div>' : ''}
    </div>
  `
  document.body.appendChild(el)
  el.querySelector('#dujiang-popup-close').onclick = closeDujiangImagePopup
  const actionHost = el.querySelector('#point-popup-actions')
  if (actionHost) {
    ;(actions || []).forEach(a => {
      const btn = document.createElement('button')
      btn.textContent = a.label
      btn.style.cssText =
        'flex:1;cursor:pointer;background:#1e88e5;color:#fff;border:1px solid #38e1ff;' +
        'border-radius:4px;padding:5px 8px;font-size:12px;'
      btn.onclick = () => {
        closeDujiangImagePopup()
        if (typeof a.onClick === 'function') a.onClick()
      }
      actionHost.appendChild(btn)
    })
  }
  // 照片文件名与点位「名称」可能不一致（如 卡贡弄巴（古乡沟）→ 古乡沟），失败时按候选依次回退
  const img = el.querySelector('#point-popup-img')
  if (img) {
    img.onload = () => {
      const tip = el.querySelector('#point-popup-img-tip')
      if (tip) tip.style.display = 'none'
    }
    img.onerror = () => {
      const next = Number(img.dataset.idx || '0') + 1
      if (next < candidates.length) {
        img.dataset.idx = String(next)
        img.src = candidates[next].thumb
      } else {
        img.style.display = 'none'
        const tip = el.querySelector('#point-popup-img-tip')
        if (tip) tip.textContent = '未找到该点位的现场照片'
      }
    }
    img.onclick = () => openDujiangPhotoViewer(candidates[Number(img.dataset.idx || '0')])
  }
  dujiangImagePopup.value = el
}

const HYDRO_EARTH_RADIUS_KM = 6371.0088
const formatHydroValue = value =>
  value === null || value === undefined || value === '' ? '—' : String(value)
const formatHydroCoord = point => {
  const lon = Number(point?.[0])
  const lat = Number(point?.[1])
  return Number.isFinite(lon) && Number.isFinite(lat)
    ? `${lon.toFixed(5)}, ${lat.toFixed(5)}`
    : '—'
}
const haversineKm = (a, b) => {
  const toRad = value => (Number(value) * Math.PI) / 180
  const dLat = toRad(b[1] - a[1])
  const dLon = toRad(b[0] - a[0])
  const lat1 = toRad(a[1])
  const lat2 = toRad(b[1])
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return 2 * HYDRO_EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}
const riverLengthKm = line =>
  (line || []).slice(1).reduce((sum, point, index) => sum + haversineKm(line[index], point), 0)
const glacierAreaKm2 = ring => {
  const points = (ring || [])
    .map(point => [Number(point?.[0]), Number(point?.[1])])
    .filter(point => Number.isFinite(point[0]) && Number.isFinite(point[1]))
  if (points.length < 3) return 0
  const lat0 = (points.reduce((sum, point) => sum + point[1], 0) / points.length) * Math.PI / 180
  const projected = points.map(([lon, lat]) => [
    HYDRO_EARTH_RADIUS_KM * (lon * Math.PI / 180) * Math.cos(lat0),
    HYDRO_EARTH_RADIUS_KM * (lat * Math.PI / 180),
  ])
  let twiceArea = 0
  for (let i = 0; i < projected.length; i++) {
    const [x1, y1] = projected[i]
    const [x2, y2] = projected[(i + 1) % projected.length]
    twiceArea += x1 * y2 - x2 * y1
  }
  return Math.abs(twiceArea) / 2
}
const getGlacierTypeLabel = fclass => {
  const labels = { glacier: '冰川', ice_cap: '冰帽', icefield: '冰原' }
  return labels[fclass] || formatHydroValue(fclass)
}
const getRiverTypeLabel = fclass => {
  const labels = { river: '河流', canal: '渠道', stream: '溪流' }
  return labels[fclass] || formatHydroValue(fclass)
}
const glacierCenter = polygon => {
  const ring = polygon?.[0] || []
  if (!ring.length) return null
  const sum = ring.reduce(
    (acc, point) => [acc[0] + Number(point[0] || 0), acc[1] + Number(point[1] || 0)],
    [0, 0],
  )
  return [sum[0] / ring.length, sum[1] / ring.length]
}
const buildGlacierHydroInfo = (glacier, polygon) => {
  const name = formatHydroValue(glacier.Name)
  const center = glacierCenter(polygon)
  const area = glacierAreaKm2(polygon?.[0])
  return {
    title: name === '—' ? '冰川分布' : name,
    badge: '冰川',
    badgeColor: '#7dd3fc',
    rows: [
      ['要素名称', name],
      ['要素类型', getGlacierTypeLabel(glacier.fclass)],
      ['要素编号', formatHydroValue(glacier.id)],
      ['分类代码', formatHydroValue(glacier.fclass)],
      ['近似面积', `${area.toFixed(area >= 10 ? 1 : 2)} km²`],
      ['中心坐标', formatHydroCoord(center)],
      ['边界节点', `${polygon?.[0]?.length || 0} 个`],
    ],
    hint: '冰川面积按外环边界近似估算；点击其他冰川面可切换查看。',
  }
}
const buildRiverHydroInfo = (riverData, line) => {
  const name = formatHydroValue(riverData.Name)
  return {
    title: name === '—' ? '水系数据' : name,
    badge: '水系',
    badgeColor: '#38e1ff',
    rows: [
      ['要素名称', name],
      ['要素类型', getRiverTypeLabel(riverData.fclass)],
      ['要素编号', formatHydroValue(riverData.id)],
      ['分类代码', formatHydroValue(riverData.fclass)],
      ['近似长度', `${riverLengthKm(line).toFixed(2)} km`],
      ['起点坐标', formatHydroCoord(line?.[0])],
      ['终点坐标', formatHydroCoord(line?.[line.length - 1])],
      ['折点数量', `${line?.length || 0} 个`],
    ],
    hint: '长度按折线节点的球面距离累计；点击其他水系要素可切换查看。',
  }
}

let hydroFeatureClickHandler = null
const ensureHydroFeatureClickHandler = () => {
  if (hydroFeatureClickHandler || !viewer.value?.scene) return
  hydroFeatureClickHandler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)
  hydroFeatureClickHandler.setInputAction(movement => {
    if (isMapPickBlocked()) return
    const picked = viewer.value.scene.pick(movement.position)
    const entity = Cesium.defined(picked) ? picked.id : null
    if (!entity || (!entity.riverTag && !entity.glacierTag)) return
    viewer.value.selectedEntity = undefined
    const info = entity.hydroInfo || {}
    showPointInfoPopup({
      title: info.title || entity.name || '空间要素',
      badge: info.badge || '空间要素',
      badgeColor: info.badgeColor || '#38e1ff',
      rows: info.rows || [],
      hint: info.hint || '',
    })
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
}

const closeDujiangImagePopup = () => {
  closeDujiangPhotoViewer()
  if (dujiangImagePopup.value) {
    dujiangImagePopup.value.remove()
    dujiangImagePopup.value = null
  }
}

// ========== WMS 图层要素点击（风险评估数据 / 历史数据模拟等） ==========
// 平台不使用 Cesium 自带的 InfoBox：点 WMS 影像时它会选中图层对象，弹出
// 标题是 UUID、内容空白的白色小框。这里改为：点击后向 GeoServer 取该点要素
// （GetFeatureInfo），用平台统一风格的卡片展示；取不到要素就什么都不弹。
const WMS_RISK_LEVEL_META = {
  1: { label: '高', color: '#bd0026' },
  2: { label: '中', color: '#fd8d3c' },
  3: { label: '低', color: '#ffeda0' },
}
const WMS_VECTOR_RISK_LAYERS = new Set([
  'build_one', 'build_two', 'build_three', 'build_masonry', 'building_risk',
  'roadrisk_h', 'roadrisk_m', 'roadrisk_s', 'road_risk',
  'bridge_d', 'bridge_s', 'bridge',
])
const getWmsRiskLevelMeta = (layerName, props = {}) => {
  const base = geoserverWmsBaseName(layerName)
  if (!WMS_VECTOR_RISK_LAYERS.has(base)) return null
  const raw = base.startsWith('build') ? (props.risk_n ?? props.risk) : (props.risk ?? props.risk_n)
  const level = Number(raw)
  const meta = WMS_RISK_LEVEL_META[level]
  return meta ? { ...meta, value: level, raw } : null
}

const WMS_LAYER_LABELS = {
  ygBuildings: '建筑物提取',
  pop_LinZhi: '人口提取',
  motuo_traffic: '交通流量预测',
  build_one: '1层建筑物脆弱性',
  build_two: '2层建筑物脆弱性',
  build_three: '3层建筑物脆弱性',
  build_masonry: '砌体建筑物脆弱性',
  building_risk: '总体建筑物脆弱性',
  roadrisk_h: '高等级道路',
  roadrisk_m: '次等级道路',
  roadrisk_s: '简单道路',
  road_risk: '总体道路',
  bridge_d: '双柱式桥梁脆弱性',
  bridge_s: '单柱式桥梁脆弱性',
  bridge: '总体桥梁脆弱性',
  pop_risk: '人口风险评估',
  linzi_hazard: '区域危险性评估',
  yigong_hazard: '点危险性评估',
  linzhi_population_risk_result: '人口风险评估结果',
  linzhi_hazard_assessment_result: '危险性评估结果',
  HP_pop_Vulnerability: '滑坡人口脆弱性',
  NSL_pop_Vulnerability: '泥石流人口脆弱性',
  SH_pop_Vulnerability: '山洪人口脆弱性',
  HP_Danger: '滑坡危险性',
  NSL_Danger: '泥石流危险性',
  SH_Danger: '山洪危险性',
  BCNSL_results: '历史数据模拟',
}

/** WMS 要素属性值格式化：数字保留 4 位小数（超 10 万加千分位），字符串原样输出（避免把 osm_id 变成 522,214,288） */
const fmtWmsValue = v => {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'number' && Number.isFinite(v)) {
    return Math.abs(v) >= 100000
      ? Number(v.toFixed(0)).toLocaleString('zh-CN')
      : String(Number(v.toFixed(4)))
  }
  return String(v)
}
const gullyDamResultManager = createGullyDamResultLayerManager({
  getViewer: () => viewer.value,
  showPopup: options => showPointInfoPopup(options),
  formatValue: fmtWmsValue,
  onResultClick: () => {
    gullyDamPopupGuardUntil = performance.now() + 2000
  },
  onEditResult: props => {
    emitter.emit('risk-chain:open-gully-scenario', props)
  },
  onOpenParentResult: basinCode => {
    emitter.emit('risk-chain:focus-parent-basin', basinCode)
  },
  onLegendChange: visible => {
    riskResultStage2Available.value = Boolean(visible)
    gullyDamLegendDefinition = visible
      ? {
          id: GULLY_DAM_RESULT_LEGEND_ID,
          title: '堵江预测等级',
          items: [
            { label: 'Ⅰ级 高', color: '#ff4d4f', shape: 'polygon' },
            { label: 'Ⅱ级 较高', color: '#ff9f43', shape: 'polygon' },
            { label: 'Ⅲ级 中', color: '#f3d34a', shape: 'polygon' },
            { label: 'Ⅳ级 低', color: '#27c9a5', shape: 'polygon' },
            { label: '未参与计算', color: '#6f8fa8', shape: 'polygon' },
          ],
        }
      : null
    refreshRiskResultLegends()
  },
})

const iceRockRiskLayerManager = createIceRockRiskLayerManager({
  getViewer: () => viewer.value,
  showPopup: options => showPointInfoPopup(options),
  formatValue: fmtWmsValue,
  onResultClick: () => {
    gullyDamPopupGuardUntil = performance.now() + 2000
  },
  onOpenVq: props => {
    emitter.emit('ice-rock-risk:open-vq', props)
  },
  onRelatedScopeChange: suId => {
    iceRockRelatedSuId.value = String(suId || '')
  },
  onDisplayModeChange: mode => {
    iceRockRiskDisplayMode.value = mode
    if (iceRockRiskResultAvailable.value) {
      iceRockLegendDefinition = iceRockLegendForMode(mode, iceRockRiskStats.value)
      refreshRiskResultLegends()
    }
    emitter.emit('ice-rock-risk:mode-sync', mode)
  },
  onStatsChange: stats => {
    iceRockRiskStats.value = stats
    if (iceRockRiskResultAvailable.value) {
      iceRockLegendDefinition = iceRockLegendForMode(iceRockRiskDisplayMode.value, stats)
      refreshRiskResultLegends()
    }
  },
  onLegendChange: visible => {
    iceRockRiskResultAvailable.value = Boolean(visible)
    if (!visible) {
      iceRockRiskDisplayMode.value = 'stage1'
      iceRockRelatedSuId.value = ''
    }
    iceRockLegendDefinition = visible
      ? iceRockLegendForMode(iceRockRiskDisplayMode.value, iceRockRiskStats.value)
      : null
    refreshRiskResultLegends()
  },
})

const riskChainLevelColor = {
  极低: '#43a047',
  低: '#2a82e4',
  中: '#e6c300',
  中等: '#e6c300',
  高: '#e68d1a',
  极高: '#d43030',
}

const riskChainEntityCode = props =>
  String(props?.Id ?? props?.id ?? props?.basin_code ?? props?.sample_id ?? '')

const applyBasinScenarioResultToMap = payload => {
  if (!suscResultDataSource?.entities || !payload?.code) return false
  const code = String(payload.code)
  const level = String(payload.result?.level || '').replace('中等', '中')
  const colorCss = riskChainLevelColor[level]
  if (!colorCss) return false
  const now = Cesium.JulianDate.now()
  let updated = false
  for (const entity of suscResultDataSource.entities.values) {
    const props = entity.properties?.getValue?.(now) || {}
    if (!basinCodeMatches(riskChainEntityCode(props), code)) continue
    const style = {
      ...(entity.suscStyle || {}),
      color: colorCss,
      alpha: level === '极高' ? 0.9 : level === '高' ? 0.8 : level === '中' ? 0.68 : 0.55,
      label: level,
      order: { 极低: 1, 低: 2, 中: 3, 高: 4, 极高: 5 }[level] || 3,
    }
    entity.suscStyle = style
    try {
      entity.properties.susc_class = new Cesium.ConstantProperty(level)
      entity.properties.prob = new Cesium.ConstantProperty(Number(payload.result?.probability))
      entity.properties.probability = new Cesium.ConstantProperty(Number(payload.result?.probability))
      entity.properties.a_lvl = new Cesium.ConstantProperty(payload.aLevel || 'A3')
    } catch (error) {
      console.warn('更新流域试算结果属性失败:', error)
    }
    if (entity.polygon) {
      const alpha = riskResultDisplayMode.value === 'overlay' ? 0.5 : style.alpha
      const color = Cesium.Color.fromCssColorString(colorCss)
      entity.polygon.material = new Cesium.ColorMaterialProperty(color.withAlpha(alpha))
      entity.polygon.outline = true
      entity.polygon.outlineColor = new Cesium.ConstantProperty(
        color.withAlpha(riskResultDisplayMode.value === 'overlay' ? 0.85 : 1),
      )
    }
    updated = true
    break
  }
  if (!updated) return false
  const counts = Object.fromEntries(
    ['极低', '低', '中', '高', '极高'].map((item, index) => [item, {
      count: 0,
      label: item,
      color: riskChainLevelColor[item],
      order: index + 1,
    }]),
  )
  for (const entity of suscResultDataSource.entities.values) {
    const props = entity.properties?.getValue?.(now) || {}
    const entityLevel = String(props.susc_class ?? props.class ?? '').replace('中等', '中')
    if (counts[entityLevel]) counts[entityLevel].count += 1
  }
  renderSuscLegend(counts, suscResultDataSource.entities.values.length)
  return true
}

const focusRiskChainBasinOnMap = basinCode => {
  if (!suscResultDataSource?.entities || !basinCode) return false
  const code = String(basinCode)
  const now = Cesium.JulianDate.now()
  let updated = false
  for (const entity of suscResultDataSource.entities.values) {
    const props = entity.properties?.getValue?.(now) || {}
    if (!basinCodeMatches(riskChainEntityCode(props), code)) continue
    if (!viewer.value) return false
    viewer.value.flyTo(entity, { duration: 1.1 }).catch(() => {})
    showPointInfoPopup({
      title: '流域 ' + code,
      badge: String(props.susc_class ?? props.class ?? '易发流域'),
      badgeColor: riskChainLevelColor[String(props.susc_class ?? props.class ?? '中')] || '#e68d1a',
      rows: [
        ['流域编号', code],
        ['易发性等级', props.susc_class ?? props.class ?? '—'],
        ['发生概率', props.prob ?? props.probability ?? '—'],
        ['准则层 A 级', props.a_lvl ?? props.grade_A ?? '—'],
      ],
      hint: '已从阶段二沟谷回溯到其所属母流域。',
    })
    return true
  }
  ElMessage.warning('当前易发性图层中未找到流域 ' + code)
  return false
}

const applyGullyScenarioResultToMap = payload => gullyDamResultManager.applyScenarioResult(payload)

const showRiskChainResults = async payload => {
  if (!payload?.basinGeojson) return false
  await openLayers({
    gbmUpload: true,
    uploadResp: { files: payload.basinFiles || [] },
    processResp: { geojson: payload.basinGeojson },
  })
  if (payload.gullyGeojson) {
    await openLayers({
      gullyDamResult: payload.gullyGeojson,
      gullyDamSummary: payload.gullySummary,
      preserveSuscUnderlay: Boolean(payload.preserveSuscUnderlay),
    })
  } else {
    setRiskResultDisplayMode('stage1')
  }
  return true
}


const showIceRockRiskResults = async payload => {
  if (!payload) return false
  try {
    await iceRockRiskLayerManager.load(payload)
    raiseRiskSourceOverlayLayers()
    return true
  } catch (error) {
    console.error('[ice-rock-risk] 结果图层加载失败:', error)
    ElMessage.error('冰岩崩—滑坡风险源结果加载失败：' + (error?.message || String(error)))
    return false
  }
}

const setIceRockRiskDisplayMode = mode => {
  iceRockRiskLayerManager.setDisplayMode(mode)
  raiseRiskSourceOverlayLayers()
}

const clearIceRockRelatedScope = () => {
  iceRockRiskLayerManager.setRelatedScope('')
  raiseRiskSourceOverlayLayers()
}

const applyIceRockRiskPointTrial = payload => {
  iceRockRiskLayerManager.applyPointTrial(payload)
}

const clearIceRockRiskResults = () => {
  iceRockRiskLayerManager.remove()
  iceRockRiskResultAvailable.value = false
  iceRockRiskDisplayMode.value = 'stage1'
  iceRockRelatedSuId.value = ''
}

emitter.on('risk-chain:basin-scenario-applied', applyBasinScenarioResultToMap)
emitter.on('risk-chain:gully-scenario-applied', applyGullyScenarioResultToMap)
emitter.on('risk-chain:focus-basin-on-map', focusRiskChainBasinOnMap)
emitter.on('risk-chain:show-results', showRiskChainResults)
emitter.on('ice-rock-risk:show-results', showIceRockRiskResults)
emitter.on('ice-rock-risk:set-mode', setIceRockRiskDisplayMode)
emitter.on('ice-rock-risk:trial-applied', applyIceRockRiskPointTrial)
emitter.on('ice-rock-risk:clear', clearIceRockRiskResults)

/** 当前显示中的 WMS 图层名（从上层往下的顺序），用于逐层查询要素 */
const wmsVisibleLayersTopDown = () => {
  const out = []
  const seen = new Set()
  const layers = viewer.value?.scene?.imageryLayers
  if (!layers) return out
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers.get(i)
    if (!layer.show) continue
    const provider = layer.imageryProvider
    const name = provider && typeof provider.layers === 'string' ? provider.layers : ''
    if (!name || seen.has(name) || !isPlatformGeoserverWmsLayer(name)) continue
    seen.add(name)
    out.push(name)
  }
  return out
}

const GEOSERVER_WMS_LEGEND_ID_PREFIX = 'geoserver-wms-legend:'
let geoserverWmsLegendCollection = null
let geoserverWmsLegendListener = null

const shouldAutoManageWmsLegend = layerName => {
  const base = geoserverWmsBaseName(layerName)
  if (GEOSERVER_WMS_BESPOKE_LEGEND_LAYERS.has(base)) return false
  // 44 个风险源图层由 setRiskSourceLegend 管理，避免重复图例。
  if (String(layerName).startsWith('ZHLXT_RISK:') && RISK_SOURCE_LEGENDS[base]) return false
  // “本底数据解析”结果图层已有独立 DOM 图例，避免共用 linzi_hazard 时重复显示。
  if (base === 'linzi_hazard' && fullRiskBespokeLegendActive.value) return false
  return true
}

const syncGeoserverWmsLegends = () => {
  if (!viewer.value?.scene?.imageryLayers) return
  const managed = []
  const seen = new Set()
  for (const layerName of wmsVisibleLayersTopDown()) {
    if (!shouldAutoManageWmsLegend(layerName)) continue
    const preset = getGeoserverWmsLegend(layerName)
    if (!preset) continue
    const id = `${GEOSERVER_WMS_LEGEND_ID_PREFIX}${layerName}`
    if (seen.has(id)) continue
    seen.add(id)
    managed.push({ id, ...preset })
  }
  const preserved = legendLayers.value.filter(item =>
    !String(item.id || '').startsWith(GEOSERVER_WMS_LEGEND_ID_PREFIX),
  )
  legendLayers.value = [...preserved, ...managed]
}

const ensureGeoserverWmsLegendSync = () => {
  const layers = viewer.value?.scene?.imageryLayers
  if (!layers) return
  if (geoserverWmsLegendCollection !== layers) {
    if (geoserverWmsLegendCollection && geoserverWmsLegendListener) {
      try { geoserverWmsLegendCollection.layerAdded.removeEventListener(geoserverWmsLegendListener) } catch (e) {}
      try { geoserverWmsLegendCollection.layerRemoved.removeEventListener(geoserverWmsLegendListener) } catch (e) {}
      try { geoserverWmsLegendCollection.layerMoved.removeEventListener(geoserverWmsLegendListener) } catch (e) {}
      try { geoserverWmsLegendCollection.layerShownOrHidden.removeEventListener(geoserverWmsLegendListener) } catch (e) {}
    }
    const listener = () => syncGeoserverWmsLegends()
    geoserverWmsLegendListener = listener
    geoserverWmsLegendCollection = layers
    layers.layerAdded.addEventListener(listener)
    layers.layerRemoved.addEventListener(listener)
    layers.layerMoved.addEventListener(listener)
    layers.layerShownOrHidden.addEventListener(listener)
  }
  syncGeoserverWmsLegends()
}

/** 点击位置附近 8×8 像素对应的经纬度范围（GetFeatureInfo 的查询窗口） */
const wmsQueryBbox = position => {
  const scene = viewer.value.scene
  const toLonLat = pos => {
    const cart = scene.camera.pickEllipsoid(pos, scene.globe.ellipsoid)
    if (!cart) return null
    const carto = Cesium.Cartographic.fromCartesian(cart)
    return [Cesium.Math.toDegrees(carto.longitude), Cesium.Math.toDegrees(carto.latitude)]
  }
  const a = toLonLat(new Cesium.Cartesian2(position.x - 4, position.y + 4))
  const b = toLonLat(new Cesium.Cartesian2(position.x + 4, position.y - 4))
  if (!a || !b) return null
  return [
    Math.min(a[0], b[0]),
    Math.min(a[1], b[1]),
    Math.max(a[0], b[0]),
    Math.max(a[1], b[1]),
  ]
}

/** 向 GeoServer 取某个 WMS 图层在该点的要素（GeoJSON） */
const RISK_SOURCE_ICE_LAKE_LAYER = 'SETP_Glacial_Lake_Inventory_2023_v1'

const clickLonLat = position => {
  const scene = viewer.value?.scene
  if (!scene) return null
  const ray = scene.camera.getPickRay(position)
  const cartesian = ray
    ? scene.globe.pick(ray, scene) || scene.camera.pickEllipsoid(position, scene.globe.ellipsoid)
    : scene.camera.pickEllipsoid(position, scene.globe.ellipsoid)
  if (!cartesian) return null
  const carto = Cesium.Cartographic.fromCartesian(cartesian)
  return [Cesium.Math.toDegrees(carto.longitude), Cesium.Math.toDegrees(carto.latitude)]
}

const queryIceLakeAtPosition = async position => {
  const lonLat = clickLonLat(position)
  if (!lonLat) return null
  const point = `POINT(${lonLat[0]} ${lonLat[1]})`
  const filters = [
    `INTERSECTS(the_geom, ${point})`,
    `DWITHIN(the_geom, ${point}, 50, meters)`,
  ]
  for (const filter of filters) {
    try {
      const resp = await axios.get(RISK_SOURCE_WFS_URL, {
        params: {
          service: 'WFS',
          version: '1.0.0',
          request: 'GetFeature',
          typeName: `ZHLXT_RISK:${RISK_SOURCE_ICE_LAKE_LAYER}`,
          outputFormat: 'application/json',
          maxFeatures: 1,
          CQL_FILTER: filter,
        },
        timeout: 15000,
      })
      const features = resp?.data?.features
      if (Array.isArray(features) && features.length) return features[0]
    } catch (error) {
      console.warn('[riskSource] 冰湖空间查询失败:', filter, error)
    }
  }
  return null
}
const queryWmsFeatureInfo = async (layerName, bbox) => {
  const requestUrl = String(layerName).startsWith('ZHLXT_RISK:') ? RISK_SOURCE_WMS_URL : GEOSERVER_WMS_URL
  const resp = await axios.get(requestUrl, {
    params: {
      service: 'WMS',
      version: '1.1.0',
      request: 'GetFeatureInfo',
      layers: layerName,
      query_layers: layerName,
      srs: 'EPSG:4326',
      bbox: bbox.join(','),
      width: 100,
      height: 100,
      x: 50,
      y: 50,
      info_format: 'application/json',
      feature_count: 1,
    },
    timeout: 15000,
  })
  const features = resp?.data?.features
  return Array.isArray(features) && features.length ? features[0] : null
}

/** 总体建筑物脆弱性面较小，用真实地面点击位置做一次小范围 GetFeatureInfo，避免 8px 椭球窗口偏移。 */
const queryWmsFeatureAtGroundPosition = async (layerName, position) => {
  const lonLat = clickLonLat(position)
  if (!lonLat) return null
  const span = 0.00006
  return queryWmsFeatureInfo(layerName, [
    lonLat[0] - span,
    lonLat[1] - span,
    lonLat[0] + span,
    lonLat[1] + span,
  ])
}

// 需求：GeoServer WMS 图层点击不再弹任何信息（含平台卡片与 Cesium 自带白框）。
// 如需恢复要素弹窗，把这里改成 true 即可（下面的查询逻辑完整保留）。
const WMS_FEATURE_POPUP_ENABLED = true

let wmsFeatureClickHandler = null
let gullyDamPopupGuardUntil = 0
const ensureWmsFeatureClickHandler = () => {
  ensureGeoserverWmsLegendSync()
  if (wmsFeatureClickHandler || !viewer.value?.scene) return
  wmsFeatureClickHandler = new Cesium.ScreenSpaceEventHandler(
    viewer.value.scene.canvas,
  )
  wmsFeatureClickHandler.setInputAction(async movement => {
    if (isMapPickBlocked()) return
    if (performance.now() < gullyDamPopupGuardUntil) return
    if (gullyDamResultManager.containsPosition(movement.position)) return
    if (iceRockRiskLayerManager.containsPosition(movement.position)) return
    // ① 关掉 Cesium 自带 InfoBox（点 WMS 影像时会选中图层对象）
    viewer.value.selectedEntity = undefined
    // ② 点位类图层有自己的平台弹窗，这里不抢
    const picked = viewer.value.scene.pick(movement.position)
    const pid = Cesium.defined(picked) ? picked.id : null
    if (pid && hasDedicatedPopup(pid)) {
      return
    }
    // ③ 已关闭 WMS 要素弹窗：只要保证不弹白框、并清掉可能残留的卡片即可
    if (!WMS_FEATURE_POPUP_ENABLED) {
      closeDujiangImagePopup()
      return
    }
    // 以下为「开启弹窗」时的实现：取点击位置附近 8×8 像素的经纬度窗口，
    // 从上往下逐层查要素；预测堵江点优先，最多查询 8 层
    const bbox = wmsQueryBbox(movement.position)
    if (!bbox) {
      closeDujiangImagePopup()
      return
    }
    const visibleLayers = wmsVisibleLayersTopDown()
    const prioritizedLayers = [
      ...visibleLayers.filter(name => name.endsWith(':predicted_damming_points_44')),
      ...visibleLayers.filter(name => name.endsWith(':SETP_Glacial_Lake_Inventory_2023_v1')),
      ...visibleLayers.filter(name =>
        !name.endsWith(':predicted_damming_points_44') &&
        !name.endsWith(':SETP_Glacial_Lake_Inventory_2023_v1')),
    ]
    // 遍历全部可见平台 GeoServer 图层，不再只查最上面的 8 层；命中首个有要素的图层即返回。
    const candidates = []
    const candidateSeen = new Set()
    for (const name of prioritizedLayers) {
      if (candidateSeen.has(name)) continue
      candidateSeen.add(name)
      candidates.push(name)
    }
    for (const layerName of candidates) {
      if (gullyDamResultManager.isActive() && layerName.endsWith(':damming_assessment_601')) continue
      let feature = null
      try {
        const layerBaseName = String(layerName).split(':').pop()
        if (layerBaseName === building_risk) {
          feature = await queryWmsFeatureAtGroundPosition(layerName, movement.position)
          if (!feature) feature = await queryWmsFeatureInfo(layerName, bbox)
        } else if (layerName.endsWith(`:${RISK_SOURCE_ICE_LAKE_LAYER}`)) {
          feature = await queryIceLakeAtPosition(movement.position)
          if (!feature) feature = await queryWmsFeatureInfo(layerName, bbox)
        } else {
          feature = await queryWmsFeatureInfo(layerName, bbox)
        }
      } catch (e) {
        feature = null
      }
      if (!feature) continue
      if (performance.now() < gullyDamPopupGuardUntil) return
      const props = feature.properties || {}
      const riskConfig = RISK_SOURCE_LAYER_BY_WMS_NAME.get(layerName)
      const isPredictedDujiang = riskConfig?.layerName === 'predicted_damming_points_44'
      const isGlacialLake = riskConfig?.layerName === 'SETP_Glacial_Lake_Inventory_2023_v1'
      const isBuildingRisk = String(layerName).split(':').pop() === building_risk
      const rawBuildingRisk = props.risk_n ?? props.RISK_N
      const buildingRiskValue =
        rawBuildingRisk === null || rawBuildingRisk === undefined || rawBuildingRisk === ''
          ? NaN
          : Number(rawBuildingRisk)
      const buildingRiskMeta =
        buildingRiskValue === 1
          ? { label: '高脆弱性', color: '#ff6b6b' }
          : buildingRiskValue === 2
            ? { label: '中脆弱性', color: '#ffb357' }
            : buildingRiskValue === 3
              ? { label: '低脆弱性', color: '#ffe58f' }
              : { label: '未分级', color: '#9fc6e6' }
      const buildingRiskPopup = isBuildingRisk
        ? {
            title: '总体建筑物脆弱性',
            badge: buildingRiskMeta.label,
            badgeColor: buildingRiskMeta.color,
            rows: [
              ['要素编号', props.FID ?? props.fid ?? feature.id ?? '—'],
              [
                '脆弱性等级',
                Number.isFinite(buildingRiskValue)
                  ? `${buildingRiskMeta.label}（risk_n=${buildingRiskValue}）`
                  : (rawBuildingRisk ?? '—'),
              ],
            ],
            hint: '总体建筑物脆弱性图层：1=高脆弱性（红），2=中脆弱性（橙），3=低脆弱性（黄）。',
          }
        : null
      const icePopup = buildIceRockRasterPopup(layerName, props) || buildIceRockVectorPopup(layerName, props)
      const imageRelative = props.img_rel || props.IMG_REL || props.image || props.IMAGE
      const images = riskConfig && imageRelative
        ? [{
            name: props.dis_name || props.basin_code || props.sample_id || '预测堵江点',
            thumb: riskSourceThumbnailUrl(imageRelative),
            full: riskSourceImageUrl(imageRelative),
          }]
        : []
      const predictedRows = [
        ['统一编号', props.basin_code || props.sample_id || '—'],
        ['沟谷名称', props.dis_name || '—'],
        ['受纳主河', props.receiver || '—'],
        ['危险等级', [props.haz_lvl, props.haz_cn].filter(Boolean).join(' ') || '—'],
        ['堵江判据 CF', fmtWmsValue(props.CF)],
        ['临界流量比 K', fmtWmsValue(props.K_ratio)],
        ['入汇角 θ', props.theta_deg === null || props.theta_deg === undefined || props.theta_deg === ''
          ? '—'
          : `${fmtWmsValue(props.theta_deg)}°`],
        ['可能堵江', props.cf_stat || '—'],
      ]
      const layerBaseName = geoserverWmsBaseName(layerName)
      const fieldLabels = {
        ...getGeoserverWmsFieldLabels(layerName),
        ...(RISK_SOURCE_FIELD_LABELS[riskConfig?.layerName || layerBaseName] || {}),
      }
      const riskLevelMeta = getWmsRiskLevelMeta(layerName, props)
      const layerDisplayName = riskConfig?.name || getGeoserverWmsLabel(layerName) ||
        WMS_LAYER_LABELS[layerName] || WMS_LAYER_LABELS[layerBaseName] || layerName
      const glacialLakeRows = [
        ['冰湖编号', props.GL_ID || '—'],
        ['冰湖面积（km²）', fmtWmsValue(props.Area_sqkm)],
        ['冰湖周长（m）', fmtWmsValue(props.Perimeter)],
        ['平均高程（m）', fmtWmsValue(props.Elev_Mean)],
        ['平均坡度（°）', fmtWmsValue(props.Slope_Mean)],
        ['中心经度（°）', fmtWmsValue(props.Longitude)],
        ['中心纬度（°）', fmtWmsValue(props.Latitude)],
      ]
      const rows = buildingRiskPopup?.rows || icePopup?.rows || (isPredictedDujiang
        ? predictedRows
        : isGlacialLake
          ? glacialLakeRows
          : Object.keys(props).length
          ? Object.entries(props)
              .filter(([key, value]) =>
                !['img_rel', 'IMG_REL', 'image', 'IMAGE'].includes(key) &&
                value !== null && value !== undefined && value !== '')
              .map(([key, value]) => {
                const label = key === 'GRAY_INDEX' ? '像元值' : (fieldLabels[key] || key)
                const useRiskLevel = riskLevelMeta &&
                  (key === 'risk_n' || key === 'risk') &&
                  String(value) === String(riskLevelMeta.raw)
                return [
                  label,
                  useRiskLevel
                    ? `${riskLevelMeta.label}（${fmtWmsValue(value)}）`
                    : fmtWmsValue(value),
                ]
              })
          : [['要素编号', feature.id || '—']])
      const gradeColors = { I: '#ff4d4f', II: '#ff9f43', III: '#f3d34a', IV: '#27c9a5' }
      showPointInfoPopup({
        title: buildingRiskPopup?.title || icePopup?.title || (isPredictedDujiang
          ? (props.dis_name || props.basin_code || props.sample_id || '预测堵江点')
          : isGlacialLake
            ? `冰湖 ${props.GL_ID || ''}`.trim()
            : layerDisplayName),
        badge: buildingRiskPopup?.badge || icePopup?.badge || riskLevelMeta?.label ||
          (isPredictedDujiang ? '预测堵江点' : isGlacialLake ? '冰湖编目' : (props.GRAY_INDEX !== undefined ? '栅格像元' : (riskConfig ? '风险源要素' : '图层要素'))),
        badgeColor: buildingRiskPopup?.badgeColor || icePopup?.badgeColor || riskLevelMeta?.color ||
          (isPredictedDujiang
            ? (gradeColors[props.haz_lvl] || '#38e1ff')
            : isGlacialLake ? '#36d6e7' : ''),
        rows,
        images,
        hint: buildingRiskPopup?.hint || icePopup?.hint || (images.length
          ? '点击概念图可查看高清原图。'
          : isGlacialLake
            ? '数据来源：2023年藏东南地区冰湖编目（GCE-Net 解译）'
            : (props.GRAY_INDEX !== undefined ? '该图层为栅格数据，弹窗展示当前点击位置的像元值。' : '')),
      })
      return
    }
    if (performance.now() < gullyDamPopupGuardUntil) return
    closeDujiangImagePopup()
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
}

// 点位点击：历史堵江点（带现场图片）与历史未堵江点共用同一套弹窗样式
const handleDujiangClick = movement => {
  if (isMapPickBlocked()) return
  if (performance.now() < gullyDamPopupGuardUntil) return
  if (gullyDamResultManager.containsPosition(movement.position)) return
  if (iceRockRiskLayerManager.containsPosition(movement.position)) return
  const picked = viewer.value.scene.pick(movement.position)
  const entity = Cesium.defined(picked) && picked.id ? picked.id : null
  // 冰川 / 水系使用自己的详情卡片，不能被历史点位处理器关闭
  if (entity?.riverTag || entity?.glacierTag || entity?.riskSourcePointTag || entity?.riskSourceLineTag || entity?.iceRockRiskTag || entity?.gullyDamTag || entity?.suscResultTag) return
  // 点到地图空白处（或其它非堵江点要素）时，关闭历史堵江点信息弹窗
  if (!entity || (!entity.dujiangTag && !entity.noDujiangTag)) {
    closeDujiangImagePopup()
    return
  }
  const props = entity.pointProps || {}
  const rows = Object.entries(props)
  if (entity.dujiangTag) {
    const name = entity.name || ''
    const short = (name.match(/[（(]([^（）()]+)[）)]/) || [])[1] // 如「卡贡弄巴（古乡沟）」→「古乡沟」
    // 依次尝试：别名 → 全名 → 括号内简称 → 新编号
    const images = buildDujiangPhotos([
      DUJIANG_PHOTO_ALIAS[name],
      name,
      short,
      props.新编号,
    ])
    showPointInfoPopup({
      title: name || '历史堵江点',
      badge: '堵江点',
      rows,
      images,
      hint: '点击照片可查看原始大图。',
    })
  } else if (entity.noDujiangTag) {
    showPointInfoPopup({
      title: entity.name || '历史未堵江点',
      badge: '未堵江点',
      rows,
    })
  }
  // 关闭 Cesium 默认 InfoBox（右上角白框）：详情只用平台卡片展示
  viewer.value.selectedEntity = undefined
}

/** 点位点击处理器只创建一次（历史堵江点/未堵江点共用） */
const ensurePointClickHandler = () => {
  if (dujiangClickHandler.value) return
  dujiangClickHandler.value = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)
  dujiangClickHandler.value.setInputAction(
    handleDujiangClick,
    Cesium.ScreenSpaceEventType.LEFT_CLICK,
  )
}

//添加历史堵江点（Cesium Entity 悬浮图标）
const addLayer_623 = () => {
  axios.get(DUJIANG_DATA_URL).then(res => {
    const features = res.data.features
    console.log(`[历史堵江点] 加载 ${features.length} 个点`)

    // 相机范围由点位数据自身决定
    let bbox = null
    const extend = (lon, lat) => {
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
      bbox = bbox
        ? [Math.min(bbox[0], lon), Math.min(bbox[1], lat), Math.max(bbox[2], lon), Math.max(bbox[3], lat)]
        : [lon, lat, lon, lat]
    }

    features.forEach(feature => {
      const [lon, lat] = feature.geometry.coordinates
      const props = feature.properties
      extend(lon, lat)

      const entity = viewer.value.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
        name: props.名称 || props.新编号 || '',
        billboard: {
          image: '/ng/yellow_pin.png',
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          width: 24,
          height: 32,
        },
      })
      entity.dujiangTag = true
      entity.pointProps = props          // 供统一点位弹窗展示
    })

    ensurePointClickHandler()
    if (bbox) {
      flyToResultRect(Cesium.Rectangle.fromDegrees(bbox[0], bbox[1], bbox[2], bbox[3]), 3000, 1.5)
    }
    ElMessage.success('历史堵江点加载完成')
  }).catch(error => {
    console.error('加载历史堵江点失败:', error)
    ElMessage.error(`加载历史堵江点失败: ${error.message || error}`)
  })
}

//移除历史堵江点
const removeLayer_623 = () => {
  // 移除图片弹窗
  closeDujiangImagePopup()
  // 移除点击事件处理器
  if (dujiangClickHandler.value) {
    dujiangClickHandler.value.destroy()
    dujiangClickHandler.value = null
  }
  // 移除实体
  const entities = viewer.value.entities.values
  for (let i = entities.length - 1; i >= 0; i--) {
    if (entities[i].dujiangTag) {
      viewer.value.entities.remove(entities[i])
    }
  }
  ElMessage.success('历史堵江点已移除')
}

//添加滑坡人口脆弱性数据（GeoServer WMS）
const addLayer_HP_pop_Vulnerability = () => {
  try {
    const provider = createWmsProvider(HP_pop_Vulnerability, false)

    const layers = viewer.value.scene.imageryLayers
    const addedLayer = layers.addImageryProvider(provider)
    addedLayer.HP_pop_VulnerabilityTag = true

    focusGeoServerWmsLayerIfEnabled(HP_pop_Vulnerability, 3000, 1.5)
    ElMessage.success('滑坡人口脆弱性数据加载完成')
  } catch (error) {
    console.error('滑坡人口脆弱性数据失败:', error)
    ElMessage.error(`滑坡人口脆弱性数据失败: ${error.message || error}`)
  }
}

//移除滑坡人口脆弱性数据
const removeLayer_HP_pop_Vulnerability = () => {
  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.HP_pop_VulnerabilityTag) {
      imageryLayers.remove(layer)
      break
    }
  }
  ElMessage.success('滑坡人口脆弱性数据已移除')
}

//添加泥石流人口脆弱性数据（GeoServer WMS）
const addLayer_NSL_pop_Vulnerability = () => {
  try {
    const provider = createWmsProvider(NSL_pop_Vulnerability, false)

    const layers = viewer.value.scene.imageryLayers
    const addedLayer = layers.addImageryProvider(provider)
    addedLayer.NSL_pop_VulnerabilityTag = true

    focusGeoServerWmsLayerIfEnabled(NSL_pop_Vulnerability, 3000, 1.5)
    ElMessage.success('泥石流人口脆弱性数据加载完成')
  } catch (error) {
    console.error('泥石流人口脆弱性数据失败:', error)
    ElMessage.error(`泥石流人口脆弱性数据失败: ${error.message || error}`)
  }
}

//移除泥石流人口脆弱性数据
const removeLayer_NSL_pop_Vulnerability = () => {
  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.NSL_pop_VulnerabilityTag) {
      imageryLayers.remove(layer)
      break
    }
  }
  ElMessage.success('泥石流人口脆弱性数据已移除')
}

//添加山洪人口脆弱性数据（GeoServer WMS）
const addLayer_SH_pop_Vulnerability = () => {
  try {
    const provider = createWmsProvider(SH_pop_Vulnerability, false)

    const layers = viewer.value.scene.imageryLayers
    const addedLayer = layers.addImageryProvider(provider)
    addedLayer.SH_pop_VulnerabilityTag = true

    focusGeoServerWmsLayerIfEnabled(SH_pop_Vulnerability, 3000, 1.5)
    ElMessage.success('山洪人口脆弱性数据加载完成')
  } catch (error) {
    console.error('山洪人口脆弱性数据失败:', error)
    ElMessage.error(`山洪人口脆弱性数据失败: ${error.message || error}`)
  }
}

const removeLayer_SH_pop_Vulnerability = () => {
  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.SH_pop_VulnerabilityTag) {
      imageryLayers.remove(layer)
      break
    }
  }
  ElMessage.success('山洪人口脆弱性数据已移除')
}

//添加滑坡危险性数据（GeoServer WMS）
const addLayer_HP_Danger = () => {
  try {
    const provider = createWmsProvider(HP_Danger, false)

    const layers = viewer.value.scene.imageryLayers
    const addedLayer = layers.addImageryProvider(provider)
    addedLayer.HP_DangerTag = true

    focusGeoServerWmsLayerIfEnabled(HP_Danger, 3000, 1.5)
    ElMessage.success('滑坡危险性数据加载完成')
  } catch (error) {
    console.error('滑坡危险性数据失败:', error)
    ElMessage.error(`滑坡危险性数据失败: ${error.message || error}`)
  }
}

const removeLayer_HP_Danger = () => {
  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.HP_DangerTag) {
      imageryLayers.remove(layer)
      break
    }
  }
  ElMessage.success('滑坡危险性数据已移除')
}

//添加泥石流危险性数据（GeoServer WMS）
const addLayer_NSL_Danger = () => {
  try {
    const provider = createWmsProvider(NSL_Danger, false)

    const layers = viewer.value.scene.imageryLayers
    const addedLayer = layers.addImageryProvider(provider)
    addedLayer.NSL_DangerTag = true

    focusGeoServerWmsLayerIfEnabled(NSL_Danger, 3000, 1.5)
    ElMessage.success('泥石流危险性数据加载完成')
  } catch (error) {
    console.error('泥石流危险性数据失败:', error)
    ElMessage.error(`泥石流危险性数据失败: ${error.message || error}`)
  }
}

const removeLayer_NSL_Danger = () => {
  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.NSL_DangerTag) {
      imageryLayers.remove(layer)
      break
    }
  }
  ElMessage.success('泥石流危险性数据已移除')
}

//添加山洪危险性数据（GeoServer WMS）
const addLayer_SH_Danger = () => {
  try {
    const provider = createWmsProvider(SH_Danger, false)

    const layers = viewer.value.scene.imageryLayers
    const addedLayer = layers.addImageryProvider(provider)
    addedLayer.SH_DangerTag = true

    focusGeoServerWmsLayerIfEnabled(SH_Danger, 3000, 1.5)
    ElMessage.success('山洪危险性数据加载完成')
  } catch (error) {
    console.error('山洪危险性数据失败:', error)
    ElMessage.error(`山洪危险性数据失败: ${error.message || error}`)
  }
}

const removeLayer_SH_Danger = () => {
  const imageryLayers = viewer.value.scene.imageryLayers
  for (let i = imageryLayers.length - 1; i >= 0; i--) {
    const layer = imageryLayers.get(i)
    if (layer.SH_DangerTag) {
      imageryLayers.remove(layer)
      break
    }
  }
  ElMessage.success('山洪危险性数据已移除')
}

// ========== 73 承载体分布 ==========
const addLayer_domestic_build = () => {
  try {
    const provider = createWmsProvider(domestic_build, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.domestic_buildTag = true
    focusGeoServerWmsLayerIfEnabled(domestic_build, 3000, 1.5)
    ElMessage.success('建筑物提取加载完成')
  } catch (error) { console.error('建筑物提取失败:', error); ElMessage.error(`建筑物提取失败: ${error.message || error}`) }
}
const removeLayer_domestic_build = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).domestic_buildTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('建筑物提取已移除')
}

const addLayer_linzhi_pop = () => {
  try {
    const provider = createWmsProvider(linzhi_pop, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.linzhi_popTag = true
    showPopulationLegend()
    focusGeoServerWmsLayerIfEnabled(linzhi_pop, 3000, 1.5)
    ElMessage.success('人口提取加载完成')
  } catch (error) { console.error('人口提取失败:', error); ElMessage.error(`人口提取失败: ${error.message || error}`) }
}
const removeLayer_linzhi_pop = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).linzhi_popTag) { layers.remove(layers.get(i)); break } }
  removePopulationLegend()
  ElMessage.success('人口提取已移除')
}

const addLayer_motuo_traffic = () => {
  try {
    const provider = createWmsProvider(motuo_traffic, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.motuo_trafficTag = true
    focusGeoServerWmsLayerIfEnabled(motuo_traffic, 3000, 1.5)
    ElMessage.success('交通流量预测加载完成')
  } catch (error) { console.error('交通流量预测失败:', error); ElMessage.error(`交通流量预测失败: ${error.message || error}`) }
}
const removeLayer_motuo_traffic = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).motuo_trafficTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('交通流量预测已移除')
}

// ========== 74 建筑物风险评估 ==========
const addLayer_build_one = () => {
  try {
    const provider = createWmsProvider(build_one, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.build_oneTag = true
    focusGeoServerWmsLayerIfEnabled(build_one, 3000, 1.5)
    ElMessage.success('1层建筑物脆弱性加载完成')
  } catch (error) { console.error('1层建筑物脆弱性失败:', error); ElMessage.error(`1层建筑物脆弱性失败: ${error.message || error}`) }
}
const removeLayer_build_one = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).build_oneTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('1层建筑物脆弱性已移除')
}

const addLayer_build_two = () => {
  try {
    const provider = createWmsProvider(build_two, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.build_twoTag = true
    focusGeoServerWmsLayerIfEnabled(build_two, 3000, 1.5)
    ElMessage.success('2层建筑物脆弱性加载完成')
  } catch (error) { console.error('2层建筑物脆弱性失败:', error); ElMessage.error(`2层建筑物脆弱性失败: ${error.message || error}`) }
}
const removeLayer_build_two = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).build_twoTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('2层建筑物脆弱性已移除')
}

const addLayer_build_three = () => {
  try {
    const provider = createWmsProvider(build_three, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.build_threeTag = true
    focusGeoServerWmsLayerIfEnabled(build_three, 3000, 1.5)
    ElMessage.success('3层建筑物脆弱性加载完成')
  } catch (error) { console.error('3层建筑物脆弱性失败:', error); ElMessage.error(`3层建筑物脆弱性失败: ${error.message || error}`) }
}
const removeLayer_build_three = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).build_threeTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('3层建筑物脆弱性已移除')
}

const addLayer_build_masonry = () => {
  try {
    const provider = createWmsProvider(build_masonry, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.build_masonryTag = true
    focusGeoServerWmsLayerIfEnabled(build_masonry, 3000, 1.5)
    ElMessage.success('砌体建筑物脆弱性加载完成')
  } catch (error) { console.error('砌体建筑物脆弱性失败:', error); ElMessage.error(`砌体建筑物脆弱性失败: ${error.message || error}`) }
}
const removeLayer_build_masonry = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).build_masonryTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('砌体建筑物脆弱性已移除')
}

const addLayer_building_risk = () => {
  try {
    const provider = createWmsProvider(building_risk, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.building_riskTag = true
    focusGeoServerWmsLayerIfEnabled(building_risk, 3000, 1.5)
    ElMessage.success('总体建筑物脆弱性加载完成')
  } catch (error) { console.error('总体建筑物脆弱性失败:', error); ElMessage.error(`总体建筑物脆弱性失败: ${error.message || error}`) }
}
const removeLayer_building_risk = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).building_riskTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('总体建筑物脆弱性已移除')
}

// ========== 75 道路风险评估 ==========
const addLayer_roadrisk_h = () => {
  try {
    const provider = createWmsProvider(roadrisk_h, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.roadrisk_hTag = true
    focusGeoServerWmsLayerIfEnabled(roadrisk_h, 3000, 1.5)
    ElMessage.success('高等级道路加载完成')
  } catch (error) { console.error('高等级道路失败:', error); ElMessage.error(`高等级道路失败: ${error.message || error}`) }
}
const removeLayer_roadrisk_h = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).roadrisk_hTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('高等级道路已移除')
}

const addLayer_roadrisk_m = () => {
  try {
    const provider = createWmsProvider(roadrisk_m, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.roadrisk_mTag = true
    focusGeoServerWmsLayerIfEnabled(roadrisk_m, 3000, 1.5)
    ElMessage.success('次等级道路加载完成')
  } catch (error) { console.error('次等级道路失败:', error); ElMessage.error(`次等级道路失败: ${error.message || error}`) }
}
const removeLayer_roadrisk_m = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).roadrisk_mTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('次等级道路已移除')
}

const addLayer_roadrisk_s = () => {
  try {
    const provider = createWmsProvider(roadrisk_s, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.roadrisk_sTag = true
    focusGeoServerWmsLayerIfEnabled(roadrisk_s, 3000, 1.5)
    ElMessage.success('简单道路加载完成')
  } catch (error) { console.error('简单道路失败:', error); ElMessage.error(`简单道路失败: ${error.message || error}`) }
}
const removeLayer_roadrisk_s = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).roadrisk_sTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('简单道路已移除')
}

const addLayer_road_risk = () => {
  try {
    const provider = createWmsProvider(road_risk, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.road_riskTag = true
    focusGeoServerWmsLayerIfEnabled(road_risk, 3000, 1.5)
    ElMessage.success('总体道路加载完成')
  } catch (error) { console.error('总体道路失败:', error); ElMessage.error(`总体道路失败: ${error.message || error}`) }
}
const removeLayer_road_risk = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).road_riskTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('总体道路已移除')
}

// ========== 76 桥梁风险评估 ==========
const addLayer_bridge_d = () => {
  try {
    const provider = createWmsProvider(bridge_d, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.bridge_dTag = true
    focusGeoServerWmsLayerIfEnabled(bridge_d, 3000, 1.5)
    ElMessage.success('双柱式桥梁脆弱性加载完成')
  } catch (error) { console.error('双柱式桥梁脆弱性失败:', error); ElMessage.error(`双柱式桥梁脆弱性失败: ${error.message || error}`) }
}
const removeLayer_bridge_d = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).bridge_dTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('双柱式桥梁脆弱性已移除')
}

const addLayer_bridge_s = () => {
  try {
    const provider = createWmsProvider(bridge_s, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.bridge_sTag = true
    focusGeoServerWmsLayerIfEnabled(bridge_s, 3000, 1.5)
    ElMessage.success('单柱式桥梁脆弱性加载完成')
  } catch (error) { console.error('单柱式桥梁脆弱性失败:', error); ElMessage.error(`单柱式桥梁脆弱性失败: ${error.message || error}`) }
}
const removeLayer_bridge_s = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).bridge_sTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('单柱式桥梁脆弱性已移除')
}

const addLayer_bridge = () => {
  try {
    const provider = createWmsProvider(bridge, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.bridgeTag = true
    focusGeoServerWmsLayerIfEnabled(bridge, 3000, 1.5)
    ElMessage.success('总体桥梁脆弱性加载完成')
  } catch (error) { console.error('总体桥梁脆弱性失败:', error); ElMessage.error(`总体桥梁脆弱性失败: ${error.message || error}`) }
}
const removeLayer_bridge = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).bridgeTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('总体桥梁脆弱性已移除')
}

// ========== 77 人口风险评估 ==========
const addLayer_pop_risk = () => {
  try {
    const provider = createWmsProvider(pop_risk, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.pop_riskTag = true
    focusGeoServerWmsLayerIfEnabled(pop_risk, 3000, 1.5)
    ElMessage.success('人口风险评估加载完成')
  } catch (error) { console.error('人口风险评估失败:', error); ElMessage.error(`人口风险评估失败: ${error.message || error}`) }
}
const removeLayer_pop_risk = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).pop_riskTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('人口风险评估已移除')
}

// ========== 78 危险性评估 ==========
const addLayer_linzi_hazard = () => {
  try {
    const provider = createWmsProvider(linzi_hazard, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.linzi_hazardTag = true
    focusGeoServerWmsLayerIfEnabled(linzi_hazard, 3000, 1.5)
    ElMessage.success('区域危险性评估加载完成')
  } catch (error) { console.error('区域危险性评估失败:', error); ElMessage.error(`区域危险性评估失败: ${error.message || error}`) }
}
const removeLayer_linzi_hazard = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).linzi_hazardTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('区域危险性评估已移除')
}

const addLayer_yigong_hazard = () => {
  try {
    const provider = createWmsProvider(yigong_hazard, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.yigong_hazardTag = true
    focusGeoServerWmsLayerIfEnabled(yigong_hazard, 3000, 1.5)
    ElMessage.success('点危险性评估加载完成')
  } catch (error) { console.error('点危险性评估失败:', error); ElMessage.error(`点危险性评估失败: ${error.message || error}`) }
}
const removeLayer_yigong_hazard = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) { if (layers.get(i).yigong_hazardTag) { layers.remove(layers.get(i)); break } }
  ElMessage.success('点危险性评估已移除')
}

// ========== 本底数据解析：人口风险评估结果 ==========
const addLayer_linzhi_population_risk_result = () => {
  try {
    const provider = createWmsProvider(linzhi_population_risk_result, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.linzhi_population_risk_resultTag = true
    focusGeoServerWmsLayerIfEnabled(linzhi_population_risk_result, 3000, 1.5)
    ElMessage.success('人口风险评估结果加载完成')
  } catch (error) {
    console.error('人口风险评估结果失败:', error)
    ElMessage.error(`人口风险评估结果失败: ${error.message || error}`)
  }
}
const removeLayer_linzhi_population_risk_result = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) {
    if (layers.get(i).linzhi_population_risk_resultTag) {
      layers.remove(layers.get(i))
      break
    }
  }
  ElMessage.success('人口风险评估结果已移除')
}

// ========== 本底数据解析：危险性评估结果 ==========
const addLayer_linzhi_hazard_assessment_result = () => {
  try {
    const provider = createWmsProvider(linzhi_hazard_assessment_result, false)
    const addedLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
    addedLayer.linzhi_hazard_assessment_resultTag = true
    focusGeoServerWmsLayerIfEnabled(linzhi_hazard_assessment_result, 3000, 1.5)
    ElMessage.success('危险性评估结果加载完成')
  } catch (error) {
    console.error('危险性评估结果失败:', error)
    ElMessage.error(`危险性评估结果失败: ${error.message || error}`)
  }
}
const removeLayer_linzhi_hazard_assessment_result = () => {
  const layers = viewer.value.scene.imageryLayers
  for (let i = layers.length - 1; i >= 0; i--) {
    if (layers.get(i).linzhi_hazard_assessment_resultTag) {
      layers.remove(layers.get(i))
      break
    }
  }
  ElMessage.success('危险性评估结果已移除')
}

//加载气象站（仅林芝市）
// [旧逻辑保留] 原实现渲染全部站点（全国）；现按需求仅渲染林芝市站点，
// 如需恢复全国渲染：删除下方 LINZHI_COUNTY_NAMES 判断即可（其余逻辑未变）。
const LINZHI_COUNTY_NAMES = [
  '林芝县',
  '林芝市',
  '巴宜区',
  '工布江达县',
  '米林县',
  '米林市',
  '墨脱县',
  '波密县',
  '察隅县',
  '朗县',
]
const addLayer_weatherstation = () => {
  // [新增] 接口仅返回林芝市站点；下方白名单过滤保留作兜底
  axios.get('/node/weatherstation?scope=linzhi').then(res => {
    const stations = res.data
    // 1. 创建数据源
    const stationDataSource = new Cesium.CustomDataSource('weatherStations')
    viewer.value.dataSources.add(stationDataSource)
    // 2. 处理每个气象站（仅保留林芝市站点）
    stations.forEach(station => {
      // [旧逻辑保留] 原来此处直接渲染全部站点；现仅保留林芝市站点
      if (!LINZHI_COUNTY_NAMES.includes(String(station.COUNTYNAME || '').trim())) return
      // 解析几何坐标（WKB Point），失败时回退使用 LON/LAT 字段
      let lon = parseFloat(station.LON)
      let lat = parseFloat(station.LAT)
      try {
        const geom = parseWKB(station.geom)
        if (geom?.type === 'Point' && Array.isArray(geom.coordinates)) {
          lon = geom.coordinates[0]
          lat = geom.coordinates[1]
        }
      } catch (e) {
        // geom 解析失败时保持使用 LON/LAT
      }
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
      // 创建实体（properties 供点击弹窗展示，字段与数据表一致）
      stationDataSource.entities.add({
        name: station.NAME,
        // [新增] 标记为气象站点实体，供点击处理精确判定，避免影响其它实体
        isWeatherStation: true,
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
        properties: {
          SID: station.SID,
          ID: station.ID,
          NAME: station.NAME,
          COUNTYNAME: station.COUNTYNAME,
          HEIGHT: station.HEIGHT,
          TIMES: station.TIMES,
          RAIN: station.RAIN,
          SUN: station.SUN,
          TEMPE: station.TEMPE,
          TYPES: station.TYPES,
          COMMENT: station.COMMENT,
        },
        // [统一样式] 与「历史堵江点/历史未堵江点/地震动设备」同款图钉
        billboard: {
          image: '/CS/img/positionBlue.png',
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          width: 32,
          height: 32,
        },
        label: {
          text: station.NAME,
          font: '12px sans-serif',
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          outlineWidth: 2,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -10),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        },
      })
    })

    // 相机飞到林芝市范围（[旧逻辑保留] 原为全国视角 109.54/32.90/10000000，恢复全国渲染时可改回）
    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(95.9, 29.3, 450000),
      //相机的姿态
      orientation: {
        heading: Cesium.Math.toRadians(0), //朝向
        pitch: Cesium.Math.toRadians(-90), //俯仰
        roll: 0.0, //滚转
      },
    })
  })

  // 3. 添加点击事件（setInputAction 返回 undefined，不能链式 .catch）
  const layerwsClickHandler = new Cesium.ScreenSpaceEventHandler(
    viewer.value.scene.canvas,
  )
  try {
    layerwsClickHandler.setInputAction(
      handleLayerwsClick,
      Cesium.ScreenSpaceEventType.LEFT_CLICK,
    )
  } catch (error) {
    console.error('注册气象站点击事件失败:', error)
  }
}
const handleLayerwsClick = async event => {
  if (isMapPickBlocked()) return
  // 获取点击位置
  const pickedFeature = viewer.value.scene.pick(event.position)
  if (!pickedFeature || !pickedFeature.id) return
  const entity = pickedFeature.id
  // [新增] 只处理气象站点实体，其它实体点击不受本逻辑影响
  if (!entity.isWeatherStation) return
  const currentTime = viewer.value.clock.currentTime
  // 从实体 properties 读取字段（旧代码字段名与数据源不一致，此处已修正）
  const getProp = key => {
    const value = entity.properties?.[key]?.getValue?.(currentTime)
    return value === undefined || value === null || value === '' ? '无数据' : value
  }
  const stationName = getProp('NAME')
  const stationId = getProp('ID') === '无数据' ? '' : String(getProp('ID'))

  // [旧逻辑保留] 原实现点击气象站会弹出右下角“实时气象数据”小卡片，
  // 现需求：所有气象站点均不再显示该卡片，仅保留“近 7 天气象数据”弹窗。
  // 如需恢复该卡片：取消下面整段块注释，并恢复 dialogs.value = new Dialog(opts) 即可。
  /*
  const fmtValue = (v, unit) =>
    v === null || v === undefined ? '无数据' : `${v}${unit}`
  // 实时气象弹窗：按需求只保留 时间/站点名称/温度/风速/湿度/降水
  let realtimeItems = [
    { name: '时间', value: '无数据' },
    { name: '站点名称', value: stationName },
  ]
  if (stationId) {
    try {
      const resp = await axios.get('/node/weather/realtime', {
        params: { station: stationId },
      })
      if (resp.data?.found) {
        const ob = resp.data.observation
        realtimeItems = [
          { name: '时间', value: ob.obs_time_display || '无数据' },
          { name: '站点名称', value: stationName },
          { name: '温度', value: fmtValue(ob.temperature_c, '℃') },
          { name: '风速', value: fmtValue(ob.wind_speed_ms, 'm/s') },
          { name: '湿度', value: fmtValue(ob.humidity_pct, '%') },
          { name: '降水', value: fmtValue(ob.precipitation_mm, 'mm') },
        ]
      } else {
        realtimeItems = [
          { name: '时间', value: '暂无数据（等待采集器运行）' },
          { name: '站点名称', value: stationName },
        ]
      }
    } catch (error) {
      console.error('获取实时气象数据失败:', error)
      realtimeItems = [
        { name: '时间', value: '获取失败' },
        { name: '站点名称', value: stationName },
      ]
    }
  }

  const opts = {
    viewer,
    position: {
      _value:
        entity.position?.getValue?.(currentTime) ??
        pickedFeature.primitive?.position,
    },
    title: stationName,
    content: realtimeItems,
  }
  */

  // [新增] 关闭可能已打开的站点小卡片（旧逻辑保留，避免残留）
  if (dialogs.value) {
    dialogs.value.windowClose()
    dialogs.value = null
  }

  // [新增] 关闭 Cesium 默认 InfoBox：点击气象站点不再弹出右上角信息框
  viewer.value.selectedEntity = undefined

  // 近 7 天气象数据表格弹窗（保留，3 小时间隔聚合）
  openWeatherTable(stationId, stationName)
}

// 近 7 天气象数据表格弹窗（3 小时间隔聚合，数据来自采集器的 /weather/history）
const openWeatherTable = async (stationId, stationName) => {
  weatherTableTitle.value = `${stationName} · 近 7 天气象数据（3 小时间隔）`
  weatherTableRows.value = []
  weatherTableVisible.value = true
  if (!stationId) {
    renderWeatherChart()
    return
  }
  weatherTableLoading.value = true
  try {
    const resp = await axios.get('/node/weather/history', {
      params: { station: stationId, days: 7 },
    })
    weatherTableRows.value = resp.data?.rows || []
  } catch (error) {
    console.error('获取近 7 天气象数据失败:', error)
    weatherTableRows.value = []
  } finally {
    weatherTableLoading.value = false
  }
  await renderWeatherChart()
}

// [新增] 近 7 天气象趋势折线图：温度、湿度、风速、降水各使用独立纵轴
const renderWeatherChart = async () => {
  await nextTick()
  if (!weatherChartRef.value) {
    // el-dialog 首次打开有过渡动画，容器可能稍晚挂载
    await new Promise(resolve => setTimeout(resolve, 150))
  }
  const el = weatherChartRef.value
  if (!el) return
  if (!weatherChartInstance) {
    weatherChartInstance = echarts.init(el)
  }
  const rows = weatherTableRows.value || []
  const num = v => (v === null || v === undefined || v === '' ? null : Number(v))
  const option = {
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: '#e8f1fb' } },
    grid: { left: 88, right: 88, top: 48, bottom: 30 },
    xAxis: {
      type: 'category',
      data: rows.map(r => r.time_label),
      boundaryGap: false,
      axisLabel: { color: '#a9bed4' },
      axisLine: { lineStyle: { color: '#3c4f66' } },
    },
    yAxis: [
      {
        type: 'value',
        name: '温度(℃)',
        position: 'left',
        offset: 0,
        nameTextStyle: { color: '#a9bed4' },
        axisLabel: { color: '#a9bed4' },
        splitLine: { lineStyle: { color: 'rgba(120,150,180,0.18)' } },
      },
      {
        type: 'value',
        name: '风速(m/s)',
        position: 'left',
        offset: 44,
        nameTextStyle: { color: '#a9bed4' },
        axisLabel: { color: '#a9bed4' },
        splitLine: { show: false },
      },
      {
        type: 'value',
        name: '湿度(%)',
        position: 'right',
        offset: 0,
        nameTextStyle: { color: '#a9bed4' },
        axisLabel: { color: '#a9bed4' },
        splitLine: { show: false },
      },
      {
        type: 'value',
        name: '降水(mm)',
        position: 'right',
        offset: 44,
        nameTextStyle: { color: '#a9bed4' },
        axisLabel: { color: '#a9bed4' },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '温度(℃)',
        type: 'line',
        smooth: true,
        symbolSize: 4,
        data: rows.map(r => num(r.temperature_c)),
        itemStyle: { color: '#ffb454' },
      },
      {
        name: '湿度(%)',
        type: 'line',
        smooth: true,
        symbolSize: 4,
        yAxisIndex: 2,
        data: rows.map(r => num(r.humidity_pct)),
        itemStyle: { color: '#4fc3f7' },
      },
      {
        name: '风速(m/s)',
        type: 'line',
        smooth: true,
        symbolSize: 4,
        yAxisIndex: 1,
        data: rows.map(r => num(r.wind_speed_ms)),
        itemStyle: { color: '#a29bfe' },
      },
      {
        name: '降水(mm)',
        type: 'line',
        smooth: true,
        symbolSize: 4,
        yAxisIndex: 3,
        data: rows.map(r => num(r.precipitation_mm)),
        itemStyle: { color: '#5ee7a0' },
        areaStyle: { opacity: 0.08 },
      },
    ],
  }
  weatherChartInstance.setOption(option, true)
  weatherChartInstance.resize()
}

// [新增] 弹窗完全打开后再自适应一次尺寸
const onWeatherDialogOpened = () => {
  if (weatherChartInstance) weatherChartInstance.resize()
  const dialogEl = document.querySelector('.el-dialog.weather-history-dialog')
  if (dialogEl && window.ResizeObserver) {
    weatherDialogResizeObserver?.disconnect()
    weatherDialogResizeObserver = new ResizeObserver(() => {
      if (weatherChartInstance) weatherChartInstance.resize()
    })
    weatherDialogResizeObserver.observe(dialogEl)
  }
}
// 使用 utils/wkb.js 中的 parseWKB

// 使用 utils/wkb.js 中的 parseLineStringWKB / parseWKBMultiLineString

// 按气象站类型返回颜色
const getColorByType = type => {
  const colors = {
    基准站: Cesium.Color.RED,
    基本站: Cesium.Color.BLUE,
    一般站: Cesium.Color.GREEN,
    自动站: Cesium.Color.YELLOW,
    撤消: Cesium.Color.GRAY, // 原表中存在的历史台站状态
  }
  return colors[type] || Cesium.Color.WHITE
}

//移除气象站
const removeAllStations = () => {
  // 1. 获取数据源
  const dataSource = viewer.value.dataSources.getByName('weatherStations')[0]

  // 2. 移除数据源（会自动移除所有关联实体）
  if (dataSource) {
    viewer.value.dataSources.remove(dataSource)
  }
  // 3. 清空实体引用
  // stationEntities.value = {}
}
const rightClickHandler = ref(null)
// 初始化右键事件处理器
const initRightClickHandler = () => {
  rightClickHandler.value = new Cesium.ScreenSpaceEventHandler(
    viewer.value.scene.canvas,
  )

  // 右键点击事件
  rightClickHandler.value.setInputAction(movement => {
    const pickedObject = viewer.value.scene.pick(movement.position)
    if (pickedObject?.id) {
      const entity = pickedObject.id
      // 检查 _id 是否包含 'dev'（不区分大小写）
      if (entity._id?.toLowerCase().includes('dev')) {
        showPopup(entity)
      }
    }
  }, Cesium.ScreenSpaceEventType.RIGHT_CLICK)
}

const formatMonitorAxisTime = value => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value ?? '')
  return date.toLocaleTimeString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

// 更新 showPopup 函数
// 修改 showPopupWithDetection，直接操作 popup 元素
const showPopupWithDetection = async (
  entity,
  records,
  detected,
  resultArray,
) => {
  const position = entity.position.getValue(Cesium.JulianDate.now())
  const cartographic = Cesium.Cartographic.fromCartesian(position)
  const longitude = Cesium.Math.toDegrees(cartographic.longitude).toFixed(4)
  const latitude = Cesium.Math.toDegrees(cartographic.latitude).toFixed(4)

  // 设置弹出窗口位置
  popup.style.left = `${viewer.value.canvas.clientWidth / 2 + 100}px`
  popup.style.top = `${viewer.value.canvas.clientHeight / 2}px`
  popup.style.display = 'flex'

  // 更新弹出窗口内容，包含检测结果
  const status = detected ? '检测到泥石流风险！' : '未检测到泥石流'
  popup.innerHTML = `
    <p>经度: ${longitude} | 纬度: ${latitude}</p>
    <p>设备 ID: ${entity.properties.deviceid}</p>
    <p>检测结果: ${status}</p>
    <button id="showWaveformBtn">查看波形与检测点</button>
    <div id="chart" style="width: 480px; height: 360px;"></div>
  `

  // 添加按钮事件（显示波形）
  document.getElementById('showWaveformBtn').addEventListener('click', () => {
    showWaveform(records, resultArray)
  })

  // 初始化图表（复用原有逻辑）
  const chartDom = document.getElementById('chart')
  const myChart = echarts.init(chartDom)

  if (!records || records.length === 0) {
    myChart.setOption({ title: { text: '暂无数据' } })
    return
  }

  // 提取数据（假设字段为 channel_one_lp_x 等，如原有代码）
  const times = records.map(r => formatMonitorAxisTime(r.timestamp))
  const LpX = records.map(r => r.channel_one_lp_x || 0)
  const LpY = records.map(r => r.channel_one_lp_y || 0)
  const LpZ = records.map(r => r.channel_one_lp_z || 0)

  // 自动缩放 y 轴
  const allValues = [...LpX, ...LpY, ...LpZ]
  const min = Math.min(...allValues)
  const max = Math.max(...allValues)
  const padding = (max - min) * 0.15 || 0.001

  const option = {
    title: { text: `设备 ${entity.properties.deviceid} 地震动监测波形` },
    tooltip: { trigger: 'axis' },
    legend: {
      data: ['LpX', 'LpY', 'LpZ'],
      right: 10,
      selected: { LpX: true, LpY: false, LpZ: false },
    },
    xAxis: {
      type: 'category',
      data: times,
      name: '时间',
      nameTextStyle: { color: '#a9bed4' },
      axisLabel: { show: true, color: '#a9bed4', hideOverlap: true },
      axisLine: { lineStyle: { color: '#3c4f66' } },
    },
    yAxis: {
      type: 'value',
      name: '幅值',
      nameTextStyle: { color: '#a9bed4' },
      axisLabel: { color: '#a9bed4' },
      min: min - padding,
      max: max + padding,
      splitLine: { lineStyle: { color: 'rgba(120,150,180,0.18)' } },
    },
    grid: { left: 60, right: 30, top: 60, bottom: 30, containLabel: true },
    dataZoom: [
      {
        type: 'slider',
        xAxisIndex: 0,
        start: 0,
        end: times.length > 40 ? (40 / times.length) * 100 : 100,
      },
      { type: 'inside', xAxisIndex: 0 },
    ],
    series: [
      { name: 'LpX', type: 'line', data: LpX, symbol: 'circle', symbolSize: 5 },
      { name: 'LpY', type: 'line', data: LpY, symbol: 'circle', symbolSize: 5 },
      { name: 'LpZ', type: 'line', data: LpZ, symbol: 'circle', symbolSize: 5 },
    ],
  }

  myChart.setOption(option)
  myChart.on('legendSelectChanged', params => {
    const selected = params.selected
    const newSeries = []
    if (selected.LpX) newSeries.push({ name: 'LpX', type: 'line', data: LpX })
    if (selected.LpY) newSeries.push({ name: 'LpY', type: 'line', data: LpY })
    if (selected.LpZ) newSeries.push({ name: 'LpZ', type: 'line', data: LpZ })
    myChart.setOption({ series: newSeries })
  })
}

// 修改 showWaveform，标记检测点
const showWaveform = (records, resultArray) => {
  const chartDom = document.getElementById('chart')
  if (!chartDom) return

  const myChart = echarts.init(chartDom)
  const times = records.map(r => formatMonitorAxisTime(r.timestamp))
  const zData = records.map(r => r.channel_one_lp_z || 0) // 假设 Z 轴用于检测
  const markers = resultArray.map((val, idx) => (val === 1 ? zData[idx] : null))

  const option = {
    title: { text: '地震动波形与泥石流检测' },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: times,
      name: '时间',
      nameTextStyle: { color: '#a9bed4' },
      axisLabel: { color: '#a9bed4', hideOverlap: true },
      axisLine: { lineStyle: { color: '#3c4f66' } },
    },
    yAxis: {
      type: 'value',
      name: '幅值',
      nameTextStyle: { color: '#a9bed4' },
      axisLabel: { color: '#a9bed4' },
      splitLine: { lineStyle: { color: 'rgba(120,150,180,0.18)' } },
    },
    series: [
      { name: 'Z 轴', type: 'line', data: zData },
      {
        name: '检测点',
        type: 'scatter',
        data: markers,
        symbolSize: 8,
        color: 'red',
      },
    ],
  }
  myChart.setOption(option)
}

// `calculateDebrisFlow` 已提取到 `services/deviceService.js`

// [旧逻辑保留] 原实现依赖已停止服务的 /device/all、/device/latest（localhost:3001）
// 与数据库表 dzd_device_data 的历史数据（2025-11-08 的三个设备）。
// 现改由 TCPClient.java 输出的 wave_*.csv 驱动，函数体保留以备回退。
const addlayer_DZDdevice_legacy = async () => {
  try {
    const targetIds = [41109656, 41126040, 41158808]

    // ✅ 获取后端最新位置数据（这里假设接口返回所有记录）
    const allDevices = await fetchAllDevices()

    // 筛选目标设备的最新位置
    const devices = targetIds
      .map(id => {
        const records = allDevices.filter(d => d.deviceid === id)
        if (records.length === 0) return null
        // 按 timestamp 倒序排序，取最新记录
        records.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        return records[0]
      })
      .filter(Boolean)

    // ✅ 移除旧数据源，避免重复加载
    const old = viewer.value.dataSources._dataSources.find(
      d => d.guid === layer17_guid.value,
    )
    if (old) viewer.value.dataSources.remove(old)

    // ✅ 新建数据源
    layer17_guid.value = Cesium.createGuid()
    const dataSource = new Cesium.CustomDataSource('DZDdevice')
    dataSource.guid = layer17_guid.value
    viewer.value.dataSources.add(dataSource)

    // ✅ 添加实体点
    devices.forEach(device => {
      dataSource.entities.add({
        id: `dev_${device.deviceid}`,
        position: Cesium.Cartesian3.fromDegrees(
          device.gps_longitude,
          device.gps_latitude,
          device.gps_high || 0,
        ),
        billboard: {
          image: '/ng/yellow_pin.png',
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          width: 24,
          height: 32,
        },
        properties: {
          deviceid: device.deviceid,
        },
      })
    })

    // ✅ 飞行到设备区域
    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(102.093, 30.045, 5000),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-70),
      },
    })

    viewer.value.selectedEntityChanged.addEventListener(async entity => {
      if (entity && entity.id.startsWith('dev_')) {
        const deviceId = Number(entity.properties.deviceid)
        const records = (await fetchLatestRecords(deviceId)).reverse()

        // 提取地震动数据（假设使用 Z 轴；可改为 X/Y 或组合）
        const seismicData = records.map(r => r.channel_one_lp_z || 0) // 如果字段不同，调整

        // 运行泥石流检测
        const { detected, resultArray } = calculateDebrisFlow(seismicData)

        // 显示弹窗，包含检测结果
        showPopupWithDetection(entity, records, detected, resultArray)
      } else {
        hidePopup()
      }
    })

    // // ✅ 点击弹窗
    // viewer.value.selectedEntityChanged.addEventListener(async (entity) => {
    //   if (entity && entity.id.startsWith('dev_')) {
    //     const deviceId = Number(entity.properties.deviceid)
    //     // 获取该设备最新 100 条数据
    //     const res = await axios.get(`http://localhost:3001/device/latest/${deviceId}`)
    //     const records = res.data.reverse() // 反转为正序绘图
    //     showPopup(entity, records)
    //   } else {
    //     hidePopup()
    //   }
    // })
  } catch (err) {
    console.error('加载地震监测设备失败:', err)
  }
}

// ===== [新增] 地震动设备：与 TCPClient.java 的输出保持一致 =====
// TCPClient.java（backend/hd-mao_0322/src/main/java/com/tcp/client/TCPClient.java）：
//   · 采样率 250 Hz（SAMPLE_RATE=250，采样间隔 4ms）
//   · 每个文件最多 30000 点（tcp.wave.maxPointsPerFile）
//   · CSV 表头：Timestamp,Direction,Voltage_mV（早期样例为 Index,Voltage_mV）
//   · 设备 ID 默认 5200369（可在 src/node/dzd-devices.json 中维护）
// 平台侧链路：wave_*.csv → /dzd/status|files|wave → 波形展示
//                        → /dzd/predict → suanfa/dzd 的 Transformer1D 识别
const DZD_SAMPLE_RATE = 250

let dzdPickHandler = null
let dzdWaveChart = null
let dzdPanelRequestId = 0

// 渲染波形（X 轴为相对秒数，Y 轴为电压 mV，与 CSV 的 Voltage_mV 对应）
const renderDzdWaveChart = wave => {
  const dom = document.getElementById('chart')
  if (!dom || !wave) return null
  if (dzdWaveChart && dzdWaveChart.getDom() !== dom) {
    dzdWaveChart.dispose()
    dzdWaveChart = null
  }
  if (!dzdWaveChart) dzdWaveChart = echarts.init(dom)
  const start = Number(wave.startTime) || 0
  const x = (wave.time || []).map(t => ((Number(t) - start) / 1000).toFixed(2))
  const y = (wave.value || []).map(v => Number(v))
  dzdWaveChart.setOption(
    {
      tooltip: { trigger: 'axis' },
      grid: { left: 64, right: 24, top: 34, bottom: 46 },
      xAxis: {
        type: 'category',
        data: x,
        name: '时间(s)',
        nameTextStyle: { color: '#9fc6e6' },
        axisLabel: { show: true, color: '#9fc6e6', hideOverlap: true },
        axisLine: { lineStyle: { color: 'rgba(56,225,255,.45)' } },
      },
      yAxis: {
        type: 'value',
        name: '电压(mV)',
        nameTextStyle: { color: '#9fc6e6' },
        axisLabel: { color: '#9fc6e6' },
        splitLine: { lineStyle: { color: 'rgba(120,180,230,.15)' } },
      },
      dataZoom: [
        { type: 'slider', start: 0, end: 100 },
        { type: 'inside' },
      ],
      series: [
        {
          name: 'Voltage_mV',
          type: 'line',
          data: y,
          showSymbol: false,
          lineStyle: { width: 1 },
        },
      ],
    },
    true,
  )
  dzdWaveChart.resize()
  return dzdWaveChart
}

// 更新识别结果文案（Transformer1D 二分类 + Sigmoid 概率）
const updateDzdPredictText = result => {
  const el = document.getElementById('dzdPredictStatus')
  if (!el) return
  const probability = result?.probability
  if (probability === null || probability === undefined) {
    el.innerHTML = `<span style="color:#c0392b">识别失败：${
      result?.error || '无返回结果'
    }</span>`
    return
  }
  el.innerHTML = result.detected
    ? '<span style="color:#c0392b;font-weight:600">检测到泥石流风险</span>'
    : '<span style="color:#1e7a37">未检测到泥石流</span>'
}

// 打开地震动弹窗：波形 + 模型识别结果
const openDzdPanel = async entity => {
  const requestId = ++dzdPanelRequestId
  const device = entity?.dzdDevice || {}
  if (!popupPositioned) {
    popup.style.left = '24px'
    popup.style.top = '120px'
    popupPositioned = true
  }
  popup.style.display = 'flex'
  popup.innerHTML = `
    <div data-drag-handle style="display:flex;align-items:center;justify-content:space-between;cursor:move;user-select:none;font-weight:600;margin:-4px 0 8px;color:#0b2c4d;">
      <span>地震动监测设备</span>
      <span id="dzdCloseBtn" style="cursor:pointer;padding:0 4px;font-size:18px;line-height:1;">×</span>
    </div>
    <p><strong>设备：</strong>${device.name || device.deviceId || '-'}（ID ${
      device.deviceId || '-'
    }）</p>
    <p id="dzdPredictStatus">识别中…</p>
    <div id="chart" style="flex: 1; min-height: 220px; width: 100%;"></div>
  `
  const closeBtn = document.getElementById('dzdCloseBtn')
  if (closeBtn) closeBtn.addEventListener('click', hidePopup)

  try {
    const status = await fetchDzdStatus()
    if (requestId !== dzdPanelRequestId) return
    const waveFile = resolveDzdWaveFile(device, status)
    if (!waveFile) {
      updateDzdPredictText({ probability: null, error: '无波形文件' })
      return
    }
    const wave = await fetchDzdWave({ file: waveFile, max: 6000 })
    if (requestId !== dzdPanelRequestId) return
    renderDzdWaveChart(wave)
    const result = await predictDzd({ file: waveFile })
    if (requestId !== dzdPanelRequestId) return
    updateDzdPredictText(result)
  } catch (error) {
    if (requestId !== dzdPanelRequestId) return
    console.error('地震动波形加载失败:', error)
    const msg = error?.response?.data?.error || error.message
    updateDzdPredictText({ probability: null, error: msg })
  }
}

// 只注册一次的拾取器：仅响应本图层（isDzdDevice）的点击
const ensureDzdPickHandler = () => {
  const v = viewer.value
  if (dzdPickHandler || !v || !v.scene) return
  dzdPickHandler = new Cesium.ScreenSpaceEventHandler(v.scene.canvas)
  dzdPickHandler.setInputAction(async movement => {
    if (isMapPickBlocked()) return
    const picked = v.scene.pick(movement.position)
    if (!Cesium.defined(picked) || !picked.id || !picked.id.isDzdDevice) return
    // 关闭 Cesium 默认 InfoBox，只保留本模块弹窗
    viewer.value.selectedEntity = undefined
    await openDzdPanel(picked.id)
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
}

// 加载地震动设备：设备与坐标来自 src/node/dzd-devices.json，
// 波形与识别结果来自 TCPClient 的输出目录（/dzd/*）
const addlayer_DZDdevice = async () => {
  try {
    const status = await fetchDzdStatus()
    const devices = Array.isArray(status?.devices) ? status.devices : []
    if (!devices.length) {
      ElMessage({ message: '未配置地震动设备（src/node/dzd-devices.json）', type: 'warning' })
      return
    }

    const old = viewer.value.dataSources._dataSources.find(
      d => d.guid === layer17_guid.value,
    )
    if (old) viewer.value.dataSources.remove(old)

    layer17_guid.value = Cesium.createGuid()
    const dataSource = new Cesium.CustomDataSource('DZDdevice')
    dataSource.guid = layer17_guid.value
    viewer.value.dataSources.add(dataSource)

    devices.forEach(device => {
      const lng = Number(device.lng)
      const lat = Number(device.lat)
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) return
      dataSource.entities.add({
        id: `dzd_${device.deviceId}`,
        name: device.name || `地震动设备 ${device.deviceId}`,
        // [新增] 本图层标记，供拾取器精确识别
        isDzdDevice: true,
        dzdDevice: device,
        position: Cesium.Cartesian3.fromDegrees(lng, lat, Number(device.height) || 0),
        billboard: {
          // [修正] 旧源区图钉接口当前返回 500，改用站点图钉图标
          image: '/CS/img/positionBlue.png',
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          width: 32,
          height: 32,
        },
        label: {
          text: device.name || `设备 ${device.deviceId}`,
          font: '12px sans-serif',
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          outlineWidth: 2,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -34),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        },
      })
    })

    const cameraView = buildDzdCameraView(devices)
    if (cameraView) {
      // 竖直俯视并覆盖色东普、易贡两个设备片区
      viewer.value.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(
          cameraView.longitude,
          cameraView.latitude,
          cameraView.height,
        ),
        orientation: {
          heading: Cesium.Math.toRadians(0),
          pitch: Cesium.Math.toRadians(-90),
          roll: 0,
        },
      })
    }

    ensureDzdPickHandler()
    ElMessage({
      message: `地震动设备已加载（波形文件 ${status.fileCount} 个，采样率 ${
        status.sampleRate || DZD_SAMPLE_RATE
      } Hz）`,
      type: 'success',
    })
  } catch (err) {
    console.error('加载地震动设备失败:', err)
    ElMessage({
      message: '加载地震动设备失败：' + (err?.response?.data?.error || err.message),
      type: 'error',
    })
  }
}

const removeLayer_DZDdevice = () => {
  if (viewer.value?.dataSources) {
    removeLayerDZDdevice(viewer.value, layer17_guid)
  }
  dzdPanelRequestId += 1
  const nextState = disposeDzdDeviceOverlay({
    popup,
    chart: dzdWaveChart,
    pickHandler: dzdPickHandler,
  })
  dzdWaveChart = nextState.chart
  dzdPickHandler = nextState.pickHandler
}

let popupPositioned = false
let dzdPopupResizeObserver = null

function makeDraggable(el) {
  let startX = 0
  let startY = 0
  let startLeft = 0
  let startTop = 0
  let dragging = false

  el.addEventListener('mousedown', event => {
    if (event.button !== 0) return
    const handle = event.target?.closest?.('[data-drag-handle]')
    if (!handle) return

    const rect = el.getBoundingClientRect()
    startX = event.clientX
    startY = event.clientY
    startLeft = rect.left
    startTop = rect.top
    dragging = true

    const onMove = moveEvent => {
      if (!dragging) return
      const maxLeft = Math.max(0, window.innerWidth - el.offsetWidth)
      const maxTop = Math.max(0, window.innerHeight - el.offsetHeight)
      const left = Math.min(Math.max(0, startLeft + moveEvent.clientX - startX), maxLeft)
      const top = Math.min(Math.max(0, startTop + moveEvent.clientY - startY), maxTop)
      el.style.left = `${left}px`
      el.style.top = `${top}px`
      moveEvent.preventDefault()
    }

    const onUp = () => {
      dragging = false
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      document.body.style.userSelect = ''
    }

    document.body.style.userSelect = 'none'
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    event.preventDefault()
  })
}

const popup = document.createElement('div')
popup.style.position = 'fixed'
popup.style.boxSizing = 'border-box'
popup.style.display = 'none'
popup.style.flexDirection = 'column'
popup.style.width = '560px'
popup.style.height = '460px'
popup.style.minWidth = '420px'
popup.style.minHeight = '340px'
popup.style.resize = 'both'
popup.style.overflow = 'hidden'
popup.style.backgroundColor = 'white'
popup.style.border = '1px solid #ccc'
popup.style.padding = '10px'
popup.style.zIndex = '1000'
attachDzdDevicePopup(popup)
makeDraggable(popup)
if (window.ResizeObserver) {
  dzdPopupResizeObserver = new ResizeObserver(() => {
    if (dzdWaveChart) dzdWaveChart.resize()
  })
  dzdPopupResizeObserver.observe(popup)
}

const showPopup = async entity => {
  const position = entity.position.getValue(Cesium.JulianDate.now())
  const cartographic = Cesium.Cartographic.fromCartesian(position)
  const longitude = Cesium.Math.toDegrees(cartographic.longitude).toFixed(4)
  const latitude = Cesium.Math.toDegrees(cartographic.latitude).toFixed(4)

  // 设置弹出窗口位置
  popup.style.left = `${viewer.value.canvas.clientWidth / 2 + 100}px`
  popup.style.top = `${viewer.value.canvas.clientHeight / 2}px`
  popup.style.display = 'flex'

  // 更新弹出窗口内容（预留图表容器）
  popup.innerHTML = `
    <p>经度: ${longitude} | 纬度: ${latitude}</p>
    <div id="chart" style="width: 480px; height: 360px;"></div>
  `

  const chartDom = document.getElementById('chart')
  const myChart = echarts.init(chartDom)

  try {
    // ✅ 向后端请求该设备的最新 100 条记录
    const deviceId = entity.properties.deviceid
    const res = await axios.get(
      `/device/latest/${deviceId}`,
    )
    const records = res.data.reverse() // 最新 -> 时间正序

    if (!records || records.length === 0) {
      myChart.setOption({
        title: { text: '暂无数据' },
      })
      return
    }

    // ✅ 提取各通道数据
    const times = records.map(r => formatMonitorAxisTime(r.timestamp))
    const LpX = records.map(r => r.channel_one_lp_x)
    const LpY = records.map(r => r.channel_one_lp_y)
    const LpZ = records.map(r => r.channel_one_lp_z)

    // ✅ 自动缩放 y 轴范围
    const allValues = [...LpX, ...LpY, ...LpZ]
    const min = Math.min(...allValues)
    const max = Math.max(...allValues)
    const padding = (max - min) * 0.15 || 0.001

    // ✅ 配置折线图
    const option = {
      title: {
        text: `设备 ${deviceId} 地震动监测波形`,
      },
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        data: ['LpX', 'LpY', 'LpZ'],
        right: 10,
        selected: {
          LpX: true,
          LpY: false,
          LpZ: false,
        },
      },
      xAxis: {
        type: 'category',
        data: times,
        name: '时间',
        nameTextStyle: { color: '#a9bed4' },
        axisLabel: { show: true, color: '#a9bed4', hideOverlap: true },
        axisLine: { lineStyle: { color: '#3c4f66' } },
      },
      yAxis: {
        type: 'value',
        name: '幅值',
        nameTextStyle: { color: '#a9bed4' },
        axisLabel: { color: '#a9bed4' },
        min: min - padding,
        max: max + padding,
        splitLine: { lineStyle: { color: 'rgba(120,150,180,0.18)' } },
      },
      grid: {
        left: 60,
        right: 30,
        top: 60,
        bottom: 30,
        containLabel: true,
      },
      dataZoom: [
        {
          type: 'slider',
          xAxisIndex: 0,
          start: 0,
          end: times.length > 40 ? (40 / times.length) * 100 : 100,
        },
        { type: 'inside', xAxisIndex: 0 },
      ],
      series: [
        {
          name: 'LpX',
          type: 'line',
          data: LpX,
          symbol: 'circle',
          symbolSize: 5,
        },
        {
          name: 'LpY',
          type: 'line',
          data: LpY,
          symbol: 'circle',
          symbolSize: 5,
        },
        {
          name: 'LpZ',
          type: 'line',
          data: LpZ,
          symbol: 'circle',
          symbolSize: 5,
        },
      ],
    }

    // 初始化图表
    myChart.setOption(option)
    myChart.on('legendSelectChanged', params => {
      const selected = params.selected
      const newSeries = []
      if (selected.LpX) newSeries.push({ name: 'LpX', type: 'line', data: LpX })
      if (selected.LpY) newSeries.push({ name: 'LpY', type: 'line', data: LpY })
      if (selected.LpZ) newSeries.push({ name: 'LpZ', type: 'line', data: LpZ })
      myChart.setOption({ series: newSeries })
    })
  } catch (err) {
    console.error('获取设备数据失败:', err)
    myChart.setOption({ title: { text: '加载失败' } })
  }
}

// 隐藏弹出窗口

const hidePopup = () => {
  popup.style.display = 'none'
}

// 加载热力图
// const addLayer_3 = () => {
//   // 先移除之前的热力图
//   removeHeatmapLayer()
//   let list = []
//   for (let i = 0; i < 100; i++) {
//     list.push({
//       lnglat: [
//         95.13 + Math.random() * 0.5 * (Math.random() > 0.5 ? 1 : -1),
//         29.35 + Math.random() * 0.52 * (Math.random() > 0.5 ? 1 : -1),
//       ],
//       value: 1000 * Math.random(),
//     })
//   }
//   heatmapLayer.value = new Heatmap3d(viewer.value, {
//     list: list,
//     raduis: 15,
//     baseHeight: 3000,
//     primitiveType: 'TRNGLE',
//     gradient: {
//       '.3': 'blue',
//       '.5': 'green',
//       '.7': 'yellow',
//       '.95': 'red',
//     },
//   })
//   viewer.value.camera.flyTo({
//     destination: Cesium.Cartesian3.fromDegrees(95.0, 29.735, 4500),
//     //相机的姿态
//     orientation: {
//       heading: Cesium.Math.toRadians(0.0), //朝向
//       pitch: Cesium.Math.toRadians(-40), //俯仰
//       // pitch: Cesium.Math.toRadians(-90), //俯仰
//       roll: 0.0, //滚转
//     },
//   })
// }

//使用正则提取文件名
const extractString = filename => {
  // 使用正则表达式提取第一个 "_" 前的字符串
  const match = filename.match(/^([^_]+)_/) // 捕获从开头到第一个 "_" 的内容
  if (match && match[1]) {
    const firstPart = match[1] // 提取匹配的内容
    setTrigrsResultLegend(firstPart === 'dangerLevel')
    if (firstPart === 'redGradient') {
      redGradient.value = filename
    } else if (firstPart === 'gray') {
      gray.value = filename
    } else if (firstPart === 'rgb') {
      rgb.value = filename
    } else {
      // squareStore.openRisk
      dangerLevel.value = filename
    }
  }
}
//加载风险区划
const addLayer3 = (p1, p2, p3, p4, p5) => {
  // 定义四个顶点的经纬度
  // console.log(p1)
  leftlat.value = p1
  leftlong.value = p2
  rightlat.value = p3
  rightlong.value = p4

  extractString(p5)
  hd.value = p5

  var rectangle = Cesium.Rectangle.fromDegrees(p2, p1, p4, p3)
  // 指定图像的网络地址
  // var imgUrl = `http://localhost:8086/${p5}`

  var imgUrl = `/ng/${p5}`
  // 创建一个矩形实体，并将图像应用到该矩形上

  viewer.value.entities.add({
    rectangle: {
      coordinates: rectangle,
      material: new Cesium.ImageMaterialProperty({
        image: imgUrl,
        repeat: new Cesium.Cartesian2(1.0, 1.0), // 图像重复方式
      }),
    },
  })
  viewer.value.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(p2, p1 + 0.1, 50000),
  })
}
// const imageCache = new Set()
// const addLayer3 = (p1, p2, p3, p4, p5) => {
//   const imgUrl = `/ng/${p5}`
//   if (imageCache.has(imgUrl)) {
//     console.log('图像已加载过，跳过')
//     return
//   }
//   imageCache.add(imgUrl)
//   extractString(p5)
//   hd.value = p5
//   const img = new Image()
//   img.onload = () => {
//     const rectangle = Cesium.Rectangle.fromDegrees(p2, p1, p4, p3)
//     viewer.value.entities.add({
//       rectangle: {
//         coordinates: rectangle,
//         material: new Cesium.ImageMaterialProperty({
//           image: imgUrl,
//           repeat: new Cesium.Cartesian2(1.0, 1.0),
//         }),
//       },
//     })
//     viewer.value.camera.flyTo({
//       destination: Cesium.Cartesian3.fromDegrees(p2, p1 + 0.1, 50000),
//     })
//   }
//   img.onerror = () => {
//     console.error('图像加载失败:', imgUrl)
//     imageCache.delete(imgUrl) // 下次重新尝试加载
//   }

//   img.src = imgUrl
// }
/**
 * 读取 GeoJSON 实体属性：
 * 历史数据里同名字段出现过「带下划线前缀 / 不带前缀」两种写法，这里统一兜底；
 * 同时兼容 Cesium 的 ConstantProperty 包装（_value / getValue）。
 */
const readGeoJsonProp = (entity, ...keys) => {
  const bag = entity && entity._properties ? entity._properties : null
  if (!bag) return undefined
  const names = []
  keys.forEach(k => {
    const raw = String(k)
    names.push(raw, '_' + raw, raw.replace(/^_+/, ''))
  })
  for (const name of names) {
    const prop = bag[name]
    if (!prop) continue
    let v
    if (prop._value !== undefined) v = prop._value
    else if (typeof prop.getValue === 'function')
      v = prop.getValue(Cesium.JulianDate.now())
    if (v !== undefined && v !== null && v !== '') return v
  }
  return undefined
}

/** 属性值格式化：空值统一显示「—」，避免出现「无数据 m²」这类拼接 */
const fmtPropValue = (v, unit = '', digits) => {
  if (v === undefined || v === null || v === '') return '—'
  const n = Number(v)
  // 角度不需要空格（18°），其余带单位的数值统一用空格分隔
  const gap = unit === '°' ? '' : ' '
  if (Number.isFinite(n)) {
    const d = digits === undefined ? (Math.abs(n) >= 1000 ? 0 : 2) : digits
    const s = Number(n.toFixed(d)).toLocaleString('zh-CN')
    return unit ? s + gap + unit : s
  }
  return unit ? String(v) + gap + unit : String(v)
}

/** 历史灾害点规模角标配色：特大型红 / 大型橙 / 中型黄 / 小型绿 */
const legacyScaleColor = scale => {
  const s = String(scale || '')
  if (s.indexOf('特大') >= 0) return '#ff8787'
  if (s.indexOf('大型') >= 0) return '#ffc078'
  if (s.indexOf('中型') >= 0) return '#ffe066'
  if (s.indexOf('小型') >= 0) return '#8ce99a'
  return ''
}

const addLayer4 = () => {
  Cesium.GeoJsonDataSource.load('/ng/hpps2.geojson')
    .then(function (dataSource) {
      // 存储数据源引用以便后续操作
      // layer4DataSource = dataSource
      layer4_guid.value = Cesium.createGuid()
      dataSource.guid = layer4_guid.value

      // 添加数据源到视图
      viewer.value.dataSources.add(dataSource)

      // 统一设置实体样式：贴地图钉 + 就近缩放时显示名称（远看只留图钉，避免堆叠）
      const entities = dataSource.entities.values
      entities.forEach(entity => {
        entity.billboard = {
          image: '/ng/yellow_pin.png',
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          width: 24,
          height: 32,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        }
        const pointName = readGeoJsonProp(entity, '名称')
        if (pointName) {
          entity.label = {
            text: String(pointName),
            font: '12px sans-serif',
            fillColor: Cesium.Color.fromCssColorString('#bfe9ff'),
            outlineColor: Cesium.Color.fromCssColorString('#06233a'),
            outlineWidth: 3,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: Cesium.VerticalOrigin.TOP,
            pixelOffset: new Cesium.Cartesian2(0, 2),
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(
              0,
              80000,
            ),
          }
        }
      })

      // 缩放到数据范围
      viewer.value.zoomTo(dataSource)

      // 设置点击事件处理器
      const layer4ClickHandler = new Cesium.ScreenSpaceEventHandler(
        viewer.value.scene.canvas,
      )
      layer4ClickHandler.setInputAction(
        handleLayer4Click,
        Cesium.ScreenSpaceEventType.RIGHT_CLICK,
      )
      // 左键同样可打开详情卡片，与平台其它点位操作保持一致
      layer4ClickHandler.setInputAction(
        handleLayer4Click,
        Cesium.ScreenSpaceEventType.LEFT_CLICK,
      )
    })
    .catch(error => {
      console.error('加载GeoJSON失败:', error)
    })
}
// 点击事件处理函数：历史灾害点详情卡片（平台统一样式，居中显示）
const handleLayer4Click = movement => {
  if (isMapPickBlocked()) return
  const pickedFeature = viewer.value.scene.pick(movement.position)
  if (!pickedFeature || !pickedFeature.id) return

  const entity = pickedFeature.id
  // 只响应「历史灾害点」图层的实体，避免图层移除后误响应其它点位
  if (!readGeoJsonProp(entity, '潜在滑坡体积规模', '断层密度_km_km2_')) return

  const p = (...keys) => readGeoJsonProp(entity, ...keys)
  const name = p('名称')
  const scale = p('潜在滑坡体积规模')

  // 关闭 Cesium 默认 InfoBox：本图层的详情统一用平台卡片展示
  viewer.value.selectedEntity = undefined

  showLegacyEventPopup({
    title: name ? String(name) : '历史灾害点',
    badge: scale ? String(scale) : '历史灾害点',
    badgeColor: legacyScaleColor(scale),
    sections: [
      {
        title: '基本信息',
        rows: [
          ['编号', p('编号')],
          ['潜在滑坡体积规模', scale],
          ['经度', fmtPropValue(p('经度'), '', 4)],
          ['纬度', fmtPropValue(p('纬度'), '', 4)],
        ],
      },
      {
        title: '地形与地质条件',
        rows: [
          ['坡度', fmtPropValue(p('坡度___'), '°')],
          ['高差', fmtPropValue(p('高差_m_'), 'm')],
          ['断层密度', fmtPropValue(p('断层密度_km_km2_'), 'km/km²')],
          ['隆升速率', fmtPropValue(p('隆升速率_mm_y_'), 'mm/y')],
          ['河流下切速率', fmtPropValue(p('河流下切速率_mm_y_'), 'mm/y')],
          ['坡体后端汇水面积', fmtPropValue(p('坡体后端汇水面积_m2_'), 'm²')],
        ],
      },
    ],
  })
}
//移除滑坡判识矢量点
const removeLayer4 = () => {
  const dataSources = viewer.value.dataSources._dataSources
  // console.log(dataSources)

  const dataSourceToRemove = dataSources.find(
    data => data.guid == layer4_guid.value,
  )
  // console.log(dataSourceToRemove)
  if (dataSourceToRemove) {
    viewer.value.dataSources.remove(dataSourceToRemove)
    // console.log('Data source removed successfully.')
  } else {
    // console.log('No data source to remove.')
  }
}
// 加载古滑坡灾害链
const addLayer5 = () => {
  Cesium.GeoJsonDataSource.load('/ng/ghpzhl.geojson').then(
    function (dataSource) {
      layer5_guid.value = Cesium.createGuid()
      dataSource.guid = layer5_guid.value
      viewer.value.dataSources.add(dataSource)
      const entities = dataSource.entities.values
      for (var i = 0; i < entities.length; i++) {
        const entity = entities[i]

        // 贴地图钉 + 就近缩放时显示解译编号 / 地点，远看只留图钉
        entity.billboard.heightReference =
          Cesium.HeightReference.CLAMP_TO_GROUND
        entity.billboard.image = '/ng/yellow_pin.png'
        entity.billboard.width = 24
        entity.billboard.height = 32
        entity.billboard.verticalOrigin = Cesium.VerticalOrigin.BOTTOM
        entity.billboard.disableDepthTestDistance = Number.POSITIVE_INFINITY
        const labelText =
          readGeoJsonProp(entity, '遥感解译编号') ||
          readGeoJsonProp(entity, '地点')
        if (labelText) {
          entity.label = {
            text: String(labelText),
            font: '12px sans-serif',
            fillColor: Cesium.Color.fromCssColorString('#ffd8a8'),
            outlineColor: Cesium.Color.fromCssColorString('#3a2205'),
            outlineWidth: 3,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: Cesium.VerticalOrigin.TOP,
            pixelOffset: new Cesium.Cartesian2(0, 2),
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(
              0,
              80000,
            ),
          }
        }
      }
      viewer.value.zoomTo(dataSource)
      // 设置点击事件处理器
      const layer5ClickHandler = new Cesium.ScreenSpaceEventHandler(
        viewer.value.scene.canvas,
      )
      layer5ClickHandler.setInputAction(
        handleLayer5Click,
        Cesium.ScreenSpaceEventType.RIGHT_CLICK,
      )
      // 左键同样可打开详情卡片，与平台其它点位操作保持一致
      layer5ClickHandler.setInputAction(
        handleLayer5Click,
        Cesium.ScreenSpaceEventType.LEFT_CLICK,
      )
    },
  )
}
// 点击事件处理函数：古灾害链详情卡片（平台统一样式，居中显示）
const handleLayer5Click = movement => {
  if (isMapPickBlocked()) return
  const pickedFeature = viewer.value.scene.pick(movement.position)
  if (!pickedFeature || !pickedFeature.id) return

  const entity = pickedFeature.id
  // 只响应「古灾害链」图层的实体，避免图层移除后误响应其它点位
  if (!readGeoJsonProp(entity, '遥感解译编号', '滑坡体体积_m3')) return

  const p = (...keys) => readGeoJsonProp(entity, ...keys)
  const code = p('遥感解译编号')
  const place = p('地点')
  const blocked = Number(p('堰塞坝坝高_m'))

  // 关闭 Cesium 默认 InfoBox：本图层的详情统一用平台卡片展示
  viewer.value.selectedEntity = undefined

  showLegacyEventPopup({
    title: place ? String(place) : code ? String(code) : '古灾害链',
    badge: Number.isFinite(blocked) && blocked > 0 ? '滑坡堰塞湖' : '古灾害链',
    badgeColor: '#ffd166',
    sections: [
      {
        title: '基本信息',
        rows: [
          ['遥感解译编号', code],
          ['所属干支流', p('干_支流')],
          ['岸别', p('岸别')],
          ['与河道关系', p('与河道关系')],
          ['经度', fmtPropValue(p('X'), '', 4)],
          ['纬度', fmtPropValue(p('Y'), '', 4)],
        ],
      },
      {
        title: '滑坡体特征',
        rows: [
          ['前缘高程', fmtPropValue(p('前缘_m'), 'm')],
          ['后缘高程', fmtPropValue(p('后缘_m'), 'm')],
          ['高差', fmtPropValue(p('高差_m'), 'm')],
          ['滑坡全长', fmtPropValue(p('滑坡全长_m'), 'm')],
          ['滑坡体纵长', fmtPropValue(p('滑坡体纵长_m'), 'm')],
          ['滑坡体宽', fmtPropValue(p('滑坡体宽_m'), 'm')],
          ['滑坡体平均坡度', fmtPropValue(p('滑坡体平均坡度__'), '°')],
          ['滑坡壁平均坡度', fmtPropValue(p('滑坡壁平均坡度__'), '°')],
          ['主滑方向', fmtPropValue(p('主滑方向__'), '°')],
          ['滑坡体面积', fmtPropValue(p('滑坡体面积_m2'), 'm²')],
          ['滑坡体体积', fmtPropValue(p('滑坡体体积_m3'), 'm³')],
          ['对岸坡体陡缓', p('对岸坡体陡缓情况')],
        ],
      },
      {
        title: '堰塞坝 / 堰塞湖',
        rows: [
          ['河床高程', fmtPropValue(p('河床高程_elevation__m'), 'm')],
          ['坝顶高程', fmtPropValue(p('坝顶高程_m'), 'm')],
          ['堰塞坝坝高', fmtPropValue(p('堰塞坝坝高_m'), 'm')],
          ['坝长', fmtPropValue(p('坝长_m'), 'm')],
          ['坝宽', fmtPropValue(p('坝宽_m'), 'm')],
          ['堰塞坝面积', fmtPropValue(p('堰塞坝面积_m2'), 'm²')],
          ['堰塞坝体积', fmtPropValue(p('堰塞坝体积_m3'), 'm³')],
          ['堰塞湖面积', fmtPropValue(p('堰塞湖面积_m2'), 'm²')],
          ['堰塞湖体积', fmtPropValue(p('堰塞湖体积_m3'), 'm³')],
        ],
      },
    ],
  })
}
//移除古滑坡灾害链
const removeLayer5 = () => {
  const dataSources = viewer.value.dataSources._dataSources
  // console.log(dataSources)

  const dataSourceToRemove = dataSources.find(
    data => data.guid == layer5_guid.value,
  )
  if (dataSourceToRemove) {
    viewer.value.dataSources.remove(dataSourceToRemove)
    // console.log('Data source removed successfully.')
  } else {
    // console.log('No data source to remove.')
  }
}
// console.log(viewer.value.scene)
// 在 Vue 组件中监听数据事件
emitter.on('cesium-texture-data', async data => {
  // const viewer = viewer.value // 获取 Cesium Viewer 实例
  if (!viewer.value) return
  console.log(viewer.value.scene.primitives)

  try {
    // 1. 首次数据到达时创建图层
    if (viewer.value.scene.primitives.length === 0) {
      const model = await createFloodLayer(data, viewer.value)
      floodPrimitive.value = model
      return
    }
    // if (!viewer.value.scene.primitives.getById('flood-layer')) {
    //   await createFloodLayer(data, viewer.value)
    // }
    // 2. 后续数据更新纹理
    else {
      if (floodPrimitive.value) {
        await updateTexture(data, viewer.value, floodPrimitive.value)
      } else {
        const model = await createFloodLayer(data, viewer.value)
        floodPrimitive.value = model
      }
    }
  } catch (error) {
    console.error('纹理处理失败:', error)
    emitter.emit('cesium-error', {
      type: 'TEXTURE_UPDATE_FAILED',
      detail: error,
    })
  }
})

let currentHeatmapIndex = 1 // 当前加载的文件索引
let heatmapPrimitive = null // 当前热力图对象
let intervalId = null // 定时器ID
let heatmapLoadGeneration = 0
let heatmapCycleGeneration = 0
//加载avaflow
async function loadHeatmap(index) {
  const generation = ++heatmapLoadGeneration
  try {
    const base =
      avaflowOutputBase.value ||
      (area_avaflow.value === '波密县' ? '/ng/avaflow_bomi' : '/ng/avaflow')
    const nextPrimitive = await svcLoadHeatmap(viewer.value, index, base)
    if (generation !== heatmapLoadGeneration) {
      try { nextPrimitive?.destroy?.() } catch (e) {}
      return false
    }
    if (heatmapPrimitive) {
      try {
        heatmapPrimitive.destroy()
      } catch (e) {}
    }
    heatmapPrimitive = nextPrimitive
    console.log('[loadHeatmap] 帧', index, '加载完成 primitive:', !!heatmapPrimitive, '总数:', viewer.value.scene.primitives.length)
    return true
  } catch (error) {
    console.error(`加载output${index}.geojson失败:`, error)
    return false
  }
}
//加载flood
async function loadHeatmap_flood(index) {
  try {
    if (heatmapPrimitive) {
      try {
        heatmapPrimitive.destroy()
      } catch (e) {}
      heatmapPrimitive = null
    }
    heatmapPrimitive = await svcLoadHeatmapFlood(viewer.value, index)
  } catch (error) {
    console.error(`加载flood_output${index}.geojson失败:`, error)
  }
}
// 启动定时任务-avaflow（旧 yjLayers 循环播放，保持原有行为）
function startHeatmapCycle() {
  stopHeatmapCycle()
  const maxFrame = avaflowFrameCount.value || 21
  intervalId = setInterval(() => {
    currentHeatmapIndex = (currentHeatmapIndex % maxFrame) + 1
    loadHeatmap(currentHeatmapIndex)
  }, 1000)
}

// 动力学进度条驱动：按帧顺序推进，到最后一帧停止
function startBetaHeatmapPlayback() {
  stopHeatmapCycle()
  const maxFrame = Math.max(
    1,
    Number(dynamicsPlayback.frameCount) || Number(avaflowFrameCount.value) || 21,
  )
  let logicalIndex = Math.max(0, Math.min(maxFrame - 1, currentHeatmapIndex - 1))
  if (logicalIndex >= maxFrame - 1) {
    updateDynamicsPlaybackFrame({
      index: logicalIndex,
      frameCount: maxFrame,
      playing: false,
      ended: true,
    })
    return false
  }
  const cycleGeneration = heatmapCycleGeneration
  let busy = false
  updateDynamicsPlaybackFrame({
    index: logicalIndex,
    frameCount: maxFrame,
    playing: true,
    ended: false,
  })
  intervalId = setInterval(async () => {
    if (cycleGeneration !== heatmapCycleGeneration || busy) return
    if (logicalIndex >= maxFrame - 1) {
      stopHeatmapCycle()
      updateDynamicsPlaybackFrame({
        index: maxFrame - 1,
        frameCount: maxFrame,
        playing: false,
        ended: true,
      })
      return
    }
    busy = true
    const nextLogical = logicalIndex + 1
    currentHeatmapIndex = nextLogical + 1
    const loaded = await loadHeatmap(currentHeatmapIndex)
    busy = false
    if (cycleGeneration !== heatmapCycleGeneration) return
    if (!loaded) return
    logicalIndex = nextLogical
    const ended = logicalIndex >= maxFrame - 1
    updateDynamicsPlaybackFrame({
      index: logicalIndex,
      frameCount: maxFrame,
      playing: !ended,
      ended,
    })
    if (ended) stopHeatmapCycle()
  }, 1000)
  return true
}
// 启动定时任务-flood
function startHeatmapCycle_flood() {
  intervalId = setInterval(() => {
    currentHeatmapIndex = (currentHeatmapIndex % 21) + 1 // 1-41循环
    loadHeatmap_flood(currentHeatmapIndex)
  }, 1000) // 0.5秒间隔
}
// 停止定时任务
function stopHeatmapCycle() {
  heatmapCycleGeneration += 1
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
}

/** 移除热力图图元（供清空结果时调用） */
function clearHeatmapPrimitive() {
  stopHeatmapCycle()
  heatmapLoadGeneration += 1
  if (heatmapPrimitive) {
    try {
      heatmapPrimitive.destroy()
    } catch (e) {
      console.warn('clearHeatmapPrimitive destroy:', e)
    }
    heatmapPrimitive = null
  }
}

/** 移除洪水图层（使用创建时保存的图元引用） */
function removeFloodPrimitive() {
  if (!viewer.value) return
  if (floodPrimitive.value) {
    try {
      viewer.value.scene.primitives.remove(floodPrimitive.value)
    } catch (e) {
      console.warn('removeFloodPrimitive:', e)
    }
    floodPrimitive.value = null
  }
}

/** 移除所有由模拟添加的 dataSources */
function removeAllSimulationDataSources() {
  if (!viewer.value) return
  const collection = viewer.value.dataSources
  const list = []
  for (let i = 0; i < collection.length; i++) {
    list.push(collection.get(i))
  }
  list.forEach(ds => collection.remove(ds))
}

// console.log(viewer.value)

//框选放大
const magnify = () => {
  //   setTimeout(() => {
  //     enableBoxZoom(viewer.value).activate()
  //   }, 5000)

  // isDrawing.value = true
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)

  // 第一阶段：等待第一次点击
  handler.setInputAction(firstClick => {
    const startPosition = firstClick.position

    // 移除第一次点击监听
    handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK)

    // 实时更新框选区域
    const moveHandler = movement => {
      updateBoxStyle(startPosition, movement.endPosition)
    }

    // 第二阶段：处理确认点击
    const confirmHandler = secondClick => {
      // isDrawing.value = false
      handler.destroy()

      // 计算目标区域
      const endPosition = secondClick.position
      const rectangle = calculateRectangle(startPosition, endPosition)

      // 执行视角切换
      flyToRectangle(rectangle)
    }

    handler.setInputAction(moveHandler, Cesium.ScreenSpaceEventType.MOUSE_MOVE)
    handler.setInputAction(
      confirmHandler,
      Cesium.ScreenSpaceEventType.LEFT_CLICK,
    )
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

  const calculateRectangle = (start, end) => {
    const [startCart, endCart] = [start, end].map(pos =>
      viewer.value.scene.camera.pickEllipsoid(
        pos,
        viewer.value.scene.globe.ellipsoid,
      ),
    )

    if (!startCart || !endCart) return null

    const startCarto = Cesium.Cartographic.fromCartesian(startCart)
    const endCarto = Cesium.Cartographic.fromCartesian(endCart)
    return Cesium.Rectangle.fromRadians(
      Math.min(startCarto.longitude, endCarto.longitude),
      Math.min(startCarto.latitude, endCarto.latitude),
      Math.max(startCarto.longitude, endCarto.longitude),
      Math.max(startCarto.latitude, endCarto.latitude),
    )
  }

  const flyToRectangle = rectangle => {
    viewer.value.camera.flyTo({
      destination: rectangle,
      orientation: {
        heading: viewer.value.camera.heading,
        pitch: viewer.value.camera.pitch,
        roll: viewer.value.camera.roll,
      },
      duration: 1,
    })
  }

  const updateBoxStyle = (start, end) => {
    const canvas = viewer.value.scene.canvas
    const rect = canvas.getBoundingClientRect()

    const normalize = pos => ({
      x: pos.x - rect.left,
      y: pos.y - rect.top,
    })

    const s = normalize(start)
    const e = normalize(end)

    boxStyle.value = {
      left: `${Math.min(s.x, e.x)}px`,
      top: `${Math.min(s.y, e.y)}px`,
      width: `${Math.abs(e.x - s.x)}px`,
      height: `${Math.abs(e.y - s.y)}px`,
      display: 'block',
      position: 'absolute',
      border: '2px solid red',
      backgroundColor: 'rgba(255,0,0,0.2)',
      pointerEvents: 'none',
    }
  }

  return {
    //   isDrawing,
    boxStyle,
    //   startBoxSelect,
  }
}
//框选缩小
const shrink = () => {
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)
  // isDrawing.value = true // 启用绘制状态

  handler.setInputAction(firstClick => {
    const startPosition = firstClick.position
    handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK)

    // 移动监听（实时更新选框）
    const moveHandler = movement => {
      updateBoxStyle(startPosition, movement.endPosition)
    }
    const updateBoxStyle = (start, end) => {
      const canvas = viewer.value.scene.canvas
      const rect = canvas.getBoundingClientRect()

      const normalize = pos => ({
        x: pos.x - rect.left,
        y: pos.y - rect.top,
      })

      const s = normalize(start)
      const e = normalize(end)

      boxStyle.value = {
        left: `${Math.min(s.x, e.x)}px`,
        top: `${Math.min(s.y, e.y)}px`,
        width: `${Math.abs(e.x - s.x)}px`,
        height: `${Math.abs(e.y - s.y)}px`,
        display: 'block',
        position: 'absolute',
        border: '2px solid red',
        backgroundColor: 'rgba(255,0,0,0.2)',
        pointerEvents: 'none',
      }
    }
    // 确认点击处理
    const confirmHandler = secondClick => {
      // isDrawing.value = false
      handler.destroy()

      const rectangle = calculateShrinkArea(startPosition, secondClick.position)

      if (rectangle) {
        flyToShrinkView(rectangle)
      }
    }

    handler.setInputAction(moveHandler, Cesium.ScreenSpaceEventType.MOUSE_MOVE)
    handler.setInputAction(
      confirmHandler,
      Cesium.ScreenSpaceEventType.LEFT_CLICK,
    )
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
}

// 专用缩小版计算函数
// 缩小专用区域计算
const calculateShrinkArea = (startPos, endPos) => {
  const [startCart, endCart] = [startPos, endPos].map(pos =>
    viewer.value.scene.camera.pickEllipsoid(
      pos,
      viewer.value.scene.globe.ellipsoid,
    ),
  )

  if (!startCart || !endCart) return null

  // 获取地理坐标
  const toCartographic = cartesian =>
    Cesium.Cartographic.fromCartesian(cartesian)
  const [startCarto, endCarto] = [startCart, endCart].map(toCartographic)

  // 计算原始边界
  const west = Math.min(startCarto.longitude, endCarto.longitude)
  const east = Math.max(startCarto.longitude, endCarto.longitude)
  const south = Math.min(startCarto.latitude, endCarto.latitude)
  const north = Math.max(startCarto.latitude, endCarto.latitude)

  // 扩展区域（实现缩小效果）
  const EXPAND_FACTOR = 1.5 // 扩展系数，值越大缩小越明显
  const centerLon = (west + east) / 2
  const centerLat = (south + north) / 2
  const newWidth = (east - west) * EXPAND_FACTOR
  const newHeight = (north - south) * EXPAND_FACTOR

  // 创建安全矩形（防止越界）
  return Cesium.Rectangle.fromRadians(
    Math.max(centerLon - newWidth / 2, -Math.PI),
    Math.max(centerLat - newHeight / 2, -Cesium.Math.PI_OVER_TWO),
    Math.min(centerLon + newWidth / 2, Math.PI),
    Math.min(centerLat + newHeight / 2, Cesium.Math.PI_OVER_TWO),
  )
}

// 专用缩小飞行逻辑
const flyToShrinkView = rectangle => {
  const camera = viewer.value.camera
  const currentHeight = camera.positionCartographic.height

  viewer.value.camera.flyTo({
    destination: rectangle,
    orientation: {
      heading: camera.heading,
      pitch: -Math.atan(currentHeight / Cesium.Ellipsoid.WGS84.maximumRadius),
      roll: camera.roll,
    },
    duration: 2,
    easingFunction: Cesium.EasingFunction.CUBIC_OUT,
    pitchAdjustHeight: currentHeight * 2, // 提升视角高度
  })
}

// [新增] 距离测量：再次点击退出并清除；与面积测量互斥；实例复用避免事件泄漏
const measure = () => {
  if (!viewer.value) return
  if (activeMeasureTool.value === 'distance') {
    md.value?.deactivate?.()
    md.value?.clear?.()
    activeMeasureTool.value = ''
    ElMessage({ message: '已退出距离测量并清除结果', type: 'info' })
    return
  }
  if (activeMeasureTool.value === 'area') {
    areaMeasureInstance?.deactivate?.()
    areaMeasureInstance?.clear?.()
    activeMeasureTool.value = ''
  }
  if (!md.value) {
    md.value = new MeasureDistance(viewer.value)
    // [新增] 测量结束时提示总距离（事件只订阅一次，避免重复叠加）
    md.value.MeasureEndEvent.addEventListener(distance => {
      ElMessage({
        message: '测量完成，总距离：' + md.value.formatDistance(distance),
        type: 'success',
      })
    })
  }
  md.value.clear?.()
  md.value.activate()
  activeMeasureTool.value = 'distance'
  ElMessage({ message: '距离测量已开启：左键加点，右键结束', type: 'success' })
}

// [新增] 面积测量：再次点击退出并清除；与距离测量互斥；实例复用避免事件泄漏
const polygon = () => {
  if (!viewer.value) return
  if (activeMeasureTool.value === 'area') {
    areaMeasureInstance?.deactivate?.()
    areaMeasureInstance?.clear?.()
    activeMeasureTool.value = ''
    ElMessage({ message: '已退出面积测量并清除结果', type: 'info' })
    return
  }
  if (activeMeasureTool.value === 'distance') {
    md.value?.deactivate?.()
    md.value?.clear?.()
    activeMeasureTool.value = ''
  }
  if (!areaMeasureInstance) areaMeasureInstance = new MeasureManager(viewer.value)
  areaMeasureInstance.clear?.()
  areaMeasureInstance.measurePolygon()
  activeMeasureTool.value = 'area'
  ElMessage({ message: '面积测量已开启：左键加点，右键结束', type: 'success' })
}

const position = () => {
  let handler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)
  handler.setInputAction(function (event) {
    let ray = viewer.value.camera.getPickRay(event.position)
    let cartesian = viewer.value.scene.globe.pick(ray, viewer.value.scene)
    let cartographic = Cesium.Cartographic.fromCartesian(cartesian)
    let lng = Cesium.Math.toDegrees(cartographic.longitude) // 经度
    let lat = Cesium.Math.toDegrees(cartographic.latitude) // 纬度
    let alt = cartographic.height // 高度
    let coordinate = {
      longitude: Number(lng.toFixed(6)),
      latitude: Number(lat.toFixed(6)),
      altitude: Number(alt.toFixed(2)),
    }
    console.log(coordinate)
    viewer.value.entities.add({
      position: Cesium.Cartesian3.fromDegrees(
        Number(lng.toFixed(6)),
        Number(lat.toFixed(6)),
      ),
      label: {
        text:
          '坐标：' +
          lng.toFixed(6) +
          ',' +
          lat.toFixed(6) +
          ',' +
          alt.toFixed(6), // 显示坐标
        font: '20px Helvetica',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        pixelOffset: new Cesium.Cartesian2(0, -0.5),
      },
      billboard: {
        image: '/ng/yellow_pin.png',
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY, // 确保始终可见
        width: 36,
        height: 48,
      },
    })
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
}

const position_point = ref(null)

//添加灾害点属性
// [新增] 复用拾取处理器：重复点击"添加属性"时销毁上一个，避免事件泄漏
let attrPickHandler = null
const addattribute = () => {
  if (!viewer.value) return
  if (attrPickHandler) {
    try { attrPickHandler.destroy() } catch (e) {}
    attrPickHandler = null
  }
  ElMessage({ message: '请在地图上单击选择要添加属性的位置', type: 'info' })
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)
  attrPickHandler = handler
  handler.setInputAction(e => {
    //转换坐标到三维场景
    const ray = viewer.value.camera.getPickRay(e.position)
    const position = ray ? viewer.value.scene.globe.pick(ray, viewer.value.scene) : null
    if (!position) {
      ElMessage({ message: '未拾取到地表位置，请在地球表面重新点击', type: 'warning' })
      return
    }
    const cart = Cesium.Cartographic.fromCartesian(position)
    //经纬度
    const longitude = Cesium.Math.toDegrees(cart.longitude)
    const latitude = Cesium.Math.toDegrees(cart.latitude)
    form.longitude = Number(longitude.toFixed(6))
    form.latitude = Number(latitude.toFixed(6))
    position_point.value = position
    // 自动移除事件监听（单次点击模式）
    handler.destroy()
    attrPickHandler = null
    dialogVisible_disaster.value = true
  }, Cesium.ScreenSpaceEventType.LEFT_DOWN)
}
const submit_disaster = () => {
  if (!String(form.name || '').trim()) {
    ElMessage({ message: '请填写名称后再提交', type: 'warning' })
    return
  }
  if (!position_point.value) {
    ElMessage({ message: '请先在地图上点击选择位置', type: 'warning' })
    return
  }
  // [新增] 属性快照：表单在成功后会被重置，先把数据固化下来供点击查看
  const pointInfo = {
    name: form.name,
    dcmd: form.dcmd,
    lssl: form.lssl,
    slope: form.slope,
    hlxqsl: form.hlxqsl,
    pthhsmj: form.pthhsmj,
    elevation: form.elevation,
    scale: form.scale,
    lng: form.longitude,
    lat: form.latitude,
  }
  dialogVisible_disaster.value = false
  // 1. 构建GeoJSON格式的空间数据
  const geoData = {
    type: 'Point',
    coordinates: [form.longitude, form.latitude],
  }
  axios
    .post('/node/point', {
      name: form.name,
      dcmd: form.dcmd,
      lssl: form.lssl,
      slope: form.slope,
      hlxqsl: form.hlxqsl,
      pthhsmj: form.pthhsmj,
      elevation: form.elevation,
      scale: form.scale,
      geom: geoData,
    })
    .then(res => {
      // 后端返回 201 Created，按 2xx 统一判定成功
      if (res.status >= 200 && res.status < 300) {
        // 落库成功后再在地图上落点，避免失败时留下孤立标记
        const pointEnt = viewer.value.entities.add({
          position: position_point.value,
          billboard: {
            image: '/ng/yellow_pin.png',
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY, // 确保始终可见
            width: 36,
            height: 48,
          },
          // [新增] 点击该点可查看属性
          disasterInfo: pointInfo,
          // [新增] 关联数据库主键，供“删除此点”使用
          pointId: res.data?.id,
        })
        // [新增] 登记到标记点集合，删除/清理时统一处理
        searchMarkerEntities.push(pointEnt)
        ensureDisasterPickHandler()
        ElMessage({ message: '灾害点添加成功', type: 'success' })
        // 重置表单，便于继续添加下一个点
        Object.assign(form, {
          name: '',
          dcmd: '',
          lssl: '',
          slope: '',
          hlxqsl: '',
          pthhsmj: '',
          elevation: '',
          scale: '',
          longitude: '',
          latitude: '',
        })
        position_point.value = null
      } else {
        ElMessage({
          message: '添加失败：' + (res.data?.message || '未知错误'),
          type: 'error',
        })
      }
    })
    .catch(err => {
      ElMessage({ message: '添加失败：网络或服务错误', type: 'error' })
      console.log(err)
    })
}

// [新增] 查询属性标记点管理：每次查询前清除上一次的标记，避免叠加
const searchMarkerEntities = []
const clearSearchMarkers = () => {
  if (!viewer.value) return
  while (searchMarkerEntities.length) {
    const ent = searchMarkerEntities.pop()
    try {
      viewer.value.entities.remove(ent)
    } catch (e) {}
  }
}
const addSearchMarker = (lng, lat, info) => {
  const ent = viewer.value.entities.add({
    // [新增] 关联数据库主键，供删除点时联动移除地图标记
    pointId: info?.id,
    position: Cesium.Cartesian3.fromDegrees(lng, lat),
    billboard: {
      image: '/ng/yellow_pin.png',
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY, // 确保始终可见
      width: 36,
      height: 48,
    },
    // [新增] 挂上属性数据，供点击标记点时弹出信息卡片
    disasterInfo: info
      ? { ...info, lng: info.lng ?? lng, lat: info.lat ?? lat }
      : { lng, lat },
  })
  searchMarkerEntities.push(ent)
  ensureDisasterPickHandler()
  return ent
}

// [新增] 删除地图上指定 id 的标记点实体（数据库记录已由后端删除）
const removeMarkerByPointId = id => {
  if (!viewer.value) return
  const target = Number(id)
  for (let i = searchMarkerEntities.length - 1; i >= 0; i--) {
    const ent = searchMarkerEntities[i]
    if (Number(ent?.pointId) === target) {
      try {
        viewer.value.entities.remove(ent)
      } catch (e) {}
      searchMarkerEntities.splice(i, 1)
    }
  }
}

// [新增] 删除平台中的灾害点：数据库 + 属性表 + 地图标记三方同步
const deletePoint = async row => {
  const id = Number(row?.id)
  if (!Number.isInteger(id) || id <= 0) {
    ElMessage({ message: '该记录缺少唯一点位编号，无法删除', type: 'warning' })
    return
  }
  try {
    await ElMessageBox.confirm(
      `确定删除灾害点“${row.name || '未命名'}”吗？删除后不可恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
  } catch (e) {
    return // 用户取消删除
  }
  try {
    const res = await axios.delete(`/node/point/${id}`)
    if (res.status >= 200 && res.status < 300) {
      ElMessage({ message: '删除成功', type: 'success' })
      tableData.value = tableData.value.filter(item => Number(item.id) !== id)
      if (Number(disasterInfoEntity.value?.pointId) === id) hideDisasterInfo()
      removeMarkerByPointId(id)
    }
  } catch (err) {
    if (err?.response?.status === 404) {
      // 库里已无该点，前端一并清掉，避免“删不掉”的错觉
      tableData.value = tableData.value.filter(item => Number(item.id) !== id)
      if (Number(disasterInfoEntity.value?.pointId) === id) hideDisasterInfo()
      removeMarkerByPointId(id)
      ElMessage({ message: '该点已不存在，已从列表移除', type: 'warning' })
    } else {
      ElMessage({ message: '删除失败：服务或网络错误', type: 'error' })
      console.log(err)
    }
  }
}

// [新增] 信息卡片里的“删除此点”
const deleteCurrentPoint = () => {
  const ent = disasterInfoEntity.value
  const id = Number(ent?.pointId)
  if (!Number.isInteger(id) || id <= 0) {
    ElMessage({ message: '该标记点未关联数据库记录，无法删除', type: 'warning' })
    return
  }
  deletePoint({ id, name: ent?.disasterInfo?.name })
}

// [新增] 查看全部灾害点（含用户新建的点），并支持逐条删除
const showAllPoints = () => {
  dialogVisible_searchdisaster.value = false
  loading.value = true
  clearSearchMarkers()
  axios
    .get('/node/point/all', { params: { limit: 500 } })
    .then(res => {
      const data = res.data?.data || []
      tableData.value = []
      if (!data.length) {
        ElMessage({ message: '平台中还没有灾害点', type: 'warning' })
        return
      }
      data.forEach(item => {
        addSearchMarker(item.lng, item.lat, item)
        tableData.value.push({
          id: item.id,
          name: item.name || '--',
          dcmd: item.dcmd || '--',
          lssl: item.lssl || '--',
          slope: item.slope ? `${item.slope}°` : '--',
          hlxqsl: item.hlxqsl || '--',
          pthhsmj: item.pthhsmj ? `${item.pthhsmj} m²` : '--',
          elevation: item.elevation ? `${item.elevation} 米` : '--',
          scale: item.scale || '--',
          lng: item.lng,
          lat: item.lat,
        })
      })
      dialogVisible_checkattribute.value = true
    })
    .catch(err => handleQueryError(err, '灾害点数据'))
    .finally(() => {
      loading.value = false
    })
}

// ===== [新增] 标记点信息卡片：点击地图上的点弹出属性 =====
const disasterInfoVisible = ref(false)
const disasterInfoPos = ref({ left: 0, top: 0 })
const disasterInfoTitle = ref('')
const disasterInfoRows = ref([])
const disasterInfoEntity = ref(null)
// [新增] 只有关联了数据库主键的点才显示“删除此点”
const disasterInfoCanDelete = computed(() => {
  const id = Number(disasterInfoEntity.value?.pointId)
  return Number.isInteger(id) && id > 0
})
let disasterPickHandler = null
let disasterInfoPostRenderHandler = null

const DISASTER_FIELD_LABELS = {
  name: '名称',
  z_name: '站点名称',
  dcmd: '断层密度',
  lssl: '隆升速率',
  slope: '坡度',
  hlxqsl: '河流下切速率',
  pthhsmj: '坡体后端汇水面积',
  elevation: '高差',
  scale: '规模',
  jyl: '降雨量',
  wind: '风速',
  lng: '经度',
  lat: '纬度',
}
const DISASTER_SCALE_TEXT = {
  small: '小型',
  middle: '中型',
  big: '大型',
  heavy: '特大型',
}

const buildDisasterInfoRows = info => {
  const rows = []
  Object.keys(info || {}).forEach(key => {
    const label = DISASTER_FIELD_LABELS[key]
    if (!label) return
    let value = info[key]
    if (value === null || value === undefined || value === '') return
    if (key === 'scale') value = DISASTER_SCALE_TEXT[value] || value
    rows.push({ label, value })
  })
  return rows
}

const updateDisasterInfoPosition = () => {
  if (!disasterInfoVisible.value) return
  const ent = disasterInfoEntity.value
  const v = viewer.value
  if (!ent || !v || !ent.position) return
  const cartesian = ent.position.getValue(Cesium.JulianDate.now())
  if (!cartesian) return
  const win = v.scene.cartesianToCanvasCoordinates(cartesian)
  if (!win) return
  const rect = v.scene.canvas.getBoundingClientRect()
  disasterInfoPos.value = {
    left: Math.round(rect.left + win.x + 18),
    top: Math.round(rect.top + win.y - 10),
  }
}

const showDisasterInfo = (entity, info) => {
  if (!entity || !info) return
  const rows = buildDisasterInfoRows(info)
  if (!rows.length) return
  disasterInfoEntity.value = entity
  disasterInfoRows.value = rows
  disasterInfoTitle.value = info.name || info.z_name || '灾害点信息'
  disasterInfoVisible.value = true
  updateDisasterInfoPosition()
}

const hideDisasterInfo = () => {
  disasterInfoVisible.value = false
  disasterInfoEntity.value = null
}

// 只注册一次的地图左键拾取：点中标记点弹卡片，点空白处关闭
const ensureDisasterPickHandler = () => {
  const v = viewer.value
  if (disasterPickHandler || !v || !v.scene) return
  disasterPickHandler = new Cesium.ScreenSpaceEventHandler(v.scene.canvas)
  disasterPickHandler.setInputAction(movement => {
    // 测量/地形绘制等工具进行中时不干扰
    if (isMapPickBlocked()) return
    const picked = viewer.value.scene.pick(movement.position)
    if (!Cesium.defined(picked) || !picked.id || !picked.id.disasterInfo) {
      hideDisasterInfo()
      return
    }
    showDisasterInfo(picked.id, picked.id.disasterInfo)
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
  disasterInfoPostRenderHandler = updateDisasterInfoPosition
  v.scene.postRender.addEventListener(disasterInfoPostRenderHandler)
}

// [新增] 清空查询条件
const clearSearchCondition = () => {
  form_disastersearch.location = '林芝市'
  form_disastersearch.attribute = '地点'
  form_disastersearch.attributevalue = ''
}

// [新增] 查询失败统一提示：404=无数据、400=参数不合法、其它=服务错误
const handleQueryError = (err, label = '数据') => {
  const status = err?.response?.status
  if (status === 404) {
    ElMessage({ message: `未查询到${label}`, type: 'warning' })
  } else if (status === 400) {
    ElMessage({ message: '查询条件不合法，请检查后重试', type: 'warning' })
  } else {
    ElMessage({ message: '查询失败：服务或网络错误', type: 'error' })
  }
  console.log(err)
}

// [新增] 属性查询输入提示：不同属性的取值示例不同
const attributeValueHint = () => {
  const a = form_disastersearch.attribute
  if (a === '地点') return '请输入完整名称，如：林芝市'
  if (a === 'slope') return '请输入坡度数值，如：35'
  if (a === 'scale') return '请输入规模取值：small / middle / big / heavy'
  return '请输入查询值'
}

// [新增] 属性查询前校验：必须选择属性并填写查询值
const validateAttrSearch = () => {
  if (!form_disastersearch.attribute) {
    ElMessage({ message: '请选择查询属性', type: 'warning' })
    return false
  }
  if (!String(form_disastersearch.attributevalue || '').trim()) {
    ElMessage({ message: '请输入查询值', type: 'warning' })
    return false
  }
  return true
}

//灾害点查询(打开属性框)
const searchdisaster = () => {
  dialogVisible_searchdisaster.value = true
}

//位置查询
const locationsearch = () => {
  dialogVisible_searchdisaster.value = false
  clearSearchMarkers()
  axios
    .get('/node/point', {
      params: {
        name: form_disastersearch.location,
      },
    })
    .then(res => {
      tableData.value = [] // 清空表格数据
      const data = res.data
      // console.log(typeof data)
      // console.log(typeof data[0].lng)
      if (data.length > 0) {
        data.forEach(item => {
          addSearchMarker(item.lng, item.lat, item)
          // 2. 格式化表格数据
          tableData.value.push({
            id: item.id, // [新增] 数据库主键，删除时定位记录
            name: item.name || '--', // 处理空值
            dcmd: item.dcmd || '--',
            lssl: item.lssl || '--',
            slope: item.slope ? `${item.slope}°` : '--', // 添加单位
            hlxqsl: item.hlxqsl || '--',
            pthhsmj: item.pthhsmj ? `${item.pthhsmj} m²` : '--',
            elevation: item.elevation ? `${item.elevation} 米` : '--',
            scale: item.scale || '--',
            lng: item.lng, // [新增] 供删除时联动移除地图标记
            lat: item.lat,
          })
        })
      } else {
        ElMessage({ message: '未查询到数据', type: 'warning' })
      }
      if (data.length > 0) {
        viewer.value.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(
            data[0].lng,
            data[0].lat,
            50000,
          ),
        })
        dialogVisible_checkattribute.value = true
      }
    })
    .catch(err => handleQueryError(err, '灾害点数据'))
}
const search_dis_location = () => {
  console.log(tableData.value)
}
const locationsearchqxz = () => {
  dialogVisible_searchdisaster.value = false
  clearSearchMarkers()
  axios
    .get('/node/point_qxz', {
      params: {
        z_name: form_disastersearch.location,
      },
    })
    .then(res => {
      tableData_qxz.value = [] // 清空表格数据
      const data = res.data
      // console.log(typeof data[0].lng)
      if (data.length > 0) {
        data.forEach(item => {
          addSearchMarker(item.lng, item.lat, item)
          // 2. 格式化表格数据
          tableData_qxz.value.push({
            z_name: item.z_name || '--', // 处理空值
            jyl: item.jyl || '--',
            wind: item.wind || '--',
          })
        })
      } else {
        ElMessage({ message: '未查询到数据', type: 'warning' })
      }
      if (data.length > 0) {
        viewer.value.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(
            data[0].lng,
            data[0].lat,
            50000,
          ),
        })
        dialogVisible_checkqxz.value = true
      }
    })
    .catch(err => handleQueryError(err, '气象站数据'))
}
//属性查询
const attributesearch_disaster = () => {
  if (!validateAttrSearch()) return
  dialogVisible_searchdisaster.value = false
  clearSearchMarkers()
  // console.log(form_disastersearch.attribute, form_disastersearch.attributevalue)
  const name = form_disastersearch.attribute
  const value = form_disastersearch.attributevalue
  axios
    .get('/node/point/attribute', {
      params: {
        attribute_name: name,
        attribute_value: value,
      },
    })
    .then(res => {
      tableData.value = []
      const data = res.data.data
      // console.log(data)
      // console.log(typeof data)
      if (data.length > 0) {
        data.forEach(item => {
          addSearchMarker(item.lng, item.lat, item)
          // 2. 格式化表格数据
          tableData.value.push({
            id: item.id, // [新增] 数据库主键，删除时定位记录
            name: item.name || '--', // 处理空值
            dcmd: item.dcmd || '--',
            lssl: item.lssl || '--',
            slope: item.slope ? `${item.slope}°` : '--', // 添加单位
            hlxqsl: item.hlxqsl || '--',
            pthhsmj: item.pthhsmj ? `${item.pthhsmj} m²` : '--',
            elevation: item.elevation ? `${item.elevation} 米` : '--',
            scale: item.scale || '--',
            lng: item.lng, // [新增] 供删除时联动移除地图标记
            lat: item.lat,
          })
        })
      } else {
        ElMessage({ message: '未查询到数据', type: 'warning' })
      }
      if (data.length > 0) {
        viewer.value.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(
            data[0].lng,
            data[0].lat,
            50000,
          ),
        })
        dialogVisible_checkattribute.value = true
      }
    })
    .catch(err => handleQueryError(err, '灾害点数据'))
}
const attributesearch_qxz = () => {
  if (!validateAttrSearch()) return
  dialogVisible_searchdisaster.value = false
  clearSearchMarkers()
  // console.log(form_disastersearch.attribute, form_disastersearch.attributevalue)
  const name = form_disastersearch.attribute
  const value = form_disastersearch.attributevalue
  axios
    .get('/node/point/attribute_qxz', {
      params: {
        attribute_name: name,
        attribute_value: value,
      },
    })
    .then(res => {
      tableData_qxz.value = []
      const data = res.data.data
      // console.log(data)
      // console.log(typeof data)
      if (data.length > 0) {
        data.forEach(item => {
          addSearchMarker(item.lng, item.lat, item)
          // 2. 格式化表格数据
          tableData_qxz.value.push({
            z_name: item.z_name || '--', // 处理空值
            jyl: item.jyl || '--',
            wind: item.wind || '--',
          })
        })
      } else {
        ElMessage({ message: '未查询到数据', type: 'warning' })
      }
      if (data.length > 0) {
        viewer.value.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(
            data[0].lng,
            data[0].lat,
            50000,
          ),
        })
        dialogVisible_checkqxz.value = true
      }
    })
    .catch(err => handleQueryError(err, '气象站数据'))
}

/** 一键清除所有灾害模拟结果（实体、图元、数据源、影像图层等），无需硬刷新 */
const cleanentity = () => {
  if (!viewer.value) return
  // 1. 停止动态图层定时器
  if (entityInterval.value) {
    clearInterval(entityInterval.value)
    entityInterval.value = null
  }
  // 2. 移除热力图及定时轮播
  clearHeatmapPrimitive()
  // 3. 移除洪水图层
  removeFloodPrimitive()
  // 3.1 移除冰川泥石流/冰岩崩动力学结果（贴地影像图层 + 帧动画 + 图例 + 渲染器）
  // 说明：该结果由 Cesium 影像图层承载，既不是 DataSource/Entity，也不带 sdpResultTag，
  // 之前的清理链路都没有覆盖到，导致「清除实体」后结果图层仍残留在地图上。
  betaRunId++ // 先让仍在转换中的异步帧失效，避免清理完成后又被补画回来
  cleanupBetaRenderer()
  // 4. 移除旧式图层
  removeLayer1()
  removeLayer2()
  removeLayer4()
  removeLayer5()
  removeLayer_dem()
  removeLayer_slope()
  removeLayer_aspect()
  removeLayer_relief()
  removeLayer_river()
  removeLayer_glacier()
  removeAllStations()
  removeLayer_DZDdevice()
  monitoringFeedLayerManager.removeAll()
  monitoringFeedPopupRef.value?.closeAll?.()
  // 5. 移除所有模拟相关的 DataSource
  gullyDamResultManager.remove()
  iceRockRiskLayerManager.remove()
  removeAllRiskSourceLayers()
  removeAllSimulationDataSources()
  // 6. 清空所有实体
  viewer.value.entities.removeAll()
  stopKuijueBreachPick()
  setPositionEntity = null
  // 7. 移除所有 GeoServer WMS 影像图层（保留 Cesium 内置图层）
  const imLayers = viewer.value.scene.imageryLayers
  for (let i = imLayers.length - 1; i >= 0; i--) {
    const layer = imLayers.get(i)
    if (layer.imageryProvider?.url?.includes('/geoserver/')) {
      imLayers.remove(layer)
    }
  }
  // 7.0 人口图层已由上面的 WMS 清理循环移除，图例状态需同步关闭
  removePopulationLegend()
  // 7.1 移除「灾害危险区划」静态图层
  removeLayer_dangerLevel()
  // 8. 移除 SDP 结果图层
  const imLayers2 = viewer.value.scene.imageryLayers
  for (let i = imLayers2.length - 1; i >= 0; i--) {
    const layer = imLayers2.get(i)
    if (layer.sdpResultTag) {
      imLayers2.remove(layer)
    }
  }
  if (sdpLegendEl) { sdpLegendEl.remove(); sdpLegendEl = null }
  // 移除两阶段结果图层与共享图例
  suscResultDataSource = null
  suscLegendDefinition = null
  gullyDamLegendDefinition = null
  iceRockLegendDefinition = null
  iceRockRiskStats.value = null
  iceRockRiskResultAvailable.value = false
  iceRockRiskDisplayMode.value = 'stage1'
  iceRockRelatedSuId.value = ''
  riskResultStage1Available.value = false
  riskResultStage2Available.value = false
  riskResultStage2Loaded.value = false
  riskResultDisplayMode.value = 'stage1'
  leThRef.value?.resetRiskChainState?.()
  refreshRiskResultLegends()
  // 9. 移除全域风险结果图层及图例
  if (fullRiskResultLayer && !fullRiskResultLayer.isDestroyed?.()) {
    try { viewer.value.scene.imageryLayers.remove(fullRiskResultLayer) } catch (e) {}
    fullRiskResultLayer = null
  }
  if (fullRiskLegendEl) { fullRiskLegendEl.remove(); fullRiskLegendEl = null }
  fullRiskBespokeLegendActive.value = false
  syncGeoserverWmsLegends()
  // 9. 关闭 UI 状态
  squareStore.closeSquare()
  squareStore.closeRisk()
  setTrigrsResultLegend(false)
  // 10. 移除事件
  clearSeismicEntity()
  if (handler_seismic.value && typeof handler_seismic.value.destroy === 'function') {
    handler_seismic.value.destroy()
  }
  handler_seismic.value = ''
  clearAvainitRegionEntities({ resetAnimatedKey: true })
  const bedE = viewer.value.entities.getById('bedding_avainit')
  if (bedE) viewer.value.entities.remove(bedE)
  // 11. 停止测量工具并清除测量图形
  try {
    md.value?.deactivate?.()
    md.value?.clear?.()
    areaMeasureInstance?.deactivate?.()
    areaMeasureInstance?.clear?.()
  } catch (e) {}
  activeMeasureTool.value = ''
  // 12. 清除"查询属性"添加的标记点
  clearSearchMarkers()
  // 13. 销毁"添加属性"的拾取处理器
  if (attrPickHandler) {
    try { attrPickHandler.destroy() } catch (e) {}
    attrPickHandler = null
  }
  // 14. 关闭标记点信息卡片
  hideDisasterInfo()
}
const handler_seismic = ref('')
var echarts_data = ''
const seismicIsDL = ref(false)
const seismicWaveMeta = ref('')
// 冰川泥石流监测预警结果点位：与「冰岩崩坡体位移监测预警」保持同一套样式
// （按等级着色的图钉 + 警戒圈 + 等级标签；点击弹平台风格卡片，卡片内可看地震仪原数据）
const SEISMIC_POINT_ID = 'seismic_warning_point'

const clearSeismicEntity = () => {
  const v = viewer.value
  if (!v) return
  const old = v.entities.getById(SEISMIC_POINT_ID)
  if (old) v.entities.remove(old)
}

/** 结果点位卡片：与位移预警共用平台弹窗组件，附「查看地震仪原数据」按钮 */
const showSeismicInfoPopup = info => {
  const f = info || {}
  const coordText =
    Number.isFinite(f.lon) && Number.isFinite(f.lat)
      ? f.lon.toFixed(5) + ', ' + f.lat.toFixed(5)
      : '—'
  showPointInfoPopup({
    title: '冰川泥石流监测预警',
    badge: f.levelLabel || '监测结果',
    badgeColor: f.levelColor || '',
    rows: [
      ['检测结论', f.levelLabel || '—'],
      ['风险概率', f.probText || '—'],
      ['识别方式', f.isDL ? '深度学习' : '机器学习'],
      ['检测时间', f.timeText || '—'],
      ['点位坐标', coordText],
    ],
    hint: '该弹窗为本次识别的结果记录，可点击下方按钮查看对应的地震仪原数据。',
    actions: [
      {
        label: '查看地震仪原数据',
        onClick: () => drawSeismicChart(),
      },
    ],
  })
}

function handleSeismicResult(payload) {
  try {
    seismicIsDL.value = !!payload?.isDL
    echarts_data = payload?.echarts_data
    const detected = !!payload?.detected
    const lon = Number(payload?.lon) || 97.5
    const lat = Number(payload?.lat) || 30.5

    // 等级配色、图标和尺寸统一由可单测的视觉映射生成：风险=红，正常=绿
    const seismicVisual = getSeismicMarkerVisual(
      detected,
      payload?.info?.probability,
    )
    const {
      levelLabel,
      levelColor,
      picture,
      probabilityText: probText,
      billboardSize,
      pulseDurationMs,
    } = seismicVisual
    const levelCesiumColor = Cesium.Color.fromCssColorString(levelColor)
    const timeText = new Date().toLocaleString('zh-CN', { hour12: false })

    // 同一个结果只保留一个点位（重复运行不会因 id 冲突报错）
    clearSeismicEntity()

    const groundHeight = getGroundHeightMeters(lon, lat, 3000)
    const pointPosition = Cesium.Cartesian3.fromDegrees(lon, lat, groundHeight)

    // 呼吸警戒圈：风险状态更快、更醒目，正常状态更柔和
    const pulseStartedAt = performance.now()
    const pulsePhase = () =>
      ((performance.now() - pulseStartedAt) % pulseDurationMs) / pulseDurationMs
    const pulseAxisAt = () =>
      getSeismicPulseRadii(performance.now() - pulseStartedAt, seismicVisual)
    const pulseMajorAxis = new Cesium.CallbackProperty(
      () => pulseAxisAt().semiMajorAxis,
      false,
    )
    const pulseMinorAxis = new Cesium.CallbackProperty(
      () => pulseAxisAt().semiMinorAxis,
      false,
    )
    const pulseMaterial = new Cesium.ColorMaterialProperty(
      new Cesium.CallbackProperty(
        () => levelCesiumColor.withAlpha(0.06 + 0.24 * (1 - pulsePhase())),
        false,
      ),
    )

    const entity = viewer.value.entities.add({
      id: SEISMIC_POINT_ID,
      name: '冰川泥石流监测预警',
      isSeismicWarning: true,
      position: pointPosition,
      // 图钉按等级选图，并根据远近自动缩放，避免远看成一个点
      billboard: {
        image: `/CS/img/${picture}.png`,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
        width: billboardSize,
        height: billboardSize,
        scaleByDistance: new Cesium.NearFarScalar(500, 1.12, 30000, 0.72),
        translucencyByDistance: new Cesium.NearFarScalar(1000, 1.0, 50000, 0.72),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      // 中心小光点 + 动态警戒圈，形成清晰的“警示信号”层次
      point: {
        pixelSize: 8,
        color: Cesium.Color.WHITE.withAlpha(0.82),
        outlineColor: levelCesiumColor.withAlpha(0.96),
        outlineWidth: 3,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        scaleByDistance: new Cesium.NearFarScalar(500, 1.1, 30000, 0.7),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      ellipse: {
        semiMajorAxis: pulseMajorAxis,
        semiMinorAxis: pulseMinorAxis,
        height: 0,
        material: pulseMaterial,
        outline: false,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      },
      // 深色玻璃徽标：白字保证可读，等级色用于描边和底色提示
      label: {
        text: `${levelLabel}｜${probText}`,
        font: '600 14px "Microsoft YaHei", "PingFang SC", sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: levelCesiumColor.withAlpha(0.95),
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        showBackground: true,
        backgroundColor: Cesium.Color.fromCssColorString('#061b33').withAlpha(0.86),
        backgroundPadding: new Cesium.Cartesian2(12, 7),
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -58),
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        scaleByDistance: new Cesium.NearFarScalar(500, 1.08, 30000, 0.76),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      // 不再挂 description / properties，避免弹 Cesium 默认 InfoBox
    })
    entity.seismicInfo = {
      detected,
      levelLabel,
      levelColor,
      probText,
      timeText,
      lon,
      lat,
      isDL: !!payload?.isDL,
    }
    // 关掉 Cesium 自带 InfoBox：结果详情统一用平台卡片
    viewer.value.selectedEntity = undefined

    // 相机：与位移预警一致（点位居中、留足取景高度）
    viewer.value.camera.flyToBoundingSphere(
      new Cesium.BoundingSphere(pointPosition, 1000),
      {
        offset: new Cesium.HeadingPitchRange(
          Cesium.Math.toRadians(250.0),
          Cesium.Math.toRadians(-55.0),
          18000,
        ),
        duration: 2.5,
      },
    )

    if (detected) {
      ElMessage({ message: '检测到异常，已在地图标记', type: 'warning' })
    } else {
      ElMessage({ message: '未检测到异常', type: 'success' })
    }

    // 点击结果点位 → 平台风格卡片（只注册一次，避免重复点击弹多个）
    if (!handler_seismic.value) {
      handler_seismic.value = new Cesium.ScreenSpaceEventHandler(
        viewer.value.scene.canvas,
      )
      handler_seismic.value.setInputAction(movement => {
        if (isMapPickBlocked()) return
        const picked = viewer.value.scene.pick(movement.position)
        if (!Cesium.defined(picked) || !picked.id) return
        if (!picked.id.isSeismicWarning) return
        viewer.value.selectedEntity = undefined
        showSeismicInfoPopup(picked.id.seismicInfo)
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
    }
  } catch (e) {
    console.error('handleSeismicResult error', e)
  }
}

// 全域风险分析结果处理
let fullRiskResultLayer = null // 结果 WMS 图层引用
let fullRiskLegendEl = null    // 图例 DOM 元素

const handleFullRiskAnalysis = () => {
  console.log('[全域风险分析] 开始加载结果图层')
  // 移除旧的结果图层
  fullRiskBespokeLegendActive.value = false
  if (fullRiskResultLayer && !fullRiskResultLayer.isDestroyed?.()) {
    viewer.value.scene.imageryLayers.remove(fullRiskResultLayer)
    fullRiskResultLayer = null
  }
  if (fullRiskLegendEl) { fullRiskLegendEl.remove(); fullRiskLegendEl = null }
  syncGeoserverWmsLegends()

  try {
    // 先标记专属图例，避免 layerAdded 事件先插入一条通用 linzi_hazard 图例造成闪烁。
    fullRiskBespokeLegendActive.value = true
    const provider = createWmsProvider(FULL_RISK_RESULT_LAYER, false)
    fullRiskResultLayer = viewer.value.scene.imageryLayers.addImageryProvider(provider)
  } catch (e) {
    fullRiskBespokeLegendActive.value = false
    console.error('加载结果图层失败:', e)
  }

  // 绘制风险图例（SLD ColorMap）
  const colors = [
    { color: '#eee400', label: 'Low', range: '≤0.42' },
    { color: '#eea200', label: 'Medium', range: '0.42-0.70' },
    { color: '#f08200', label: 'Medium-High', range: '0.70-0.86' },
    { color: '#f34a00', label: 'High', range: '0.86-1.12' },
  ]
  fullRiskLegendEl = document.createElement('div')
  fullRiskLegendEl.style.cssText = 'position:fixed;bottom:30px;left:30px;z-index:999;background:rgba(0,0,0,0.8);border:1px solid #38e1ff;border-radius:6px;padding:10px 14px;color:#fff;font-size:12px;'
  fullRiskLegendEl.innerHTML = `
    <div style="font-weight:600;margin-bottom:6px;color:#38e1ff">本底数据解析</div>
    ${colors.map(c => `
      <div style="display:flex;align-items:center;gap:8px;margin:3px 0">
        <span style="width:20px;height:14px;background:${c.color};border-radius:2px;flex-shrink:0"></span>
        <span style="min-width:80px">${c.label}</span>
        <span style="color:#999;font-size:11px">${c.range}</span>
      </div>
    `).join('')}
    <div id="quanyu-legend-close" style="position:absolute;top:2px;right:8px;cursor:pointer;color:#999">×</div>
  `
  document.body.appendChild(fullRiskLegendEl)
  fullRiskBespokeLegendActive.value = true
  syncGeoserverWmsLegends()
  fullRiskLegendEl.querySelector('#quanyu-legend-close').onclick = () => {
    if (fullRiskResultLayer) { viewer.value.scene.imageryLayers.remove(fullRiskResultLayer); fullRiskResultLayer = null }
    fullRiskLegendEl.remove(); fullRiskLegendEl = null
    fullRiskBespokeLegendActive.value = false
    syncGeoserverWmsLegends()
  }

  focusGeoServerWmsLayerIfEnabled(FULL_RISK_RESULT_LAYER, 3000, 1.5)
}
//使用echart绘制seismic图表
let seismic_chart = null
function drawSeismicChart() {
  // 只展示地震仪原数据波形（比率/结果不再提供切换）
  const seismic_data = echarts_data?.data
  if (!seismic_data || !Array.isArray(seismic_data)) {
    console.error('数据不存在或格式错误')
    return
  }
  const total = Number(echarts_data?.totalSamples) || seismic_data.length
  const drawn = Number(echarts_data?.drawnSamples) || seismic_data.length
  seismicWaveMeta.value =
    '采样点 ' + total.toLocaleString() +
    (drawn < total ? '（图中每 ' + Math.ceil(total / drawn) + ' 点取 1 点，共 ' + drawn + ' 点）' : '')
  drawer.value = true
  // console.log(echarts_data.data)
  nextTick(() => {
    const seismic_container = document.getElementById('seismic-chart')

    // 检查 DOM 元素是否存在
    if (seismic_container) {
      try {
        // 重复点击同一个点位时先销毁旧实例，避免 ECharts 重复初始化告警/叠图
        if (seismic_chart) {
          seismic_chart.dispose()
          seismic_chart = null
        }
        seismic_chart = echarts.init(seismic_container)

        // 配置图表：与平台一致的深色 + 青色主题
        const axisLabel = { color: '#9fc6e6', fontSize: 11 }
        const axisLine = { lineStyle: { color: 'rgba(56,225,255,.45)' } }
        const splitLine = { lineStyle: { color: 'rgba(120,180,230,.15)' } }
        const option = {
          backgroundColor: 'transparent',
          textStyle: { color: '#dbeaf7' },
          grid: { left: 56, right: 24, top: 24, bottom: 40 },
          tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(7,28,56,.95)',
            borderColor: 'rgba(56,225,255,.55)',
            textStyle: { color: '#eaf6ff', fontSize: 12 },
          },
          toolbox: {
            right: 12,
            top: 0,
            iconStyle: { borderColor: '#9fc6e6' },
            feature: {
              dataZoom: { yAxisIndex: 'none' },
              restore: {},
              saveAsImage: {},
            },
          },
          xAxis: {
            name: '采样点',
            nameTextStyle: { color: '#9fc6e6' },
            type: 'category',
            axisLabel,
            axisLine,
            splitLine: { show: false },
            minorTick: { show: true },
          },
          yAxis: {
            name: '幅值',
            nameTextStyle: { color: '#9fc6e6' },
            type: 'value',
            axisLabel,
            axisLine,
            splitLine,
            minorTick: { show: true },
          },
          series: [
            {
              name: '地震仪原数据',
              type: 'line',
              smooth: false,
              symbol: 'none',
              lineStyle: { color: '#38e1ff', width: 1 },
              itemStyle: { color: '#38e1ff' },
              areaStyle: { color: 'rgba(56,225,255,.18)' },
              data: seismic_data.map((item, index) => [index, item]), // 使用索引作为 x 轴
            },
          ],
        }

        seismic_chart.setOption(option)
      } catch (error) {
        console.error('ECharts 初始化失败:', error)
      }
    } else {
      console.error('DOM 元素不存在')
    }
  })
}
// [已移除] 原「地震仪原数据 / 比率 / 结果」切换函数：现在只展示原数据
onBeforeUnmount(() => {
  emitter.off('risk-chain:basin-scenario-applied', applyBasinScenarioResultToMap)
  emitter.off('risk-chain:gully-scenario-applied', applyGullyScenarioResultToMap)
  emitter.off('risk-chain:focus-basin-on-map', focusRiskChainBasinOnMap)
  emitter.off('risk-chain:show-results', showRiskChainResults)
  emitter.off('ice-rock-risk:show-results', showIceRockRiskResults)
  emitter.off('ice-rock-risk:set-mode', setIceRockRiskDisplayMode)
  emitter.off('ice-rock-risk:trial-applied', applyIceRockRiskPointTrial)
  emitter.off('ice-rock-risk:clear', clearIceRockRiskResults)
  removePopulationLegend()
  stopKuijueBreachPick()
  if (hydroFeatureClickHandler) {
    hydroFeatureClickHandler.destroy()
    hydroFeatureClickHandler = null
  }
  if (weatherChartInstance) {
    weatherChartInstance.dispose()
    weatherChartInstance = null
  }
  cleanupBetaRenderer()
  if (forecastHandler) {
    forecastHandler.destroy()
    forecastHandler = null
  }
  clearSeismicEntity()
  if (handler_seismic.value) {
    handler_seismic.value.destroy()
    handler_seismic.value = null
  }
  // [新增] 释放标记点信息相关监听与处理器
  if (disasterPickHandler) {
    try { disasterPickHandler.destroy() } catch (e) {}
    disasterPickHandler = null
  }
  if (disasterInfoPostRenderHandler && viewer.value?.scene) {
    try {
      viewer.value.scene.postRender.removeEventListener(
        disasterInfoPostRenderHandler
      )
    } catch (e) {}
  }
  disasterInfoPostRenderHandler = null
  forecastEntityId = null
  if (displacementChart) {
    displacementChart.dispose()
    displacementChart = null
  }
  weatherDialogResizeObserver?.disconnect()
  weatherDialogResizeObserver = null
  removeLayer_DZDdevice()
  removeDzdDevicePopup(popup)
  dzdPopupResizeObserver?.disconnect()
  dzdPopupResizeObserver = null
  clearTerrainFeatureFootprints()
})
</script>
<style lang="scss" scoped>

:global(.set-position-favorites) {
  margin-bottom: 10px;
  padding-bottom: 9px;
  border-bottom: 1px solid #e5edf5;
}

:global(.set-position-favorites-title) {
  margin-bottom: 6px;
  color: #57738c;
  font-size: 12px;
  font-weight: 600;
}

:global(.set-position-favorites-list) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
  max-height: 150px;
  overflow-y: auto;
}

:global(.set-position-favorite-item) {
  position: relative;
  min-width: 0;
}

:global(.set-position-favorite-chip) {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  height: 100%;
  padding: 7px 26px 7px 8px;
  border: 1px solid #d5e3f1;
  border-radius: 6px;
  color: #365d7d;
  background: linear-gradient(180deg, #f8fbfe, #edf5fb);
  cursor: pointer;
  text-align: left;
  transition: border-color .16s ease, background .16s ease, color .16s ease;
}

:global(.set-position-favorite-delete) {
  position: absolute;
  top: 4px;
  right: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 1px solid rgba(196, 78, 78, 0.28);
  border-radius: 50%;
  color: #a33d3d;
  font-size: 14px;
  line-height: 1;
  background: rgba(255, 246, 246, 0.96);
  cursor: pointer;
}

:global(.set-position-favorite-delete:hover) {
  border-color: #d94b4b;
  color: #ffffff;
  background: #d94b4b;
}

:global(.set-position-actions) {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

:global(.set-position-favorite-chip span) {
  font-size: 12px;
  font-weight: 600;
}

:global(.set-position-favorite-chip small) {
  overflow: hidden;
  color: #8195a6;
  font-size: 9.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:global(.set-position-favorite-chip:hover) {
  border-color: #5bb8e8;
  color: #175f91;
  background: linear-gradient(180deg, #f2fbff, #e4f4fd);
}
.population-density-legend {
  position: absolute;
  left: 440px;
  bottom: 26px;
  z-index: 60;
  width: 230px;
  box-sizing: border-box;
  padding: 12px 14px 13px;
  color: #eaf6ff;
  background: linear-gradient(180deg, rgba(7, 28, 56, 0.95), rgba(4, 16, 34, 0.95));
  border: 1px solid rgba(56, 225, 255, 0.55);
  border-radius: 8px;
  box-shadow:
    0 0 18px rgba(56, 225, 255, 0.25),
    inset 0 0 18px rgba(56, 225, 255, 0.06);
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  pointer-events: auto;
  backdrop-filter: blur(2px);
}

.population-density-legend::before {
  content: "";
  position: absolute;
  top: 0;
  left: 14px;
  right: 14px;
  height: 1px;
  background: linear-gradient(90deg, transparent, #38e1ff, transparent);
  opacity: 0.8;
}

.population-density-title {
  color: #eaf6ff;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0.5px;
  white-space: nowrap;
  text-shadow: 0 0 8px rgba(56, 225, 255, 0.2);
}

.population-density-unit {
  margin: 3px 0 9px;
  color: #9fc6e6;
  font-size: 11px;
}

.population-density-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 6px 0;
}

.population-density-swatch {
  box-sizing: border-box;
  width: 32px;
  height: 24px;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 2px;
}

.population-density-label {
  color: #eaf6ff;
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
}
.risk-result-layer-switch {
  position: absolute;
  right: 372px;
  top: 88px;
  z-index: 32;
  min-width: 230px;
  padding: 8px 10px;
  border: 1px solid rgba(56, 225, 255, 0.45);
  border-radius: 7px;
  color: #e8f1fb;
  background: rgba(4, 20, 38, 0.88);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.32), 0 0 10px rgba(56, 225, 255, 0.12);
}

.risk-result-layer-title {
  margin-bottom: 6px;
  color: #38e1ff;
  font-size: 12px;
  font-weight: 700;
}

.risk-result-layer-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}

.risk-result-layer-actions button {
  padding: 5px 7px;
  border: 1px solid rgba(103, 177, 225, 0.35);
  border-radius: 4px;
  color: #a9cce5;
  background: rgba(255, 255, 255, 0.04);
  cursor: pointer;
  font-size: 11px;
}

.risk-result-layer-actions button:hover {
  color: #ffffff;
  border-color: rgba(56, 225, 255, 0.7);
}

.risk-result-layer-hint {
  margin-top: 6px;
  color: #9fc6e6;
  font-size: 10.5px;
  line-height: 15px;
}

.ice-rock-result-switch.with-glacier-switch {
  top: 188px;
}

.ice-rock-stage-actions button {
  padding: 5px 4px;
  font-size: 10.5px;
  white-space: nowrap;
}

.ice-rock-related-scope {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ice-rock-related-scope button {
  cursor: pointer;
  padding: 2px 7px;
  border: 1px solid rgba(56, 225, 255, 0.5);
  border-radius: 4px;
  color: #d6f5ff;
  background: rgba(20, 95, 142, 0.45);
  font-size: 10px;
  white-space: nowrap;
}

.risk-result-layer-actions button.active {
  color: #06192c;
  border-color: #7fe7ff;
  background: linear-gradient(135deg, #7fe7ff, #4b8fff);
  font-weight: 700;
}

.map-legend {
  position: absolute;
  right: 372px;
  bottom: 26px;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 190px;
  max-height: 54vh;
  overflow-y: auto;
  padding: 12px 14px;
  background: rgba(8, 24, 46, 0.82);
  border: 1px solid rgba(96, 156, 224, 0.45);
  border-radius: 8px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
  scrollbar-width: thin;
}
.map-legend .legend-title {
  color: #e8f1fb;
  font-size: 13px;
  margin-bottom: 6px;
}
.map-legend .legend-unit {
  color: #9fb8d4;
  font-size: 12px;
}
.map-legend .legend-bar {
  width: 100%;
  height: 12px;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.25);
}
.map-legend .legend-ticks {
  display: flex;
  justify-content: space-between;
  color: #b9cbe0;
  font-size: 11px;
  margin-top: 3px;
}
.map-legend .legend-discrete {
  display: grid;
  gap: 5px;
  margin-top: 2px;
}
.map-legend .legend-discrete-row {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #c7d9ea;
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;
}
.map-legend .legend-discrete-swatch {
  width: 14px;
  height: 10px;
  flex: 0 0 auto;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 2px;
}
.map-legend .legend-discrete-swatch--point {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  box-shadow: 0 0 5px currentColor;
}
.map-legend .legend-discrete-swatch--line {
  width: 18px;
  height: 3px;
  border: 0;
  border-radius: 3px;
}
.map-legend .legend-discrete-swatch--polygon {
  width: 15px;
  height: 11px;
  border-radius: 3px;
  opacity: 0.85;
}

.flex-container {
  width: 300px;
  display: flex;
  gap: 30px;
}

.kuijue-breach-pick-overlay {
  position: absolute;
  inset: 0;
  z-index: 80;
  background: rgba(2, 14, 28, 0.06);
  cursor: crosshair;
  pointer-events: auto;
}

.kuijue-breach-pick-tip {
  position: absolute;
  top: 92px;
  left: 50%;
  transform: translateX(-50%);
  padding: 9px 18px;
  color: #eaf6ff;
  font-size: 14px;
  font-weight: 600;
  background: linear-gradient(180deg, rgba(7, 28, 56, 0.96), rgba(4, 16, 34, 0.96));
  border: 1px solid rgba(56, 225, 255, 0.75);
  border-radius: 7px;
  box-shadow: 0 0 18px rgba(56, 225, 255, 0.32);
  pointer-events: none;
}
.map-home-overlay {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
}
.map-home-overlay > * {
  pointer-events: auto;
}

:global(.el-dialog.weather-history-dialog) {
  margin-left: auto;
  margin-right: 24px;
  min-width: 620px;
  min-height: 380px;
  resize: both;
  overflow: hidden;
}

:global(.el-dialog.weather-history-dialog .el-dialog__body) {
  overflow: auto;
}

/* 地震仪原数据波形弹窗：平台深蓝风格 + 居中显示（不要贴边） */
:global(.el-dialog.seismic-wave-dialog) {
  background: linear-gradient(180deg, rgba(7, 28, 56, 0.97), rgba(4, 16, 34, 0.97));
  border: 1px solid rgba(56, 225, 255, 0.55);
  border-radius: 10px;
  box-shadow: 0 0 24px rgba(56, 225, 255, 0.25);
}

:global(.el-dialog.seismic-wave-dialog .el-dialog__header) {
  margin: 0;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(56, 225, 255, 0.25);
}

:global(.el-dialog.seismic-wave-dialog .el-dialog__body) {
  padding: 12px 16px 16px;
}

:global(.el-dialog.seismic-wave-dialog .el-dialog__headerbtn .el-dialog__close) {
  color: #9fc6e6;
}

.seismic-wave-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.seismic-wave-title {
  color: #38e1ff;
  font-size: 16px;
  font-weight: 600;
}

.seismic-wave-subtitle {
  color: #9fc6e6;
  font-size: 12px;
}

.seismic-wave-chart {
  width: 100%;
  height: 460px;
}

/* 历史灾害点 / 古灾害链 事件详情卡片：平台深蓝主题 + 居中显示（不贴边） */
:global(.el-dialog.legacy-event-dialog) {
  background: linear-gradient(
    180deg,
    rgba(7, 28, 56, 0.97),
    rgba(4, 16, 34, 0.97)
  );
  border: 1px solid rgba(56, 225, 255, 0.55);
  border-radius: 10px;
  box-shadow: 0 0 24px rgba(56, 225, 255, 0.25);
}

:global(.el-dialog.legacy-event-dialog .el-dialog__header) {
  margin: 0;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(56, 225, 255, 0.25);
}

:global(.el-dialog.legacy-event-dialog .el-dialog__body) {
  padding: 12px 16px 16px;
  max-height: 68vh;
  overflow: auto;
}

:global(.el-dialog.legacy-event-dialog .el-dialog__headerbtn .el-dialog__close) {
  color: #9fc6e6;
}

.legacy-event-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.legacy-event-title {
  color: #38e1ff;
  font-size: 16px;
  font-weight: 600;
}

.legacy-event-badge {
  font-size: 12px;
  font-weight: 600;
  color: #06263f;
  border-radius: 10px;
  padding: 1px 8px;
}

.legacy-event-section + .legacy-event-section {
  margin-top: 12px;
}

.legacy-event-section-title {
  margin-bottom: 6px;
  padding-left: 8px;
  color: #38e1ff;
  font-size: 13px;
  font-weight: 600;
  border-left: 3px solid rgba(56, 225, 255, 0.85);
}

.legacy-event-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 18px;
}

.legacy-event-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 13px;
  line-height: 22px;
}

.legacy-event-row--wide {
  grid-column: 1 / -1;
}

.legacy-event-label {
  color: #9fc6e6;
  white-space: nowrap;
}

.legacy-event-value {
  color: #eaf6ff;
  word-break: break-all;
}

.legacy-event-hint {
  margin-top: 12px;
  padding-top: 8px;
  color: #9fc6e6;
  font-size: 12px;
  border-top: 1px solid rgba(56, 225, 255, 0.25);
}

/* [新增] 点击标记点弹出的信息卡片 */
.disaster-info-card {
  position: fixed;
  z-index: 10000;
  min-width: 230px;
  max-width: 330px;
  padding: 10px 12px 12px;
  border-radius: 8px;
  background: rgba(14, 30, 54, 0.94);
  border: 1px solid rgba(90, 176, 255, 0.65);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
  color: #ffffff;
  font-size: 14px;
  pointer-events: auto;
}
.disaster-info-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(90, 176, 255, 0.35);
}
.disaster-info-title {
  font-size: 15px;
  font-weight: 600;
  color: #7ec1ff;
}
.disaster-info-close {
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  color: #cfe4ff;
}
.disaster-info-close:hover {
  color: #409eff;
}
.disaster-info-row {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  line-height: 22px;
}
.disaster-info-label {
  color: #9db8d8;
  white-space: nowrap;
}
.disaster-info-value {
  color: #ffffff;
  text-align: right;
  word-break: break-all;
}
.disaster-info-footer {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid rgba(90, 176, 255, 0.35);
  display: flex;
  justify-content: flex-end;
}

.map-home-overlay .control {
  position: relative;
  font-family:
    'Source Han Sans', 'Trebuchet MS', 'Lucida Sans Unicode', 'Lucida Grande',
    'Lucida Sans', Arial, sans-serif;
}

#cesiumContainer {
  position: absolute;
  left: 0px;
  right: 0px;
  width: 100vw;
  height: 100vh;
  /* padding: 16px; */
  /* box-sizing: border-box; */
}

/* 媒体查询设置显示比例 */
@media (max-height: 911px) {
  .top-container {
    transform: scale(0.99);
    transform-origin: top;
  }
}

@media (max-height: 947px) {
  .top-container {
    transform: scale(1);
    transform-origin: top;
  }
}

@media (max-height: 956.55px) {
  .top-container {
    transform: scale(0.999);
    transform-origin: top;
  }
}

@media (max-height: 1080px) {
  .top-container {
    transform: scale(1);
    transform-origin: top;
  }
}

/* @media (max-width: 840px) and (max-height: 600px) {
  .top-container {
    transform: scale(0.5);
    transform-origin: top;
  }
} */

:deep(.el-table__header) {
  width: 350px !important;
}

:deep(.el-table__body) {
  width: 350px !important;
}

.map-home-overlay .control .control_specific {
  display: flex;
  /* height: 450px; */

  flex-direction: column;
  justify-content: space-between;
  position: absolute;
  top: 85px;
  right: 350px;
  align-items: center;
}

.map-home-overlay .control .control_specific img {
  transform: scale(0.7);
}


.cesium-infoBox {
  right: 450px !important;
  top: 460px !important;
  // height: 100px !important;
}

.chart-container {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80%;
  max-width: 1200px;
  height: 700px;
  /* 与平台其它弹窗统一的深蓝 + 青色描边风格（不透明，避免透出身后地球） */
  background: linear-gradient(180deg, #071c38, #041022);
  border: 1px solid rgba(56, 225, 255, 0.55);
  border-radius: 10px;
  box-shadow: 0 0 24px rgba(56, 225, 255, 0.25);
  padding: 20px;
  box-sizing: border-box;
  z-index: 100;
}

.show-chart {
  display: block;
}

/* 位移曲线：容器有 700px 高度，但内部 .chart-body / #displacement-chart
   之前没有高度样式，ECharts 只能画在 0 高度里（面板一片空白），这里补上 */
.chart-body {
  width: 100%;
  height: 100%;
}

#displacement-chart {
  width: 100%;
  height: 100%;
}

.hide-chart {
  display: none;
}
.show_displ {
  display: none;
}

.chart-close-btn {
  position: absolute;
  top: 14px;
  right: 14px;
  font-size: 18px;
  cursor: pointer;
  z-index: 10;
  color: #9fc6e6;
  transition: color 0.2s;
}

.chart-close-btn:hover {
  color: #38e1ff;
}
/* 灾害链风险源判识：模型规则表弹窗 */
:global(.el-dialog.risk-source-rule-dialog) {
  background: linear-gradient(180deg, rgba(7, 28, 56, 0.98), rgba(4, 16, 34, 0.98));
  border: 1px solid rgba(56, 225, 255, 0.55);
  border-radius: 10px;
  box-shadow: 0 0 24px rgba(56, 225, 255, 0.25);
}

:global(.el-dialog.risk-source-rule-dialog .el-dialog__header) {
  margin: 0;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(56, 225, 255, 0.25);
}

:global(.el-dialog.risk-source-rule-dialog .el-dialog__body) {
  padding: 14px 16px 16px;
  max-height: 76vh;
  overflow: auto;
}

:global(.el-dialog.risk-source-rule-dialog .el-dialog__headerbtn .el-dialog__close) {
  color: #9fc6e6;
}

.risk-source-dialog-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.risk-source-dialog-title {
  color: #38e1ff;
  font-size: 17px;
  font-weight: 700;
}

.risk-source-dialog-subtitle {
  color: #91b7d5;
  font-size: 12px;
}

.risk-source-flow {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, auto));
  align-items: stretch;
  gap: 8px;
  margin-bottom: 16px;
}

.risk-source-flow-step {
  min-width: 170px;
  padding: 12px;
  border: 1px solid rgba(56, 225, 255, 0.3);
  border-radius: 8px;
  background: rgba(11, 45, 80, 0.65);
}

.risk-source-flow-step b {
  display: block;
  color: rgba(56, 225, 255, 0.65);
  font-size: 12px;
  margin-bottom: 4px;
}

.risk-source-flow-step span {
  display: block;
  color: #e7f6ff;
  font-size: 14px;
  font-weight: 600;
}

.risk-source-flow-step small {
  display: block;
  margin-top: 5px;
  color: #8fb6d3;
  font-size: 12px;
  line-height: 18px;
}

.risk-source-flow-arrow {
  align-self: center;
  color: #38e1ff;
  font-size: 22px;
}

.risk-source-formula-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.risk-source-formula-grid > div {
  padding: 12px 14px;
  border: 1px solid rgba(56, 225, 255, 0.22);
  border-radius: 8px;
  background: rgba(4, 16, 34, 0.64);
}

.risk-source-formula-grid span {
  display: block;
  margin-bottom: 7px;
  color: #8fb6d3;
  font-size: 12px;
}

.risk-source-formula-grid code {
  color: #eaf8ff;
  font-family: Consolas, Monaco, monospace;
  font-size: 13px;
  white-space: normal;
  line-height: 21px;
}

.risk-source-note {
  margin-top: 12px;
  padding: 10px 12px;
  color: #b8d4e9;
  font-size: 12px;
  line-height: 20px;
  border-left: 3px solid rgba(56, 225, 255, 0.85);
  background: rgba(11, 45, 80, 0.4);
}

.risk-source-note code {
  color: #7fe7ff;
}

.risk-source-error {
  padding: 18px;
  color: #ffb7b7;
  text-align: center;
  border: 1px solid rgba(255, 110, 110, 0.35);
  border-radius: 8px;
  background: rgba(80, 15, 20, 0.35);
}

:global(.risk-source-rule-dialog .el-table) {
  --el-table-bg-color: rgba(4, 16, 34, 0.45);
  --el-table-tr-bg-color: rgba(4, 16, 34, 0.45);
  --el-table-row-hover-bg-color: rgba(21, 83, 128, 0.5);
  --el-table-header-bg-color: #0b2d50;
  --el-table-border-color: rgba(56, 225, 255, 0.18);
  --el-table-text-color: #d8edff;
  --el-table-header-text-color: #38e1ff;
  background: transparent;
}

@media (max-width: 1100px) {
  .risk-source-flow {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .risk-source-flow-arrow {
    display: none;
  }
  .risk-source-formula-grid {
    grid-template-columns: 1fr;
  }
}
</style>
