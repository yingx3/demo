<template>
  <div class="left">
    <div class="name">数值计算模型集</div>
    <div class="total_theme">
      <!-- 灾害链风险源判识模块 -->
      <div class="theme">
        <div class="title">灾害链风险源判识</div>
        <img id="bar" src="../assets/img/left_line.png" alt="" />
        <div v-if="false" class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="dialogVisible = true"
            ><span>风险源定量识别与表征模型</span></el-button
          >
          <el-dialog
            v-model="dialogVisible"
            width="500"
            :close-on-click-modal="false"
            class="dialog_trigrs"
            @open="resetTrigrsInputs"
          >
            <!--在title旁添加帮助问号（用slot="header"自定义弹窗头部） -->
            <template #header>
              <div class="model-dialog-header trigrs-header">
                <div class="model-dialog-heading">
                  <span class="model-dialog-title"
                    >风险源定量识别与表征模型</span
                  >
                  <span class="model-dialog-subtitle">参数配置</span>
                </div>
                <el-tooltip content="查看参数说明" placement="top">
                  <el-icon
                    class="help-icon"
                    @click="openHelpDialog_fxy = true"
                  >
                    <QuestionFilled />
                  </el-icon>
                </el-tooltip>
              </div>
            </template>
            <el-dialog
              v-model="openHelpDialog_fxy"
              class="model-help-dialog"
              width="1200px"
              :close-on-click-modal="false"
              top="70px"
              >
              <template #title>
                <div class="model-help-head">
                  <span class="model-help-title">风险源定量识别与表征模型</span>
                  <span class="model-help-subtitle">参数说明</span>
                </div>
              </template>
              <div
                id="trigrs-model-info"
                class="help-body"
                >
                <h2>一、功能目的</h2>
                <p>基于降雨入渗与边坡稳定性的耦合分析，逐网格计算降雨历时内的稳定性系数，定量识别滑坡、泥石流物源等风险源的位置与规模，输出不同降雨历时下的不稳定区分布，为灾害链风险源判识、预警与防治规划提供依据。</p>
                <h2>二、界面输入参数</h2>
                <table>
                  <tbody>
                    <tr><td>参数</td><td>单位 / 取值</td><td>默认值</td><td>说明</td></tr>
                    <tr><td>地点</td><td>文本</td><td>空（占位「林芝市」）</td><td>本次计算的地点名称，用于结果记录与图层对应，便于按流域区分成果</td></tr>
                    <tr><td>色带</td><td>危险等级 / 灰度 / 红绿蓝 / 红色渐变</td><td>危险等级</td><td>稳定性系数出图配色；「危险等级」按不稳定程度分级设色，其余为通用色带</td></tr>
                    <tr><td>预测时间</td><td>3h / 6h / 12h / 24h / 48h / 60h（可多选）</td><td>不选</td><td>降雨历时，对应 10800 / 21600 / 43200 / 86400 / 172800 / 216000 秒；勾选几个时段就输出几组结果，<strong>至少勾选一项</strong></td></tr>
                    <tr><td>入渗率</td><td>m/s</td><td>1.0e-6</td><td>坡面入渗速率，控制雨水进入土体的快慢；值越大，土体饱和度上升越快、越易失稳</td></tr>
                    <tr><td>初始地下水位</td><td>m</td><td>3.0</td><td>计算初始时刻的地下水位埋深；埋深越浅，初始孔隙水压力越高、稳定性系数越低</td></tr>
                    <tr><td>土壤最大深度</td><td>m</td><td>2.4</td><td>参与计算的土层最大厚度，决定潜在滑面的搜索深度</td></tr>
                    <tr><td>水力扩散系数</td><td>m²/s</td><td>1.32e-3</td><td>孔隙水压力在土体内的扩散能力，越大则压力扰动传播越快</td></tr>
                    <tr><td>饱和渗透系数</td><td>m/s</td><td>1.32e-5</td><td>土体饱和后的渗透能力，与入渗率共同控制降雨入渗与地下水位响应</td></tr>
                  </tbody>
                </table>
                <p>说明：DEM、流向、网格行列数、粘聚力、内摩擦角、土容重等参数由后端工程内置文件提供，界面不暴露、无需填写。</p>
                <h2>三、运行流程</h2>
                <ol>
                  <li>填写地点、色带与 5 项水文／岩土参数，勾选需要评估的降雨历时；</li>
                  <li>后端按勾选的每个时段依次执行模拟计算（运行前自动备份参数文件，计算结束后还原）；</li>
                  <li>逐时段生成稳定性（易发性）栅格与网格详单，前端按顺序加载为地图专题图层。</li>
                </ol>
                <h2>四、结果与提示</h2>
                <ul>
                  <li><strong>易发性评估成果</strong>：0–1 为不稳定高风险区，1–10 为稳定区（值越大越稳定），可转 GIS 专题图；</li>
                  <li><strong>逐网格详单成果</strong>：含土壤深度、孔隙水压力与稳定性系数，供量化分析；</li>
                  <li>结果按勾选的时段逐个输出，时段越多耗时越长，运行期间请勿关闭页面；</li>
                  <li>成果默认写入后端计算成果目录，地图图层可在资源目录中开关与调节透明度。</li>
                </ul>
                <h2>五、运行结果示例</h2>
                <img
                  :src="ASSET_BASE + 'img/demo-risk-source.png'"
                  alt="风险源定量识别与表征模型运行结果示例"
                  title="点击查看大图"
                  @click="previewSrc = $event.target.src"
                />
              </div>
            </el-dialog>
            <p id="name_par" class="trigrs-section-label">模型参数</p>

            <el-form
              :model="form"
              label-position="top"
              class="form_trigrs trigrs-form"
            >
              <el-form-item label="地点" class="form1_trigrs">
                <el-input v-model="form.name" placeholder="林芝市" />
              </el-form-item>
              <el-form-item label="色带" class="form2_trigrs">
                <el-select v-model="form.color" placeholder="危险等级">
                  <el-option label="危险等级" value="dangerLevel" />
                  <el-option label="灰度" value="gray" />
                  <el-option label="红绿蓝" value="rgb" />
                  <el-option label="红色渐变" value="redGradient" />
                </el-select>
              </el-form-item>
              <el-form-item label="预测时间" class="from3_trigrs trigrs-time-field">
                <div>
                  <el-checkbox-group v-model="form.time">
                    <el-checkbox :label="'3h'" :value="10800">3h</el-checkbox>
                    <el-checkbox :label="'6h'" :value="21600">6h</el-checkbox>
                    <el-checkbox :label="'12h'" :value="43200">12h</el-checkbox>
                    <el-checkbox :label="'24h'" :value="86400">24h</el-checkbox>
                    <el-checkbox :label="'48h'" :value="172800"
                      >48h</el-checkbox
                    >
                    <el-checkbox :label="'60h'" :value="216000"
                      >60h</el-checkbox
                    >
                  </el-checkbox-group>
                </div>
                <!-- <div>
                  <el-radio-group v-model="form.time">
                    <el-radio :label="'3h'" :value="10800">3h</el-radio>
                    <el-radio :label="'6h'" :value="21600">6h</el-radio>
                    <el-radio :label="'12h'" :value="43200">12h</el-radio>
                    <el-radio :label="'24h'" :value="86400">24h</el-radio>
                    <el-radio :label="'48h'" :value="172800">48h</el-radio>
                    <el-radio :label="'60h'" :value="216000">60h</el-radio>
                  </el-radio-group>
                </div> -->
              </el-form-item>
              <el-form-item label="入渗率" class="form4_trigrs trigrs-wide-field">
                <el-input v-model="form.rsl" placeholder="1.0e-6" />
              </el-form-item>
              <el-form-item label="初始地下水位">
                <el-input v-model="form.depth" placeholder="单位M" />
              </el-form-item>
              <el-form-item label="土壤最大深度">
                <el-input v-model="form.zmax" placeholder="单位M" />
              </el-form-item>
              <el-form-item label="水力扩散系数">
                <el-input v-model="form.diffus" placeholder="1.32e-3" />
              </el-form-item>
              <el-form-item label="饱和渗透系数">
                <el-input v-model="form.ksat" placeholder="1.32e-5" />
              </el-form-item>
              <el-form-item class="trigrs-actions">
                <el-button class="trigrs-submit" type="primary" @click="onSubmit"
                  >运行</el-button
                >
                <el-button class="trigrs-cancel" @click="dialogVisible = false"
                  >取消</el-button
                >
              </el-form-item>
            </el-form>
          </el-dialog>
        </div>
        <div v-if="false" class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="dialogVisibleGBM = true"
            ><span>冰川泥石流易发性预测模型</span></el-button
          >
          <el-dialog
            v-model="dialogVisibleGBM"
            title="冰川泥石流易发性预测模型"
            width="500"
            :close-on-click-modal="false"
            class="dialog_lightGBM"
            @open="resetGbmInputs"
          >
            <template #header>
              <div class="model-dialog-header gbm-header">
                <div class="model-dialog-heading">
                  <span class="model-dialog-title"
                    >冰川泥石流易发性预测模型</span
                  >
                  <span class="model-dialog-subtitle">易发性参数配置</span>
                </div>
                <el-tooltip content="查看参数说明" placement="top">
                  <el-icon
                    class="help-icon"
                    @click="openHelpDialog_gbm = true"
                  >
                    <QuestionFilled />
                  </el-icon>
                </el-tooltip>
              </div>
            </template>
            <el-dialog
              v-model="openHelpDialog_gbm"
              class="model-help-dialog"
              width="1200px"
              :close-on-click-modal="false"
              top="70px"
              >
              <template #title>
                <div class="model-help-head">
                  <span class="model-help-title">冰川泥石流易发性预测模型</span>
                  <span class="model-help-subtitle">参数说明</span>
                </div>
              </template>
              <div
                id="glacier-hazard-chain-info"
                class="help-body"
                >
                <h2>一、功能目的</h2>
                <p>调用已训练的易发性预测模型对上传的流域因子数据进行推理，并将易发性概率划分为 5 个易发性等级，输出带概率与等级字段的 Shapefile，实现冰川泥石流易发性预测。</p>
                <h2>二、界面输入参数</h2>
                <table>
                  <tbody>
                    <tr><td>参数</td><td>格式 / 单位</td><td>默认值</td><td>说明</td></tr>
                    <tr><td>Shapefile</td><td>.shp / .dbf / .shx / .prj，需一次多选上传</td><td>必填</td><td>待预测的矢量数据；同名的一组文件必须一起选中上传，缺少坐标系时后端按 EPSG:32646 处理</td></tr>
                    <tr><td>坡向</td><td>°</td><td>150</td><td>坡面朝向，影响日照与融冰差异</td></tr>
                    <tr><td>曲率</td><td>—（无量纲）</td><td>0.002</td><td>地形曲率，反映坡面汇流／发散与物质堆积条件</td></tr>
                    <tr><td>断层距离</td><td>m</td><td>30000</td><td>距最近断层的距离，表征构造破碎带对物源的贡献</td></tr>
                    <tr><td>NDVI</td><td>—（-1～1）</td><td>0.001</td><td>植被覆盖指数，值越低越易发生侵蚀与启动</td></tr>
                    <tr><td>降雨量</td><td>mm</td><td>700</td><td>降雨驱动因子，是冰川泥石流启动的核心诱因</td></tr>
                    <tr><td>起伏度</td><td>m</td><td>250</td><td>地形起伏幅度，控制势能与物质搬运能力</td></tr>
                  </tbody>
                </table>
                <p>说明：界面上这 6 个数值是<strong>缺失字段的补值</strong>——当上传的 Shapefile 缺少 Aspect / Curvature / Fault distance / NDVI / Precipitation / Relief amplitude 字段时，用这里填写的数值补齐；字段存在时以文件属性值为准。</p>
                <h2>三、数据字段要求</h2>
                <p>模型按训练时的 15 个特征推理，Shapefile 属性表建议包含以下字段（受字段名长度限制可用截断名）：</p>
                <table>
                  <tbody>
                    <tr><td>属性字段（截断名）</td><td>模型特征</td><td>含义</td></tr>
                    <tr><td>Aspect</td><td>Aspect</td><td>坡向</td></tr>
                    <tr><td>Curvature</td><td>Curvature</td><td>曲率</td></tr>
                    <tr><td>Fault dist</td><td>Fault distance</td><td>断层距离</td></tr>
                    <tr><td>Glacier ar</td><td>Glacier area ratio</td><td>冰川面积比</td></tr>
                    <tr><td>Gully grad</td><td>Gully gradient</td><td>沟谷坡度</td></tr>
                    <tr><td>NDVI</td><td>NDVI</td><td>植被覆盖指数</td></tr>
                    <tr><td>Precipitat</td><td>Precipitation</td><td>降雨量</td></tr>
                    <tr><td>Relief amp</td><td>Relief amplitude</td><td>地形起伏度</td></tr>
                    <tr><td>Slope</td><td>Slope</td><td>坡度</td></tr>
                    <tr><td>Soil thick</td><td>Soil thickness</td><td>土层厚度</td></tr>
                    <tr><td>SPI</td><td>SPI</td><td>沟壑功率指数</td></tr>
                    <tr><td>Stream Dis</td><td>Stream Distance</td><td>距河流距离</td></tr>
                    <tr><td>Surface ro</td><td>Surface roughness</td><td>地表粗糙度</td></tr>
                    <tr><td>Temperatur</td><td>Temperature</td><td>温度</td></tr>
                    <tr><td>TWI</td><td>TWI</td><td>地形湿度指数</td></tr>
                  </tbody>
                </table>
                <h2>四、运行流程与结果</h2>
                <ol>
                  <li>选择 Shapefile 相关文件 → 按需填写 6 个补值 → 点击「上传并提交」；</li>
                  <li>后端先落盘文件，再调用推理脚本完成列名映射、缺失值填充与标准化，并计算易发性概率；</li>
                  <li>概率按自然间断点法分为 5 个易发性等级，结果保存为 Shapefile 并转换为 GeoJSON 返回前端；</li>
                  <li>前端加载分级图层并自动定位，可在资源目录中开关与调节透明度。</li>
                </ol>
                <h2>五、运行结果示例</h2>
                <img
                  :src="ASSET_BASE + 'img/demo-gbm.png'"
                  alt="冰川泥石流易发性预测模型运行结果示例"
                  title="点击查看大图"
                  @click="previewSrc = $event.target.src"
                />
              </div>
            </el-dialog>
            <p id="name_par_gbm" class="gbm-section-label">模型参数</p>

            <el-form
              :model="formGBM"
              label-position="top"
              class="form_gbm gbm-form"
            >
              <el-form-item label="Shapefile" class="gbm-file-field">
                <el-input
                  v-model="fileNameGBM"
                  placeholder="上传 shp / dbf / shx / prj 文件"
                  class="gbm-file-input"
                >
                  <template #append>
                    <el-upload
                      ref="uploadRefGBM"
                      action="/node/upload_shp"
                      name="file"
                      :auto-upload="false"
                      :multiple="true"
                      :show-file-list="false"
                      accept=".shp,.dbf,.shx,.prj"
                      :data="uploadDataGBM"
                      @change="handleFileChangeGBM"
                      @success="handleUploadSuccessGBM"
                      @error="handleUploadErrorGBM"
                    >
                      <el-button
                        class="gbm-upload-trigger"
                        @click.stop="triggerUploadGBM"
                      >
                        <i class="iconfont icon-daoru"></i>
                      </el-button>
                    </el-upload>
                  </template>
                </el-input>
              </el-form-item>
              <div class="gbm-param-row">
                <el-form-item
                  label="坡向"
                  label-position="center"
                  label-width="72px"
                >
                  <el-input
                    placeholder="150"
                    v-model="form_BGM.aspect"
                    style="width: 60px"
                  />
                </el-form-item>
                <el-form-item
                  label="曲率"
                  label-position="center"
                  label-width="60px"
                >
                  <el-input
                    placeholder="0.002"
                    v-model="form_BGM.curvature"
                    style="width: 60px"
                  />
                </el-form-item>
                <el-form-item
                  label="断层距离"
                  label-position="left"
                  label-width="90px"
                >
                  <el-input
                    placeholder="30000"
                    v-model="form_BGM.fault_distance"
                    style="width: 60px"
                  />
                </el-form-item>
              </div>
              <div class="gbm-param-row">
                <el-form-item
                  label="NDVI"
                  label-position="center"
                  label-width="72px"
                >
                  <el-input
                    placeholder="0.001"
                    v-model="form_BGM.ndvi"
                    style="width: 60px"
                  />
                </el-form-item>
                <el-form-item
                  label="降雨量"
                  label-position="center"
                  label-width="70px"
                >
                  <el-input
                    placeholder="700"
                    v-model="form_BGM.rainfall"
                    style="width: 60px"
                  />
                </el-form-item>
                <el-form-item
                  label="起伏度"
                  label-position="left"
                  label-width="90px"
                >
                  <el-input
                    placeholder="250"
                    v-model="form_BGM.relief_amplitude"
                    style="width: 60px"
                  />
                </el-form-item>
              </div>

              <el-form-item class="gbm-actions">
                <el-button
                  type="primary"
                  class="gbm-submit"
                  @click="submitGBM"
                  >上传并提交</el-button
                >
                <el-button
                  class="gbm-cancel"
                  @click="dialogVisibleGBM = false"
                  >取消</el-button
                >
              </el-form-item>
            </el-form>
          </el-dialog>
        </div>
        <!-- 静态数据卡片：区域灾害本底数据（与资源目录勾选同源） -->
        <div class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-popover
            width="360"
            trigger="click"
            placement="right-start"
            popper-class="data-layer-popover"
            @show="$emit('dangerLevelRefresh')"
          >
            <template #reference>
              <el-button :plain="true"
                ><span>区域灾害本底数据</span>
                <span v-if="dataLayerCount(riskBaseVisibleLeafIds)" class="data-layer-count"
                  >{{ dataLayerCount(riskBaseVisibleLeafIds) }}/{{ riskBaseVisibleLeafIds.length }}</span
                ></el-button
              >
            </template>
            <div class="data-layer-panel">
              <div class="data-layer-panel-head">
                <span>区域灾害本底数据</span>
                <span class="data-layer-panel-actions">
                  <a href="#" @click.prevent="selectAllDataLayers(riskBaseVisibleLeafIds, true)">全选</a>
                  <a href="#" @click.prevent="selectAllDataLayers(riskBaseVisibleLeafIds, false)">清空</a>
                </span>
              </div>
              <p class="data-layer-panel-hint">
                按“孕灾背景—风险源点—水系数据—堵江与古灾害链事件”浏览；勾选后与资源目录同步加载。
              </p>
              <el-tree
                ref="riskBaseTreeRef"
                class="data-layer-tree"
                :data="riskBaseTreeData"
                :props="{ label: 'name', children: 'children' }"
                node-key="id"
                show-checkbox
                default-expand-all
                :expand-on-click-node="false"
                @check="handleRiskBaseTreeCheck"
              />
              <div v-if="isDataLayerChecked(611)" class="data-layer-time">
                <span>时间 / 降雨历时</span>
                <el-select
                  size="small"
                  style="width: 100%"
                  placeholder="选择时段"
                  :model-value="
                    dangerLevelSelected ||
                    (dangerLevelFiles[0] && dangerLevelFiles[0].file) ||
                    ''
                  "
                  @change="dangerLevelFileChange"
                >
                  <el-option
                    v-for="f in dangerLevelFiles"
                    :key="f.file"
                    :label="
                      f.fixed ? f.timeText : f.timeText + (f.durationText ? ' · ' + f.durationText : '')
                    "
                    :value="f.file"
                  />
                </el-select>
              </div>
            </div>
          </el-popover>
        </div>
        <!-- 冰川泥石流灾害链风险源判识模型 -->
        <div class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="dialogVisibleGullyDam = true"
            ><span>冰川泥石流灾害链风险源判识模型</span></el-button
          >
          <el-dialog
            v-model="dialogVisibleGullyDam"
            width="820"
            :close-on-click-modal="false"
            class="dialog_lightGBM gully-dam-dialog risk-chain-dialog"
            @open="openRiskChain"
          >
            <template #header>
              <div class="model-dialog-header gbm-header">
                <div class="model-dialog-heading">
                  <span class="model-dialog-title">冰川泥石流灾害链风险源判识模型</span>
                  <span class="model-dialog-subtitle">{{ riskChainStageSubtitle }}</span>
                </div>
                <el-tooltip content="查看参数说明" placement="top">
                  <el-icon class="help-icon"><QuestionFilled /></el-icon>
                </el-tooltip>
              </div>
            </template>

            <div class="risk-chain-stage">
              <p class="gbm-section-label">1. 双 SHP 数据输入</p>
              <div class="risk-chain-upload-grid">
                <div class="risk-chain-upload-card">
                  <div class="risk-chain-upload-title">易发性流域 SHP</div>
                  <el-input
                    v-model="fileNameRiskBasin"
                    placeholder="shp / dbf / shx / prj / cpg"
                    class="gbm-file-input"
                  >
                    <template #append>
                      <el-upload
                        ref="uploadRefRiskBasin"
                        action="#"
                        name="file"
                        :auto-upload="false"
                        :multiple="true"
                        :show-file-list="false"
                        accept=".shp,.dbf,.shx,.prj,.cpg"
                        @change="handleFileChangeRiskBasin"
                      >
                        <el-button class="gbm-upload-trigger" @click.stop="triggerUploadRiskBasin">
                          <i class="iconfont icon-daoru"></i>
                        </el-button>
                      </el-upload>
                    </template>
                  </el-input>
                  <div class="risk-chain-upload-note">需同时选择同名 .dbf / .shx / .prj</div>
                </div>

                <div class="risk-chain-upload-card">
                  <div class="risk-chain-upload-title">细化沟谷 SHP</div>
                  <el-input
                    v-model="fileNameGullyDam"
                    placeholder="shp / dbf / shx / prj / cpg / zip"
                    class="gbm-file-input"
                  >
                    <template #append>
                      <el-upload
                        ref="uploadRefGullyDam"
                        action="#"
                        name="file"
                        :auto-upload="false"
                        :multiple="true"
                        :show-file-list="false"
                        accept=".shp,.dbf,.shx,.prj,.cpg,.zip"
                        @change="handleFileChangeGullyDam"
                      >
                        <el-button class="gbm-upload-trigger" @click.stop="triggerUploadGullyDam">
                          <i class="iconfont icon-daoru"></i>
                        </el-button>
                      </el-upload>
                    </template>
                  </el-input>
                  <div class="risk-chain-upload-note">需包含 Qm / Bm / Qb / Bb / theta_deg</div>
                </div>
              </div>

              <p class="gbm-section-label">2. 易发性缺失字段默认值</p>
              <el-form :model="form_BGM" label-position="top" class="form_gbm gbm-form">
                <div class="gbm-param-row">
                  <el-form-item label="坡向" label-position="center" label-width="72px">
                    <el-input v-model="form_BGM.aspect" placeholder="150" style="width: 72px" />
                  </el-form-item>
                  <el-form-item label="曲率" label-position="center" label-width="60px">
                    <el-input v-model="form_BGM.curvature" placeholder="0.002" style="width: 72px" />
                  </el-form-item>
                  <el-form-item label="断层距离" label-position="left" label-width="90px">
                    <el-input v-model="form_BGM.fault_distance" placeholder="30000" style="width: 72px" />
                  </el-form-item>
                </div>
                <div class="gbm-param-row">
                  <el-form-item label="NDVI" label-position="center" label-width="72px">
                    <el-input v-model="form_BGM.ndvi" placeholder="0.001" style="width: 72px" />
                  </el-form-item>
                  <el-form-item label="降雨量" label-position="center" label-width="70px">
                    <el-input v-model="form_BGM.rainfall" placeholder="700" style="width: 72px" />
                  </el-form-item>
                  <el-form-item label="起伏度" label-position="left" label-width="90px">
                    <el-input v-model="form_BGM.relief_amplitude" placeholder="250" style="width: 72px" />
                  </el-form-item>
                </div>

                <p class="gbm-section-label">3. 堵江判据参数</p>
                <div class="gbm-param-row">
                  <el-form-item label="CF阈值" label-position="left" label-width="90px">
                    <el-select v-model="gullyDamThresholdMode" style="width: 142px">
                      <el-option label="基准 -8.572" value="-8.572" />
                      <el-option label="收紧5%" value="-9.0006" />
                      <el-option label="收紧10%" value="-9.4292" />
                      <el-option label="自定义" value="custom" />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="泥石流密度 γb" label-position="left" label-width="100px">
                    <el-input v-model="gullyDamDefaultGammaB" type="number" style="width: 72px" />
                  </el-form-item>
                  <el-form-item label="主河水密度 γm" label-position="left" label-width="100px">
                    <el-input v-model="gullyDamDefaultGammaM" type="number" style="width: 72px" />
                  </el-form-item>
                </div>
                <el-form-item v-if="gullyDamThresholdMode === 'custom'" label="自定义 CF 阈值" class="gully-dam-wide-field">
                  <el-input v-model="gullyDamCustomThreshold" type="number" />
                </el-form-item>

                <el-form-item class="gbm-actions">
                  <el-button
                    type="primary"
                    class="gbm-submit"
                    :loading="riskChainRunning"
                    @click="submitRiskChainAll"
                  >
                    一键运行链式分析
                  </el-button>
                  <el-button class="gbm-cancel" @click="resetRiskChainState">重置</el-button>
                </el-form-item>
              </el-form>

              <div v-if="riskChainRunning" class="risk-chain-progress">
                <span class="risk-chain-progress-dot"></span>
                {{ riskChainStep || '正在准备链式分析...' }}
              </div>

              <div v-if="riskChainStage1Result" class="risk-chain-summary">
                <div class="risk-chain-summary-head">
                  <span>链式分析结果</span>
                </div>
                <div class="risk-chain-levels">
                  <div v-for="item in riskChainLevelRows" :key="item.level" :class="'lv-' + item.level">
                    <b>{{ item.count }}</b><span>{{ item.level }}</span>
                  </div>
                </div>
                <div class="risk-chain-lock">
                  已锁定高/极高易发流域 <b>{{ riskChainStage1Result.highCount }}</b> 个，
                  可用关联编号 <b>{{ riskChainHighBasinCodes.length }}</b> 个
                </div>
                <div v-if="riskChainStage2Result" class="risk-chain-stage2-stats">
                  <span>上游计算 <b>{{ riskChainStage2Result.totalCount }}</b></span>
                  <span>链式匹配 <b>{{ riskChainStage2Result.matchedCount }}</b></span>
                  <span>可能堵江 <b>{{ riskChainStage2Result.summary?.dam || 0 }}</b></span>
                </div>
              </div>
              <div v-else class="risk-chain-empty">
                一次性上传两个 SHP 后运行。地图结果面可直接点击，展开流域—沟谷—CF—最终等级链式信息。
              </div>
            </div>
          </el-dialog>
        </div>
        <IceRockRiskChainDialog />
        <!-- 静态数据卡片：冰川泥石流风险源（已隐藏） -->
        <div v-if="false" class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-popover width="360" trigger="click" placement="right-start" popper-class="data-layer-popover">
            <template #reference>
              <el-button :plain="true"
                ><span>冰川泥石流灾害链风险源</span>
                <span v-if="dataLayerCount(RISK_GLACIER_LEAF_IDS)" class="data-layer-count"
                  >{{ dataLayerCount(RISK_GLACIER_LEAF_IDS) }}/{{ RISK_GLACIER_LEAF_IDS.length }}</span
                ></el-button
              >
            </template>
            <div class="data-layer-panel">
              <div class="data-layer-panel-head">
                <span>冰川泥石流风险源</span>
                <span class="data-layer-panel-actions">
                  <a href="#" @click.prevent="selectAllDataLayers(RISK_GLACIER_LEAF_IDS, true)">全选</a>
                  <a href="#" @click.prevent="selectAllDataLayers(RISK_GLACIER_LEAF_IDS, false)">清空</a>
                </span>
              </div>
              <p class="data-layer-panel-hint">
                按“冰川泥石流发生—沟道输移·汇入主河—堆积堵塞主河—堰塞溃决致灾”浏览；勾选后与资源目录同步加载。
              </p>
              <el-tree
                ref="glacierRiskTreeRef"
                class="data-layer-tree"
                :data="glacierRiskTreeData"
                :props="{ label: 'name', children: 'children' }"
                node-key="id"
                show-checkbox
                default-expand-all
                :expand-on-click-node="false"
                @check="handleGlacierRiskTreeCheck"
              />
            </div>
          </el-popover>
        </div>
      </div>
      <!-- 灾害链模拟模块  -->
      <div class="theme theme--chain-simulation-order">
        <div class="title">灾害链模拟</div>
        <img id="bar" src="../assets/img/left_line.png" alt="" />
        <div class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="dialogAlpha = true"
            ><span>冰川泥石流灾害链全过程模拟</span></el-button
          >
          <el-dialog
            v-model="dialogAlpha"
            :width="simulationMode === 'kuijue' ? '820px' : '660px'"
            :close-on-click-modal="false"
            class="dialog_quanyu dialog_fullRisk"
            @open="handleChainSimulationDialogOpen"
          >
            <template #header>
              <div class="model-dialog-header">
                <div class="model-dialog-heading">
                  <span class="model-dialog-title">{{ activeChainSimulationConfig.title }}</span>
                  <span class="model-dialog-subtitle">{{ activeChainSimulationConfig.subtitle }}</span>
                </div>
                <el-tooltip content="查看参数说明" placement="top">
                  <el-icon class="help-icon" @click="openChainSimulationHelp">
                    <QuestionFilled />
                  </el-icon>
                </el-tooltip>
              </div>
            </template>
            <div class="seismic-mode-switch chain-simulation-mode-switch">
              <span class="seismic-mode-label">模拟类型</span>
              <el-radio-group v-model="simulationMode" size="small">
                <el-radio value="glacier">冰川泥石流灾害链全过程模拟</el-radio>
                <el-radio value="kuijue">堵江溃决灾害链模型</el-radio>
              </el-radio-group>
            </div>
            <template v-if="simulationMode === 'glacier'">
            <el-dialog
              v-model="openHelpDialog_alpha"
              class="model-help-dialog"
              width="900px"
              :close-on-click-modal="false"
              top="70px"
            >
              <template #title>
                <div class="model-help-head">
                  <span class="model-help-title">冰川泥石流灾害链全过程模拟</span>
                  <span class="model-help-subtitle">参数说明</span>
                </div>
              </template>
              <div class="help-body">
                <h2>一、功能目的</h2>
                <p>先计算泥石流启动物源空间分布，再将结果自动重投影为 h.asc，并以其作为物源继续运行深度平均二维动力学模型，完成启动物源—运动—堆积全过程模拟。</p>
                <h2>二、界面输入参数</h2>
                <table>
                  <tbody>
                    <tr><td>参数</td><td>格式 / 取值</td><td>默认值</td><td>说明</td></tr>
                    <tr><td>降雨栅格路径</td><td>.tif / .tiff，可多选</td><td>后端默认序列</td><td>当前用于记录；实际计算按部署端默认路径读取</td></tr>
                    <tr><td>温度栅格路径</td><td>.tif / .tiff，可多选</td><td>后端默认序列</td><td>当前用于记录；实际计算按部署端默认路径读取</td></tr>
                    <tr><td>体积含冰量</td><td>0–1</td><td>0.2</td><td>进入 SDP 物源启动计算</td></tr>
                    <tr><td>地形高程 z.asc</td><td>.asc</td><td>必填</td><td>动力学计算底床；SDP 结果会自动重投影生成 h.asc</td></tr>
                    <tr><td>时间步长 / 时间范围</td><td>秒</td><td>10 / 200</td><td>动力学输出节拍与模拟总时长</td></tr>
                    <tr><td>物源厚度比例</td><td>%</td><td>100</td><td>SDP 物源厚度保留比例，100 = 不削薄</td></tr>
                  </tbody>
                </table>
                <p>点击一次运行后，系统先执行 SDP 物源启动计算，再用其结果自动生成 h.asc，随后继续执行冰川泥石流动力学计算。</p>
              </div>
            </el-dialog>
            <p class="quanyu-section-label">物源启动参数</p>
            <el-form label-position="top" class="quanyu-form">
              <el-form-item label="降雨栅格路径" class="quanyu-file-field">
                <el-input v-model="fileNameRain" placeholder="选择降雨 tif 文件（可多选）" readonly>
                  <template #append>
                    <el-upload
                      ref="uploadRainRef"
                      :auto-upload="false"
                      :show-file-list="false"
                      :multiple="true"
                      accept=".tif,.tiff"
                      @change="handleFileRain"
                    >
                      <el-button class="quanyu-upload-trigger" @click.stop="triggerUploadRain">
                        <i class="iconfont icon-daoru"></i>
                      </el-button>
                    </el-upload>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item label="温度栅格路径" class="quanyu-file-field">
                <el-input v-model="fileNameTemp" placeholder="选择温度 tif 文件（可多选）" readonly>
                  <template #append>
                    <el-upload
                      ref="uploadTempRef"
                      :auto-upload="false"
                      :show-file-list="false"
                      :multiple="true"
                      accept=".tif,.tiff"
                      @change="handleFileTemp"
                    >
                      <el-button class="quanyu-upload-trigger" @click.stop="triggerUploadTemp">
                        <i class="iconfont icon-daoru"></i>
                      </el-button>
                    </el-upload>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item label="体积含冰量" class="quanyu-file-field">
                <el-input v-model="formSDP.ice_content" type="number" step="0.01" placeholder="0.2" />
              </el-form-item>
            </el-form>
            <div class="avainit-chain-divider">
              <div>
                <span class="avainit-field-caption">动力学参数</span>
                <span class="avainit-location-hint">SDP 完成后自动生成 h.asc 并继续计算</span>
              </div>
            </div>
            <el-form label-position="top" class="quanyu-form">
              <el-form-item
                v-for="item in alphaVisibleFileItems"
                :key="item.key"
                :label="item.label"
                class="quanyu-file-field"
              >
                <el-input v-model="alphaFileNames[item.key]" :placeholder="item.placeholder" readonly>
                  <template #append>
                    <el-upload
                      :ref="el => { if (el) alphaUploadRefs[item.key] = el }"
                      :auto-upload="false"
                      :show-file-list="false"
                      accept=".asc,.txt"
                      @change="(f, fs) => handleAlphaFile(item.key, f, fs)"
                    >
                      <el-button class="quanyu-upload-trigger" @click.stop="triggerAlphaUpload(item.key)">
                        <i class="iconfont icon-daoru"></i>
                      </el-button>
                    </el-upload>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item label="时间步长 (s)" class="quanyu-file-field">
                <el-input v-model="alphaTimeStep" placeholder="10" />
              </el-form-item>
              <el-form-item label="时间范围 (s)" class="quanyu-file-field">
                <el-input v-model="alphaDuration" placeholder="200" />
              </el-form-item>
              <el-form-item label="物源厚度比例 (%)" class="quanyu-file-field">
                <el-input v-model="alphaThicknessRatio" placeholder="100" />
              </el-form-item>
              <el-form-item label="模拟名称" class="quanyu-file-field">
                <el-input v-model="alphaSimName" placeholder="例如：色东普-启动物源至动力学全过程" maxlength="60" />
              </el-form-item>
              <el-form-item class="quanyu-note">
                <span>100 = 完整使用 SDP 物源厚度；数值越小初始物源越薄，下泄与堆积规模越小。</span>
              </el-form-item>
              <el-form-item class="quanyu-actions">
                <el-button
                  class="quanyu-submit"
                  type="primary"
                  :loading="sdpAlphaChainRunning"
                  @click="submitSdpAlphaChain"
                >
                  开始全过程模拟
                </el-button>
                <el-button class="quanyu-cancel" @click="openAlphaHistory">动力学历史</el-button>
                <el-button class="quanyu-cancel" @click="openSdpHistory('preview')">物源历史</el-button>
                <el-button class="quanyu-cancel" @click="dialogAlpha = false">取消</el-button>
              </el-form-item>
            </el-form>
            <el-dialog
              v-model="alphaHistoryVisible"
              class="model-help-dialog"
              width="980px"
              :close-on-click-modal="false"
              top="80px"
            >
              <template #title>
                <div class="model-help-head">
                  <span class="model-help-title">冰川泥石流灾害链全过程模拟 · 历史记录</span>
                  <span class="model-help-subtitle">选择任意一次基准工况结果直接回放</span>
                </div>
              </template>
              <div class="help-body">
                <p v-if="alphaHistoryLoading" style="margin: 6px 0">历史记录读取中...</p>
                <p v-else-if="!alphaHistoryItems.length" style="margin: 6px 0">暂无历史模拟记录。</p>
                <table v-else class="pro-history-table">
                  <thead>
                    <tr>
                      <th>运行时间</th>
                      <th>名称</th>
                      <th>任务号</th>
                      <th>帧数</th>
                      <th>最大流深 (m)</th>
                      <th>时间范围 (s)</th>
                      <th>物源比例 (%)</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="item in alphaHistoryItems" :key="item.jobId">
                      <td>{{ item.createdAtText }}</td>
                      <td>{{ item.name || '—' }}</td>
                      <td class="history-jobid">{{ item.jobId }}</td>
                      <td>{{ item.frameCount }}</td>
                      <td>{{ Number(item.globalMax || 0).toFixed(2) }}</td>
                      <td>{{ item.duration || '—' }}</td>
                      <td>{{ item.sourceThicknessRatio != null ? item.sourceThicknessRatio : '—' }}</td>
                      <td>
                        <el-button
                          v-if="alphaHistoryPlayable(item)"
                          link
                          type="primary"
                          :loading="historyDetailLoadingJobId === item.jobId"
                          :disabled="!!historyDetailLoadingJobId && historyDetailLoadingJobId !== item.jobId"
                          @click="loadAlphaHistory(item)"
                          >加载</el-button
                        >
                        <span v-else style="opacity: 0.55">缺少坐标</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </el-dialog>
            </template>
            <template v-else>
            <el-dialog
              v-model="openHelpDialog_kuijue"
              class="model-help-dialog"
              width="900px"
              :close-on-click-modal="false"
              top="70px"
            >
              <template #title>
                <div class="model-help-head">
                  <span class="model-help-title">堵江溃决灾害链模型</span>
                  <span class="model-help-subtitle">参数说明</span>
                </div>
              </template>
              <div class="help-body">
                <h2>一、功能目的</h2>
                <p>围绕泥石流运动、堰塞湖形成和溃决洪水传播全过程，配置地形、溃口位置及三阶段参数并加载对应示例帧。</p>
                <h2>二、界面输入参数</h2>
                <table>
                  <tbody>
                    <tr><td>参数</td><td>格式 / 取值</td><td>说明</td></tr>
                    <tr><td>地形高程数据 DEM</td><td>.tif / .tiff</td><td>用于确认模拟区域地形</td></tr>
                    <tr><td>溃口位置</td><td>地图选点</td><td>在地图上选择溃口经纬度</td></tr>
                    <tr><td>阶段一 · 堰塞湖形成</td><td>数值</td><td>初始水深、上游入湖流量、泥沙体积分数、坝体渗透系数</td></tr>
                    <tr><td>阶段二 · 溃口发展与溃决</td><td>数值</td><td>初始溃口宽度、下切速率、曼宁糙率</td></tr>
                    <tr><td>阶段三 · 溃决洪水传播</td><td>数值</td><td>计算网格分辨率、模拟总时长、下游河床坡度</td></tr>
                  </tbody>
                </table>
                <p>以下三阶段参数用于完善方案输入界面，仅作输入展示，不参与当前示例帧的计算逻辑。</p>
              </div>
            </el-dialog>
              <el-form :model="formKuijue" label-position="top" class="form_flood form_avainit kuijue-stage-form">
                <el-form-item label="地形高程数据 DEM" class="form1_flood" style="grid-column: 1 / -1">
                  <el-input v-model="kuijueDemName" placeholder="上传 .tif / .tiff" readonly>
                    <template #append>
                      <el-upload
                        ref="kuijueDemUploadRef"
                        :auto-upload="false"
                        :show-file-list="false"
                        accept=".tif,.tiff"
                        @change="handleKuijueDem"
                      >
                        <el-button class="quanyu-upload-trigger" @click.stop="triggerKuijueDem">
                          <i class="iconfont icon-daoru"></i>
                        </el-button>
                      </el-upload>
                    </template>
                  </el-input>
                </el-form-item>
                <el-form-item label="溃口位置" class="form1_flood" style="grid-column: 1 / -1">
                  <div class="kuijue-breach-picker">
                    <el-button type="primary" plain @click="startKuijueBreachPick">
                      在地图上选取溃口位置
                    </el-button>
                    <span v-if="formKuijue.breach_lon && formKuijue.breach_lat" class="kuijue-breach-coord">
                      经度 {{ formKuijue.breach_lon }}，纬度 {{ formKuijue.breach_lat }}
                    </span>
                    <span v-else class="kuijue-breach-empty">尚未选取</span>
                  </div>
                </el-form-item>

                <div class="kuijue-input-note">
                  以下三阶段参数用于完善方案输入界面，仅作输入展示，不参与当前示例帧的计算逻辑。
                </div>

                <section class="kuijue-stage-card kuijue-stage-card--lake">
                  <div class="kuijue-stage-head">
                    <span class="kuijue-stage-index">阶段一</span>
                    <div>
                      <strong>堰塞湖形成</strong>
                      <p>描述上游来流、初始蓄水与坝体渗流条件</p>
                    </div>
                  </div>
                  <div class="kuijue-stage-grid">
                    <el-form-item label="初始水深 (m)" class="form1_flood">
                      <el-input v-model="formKuijue.initial_depth" placeholder="0" />
                    </el-form-item>
                    <el-form-item label="上游入湖流量 (m³/s)" class="form1_flood">
                      <el-input v-model="formKuijue.inflow_discharge" placeholder="800" />
                    </el-form-item>
                    <el-form-item label="泥沙体积分数 (%)" class="form1_flood">
                      <el-input v-model="formKuijue.sediment_fraction" placeholder="25" />
                    </el-form-item>
                    <el-form-item label="坝体渗透系数 (m/s)" class="form1_flood">
                      <el-input v-model="formKuijue.dam_permeability" placeholder="0.0008" />
                    </el-form-item>
                  </div>
                </section>

                <section class="kuijue-stage-card kuijue-stage-card--breach">
                  <div class="kuijue-stage-head">
                    <span class="kuijue-stage-index">阶段二</span>
                    <div>
                      <strong>溃口发展与溃决</strong>
                      <p>描述溃口几何、下切过程和溃决水量</p>
                    </div>
                  </div>
                  <div class="kuijue-stage-grid">
                    <el-form-item v-if="false" label="溃决洪水总水量 (m³)" class="form1_flood">
                      <el-input v-model="formKuijue.total_volume" placeholder="请输入总水量" />
                    </el-form-item>
                    <el-form-item label="初始溃口宽度 (m)" class="form1_flood">
                      <el-input v-model="formKuijue.breach_width" placeholder="30" />
                    </el-form-item>
                    <el-form-item label="溃口下切速率 (m/min)" class="form1_flood">
                      <el-input v-model="formKuijue.breach_erosion_rate" placeholder="0.6" />
                    </el-form-item>
                    <el-form-item label="溃口段曼宁糙率" class="form1_flood">
                      <el-input v-model="formKuijue.manning" placeholder="0.035" />
                    </el-form-item>
                  </div>
                </section>

                <section class="kuijue-stage-card kuijue-stage-card--flood">
                  <div class="kuijue-stage-head">
                    <span class="kuijue-stage-index">阶段三</span>
                    <div>
                      <strong>溃决洪水传播</strong>
                      <p>描述下游河道传播、计算网格和模拟时序</p>
                    </div>
                  </div>
                  <div class="kuijue-stage-grid">
                    <el-form-item label="计算网格分辨率 (m)" class="form1_flood">
                      <el-input v-model="formKuijue.grid_resolution" placeholder="10" />
                    </el-form-item>
                    <el-form-item label="模拟总时长 (s)" class="form1_flood">
                      <el-input v-model="formKuijue.duration" placeholder="3600" />
                    </el-form-item>
                    <el-form-item label="下游河床坡度" class="form1_flood">
                      <el-input v-model="formKuijue.channel_slope" placeholder="0.012" />
                    </el-form-item>
                    <el-form-item v-if="false" label="洪水峰值流量 (m³/s)" class="form1_flood">
                      <el-input v-model="formKuijue.peak_discharge" placeholder="2500" />
                    </el-form-item>
                  </div>
                </section>
                <div class="avainit-actions">
                  <el-button class="avainit-cancel" @click="dialogAlpha = false">取消</el-button>
                  <el-button
                    type="primary"
                    class="avainit-submit"
                    :loading="kuijueLoading"
                    @click="submitKuijue"
                  >
                    运行
                  </el-button>
                </div>
              </el-form>
            </template>
          </el-dialog>
        </div>
        <!-- 冰岩崩动力学模型（测试）：暂时隐藏，保留代码备查 -->
        <div v-if="false" class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="dialogVisible2Test = true"
            ><span>冰岩崩动力学模型（测试）</span></el-button
          >
          <el-dialog
            v-model="dialogVisible2Test"
            title="冰岩崩动力学模型（测试）"
            width="500"
            :close-on-click-modal="false"
            class="dialog_flood"
            @open="resetFloodTestInputs"
          >
            <template #header>
              <div style="display:flex;align-items:center;justify-content:space-between;width:100%">
                <span style="color:#ffffff;font-size:24px">冰岩崩动力学模型（测试）</span>
              </div>
            </template>
            <div style="display:flex;align-items:center;gap:12px;margin:6px 0 10px 24px">
              <span style="color:#aaa;font-size:14px">渲染方案：</span>
              <el-radio-group v-model="renderMethod" size="small">
                <el-radio value="debrisflow">DebrisFlow</el-radio>
                <el-radio value="watersimulation">WaterSimulate</el-radio>
                <el-radio value="sph">SPH</el-radio>
              </el-radio-group>
            </div>
            <p id="name_par_gbm" style="margin-left:24px;margin-top:-17px;font-size:18px;color:#2763ca">模型参数</p>
            <el-form :model="form2Test" label-width="auto" style="max-width:600px" class="form_flood">
              <el-form-item label="基底摩擦" class="form1_flood">
                <el-input v-model="form2Test.bed" placeholder="20" />
              </el-form-item>
              <el-form-item label="曼宁摩擦系数" class="form1_flood">
                <el-input v-model="form2Test.nn" placeholder="20" />
              </el-form-item>
              <el-form-item label="网格长度" class="form1_flood">
                <el-input v-model="form2Test.dx" placeholder="20" />
              </el-form-item>
              <el-form-item label="网格宽度" class="form1_flood">
                <el-input v-model="form2Test.dy" placeholder="20" />
              </el-form-item>
              <el-form-item label="滑坡密度" class="form1_flood">
                <el-input v-model="form2Test.rous" placeholder="20" />
              </el-form-item>
              <el-form-item label="河水密度" class="form1_flood">
                <el-input v-model="form2Test.rouf" placeholder="20" />
              </el-form-item>
              <el-form-item label="输出间距" class="form1_flood">
                <el-input v-model="form2Test.interval" placeholder="20" />
              </el-form-item>
              <el-form-item label="计算时间" class="form1_flood">
                <el-input v-model="form2Test.Tmax" placeholder="20" />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="onSubmit2Test" class="b_ex_avaflow">运行</el-button>
                <el-button @click="dialogVisible2Test = false">取消</el-button>
              </el-form-item>
            </el-form>
          </el-dialog>
        </div>
        <div class="box box-used p_bottom avalanche-simulation-entry">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="dialog_avainit = true">
            <span>冰岩崩灾害链全过程模拟</span>
          </el-button>
          <el-dialog
            v-model="dialog_avainit"
            title="冰岩崩灾害链全过程模拟"
            width="760"
            :close-on-click-modal="false"
            class="dialog_avainit"
            @open="resetAvainitInputs"
          >
            <template #header>
              <div class="avainit-header">
                <div class="avainit-header-text">
                  <span class="avainit-title">冰岩崩灾害链全过程模拟</span>
                  <span class="avainit-subtitle">起动判稳 + 动力学过程参数配置</span>
                </div>
                <el-tooltip content="查看参数说明" placement="top">
                  <el-icon
                    class="help-icon"
                    @click="openHelpDialog_avainit = true"
                  >
                    <QuestionFilled />
                  </el-icon>
                </el-tooltip>
              </div>
            </template>
              <el-dialog
                v-model="openHelpDialog_avainit"
                class="model-help-dialog"
                width="1200px"
                :close-on-click-modal="false"
                top="70px"
              >
                <template #title>
                  <div class="model-help-head">
                    <span class="model-help-title">冰岩崩灾害链全过程模拟</span>
                    <span class="model-help-subtitle">参数说明</span>
                  </div>
                </template>
                <div id="avainit-model-info" class="help-body">
                  <h2>一、功能目的</h2>
                  <p>面向冰川区冰—岩组合边坡，先按顺层滑移、反倾倾倒、楔形滑移三类模式计算源区稳定系数；判定失稳后，自动生成动力学输入并连续模拟冰岩崩—泥石流的运动、输移与堆积过程。</p>
                  <h2>二、通用参数</h2>
                  <table>
                    <tbody>
                      <tr><td>参数</td><td>单位 / 取值</td><td>说明</td></tr>
                      <tr><td>破坏模式</td><td>顺层 / 反倾 / 楔形</td><td>切换后使用对应模式的参数组合</td></tr>
                      <tr><td>源区范围</td><td>地图手绘多边形</td><td>面积、形心和动力学模型输入范围均由手绘边界确定</td></tr>
                      <tr><td>初始冰厚度</td><td>m</td><td>在顺层、反倾、楔形对应表单中分别填写</td></tr>
                      <tr><td>物源比例</td><td>%</td><td>启动后进入动力学模型的物源比例</td></tr>
                    </tbody>
                  </table>
                  <h2>三、分模式参数</h2>
                  <h3>（一）顺层滑移</h3>
                  <table>
                    <tbody>
                      <tr><td>参数</td><td>单位</td><td>说明</td></tr>
                      <tr><td>融冰时长</td><td>h</td><td>融冰过程持续时间</td></tr>
                      <tr><td>边坡角度</td><td>°</td><td>坡面倾角</td></tr>
                      <tr><td>滑面角</td><td>°</td><td>滑面与水平面的夹角</td></tr>
                      <tr><td>裂隙高度</td><td>m</td><td>后缘裂隙充水高度</td></tr>
                      <tr><td>滑面长度 L0</td><td>m</td><td>滑面段长度</td></tr>
                      <tr><td>岩桥长度 L2</td><td>m</td><td>滑面后部岩桥长度，总长度 L=L0+L2</td></tr>
                      <tr><td>宽度 L3</td><td>m</td><td>新版参考软件新增参数，用于记录计算宽度</td></tr>
                      <tr><td>岩体粘聚力</td><td>MPa</td><td>程序内部按 0.2 倍自动派生滑面内聚力</td></tr>
                      <tr><td>岩体内摩擦角</td><td>°</td><td>程序内部按 0.5×tan(φ) 自动派生滑面摩擦参数</td></tr>
                      <tr><td>岩体重度</td><td>kN/m³</td><td>冰—岩体自重计算参数</td></tr>
                      <tr><td>裂隙渗透系数</td><td>m/s</td><td>裂隙水渗流衰减参数</td></tr>
                    </tbody>
                  </table>
                  <h3>（二）反倾倾倒</h3>
                  <table>
                    <tbody>
                      <tr><td>参数</td><td>单位</td><td>说明</td></tr>
                      <tr><td>融冰时长</td><td>h</td><td>融冰过程持续时间</td></tr>
                      <tr><td>边坡角度 / 反倾角</td><td>°</td><td>控制反倾坡面几何和倾倒方向</td></tr>
                      <tr><td>边坡高度 / 层面间隔</td><td>m</td><td>用于沿坡面划分倾倒计算条带</td></tr>
                      <tr><td>岩桥长度 L1</td><td>m</td><td>区分岩桥段和裂隙段的抗拉强度</td></tr>
                      <tr><td>宽度 L2</td><td>m</td><td>新版参考软件新增参数，用于记录计算宽度</td></tr>
                      <tr><td>裂隙抗拉强度</td><td>MPa</td><td>裂隙段条带抗拉强度</td></tr>
                      <tr><td>岩石抗拉强度</td><td>MPa</td><td>岩桥段条带抗拉强度</td></tr>
                      <tr><td>岩体重度 / 渗透系数</td><td>kN/m³ / m/s</td><td>自重和渗流参数</td></tr>
                    </tbody>
                  </table>
                  <h3>（三）楔形滑移</h3>
                  <table>
                    <tbody>
                      <tr><td>参数</td><td>单位</td><td>说明</td></tr>
                      <tr><td>融冰时长 / 边坡角度</td><td>h / °</td><td>融冰过程与坡面几何参数</td></tr>
                      <tr><td>法向量 / 面积</td><td>— / m²</td><td>定义两组结构面及楔体滑面面积</td></tr>
                      <tr><td>边坡高度 / 裂隙长度</td><td>m</td><td>楔体几何与后缘参数</td></tr>
                      <tr><td>岩桥长度</td><td>m</td><td>决定岩桥段面积和强度分担比例</td></tr>
                      <tr><td>岩石内聚力、内摩擦角</td><td>MPa / °</td><td>仅输入岩石强度，程序内部自动派生滑面强度</td></tr>
                      <tr><td>岩体重度 / 渗透系数</td><td>kN/m³ / m/s</td><td>自重和渗流参数</td></tr>
                    </tbody>
                  </table>
                  <h2>四、动力学参数</h2>
                  <table>
                    <tbody>
                      <tr><td>参数</td><td>单位</td><td>说明</td></tr>
                      <tr><td>基底摩擦角</td><td>rad</td><td>控制运动阻力，数值越大越容易停止</td></tr>
                      <tr><td>曼宁摩擦系数</td><td>—</td><td>控制流速与下泄过程</td></tr>
                      <tr><td>网格长度 / 网格宽度</td><td>m</td><td>动力学计算网格尺寸</td></tr>
                      <tr><td>滑坡密度 / 河水密度</td><td>kg/m³</td><td>固相和液相的密度参数</td></tr>
                      <tr><td>输出间距 / 计算时间</td><td>s</td><td>逐时刻出图节拍和总模拟时长</td></tr>
                      <tr><td>物源厚度比例</td><td>%</td><td>动力学输入的物源层厚度保留比例，100 表示不削薄</td></tr>
                    </tbody>
                  </table>
                  <h2>五、运行与结果</h2>
                  <ul>
                    <li>手绘源区并上传 DEM，选择破坏模式，依次填写起动参数和动力学参数。</li>
                    <li>点击“开始全过程模拟”：稳定时停止并展示稳定系数；失稳时自动生成源区厚度 ASC，继续运行冰岩崩动力学模型并播放流动过程。</li>
                    <li>注：内聚力/抗拉强度输入单位为 MPa，程序内部按参考软件换算为 Pa。</li>
                  </ul>
                </div>              </el-dialog>
                          <el-dialog
                v-model="proHistoryVisible"
                class="model-help-dialog"
                width="1020px"
                :close-on-click-modal="false"
                top="80px"
              >
                <template #title>
                  <div class="model-help-head">
                    <span class="model-help-title">冰岩崩灾害链全过程模拟 · 历史记录</span>
                    <span class="model-help-subtitle">加载任意一次完整过程结果并在三维场景中回放</span>
                  </div>
                </template>
                <div class="help-body">
                  <p v-if="proHistoryLoading" style="margin: 6px 0">历史记录读取中...</p>
                  <p v-else-if="!proHistoryItems.length" style="margin: 6px 0">暂无可回放的历史模拟记录。</p>
                  <table v-else class="pro-history-table">
                    <thead>
                      <tr>
                        <th>运行时间</th>
                        <th>名称</th>
                        <th>任务号</th>
                        <th>帧数</th>
                        <th>最大厚度 (m)</th>
                        <th>时长 (s)</th>
                        <th>间隔 (s)</th>
                        <th>工况</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="item in proHistoryItems" :key="item.jobId">
                        <td>{{ item.createdAtText }}</td>
                        <td>{{ item.name || '—' }}</td>
                        <td class="history-jobid">{{ item.jobId }}</td>
                        <td>{{ item.frameCount }}</td>
                        <td>{{ Number(item.globalMax || 0).toFixed(1) }}</td>
                        <td>{{ item.tmax }}</td>
                        <td>{{ item.interval }}</td>
                        <td>{{ proHistoryCondition(item) }}</td>
                        <td>
                          <el-button
                            v-if="proHistoryPlayable(item)"
                            link
                            type="primary"
                            :loading="historyDetailLoadingJobId === item.jobId"
                            :disabled="!!historyDetailLoadingJobId && historyDetailLoadingJobId !== item.jobId"
                            @click="loadProHistory(item)"
                            >加载</el-button
                          >
                          <span v-else style="opacity: 0.55">缺少坐标</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </el-dialog>
<div class="avainit-mode-row">
              <span class="avainit-field-caption">破坏模式</span>
              <el-radio-group v-model="radio_avainit" size="large">
                <el-radio :value="1">顺层</el-radio>
                <el-radio :value="2">反倾</el-radio>
                <el-radio :value="3">楔形</el-radio>
              </el-radio-group>
            </div>
                        <div class="avainit-location">
              <div class="avainit-location-head">
                <span class="avainit-field-caption">源区范围</span>
                <span class="avainit-location-hint">在地图上依次点击绘制封闭多边形，右键或 Esc 结束</span>
              </div>
              <div class="avainit-region-row">
                <el-button
                  size="small"
                  type="primary"
                  :plain="!avainitDrawing"
                  @click="startAvainitRegionDraw"
                >
                  {{ avainitDrawing ? '正在绘制…' : avainitPolygon.length ? '重新绘制源区' : '在地图上绘制源区' }}
                </el-button>
                <el-button v-if="avainitPolygon.length" size="small" @click="clearAvainitPolygon">
                  清除
                </el-button>
                <span class="avainit-region-summary">{{ avainitRegionSummary }}</span>
              </div>
            </div>
            <div class="avainit-location">
              <div class="avainit-location-head">
                <span class="avainit-field-caption">启动参数</span>
                <span class="avainit-location-hint">物源比例作用于全部破坏模式；初始冰厚度在对应模式参数中填写</span>
              </div>
              <div class="avainit-location-grid">
                <div class="avainit-location-item">
                  <span>物源比例 (%)</span>
                  <el-input v-model="avainitSourceRatio" placeholder="100" />
                </div>
              </div>
              <div class="avainit-dem-row">
                <el-input
                  v-model="avainitDemName"
                  placeholder="必填：上传地形 DEM（.tif/.tiff/.asc/.txt）"
                  readonly
                >
                  <template #append>
                    <el-upload
                      ref="avainitDemUploadRef"
                      :auto-upload="false"
                      :show-file-list="false"
                      accept=".tif,.tiff,.asc,.txt"
                      @change="handleAvainitDem"
                    >
                      <el-button class="quanyu-upload-trigger" @click.stop="triggerAvainitDem">
                        <i class="iconfont icon-daoru"></i>
                      </el-button>
                    </el-upload>
                  </template>
                </el-input>
                <div
                  style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 4px;color:#bfd8f7;font-size:12px"
                >
                  <span>外围计算域补全</span>
                  <el-switch v-model="avainitCesiumFill" inline-prompt active-text="开启" inactive-text="关闭" />
                  <template v-if="avainitCesiumFill">
                    <span>下游扩展</span>
                    <el-input v-model="avainitDownstreamExtensionM" style="width:104px" size="small" />
                    <span>m</span>
                  </template>
                </div>
                <div
                  v-if="avainitCesiumFill && avainitCesiumProgress"
                  style="color:#8fc8ff;font-size:12px;margin-bottom:4px"
                >
                  Cesium 地形采样 {{ avainitCesiumProgress.cached ? '已命中缓存' : avainitCesiumProgress.percent + '%' }}
                </div>                <span class="avainit-region-summary">{{ avainitDemHint }}</span>
              </div>
            </div>
<el-form
              :model="form_avainit"
              label-position="top"
              class="form_flood form_avainit"
              v-if="radio_avainit == 1"
            >
              <el-form-item label="坡角度 (α °)" class="form1_flood">
                <el-input v-model="form_avainit.slope_angle" placeholder="60" />
              </el-form-item>
              <el-form-item label="初始冰厚度 (h冰 m)" class="form1_flood">
                <el-input v-model="form_avainit.ice_thickness" placeholder="4" />
              </el-form-item>
              <el-form-item label="滑面角 (β °)" class="form1_flood">
                <el-input v-model="form_avainit.slide_angle" placeholder="15" />
              </el-form-item>
              <el-form-item label="裂隙高度 (h裂隙 m)" class="form1_flood">
                <el-input v-model="form_avainit.fissure_height" placeholder="10" />
              </el-form-item>
              <el-form-item label="融冰时长 (t h)" class="form1_flood">
                <el-input v-model="form_avainit.melt_duration" placeholder="240" />
              </el-form-item>
              <el-form-item label="滑面长度 (L1 m)" class="form1_flood">
                <el-input v-model="form_avainit.slide_length" placeholder="20" />
              </el-form-item>
              <el-form-item label="岩桥长度 (L2 m)" class="form1_flood">
                <el-input v-model="form_avainit.rock_bridge_length" placeholder="5" />
              </el-form-item>
              <el-form-item label="宽度 (L3 m)" class="form1_flood">
                <el-input v-model="form_avainit.plane_normal_depth" placeholder="1" />
              </el-form-item>
              <el-form-item label="岩体内摩擦角 (φ °)" class="form1_flood">
                <el-input v-model="form_avainit.friction_angle" placeholder="20" />
              </el-form-item>
              <el-form-item label="岩体粘聚力 (c MPa)" class="form1_flood">
                <el-input v-model="form_avainit.cohesion" placeholder="15" />
              </el-form-item>
              <el-form-item label="裂隙渗透系数 (Ks)" class="form1_flood">
                <el-input v-model="form_avainit.permeability" placeholder="0.0001" />
              </el-form-item>
              <el-form-item label="岩体重度 (γ kN/m^3)" class="form1_flood">
                <el-input v-model="form_avainit.rock_density" placeholder="20" />
              </el-form-item>
            </el-form>
            <el-form
              :model="form_bedding_inverted"
              label-position="top"
              class="form_flood form_avainit"
              v-if="radio_avainit == 2"
            >
              <el-form-item label="坡角度 (α °)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.slope_angle" placeholder="30" />
              </el-form-item>
              <el-form-item label="初始冰厚度 (h冰 m)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.ice_thickness" placeholder="5" />
              </el-form-item>
              <el-form-item label="反倾角 (β °)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.inverse_angle" placeholder="70" />
              </el-form-item>
              <el-form-item label="边坡高度 (h边坡 m)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.slope_height" placeholder="10" />
              </el-form-item>
              <el-form-item label="融冰时长 (t h)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.melt_duration" placeholder="240" />
              </el-form-item>
              <el-form-item label="层面间隔 (b m)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.bedding_space" placeholder="20" />
              </el-form-item>
              <el-form-item label="岩桥长度 (L1 m)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.rock_bridge_length" placeholder="5" />
              </el-form-item>
              <el-form-item label="宽度 (L2 m)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.plane_normal_depth" placeholder="1" />
              </el-form-item>
              <el-form-item label="裂隙抗拉强度 (MPa)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.fracture_tensile_strength" placeholder="20" />
              </el-form-item>
              <el-form-item label="岩石抗拉强度 (MPa)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.rock_tensile_strength" placeholder="15" />
              </el-form-item>
              <el-form-item label="饱和渗透系数 (Ks)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.permeability" placeholder="0.0001" />
              </el-form-item>
              <el-form-item label="岩体重度 (γ kN/m^3)" class="form1_flood">
                <el-input v-model="form_bedding_inverted.rock_density" placeholder="20" />
              </el-form-item>
            </el-form>
            <el-form
              :model="form_bedding_wedget"
              label-position="top"
              class="form_flood form_avainit"
              v-if="radio_avainit == 3"
            >
              <el-form-item label="法向量 N1 (xyz)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.normal_vector" placeholder="1,1,1" />
              </el-form-item>
              <el-form-item label="初始冰厚度 (h冰 m)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.ice_thickness" placeholder="5" />
              </el-form-item>
              <el-form-item label="面积 A (m^2)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.square" placeholder="200" />
              </el-form-item>
              <el-form-item label="边坡高度 (h边坡 m)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.slope_height" placeholder="10" />
              </el-form-item>
              <el-form-item label="融冰时长 (t h)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.melt_duration" placeholder="240" />
              </el-form-item>
              <el-form-item label="坡角度 (α °)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.slope_angle" placeholder="55" />
              </el-form-item>
              <el-form-item label="岩桥长度 (m)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.rock_bridge_length" placeholder="5" />
              </el-form-item>
              <el-form-item label="岩石内摩擦角 (φ °)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.friction_angle" placeholder="20" />
              </el-form-item>
              <el-form-item label="岩石内聚力 (c MPa)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.cohesion" placeholder="15" />
              </el-form-item>
              <el-form-item label="饱和渗透系数 (Ks)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.permeability" placeholder="0.0001" />
              </el-form-item>
              <el-form-item label="岩体重度 (γ kN/m^3)" class="form1_flood">
                <el-input v-model="form_bedding_wedget.rock_density" placeholder="20" />
              </el-form-item>
            </el-form>
            <div class="avainit-chain-divider">
              <div>
                <span class="avainit-field-caption">冰岩崩动力学参数</span>
                <span class="avainit-location-hint">起动判定为失稳后，自动生成动力学输入并继续计算</span>
              </div>
            </div>
            <el-form :model="form2" label-position="top" class="form_flood form_avainit">
              <el-form-item label="模拟名称" class="form1_flood" style="grid-column: 1 / -1">
                <el-input v-model="proSimName" placeholder="例如：易贡-冰岩崩灾害链全过程" maxlength="60" />
              </el-form-item>
              <el-form-item label="基底摩擦角 (rad)" class="form1_flood">
                <el-input v-model="form2.bed" placeholder="0.05" />
              </el-form-item>
              <el-form-item label="曼宁摩擦系数" class="form1_flood">
                <el-input v-model="form2.nn" placeholder="0.0125" />
              </el-form-item>
              <el-form-item label="网格长度 (m)" class="form1_flood">
                <el-input v-model="form2.dx" placeholder="30" />
              </el-form-item>
              <el-form-item label="网格宽度 (m)" class="form1_flood">
                <el-input v-model="form2.dy" placeholder="30" />
              </el-form-item>
              <el-form-item label="滑坡密度 (kg/m³)" class="form1_flood">
                <el-input v-model="form2.rous" placeholder="2700" />
              </el-form-item>
              <el-form-item label="河水密度 (kg/m³)" class="form1_flood">
                <el-input v-model="form2.rouf" placeholder="1000" />
              </el-form-item>
              <el-form-item label="输出间距 (s)" class="form1_flood">
                <el-input v-model="form2.interval" placeholder="10" />
              </el-form-item>
              <el-form-item label="计算时间 (s)" class="form1_flood">
                <el-input v-model="form2.Tmax" placeholder="200" />
              </el-form-item>
              <el-form-item label="物源厚度比例 (%)" class="form1_flood">
                <el-input v-model="form2.depthScale" placeholder="100" />
              </el-form-item>
              <el-form-item class="quanyu-note" style="grid-column: 1 / -1">
                <span>
                  全过程模拟使用同一份 DEM：先计算源区稳定系数，失稳后自动生成
                  zb / zl / hw 并运行冰岩崩动力学模型；稳定时不进入动力计算。
                </span>
              </el-form-item>
            </el-form>
            <div class="avainit-actions">
              <el-button class="avainit-cancel" @click="openProHistory">历史模拟</el-button>
              <el-button class="avainit-cancel" @click="dialog_avainit = false">取消</el-button>
              <el-button
                type="primary"
                class="avainit-submit"
                :loading="avainitChainRunning"
                @click="submitAvainitChain"
              >
                开始全过程模拟
              </el-button>
            </div>
          </el-dialog>
        </div>
              </div>
      <!-- 风险评估模块 -->
      <div class="theme">
        <div class="title">风险评估</div>
        <img id="bar" src="../assets/img/left_line.png" alt="" />
        <div class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="dialogVisibleQuanYu = true"
            ><span>本底数据解析</span></el-button
          >
          <el-dialog
            v-model="dialogVisibleQuanYu"
            title="本底数据解析"
            width="560"
            :close-on-click-modal="false"
            class="dialog_quanyu dialog_fullRisk"
            @open="resetQuanYuInputs"
          >
            <template #header>
              <div class="model-dialog-header quanyu-header">
                <div class="model-dialog-heading">
                  <span class="model-dialog-title">本底数据解析</span>
                  <span class="model-dialog-subtitle">本底数据解析参数配置</span>
                </div>
                <el-tooltip content="查看参数说明" placement="top">
                  <el-icon class="help-icon" @click="openHelpDialog_quanyu = true">
                    <QuestionFilled />
                  </el-icon>
                </el-tooltip>
              </div>
            </template>
            <el-dialog
              v-model="openHelpDialog_quanyu"
              class="model-help-dialog"
              width="1200px"
              :close-on-click-modal="false"
              top="70px"
            >
              <template #title>
                <div class="model-help-head">
                  <span class="model-help-title">本底数据解析</span>
                  <span class="model-help-subtitle">参数说明</span>
                </div>
              </template>
              <div id="quanyu-model-info" class="help-body">
                <h2>一、功能目的</h2>
                <p>以 12 项孕灾环境因子栅格为输入，统一重采样与归一化后按权重叠加，输出全域尺度的风险分级结果，用于识别高风险区并支撑防治规划与重点区筛选。</p>
                <h2>二、界面输入参数（栅格 .tif）</h2>
                <table>
                  <tbody>
                    <tr><td>因子</td><td>默认文件</td><td>说明</td></tr>
                    <tr><td>平均高程</td><td>elevation.tif</td><td>地形基准面，间接反映气温与冰川发育条件</td></tr>
                    <tr><td>地形起伏度</td><td>relief.tif</td><td>高差变化，控制势能与物质搬运能力</td></tr>
                    <tr><td>流域面积</td><td>watershed.tif</td><td>汇水规模，影响径流与物源汇集</td></tr>
                    <tr><td>地层岩性</td><td>lithology.tif</td><td>岩性分类栅格，反映抗侵蚀能力</td></tr>
                    <tr><td>断层密度</td><td>fault_density.tif</td><td>构造活动强度与岩体破碎程度</td></tr>
                    <tr><td>土壤类型</td><td>soil_type.tif</td><td>土壤可蚀性差异</td></tr>
                    <tr><td>距水系距离</td><td>water_dist.tif</td><td>距水系越近，承灾暴露度越高</td></tr>
                    <tr><td>河网密度</td><td>drainage_density.tif</td><td>汇流通道发育程度</td></tr>
                    <tr><td>降雨数据</td><td>rainfall.tif</td><td>降水驱动因子</td></tr>
                    <tr><td>土地利用</td><td>land_use.tif</td><td>地表覆被与人类活动影响</td></tr>
                    <tr><td>距公路距离</td><td>road_dist.tif</td><td>道路承灾体可达性与暴露度</td></tr>
                    <tr><td>NDVI</td><td>ndvi.tif</td><td>植被覆盖度，影响水土保持能力</td></tr>
                  </tbody>
                </table>
                <p>说明：12 项因子需全部选择，缺项在提交时会逐项提示因子名称；建议各因子使用同一空间范围与分辨率，坐标系不一致时由后端统一重采样。</p>
                <h2>三、运行流程</h2>
                <ol>
                  <li>逐项选择 12 个因子栅格（点击每行的导入按钮从本地选取）；</li>
                  <li>点击「运行」，后端完成重采样、归一化与加权叠加，约需 10 秒；</li>
                  <li>计算完成后自动加载风险分级图层并定位到成果范围。</li>
                </ol>
                <h2>四、结果与提示</h2>
                <ul>
                  <li>结果为全域风险分级专题图层，可在资源目录中开关与调节透明度；</li>
                  <li>因子权重与分级阈值由后端模型配置，界面不暴露；</li>
                  <li>如个别因子缺失，建议先用同范围的近似数据替代，以保证叠加结果完整。</li>
                </ul>
              </div>
            </el-dialog>
            <p id="name_par_gbm" class="quanyu-section-label">栅格数据</p>
            <el-form label-position="top" class="form_gbm quanyu-form">
              <el-form-item v-for="item in quanyuFileItems" :key="item.key" :label="item.label" label-position="top" class="quanyu-file-field">
                <el-input v-model="quanYuFileNames[item.key]" :placeholder="item.placeholder" readonly>
                  <template #append>
                    <el-upload
                      :ref="el => { if (el) uploadRefsQuanYu[item.key] = el }"
                      action="/node/upload_tif"
                      name="file"
                      :auto-upload="false"
                      :multiple="false"
                      :show-file-list="false"
                      accept=".tif,.tiff"
                      @change="(f,fs) => handleQuanYuFileChange(item.key, f, fs)"
                    >
                      <el-button class="quanyu-upload-trigger" @click.stop="triggerQuanYuUpload(item.key)">
                        <i class="iconfont icon-daoru"></i>
                      </el-button>
                    </el-upload>
                  </template>
                </el-input>
              </el-form-item>
              <el-form-item class="quanyu-actions">
                <el-button class="quanyu-submit" type="primary" @click="submitQuanYu" :loading="quanYuLoading">
                  {{ quanYuLoading ? '计算中 ...' : '提交分析' }}
                </el-button>
                <el-button class="quanyu-cancel" @click="dialogVisibleQuanYu = false">取消</el-button>
              </el-form-item>
            </el-form>
          </el-dialog>
        </div>
        <!-- 静态数据卡片：人口分布1（已隐藏，保留原加载逻辑） -->
        <div v-if="false" class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-popover width="290" trigger="click" placement="right-start" popper-class="data-layer-popover">
            <template #reference>
              <el-button :plain="true"
                ><span>人口分布1</span>
                <span v-if="dataLayerCount([732])" class="data-layer-count"
                  >{{ dataLayerCount([732]) }}/1</span
                ></el-button
              >
            </template>
            <div class="data-layer-panel">
              <div class="data-layer-panel-head">
                <span>人口分布1</span>
                <span class="data-layer-panel-actions">
                  <a href="#" @click.prevent="selectAllDataLayers([732], true)">全选</a>
                  <a href="#" @click.prevent="selectAllDataLayers([732], false)">清空</a>
                </span>
              </div>
              <el-checkbox
                v-for="item in dataLayerGroups.population"
                :key="item.id"
                :model-value="isDataLayerChecked(item.id)"
                @change="v => toggleDataLayerItem(item.id, v)"
                >{{ item.label }}</el-checkbox
              >
            </div>
          </el-popover>
        </div>
        <!-- 静态数据卡片：脆弱性结果1（已隐藏，保留原加载逻辑） -->
        <div v-if="false" class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-popover width="290" trigger="click" placement="right-start" popper-class="data-layer-popover">
            <template #reference>
              <el-button :plain="true"
                ><span>脆弱性结果1</span>
                <span v-if="dataLayerCount(vulnerabilityLayerIds)" class="data-layer-count"
                  >{{ dataLayerCount(vulnerabilityLayerIds) }}/{{ vulnerabilityLayerIds.length }}</span
                ></el-button
              >
            </template>
            <div class="data-layer-panel">
              <div class="data-layer-panel-head">
                <span>脆弱性结果1</span>
                <span class="data-layer-panel-actions">
                  <a href="#" @click.prevent="selectAllDataLayers(vulnerabilityLayerIds, true)">全选</a>
                  <a href="#" @click.prevent="selectAllDataLayers(vulnerabilityLayerIds, false)">清空</a>
                </span>
              </div>
              <p class="data-layer-panel-hint">
                勾选即在地图上加载，与「资源目录」勾选状态同步
              </p>
              <el-checkbox
                v-for="item in dataLayerGroups.vulnerability"
                :key="item.id"
                :model-value="isDataLayerChecked(item.id)"
                @change="v => toggleDataLayerItem(item.id, v)"
                >{{ item.label }}</el-checkbox
              >
            </div>
          </el-popover>
        </div>
        <!-- 静态数据卡片：危险性评估结果1（已隐藏，保留原加载逻辑） -->
        <div v-if="false" class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-popover width="290" trigger="click" placement="right-start" popper-class="data-layer-popover">
            <template #reference>
              <el-button :plain="true"
                ><span>危险性评估结果1</span>
                <span v-if="dataLayerCount([721, 722, 723])" class="data-layer-count"
                  >{{ dataLayerCount([721, 722, 723]) }}/3</span
                ></el-button
              >
            </template>
            <div class="data-layer-panel">
              <div class="data-layer-panel-head">
                <span>危险性评估结果1</span>
                <span class="data-layer-panel-actions">
                  <a href="#" @click.prevent="selectAllDataLayers([721, 722, 723], true)">全选</a>
                  <a href="#" @click.prevent="selectAllDataLayers([721, 722, 723], false)">清空</a>
                </span>
              </div>
              <p class="data-layer-panel-hint">
                勾选即在地图上加载，与「资源目录」勾选状态同步
              </p>
              <el-checkbox
                v-for="item in dataLayerGroups.danger"
                :key="item.id"
                :model-value="isDataLayerChecked(item.id)"
                @change="v => toggleDataLayerItem(item.id, v)"
                >{{ item.label }}</el-checkbox
              >
            </div>
          </el-popover>
        </div>
        <!-- 静态数据卡片：风险评估结果1（已隐藏，保留原加载逻辑） -->
        <div v-if="false" class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-popover width="290" trigger="click" placement="right-start" popper-class="data-layer-popover">
            <template #reference>
              <el-button :plain="true"
                ><span>风险评估结果1</span>
                <span v-if="dataLayerCount(riskLayerIds)" class="data-layer-count"
                  >{{ dataLayerCount(riskLayerIds) }}/{{ riskLayerIds.length }}</span
                ></el-button
              >
            </template>
            <div class="data-layer-panel">
              <div class="data-layer-panel-head">
                <span>风险评估结果1</span>
                <span class="data-layer-panel-actions">
                  <a href="#" @click.prevent="selectAllDataLayers(riskLayerIds, true)">全选</a>
                  <a href="#" @click.prevent="selectAllDataLayers(riskLayerIds, false)">清空</a>
                </span>
              </div>
              <p class="data-layer-panel-hint">
                勾选即在地图上加载，与「资源目录」勾选状态同步
              </p>
              <el-checkbox
                v-for="item in dataLayerGroups.risk"
                :key="item.id"
                :model-value="isDataLayerChecked(item.id)"
                @change="v => toggleDataLayerItem(item.id, v)"
                >{{ item.label }}</el-checkbox
              >
            </div>
          </el-popover>
        </div>
        <!-- 静态数据卡片：危险性评估结果 -->
        <div class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-popover width="290" trigger="click" placement="right-start" popper-class="data-layer-popover">
            <template #reference>
              <el-button :plain="true"
                ><span>危险性评估结果</span>
                <span v-if="dataLayerCount(hazardAssessmentResultLayerIds)" class="data-layer-count"
                  >{{ dataLayerCount(hazardAssessmentResultLayerIds) }}/1</span
                ></el-button
              >
            </template>
            <div class="data-layer-panel">
              <div class="data-layer-panel-head">
                <span>危险性评估结果</span>
                <span class="data-layer-panel-actions">
                  <a href="#" @click.prevent="selectAllDataLayers(hazardAssessmentResultLayerIds, true)">全选</a>
                  <a href="#" @click.prevent="selectAllDataLayers(hazardAssessmentResultLayerIds, false)">清空</a>
                </span>
              </div>
              <p class="data-layer-panel-hint">勾选即在地图上加载，取消勾选即移除</p>
              <el-checkbox
                v-for="item in dataLayerGroups.hazardAssessmentResult"
                :key="item.id"
                :model-value="isDataLayerChecked(item.id)"
                @change="v => toggleDataLayerItem(item.id, v)"
                >{{ item.label }}</el-checkbox
              >
            </div>
          </el-popover>
        </div>
        <!-- 静态数据卡片：人口风险评估结果 -->
        <div class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-popover width="290" trigger="click" placement="right-start" popper-class="data-layer-popover">
            <template #reference>
              <el-button :plain="true"
                ><span>人口风险评估结果</span>
                <span v-if="dataLayerCount(populationRiskResultLayerIds)" class="data-layer-count"
                  >{{ dataLayerCount(populationRiskResultLayerIds) }}/1</span
                ></el-button
              >
            </template>
            <div class="data-layer-panel">
              <div class="data-layer-panel-head">
                <span>人口风险评估结果</span>
                <span class="data-layer-panel-actions">
                  <a href="#" @click.prevent="selectAllDataLayers(populationRiskResultLayerIds, true)">全选</a>
                  <a href="#" @click.prevent="selectAllDataLayers(populationRiskResultLayerIds, false)">清空</a>
                </span>
              </div>
              <p class="data-layer-panel-hint">勾选即在地图上加载，取消勾选即移除</p>
              <el-checkbox
                v-for="item in dataLayerGroups.populationRiskResult"
                :key="item.id"
                :model-value="isDataLayerChecked(item.id)"
                @change="v => toggleDataLayerItem(item.id, v)"
                >{{ item.label }}</el-checkbox
              >
            </div>
          </el-popover>
        </div>
        <!-- 静态数据卡片：道路风险评估结果（复用资源目录道路风险评估的四个图层） -->
        <div class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-popover width="290" trigger="click" placement="right-start" popper-class="data-layer-popover">
            <template #reference>
              <el-button :plain="true"
                ><span>道路风险评估结果</span>
                <span v-if="dataLayerCount(roadRiskLayerIds)" class="data-layer-count"
                  >{{ dataLayerCount(roadRiskLayerIds) }}/{{ roadRiskLayerIds.length }}</span
                ></el-button
              >
            </template>
            <div class="data-layer-panel">
              <div class="data-layer-panel-head">
                <span>道路风险评估结果</span>
                <span class="data-layer-panel-actions">
                  <a href="#" @click.prevent="selectAllDataLayers(roadRiskLayerIds, true)">全选</a>
                  <a href="#" @click.prevent="selectAllDataLayers(roadRiskLayerIds, false)">清空</a>
                </span>
              </div>
              <p class="data-layer-panel-hint">勾选即在地图上加载，与「资源目录」勾选状态同步</p>
              <el-checkbox
                v-for="item in dataLayerGroups.roadRisk"
                :key="item.id"
                :model-value="isDataLayerChecked(item.id)"
                @change="v => toggleDataLayerItem(item.id, v)"
                >{{ item.label }}</el-checkbox
              >
            </div>
          </el-popover>
        </div>
      </div>
      <!-- 监测预警模块 -->
      <div class="theme">
        <div class="title">监测预警</div>
        <img id="bar" src="../assets/img/left_line.png" alt="" />
        <div class="box p_bottom box-used">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="openMonitoringDeviceList('gnss')">
            <span>位移监测预警</span>
          </el-button>
        </div>
        <div class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="openMonitoringDeviceList('seismic')">
            <span>地震动监测预警</span>
          </el-button>
        </div>
        <div class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="openMonitoringDeviceList('weather')">
            <span>气象监测</span>
          </el-button>
        </div>
        <MonitoringDeviceListDialog
          v-model="monitoringDeviceListVisible"
          :kind="monitoringDeviceListKind"
          :title="monitoringDeviceListTitle"
          @select="handleMonitoringDeviceSelect"
        />
        <div v-if="false" class="box p_bottom box-used">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="dialog_inverseV = true">
            <span>冰岩崩坡体位移监测预警11</span></el-button
          >
          <el-dialog
            v-model="dialog_inverseV"
            title="冰岩崩坡体位移监测预警11"
            width="500"
            :close-on-click-modal="false"
            class="dialog_inverseV"
            @open="resetInverseVInputs"
          >
            <template #header>
              <div class="model-dialog-header inverse-header">
                <div class="model-dialog-heading">
                  <span class="model-dialog-title">冰岩崩坡体位移监测预警11</span>
                  <span class="model-dialog-subtitle">位移监测参数配置</span>
                </div>
                <div class="help-anchor">
                  <el-tooltip content="查看参数说明" placement="top">
                    <el-icon
                      class="help-icon"
                      @click="openHelpDialog_inverseV = true"
                    >
                      <QuestionFilled />
                    </el-icon>
                  </el-tooltip>
                </div>
                <el-dialog
                  v-model="openHelpDialog_inverseV"
                  class="model-help-dialog"
                  width="1200px"
                  :close-on-click-modal="false"
                  top="70px"
                  >
                  <template #title>
                    <div class="model-help-head">
                      <span class="model-help-title">冰岩崩坡体位移监测预警11</span>
                      <span class="model-help-subtitle">参数说明</span>
                    </div>
                  </template>
                  <div
                    id="landslide-warning-model-info"
                    class="help-body"
                    >
                    <h2>一、功能目的</h2>
                    <p>基于位移监测时序数据，采用速度倒数法预测滑坡失稳时间：自动识别加速变形起点（OOA），将速度倒数外推至零以估计破坏时刻，并按剩余时间分级给出预警。</p>
                    <h2>二、界面输入参数</h2>
                    <table>
                      <tbody>
                        <tr><td>参数</td><td>格式 / 取值</td><td>默认值</td><td>说明</td></tr>
                        <tr><td>地点</td><td>文本</td><td>空（占位「林芝」）</td><td>监测点名称，随结果写入数据库，用于地图点位与查询</td></tr>
                        <tr><td>位移文件</td><td>Excel（.xlsx）</td><td>必填</td><td>监测时序数据，需包含两列：<strong>timestamp</strong>（时间，形如 2022-01-01 00:00）与 <strong>displ</strong>（位移数值）；结构相同的 .csv 也可被识别</td></tr>
                        <tr><td>经度</td><td>十进制度（WGS84）</td><td>空</td><td>预警点在地图上的经度，缺失将无法定位结果点</td></tr>
                        <tr><td>纬度</td><td>十进制度（WGS84）</td><td>空</td><td>预警点在地图上的纬度</td></tr>
                      </tbody>
                    </table>
                    <p>说明：上传后后端按小时聚合（同一小时取最后一条记录）并排序，再由后端完成速度／逆速度计算、加速变形起点识别与破坏时间预测。</p>
                    <h2>三、运行流程</h2>
                    <ol>
                      <li>选择位移文件，填写地点与经度、纬度；</li>
                      <li>点击「运行」，后端先上传文件、再执行速度倒数法计算，返回预测失稳时间 rt（小时）、预测时间与状态；</li>
                      <li>前端在经纬度位置落预警图标并自动飞行定位。</li>
                    </ol>
                    <h2>四、结果与提示</h2>
                    <ul>
                      <li>预警分级：剩余时间 &lt; 24 h 红色、24–48 h 橙色、48–72 h 黄色、72–96 h 蓝色，超过 96 h 提示「预计失稳时间超过 96 小时」；</li>
                      <li>未检测到加速变形（no_ooa）时提示「暂无法计算失稳时间」，此时应补充更长的监测序列；</li>
                      <li>点击地图上的预警点可查看该监测点的位移数据。</li>
                    </ul>
                  </div>
                </el-dialog>
              </div>
            </template>
            <el-form
              :model="form_inverseV"
              label-position="top"
              class="form_inverseV inverse-form"
            >
              <el-form-item label="地点" class="inverse-field">
                <el-input v-model="form_inverseV.name" placeholder="林芝" />
              </el-form-item>

              <el-form-item label="位移文件" class="inverse-file-field">
                <el-input
                  v-model="fileName_inverseV"
                  placeholder="上传文件"
                  readonly
                >
                  <template #append>
                    <el-upload
                      ref="uploadRef"
                      action="/node/displ"
                      name="file"
                      :auto-upload="false"
                      :show-file-list="false"
                      @change="handleFileChange"
                    >
                      <el-button
                        class="inverse-upload-trigger"
                        @click.stop="triggerUpload"
                      >
                        <i class="iconfont icon-daoru"></i>
                      </el-button>
                    </el-upload>
                  </template>
                </el-input>
              </el-form-item>

              <el-form-item label="经度" class="inverse-field">
                <el-input
                  v-model="form_inverseV.longitude"
                  placeholder="十进制度"
                />
              </el-form-item>
              <el-form-item label="纬度" class="inverse-field">
                <el-input
                  v-model="form_inverseV.latitude"
                  placeholder="十进制度"
                />
              </el-form-item>
            </el-form>
            <div class="inverse-actions">
              <el-button
                class="inverse-submit"
                type="primary"
                :loading="inverseVLoading"
                @click="submit_inverseV"
                >{{ inverseVLoading ? '计算中...' : '运行' }}</el-button
              >
              <el-button
                class="inverse-cancel"
                @click="dialog_inverseV = false"
                >取消</el-button
              >
            </div>
          </el-dialog>
        </div>
        <div v-if="false" class="box box-used p_bottom">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="dialogVisibleSeismic = true">
            <span>冰川泥石流监测预警模型11</span>
          </el-button>
          <el-dialog
            v-model="dialogVisibleSeismic"
            title="冰川泥石流监测预警模型11"
            :close-on-click-modal="false"
            class="dialog_seismic"
            @open="resetSeismicInputs"
          >
            <template #header>
              <div class="model-dialog-header seismic-header">
                <div class="model-dialog-heading">
                  <span class="model-dialog-title">冰川泥石流监测预警模型11</span>
                  <span class="model-dialog-subtitle">监测预警参数配置</span>
                </div>
                <div class="help-anchor">
                  <el-tooltip content="查看参数说明" placement="top">
                    <el-icon
                      class="help-icon"
                      @click="openHelpDialog_seismic = true"
                    >
                      <QuestionFilled />
                    </el-icon>
                  </el-tooltip>
                </div>
                <el-dialog
                  v-model="openHelpDialog_seismic"
                  class="model-help-dialog"
                  width="1200px"
                  :close-on-click-modal="false"
                  top="70px"
                  >
                  <template #title>
                    <div class="model-help-head">
                      <span class="model-help-title">冰川泥石流监测预警模型11</span>
                      <span class="model-help-subtitle">参数说明</span>
                    </div>
                  </template>
                  <div
                    id="debris-flow-signal-detection-info"
                    class="help-body"
                    >
                    <h2>一、功能目的</h2>
                    <p>处理地震动传感器采集的振动／地声时序信号，自动识别泥石流事件并在地图上给出事件位置展示，支持机器学习与深度学习两种识别内核。</p>
                    <h2>二、模型类型</h2>
                    <table>
                      <tbody>
                        <tr><td>模型类型</td><td>输入文件</td><td>说明</td></tr>
                        <tr><td>机器学习</td><td>Excel（.xlsx）</td><td>基于短长时窗能量比识别事件，并通过分段趋势做二次校验以排除误报</td></tr>
                        <tr><td>深度学习</td><td>CSV（.csv）</td><td>基于深度学习模型推理，适合按列组织的电压／振动信号</td></tr>
                      </tbody>
                    </table>
                    <h2>三、机器学习模式参数</h2>
                    <table>
                      <tbody>
                        <tr><td>参数</td><td>单位 / 格式</td><td>默认值</td><td>说明</td></tr>
                        <tr><td>Excel文件</td><td>.xlsx</td><td>必填</td><td>传感器波形数据，默认读取第 1 列作为信号数值</td></tr>
                        <tr><td>经度</td><td>十进制度（WGS84）</td><td>97.5</td><td>事件在地图上的经度，前端按输入值定位</td></tr>
                        <tr><td>纬度</td><td>十进制度（WGS84）</td><td>31.0</td><td>事件在地图上的纬度</td></tr>
                        <tr><td>阈值</td><td>—</td><td>2.5</td><td>能量比触发阈值（短时窗能量 / 长时窗能量），超过后进入二次校验</td></tr>
                        <tr><td>短时窗</td><td>s</td><td>30</td><td>计算瞬时能量变化，反映对信号的灵敏程度</td></tr>
                        <tr><td>长时窗</td><td>s</td><td>240</td><td>计算背景噪声水平，反映稳定基线</td></tr>
                        <tr><td>分段时长</td><td>s</td><td>10</td><td>触发后把后续时间窗切分的片段长度</td></tr>
                        <tr><td>总时长</td><td>s</td><td>60</td><td>触发后向后检查的总时间长度</td></tr>
                        <tr><td>采样率</td><td>Hz</td><td>100</td><td>需与硬件采集参数一致，否则时间窗换算不正确</td></tr>
                      </tbody>
                    </table>
                    <h2>四、深度学习模式参数</h2>
                    <table>
                      <tbody>
                        <tr><td>参数</td><td>格式 / 取值</td><td>默认值</td><td>说明</td></tr>
                        <tr><td>CSV数据文件</td><td>.csv</td><td>必填</td><td>按列组织的信号数据，默认取数据中的电压列作为模型输入</td></tr>
                        <tr><td>经度</td><td>十进制度（WGS84）</td><td>97.5</td><td>事件点位经度，推理完成后在地图上定位展示</td></tr>
                        <tr><td>纬度</td><td>十进制度（WGS84）</td><td>31.0</td><td>事件点位纬度</td></tr>
                      </tbody>
                    </table>
                    <h2>五、判定逻辑与结果</h2>
                    <ol>
                      <li>机器学习模式：先计算短时窗与长时窗的平均能量，当两者能量比超过阈值时进入二次校验；锁定 LTA 背景值后把后续数据切分为若干片段，各片段比值均超过阈值且能量增长趋势达到要求次数，判定为泥石流事件；</li>
                      <li>深度学习模式：CSV 信号经标准化后送入深度学习模型推理，输出事件判定结果；</li>
                      <li>两种模式均返回检测结论与波形信息，前端在指定经纬度落事件点展示，可点击查看结果详情。</li>
                    </ol>
                  </div>
                </el-dialog>
              </div>
            </template>
            <p id="name_par_seismic" class="seismic-section-label">
              模型参数
            </p>

            <!-- ML/DL 切换 -->
            <div class="seismic-mode-switch">
              <span class="seismic-mode-label">模型类型</span>
              <el-radio-group v-model="seismicModelType" size="small">
                <el-radio value="ml">机器学习</el-radio>
                <el-radio value="dl">深度学习</el-radio>
              </el-radio-group>
            </div>

            <!-- ======== ML 模式：STA/LTA ======== -->
            <el-form
              v-if="seismicModelType === 'ml'"
              :model="formSeismic"
              class="form_seismic seismic-form seismic-form-ml"
            >
              <div class="seismic-row seismic-row-top">
                <el-form-item
                  label="Excel文件"
                  class="seismic-file-field"
                >
                  <el-input
                    v-model="fileNameSeismic"
                    placeholder="上传.xlsx文件"
                    readonly
                    style="width: 160px"
                  >
                    <template #append>
                      <el-upload
                        ref="uploadRefSeismic"
                        action="/node/upload_excel"
                        name="file"
                        :auto-upload="false"
                        :multiple="false"
                        :show-file-list="false"
                        accept=".xlsx"
                        :data="uploadDataSeismic"
                        @change="handleFileChangeSeismic"
                        @success="handleUploadSuccessSeismic"
                        @error="handleUploadErrorSeismic"
                      >
                        <el-button
                          class="seismic-upload-trigger"
                          @click.stop="triggerUploadSeismic"
                        >
                          <i class="iconfont icon-daoru"></i>
                        </el-button>
                      </el-upload>
                    </template>
                  </el-input>
                </el-form-item>

                <el-form-item
                  label="经度"
                  label-width="67px"
                  label-position="right"
                >
                  <el-input
                    v-model="formSeismic.longitude"
                    type="number"
                    step="0.000001"
                    placeholder="97.5"
                    style="width: 100px"
                  />
                </el-form-item>

                <el-form-item
                  label="纬度"
                  label-width="50px"
                  label-position="right"
                >
                  <el-input
                    v-model="formSeismic.latitude"
                    type="number"
                    step="0.000001"
                    placeholder="31.0"
                    style="width: 100px"
                  />
                </el-form-item>
              </div>

              <div class="seismic-row">
                <el-form-item
                  label="阈值"
                  label-width="187px"
                  label-position="right"
                >
                  <el-input
                    v-model="formSeismic.threshold"
                    type="number"
                    step="0.1"
                    placeholder="2.5"
                    style="width: 68px"
                  />
                </el-form-item>
                <el-form-item
                  label="短时窗(秒)"
                  label-width="123px"
                  label-position="right"
                >
                  <el-input
                    v-model="formSeismic.short_window"
                    type="number"
                    step="1"
                    placeholder="30"
                    style="width: 80px"
                  />
                </el-form-item>
                <el-form-item
                  label="长时窗(秒)"
                  label-width="123px"
                  label-position="right"
                >
                  <el-input
                    v-model="formSeismic.long_window"
                    type="number"
                    step="1"
                    placeholder="240"
                    style="width: 80px"
                  />
                </el-form-item>
              </div>
              <div class="seismic-row">
                <el-form-item
                  label="分段时长(秒)"
                  label-width="187px"
                  label-position="center"
                >
                  <el-input
                    v-model="formSeismic.segment_duration"
                    type="number"
                    step="1"
                    placeholder="10"
                    style="width: 68px"
                  />
                </el-form-item>
                <el-form-item
                  label="总时长(秒)"
                  label-width="123px"
                  label-position="right"
                >
                  <el-input
                    v-model="formSeismic.total_duration"
                    type="number"
                    step="1"
                    placeholder="60"
                    style="width: 80px"
                  />
                </el-form-item>
                <el-form-item
                  label="采样率(Hz)"
                  label-width="123px"
                  label-position="right"
                >
                  <el-input
                    v-model="formSeismic.sampling_rate"
                    type="number"
                    step="1"
                    placeholder="100"
                    style="width: 80px"
                  />
                </el-form-item>
              </div>

              <el-form-item class="seismic-actions">
                <el-button
                  class="seismic-submit"
                  type="primary"
                  @click="submitSeismic"
                  >上传并提交</el-button
                >
                <el-button
                  class="seismic-cancel"
                  @click="dialogVisibleSeismic = false"
                  >取消</el-button
                >
              </el-form-item>
            </el-form>

            <!-- ======== DL 模式：Transformer1D ======== -->
            <el-form
              v-if="seismicModelType === 'dl'"
              class="form_seismic seismic-form seismic-form-dl"
            >
              <el-form-item label="CSV数据文件" class="seismic-dl-file-field">
                <el-input v-model="fileNameSeismicDL" placeholder="上传 .csv 文件" readonly>
                  <template #append>
                    <el-upload
                      ref="uploadRefSeismicDL"
                      action="/node/upload_excel"
                      name="file"
                      :auto-upload="false"
                      :multiple="false"
                      :show-file-list="false"
                      accept=".csv"
                      @change="handleFileChangeSeismicDL"
                      @success="handleUploadSuccessSeismicDL"
                      @error="handleUploadErrorSeismicDL"
                    >
                      <el-button class="seismic-upload-trigger" @click.stop="triggerUploadSeismicDL">
                        <i class="iconfont icon-daoru"></i>
                      </el-button>
                    </el-upload>
                  </template>
                </el-input>
              </el-form-item>
              <div class="seismic-dl-row">
                <el-form-item label="经度">
                  <el-input v-model="formSeismicDL.longitude" type="number" step="0.0001" placeholder="97.5" />
                </el-form-item>
                <el-form-item label="纬度">
                  <el-input v-model="formSeismicDL.latitude" type="number" step="0.0001" placeholder="31.0" />
                </el-form-item>
              </div>
              <el-form-item class="seismic-actions">
                <el-button class="seismic-submit" type="primary" @click="submitSeismicDL" :loading="dlLoading">
                  {{ dlLoading ? '推理中...' : '上传并推理' }}
                </el-button>
                <el-button class="seismic-cancel" @click="dialogVisibleSeismic = false">取消</el-button>
              </el-form-item>
            </el-form>
          </el-dialog>
        </div>
      </div>
      <!-- 断链防控模块 -->
      <div class="theme">
        <div class="title">断链防控</div>
        <img id="bar" src="../assets/img/left_line.png" alt="" />
        <div class="box box-used p_bottom regulation-entry">
          <img src="../assets/img/云反射率.png" alt="" />
          <el-button :plain="true" @click="openTerrainRegulation(regulationMode)">
            <span>灾害链断链调控模拟</span>
          </el-button>
        </div>
        <el-dialog
          v-model="terrainRegulationVisible"
          :title="activeTerrainConfig.title"
          :width="regulationMode === 'chain' ? '700px' : '560px'"
          top="6vh"
          :close-on-click-modal="false"
          class="dialog_quanyu"
        >
          <template #header>
            <div class="terrain-dialog-header">
              <span class="terrain-dialog-title">{{ activeTerrainConfig.title }}</span>
              <span
                class="terrain-dialog-tag"
                :style="{ color: activeTerrainConfig.accent, borderColor: activeTerrainConfig.accent }"
                >{{ activeTerrainConfig.tagline }}</span
              >
              <el-tooltip content="查看参数说明" placement="top">
                <el-icon class="help-icon" @click="regulationHelpVisible = true">
                  <QuestionFilled />
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <el-dialog
            v-model="regulationHelpVisible"
            class="model-help-dialog"
            width="1200px"
            :close-on-click-modal="false"
            top="70px"
          >
            <template #title>
              <div class="model-help-head">
                <span class="model-help-title">{{ activeTerrainConfig.title }}</span>
                <span class="model-help-subtitle">参数说明</span>
              </div>
            </template>
            <div class="help-body">
              <h2>一、功能目的</h2>
              <p>{{ activeTerrainConfig.desc }}</p>
              <h2>二、界面输入参数</h2>
              <table>
                <tbody>
                  <tr><td>参数</td><td>取值 / 单位</td><td>说明</td></tr>
                  <tr><td>{{ activeTerrainConfig.areaLabel }}</td><td>手绘闭合多边形（可多处）</td><td>点击「添加拦挡」新增一处，在三维地图上左键逐点落点、右键结束绘制；每处至少 3 个顶点，可分别设置高度</td></tr>
                  <tr><td>{{ activeTerrainConfig.raiseLabel }}</td><td>m（断链调控默认 20，沿程调控默认 15）</td><td>将绘制范围内的底床整体抬升该高度，模拟坝体或护底高程</td></tr>
                  <template v-if="regulationMode === 'chain'">
                    <tr><td>数据坐标系</td><td>EPSG 编码</td><td>txt / asc 等不自带坐标系的输入按此解释；tif 或带 xllcorner / yllcorner 头部时以文件为准（默认 EPSG:32646）</td></tr>
                    <tr><td>源区中心（经度 / 纬度）</td><td>WGS84 十进制度</td><td>无投影头部输入的空间定位基准（易贡示例 95.0020 / 30.2354）</td></tr>
                    <tr><td>灾前地形 / 灾后地形 / 初始水深</td><td>.asc / .txt</td><td>在断链调控面板内独立选择，不读取「冰岩崩动力学模型」弹窗中的数据；三份都不选时使用内置示例数据</td></tr>
                    <tr><td>拦挡 / 开槽物理参数</td><td>数字 / 下拉</td><td>仅用于展示、不参与计算；拦挡长度按手绘多边形自动计算</td></tr>
                  </template>
                  <template v-else>
                    <tr><td>输入栅格</td><td>.tif / .tiff（三份）</td><td>在沿程调控面板内独立选择平均高程 / 物源启动区 / 影响范围，不读取「冰川泥石流动力学模型」弹窗中的数据，三份都就绪才能启动</td></tr>
                    <tr><td>时间步长 / 模拟时长</td><td>秒（正数）</td><td>10 / 200</td><td>在本面板单独填写；其余动力学参数（摩擦参数、滑移路径等）沿用默认配置</td></tr>
                  </template>
                </tbody>
              </table>
              <h2>三、运行流程</h2>
              <ol>
                <li>点击「在地图上绘制」，沿目标沟道绘制闭合范围（左键落点，右键结束，Esc 取消）；</li>
                <li>填写{{ activeTerrainConfig.raiseLabel }}，点击「{{ activeTerrainConfig.runText }}」；</li>
                <li v-if="regulationMode === 'chain'">后端将范围内底床抬高指定高度后重新执行冰岩崩动力学计算，前端加载结果图层供对比查看。</li>
                <li v-else>后端将范围内高程栅格抬高指定高度后重新执行冰川泥石流动力学计算，前端加载结果图层供对比查看。</li>
              </ol>
              <h2>四、结果与提示</h2>
              <ul>
                <li>结果渲染场为抬升地形后的泥石流层厚度，与未调控工况对比即可评估断链／沿程调控的削峰效果；</li>
                <li>{{ activeTerrainConfig.hint }}</li>
                <li>绘制范围应落在输入数据覆盖范围内，范围过小或偏离沟道会明显削弱调控效果。</li>
                <li>点击面板下方的<strong>「历史模拟」</strong>可回放此前的运行结果，用于对比评估调控效果。</li>
              </ul>
            </div>
          </el-dialog>
          <div class="terrain-panel">
            <div class="seismic-mode-switch" style="margin-bottom: 12px;">
              <span class="seismic-mode-label">调控类型</span>
              <el-radio-group v-model="regulationMode" size="small" @change="handleRegulationModeChange">
                <el-radio value="chain">冰岩崩断链调控</el-radio>
                <el-radio value="alpha_barrier">冰川泥石流沿程调控</el-radio>
              </el-radio-group>
            </div>

            <p class="terrain-desc" :style="{ borderLeftColor: activeTerrainConfig.accent }">
              {{ activeTerrainConfig.desc }}
            </p>
            <!-- 断链调控：本面板独立输入，不与「冰岩崩动力学模型」共享 -->
            <template v-if="regulationMode === 'chain'">
              <p class="quanyu-section-label">输入数据</p>
              <el-form label-position="top" class="quanyu-form">
                <el-form-item label="数据坐标系" label-position="top">
                  <el-input v-model="chainSourceCrs" placeholder="EPSG:32646" />
                </el-form-item>
                <el-form-item label="源区中心（经度 / 纬度）" label-position="top">
                  <div class="quanyu-row-2">
                    <el-input v-model="chainAnchorLon" placeholder="经度 95.0020" />
                    <el-input v-model="chainAnchorLat" placeholder="纬度 30.2354" />
                  </div>
                </el-form-item>
                <el-form-item
                  v-for="item in chainFileItems"
                  :key="'chain-' + item.key"
                  :label="item.label"
                  label-position="top"
                  class="quanyu-file-field"
                >
                  <el-input
                    v-model="chainFileNames[item.key]"
                    :placeholder="item.placeholder"
                    readonly
                  >
                    <template #append>
                      <el-upload
                        :ref="el => { if (el) chainUploadRefs[item.key] = el }"
                        :auto-upload="false"
                        :show-file-list="false"
                        accept=".asc,.txt"
                        @change="(f, fs) => handleChainFile(item.key, f, fs)"
                      >
                        <el-button
                          class="quanyu-upload-trigger"
                          @click.stop="triggerChainUpload(item.key)"
                        >
                          <i class="iconfont icon-daoru"></i>
                        </el-button>
                      </el-upload>
                    </template>
                  </el-input>
                </el-form-item>
              </el-form>

              <p class="quanyu-section-label">模型参数</p>
              <el-form :model="chainForm" label-position="top" class="quanyu-form">
                <div class="quanyu-param-grid">
                  <el-form-item label="时间步长 (s)">
                    <el-input v-model="chainForm.interval" placeholder="10" />
                  </el-form-item>
                  <el-form-item label="时间范围 (s)">
                    <el-input v-model="chainForm.Tmax" placeholder="200" />
                  </el-form-item>
                  <el-form-item label="模拟名称" style="grid-column: 1 / -1">
                    <el-input v-model="chainSimName" placeholder="例如：色东普-拦挡+开槽" maxlength="60" />
                  </el-form-item>
                </div>
                <el-form-item class="quanyu-note">
                  <span>
                    支持 .tif / .tiff / .txt / .asc（ESRI ASCII）；txt / asc 自带 xllcorner /
                    yllcorner 头部时按「数据坐标系」解释，无头部时按「源区中心」经纬度定位。
                    灾前地形 / 灾后地形 / 初始水深在本面板独立选择，三份都不选时使用内置示例数据。
                  </span>
                </el-form-item>
              </el-form>
            </template>

            <!-- 冰川泥石流沿程调控技术：DepthAveraged2D 原生 barrier.asc -->
            <template v-else>
              <p class="quanyu-section-label">输入数据</p>
              <el-form label-position="top" class="quanyu-form">
                <el-form-item
                  v-for="item in barrierAlphaFileItems"
                  :key="'barrier-alpha-' + item.key"
                  :label="item.label"
                  class="quanyu-file-field"
                >
                  <el-input
                    v-model="barrierAlphaFileNames[item.key]"
                    :placeholder="item.placeholder"
                    readonly
                  >
                    <template #append>
                      <el-upload
                        :ref="el => { if (el) barrierAlphaUploadRefs[item.key] = el }"
                        :auto-upload="false"
                        :show-file-list="false"
                        accept=".asc,.txt"
                        @change="(f, fs) => handleBarrierAlphaFile(item.key, f, fs)"
                      >
                        <el-button
                          class="quanyu-upload-trigger"
                          @click.stop="triggerBarrierAlphaUpload(item.key)"
                        >
                          <i class="iconfont icon-daoru"></i>
                        </el-button>
                      </el-upload>
                    </template>
                  </el-input>
                </el-form-item>
                <el-form-item label="时间步长 (s)" class="quanyu-file-field">
                  <el-input v-model="barrierAlphaTimeStep" placeholder="10" />
                </el-form-item>
                <el-form-item label="时间范围 (s)" class="quanyu-file-field">
                  <el-input v-model="barrierAlphaDuration" placeholder="200" />
                </el-form-item>

              </el-form>
            </template>
            <div class="terrain-row">
              <span class="terrain-label">{{ activeTerrainConfig.areaLabel }}</span>
              <el-button size="small" type="primary" plain @click="addTerrainFeature('barrier')"
                >添加拦挡</el-button
              >
              <el-button size="small" type="warning" plain @click="addTerrainFeature('notch')"
                >添加开槽</el-button
              >
              <el-button size="small" @click="clearTerrainBarriers">清空全部</el-button>
              <span class="terrain-status">共 {{ terrainBarriers.length }} 处</span>
            </div>
            <div class="terrain-barrier-list">
              <div
                v-for="(barrier, index) in terrainBarriers"
                :key="barrier.id"
                class="terrain-barrier-item"
                :class="{ 'is-active': barrier.id === activeTerrainBarrierId }"
                @click="activeTerrainBarrierId = barrier.id"
              >
                <div class="terrain-barrier-head">
                  <span class="terrain-barrier-index">
                    {{ barrier.type === 'notch' ? '开槽' : '拦挡' }} {{ index + 1 }}
                  </span>
                  <span class="terrain-barrier-state">
                    {{ barrier.polygon.length >= 3 ? '已绘制 ' + barrier.polygon.length + ' 点' : '未绘制' }}
                  </span>
                  <span class="terrain-barrier-actions">
                    <el-button size="small" type="primary" plain @click.stop="startTerrainDrawForBarrier(barrier.id)"
                      >绘制</el-button
                    >
                    <el-button size="small" @click.stop="removeTerrainBarrier(barrier.id)">删除</el-button>
                  </span>
                </div>
                <el-form label-width="auto" class="terrain-barrier-form">
                  <p class="terrain-param-caption">
                    {{ barrier.type === 'notch' ? '开槽物理参数' : '拦挡物理参数' }}
                  </p>
                  <div class="terrain-param-grid">
                    <el-form-item :label="barrier.type === 'notch' ? '开槽深度 (m)' : activeTerrainConfig.raiseLabel + ' (m)'">
                      <el-input
                        v-model="barrier.value"
                        :placeholder="barrier.type === 'notch' ? '例如 5' : activeTerrainConfig.raisePlaceholder"
                        @change="emitTerrainFeatures"
                      />
                    </el-form-item>

                    <template v-if="barrier.type !== 'notch'">
                      <el-form-item label="拦挡长度 (m)">
                        <el-input :model-value="barrierLength(barrier)" readonly />
                      </el-form-item>
                      <el-form-item label="拦挡顶宽 (m)">
                        <el-input v-model="barrier.props.topWidth" />
                      </el-form-item>
                      <el-form-item label="拦挡类型">
                        <el-select v-model="barrier.props.barrierType">
                          <el-option label="刚性拦挡" value="刚性拦挡" />
                          <el-option label="柔性拦挡" value="柔性拦挡" />
                        </el-select>
                      </el-form-item>
                      <el-form-item label="结构形式">
                        <el-select v-model="barrier.props.structure">
                          <el-option label="混凝土重力坝" value="混凝土重力坝" />
                          <el-option label="格栅坝" value="格栅坝" />
                          <el-option label="石笼坝" value="石笼坝" />
                          <el-option label="土石坝" value="土石坝" />
                        </el-select>
                      </el-form-item>
                      <el-form-item label="透水率 (%)">
                        <el-input v-model="barrier.props.permeability" />
                      </el-form-item>
                      <el-form-item label="材料强度 (MPa)">
                        <el-input v-model="barrier.props.strength" />
                      </el-form-item>
                      <el-form-item label="基础埋深 (m)">
                        <el-input v-model="barrier.props.embedDepth" />
                      </el-form-item>
                    </template>

                    <template v-else>
                      <el-form-item label="槽底宽度 (m)">
                        <el-input v-model="barrier.props.bottomWidth" />
                      </el-form-item>
                      <el-form-item label="边坡系数">
                        <el-input v-model="barrier.props.sideSlope" />
                      </el-form-item>
                      <el-form-item label="断面形式">
                        <el-select v-model="barrier.props.section">
                          <el-option label="矩形" value="矩形" />
                          <el-option label="梯形" value="梯形" />
                          <el-option label="复式断面" value="复式断面" />
                        </el-select>
                      </el-form-item>
                      <el-form-item label="纵坡 (%)">
                        <el-input v-model="barrier.props.longitudinalSlope" />
                      </el-form-item>
                      <el-form-item label="护砌类型">
                        <el-select v-model="barrier.props.lining">
                          <el-option label="无护砌" value="无护砌" />
                          <el-option label="混凝土" value="混凝土" />
                          <el-option label="块石" value="块石" />
                          <el-option label="石笼" value="石笼" />
                        </el-select>
                      </el-form-item>
                    </template>
                  </div>
                </el-form>

              </div>
              <p v-if="!terrainBarriers.length" class="terrain-hint">
                还没有调控段，点击「添加拦挡」或「添加开槽」后在地图上绘制范围。
              </p>
            </div>
            <p class="terrain-hint">{{ activeTerrainConfig.hint }}</p>
            <p class="terrain-hint terrain-compare-hint">
              对照实验：到
              <strong>{{ activeTerrainConfig.compareLabel }}</strong>
              用<strong>完全相同的输入与参数</strong>再跑一次（不绘制调控范围），两次结果才具有可比性；
              若其余参数（计算时长、物源厚度等）不同，拦挡带来的差异会被掩盖。
            </p>
            <div class="terrain-actions">
              <el-button @click="openRegulationHistory(regulationMode)">历史模拟</el-button>
              <el-button @click="terrainRegulationVisible = false">取消</el-button>
              <el-button
                type="primary"
                :loading="terrainRunning"
                @click="submitTerrainRegulation(regulationMode)"
                >{{ activeTerrainConfig.runText }}</el-button
              >
            </div>
          </div>
        </el-dialog>
          <el-dialog
            v-model="regulationHistoryVisible"
            class="model-help-dialog"
            width="1020px"
            :close-on-click-modal="false"
            top="80px"
          >
            <template #title>
              <div class="model-help-head">
                <span class="model-help-title">{{ regulationHistoryTitle }}</span>
                <span class="model-help-subtitle"
                  >选择任意一次运行结果，直接在三维场景中回放（含地形调控与基准工况）</span
                >
              </div>
            </template>
            <div class="help-body">
              <p v-if="regulationHistoryLoading" style="margin: 6px 0">
                历史记录读取中...
              </p>
              <p v-else-if="!regulationHistoryItems.length" style="margin: 6px 0">
                暂无可回放的历史模拟记录。
              </p>
              <table v-else class="pro-history-table">
                <thead>
                  <tr>
                    <th>运行时间</th>
                    <th>任务号</th>
                    <th>帧数</th>
                    <th>最大厚度/水深 (m)</th>
                    <th>工况</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in regulationHistoryItems" :key="item.jobId">
                    <td>{{ item.createdAtText }}</td>
                    <td class="history-jobid">{{ item.jobId }}</td>
                    <td>{{ item.frameCount }}</td>
                    <td>{{ Number(item.globalMax || 0).toFixed(1) }}</td>
                    <td>{{ regulationHistoryCondition(item) }}</td>
                    <td>
                      <el-button
                        v-if="proHistoryPlayable(item)"
                        link
                        type="primary"
                        :loading="historyDetailLoadingJobId === item.jobId"
                        :disabled="!!historyDetailLoadingJobId && historyDetailLoadingJobId !== item.jobId"
                        @click="loadRegulationHistory(item)"
                        >加载</el-button
                      >
                      <span v-else style="opacity: 0.55">缺少坐标</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </el-dialog>
      </div>
    </div>

    <!-- 结果示例图全屏预览（点击任意位置关闭） -->
    <Teleport to="body">
      <div
        v-if="previewSrc"
        class="help-image-preview"
        @click="previewSrc = ''"
      >
        <img :src="previewSrc" alt="结果示例大图" />
      </div>
    </Teleport>
    <el-dialog
      v-model="sdpHistoryVisible"
      class="model-help-dialog"
      width="1000px"
      :close-on-click-modal="false"
      top="80px"
    >
      <template #title>
        <div class="model-help-head">
          <span class="model-help-title">启动物源历史</span>
          <span class="model-help-subtitle">
            {{ sdpHistoryPurpose === 'alpha' ? '选择一次结果作为冰川泥石流动力学模型的启动物源' : '任意一次结果可直接在地图上查看' }}
          </span>
        </div>
      </template>
      <div class="help-body">
        <p v-if="sdpHistoryLoading" style="margin: 6px 0">历史结果读取中...</p>
        <p v-else-if="!sdpHistoryItems.length" style="margin: 6px 0">暂无历史结果。</p>
        <table v-else class="pro-history-table">
          <thead>
            <tr>
              <th>运行时间</th>
              <th>来源</th>
              <th>名称</th>
              <th>最大物源厚度 (m)</th>
              <th>平均厚度 (m)</th>
              <th>物源体积 (万 m³)</th>
              <th>任务ID</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in sdpHistoryItems" :key="item.id || item.runId">
              <td>{{ item.createdAtText || '—' }}</td>
              <td>{{ item.modelLabel || '泥石流启动物源计算模型' }}</td>
              <td>{{ item.name || '—' }}</td>
              <td>{{ sdpStat(item, 'max').toFixed(2) }}</td>
              <td>{{ sdpStat(item, 'mean').toFixed(2) }}</td>
              <td>{{ (sdpVolume(item) / 10000).toFixed(2) }}</td>
              <td class="history-jobid">{{ item.id || item.runId }}</td>
              <td>
                <el-button link type="primary" @click="useSdpHistoryItem(item)">
                  {{ sdpHistoryPurpose === 'alpha' ? '选用' : '查看' }}
                </el-button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </el-dialog>
    <el-dialog
      v-model="proAvainitPickerVisible"
      class="model-help-dialog"
      width="860px"
      :close-on-click-modal="false"
      top="80px"
    >
      <template #title>
        <div class="model-help-head">
          <span class="model-help-title">启动物源历史</span>
          <span class="model-help-subtitle">选择一次绘制的源区作为动力学模型的物源</span>
        </div>
      </template>
      <div class="help-body">
        <p v-if="proAvainitLoading" style="margin: 6px 0">读取中...</p>
        <p v-else-if="!proAvainitItems.length" style="margin: 6px 0">暂无启动模型结果。</p>
        <table v-else class="pro-history-table">
          <thead>
            <tr>
              <th>运行时间</th>
              <th>来源</th>
              <th>任务ID</th>
              <th>最大厚度 (m)</th>
              <th>物源体积 (万 m³)</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in proAvainitItems" :key="item.id || item.jobId">
              <td>{{ item.createdAtText || '—' }}</td>
              <td>{{ item.modelLabel || '冰岩崩启动模型' }}</td>
              <td class="history-jobid">{{ item.id || item.jobId }}</td>
              <td>{{ Number(item.maxValue || 0).toFixed(2) }}</td>
              <td>{{ (Number(item.volume || 0) / 10000).toFixed(2) }}</td>
              <td>
                <el-button link type="primary" @click="chooseAvainitSource(item)">选用</el-button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </el-dialog>

  <el-dialog
    v-model="basinScenarioVisible"
    width="780px"
    :close-on-click-modal="false"
    class="dialog_lightGBM scenario-dialog scenario-dialog-pro"
    append-to-body
  >
    <template #header>
      <div class="scenario-dialog-header">
        <div class="scenario-dialog-emblem">易</div>
        <div class="model-dialog-heading">
          <span class="model-dialog-title">流域单元参数试算</span>
          <span class="model-dialog-subtitle">当前流域 · {{ basinScenarioCode }}</span>
        </div>
        <span class="scenario-status-pill">写回链式结果</span>
      </div>
    </template>

    <div class="scenario-body">
      <div class="scenario-context-strip">
        <span class="scenario-context-label">评估对象</span>
        <b>{{ basinScenarioCode }}</b>
        <span>修改参数后仅重算当前流域，并同步更新其 A 级状态。</span>
      </div>

      <section class="scenario-section">
        <div class="scenario-section-head">
          <span>易发性参数</span>
          <small>缺失因子按当前输入值参与 LightGBM</small>
        </div>
        <el-form label-position="top" class="scenario-form">
          <div class="scenario-field-grid">
            <el-form-item v-for="item in GBM_EDIT_FIELDS" :key="item.key" :label="item.label">
              <el-input v-model="basinScenario[item.key]" type="number" />
            </el-form-item>
          </div>
        </el-form>
      </section>

      <section v-if="basinScenarioResult" class="scenario-result-panel">
        <div class="scenario-result-heading">
          <span>试算结果</span>
          <small>结果已覆盖当前流域的易发性状态</small>
        </div>
        <div class="scenario-kpi-grid scenario-kpi-grid-basin">
          <div class="scenario-kpi primary">
            <span>发生概率</span>
            <b>{{ Number(basinScenarioResult.probability || 0).toFixed(4) }}</b>
          </div>
          <div class="scenario-kpi">
            <span>易发性等级</span>
            <b>{{ basinScenarioResult.level || '—' }}</b>
          </div>
        </div>
      </section>
      <div v-else class="scenario-empty-result">
        调整参数后点击“开始试算”，结果会显示在这里。
      </div>

      <div class="scenario-footer">
        <el-button type="primary" class="scenario-primary-btn" :loading="basinScenarioRunning" @click="runBasinScenario">
          {{ basinScenarioResult ? '重新试算' : '开始试算' }}
        </el-button>
        <el-button class="scenario-secondary-btn" @click="basinScenarioVisible = false">关闭</el-button>
      </div>
    </div>
  </el-dialog>

  <el-dialog
    v-model="gullyScenarioVisible"
    width="760px"
    :close-on-click-modal="false"
    class="dialog_lightGBM scenario-dialog scenario-dialog-pro"
    append-to-body
  >
    <template #header>
      <div class="scenario-dialog-header">
        <div class="scenario-dialog-emblem">沟</div>
        <div class="model-dialog-heading">
          <span class="model-dialog-title">沟谷参数试算</span>
          <span class="model-dialog-subtitle">当前沟谷 · {{ gullyScenarioCode }}</span>
        </div>
        <span class="scenario-status-pill">CF / A × B</span>
      </div>
    </template>

    <div class="scenario-body">
      <div class="scenario-context-strip scenario-context-grid">
        <div><span class="scenario-context-label">父流域</span><b>{{ gullyScenarioParentCode || '—' }}</b></div>
        <div><span class="scenario-context-label">A 级</span><b>{{ gullyScenarioBasinALevel }}</b></div>
        <div class="scenario-context-note">修改参数后仅重算当前沟谷，并写回地图与堵江统计。</div>
      </div>

      <section class="scenario-section">
        <div class="scenario-section-head">
          <span>水动力参数</span>
          <small>流量单位 m³/s，宽度单位 m</small>
        </div>
        <el-form label-position="top" class="scenario-form">
          <div class="scenario-field-grid scenario-field-grid-2">
            <el-form-item label="主河流量 Qm">
              <el-input v-model="gullyScenario.Qm" type="number"><template #append>m³/s</template></el-input>
            </el-form-item>
            <el-form-item label="主河宽度 Bm">
              <el-input v-model="gullyScenario.Bm" type="number"><template #append>m</template></el-input>
            </el-form-item>
            <el-form-item label="支沟流量 Qb">
              <el-input v-model="gullyScenario.Qb" type="number"><template #append>m³/s</template></el-input>
            </el-form-item>
            <el-form-item label="支沟宽度 Bb">
              <el-input v-model="gullyScenario.Bb" type="number"><template #append>m</template></el-input>
            </el-form-item>
          </div>
        </el-form>
      </section>

      <section class="scenario-section">
        <div class="scenario-section-head">
          <span>入汇与密度</span>
          <small>用于计算入汇角项和密度比项</small>
        </div>
        <el-form label-position="top" class="scenario-form">
          <div class="scenario-field-grid">
            <el-form-item label="入汇角 θ">
              <el-input v-model="gullyScenario.theta_deg" type="number"><template #append>°</template></el-input>
            </el-form-item>
            <el-form-item label="泥石流密度 γb">
              <el-input v-model="gullyScenario.gamma_b" type="number" />
            </el-form-item>
            <el-form-item label="主河水密度 γm">
              <el-input v-model="gullyScenario.gamma_m" type="number" />
            </el-form-item>
          </div>
        </el-form>
      </section>

      <section v-if="gullyScenarioResult" class="scenario-result-panel scenario-result-panel-gully">
        <div class="scenario-hazard-summary">
          <span>综合危险等级</span>
          <b>{{ gullyScenarioResult.hazard.hazLabel }}</b>
          <small>CF {{ gullyScenarioResult.CF.toFixed(4) }} · {{ gullyScenarioResult.status }}</small>
        </div>
        <div class="scenario-kpi-grid scenario-kpi-grid-gully">
          <div class="scenario-kpi"><span>CF 阈值</span><b>{{ gullyScenarioResult.threshold.toFixed(4) }}</b></div>
          <div class="scenario-kpi"><span>FR</span><b>{{ gullyScenarioResult.FR.toFixed(4) }}</b></div>
          <div class="scenario-kpi"><span>CF</span><b>{{ gullyScenarioResult.CF.toFixed(4) }}</b></div>
          <div class="scenario-kpi"><span>K</span><b>{{ gullyScenarioResult.K.toFixed(4) }}</b></div>
          <div class="scenario-kpi"><span>B 级</span><b>{{ gullyScenarioResult.hazard.bLevel }}</b></div>
          <div class="scenario-kpi"><span>A 级</span><b>{{ gullyScenarioResult.hazard.aLevel }}</b></div>
        </div>
      </section>
      <div v-else class="scenario-empty-result">
        调整参数后点击“重新计算 CF”，结果会显示在这里。
      </div>

      <div class="scenario-footer">
        <el-button type="primary" class="scenario-primary-btn" @click="runGullyScenario">重新计算 CF</el-button>
        <el-button class="scenario-secondary-btn" @click="gullyScenarioVisible = false">关闭</el-button>
      </div>
    </div>
  </el-dialog>
  </div>
</template>

<script setup>
import { QuestionFilled } from '@element-plus/icons-vue'
import { ElMessageBox } from 'element-plus'
// import { UploadInstance } from 'element-plus'
import { ElMessage } from 'element-plus'
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { reactive } from 'vue'
import axios from 'axios'
import modelService from '../services/modelService'
import IceRockRiskChainDialog from './IceRockRiskChainDialog.vue'
import MonitoringDeviceListDialog from './MonitoringDeviceListDialog.vue'
import {
  AVAINIT_MODE_LABELS,
  buildAvainitChainProParams,
  buildAvainitRequest,
  validateAvainitChainInputs,
} from '../utils/avainitChain'
import {
  buildSdpAlphaRunPayload,
  buildSdpAlphaSdpParams,
  validateSdpAlphaChainInputs,
} from '../utils/sdpAlphaChain'
import { buildDynamicsRenderResult } from '../utils/dynamicsResult'
import {
  RISK_BASE_LEAF_IDS,
  RISK_BASE_TREE_NODE,
  RISK_GLACIER_LEAF_IDS,
  RISK_GLACIER_TREE_NODE,
} from '../config/riskSourceCatalog'
import { diffLayerSelection } from '../utils/layerTreeSelection'
import {
  basinALevelMap,
  basinResultForCode,
  featureParentBasinCode,
  filterGullyGeoJsonByBasinCodes,
  hazardFromCf,
  summarizeGullyGeoJson,
  summarizeSusceptibilityGeoJson,
  updateSusceptibilitySummaryFromBasin,
} from '../utils/glacierRiskChain'

// 「数值计算模型集」里的静态数据卡片：勾选状态与可用时段由 MapHome（资源目录同一套管线）下传
const props = defineProps({
  dataLayerChecked: { type: Array, default: () => [] },
  dangerLevelFiles: { type: Array, default: () => [] },
  dangerLevelSelected: { type: String, default: '' },
  generateCesiumTerrainFallback: { type: Function, default: null },
})
// import { exec } from 'child_process'
const dialogVisible = ref(false)
const dialogVisibleGBM = ref(false)
const dialog_inverseV = ref(false)
const dialog_avainit = ref(false)
const openHelpDialog_fxy = ref(false)
// 参数说明里结果示例图的全屏预览地址
const previewSrc = ref('')
const openHelpDialog_flood = ref(false)
const openHelpDialog_inverseV = ref(false)
const openHelpDialog_gbm = ref(false)
const openHelpDialog_seismic = ref(false)
const openHelpDialog_avainit = ref(false)
const openHelpDialog_sdp = ref(false)
const openHelpDialog_quanyu = ref(false)
const uploadRef = ref(null)
const selectedDisplFile = ref(null)
const fileName_inverseV = ref('')
// --- GBM 上传相关 ---
const uploadRefGBM = ref(null)
const fileNameGBM = ref('')
const fileGBM = ref()
// shp/dbf/shx/prj 一次选中会触发多次上传回调，这里按批次归并，全部上传完成后只发起一次推理
const gbmSubmitting = ref(false)
const gbmUploadBatch = reactive({
  active: false,
  total: 0,
  succeeded: 0,
  savedFiles: [],
})
const formGBM = reactive({
  name: '',
  // 前端不用把 targetFolder 强行传死，若后端需要可以传；这里演示也可以传
  targetFolder: './src/assets/shps',
})
// --- 冰川泥石流灾害链风险源判识模型 ---
const dialogVisibleGullyDam = ref(false)
const uploadRefGullyDam = ref(null)
const fileNameGullyDam = ref('')
const fileGullyDam = ref([])
const uploadRefRiskBasin = ref(null)
const fileNameRiskBasin = ref('')
const fileRiskBasin = ref([])
const gullyDamSubmitting = ref(false)
const gullyDamThresholdMode = ref('-8.572')
const gullyDamCustomThreshold = ref(-8.572)
const gullyDamDefaultGammaB = ref(2.1)
const gullyDamDefaultGammaM = ref(1.0)
const riskChainStage = ref(1)
const riskChainStage1Result = ref(null)
const riskChainStage2Result = ref(null)
const riskChainStage2RawGeojson = ref(null)
const riskChainStage2Summary = ref(null)
const riskChainStage2Geojson = ref(null)
const riskChainSelectedBasinCode = ref('')
const riskChainStageSubtitle = computed(() => '双 SHP 输入 · 一键链式分析')
const riskChainRunning = ref(false)
const riskChainStep = ref('')
const riskChainLevelRows = computed(() => {
  const counts = riskChainStage1Result.value?.counts || {}
  return ['极高', '高', '中', '低', '极低'].map(level => ({ level, count: counts[level] || 0 }))
})
const riskChainHighBasinCodes = computed(() => riskChainStage1Result.value?.highBasinCodes || [])
const riskChainSelectedBasinResult = computed(() =>
  basinResultForCode(riskChainStage1Result.value, riskChainSelectedBasinCode.value),
)

const resetRiskChainState = () => {
  riskChainStage.value = 1
  riskChainStage1Result.value = null
  riskChainStage2Result.value = null
  riskChainStage2RawGeojson.value = null
  riskChainStage2Summary.value = null
  riskChainStage2Geojson.value = null
  riskChainSelectedBasinCode.value = ''
  riskChainRunning.value = false
  riskChainStep.value = ''
  basinScenarioVisible.value = false
  gullyScenarioVisible.value = false
  resetGbmInputs()
  resetGullyDamInputs()
  clearRiskBasinUpload()
  $emit('openLayers', { clearGullyDamResult: true })
  $emit('openLayers', { clearSuscResult: true })
}

const openRiskChain = () => {
  if (!riskChainStage1Result.value) riskChainStage.value = 1
  resetGbmInputs()
  resetGullyDamInputs()
  clearRiskBasinUpload()
}
const switchRiskChainStage = stage => {
  if (stage === 2 && !riskChainStage1Result.value) {
    ElMessage.warning('请先完成阶段一易发性评估')
    return
  }
  riskChainStage.value = stage
}
const enterRiskChainStage2FromBasin = basinCode => {
  if (!riskChainStage1Result.value) {
    ElMessage.warning('请先完成阶段一易发性评估')
    return
  }
  riskChainSelectedBasinCode.value = String(basinCode || '')
  riskChainStage.value = 2
  if (riskChainStage2RawGeojson.value) {
    dialogVisibleGullyDam.value = false
    applyRiskChainStage2Filter(riskChainStage2RawGeojson.value, riskChainStage2Summary.value, false)
    const aLevel = riskChainSelectedBasinResult.value?.aLevel || 'A3'
    ElMessage.success('已查看父流域 ' + basinCode + '（' + aLevel + '）的关联沟谷')
    return
  }
  dialogVisibleGullyDam.value = true
  ElMessage.warning('当前还没有沟谷计算结果，请先运行链式分析')
}

const enterRiskChainStage2 = () => {
  if (!riskChainStage1Result.value) {
    ElMessage.warning('请先完成阶段一易发性评估')
    return
  }
  riskChainSelectedBasinCode.value = ''
  riskChainStage.value = 2
  if (riskChainStage2RawGeojson.value) {
    applyRiskChainStage2Filter(riskChainStage2RawGeojson.value, riskChainStage2Summary.value, false)
  }
}
const clearRiskChainStage2Layer = () => {
  riskChainStage2Geojson.value = null
  $emit('openLayers', { clearGullyDamResult: true })
}

const applyRiskChainStage2Filter = (rawGeojson, summary, notify = true, emitLayer = true) => {
  const stage1Codes = riskChainSelectedBasinCode.value
    ? [riskChainSelectedBasinCode.value]
    : riskChainHighBasinCodes.value
  if (!stage1Codes.length) {
    riskChainStage2Result.value = {
      totalCount: rawGeojson?.features?.length || 0,
      matchedCount: 0,
      highBasinCount: 0,
      usedFallback: false,
      summary: summary || {},
      selectedBasinCode: '',
      geojson: null,
    }
    clearRiskChainStage2Layer()
    if (notify) ElMessage.warning('阶段一未识别高/极高易发流域，无法建立阶段二关联')
    return false
  }
  const filtered = filterGullyGeoJsonByBasinCodes(rawGeojson, stage1Codes)
  if (filtered.filtered && filtered.matchedCount === 0) {
    riskChainStage2Result.value = {
      totalCount: filtered.totalCount,
      matchedCount: 0,
      highBasinCount: stage1Codes.length,
      usedFallback: false,
      summary: summary || {},
      selectedBasinCode: riskChainSelectedBasinCode.value,
      geojson: null,
    }
    clearRiskChainStage2Layer()
    if (notify) {
      ElMessage.warning(
        riskChainSelectedBasinCode.value
          ? `阶段二结果未匹配到父流域 ${riskChainSelectedBasinCode.value}`
          : '阶段二结果未匹配到阶段一高/极高流域编号',
      )
    }
    return false
  }
  const resultGeoJson = filtered.geojson
  const scopedSummary = {
    ...(summary || riskChainStage2Summary.value || {}),
    ...summarizeGullyGeoJson(resultGeoJson),
  }
  riskChainStage2Geojson.value = resultGeoJson
  riskChainStage2Summary.value = scopedSummary
  riskChainStage2Result.value = {
    totalCount: filtered.totalCount,
    matchedCount: filtered.matchedCount,
    highBasinCount: stage1Codes.length,
    usedFallback: false,
    summary: scopedSummary,
    selectedBasinCode: riskChainSelectedBasinCode.value,
    geojson: resultGeoJson,
  }
  if (emitLayer) {
    $emit('openLayers', {
      gullyDamResult: resultGeoJson,
      gullyDamSummary: scopedSummary,
      preserveSuscUnderlay: Boolean(riskChainSelectedBasinCode.value),
    })
  }
  return true
}

const clearRiskChainBasinFilter = () => {
  riskChainSelectedBasinCode.value = ''
  if (riskChainStage2RawGeojson.value) {
    applyRiskChainStage2Filter(
      riskChainStage2RawGeojson.value,
      riskChainStage2Summary.value,
      false,
    )
  }
}

const focusRiskChainParentBasin = basinCode => {
  riskChainStage.value = 1
  riskChainSelectedBasinCode.value = ''
  emitter.emit('risk-chain:focus-basin-on-map', String(basinCode || ''))
}

const GBM_FEATURE_DEFS = [
  { key: 'Aspect', aliases: ['Aspect', 'aspect'], label: '坡向', edit: true },
  { key: 'Curvature', aliases: ['Curvature', 'curvature'], label: '曲率', edit: true },
  { key: 'Fault distance', aliases: ['FaultDist', 'Fault distance', 'Fault dist'], label: '距断层距离', edit: true },
  { key: 'Glacier area ratio', aliases: ['GlacierRat', 'Glacier area ratio', 'Glacier ar'], label: '冰川面积比例', edit: true },
  { key: 'Gully gradient', aliases: ['GullyGrad', 'Gully gradient', 'Gully grad'], label: '沟道比降', edit: false },
  { key: 'NDVI', aliases: ['NDVI', 'ndvi'], label: 'NDVI', edit: true },
  { key: 'Precipitation', aliases: ['Precip', 'Precipitation', 'Precipitat'], label: '降水量', edit: true },
  { key: 'Relief amplitude', aliases: ['ReliefAmp', 'Relief amplitude', 'Relief amp'], label: '起伏度', edit: true },
  { key: 'Slope', aliases: ['Slope', 'slope'], label: '坡度', edit: true },
  { key: 'Soil thickness', aliases: ['SoilThick', 'Soil thickness', 'Soil thick'], label: '土壤厚度', edit: false },
  { key: 'SPI', aliases: ['SPI', 'spi'], label: 'SPI', edit: false },
  { key: 'Stream Distance', aliases: ['StreamDist', 'Stream Distance', 'Stream Dis'], label: '距河流距离', edit: true },
  { key: 'Surface roughness', aliases: ['SurfRough', 'Surface roughness', 'Surface ro'], label: '地表粗糙度', edit: false },
  { key: 'Temperature', aliases: ['Temp', 'Temperature', 'Temperatur'], label: '气温', edit: false },
  { key: 'TWI', aliases: ['TWI', 'twi'], label: 'TWI', edit: false },
]
const GBM_EDIT_FIELDS = GBM_FEATURE_DEFS.filter(item => item.edit)

const basinScenarioVisible = ref(false)
const basinScenarioRunning = ref(false)
const basinScenarioCode = ref('')
const basinScenarioResult = ref(null)
const basinScenario = reactive(Object.fromEntries(GBM_FEATURE_DEFS.map(item => [item.key, ''])))
let basinScenarioRequestSeq = 0

const readScenarioValue = (props, aliases) => {
  for (const alias of aliases) {
    if (props?.[alias] !== undefined && props[alias] !== null && props[alias] !== '') {
      return String(props[alias])
    }
  }
  const entries = Object.entries(props || {})
  for (const alias of aliases) {
    const lower = alias.toLowerCase()
    const found = entries.find(([key]) => key.toLowerCase() === lower)
    if (found && found[1] !== undefined && found[1] !== null && found[1] !== '') return String(found[1])
  }
  return '0'
}

const openBasinScenarioEditor = props => {
  basinScenarioRequestSeq += 1
  basinScenarioRunning.value = false
  basinScenarioCode.value = String(props?.Id ?? props?.id ?? props?.basin_code ?? '流域单元')
  for (const item of GBM_FEATURE_DEFS) {
    basinScenario[item.key] = readScenarioValue(props, item.aliases)
  }
  basinScenarioResult.value = null
  basinScenarioVisible.value = true
}

const runBasinScenario = async () => {
  if (basinScenarioRunning.value) return
  const featureEntries = GBM_FEATURE_DEFS.map(item => [item.key, Number(basinScenario[item.key])])
  if (featureEntries.some(([, value]) => !Number.isFinite(value))) {
    ElMessage.warning('请检查流域参数，所有输入项都必须是有效数字')
    return
  }
  const requestId = ++basinScenarioRequestSeq
  basinScenarioRunning.value = true
  try {
    const result = await modelService.predictGbmSingle({
      features: Object.fromEntries(featureEntries),
      breaks: riskChainStage1Result.value?.breaks || [],
    })
    if (requestId === basinScenarioRequestSeq) {
      basinScenarioResult.value = result
      if (riskChainStage1Result.value) {
        const updatedSummary = updateSusceptibilitySummaryFromBasin(
          riskChainStage1Result.value,
          basinScenarioCode.value,
          result,
        )
        riskChainStage1Result.value = updatedSummary
        const aLevel = basinResultForCode(updatedSummary, basinScenarioCode.value)?.aLevel || ''
        riskChainStage2RawGeojson.value = null
        riskChainStage2Summary.value = null
        riskChainStage2Result.value = null
        clearRiskChainStage2Layer()
        emitter.emit('risk-chain:basin-scenario-applied', {
          code: basinScenarioCode.value,
          result,
          aLevel,
          summary: updatedSummary,
        })
        ElMessage.success('当前流域结果已写回阶段一；阶段二需按新的 A 级重新执行')
      }
    }
  } catch (error) {
    if (requestId === basinScenarioRequestSeq) {
      const detail = error?.response?.data || error?.message || error
      ElMessage.error('单流域推理失败：' + (typeof detail === 'string' ? detail : JSON.stringify(detail)))
    }
  } finally {
    if (requestId === basinScenarioRequestSeq) basinScenarioRunning.value = false
  }
}

const gullyScenarioVisible = ref(false)
const gullyScenarioCode = ref('')
const gullyScenarioResult = ref(null)
const gullyScenarioProps = ref({})
const gullyScenarioParentCode = ref('')
const gullyScenarioBasinALevel = ref('A3')
const gullyScenarioOriginalDam = ref(false)
const gullyScenario = reactive({
  Qm: '', Bm: '', Qb: '', Bb: '', theta_deg: '', gamma_b: '2.1', gamma_m: '1.0',
})

const openGullyScenarioEditor = props => {
  gullyScenarioProps.value = { ...(props || {}) }
  gullyScenarioCode.value = String(props?.gully_name || props?.sample_id || props?.basin_code || '沟谷单元')
  gullyScenarioParentCode.value = String(
    featureParentBasinCode(props)
  )
  gullyScenarioBasinALevel.value =
    basinResultForCode(riskChainStage1Result.value, gullyScenarioParentCode.value)?.aLevel ||
    props?.a_lvl ||
    props?.stage1_a ||
    props?.grade_A ||
    'A3'
  gullyScenarioOriginalDam.value =
    String(props?.cf_stat || '').includes('可能堵江') || String(props?.is_dam || '') === '是'
  for (const key of Object.keys(gullyScenario)) {
    const aliases = key === 'theta_deg' ? ['theta_deg', 'theta'] : [key, key.toLowerCase()]
    gullyScenario[key] = readScenarioValue(props, aliases)
  }
  gullyScenarioResult.value = null
  gullyScenarioVisible.value = true
}

const updateGullyScenarioGeoJson = (geojson, identity, values) => {
  const next = geojson?.features?.length ? {
    ...geojson,
    features: geojson.features.map(feature => {
      const props = feature?.properties || {}
      const basinCode = featureParentBasinCode(props)
      const basinMatches = !identity.basin_code || basinCode === String(identity.basin_code)
      const sampleMatches = identity.sample_id &&
        [props.sample_id, props.sampleId].map(String).includes(String(identity.sample_id))
      const nameMatches = identity.gully_name &&
        [props.gully_name, props.dis_name, props.name].map(String).includes(String(identity.gully_name))
      const matched = basinMatches && Boolean(sampleMatches || nameMatches)
      return matched ? { ...feature, properties: { ...props, ...values } } : feature
    }),
  } : geojson
  return next
}

const runGullyScenario = () => {
  const values = Object.fromEntries(
    Object.entries(gullyScenario).map(([key, value]) => [key, Number(value)]),
  )
  if (![values.Qm, values.Bm, values.Qb, values.Bb].every(v => Number.isFinite(v) && v > 0)) {
    ElMessage.warning('Qm、Bm、Qb、Bb 必须为正数')
    return
  }
  if (!Number.isFinite(values.gamma_b) || values.gamma_b <= 0 ||
      !Number.isFinite(values.gamma_m) || values.gamma_m <= 0) {
    ElMessage.warning('泥石流密度和主河水密度必须为正数')
    return
  }
  if (!Number.isFinite(values.theta_deg) || values.theta_deg < 0 || values.theta_deg > 180) {
    ElMessage.warning('入汇角必须在 0°—180° 之间')
    return
  }
  const threshold = currentGullyDamThreshold()
  if (!Number.isFinite(threshold)) {
    ElMessage.warning('请先设置有效的 CF 阈值')
    return
  }
  const fr = (values.Qm / values.Bm) / (values.Qb / values.Bb)
  const cf = Math.log(fr)
    - 0.883 * Math.pow(1 - Math.cos(values.theta_deg * Math.PI / 180), 2)
    - 2.587 * (values.gamma_b / values.gamma_m)
  const hazard = hazardFromCf(cf, threshold, gullyScenarioBasinALevel.value)
  const scenarioResult = {
    threshold,
    FR: fr,
    CF: cf,
    K: hazard.kRatio,
    dam: hazard.isDam,
    status: hazard.cfStat,
    hazard,
  }
  gullyScenarioResult.value = scenarioResult
  const nextDam = hazard.isDam
  const previousDam = Boolean(gullyScenarioOriginalDam.value)
  const summary = {
    ...(riskChainStage2Summary.value || {}),
    dam: Math.max(0, Number(riskChainStage2Summary.value?.dam || 0) + Number(nextDam) - Number(previousDam)),
  }
  riskChainStage2Summary.value = summary
  const propertyPatch = {
    FR: fr,
    CF: cf,
    K_ratio: hazard.kRatio,
    cf_stat: hazard.cfStat,
    haz_label: hazard.hazLabel,
    is_dam: nextDam ? '是' : '否',
    a_lvl: hazard.aLevel,
    b_lvl: hazard.bLevel,
  }
  const identity = {
    sample_id: gullyScenarioProps.value?.sample_id || gullyScenarioProps.value?.sampleId || '',
    gully_name: gullyScenarioProps.value?.gully_name || gullyScenarioProps.value?.dis_name || gullyScenarioProps.value?.name || '',
    basin_code: gullyScenarioParentCode.value,
  }
  riskChainStage2RawGeojson.value = updateGullyScenarioGeoJson(
    riskChainStage2RawGeojson.value,
    identity,
    propertyPatch,
  )
  riskChainStage2Geojson.value = updateGullyScenarioGeoJson(
    riskChainStage2Geojson.value,
    identity,
    propertyPatch,
  )
  if (riskChainStage2Result.value) {
    riskChainStage2Result.value = {
      ...riskChainStage2Result.value,
      summary,
      geojson: riskChainStage2Geojson.value,
    }
  }
  emitter.emit('risk-chain:gully-scenario-applied', {
    identity,
    properties: propertyPatch,
    result: scenarioResult,
  })
  gullyScenarioProps.value = { ...gullyScenarioProps.value, ...propertyPatch }
  gullyScenarioOriginalDam.value = nextDam
  ElMessage.success('当前沟谷结果已写回堵江图层与统计')
}

const gullyDamScenario = reactive({
  defaultCrs: 'EPSG:32646',
  temperature: '5.0',
  faultDistance: '30000',
  glacierRatio: '15',
  precipitation: '700',
  riverDistance: '500',
  slopeAspect: '180',
  curvature: '0.002',
  ndvi: '0.001',
  relief: '250',
  sourceGrades: ['极高', '高'],
  subBasinMinArea: '0.5',
  gullyMinLength: '1000',
  confluenceSnap: '60',
  topologyCheck: true,
  flowAngleSource: 'attribute',
  defaultTheta: '45',
  mainUnitFlow: '120',
  tributaryUnitFlow: '20',
  matrixIWeight: '1.0',
  matrixIIWeight: '0.8',
  matrixIIIWeight: '0.5',
})

// --- 全域风险分析 ---
const dialogVisibleQuanYu = ref(false)
const quanYuLoading = ref(false)
const uploadRefsQuanYu = reactive({})
const quanYuFiles = reactive({})   // key → File
const quanYuFileNames = reactive({}) // key → display name
const quanyuFileItems = [
  { key:'elevation', label:'平均高程', placeholder:'选择 elevation.tif' },
  { key:'relief', label:'地形起伏度', placeholder:'选择 relief.tif' },
  { key:'watershed', label:'流域面积', placeholder:'选择 watershed.tif' },
  { key:'lithology', label:'地层岩性', placeholder:'选择 lithology.tif' },
  { key:'faultDensity', label:'断层密度', placeholder:'选择 fault_density.tif' },
  { key:'soilType', label:'土壤类型', placeholder:'选择 soil_type.tif' },
  { key:'waterDist', label:'距水系距离', placeholder:'选择 water_dist.tif' },
  { key:'drainageDensity', label:'河网密度', placeholder:'选择 drainage_density.tif' },
  { key:'rainfall', label:'降雨数据', placeholder:'选择 rainfall.tif' },
  { key:'landUse', label:'土地利用', placeholder:'选择 land_use.tif' },
  { key:'roadDist', label:'距公路距离', placeholder:'选择 road_dist.tif' },
  { key:'ndvi', label:'NDVI', placeholder:'选择 ndvi.tif' },
]
// 初始化
quanyuFileItems.forEach(item => {
  quanYuFileNames[item.key] = ''
  quanYuFiles[item.key] = null
})
const handleQuanYuFileChange = (key, uploadFile) => {
  quanYuFiles[key] = uploadFile.raw || uploadFile
  quanYuFileNames[key] = (uploadFile.raw || uploadFile).name || ''
}
const triggerQuanYuUpload = key => {
  const el = uploadRefsQuanYu[key]?.$el?.querySelector?.('input[type=file]')
  if (el) el.click()
}
const submitQuanYu = () => {
  const missing = quanyuFileItems.filter(item => !quanYuFiles[item.key])
  if (missing.length > 0) {
    ElMessage({ message: `请选择: ${missing.map(i => i.label).join('、')}`, type: 'warning' })
    return
  }
  dialogVisibleQuanYu.value = false
  quanYuLoading.value = true
  ElMessage({ message: '正在计算全域风险', type: 'info', duration: 0 })
  setTimeout(() => {
    quanYuLoading.value = false
    ElMessage.closeAll()
    ElMessage({ message: '计算完成，正在加载结果图层', type: 'success' })
    $emit('fullRiskAnalysis')
  }, 10000)
}

// --- 泥石流启动物源计算模型 ---
const dialogVisibleSDP = ref(false)
// 冰川泥石流动力学模型：DepthAveraged2D，仅暴露 z.asc / h.asc / 时间参数
const dialogAlpha = ref(false)
const openHelpDialog_alpha = ref(false)
const openHelpDialog_kuijue = ref(false)
const CHAIN_SIMULATION_CONFIGS = {
  glacier: {
    title: '冰川泥石流灾害链全过程模拟',
    subtitle: '物源启动 + 深度平均二维动力学参数配置',
  },
  kuijue: {
    title: '堵江溃决灾害链模型',
    subtitle: '堰塞湖形成—溃口发展—洪水传播三阶段参数配置',
  },
}
const simulationMode = ref('glacier')
const activeChainSimulationConfig = computed(() =>
  CHAIN_SIMULATION_CONFIGS[simulationMode.value] || CHAIN_SIMULATION_CONFIGS.glacier,
)
const openChainSimulationHelp = () => {
  if (simulationMode.value === 'kuijue') openHelpDialog_kuijue.value = true
  else openHelpDialog_alpha.value = true
}
const alphaUploadRefs = reactive({})
const alphaFiles = reactive({})
const alphaFileNames = reactive({})
const alphaTimeStep = ref('10')
const alphaDuration = ref('200')
const alphaSimName = ref('')
const alphaFileItems = [
  { key: 'z', label: '地形高程 z.asc', placeholder: '选择 z.asc' },
  { key: 'h', label: '物源厚度 h.asc', placeholder: '选择 h.asc' },
]
alphaFileItems.forEach(item => {
  alphaFileNames[item.key] = ''
  alphaFiles[item.key] = null
})
// 输入来源：本地文件上传 / 使用 SDP 启动物源结果
const alphaSourceType = ref('local')
const alphaThicknessRatio = ref('100')
const alphaSdpRunId = ref('')
const alphaSdpName = ref('')
const alphaVisibleFileItems = computed(() =>
  alphaFileItems.filter(item => item.key === 'z'),
)
const alphaSdpLabel = computed(() =>
  alphaSdpRunId.value ? (alphaSdpName.value || '未命名') + ' · ' + alphaSdpRunId.value : '',
)
const handleAlphaFile = (key, uploadFile, uploadFiles) => {
  const f = (uploadFiles && uploadFiles[0]?.raw) || uploadFile.raw || uploadFile
  alphaFiles[key] = f
  alphaFileNames[key] = f?.name || ''
}
const triggerAlphaUpload = key => {
  const el = alphaUploadRefs[key]?.$el?.querySelector?.('input[type=file]')
  if (el) el.click()
}
const resetAlphaInputs = () => {
  if (sdpAlphaChainRunning.value) return
  sdpAlphaChainRunning.value = false
  fileNameRain.value = ''
  fileNameTemp.value = ''
  fileRainPath.value = ''
  fileTempPath.value = ''
  formSDP.ice_content = '0.2'
  alphaTimeStep.value = '10'
  alphaDuration.value = '200'
  alphaSimName.value = ''
  alphaSourceType.value = 'local'
  alphaThicknessRatio.value = '100'
  alphaSdpRunId.value = ''
  alphaSdpName.value = ''
  new Set([...Object.keys(alphaFiles), ...Object.keys(alphaFileNames)]).forEach(key => {
    delete alphaFiles[key]
    delete alphaFileNames[key]
  })
  Object.values(alphaUploadRefs).forEach(refItem => refItem?.clearFiles?.())
}

const alphaHistoryVisible = ref(false)
const alphaHistoryLoading = ref(false)
const alphaHistoryItems = ref([])
const historyDetailLoadingJobId = ref('')

const historyDetailErrorMessage = error => {
  const detail = error?.response?.data?.message || error?.response?.data || error?.message || error
  if (typeof detail === 'string') return detail
  return detail ? JSON.stringify(detail) : '未知错误'
}

const historyRenderReady = item => {
  const meta = item?.result?.meta || item?.meta || {}
  return (
    meta.terrainMin != null &&
    Number.isFinite(Number(meta.terrainMin)) &&
    meta.terrainMax != null &&
    Number.isFinite(Number(meta.terrainMax))
  )
}

const fetchHistoryDetail = async (item, loader) => {
  if (!item?.jobId || historyDetailLoadingJobId.value) return null
  // 兼容旧后端：若列表已经返回完整三维元数据，则无需再请求详情接口。
  if (historyRenderReady(item)) return item
  historyDetailLoadingJobId.value = item.jobId
  try {
    const detail = await loader(item.jobId)
    if (!detail || !detail.result) throw new Error('历史记录详情为空')
    return detail
  } catch (error) {
    ElMessage({
      message: '历史记录加载失败: ' + historyDetailErrorMessage(error),
      type: 'error',
      duration: 5000,
    })
    return null
  } finally {
    if (historyDetailLoadingJobId.value === item.jobId) {
      historyDetailLoadingJobId.value = ''
    }
  }
}

const alphaHistoryPlayable = item => {
  const meta = (item && item.result && item.result.meta) || {}
  return (
    Number(item && item.frameCount) > 0 &&
    Number(meta.ncols) > 0 &&
    Number(meta.nrows) > 0 &&
    Number(meta.cellsize) > 0 &&
    meta.centerLon != null &&
    meta.centerLat != null &&
    Number.isFinite(Number(meta.centerLon)) &&
    Number.isFinite(Number(meta.centerLat))
  )
}
const openAlphaHistory = async () => {
  alphaHistoryVisible.value = true
  alphaHistoryLoading.value = true
  try {
    const resp = await modelService.getAvaflowAlphaHistory({ limit: 50, kind: 'alpha', summary: true })
    alphaHistoryItems.value = Array.isArray(resp?.items) ? resp.items : []
  } catch (error) {
    alphaHistoryItems.value = []
    ElMessage({ message: '历史记录读取失败: ' + (error?.message || error), type: 'error' })
  } finally {
    alphaHistoryLoading.value = false
  }
}
const historyRenderModel = item =>
  String(item?.result?.meta?.model || item?.meta?.model || item?.model || '')
    .trim()
    .toLowerCase()
const loadAlphaHistory = async item => {
  if (!alphaHistoryPlayable(item)) {
    ElMessage({ message: '该记录缺少网格坐标信息，无法回放', type: 'warning' })
    return
  }
  const detail = await fetchHistoryDetail(item, jobId => modelService.getAvaflowAlphaHistoryDetail(jobId))
  if (!detail) return
  alphaHistoryVisible.value = false
  dialogAlpha.value = false
  const result = { status: 'ok', ...(detail.result || {}) }
  if (historyRenderModel(detail) === 'kuijue') {
    $emit('kuijueLayers', {
      label: detail.name || item.name || '堵江溃决灾害链模型',
      result,
    })
    return
  }
  $emit('alphaLayers', {
    label: '冰川泥石流灾害链全过程模拟',
    result,
  })
}
const sdpLoading = ref(false)
const sdpAlphaChainRunning = ref(false)
const uploadRainRef = ref(null)
const uploadTempRef = ref(null)
const uploadOutputRef = ref(null)
const fileNameRain = ref('')
const fileNameTemp = ref('')
const fileNameOutput = ref('')
const fileRainPath = ref('')
const fileTempPath = ref('')
const fileOutputPath = ref('')
const formSDP = reactive({
  ice_content: '0.2',
})
const sdpSimName = ref('')

// SDP 历史结果：既可直接查看，也可作为冰川泥石流动力学模型的启动物源
const sdpHistoryVisible = ref(false)
const sdpHistoryLoading = ref(false)
const sdpHistoryItems = ref([])
const sdpHistoryPurpose = ref('preview')
const openSdpHistory = async purpose => {
  sdpHistoryPurpose.value = purpose === 'alpha' ? 'alpha' : 'preview'
  sdpHistoryVisible.value = true
  sdpHistoryLoading.value = true
  try {
    const resp = await modelService.getInitSources({ limit: 50 })
    sdpHistoryItems.value = Array.isArray(resp?.items) ? resp.items : []
  } catch (error) {
    sdpHistoryItems.value = []
    ElMessage({ message: 'SDP 历史结果读取失败: ' + (error?.message || error), type: 'error' })
  } finally {
    sdpHistoryLoading.value = false
  }
}
const sdpStat = (item, key) => {
  const map = { max: 'maxValue', mean: 'meanValue' }
  const direct = Number(item ? item[map[key] || key] : NaN)
  if (Number.isFinite(direct)) return direct
  const value = Number(item && item.stats ? item.stats[key] : NaN)
  return Number.isFinite(value) ? value : 0
}
const sdpVolume = item => {
  const direct = Number(item ? item.volume : NaN)
  if (Number.isFinite(direct)) return direct
  const value = Number(item && item.stats ? item.stats.volume : NaN)
  return Number.isFinite(value) ? value : 0
}
const useSdpHistoryItem = async item => {
  const id = item ? item.id || item.runId : ''
  if (!id) return
  const model = String(item.model || 'sdp')
  if (sdpHistoryPurpose.value === 'alpha') {
    alphaSdpRunId.value = id
    alphaSdpName.value = item.name || ''
    sdpHistoryVisible.value = false
    ElMessage({ message: '已选用启动物源: ' + (item.name || id), type: 'success' })
    return
  }
  if (model !== 'sdp') {
    ElMessage({ message: '该源区来自冰岩崩启动模型，请在冰岩崩动力学模型中使用', type: 'warning' })
    return
  }
  try {
    const frame = await modelService.getSdpResult(id)
    if (!frame || !frame.imageBase64) {
      ElMessage({ message: '该结果缺少预览数据', type: 'warning' })
      return
    }
    sdpHistoryVisible.value = false
    $emit('openLayers', { sdpResult: frame })
  } catch (error) {
    ElMessage({ message: '结果加载失败: ' + (error?.message || error), type: 'error' })
  }
}

const triggerUploadRain = () => { uploadRainRef.value?.$el.querySelector('input[type=file]').click() }
const triggerUploadTemp = () => { uploadTempRef.value?.$el.querySelector('input[type=file]').click() }
const triggerUploadOutput = () => { uploadOutputRef.value?.$el.querySelector('input[type=file]').click() }
const handleFileRain = (uploadFile, uploadFiles) => {
  const files = uploadFiles || [uploadFile]
  fileNameRain.value = files.map(f => f.name).join(', ')
  fileRainPath.value = files.map(f => f.name).join(',')
}
const handleFileTemp = (uploadFile, uploadFiles) => {
  const files = uploadFiles || [uploadFile]
  fileNameTemp.value = files.map(f => f.name).join(', ')
  fileTempPath.value = files.map(f => f.name).join(',')
}
const handleFileOutput = (uploadFile, uploadFiles) => {
  const files = uploadFiles || [uploadFile]
  fileNameOutput.value = files.map(f => f.name).join(', ')
  fileOutputPath.value = files.map(f => f.name).join(',')
}
const submitSDP = async () => {
  dialogVisibleSDP.value = false
  sdpLoading.value = true
  ElMessage({ message: '泥石流起动物源计算运行中...', type: 'info', duration: 0 })
  try {
    const params = {}
    // 暂不传路径，后端使用默认路径；后续接入文件上传后再启用
    // if (fileRainPath.value) params.rain_path = fileRainPath.value
    // if (fileTempPath.value) params.temp_path = fileTempPath.value
    if (formSDP.ice_content) params.ice_content = parseFloat(formSDP.ice_content)
    if (sdpSimName.value.trim()) params.name = sdpSimName.value.trim()
    const result = await modelService.postSDPStart(params)
    console.log('[SDP] 后端返回:', result)
    sdpLoading.value = false
    ElMessage.closeAll()
    ElMessage({ message: '计算完成，正在加载结果图层', type: 'success' })
    $emit('openLayers', { sdpResult: result })
  } catch (e) {
    sdpLoading.value = false
    ElMessage.closeAll()
    console.error('SDP_Start error:', e)
    // 500 通常是后端 Python 环境问题，打印详细错误
    if (e.response?.data) {
      const text = new TextDecoder().decode(e.response.data)
      console.error('后端返回:', text)
      ElMessage({ message: '计算失败: ' + text.substring(0, 200), type: 'error' })
    } else {
      ElMessage({ message: '计算失败: ' + (e.message || e), type: 'error' })
    }
  }
}

const form_avainit = reactive({
  slope_angle: '60',
  slide_angle: '15',
  cohesion: '15',
  friction_angle: '20',
  rock_density: '20',
  permeability: '0.0001',
  ice_thickness: '4',
  fissure_height: '10',
  melt_duration: '240',
  slide_length: '20',
  rock_bridge_length: '5',
  plane_normal_depth: '1',
})
const form_bedding_inverted = reactive({
  melt_duration: '240',
  slope_angle: '30',
  inverse_angle: '70',
  ice_thickness: '5',
  slope_height: '10',
  bedding_space: '20',
  rock_bridge_length: '5',
  plane_normal_depth: '1',
  fracture_tensile_strength: '20',
  rock_tensile_strength: '15',
  rock_density: '20',
  permeability: '0.0001',
})
const form_bedding_wedget = reactive({
  slope_angle: '55',
  normal_vector: '1,1,1',
  cohesion: '15',
  friction_angle: '20',
  rock_density: '20',
  permeability: '0.0001',
  ice_thickness: '5',
  slope_height: '10',
  square: '200',
  fracture: '0.5',
  rock_bridge_length: '5',
  melt_duration: '240',
})
const form_avainit_location = reactive({ longitude: '95.0020', latitude: '30.2354' })
const avainitPolygon = ref([])
const avainitDrawing = ref(false)
// 真实地形：上传 DEM，或复用上一次全过程模拟生成的动力学输入
const avainitDemFile = ref(null)
const avainitDemName = ref('')
const avainitDemUploadRef = ref(null)
const lastProInputJobId = ref('')
const avainitChainRunning = ref(false)
// 由 MapHome 采样 Cesium 地形得到的真实坡向/坡度
const avainitTerrainInfo = ref(null)
const avainitCesiumFill = ref(true)
const avainitDownstreamExtensionM = ref('12000')
const avainitMaxDomainCells = ref('150000')
const avainitCesiumProgress = ref(null)
const avainitSourceRatio = ref('100')
const avainitPolygonArea = computed(() => {
  const ring = avainitPolygon.value
  if (ring.length < 3) return 0
  const lat0 = ring.reduce((sum, p) => sum + Number(p[1]), 0) / ring.length
  const mPerLat = 111320
  const mPerLon = 111320 * Math.cos((lat0 * Math.PI) / 180)
  let acc = 0
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const x1 = Number(ring[i][0]) * mPerLon
    const y1 = Number(ring[i][1]) * mPerLat
    const x2 = Number(ring[j][0]) * mPerLon
    const y2 = Number(ring[j][1]) * mPerLat
    acc += x1 * y2 - x2 * y1
  }
  return Math.abs(acc) / 2
})
const avainitRegionSummary = computed(() => {
  if (!avainitPolygon.value.length) return '未绘制源区'
  const area = avainitPolygonArea.value
  let text = avainitPolygon.value.length + ' 个顶点 · 约 ' + (area / 1e6).toFixed(3) + ' km²'
  const terrain = avainitTerrainInfo.value
  if (terrain && Number.isFinite(Number(terrain.azimuth))) {
    text +=
      ' · 坡向 ' +
      Math.round(Number(terrain.azimuth)) +
      '° / 坡度 ' +
      Number(terrain.slope || 0).toFixed(0) +
      '°'
  }
  return text
})
const avainitDemHint = computed(() => {
  if (avainitDemFile.value) {
    return avainitCesiumFill.value
      ? '本地高精度 DEM 保留源区地形，Cesium 地形补全外围计算域'
      : '将使用上传的 DEM 完成起动判稳与动力学全过程模拟'
  }
  if (lastProInputJobId.value) {
    return '未上传 DEM，将复用动力学模型任务的灾后地形 zL（' + lastProInputJobId.value + '）'
  }
  return '全过程模拟必须上传地形 DEM，或先完成一次全过程模拟以复用地形'
})
const startAvainitRegionDraw = () => {
  avainitDrawing.value = true
  dialog_avainit.value = false
  $emit('terrainDrawStart', { purpose: 'avainit' })
}
const clearAvainitPolygon = () => {
  avainitPolygon.value = []
}
const handleAvainitDem = uploadFile => {
  // change 事件的第一项才是本次新选文件；uploadFiles 会累积旧文件，不能取 [0]。
  const f = uploadFile?.raw || uploadFile
  avainitDemFile.value = f || null
  avainitDemName.value = f?.name || ''
  // 立即清空内部文件列表，下一次选择时不会再命中旧文件。
  queueMicrotask(() => avainitDemUploadRef.value?.clearFiles?.())
}
const triggerAvainitDem = () => {
  const el = avainitDemUploadRef.value?.$el?.querySelector?.('input[type=file]')
  if (!el) return
  // 允许用户重新选择同名文件。
  el.value = ''
  el.click()
}
// MapHome 完成绘制后回调
// 弹窗重新打开会触发 @open -> resetAvainitInputs，这里标记本次要保留刚绘制的源区
let avainitKeepPolygonOnOpen = false
const onAvainitPolygonDrawn = (points, terrain) => {
  avainitKeepPolygonOnOpen = true
  avainitPolygon.value = Array.isArray(points) ? points : []
  avainitTerrainInfo.value =
    terrain && Number.isFinite(Number(terrain.azimuth)) ? terrain : null
  avainitDrawing.value = false
  dialog_avainit.value = true
  ElMessage({ message: '源区已选取：' + avainitPolygon.value.length + ' 个顶点', type: 'success' })
}
const onAvainitDrawCancelled = () => {
  avainitDrawing.value = false
  dialog_avainit.value = true
}
const radio_avainit = ref(1)
const seismicModelType = ref('ml') // ml | dl
const dialogVisibleSeismic = ref(false)
const uploadRefSeismic = ref(null)
const fileNameSeismic = ref('')
const fileSeismic = ref(null)
const uploadDataSeismic = () => ({})
const showBarrage = ref(false)
// DL 模式
const uploadRefSeismicDL = ref(null)
const fileNameSeismicDL = ref('')
const fileSeismicDL = ref(null)
const dlLoading = ref(false)
const formSeismicDL = reactive({ voltageColumn: 'Voltage_mV', longitude: '97.5', latitude: '31.0' })
const triggerUploadSeismicDL = () => {
  uploadRefSeismicDL.value?.$el.querySelector('input[type=file]').click()
}
const handleFileChangeSeismicDL = (uploadFile, uploadFiles) => {
  fileSeismicDL.value = uploadFiles.map(f => f.raw || f)
  fileNameSeismicDL.value = uploadFiles.map(f => f.name).join(', ')
}
const submitSeismicDL = async () => {
  if (!fileSeismicDL.value || fileSeismicDL.value.length === 0) {
    ElMessage({ message: '请选择 CSV 文件', type: 'warning' })
    return
  }
  dialogVisibleSeismic.value = false
  dlLoading.value = true
  ElMessage({ message: '上传并推理中...', type: 'info', duration: 0 })
  uploadRefSeismicDL.value?.submit()
}
const handleUploadSuccessSeismicDL = async (response, file, fileList) => {
  ElMessage.closeAll()
  if (response?.code !== 200) {
    ElMessage({ message: '上传失败: ' + (response?.message || ''), type: 'error' })
    dlLoading.value = false
    return
  }
  try {
    const resp = await modelService.postSeismicDL({ file: response.file, col: formSeismicDL.voltageColumn })
    dlLoading.value = false
    const prob = resp?.probability ?? 0
    const pred = resp?.prediction ?? 0

    // 读取 CSV 数据用于波形图
    let waveformData = null
    try {
      const raw = fileSeismicDL.value[0]
      const text = await raw.text()
      const lines = text.trim().split('\n').slice(1) // skip header
      const voltage = lines.map(l => parseFloat(l.split(',')[1])).filter(v => !isNaN(v))
      waveformData = { data: voltage, ratio: [], result: [] }
    } catch (e) {}

    const lon = Number(formSeismicDL.longitude) || 97.5
    const lat = Number(formSeismicDL.latitude) || 31.0
    const msg = pred ? `检测到泥石流信号 (概率 ${(prob*100).toFixed(1)}%)` : `未检测到泥石流信号 (概率 ${(prob*100).toFixed(1)}%)`
    ElMessage({ message: msg, type: pred ? 'warning' : 'success' })
    $emit('seismicResult', { detected: pred === 1, lon, lat, info: resp, echarts_data: waveformData, isDL: true })
  } catch (e) {
    dlLoading.value = false
    ElMessage({ message: '推理失败: ' + (e.message || e), type: 'error' })
  } finally {
    fileSeismicDL.value = []
    fileNameSeismicDL.value = ''
    uploadRefSeismicDL.value?.clearFiles()
  }
}
const handleUploadErrorSeismicDL = (err, file, fileList) => {
  dlLoading.value = false
  ElMessage({ message: '上传失败', type: 'error' })
  fileSeismicDL.value = []
  fileNameSeismicDL.value = ''
  uploadRefSeismicDL.value?.clearFiles()
}
const formSeismic = reactive({
  threshold: 2.5,
  short_window: 30,
  long_window: 240,
  segment_duration: 10,
  total_duration: 60,
  sampling_rate: 100,
  longitude: 97.5,
  latitude: 31.0,
}) // 修复 "formSeismic" 未定义（如果模板中用了 :model="formSeismic"）
// 返回给 el-upload 的附加表单字段
const uploadDataGBM = () => {
  return {
    name: formGBM.name || '',
    targetFolder: formGBM.targetFolder || '',
  }
}

import { useSquareStore } from '../stores/squareStore'
import { emitter } from '../eventBus'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
// import { emit } from 'process'

let $emit = defineEmits([
  'openLayers',
  'timeSelected',
  'yjLayers',
  'floodLayers',
  'floodLayersTest',
  'forecast',
  'seismicResult',
  'fullRiskAnalysis',
  'bedding_parallel',
  'bedding_inverted',
  'bedding_wedget',
  'alphaLayers',
  'proLayers',
  'kuijueLayers',
  'breachPointPickStart',
  'terrainDrawStart',
  'terrainDrawCancel',
  'terrainFeaturesChange',
  'dataLayerToggle',
  'dangerLevelFileChange',
  'dangerLevelRefresh',
  'monitoringDeviceSelect',
])

const monitoringDeviceListVisible = ref(false)
const monitoringDeviceListKind = ref('gnss')
const monitoringDeviceListTitle = computed(() => {
  if (monitoringDeviceListKind.value === 'seismic') return '地震动监测预警'
  if (monitoringDeviceListKind.value === 'weather') return '气象监测'
  return '位移监测预警'
})
const openMonitoringDeviceList = kind => {
  monitoringDeviceListKind.value = ['seismic', 'weather'].includes(kind) ? kind : 'gnss'
  monitoringDeviceListVisible.value = true
}
const handleMonitoringDeviceSelect = payload => {
  $emit('monitoringDeviceSelect', payload)
}

// ===== 模型集里的静态数据卡片（与资源目录同源）=====
// 每个卡片对应资源目录里的一组叶子节点，勾选即调用资源目录同一条加载管线
const dataLayerGroups = {
  population: [{ id: 732, label: '人口提取' }],
  vulnerability: [
    { id: 741, label: '1 层建筑物脆弱性' },
    { id: 742, label: '2 层建筑物脆弱性' },
    { id: 743, label: '3 层建筑物脆弱性' },
    { id: 744, label: '砌体建筑物脆弱性' },
    { id: 745, label: '总体建筑物脆弱性' },
    { id: 761, label: '双柱式桥梁脆弱性' },
    { id: 762, label: '单柱式桥梁脆弱性' },
    { id: 763, label: '总体桥梁脆弱性' },
  ],
  danger: [
    { id: 721, label: '滑坡危险性' },
    { id: 722, label: '泥石流危险性' },
    { id: 723, label: '山洪危险性' },
  ],
  risk: [
    { id: 751, label: '高等级道路' },
    { id: 752, label: '次等级道路' },
    { id: 753, label: '简单道路' },
    { id: 754, label: '总体道路' },
    { id: 77, label: '人口风险评估' },
  ],
  populationRiskResult: [{ id: 771, label: '林芝人口风险评估' }],
  hazardAssessmentResult: [{ id: 783, label: '危险性评估' }],
  roadRisk: [
    { id: 751, label: '高等级道路' },
    { id: 752, label: '次等级道路' },
    { id: 753, label: '简单道路' },
    { id: 754, label: '总体道路' },
  ],
}
const vulnerabilityLayerIds = dataLayerGroups.vulnerability.map(item => item.id)
const riskLayerIds = dataLayerGroups.risk.map(item => item.id)
const populationRiskResultLayerIds = dataLayerGroups.populationRiskResult.map(item => item.id)
const hazardAssessmentResultLayerIds = dataLayerGroups.hazardAssessmentResult.map(item => item.id)
const roadRiskLayerIds = dataLayerGroups.roadRisk.map(item => item.id)
const isDataLayerChecked = id => (props.dataLayerChecked || []).includes(id)
const dataLayerCount = ids => (ids || []).filter(id => isDataLayerChecked(id)).length
const toggleDataLayerItem = (id, checked) => $emit('dataLayerToggle', { id, checked })
const riskBaseTreeRef = ref(null)
const glacierRiskTreeRef = ref(null)
const filterVisibleRiskBaseNodes = nodes => (Array.isArray(nodes) ? nodes : [])
  .filter(node => !node?.hidden)
  .map(node => Array.isArray(node?.children)
    ? { ...node, children: filterVisibleRiskBaseNodes(node.children) }
    : node)
const collectRiskBaseLeafIds = nodes => (Array.isArray(nodes) ? nodes : [])
  .flatMap(node => {
    if (Array.isArray(node?.children) && node.children.length) {
      return collectRiskBaseLeafIds(node.children)
    }
    return node?.id === undefined || node?.id === null ? [] : [Number(node.id)]
  })
const riskBaseTreeData = filterVisibleRiskBaseNodes(RISK_BASE_TREE_NODE.children)
const riskBaseVisibleLeafIds = collectRiskBaseLeafIds(riskBaseTreeData)
const glacierRiskTreeData = RISK_GLACIER_TREE_NODE.children
const syncLayerTree = (treeRef, leafIds) => {
  nextTick(() => {
    const checked = leafIds.filter(id => isDataLayerChecked(id))
    treeRef.value?.setCheckedKeys(checked, false)
  })
}
const handleLayerTreeCheck = (treeRef, leafIds) => {
  nextTick(() => {
    const checked = (treeRef.value?.getCheckedKeys(false) || [])
      .map(Number)
      .filter(id => leafIds.includes(id))
    const previous = leafIds.filter(id => isDataLayerChecked(id))
    const { added, removed } = diffLayerSelection(previous, checked)
    removed.forEach(id => toggleDataLayerItem(id, false))
    added.forEach(id => toggleDataLayerItem(id, true))
  })
}
const syncRiskBaseTree = () => syncLayerTree(riskBaseTreeRef, RISK_BASE_LEAF_IDS)
const syncGlacierRiskTree = () => syncLayerTree(glacierRiskTreeRef, RISK_GLACIER_LEAF_IDS)
const handleRiskBaseTreeCheck = () => handleLayerTreeCheck(riskBaseTreeRef, RISK_BASE_LEAF_IDS)
const handleGlacierRiskTreeCheck = () => handleLayerTreeCheck(glacierRiskTreeRef, RISK_GLACIER_LEAF_IDS)
watch(
  () => props.dataLayerChecked,
  () => {
    syncRiskBaseTree()
    syncGlacierRiskTree()
  },
  { deep: true, immediate: true },
)
const selectAllDataLayers = (ids, checked) => {
  ;(ids || []).forEach(id => {
    if (isDataLayerChecked(id) !== checked) toggleDataLayerItem(id, checked)
  })
}
const dangerLevelFileChange = value => $emit('dangerLevelFileChange', value)

// 获取 store 实例
// 静态资源前缀（跟随 vite base，用于参数说明里的示例图）
const ASSET_BASE = String(import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')
const squareStore = useSquareStore()
// function handleClose(done) {
//   ElMessageBox.confirm('确定关闭吗?')
//     .then(() => {
//       done()
//     })
//     .catch(() => {})
//   // done()
// }

const form = reactive({
  name: '',
  // region: '',
  color: 'dangerLevel',
  time: [],
  rsl: '1.0e-6',
  depth: '3.0',
  zmax: '2.4',
  diffus: '1.32e-03',
  ksat: '1.32e-05',
})
const form2 = reactive({
  bed: '0.05',
  nn: '0.0125',
  dx: '30',
  dy: '30',
  rous: '2700',
  rouf: '1000',
  // 输出间距=出图节拍（秒）；后端按「模拟时刻」抽帧，总帧数不超过 maxFrames
  interval: '10',
  Tmax: '200',
  // 物源层厚度比例（%）：把初始物源 zB-zL 按该比例削薄，100 = 不削薄；越小启动越弱
  depthScale: '100',
  // 渲染场固定为泥石流层厚度 solid=zB-zL（后端仍支持 total/water/speed）：旧语义 total=泥石流层+水层 / water=水层 / solid=泥石流层(zB-zL) / speed=流速
  field: 'solid',
})
// 冰岩崩动力学模型（python_port）输入数据：zb 灾前地形 / zl 灾后地形 / hw 初始水深
const proUploadRefs = reactive({})
const proFiles = reactive({})
const proFileNames = reactive({})
const proFileItems = [
  { key: 'zb', label: '灾前地形', placeholder: 'zb.tif / zb.txt（灾前 DEM）' },
  { key: 'zl', label: '灾后地形', placeholder: 'zl.tif / zl.txt（灾后 DEM）' },
  { key: 'hw', label: '初始水深', placeholder: 'hw.tif / hw.txt（水深）' },
]
// txt / asc（ESRI ASCII）输入不带坐标系，按此坐标系解释；tif 自带坐标系时以文件为准
// 无 xllcorner/yllcorner 头部的 txt/asc：源区中心经纬度（WGS84），后端换算成 UTM 角点；有头部时忽略
const proAnchorLon = ref('95.0020')
const proAnchorLat = ref('30.2354')
const proSourceCrs = ref('EPSG:32646')
// 动力学模型输入来源：files = 上传 zB/zL/hW；avainit = 复用启动模型的绘制源区
const proInputSource = ref('files')
const proAvainitJobId = ref('')
const proAvainitLabel = ref('')
const proAvainitSourceItem = ref(null)
const proAvainitDemFile = ref(null)
const proAvainitDemName = ref('')
const proAvainitDemUploadRef = ref(null)
const proAvainitPickerVisible = ref(false)
const proAvainitLoading = ref(false)
const proAvainitItems = ref([])
const proAvainitHint = computed(() => {
  if (!proAvainitJobId.value) {
    return '请从「手绘源区历史」中选择一次启动模型保存的源区'
  }
  if (proAvainitDemFile.value) return '只使用所选源区 ASC 与 DEM 生成动力学输入，不涉及启动模型动画'
  if (lastProInputJobId.value) {
    return '未上传 DEM，将复用动力学模型任务 ' + lastProInputJobId.value + ' 的灾后地形 zL'
  }
  return '请上传地形 DEM，或先运行一次冰岩崩动力学模型以复用其灾后地形'
})
const handleProAvainitDem = (uploadFile, uploadFiles) => {
  const f = (uploadFiles && uploadFiles[0]?.raw) || uploadFile?.raw || uploadFile
  proAvainitDemFile.value = f || null
  proAvainitDemName.value = f?.name || ''
}
const triggerProAvainitDem = () => {
  const el = proAvainitDemUploadRef.value?.$el?.querySelector?.('input[type=file]')
  if (el) el.click()
}
const openAvainitSourcePicker = async () => {
  proAvainitPickerVisible.value = true
  proAvainitLoading.value = true
  try {
    const resp = await modelService.getInitSources({ limit: 50 })
    proAvainitItems.value = Array.isArray(resp?.items) ? resp.items : []
  } catch (error) {
    proAvainitItems.value = []
    ElMessage({ message: '启动模型源区读取失败: ' + (error?.message || error), type: 'error' })
  } finally {
    proAvainitLoading.value = false
  }
}
const chooseAvainitSource = item => {
  const id = item ? item.id || item.jobId : ''
  if (!id) return
  proAvainitJobId.value = id
  proAvainitSourceItem.value = item || null
  const when = item.createdAtText ? item.createdAtText + " · " : ""
  const peak = Number(item.maxValue || 0).toFixed(2)
  proAvainitLabel.value = when + id + " · max " + peak + " m"
  proAvainitPickerVisible.value = false
  ElMessage({ message: '已选用启动物源: ' + id, type: 'success' })
}
proFileItems.forEach(item => {
  proFileNames[item.key] = ''
  proFiles[item.key] = null
})
const handleProFile = (key, uploadFile, uploadFiles) => {
  const f = (uploadFiles && uploadFiles[0]?.raw) || uploadFile.raw || uploadFile
  proFiles[key] = f
  proFileNames[key] = f?.name || ''
}
const triggerProUpload = key => {
  const el = proUploadRefs[key]?.$el?.querySelector?.('input[type=file]')
  if (el) el.click()
}
// 冰岩崩动力学模型（python_port）运行状态
const floodRunning = ref(false)
// 冰岩崩动力学模型（测试）
const dialogVisible2Test = ref(false)
const renderMethod = ref('debrisflow')
const form2Test = reactive({
  bed: '24',
  nn: '0.0125',
  dx: '20',
  dy: '20',
  rous: '2700',
  rouf: '1000',
  interval: '10',
  Tmax: '100',
})
const onSubmit2Test = () => {
  dialogVisible2Test.value = false
  ElMessage({ message: '运行中!（测试）', type: 'success', duration: 1500 })
  $emit('floodLayersTest', { ...form2Test, renderMethod: renderMethod.value })
}
const form_inverseV = reactive({
  name: '',
  longitude: '',
  latitude: '',
  file: '',
})
const form_BGM = reactive({
  aspect: '150',
  curvature: '0.002',
  fault_distance: '30000',
  ndvi: '0.001',
  rainfall: '700',
  relief_amplitude: '250',
})
async function submitAlpha() {
  dialogAlpha.value = false
  $emit('alphaLayers', { result: null })
  const timing = resolveTimeParams(
    alphaTimeStep.value,
    alphaDuration.value,
    '冰川泥石流动力学模型',
  )
  if (!timing) return
  const useSdp = alphaSourceType.value === 'sdp'
  if (useSdp && !alphaSdpRunId.value) {
    ElMessage({ message: '请选择启动物源结果（SDP）', type: 'warning' })
    return
  }
  const missing = alphaVisibleFileItems.value.filter(item => !alphaFiles[item.key])
  if (missing.length > 0) {
    ElMessage({
      message: '请选择: ' + missing.map(item => item.label).join('、'),
      type: 'warning',
    })
    return
  }
  const thicknessRatio = Number(alphaThicknessRatio.value) || 100
  if (!(thicknessRatio > 0) || thicknessRatio > 100) {
    ElMessage({ message: '物源厚度比例需在 (0, 100] 之间', type: 'warning' })
    return
  }

  ElMessage({
    message: useSdp ? '生成启动物源输入并启动模拟...' : '上传 alpha 模型输入数据...',
    type: 'info',
    duration: 0,
  })
  try {
    const jobId = useSdp ? await prepareAlphaJobFromSdp() : await uploadAlphaLocalInputs()
    if (!jobId) return

    const accepted = await modelService.runAvaflowAlpha({
      jobId,
      timeStep: timing.timeStep,
      duration: timing.duration,
      name: alphaSimName.value.trim(),
      sourceThicknessRatio: thicknessRatio,
    })
    ElMessage.closeAll()
    if (!accepted || accepted.status !== 'accepted' || !accepted.jobId) {
      ElMessage({ message: accepted?.message || '启动模拟失败', type: 'error' })
      return
    }
    return await waitAvaflowAlphaResult(jobId, '冰川泥石流动力学模型')
  } catch (error) {
    ElMessage.closeAll()
    const detail = error.response?.data || error.message || error
    ElMessage({
      message:
        '冰川泥石流动力学模型 失败: ' +
        (typeof detail === 'string' ? detail : JSON.stringify(detail)),
      type: 'error',
      duration: 8000,
    })
    console.error('submitAlpha error:', error)
    $emit('alphaLayers', { result: null })
  }
}

// 一次点击：SDP 物源启动 -> 自动生成 h.asc -> 冰川泥石流动力学
const submitSdpAlphaChain = async () => {
  if (sdpAlphaChainRunning.value || floodRunning.value) {
    ElMessage({ message: '已有冰川泥石流灾害链全过程模拟任务在运行，请稍候', type: 'info' })
    return false
  }
  const validation = validateSdpAlphaChainInputs({ zFile: alphaFiles.z })
  if (validation) {
    ElMessage({ message: validation, type: 'warning', duration: 5000 })
    return false
  }
  const timing = resolveTimeParams(
    alphaTimeStep.value,
    alphaDuration.value,
    '冰川泥石流灾害链全过程模拟',
  )
  if (!timing) return false
  const thicknessRatio = Number(alphaThicknessRatio.value) || 100
  if (!(thicknessRatio > 0) || thicknessRatio > 100) {
    ElMessage({ message: '物源厚度比例需在 (0, 100] 之间', type: 'warning' })
    return false
  }

  const name = alphaSimName.value.trim()
  sdpAlphaChainRunning.value = true
  let sdpResult = null
  dialogAlpha.value = false
  ElMessage({ message: '第一阶段：泥石流启动物源计算中...', type: 'info', duration: 0 })
  try {
    sdpResult = await modelService.postSDPStart(
      buildSdpAlphaSdpParams({ iceContent: formSDP.ice_content, name }),
    )
    if (!sdpResult?.runId) {
      throw new Error('SDP 未返回有效结果 ID')
    }
    alphaSdpRunId.value = sdpResult.runId
    alphaSdpName.value = name || sdpResult.name || ''

    ElMessage.closeAll()
    ElMessage({ message: '第二阶段：正在生成动力学物源 h.asc...', type: 'info', duration: 0 })
    const jobId = await prepareAlphaJobFromSdp()
    if (!jobId) {
      $emit('openLayers', { sdpResult })
      return false
    }

    ElMessage.closeAll()
    ElMessage({ message: '第三阶段：冰川泥石流动力学计算中...', type: 'info', duration: 0 })
    const accepted = await modelService.runAvaflowAlpha(
      buildSdpAlphaRunPayload({
        jobId,
        timeStep: timing.timeStep,
        duration: timing.duration,
        name,
        thicknessRatio,
      }),
    )
    ElMessage.closeAll()
    if (!accepted || accepted.status !== 'accepted' || !accepted.jobId) {
      $emit('openLayers', { sdpResult })
      ElMessage({ message: accepted?.message || '动力学模拟启动失败', type: 'error' })
      return false
    }
    return await waitAvaflowAlphaResult(jobId, '冰川泥石流灾害链全过程模拟')
  } catch (error) {
    ElMessage.closeAll()
    if (sdpResult) $emit('openLayers', { sdpResult })
    const detail = error?.response?.data || error?.message || error
    ElMessage({
      message: '冰川泥石流灾害链全过程模拟失败: ' +
        (typeof detail === 'string' ? detail : JSON.stringify(detail)),
      type: 'error',
      duration: 8000,
    })
    console.error('submitSdpAlphaChain error:', error)
    return false
  } finally {
    sdpAlphaChainRunning.value = false
  }
}
// 本地文件上传：z.asc + h.asc 一起上传，返回 jobId
async function uploadAlphaLocalInputs() {
  const formData = new FormData()
  const map = { z: 'z.asc', h: 'h.asc' }
  for (const key of ['z', 'h']) {
    const file = alphaFiles[key]
    if (file) {
      formData.append(
        'files',
        new File([file], map[key], { type: file.type || 'application/octet-stream' }),
      )
    }
  }
  const upload = await modelService.uploadAvaflowAlphaFiles(formData)
  if (!upload || upload.status !== 'ok' || !upload.jobId) {
    ElMessage.closeAll()
    ElMessage({ message: upload?.message || '文件上传失败', type: 'error' })
    return ''
  }
  return upload.jobId
}

// 使用 SDP 启动物源结果：z.asc 由用户上传，h.asc 由 SDP 结果重投影生成
async function prepareAlphaJobFromSdp() {
  const zFile = alphaFiles.z
  if (!zFile) {
    ElMessage({ message: '请上传 z.asc（地形高程）', type: 'warning' })
    return ''
  }
  const formData = new FormData()
  formData.append('zFile', new File([zFile], 'z.asc', { type: zFile.type || 'application/octet-stream' }))
  formData.append('sdpRunId', alphaSdpRunId.value)
  const name = alphaSimName.value.trim()
  if (name) formData.append('name', name)
  const prep = await modelService.prepareAlphaFromSdp(formData)
  if (!prep || prep.status !== 'ok' || !prep.jobId) {
    ElMessage.closeAll()
    ElMessage({ message: prep?.message || '启动物源结果转换失败', type: 'error' })
    return ''
  }
  return prep.jobId
}


const AVAINIT_CHAIN_EMITS = {
  1: 'bedding_parallel',
  2: 'bedding_inverted',
  3: 'bedding_wedget',
}

const avainitFormForMode = mode => {
  if (mode === 2) return form_bedding_inverted
  if (mode === 3) return form_bedding_wedget
  return form_avainit
}

async function runAvainitChain(mode, form, emitName) {
  const label = AVAINIT_MODE_LABELS[mode] || '冰岩崩灾害链'
  const validation = validateAvainitChainInputs({
    polygon: avainitPolygon.value,
    form,
    demFile: avainitDemFile.value,
    reuseProJobId: lastProInputJobId.value,
  })
  if (validation) {
    ElMessage({ message: validation, type: 'warning', duration: 5000 })
    return false
  }

  avainitChainRunning.value = true
  let sourceResult = null
  ElMessage({ message: label + '：源区稳定性计算中...', type: 'info', duration: 0 })
  try {
    sourceResult = await modelService.postAvainitRegion(
      buildAvainitRequest(mode, form, {
        polygon: avainitPolygon.value,
        sourceRatio: avainitSourceRatio.value,
        terrain: avainitTerrainInfo.value,
      }),
    )
    const minFos = Number(sourceResult?.minFos)
    const stable = sourceResult?.stable !== false && !(minFos < 1)

    if (stable) {
      dialog_avainit.value = false
      $emit(emitName, {
        mode: label,
        form: { ...form },
        result: sourceResult,
        skipAnimation: false,
      })
      ElMessage.closeAll()
      ElMessage({
        message: label + '：源区稳定，未进入动力学阶段（minFoS=' +
          (Number.isFinite(minFos) ? minFos.toFixed(2) : '—') + '）',
        type: 'success',
        duration: 6000,
      })
      return true
    }

    // 判稳为失稳后立即渲染红色源区失稳标记，再继续采样地形并准备动力学输入
    $emit(emitName, {
      mode: label,
      form: { ...form },
      result: sourceResult,
      skipAnimation: true,
    })

    ElMessage.closeAll()
    ElMessage({
      message: label + '：源区失稳（minFoS=' +
        (Number.isFinite(minFos) ? minFos.toFixed(2) : '—') +
        '），正在生成动力学输入...',
      type: 'warning',
      duration: 5000,
    })

    let terrainFallbackFile = null
    if (avainitCesiumFill.value) {
      if (typeof props.generateCesiumTerrainFallback !== 'function') {
        throw new Error('Cesium 地形补全功能未初始化')
      }
      const extensionM = Number(avainitDownstreamExtensionM.value)
      const maxCells = Number(avainitMaxDomainCells.value)
      avainitCesiumProgress.value = { completed: 0, total: 0, percent: 0 }
      ElMessage.closeAll()
      ElMessage({ message: '正在采样 Cesium 外围地形...', type: 'info', duration: 0 })
      terrainFallbackFile = await props.generateCesiumTerrainFallback({
        sourceField: sourceResult?.sourceField,
        sourceCrs: String(sourceResult?.sourceField?.crs || 'EPSG:32646'),
        flowAzimuth: avainitTerrainInfo.value?.azimuth,
        downstreamExtensionM: Number.isFinite(extensionM) && extensionM > 0 ? extensionM : 12000,
        maxDomainCells: Number.isFinite(maxCells) && maxCells >= 10000 ? maxCells : 150000,
        cellSize: Math.max(30, Number(sourceResult?.sourceField?.cellsize) || 30),
        level: 13,
        onProgress: progress => {
          avainitCesiumProgress.value = progress
        },
      })
    }

    const fd = new FormData()
    fd.append('avainitJobId', String(sourceResult?.jobId || ''))
    fd.append('sourceCrs', String(sourceResult?.sourceField?.crs || 'EPSG:32646'))
    fd.append('record', '1')
    if (avainitCesiumFill.value) {
      const extensionM = Number(avainitDownstreamExtensionM.value)
      const maxCells = Number(avainitMaxDomainCells.value)
      fd.append('downstreamExtensionM', String(Number.isFinite(extensionM) && extensionM > 0 ? extensionM : 12000))
      fd.append('maxDomainCells', String(Number.isFinite(maxCells) && maxCells >= 10000 ? maxCells : 150000))
    }
    const terrainInfo = avainitTerrainInfo.value
    if (terrainInfo && Number.isFinite(Number(terrainInfo.azimuth))) {
      fd.append('flowAzimuth', String(Number(terrainInfo.azimuth)))
    }
    if (avainitDemFile.value) {
      const f = avainitDemFile.value
      fd.append('dem', f, f.name || 'dem.tif')
    } else {
      fd.append('reuseProJobId', String(lastProInputJobId.value || '').trim())
    }
    if (terrainFallbackFile) {
      fd.append('terrainFallback', terrainFallbackFile, terrainFallbackFile.name || 'cesium_fallback.asc')
    }

    const prep = await modelService.prepareAvainitPro(fd)
    ElMessage.closeAll()
    if (prep?.stats?.domainClippedByDem) {
      ElMessage({
        message: prep?.stats?.fallbackProvided
          ? 'Cesium 补全后计算域仍受可用范围裁剪，请检查下游扩展距离或网络地形覆盖'
          : '计算域已按 DEM 有效范围裁剪；如结果再次触边，请开启 Cesium 外围补全或增加下游 DEM 覆盖',
        type: 'warning',
        duration: 7000,
      })
    }
    if (!prep || prep.status !== 'ok' || !prep.proJobId) {
      dialog_avainit.value = false
      $emit(emitName, {
        mode: label,
        form: { ...form },
        result: sourceResult,
        skipAnimation: false,
      })
      ElMessage.closeAll()
      ElMessage({
        message: '动力学输入生成失败，仅展示起动结果: ' + (prep?.message || '未知错误'),
        type: 'error',
        duration: 8000,
      })
      return false
    }

    lastProInputJobId.value = prep.proJobId
    dialog_avainit.value = false

    const dynamicsOk = await runProJob({
      jobId: prep.proJobId,
      files: {},
      fileItems: [],
      sourceCrs: String(sourceResult?.sourceField?.crs || 'EPSG:32646'),
      anchorLon: '',
      anchorLat: '',
      params: buildAvainitChainProParams(form2),
      label: '冰岩崩灾害链动力学过程',
      partialHint: '',
      name: String(proSimName.value || '').trim(),
    })
    if (!dynamicsOk) {
      $emit(emitName, {
        mode: label,
        form: { ...form },
        result: sourceResult,
        skipAnimation: false,
      })
    }
    return dynamicsOk
  } catch (e) {
    ElMessage.closeAll()
    const detail = e?.response?.data || e?.message || e
    ElMessage({
      message: label + ' 全过程模拟失败: ' +
        (typeof detail === 'string' ? detail : JSON.stringify(detail)),
      type: 'error',
      duration: 8000,
    })
    console.error('runAvainitChain error:', e)
    return false
  } finally {
    avainitChainRunning.value = false
  }
}

const submitAvainitChain = async () => {
  if (avainitChainRunning.value || floodRunning.value) {
    ElMessage({ message: '已有冰岩崩灾害链任务在运行，请稍候', type: 'info' })
    return
  }
  const mode = Number(radio_avainit.value)
  const form = avainitFormForMode(mode)
  return runAvainitChain(mode, form, AVAINIT_CHAIN_EMITS[mode] || 'bedding_parallel')
}
// 风险源模型计算进度：与「冰岩崩动力学模型」一致的做法——常驻消息里显示「计算中 XX%」。
// 后端是单次长请求、拿不到真实进度，这里按已用时间估算（先快后慢，上限 95%），
// 每 2 秒刷新一次，避免消息闪烁。
let trigrsTimer = null
let trigrsMsg = null
const startTrigrsProgress = () => {
  const t0 = Date.now()
  const slots = Array.isArray(form.time) ? form.time.length : 0
  const tick = () => {
    const sec = Math.round((Date.now() - t0) / 1000)
    const percent = Math.min(95, Math.round(100 * (1 - Math.exp(-sec / 45))))
    if (trigrsMsg) {
      try { trigrsMsg.close() } catch (e) {}
    }
    trigrsMsg = ElMessage({
      message:
        '计算中 ' + percent + '%（已用 ' + sec + 's' +
        (slots ? '，降雨历时 ' + slots + ' 个' : '') + '）',
      type: 'info',
      duration: 0,
      showClose: false,
    })
  }
  tick()
  if (trigrsTimer) clearInterval(trigrsTimer)
  trigrsTimer = setInterval(tick, 2000)
}
const stopTrigrsProgress = () => {
  if (trigrsTimer) {
    clearInterval(trigrsTimer)
    trigrsTimer = null
  }
  if (trigrsMsg) {
    try { trigrsMsg.close() } catch (e) {}
    trigrsMsg = null
  }
}

function onSubmit() {
  // 未选择预测时间时，后端不会生成任何结果图，先在前端拦截并提示
  if (!Array.isArray(form.time) || form.time.length === 0) {
    ElMessage({ message: '请至少选择一个预测时间', type: 'warning' })
    return
  }
  dialogVisible.value = false
  startTrigrsProgress()
  subitForm()
  // console.log(form.time[0])
  //把选中的时间通过自定义事件传递给父组件
  $emit('timeSelected', form.time)
}
const subitForm = () => {
  // 双保险：没有勾选预测时间时不发起请求
  if (!Array.isArray(form.time) || form.time.length === 0) {
    ElMessage({ message: '请至少选择一个预测时间', type: 'warning' })
    return
  }
  const selectedTimeCount = Array.isArray(form.time) ? form.time.length : 1
  const timeoutMs = Math.max(400000, selectedTimeCount * 360000)
  axios
    .post('/testapi/admin/user/fx', form, { timeout: timeoutMs })
    .then(response => {
      const text =
        typeof response.data === 'string'
          ? response.data
          : JSON.stringify(response.data ?? '')

      // 经纬度范围与图片名称分开解析（非贪婪）：
      // 后端返回「左下经度:..,左下纬度:..,右上经度:..,右上纬度:..,图片名称N:xxx.png」
      // 图片数量与勾选时间数不一致（个别时段失败）时也能拿到已生成的结果图
      const boxMatch = text.match(
        /左下经度:([\d.]+),左下纬度:([\d.]+),右上经度:([\d.]+),右上纬度:([\d.]+)/,
      )
      const pnames = [...text.matchAll(/图片名称\d*:([^\s,]+\.png)/g)].map(m => m[1])

      if (boxMatch && pnames.length > 0) {
        const params = {
          leftlat: Number(boxMatch[2]),
          leftlong: Number(boxMatch[1]),
          rightlat: Number(boxMatch[4]),
          rightlong: Number(boxMatch[3]),
          pnames,
        }
        ElMessage.closeAll()
        ElMessage({
          message: `计算完成，加载 ${pnames.length} 张结果图...`,
          type: 'success',
          duration: 3000,
        })
        $emit('openLayers', params)
      } else {
        // 不再静默失败：把后端原始返回展示出来，便于定位问题
        ElMessage.closeAll()
        ElMessage({
          message: '未获取到结果图：' + (text || '后端返回为空').slice(0, 300),
          type: 'error',
          duration: 8000,
          showClose: true,
        })
        console.error('风险源模型未获取到结果图，后端返回:', text)
      }
    })
    .catch(error => {
      ElMessage.closeAll()
      const emsg = error.response?.data ?? error.message ?? error
      ElMessage({
        message:
          '风险源模型请求失败: ' +
          (typeof emsg === 'string' ? emsg : JSON.stringify(emsg)).slice(0, 300),
        type: 'error',
        duration: 8000,
        showClose: true,
      })
      console.error('subitForm error:', error)
    })
    .finally(() => stopTrigrsProgress())
}
// 冰岩崩动力学模型（python_port 双层浅水流数值内核）
function onSubmit2() {
  ElMessage({ message: '运行中，请稍候...', type: 'info', duration: 3000 })
  submitForm2()
}

function proNumber(value, fallback) {
  const raw = String(value ?? '').trim()
  if (raw === '') return fallback
  const n = Number(raw)
  return Number.isFinite(n) ? n : fallback
}

/**
 * 校验「时间步长 / 模拟时长」（秒）。不合法时提示并返回 null。
 * 这两个值直接决定数值计算的时间推进与总时长，越大越省时间、越小越精细。
 */
function resolveTimeParams(stepValue, durationValue, label = '本模型') {
  const timeStep = proNumber(stepValue, NaN)
  const duration = proNumber(durationValue, NaN)
  if (!Number.isFinite(timeStep) || timeStep <= 0 || !Number.isFinite(duration) || duration <= 0) {
    ElMessage({ message: label + '：请输入大于 0 的时间步长与模拟时长（秒）', type: 'warning', duration: 4500, showClose: true })
    return null
  }
  if (timeStep > 3600) {
    ElMessage({ message: '时间步长过大，建议 1~60 秒', type: 'warning', duration: 4500, showClose: true })
    return null
  }
  if (duration < timeStep) {
    ElMessage({ message: '模拟时长不能小于时间步长', type: 'warning', duration: 4500, showClose: true })
    return null
  }
  if (duration > 30 * 24 * 3600) {
    ElMessage({ message: '模拟时长过大，上限 30 天', type: 'warning', duration: 4500, showClose: true })
    return null
  }
  return { timeStep, duration }
}

// ===== 灾害链断链调控 / 冰川泥石流沿程调控 =====
// 断链调控：冰岩崩动力学模型（Pro 内核）——在 zb/zl/hw 底床上抬高拦挡范围后重算；
// 沿程调控：冰川泥石流动力学模型（r.avaflow 内核）——在 elevation 栅格上抬高护底范围后重算。
const terrainRegulationConfigs = reactive([
  {
    kind: 'chain',
    title: '灾害链断链调控技术',
    tagline: '关键链节阻截',
    accent: '#5ab0ff',
    desc:
      '在物源启动—沟道输移的关键转换链节手绘阻截范围，抬高底床形成拦挡坝体，截断物源向下游的逐级放大。',
    areaLabel: '拦挡范围',
    raiseLabel: '坝体加高值',
    raisePlaceholder: '例如 20',
    runText: '执行断链调控计算',
    compareLabel: '「冰岩崩动力学模型」',
    hint: '运行前请在本面板准备输入数据（灾前地形 / 灾后地形 / 初始水深）并核对数据坐标系与源区中心；本面板与「冰岩崩动力学模型」弹窗各自独立，三份都不选时使用内置示例数据。',
  },
  {
    kind: 'alpha_barrier',
    title: '冰川泥石流沿程调控技术',
    tagline: '手绘挡墙原生拦挡',
    accent: '#f4a261',
    areaLabel: '拦挡范围',
    raiseLabel: '挡墙高度',
    raisePlaceholder: '例如 20',
    runText: '执行冰川泥石流沿程调控计算',
    compareLabel: '「冰川泥石流动力学模型」',
    hint: '运行前请在本面板选择 z.asc 与 h.asc；手绘范围应横跨沟道，挡墙高度将直接作为 barrier.asc 的坝顶高度。',
  },
])

// ===== 两个调控面板的输入状态：各自独立，不与动力学模型共享 =====
// 断链调控（冰岩崩内核）：本面板自己的坐标系 / 源区中心 / 三份底床数据 / 模型参数
const chainUploadRefs = reactive({})
const chainFiles = reactive({})
const chainFileNames = reactive({})
const chainFileItems = [
  { key: 'zb', label: '灾前地形', placeholder: 'zb.tif / zb.txt（灾前 DEM）' },
  { key: 'zl', label: '灾后地形', placeholder: 'zl.tif / zl.txt（灾后 DEM）' },
  { key: 'hw', label: '初始水深', placeholder: 'hw.tif / hw.txt（水深）' },
]
const chainSourceCrs = ref('EPSG:32646')
const chainAnchorLon = ref('95.0020')
const chainAnchorLat = ref('30.2354')
const chainFormDefaults = {
  bed: '0.05',
  nn: '0.0125',
  dx: '20',
  dy: '20',
  rous: '2700',
  rouf: '1000',
  interval: '10',
  Tmax: '200',
  depthScale: '100',
  field: 'solid',
}
const chainSimName = ref('')
const chainForm = reactive({ ...chainFormDefaults })
chainFileItems.forEach(item => {
  chainFiles[item.key] = null
  chainFileNames[item.key] = ''
})
const handleChainFile = (key, uploadFile, uploadFiles) => {
  const f = (uploadFiles && uploadFiles[0]?.raw) || uploadFile.raw || uploadFile
  chainFiles[key] = f
  chainFileNames[key] = f?.name || ''
}
const triggerChainUpload = key => {
  const el = chainUploadRefs[key]?.$el?.querySelector?.('input[type=file]')
  if (el) el.click()
}
const resetChainInputs = () => {
  if (floodRunning.value) return
  chainSimName.value = ''
  Object.assign(chainForm, chainFormDefaults)
  chainFileItems.forEach(item => {
    chainFiles[item.key] = null
    chainFileNames[item.key] = ''
  })
  chainSourceCrs.value = 'EPSG:32646'
  chainAnchorLon.value = '95.0020'
  chainAnchorLat.value = '30.2354'
  Object.values(chainUploadRefs).forEach(refItem => {
    refItem?.clearFiles?.()
    const input = refItem?.$el?.querySelector?.('input[type=file]')
    if (input) input.value = ''
  })
}

const resetTerrainInputs = kind => {
  if (kind === 'alpha_barrier') resetBarrierAlphaInputs()
  else resetChainInputs()
}

// 冰川泥石流沿程调控技术：独立上传 z.asc / h.asc，手绘范围由后端生成 barrier.asc
const barrierAlphaUploadRefs = reactive({})
const barrierAlphaFiles = reactive({})
const barrierAlphaFileNames = reactive({})
const barrierAlphaFileItems = [
  { key: 'z', label: '地形高程 z.asc', placeholder: '选择 z.asc' },
  { key: 'h', label: '物源厚度 h.asc', placeholder: '选择 h.asc' },
]
const barrierAlphaTimeStep = ref('10')
const barrierAlphaDuration = ref('200')
barrierAlphaFileItems.forEach(item => {
  barrierAlphaFiles[item.key] = null
  barrierAlphaFileNames[item.key] = ''
})
const handleBarrierAlphaFile = (key, uploadFile, uploadFiles) => {
  const f = (uploadFiles && uploadFiles[0]?.raw) || uploadFile.raw || uploadFile
  barrierAlphaFiles[key] = f
  barrierAlphaFileNames[key] = f?.name || ''
}
const triggerBarrierAlphaUpload = key => {
  const el = barrierAlphaUploadRefs[key]?.$el?.querySelector?.('input[type=file]')
  if (el) el.click()
}
const resetBarrierAlphaInputs = () => {
  if (terrainRunning.value) return
  barrierAlphaTimeStep.value = '10'
  barrierAlphaDuration.value = '200'
  barrierAlphaFileItems.forEach(item => {
    barrierAlphaFiles[item.key] = null
    barrierAlphaFileNames[item.key] = ''
  })
  Object.values(barrierAlphaUploadRefs).forEach(refItem => {
    refItem?.clearFiles?.()
    const input = refItem?.$el?.querySelector?.('input[type=file]')
    if (input) input.value = ''
  })
}

const terrainBarriers = ref([])
const activeTerrainBarrierId = ref('')
const terrainDrawingBarrierId = ref('')
const terrainKind = ref('')
const terrainDrawing = ref(false)
const terrainRunning = ref(false)
let terrainBarrierSeq = 0

const terrainRegulationVisible = ref(false)
const regulationMode = ref('chain')
const regulationHelpVisible = ref(false)
const activeTerrainConfig = computed(
  () => terrainRegulationConfigs.find(item => item.kind === regulationMode.value) || terrainRegulationConfigs[0],
)

const defaultTerrainValue = (type, kind) =>
  type === 'notch' ? '5' : kind === 'alpha_barrier' ? '15' : '20'
// 拦挡/开槽展示参数（不参与计算）
const defaultTerrainProps = type =>
  type === 'notch'
    ? { bottomWidth: '5', sideSlope: '1.0', section: '梯形', longitudinalSlope: '2', lining: '混凝土' }
    : { topWidth: '3', barrierType: '刚性拦挡', structure: '混凝土重力坝', permeability: '0', strength: '25', embedDepth: '2' }

const createTerrainFeature = (kind, type = 'barrier') => ({
  id: `${type}_${Date.now()}_${++terrainBarrierSeq}`,
  type,
  polygon: [],
  value: defaultTerrainValue(type, kind),
  props: defaultTerrainProps(type),
})

// 按手绘多边形主轴估算拦挡长度（m，仅展示）
const polygonPrincipalLength = ring => {
  if (!Array.isArray(ring) || ring.length < 2) return 0
  const lat0 = ring.reduce((sum, p) => sum + Number(p[1]), 0) / ring.length
  const mPerLat = 111320
  const mPerLon = 111320 * Math.cos((lat0 * Math.PI) / 180)
  const pts = ring.map(p => [Number(p[0]) * mPerLon, Number(p[1]) * mPerLat])
  const cx = pts.reduce((sum, p) => sum + p[0], 0) / pts.length
  const cy = pts.reduce((sum, p) => sum + p[1], 0) / pts.length
  let sxx = 0
  let sxy = 0
  let syy = 0
  pts.forEach(([x, y]) => {
    const dx = x - cx
    const dy = y - cy
    sxx += dx * dx
    sxy += dx * dy
    syy += dy * dy
  })
  const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy)
  const ax = Math.cos(theta)
  const ay = Math.sin(theta)
  let minA = Infinity
  let maxA = -Infinity
  pts.forEach(([x, y]) => {
    const a = (x - cx) * ax + (y - cy) * ay
    if (a < minA) minA = a
    if (a > maxA) maxA = a
  })
  return Math.max(0, maxA - minA)
}
const barrierLength = barrier => polygonPrincipalLength(barrier?.polygon).toFixed(1)
const emitTerrainFeatures = () => {
  const features = terrainBarriers.value
    .filter(item => Array.isArray(item.polygon) && item.polygon.length >= 3)
    .map(item => ({
      id: item.id,
      type: item.type === 'notch' ? 'notch' : 'barrier',
      polygon: item.polygon.map(p => [Number(p[0]), Number(p[1])]),
      value: Number(item.value) || 0,
    }))
  $emit('terrainFeaturesChange', features)
}
const resetTerrainBarriers = kind => {
  terrainBarrierSeq = 0
  terrainBarriers.value = [createTerrainFeature(kind, 'barrier')]
  activeTerrainBarrierId.value = terrainBarriers.value[0].id
  terrainDrawingBarrierId.value = ''
  terrainDrawing.value = false
  emitTerrainFeatures()
}
const addTerrainFeature = type => {
  const feature = createTerrainFeature(regulationMode.value, type)
  terrainBarriers.value.push(feature)
  activeTerrainBarrierId.value = feature.id
  emitTerrainFeatures()
}
const removeTerrainBarrier = id => {
  terrainBarriers.value = terrainBarriers.value.filter(item => item.id !== id)
  if (activeTerrainBarrierId.value === id) {
    activeTerrainBarrierId.value = terrainBarriers.value[0]?.id || ''
  }
  if (terrainDrawingBarrierId.value === id) {
    terrainDrawingBarrierId.value = ''
    terrainDrawing.value = false
    $emit('terrainDrawCancel')
  }
  emitTerrainFeatures()
}
const clearTerrainBarriers = () => {
  terrainBarriers.value = []
  activeTerrainBarrierId.value = ''
  terrainDrawingBarrierId.value = ''
  terrainDrawing.value = false
  emitTerrainFeatures()
}

const openTerrainRegulation = kind => {
  const nextKind = terrainRegulationConfigs.some(item => item.kind === kind) ? kind : 'chain'
  regulationMode.value = nextKind
  terrainKind.value = nextKind
  regulationHelpVisible.value = false
  barrierAlphaTimeStep.value = '10'
  barrierAlphaDuration.value = '200'
  // 每次重新进入功能：清空本面板上一次的输入（两个面板互不影响）
  resetTerrainInputs(nextKind)
  resetTerrainBarriers(nextKind)
  terrainRegulationVisible.value = true
}

const handleRegulationModeChange = kind => {
  if (!terrainRegulationConfigs.some(item => item.kind === kind)) return
  regulationMode.value = kind
  terrainKind.value = kind
  resetTerrainBarriers(kind)
}

const startTerrainDrawForBarrier = barrierId => {
  const barrier = terrainBarriers.value.find(item => item.id === barrierId)
  if (!barrier) return
  activeTerrainBarrierId.value = barrierId
  terrainDrawingBarrierId.value = barrierId
  terrainKind.value = regulationMode.value
  terrainDrawing.value = true
  terrainRegulationVisible.value = false
  $emit('terrainDrawStart', { kind: regulationMode.value, barrierId })
  ElMessage({ message: '在地图上左键逐点绘制范围，右键结束，Esc 取消', type: 'info', duration: 5000 })
}

// MapHome 手绘结束后回传顶点（WGS84 经纬度数组）
const onTerrainPolygonDrawn = points => {
  const ring = Array.isArray(points) ? points : []
  const barrierId = terrainDrawingBarrierId.value
  let barrier = terrainBarriers.value.find(item => item.id === barrierId)
  if (!barrier && ring.length >= 3) {
    barrier = createTerrainFeature(regulationMode.value, 'barrier')
    barrier.polygon = ring
    terrainBarriers.value.push(barrier)
    activeTerrainBarrierId.value = barrier.id
  } else if (barrier) {
    barrier.polygon = ring
  }
  terrainDrawingBarrierId.value = ''
  terrainDrawing.value = false
  regulationMode.value = terrainKind.value || regulationMode.value
  terrainRegulationVisible.value = true
  emitTerrainFeatures()
}

const onTerrainDrawCancelled = () => {
  terrainDrawingBarrierId.value = ''
  terrainDrawing.value = false
  regulationMode.value = terrainKind.value || regulationMode.value
  terrainRegulationVisible.value = true
}


// 调控结果反馈：让用户一眼确认「拦挡 / 护底范围」有没有真正作用到这次计算上。
// 后端 run_pro 会回传自检字段：
//   cells          范围落在计算网格内的格数（0 = 范围没落在数据范围内，等于没调控）
//   sourceCells    范围内原始物源格数
//   flowPathCells  范围内出现过流深(>0.05m)的格数（0 = 泥石流没流经这里）
//   flowPathMax    范围内全场最大流深
// 只有 flowPathCells > 0 时，抬高底床才会真正改变下游结果。
const notifyTerrainEdits = (edits, name = '调控范围', meta = null) => {
  const list = Array.isArray(edits) ? edits : []
  const cells = list.reduce((sum, item) => sum + (Number(item && item.cells) || 0), 0)
  const readEditValue = item => Number(item && (item.height ?? item.depth ?? item.raise))
  const raiseValues = list.map(readEditValue).filter(Number.isFinite)
  const raiseText = list.length > 1
    ? list.length + ' 处（' + list.map(item => (item.type === 'notch' ? '开槽' : '拦挡') + ' ' + readEditValue(item) + 'm').join(' / ') + '）'
    : (raiseValues.length ? raiseValues[0] + ' m' : '--')
  if (!(cells > 0)) {
    ElMessage({
      message:
        name +
        '未生效：手绘范围没有落在输入数据覆盖范围内，本次结果与未调控工况一致；请把范围画在泥石流通道上再运行',
      type: 'warning',
      duration: 9000,
      showClose: true,
    })
    return
  }
  // 面积按「栅格真实像元尺寸」算：cells 统计的是栅格格子数，
  // 而 meta.dx/dy 是求解器步长（界面可填，可能与数据像元不一致，例如数据 30m、界面填 20m）
  const cellSize = Number(meta?.cellsize) || 0
  const dx = cellSize > 0 ? cellSize : Number(meta?.dx) || 0
  const dy = cellSize > 0 ? cellSize : Number(meta?.dy) || 0
  const areaText = dx > 0 && dy > 0 ? '（约 ' + ((cells * dx * dy) / 1e6).toFixed(3) + ' km²）' : ''
  const checked = list.filter(item => item && Number.isFinite(Number(item.flowPathCells)))
  const maxOf = key => checked.reduce((m, item) => Math.max(m, Number(item[key]) || 0), 0)
  if (checked.length && checked.every(item => Number(item.flowPathCells) === 0)) {
    ElMessage({
      message:
        name + '已调整地形 ' + raiseText + ' × ' + cells + ' 格' + areaText +
        '，但本次泥石流没有流经该范围（范围内最大流深 ' + maxOf('flowPathMax').toFixed(2) +
        ' m），对结果几乎没有影响：请把范围画在过流的沟道上再运行',
      type: 'warning',
      duration: 12000,
      showClose: true,
    })
    return
  }
  const hitMax = maxOf('flowPathMax')
  const globalMaxNum = Number(meta?.globalMax) || 0
  // 「薄流」判定：范围内峰值流深不足 1 m，或明显低于全场峰值（<30%），
  // 这时抬高底床对结果的影响会很有限，需要明确提醒，避免误以为拦挡没生效
  const thinFlow =
    checked.length > 0 && (hitMax < 1 || (globalMaxNum > 0 && hitMax < 0.3 * globalMaxNum))
  const thinHint = thinFlow
    ? '；但范围内峰值流深仅 ' + hitMax.toFixed(2) + ' m（全场峰值 ' + globalMaxNum.toFixed(2) +
      ' m），泥石流在这里已经摊得很薄，抬高 ' + raiseText +
      ' 对结果影响会很有限：可加大物源厚度、或把范围移到流路更集中（流深更大）的位置'
    : ''
  ElMessage({
    message:
      name + '已生效：地形调整 ' + raiseText + ' × ' + cells + ' 格' + areaText +
      (checked.length ? '，范围内最大流深 ' + hitMax.toFixed(2) + ' m（泥石流确实流经该范围）' : '') +
      thinHint,
    type: thinFlow ? 'warning' : 'success',
    duration: 12000,
    showClose: true,
  })
}

const waitAvaflowAlphaResult = async (
  jobId,
  label = '冰川泥石流动力学模型',
) => {
  ElMessage({ message: label + ' 已启动...', type: 'info', duration: 0 })
  const startedAt = Date.now()
  let pollFailures = 0
  while (true) {
    await new Promise(r => setTimeout(r, Math.min(5000 * Math.pow(1.6, pollFailures), 20000)))
    let status = null
    try {
      status = await modelService.getAvaflowAlphaStatus(jobId)
    } catch (error) {
      status = null
    }
    pollFailures = status ? 0 : pollFailures + 1

    if (status && status.status === 'running') {
      const phase = status.phase === 'converting' ? '结果帧整理中' : '模型计算中'
      const frames = Number(status.frames) || 0
      ElMessage.closeAll()
      ElMessage({
        message: phase + (frames > 0 ? '（已输出 ' + frames + ' 帧）' : '') + '...',
        type: 'info',
        duration: 0,
      })
    }
    if (status && status.status === 'done') {
      ElMessage.closeAll()
      const barrierText =
        status.barrierEdited && Number(status.barrierCells) > 0
          ? '，挡墙 ' + Number(status.barrierCells) + ' 格 / ' + Number(status.barrierHeight || 0) + ' m'
          : ''
      ElMessage({
        message: label + ' 完成，输出 ' + (status.frameCount || 0) + ' 帧' + barrierText,
        type: 'success',
        duration: 2500,
      })
      $emit('alphaLayers', {
        label,
        result: buildDynamicsRenderResult(status),
      })
      return true
    }
    if (status && status.status === 'error') {
      ElMessage.closeAll()
      ElMessage({ message: label + ' 模拟失败: ' + (status.message || '未知错误'), type: 'error' })
      return false
    }
    if (Date.now() - startedAt > 65 * 60 * 1000) {
      ElMessage.closeAll()
      ElMessage({ message: '等待 ' + label + ' 结果超时（65分钟）', type: 'error' })
      return false
    }
  }
}

const submitAlphaBarrier = async terrainEdits => {
  const timing = resolveTimeParams(
    barrierAlphaTimeStep.value,
    barrierAlphaDuration.value,
    '冰川泥石流沿程调控技术',
  )
  if (!timing) return false
  const missing = barrierAlphaFileItems.filter(item => !barrierAlphaFiles[item.key])
  if (missing.length > 0) {
    ElMessage({
      message: '请先选择输入数据: ' + missing.map(item => item.label).join('、'),
      type: 'warning',
      duration: 5000,
    })
    return false
  }

  ElMessage({ message: '输入数据和手绘拦挡范围上传中...', type: 'info', duration: 0 })
  try {
    const formData = new FormData()
    const map = { z: 'z.asc', h: 'h.asc' }
    for (const key of ['z', 'h']) {
      const file = barrierAlphaFiles[key]
      if (file) {
        formData.append(
          'files',
          new File([file], map[key], { type: file.type || 'application/octet-stream' }),
        )
      }
    }
    const upload = await modelService.uploadAvaflowAlphaFiles(formData)
    if (!upload || upload.status !== 'ok' || !upload.jobId) {
      ElMessage.closeAll()
      ElMessage({ message: upload?.message || '输入数据上传失败', type: 'error' })
      return false
    }

    const accepted = await modelService.runAvaflowAlpha({
      jobId: upload.jobId,
      timeStep: timing.timeStep,
      duration: timing.duration,
      barrierEdits: terrainEdits,
    })
    if (!accepted || accepted.status !== 'accepted') {
      ElMessage.closeAll()
      ElMessage({ message: accepted?.message || '启动拦挡计算失败', type: 'error' })
      return false
    }
    return await waitAvaflowAlphaResult(upload.jobId, '冰川泥石流沿程调控技术')
  } catch (error) {
    ElMessage.closeAll()
    const detail = error?.response?.data || error?.message || error
    ElMessage({
      message: '冰川泥石流沿程调控技术失败: ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)),
      type: 'error',
      duration: 8000,
    })
    console.error('submitAlphaBarrier error:', error)
    return false
  }
}

const submitTerrainRegulation = async kind => {
  const features = Array.isArray(terrainBarriers.value) ? terrainBarriers.value : []
  if (!features.length) {
    ElMessage({ message: '请先添加至少一处拦挡或开槽范围', type: 'warning', duration: 4000 })
    return
  }
  const undrawn = features.find(item => !Array.isArray(item.polygon) || item.polygon.length < 3)
  if (undrawn) {
    ElMessage({ message: '有调控段尚未绘制封闭范围（至少 3 个顶点）', type: 'warning', duration: 4000 })
    return
  }
  const terrainEdits = []
  for (const feature of features) {
    const value = proNumber(feature.value, NaN)
    if (!Number.isFinite(value) || value <= 0) {
      ElMessage({
        message: (feature.type === 'notch' ? '开槽深度' : '拦挡高度') + '必须大于 0',
        type: 'warning',
        duration: 4000,
      })
      return
    }
    terrainEdits.push({
      type: feature.type === 'notch' ? 'notch' : 'barrier',
      polygon: feature.polygon.map(p => [Number(p[0]), Number(p[1])]),
      ...(feature.type === 'notch' ? { depth: value } : { height: value }),
    })
  }
  terrainRunning.value = true
  try {
    // 断链调控走冰岩崩动力学模型（Pro），沿程调控走 DepthAveraged2D 拦挡链路
    let ok = false
    if (kind === 'alpha_barrier') {
      ok = await submitAlphaBarrier(terrainEdits)
    } else {
      ok = await submitChainRegulation(terrainEdits)
    }
    if (ok === true) {
      terrainRegulationVisible.value = false
      emitTerrainFeatures()
    }
  } finally {
    terrainRunning.value = false
  }
}



// 参数传回后端 -> 后端调用数值内核 -> 输出 ASC 帧 -> 前端渲染
// 传参化改造：冰岩崩动力学模型与灾害链断链调控各自使用本面板的输入状态，互不共享
const runProJob = async (config, extra = {}) => {
  const {
    files,
    fileItems,
    sourceCrs,
    anchorLon,
    anchorLat,
    params,
    label,
    partialHint,
    name = '',
    regulation = false,
  } = config
  if (floodRunning.value) {
    ElMessage({ message: '正在计算中，请稍候...', type: 'info' })
    return false
  }
  floodRunning.value = true
  ElMessage({ message: '数值计算启动中...', type: 'info', duration: 0 })
  try {
    // 选了三份输入数据就先上传（后端用上传数据计算）；都不选则用内置示例数据
    const chosen = fileItems.filter(item => files[item.key])
    if (chosen.length > 0 && chosen.length < fileItems.length) {
      ElMessage.closeAll()
      ElMessage({ message: partialHint, type: 'warning', duration: 4000 })
      return false
    }
    let jobId = String(config.jobId || '').trim()
    // 已有后端预置好的输入（冰岩崩启动模型）时跳过上传
    if (!jobId && chosen.length === fileItems.length) {
      ElMessage.closeAll()
      ElMessage({ message: '输入数据上传中...', type: 'info', duration: 0 })
      const formData = new FormData()
      const crsValue = String(sourceCrs || '').trim()
      const anchorLonValue = String(anchorLon || '').trim()
      const anchorLatValue = String(anchorLat || '').trim()
      if (crsValue) formData.append('sourceCrs', crsValue)
      if (anchorLonValue) formData.append('anchorLon', anchorLonValue)
      if (anchorLatValue) formData.append('anchorLat', anchorLatValue)
      const keepExts = ['.tif', '.tiff', '.asc', '.txt']
      for (const item of fileItems) {
        const f = files[item.key]
        const rawName = String((f && f.name) || '')
        const dot = rawName.lastIndexOf('.')
        const lowerExt = dot >= 0 ? rawName.slice(dot).toLowerCase() : ''
        // 保留原始扩展名：txt / asc（ESRI ASCII）直接透传后端，不再强制改成 .tif
        const ext = keepExts.includes(lowerExt) ? lowerExt : '.tif'
        formData.append(
          item.key,
          new File([f], item.key + ext, {
            type: f.type || 'application/octet-stream',
          }),
        )
      }
      const up = await modelService.uploadProFiles(formData)
      if (!up || up.status !== 'ok' || !up.jobId) {
        ElMessage.closeAll()
        ElMessage({ message: up?.message || '输入数据上传失败', type: 'error' })
        return false
      }
      jobId = up.jobId
      lastProInputJobId.value = up.jobId

      // 输入探测提示：模型里泥石流层厚度 = zB - zL，若两者相同则该层为空
      const probe = up.probe || null
      const probeThick = Number(probe && probe.maxThickness)
      const probeWater = Number(probe && probe.maxWaterDepth)
      if (Number.isFinite(probeThick) && probeThick <= 1e-6) {
        ElMessage({
          message:
            '提示：输入 zb 与 zl 完全相同，模型里泥石流层厚度 = zB - zL = 0，total 渲染出来的只是水层；如需泥石流效果请提供真正的灾前/灾后地形。',
          type: 'warning',
          duration: 9000,
        })
      } else if (Number.isFinite(probeThick) && probeThick < 5) {
        ElMessage({
          message:
            '提示：本次物源最大厚度仅 ' + probeThick.toFixed(2) + ' m' +
            (Number.isFinite(probeWater) ? '（水层最大 ' + probeWater.toFixed(2) + ' m）' : '') +
            '，泥石流层体积很小，结果可能接近“原地铺展”。',
          type: 'warning',
          duration: 9000,
        })
      }
    }

    const anchorLonNum = proNumber(anchorLon, NaN)
    const anchorLatNum = proNumber(anchorLat, NaN)
    const accepted = await modelService.runProModel({
      jobId,
      name: String(name || '').trim(),
      sourceCrs: String(sourceCrs || '').trim(),
      ...(Number.isFinite(anchorLonNum) && Number.isFinite(anchorLatNum)
        ? { anchorLon: anchorLonNum, anchorLat: anchorLatNum }
        : {}),
      ...(Array.isArray(extra.terrainEdits) && extra.terrainEdits.length
        ? { terrainEdits: extra.terrainEdits }
        : {}),
      params: {
        bed: proNumber(params.bed, 0.05),
        nn: proNumber(params.nn, 0.0125),
        dx: proNumber(params.dx, 0),
        dy: proNumber(params.dy, 0),
        rous: proNumber(params.rous, 2700),
        rouf: proNumber(params.rouf, 1000),
        interval: proNumber(params.interval, 10),
        tmax: proNumber(params.Tmax, 200),
        // 物源层厚度比例（% -> 0~1）：100 = 不削薄
        depthScale: Math.min(1, Math.max(0, proNumber(params.depthScale, 100) / 100)),
        maxFrames: 40,
        field: 'solid',
      },
    })
    if (!accepted || accepted.status !== 'accepted') {
      ElMessage.closeAll()
      ElMessage({ message: accepted?.message || '启动计算失败', type: 'error' })
      return false
    }
    ElMessage.closeAll()
    // 长时段模拟（Tmax 大）墙钟耗时成倍增长：按「约 9 秒墙钟 / 1 秒模拟」估算前端等待上限，
    // 最少约 2 小时 5 分钟、最多约 8 小时 5 分钟，避免结果还没出来就先报「等待超时」。
    // 后端同口径（基础 7200s、12*Tmax+300s、动态上限 28800s）会先一步终止进程并把原因写进 message，
    // 因此前端再多留 300s，让用户看到的是「后端为何没算完」，而不是笼统的「等待结果超时」。
    const proTmaxHint = proNumber(params.Tmax, 200)
    const proWaitLimitMs = Math.min(
      (8 * 60 * 60 + 300) * 1000,
      Math.max((2 * 60 * 60 + 300) * 1000, (Math.round(proTmaxHint * 12) + 600) * 1000),
    )
    ElMessage({
      message:
        proTmaxHint > 300
          ? '数值计算已启动：模拟 ' +
            proTmaxHint +
            ' s 预计约 ' +
            Math.max(1, Math.round((proTmaxHint * 9) / 60)) +
            ' 分钟（最长等待 ' +
            Math.round(proWaitLimitMs / 60000) +
            ' 分钟），请保持页面打开'
          : '数值计算已启动，请稍候...',
      type: 'info',
      duration: 0,
    })

    const startTs = Date.now()
    // 轮询退避：避免 net::ERR_NO_BUFFER_SPACE 把结果读取打断。
    let pollFailures = 0
    let pollHintShown = false
    while (true) {
      await new Promise(r => setTimeout(r, Math.min(4000 * Math.pow(1.6, pollFailures), 20000)))
      let st = null
      try {
        st = await modelService.getProStatus(accepted.jobId)
      } catch (e) {
        st = null
      }
      if (st) {
        pollFailures = 0
      } else {
        pollFailures += 1
        if (pollFailures >= 3 && !pollHintShown) {
          pollHintShown = true
          ElMessage.closeAll()
          ElMessage({
            message:
              '与后端的状态连接不稳定（浏览器网络缓冲耗尽），已自动降低轮询频率；计算仍在后端继续，稍后可在「历史模拟」中找回本次结果',
            type: 'warning',
            duration: 8000,
            showClose: true,
          })
        }
      }
      if (st && st.status === 'running') {
        ElMessage.closeAll()
        ElMessage({
          message: '计算中 ',
          type: 'info',
          duration: 0,
        })
        continue
      }
      if (st && st.status === 'done') {
        ElMessage.closeAll()
        ElMessage({
          message: label + '完成，输出 ' + (st.frameCount || 0) + ' 帧',
          type: 'success',
          duration: 2500,
        })
        if (st?.meta?.boundaryReached) {
          const sides = Array.isArray(st.meta.boundarySides) ? st.meta.boundarySides.join('、') : ''
          ElMessage({
            message:
              '警告：末帧流体到达计算域边界' + (sides ? '（' + sides + '）' : '') +
              '，结果可能仍被截断；请增大下游扩展距离后重算',
            type: 'warning',
            duration: 10000,
            showClose: true,
          })
        }
        if (regulation) notifyTerrainEdits(st?.meta?.terrainEdits, '拦挡范围', st?.meta)
        $emit('proLayers', {
          result: buildDynamicsRenderResult(st),
        })
        return true
      }
      if (st && st.status === 'error') {
        ElMessage.closeAll()
        ElMessage({ message: label + '计算失败: ' + (st.message || '未知错误'), type: 'error' })
        return false
      }
      if (Date.now() - startTs > proWaitLimitMs) {
        ElMessage.closeAll()
        ElMessage({
          message:
            '等待结果超时（' +
            Math.round(proWaitLimitMs / 60000) +
            '分钟），后端计算可能仍在继续，可稍后重新运行或调小「计算时间」',
          type: 'error',
        })
        return false
      }
    }
  } catch (error) {
    ElMessage.closeAll()
    const msg = error?.response?.data || error?.message || error
    ElMessage({
      message: label + '计算失败: ' + (typeof msg === 'string' ? msg : JSON.stringify(msg)),
      type: 'error',
    })
    console.error('runProJob error:', error)
    return false
  } finally {
    floodRunning.value = false
  }
}

// 冰岩崩动力学模型：使用模型弹窗自己的输入状态
const submitForm2 = async (extra = {}) => {
  if (proInputSource.value === 'avainit') {
    return runProFromAvainit(extra)
  }
  return runProJob(
    {
      files: proFiles,
      fileItems: proFileItems,
      sourceCrs: proSourceCrs.value,
      anchorLon: proAnchorLon.value,
      anchorLat: proAnchorLat.value,
      params: form2,
      label: '冰岩崩动力学模型',
      name: proSimName.value.trim(),
      partialHint: 'zb / zl / hw 需同时上传，或全部不选使用内置示例数据',
    },
    extra,
  )
}

// 使用冰岩崩启动模型的绘制源区：先与 DEM 合成 zb/zl/hw，再交给 /pro_start
const runProFromAvainit = async (extra = {}) => {
  if (!proAvainitJobId.value) {
    ElMessage({ message: '请先在手绘源区历史中选择一次源区', type: 'warning' })
    return false
  }
  if (floodRunning.value) {
    ElMessage({ message: '已有动力学任务在运行，请稍候', type: 'info' })
    return false
  }
  if (!proAvainitDemFile.value && !String(lastProInputJobId.value || '').trim()) {
    ElMessage({
      message: '请上传地形 DEM，或先运行一次冰岩崩动力学模型以复用其灾后地形',
      type: 'warning',
    })
    return false
  }
  ElMessage({ message: '正在生成动力学模型输入...', type: 'info', duration: 0 })
  try {
    let terrainFallbackFile = null
    if (avainitCesiumFill.value) {
      if (typeof props.generateCesiumTerrainFallback !== 'function') {
        throw new Error('Cesium 地形补全功能未初始化')
      }
      const extensionM = Number(avainitDownstreamExtensionM.value)
      const maxCells = Number(avainitMaxDomainCells.value)
      avainitCesiumProgress.value = { completed: 0, total: 0, percent: 0 }
      terrainFallbackFile = await props.generateCesiumTerrainFallback({
        sourceField: proAvainitSourceItem.value,
        sourceCrs: proSourceCrs.value || 'EPSG:32646',
        downstreamExtensionM: Number.isFinite(extensionM) && extensionM > 0 ? extensionM : 12000,
        maxDomainCells: Number.isFinite(maxCells) && maxCells >= 10000 ? maxCells : 150000,
        cellSize: Math.max(30, Number(proAvainitSourceItem.value?.cellsize) || 30),
        level: 13,
        onProgress: progress => {
          avainitCesiumProgress.value = progress
        },
      })
    }

    const fd = new FormData()
    fd.append('avainitJobId', proAvainitJobId.value)
    fd.append('sourceCrs', proSourceCrs.value || 'EPSG:32646')
    fd.append('record', '1')
    if (avainitCesiumFill.value) {
      const extensionM = Number(avainitDownstreamExtensionM.value)
      const maxCells = Number(avainitMaxDomainCells.value)
      fd.append('downstreamExtensionM', String(Number.isFinite(extensionM) && extensionM > 0 ? extensionM : 12000))
      fd.append('maxDomainCells', String(Number.isFinite(maxCells) && maxCells >= 10000 ? maxCells : 150000))
    }
    if (proAvainitDemFile.value) {
      const f = proAvainitDemFile.value
      fd.append('dem', f, f.name || 'dem.tif')
    } else {
      fd.append('reuseProJobId', String(lastProInputJobId.value).trim())
    }
    if (terrainFallbackFile) {
      fd.append('terrainFallback', terrainFallbackFile, terrainFallbackFile.name || 'cesium_fallback.asc')
    }
    const prep = await modelService.prepareAvainitPro(fd)
    ElMessage.closeAll()
    if (!prep || prep.status !== 'ok' || !prep.proJobId) {
      ElMessage({ message: prep?.message || '动力学模型输入生成失败', type: 'error' })
      return false
    }
    return await runProJob(
      {
        jobId: prep.proJobId,
        files: {},
        fileItems: [],
        sourceCrs: proSourceCrs.value || 'EPSG:32646',
        anchorLon: '',
        anchorLat: '',
        params: { ...form2, dx: 0, dy: 0 },
        label: '冰岩崩动力学模型',
        partialHint: '',
        name: proSimName.value.trim(),
      },
      extra,
    )
  } catch (e) {
    ElMessage.closeAll()
    const detail = e?.response?.data || e?.message || e
    ElMessage({
      message: '动力学模型输入生成失败: ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)),
      type: 'error',
      duration: 8000,
    })
    return false
  }
}


const submitChainRegulation = async terrainEdits =>
  runProJob(
    {
      files: chainFiles,
      fileItems: chainFileItems,
      sourceCrs: chainSourceCrs.value,
      anchorLon: chainAnchorLon.value,
      anchorLat: chainAnchorLat.value,
      params: chainForm,
      name: chainSimName.value.trim(),
      label: '灾害链断链调控',
      partialHint: 'zb / zl / hw 三份数据要么都选，要么都不选（不选用内置示例数据）',
      regulation: true,
    },
    { terrainEdits },
  )

const regulationHistoryMeta = item => item?.result?.meta || item?.meta || {}
const isRegulationProHistoryItem = item => {
  const meta = regulationHistoryMeta(item)
  const scenarioId = String(
    item?.scenarioId || meta?.scenarioId || item?.result?.scenarioId || '',
  )
    .trim()
    .toLowerCase()
  return Boolean(
    item?.terrainEdited ||
      item?.barrierEdited ||
      item?.notchEdited ||
      (Array.isArray(meta?.terrainEdits) && meta.terrainEdits.length > 0) ||
      scenarioId === 'notched_open_channel',
  )
}

const regulationHistoryCondition = item => {
  const meta = regulationHistoryMeta(item)
  const scenarioId = String(
    item?.scenarioId || meta?.scenarioId || item?.result?.scenarioId || '',
  )
    .trim()
    .toLowerCase()
  if (scenarioId === 'notched_open_channel') return '开槽泄流'
  if (item?.barrierEdited) return '手绘拦挡'
  if (item?.terrainEdited) return '地形调控'
  return '基准工况'
}

// ===== 断链防控历史模拟记录 =====
const regulationHistoryVisible = ref(false)
const regulationHistoryLoading = ref(false)
const regulationHistoryItems = ref([])
const regulationHistoryKind = ref('chain')
const regulationHistoryTitle = computed(() => {
  const title =
    regulationHistoryKind.value === 'alpha_barrier'
      ? '冰川泥石流沿程调控技术'
      : '灾害链断链调控技术'
  return title + ' · 历史模拟记录'
})

/** 打开历史记录列表（地形调控工况排在前，便于与基准工况对比） */
const openRegulationHistory = async kind => {
  regulationHistoryKind.value = kind
  regulationHistoryVisible.value = true
  regulationHistoryLoading.value = true
  try {
    const resp =
      kind === 'alpha_barrier'
        ? await modelService.getAvaflowAlphaHistory({ limit: 50, kind: 'barrier', summary: true })
        : await modelService.getProHistory({ limit: 50, summary: true, kind: 'regulation' })
    const items = Array.isArray(resp && resp.items) ? resp.items : []
    const visibleItems =
      kind === 'alpha_barrier' ? items : items.filter(isRegulationProHistoryItem)
    regulationHistoryItems.value = visibleItems
      .slice()
      .sort((a, b) => Number(!!b.terrainEdited) - Number(!!a.terrainEdited))
  } catch (e) {
    regulationHistoryItems.value = []
    ElMessage({ message: '历史记录读取失败: ' + (e?.message || e), type: 'error' })
  } finally {
    regulationHistoryLoading.value = false
  }
}

/** 加载某条历史记录：先按需读取完整渲染元数据，再复用实时计算的渲染链路 */
const loadRegulationHistory = async item => {
  if (!proHistoryPlayable(item)) {
    ElMessage({
      message: '该记录缺少网格坐标信息，无法在三维场景中回放',
      type: 'warning',
    })
    return
  }
  const kind = regulationHistoryKind.value
  const detail = await fetchHistoryDetail(
    item,
    kind === 'alpha_barrier'
      ? jobId => modelService.getAvaflowAlphaHistoryDetail(jobId)
      : jobId => modelService.getProHistoryDetail(jobId),
  )
  if (!detail) return
  regulationHistoryVisible.value = false
  terrainRegulationVisible.value = false
  const result = { status: 'ok', ...(detail.result || {}) }
  if (kind === 'alpha_barrier') {
    if (historyRenderModel(detail) === 'kuijue') {
      $emit('kuijueLayers', {
        label: detail.name || item.name || '堵江溃决灾害链模型',
        result,
      })
    } else {
      $emit('alphaLayers', {
        label: '冰川泥石流沿程调控技术',
        result,
      })
    }
  } else {
    $emit('proLayers', { result })
  }
  ElMessage({
    message: '已加载 ' + (detail.createdAtText || item.createdAtText || detail.jobId) + ' 的模拟结果',
    type: 'success',
    duration: 2500,
  })
}
// 关闭正方形的函数
const closeSquare = () => {
  squareStore.closeSquare()
}

// 动画生命周期钩子

const beforeEnter = el => {
  el.style.opacity = '0'
  el.style.transform = 'scale(0)'
}

const enter = (el, done) => {
  el.offsetHeight // 强制重排，确保动画从初始状态开始
  el.style.transition = 'opacity 0.3s ease, transform 0.3s ease'
  el.style.opacity = '1'
  el.style.transform = 'scale(1)'
  done()
}

const leave = (el, done) => {
  el.style.transition = 'opacity 0.3s ease, transform 0.3s ease'
  el.style.opacity = '0'
  el.style.transform = 'scale(0)'
  done()
}
//触发文件选择
const triggerUpload = () => {
  // 获取原生文件input元素
  uploadRef.value?.$el.querySelector('input[type=file]').click()
}

const handleFileChange = file => {
  selectedDisplFile.value = file.raw || file
  fileName_inverseV.value = file.name
}
const triggerUploadGBM = () => {
  // 打开文件选择
  uploadRefGBM.value?.$el.querySelector('input[type=file]').click()
}

const handleFileChangeGBM = (uploadFile, uploadFiles) => {
  // uploadFiles 是所有选中的文件
  fileGBM.value = uploadFiles.map(f => f.raw || f)
  fileNameGBM.value = uploadFiles.map(f => f.name).join(', ')
}

const resetGbmUploadBatch = () => {
  gbmUploadBatch.active = false
  gbmUploadBatch.total = 0
  gbmUploadBatch.succeeded = 0
  gbmUploadBatch.savedFiles = []
}

const clearGbmUpload = () => {
  fileGBM.value = []
  fileNameGBM.value = ''
  uploadRefGBM.value?.clearFiles()
}

const submitGBM = async () => {
  if (!fileGBM.value || fileGBM.value.length === 0) {
    ElMessage({
      message: '请先选择要上传的 shapefile 相关文件',
      type: 'warning',
    })
    return
  }
  if (gbmSubmitting.value) {
    ElMessage({ message: '模型正在计算中，请稍候...', type: 'warning' })
    return
  }
  if (!fileGBM.value.some(f => /\.shp$/i.test(f?.name || ''))) {
    ElMessage({
      message: '请把 shp / dbf / shx / prj 一起选中后再提交',
      type: 'warning',
    })
    return
  }

  gbmSubmitting.value = true
  gbmUploadBatch.active = true
  gbmUploadBatch.total = fileGBM.value.length
  gbmUploadBatch.succeeded = 0
  gbmUploadBatch.savedFiles = []

  ElMessage({ message: '上传中，请稍候...', type: 'info', duration: 0 })
  try {
    //element封装的submit方法
    uploadRefGBM.value?.submit()
  } catch (err) {
    ElMessage.closeAll()
    ElMessage({ message: '上传失败：' + (err.message || err), type: 'error' })
    resetGbmUploadBatch()
    gbmSubmitting.value = false
  }
}

// el-upload 成功回调：每个文件各回调一次，等这一批全部上传完成后只推理一次
const handleUploadSuccessGBM = async (response, file, fileList) => {
  if (!gbmUploadBatch.active) return

  if (response?.code !== 200) {
    ElMessage.closeAll()
    ElMessage({
      message: '上传失败：' + (response?.message || '未知错误'),
      type: 'error',
    })
    resetGbmUploadBatch()
    clearGbmUpload()
    gbmSubmitting.value = false
    return
  }

  if (Array.isArray(response.files)) {
    gbmUploadBatch.savedFiles.push(...response.files)
  }
  gbmUploadBatch.succeeded += 1
  // 还有文件没上传完，先不发起推理
  if (gbmUploadBatch.succeeded < gbmUploadBatch.total) return

  const shpEntry = gbmUploadBatch.savedFiles.find(f =>
    /\.shp$/i.test(f?.savedPath || ''),
  )
  if (!shpEntry) {
    ElMessage.closeAll()
    ElMessage({
      message: '未检测到 .shp 文件，请重新选择 shp / dbf / shx / prj',
      type: 'error',
    })
    resetGbmUploadBatch()
    clearGbmUpload()
    gbmSubmitting.value = false
    return
  }

  ElMessage.closeAll()
  ElMessage({ message: '上传完成，正在计算...', type: 'info', duration: 0 })
  console.log('GBM upload success resp:', response)

  try {
    const resp = await modelService.postGBM([shpEntry], form_BGM)
    const stageSummary = summarizeSusceptibilityGeoJson(resp?.data?.geojson)
    stageSummary.breaks = Array.isArray(resp?.data?.breaks) ? resp.data.breaks : []
    stageSummary.geojson = resp?.data?.geojson || null
    riskChainStage1Result.value = stageSummary
    riskChainStage2Result.value = null
    riskChainStage.value = 1

    ElMessage.closeAll()
    ElMessage({
      message: '阶段一完成：识别高/极高易发流域 ' + stageSummary.highCount + ' 个',
      type: 'success',
      duration: 3000,
    })
    $emit('openLayers', {
      gbmUpload: true,
      uploadResp: { files: gbmUploadBatch.savedFiles },
      processResp: resp.data,
    })
  } catch (err) {
    const detail = err?.response?.data ?? err?.message ?? '网络或服务错误'
    ElMessage.closeAll()
    ElMessage({
      message:
        '后端处理失败：' +
        (typeof detail === 'string'
          ? detail
          : JSON.stringify(detail)
        ).slice(0, 200),
      type: 'error',
    })
    console.error('调用 Spring Boot 处理 shp 失败', err)
  } finally {
    resetGbmUploadBatch()
    clearGbmUpload()
    gbmSubmitting.value = false
  }
}

// el-upload 错误回调
const handleUploadErrorGBM = (err, file, fileList) => {
  if (!gbmUploadBatch.active) return
  resetGbmUploadBatch()
  ElMessage.closeAll()
  ElMessage({
    message: '上传失败：' + (err?.message || '网络或后端错误'),
    type: 'error',
  })
  console.error('GBM upload error:', err)
  clearGbmUpload()
  gbmSubmitting.value = false
}

const inverseVLoading = ref(false)
const submit_inverseV = async () => {
  try {
    if (!selectedDisplFile.value) {
      ElMessage({ message: '请先选择位移文件', type: 'warning' })
      return
    }
    inverseVLoading.value = true
    ElMessage({
      message: '计算中：正在解析位移数据并预测失稳时间，请稍候...',
      type: 'info',
      duration: 0,
    })

    const formData = new FormData()
    formData.append('file', selectedDisplFile.value)
    const uploadResponse = await axios.post('/node/displ', formData, {
      timeout: 300000,
    })
    const uploadedFileIdValue = uploadResponse.data?.fileId
    const params = { form_inverseV }
    if (uploadedFileIdValue) params.fileId = uploadedFileIdValue
    // await new Promise(resolve => setTimeout(resolve, 1000)) // 等待1秒
    const response = await axios.get('/node/displ_file', { params })
    console.log('执行结果:', response.data.rt_json)
    // console.log('执行结果:', response.data)
    // console.log('执行结果:', response.data.fileProcessing.rt_json.rt)

    const forecast = response.data.fileProcessing.rt_json
    const rt = forecast.rt
    const time = forecast.time || forecast.check_time
    const status = forecast.status
    const databaseOperation = response.data.databaseOperation
    const pointId = response.data.databaseOperation.pointId
    const lon = response.data.databaseOperation.coordinates.longitude
    const lat = response.data.databaseOperation.coordinates.latitude
    const params_return = { pointId, lon, lat, rt, time, status }
    // console.log(databaseOperation)
    // console.log(lon, lat)
    // if (rt < 24) {
    //   console.log("红色警报！")
    // } else if (rt >= 24 && rt < 48) {
    //   console.log("橙色警报！")
    // }
    // else if (rt >= 48 && rt < 72) {
    //   console.log("黄色警报!")
    // } else if (rt >= 72 && rt < 96) {
    //   console.log("蓝色警报！")
    // } else {
    //   console.log("未有险情！")
    // }
    $emit('forecast', params_return)
    ElMessage.closeAll()
    ElMessage({ message: '计算完成，已在地图标记预警点', type: 'success', duration: 2500 })
  } catch (error) {
    console.error('位移预警计算失败:', error.response?.data || error.message)
    ElMessage.closeAll()
    ElMessage({
      message: error.response?.data?.message || '位移预警计算失败',
      type: 'error',
    })
  } finally {
    inverseVLoading.value = false
    dialog_inverseV.value = false
  }
}

const triggerUploadSeismic = () => {
  // 打开文件选择
  uploadRefSeismic.value?.$el.querySelector('input[type=file]').click()
}

const handleFileChangeSeismic = (uploadFile, uploadFiles) => {
  // uploadFiles 是所有选中的文件
  fileSeismic.value = uploadFiles.map(f => f.raw || f)
  fileNameSeismic.value = uploadFiles.map(f => f.name).join(', ')
}

const submitSeismic = async () => {
  if (!fileSeismic.value || fileSeismic.value.length === 0) {
    ElMessage({
      message: '请先选择要上传的 shapefile 相关文件',
      type: 'warning',
    })
    return
  }
  dialogVisibleSeismic.value = false
  ElMessage({
    message: '正在上传数据并启动计算，算法约需 1~5 分钟（大文件更久），请勿关闭页面...',
    type: 'info',
    duration: 0,
  })
  try {
    uploadRefSeismic.value?.submit()
  } catch (err) {
    ElMessage.closeAll()
    ElMessage({ message: '上传失败：' + (err.message || err), type: 'error' })
  }
}
// el-upload 成功回调
const handleUploadSuccessSeismic = async (response, file, fileList) => {
  ElMessage.closeAll()
  if (response?.code !== 200) {
    ElMessage({
      message: '上传失败：' + (response?.message || '未知错误'),
      type: 'error',
    })
    return
  }

  ElMessage({
    message: '计算中（请稍候，页面不要刷新）...',
    type: 'info',
    duration: 0,
  })
  // console.log('Seismic upload success resp:', response)

  const savedFile = response.file // 单文件
  // console.log(savedFile)
  // console.log(file, fileList)
  try {
    const resp = await modelService.postSeismic(savedFile, formSeismic)

    ElMessage.closeAll()
    ElMessage({ message: '后端处理完成，正在加载结果', type: 'success' })

    // 不在子组件直接操作 Cesium，改为发事件给父组件由父组件渲染
    const detected = resp?.detected || false
    const echarts_data = JSON.parse(resp.echarts_data)
    // const data = await resp.json() // 将响应转换为 JSON
    // 使用前端输入的经纬度，而不是后端返回的
    const payload = {
      detected,
      lon: Number(formSeismic.longitude) || 97.5,
      lat: Number(formSeismic.latitude) || 31.0,
      info: resp,
      echarts_data,
    }
    // 发出事件，父组件监听 seismicResult
    $emit('seismicResult', payload)

    // 如果需要保留弹幕或内部状态，可在这里处理
    if (detected) {
      showBarrage.value = true
      setTimeout(() => {
        showBarrage.value = false
      }, 5000)
    }
  } catch (err) {
    ElMessage.closeAll()
    const isTimeout = String(err?.message || '').toLowerCase().includes('timeout')
    ElMessage({
      message: isTimeout
        ? '等待后端超时：算法可能仍在运行，请稍后重试或换更小的数据文件'
        : '后端处理失败：' + (err?.message || '网络或服务错误'),
      type: 'error',
      duration: 8000,
    })
    console.error('调用后端处理 excel 失败', err)
  } finally {
    fileSeismic.value = []
    fileNameSeismic.value = ''
    uploadRefSeismic.value?.clearFiles()
  }
}

const handleUploadErrorSeismic = (err, file, fileList) => {
  ElMessage.closeAll()
  ElMessage({ message: '上传失败', type: 'error' })
  console.error('Seismic upload error:', err)
  fileSeismic.value = null
  fileNameSeismic.value = ''
  uploadRefSeismic.value?.clearFiles()
}

// ============ [新增] 重新打开输入弹窗时自动重置表单，避免残留上一次提交的数据 ============
// 说明：只在弹窗打开瞬间执行；若该模型正在计算中（loading/running）则跳过，不打断运行中的任务。
// 如需关闭该行为：删除对应 <el-dialog> 上的 @open 绑定即可（函数可保留）。

// 风险源定量识别与表征模型（TRIGRS）
const resetTrigrsInputs = () => {
  Object.assign(form, {
    name: '',
    color: 'dangerLevel',
    time: [],
    rsl: '1.0e-6',
    depth: '3.0',
    zmax: '2.4',
    diffus: '1.32e-03',
    ksat: '1.32e-05',
  })
}

// 冰川泥石流易发性预测模型（LightGBM）
const resetGbmInputs = () => {
  Object.assign(form_BGM, {
    aspect: '150',
    curvature: '0.002',
    fault_distance: '30000',
    ndvi: '0.001',
    rainfall: '700',
    relief_amplitude: '250',
  })
  fileNameGBM.value = ''
  fileGBM.value = null
  uploadRefGBM.value?.clearFiles?.()
}

// ========== 冰川泥石流灾害链风险源判识模型 ==========
const currentGullyDamThreshold = () =>
  gullyDamThresholdMode.value === 'custom'
    ? Number(gullyDamCustomThreshold.value)
    : Number(gullyDamThresholdMode.value)

const triggerUploadRiskBasin = () => {
  uploadRefRiskBasin.value?.$el?.querySelector('input[type=file]')?.click()
}

const handleFileChangeRiskBasin = (uploadFile, uploadFiles) => {
  const files = uploadFiles.map(item => item.raw || item)
  fileRiskBasin.value = files
  const names = files.map(item => item.name).join(', ')
  fileNameRiskBasin.value = files.length > 1 ? `${names}（共${files.length}个）` : names
}

const clearRiskBasinUpload = () => {
  fileRiskBasin.value = []
  fileNameRiskBasin.value = ''
  uploadRefRiskBasin.value?.clearFiles?.()
}

const triggerUploadGullyDam = () => {
  uploadRefGullyDam.value?.$el.querySelector('input[type=file]').click()
}

const handleFileChangeGullyDam = (uploadFile, uploadFiles) => {
  const files = uploadFiles.map(item => item.raw || item)
  fileGullyDam.value = files
  const names = files.map(item => item.name).join(', ')
  fileNameGullyDam.value = files.length > 1 ? `${names}（共${files.length}个）` : names
}

const resetGullyDamInputs = () => {
  fileNameGullyDam.value = ''
  fileGullyDam.value = []
  gullyDamThresholdMode.value = '-8.572'
  gullyDamCustomThreshold.value = -8.572
  gullyDamDefaultGammaB.value = 2.1
  gullyDamDefaultGammaM.value = 1.0
  Object.assign(gullyDamScenario, {
    defaultCrs: 'EPSG:32646',
    temperature: '5.0',
    faultDistance: '30000',
    glacierRatio: '15',
    precipitation: '700',
    riverDistance: '500',
    slopeAspect: '180',
    curvature: '0.002',
    ndvi: '0.001',
    relief: '250',
    sourceGrades: ['极高', '高'],
    subBasinMinArea: '0.5',
    gullyMinLength: '1000',
    confluenceSnap: '60',
    topologyCheck: true,
    flowAngleSource: 'attribute',
    defaultTheta: '45',
    mainUnitFlow: '120',
    tributaryUnitFlow: '20',
    matrixIWeight: '1.0',
    matrixIIWeight: '0.8',
    matrixIIIWeight: '0.5',
  })
  uploadRefGullyDam.value?.clearFiles?.()
}

const submitGullyDam = async () => {
  if (gullyDamSubmitting.value) return
  const files = Array.isArray(fileGullyDam.value) ? fileGullyDam.value : []
  const hasZip = files.some(file => /\.zip$/i.test(file?.name || ''))
  if (!hasZip && !files.some(file => /\.shp$/i.test(file?.name || ''))) {
    ElMessage.warning('请选择 .shp 及配套 .dbf/.shx/.prj/.cpg 文件，或上传完整 ZIP')
    return
  }
  if (!hasZip && !files.some(file => /\.dbf$/i.test(file?.name || ''))) {
    ElMessage.error('缺少 .dbf 属性表：仅上传 .shp 只能读取几何，无法取得堵江计算参数')
    return
  }
  const threshold = currentGullyDamThreshold()
  if (!Number.isFinite(threshold)) {
    ElMessage.warning('请输入有效的 CF 阈值')
    return
  }
  gullyDamSubmitting.value = true
  ElMessage({ message: '正在上传并计算堵江结果...', type: 'info', duration: 0 })
  try {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file, file.name))
    formData.append('cfThreshold', String(threshold))
    formData.append('gammaB', String(gullyDamDefaultGammaB.value))
    formData.append('gammaM', String(gullyDamDefaultGammaM.value))
    formData.append('basinALevels', JSON.stringify(basinALevelMap(riskChainStage1Result.value)))
    const response = await modelService.runGullyDamming(formData)
    const data = response?.data || response || {}
    if (data.status && data.status !== 'ok') throw new Error(data.message || '后端计算失败')
    const geojson = typeof data.geojson === 'string' ? JSON.parse(data.geojson) : data.geojson
    if (!geojson?.features?.length) throw new Error('后端未返回有效 GeoJSON')
    const summary = data.summary || {}
    riskChainStage2RawGeojson.value = geojson
    riskChainStage2Summary.value = summary
    const applied = applyRiskChainStage2Filter(geojson, summary)
    ElMessage.closeAll()
    if (applied) {
      const scope = riskChainSelectedBasinCode.value
        ? `父流域 ${riskChainSelectedBasinCode.value}`
        : '全部高/极高易发流域'
      const scopedSummary = riskChainStage2Result.value.summary || {}
      ElMessage.success(
        `阶段二完成：${scope}匹配 ${riskChainStage2Result.value.matchedCount}/${riskChainStage2Result.value.totalCount} 条沟谷，` +
          `${scopedSummary.computed || 0} 条参与计算，${scopedSummary.dam || 0} 条可能堵江`,
      )
    }
  } catch (error) {
    ElMessage.closeAll()
    const detail = error?.response?.data?.message || error?.message || error
    ElMessage.error('堵江计算失败：' + detail)
    console.error('冰川泥石流灾害链风险源判识模型失败:', error)
  } finally {
    gullyDamSubmitting.value = false
  }
}
const uploadRiskBasinFiles = async files => {
  const formData = new FormData()
  files.forEach(file => formData.append('file', file, file.name))
  formData.append('name', formGBM.name || '')
  formData.append('targetFolder', formGBM.targetFolder || '')
  const response = await axios.post('/node/upload_shp', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  })
  const data = response?.data || {}
  if (data.code !== 200) throw new Error(data.message || '流域 SHP 上传失败')
  const savedFiles = Array.isArray(data.files) ? data.files : []
  if (!savedFiles.some(file => /\.shp$/i.test(file?.savedPath || ''))) {
    throw new Error('流域 SHP 上传后未取得 .shp 路径')
  }
  return savedFiles
}

const submitRiskChainAll = async () => {
  if (riskChainRunning.value) return
  const basinFiles = Array.isArray(fileRiskBasin.value) ? fileRiskBasin.value : []
  const gullyFiles = Array.isArray(fileGullyDam.value) ? fileGullyDam.value : []
  if (!basinFiles.some(file => /\.shp$/i.test(file?.name || ''))) {
    ElMessage.warning('请上传易发性流域 SHP')
    return
  }
  if (!basinFiles.some(file => /\.dbf$/i.test(file?.name || ''))) {
    ElMessage.error('流域 SHP 缺少 .dbf 属性表')
    return
  }
  const gullyHasZip = gullyFiles.some(file => /\.zip$/i.test(file?.name || ''))
  if (!gullyHasZip && !gullyFiles.some(file => /\.shp$/i.test(file?.name || ''))) {
    ElMessage.warning('请上传细化沟谷 SHP')
    return
  }
  if (!gullyHasZip && !gullyFiles.some(file => /\.dbf$/i.test(file?.name || ''))) {
    ElMessage.error('沟谷 SHP 缺少 .dbf 属性表')
    return
  }
  const threshold = currentGullyDamThreshold()
  if (!Number.isFinite(threshold)) {
    ElMessage.warning('请输入有效的 CF 阈值')
    return
  }

  riskChainRunning.value = true
  riskChainSelectedBasinCode.value = ''
  riskChainStage2RawGeojson.value = null
  riskChainStage2Summary.value = null
  riskChainStage2Result.value = null
  riskChainStage2Geojson.value = null
  try {
    ElMessage.closeAll()
    riskChainStep.value = '1/4 上传易发性流域数据'
    const savedFiles = await uploadRiskBasinFiles(basinFiles)
    const shpEntry = savedFiles.find(file => /\.shp$/i.test(file?.savedPath || ''))
    if (!shpEntry) throw new Error('未取得易发性流域 .shp')

    riskChainStep.value = '2/4 运行流域易发性评估'
    const basinResponse = await modelService.postGBM([shpEntry], form_BGM)
    const basinData = basinResponse?.data || {}
    const stageSummary = summarizeSusceptibilityGeoJson(basinData.geojson)
    stageSummary.breaks = Array.isArray(basinData.breaks) ? basinData.breaks : []
    stageSummary.geojson = basinData.geojson || null
    riskChainStage1Result.value = stageSummary
    $emit('openLayers', {
      gbmUpload: true,
      uploadResp: { files: savedFiles },
      processResp: basinData,
    })

    riskChainStep.value = '3/4 运行沟谷 CF 判据'
    const gullyForm = new FormData()
    gullyFiles.forEach(file => gullyForm.append('files', file, file.name))
    gullyForm.append('cfThreshold', String(threshold))
    gullyForm.append('gammaB', String(gullyDamDefaultGammaB.value))
    gullyForm.append('gammaM', String(gullyDamDefaultGammaM.value))
    gullyForm.append('basinALevels', JSON.stringify(basinALevelMap(stageSummary)))
    const gullyResponse = await modelService.runGullyDamming(gullyForm)
    const gullyData = gullyResponse?.data || gullyResponse || {}
    if (gullyData.status && gullyData.status !== 'ok') {
      throw new Error(gullyData.message || '沟谷堵江计算失败')
    }
    const geojson = typeof gullyData.geojson === 'string'
      ? JSON.parse(gullyData.geojson)
      : gullyData.geojson
    if (!geojson?.features?.length) throw new Error('沟谷模型未返回有效 GeoJSON')

    riskChainStep.value = '4/4 建立流域—沟谷链式结果'
    const summary = gullyData.summary || {}
    riskChainStage2RawGeojson.value = geojson
    riskChainStage2Summary.value = summary
    const applied = applyRiskChainStage2Filter(geojson, summary, true, false)
    riskChainStage.value = 2
    const scopedSummary = riskChainStage2Result.value?.summary || {}
    emitter.emit('risk-chain:show-results', {
      basinGeojson: basinData.geojson,
      basinFiles: savedFiles,
      gullyGeojson: applied ? riskChainStage2Geojson.value : null,
      gullySummary: applied ? scopedSummary : null,
      preserveSuscUnderlay: Boolean(riskChainSelectedBasinCode.value),
    })
    if (!applied) return
    ElMessage.success(
      `链式分析完成：${stageSummary.highCount} 个高/极高流域，` +
        `${riskChainStage2Result.value.matchedCount} 条关联沟谷，${scopedSummary.dam || 0} 条可能堵江`,
    )
  } catch (error) {
    const detail = error?.response?.data?.message || error?.response?.data || error?.message || error
    ElMessage.error('链式分析失败：' + (typeof detail === 'string' ? detail : JSON.stringify(detail)))
    console.error('链式分析失败:', error)
  } finally {
    riskChainRunning.value = false
    riskChainStep.value = ''
  }
}

// 冰岩崩动力学模型（Pro）
// 冰岩崩动力学模型：历史模拟记录（静态目录里的历次运行结果）
const proHistoryVisible = ref(false)
const proHistoryLoading = ref(false)
const proHistoryItems = ref([])
const proSimName = ref('')

/** 历史记录的工况描述：地形调控 / 物源削薄比例 / 基准工况 */
const proHistoryCondition = item => {
  const parts = []
  if (item && item.terrainEdited) parts.push('地形调控')
  const scale = item && item.depthScale != null ? Number(item.depthScale) : NaN
  if (Number.isFinite(scale) && scale < 1) {
    parts.push('物源 ' + Math.round(scale * 100) + '%')
  }
  if (!parts.length) parts.push('基准工况')
  return parts.join(' + ')
}

/** 该记录是否可回放：需要帧文件 + 网格尺寸 + 中心经纬度（老任务可能缺少坐标） */
const proHistoryPlayable = item => {
  const meta = (item && item.result && item.result.meta) || {}
  const lon = meta.centerLon
  const lat = meta.centerLat
  return (
    Number(item && item.frameCount) > 0 &&
    Number(meta.ncols) > 0 &&
    Number(meta.nrows) > 0 &&
    Number(meta.cellsize) > 0 &&
    lon != null &&
    lat != null &&
    Number.isFinite(Number(lon)) &&
    Number.isFinite(Number(lat))
  )
}

/** 打开历史记录列表（后端扫描 nginx 静态目录下的 pro 输出） */
const openProHistory = async () => {
  proHistoryVisible.value = true
  proHistoryLoading.value = true
  try {
    const resp = await modelService.getProHistory({ limit: 50, summary: true })
    proHistoryItems.value = Array.isArray(resp && resp.items) ? resp.items : []
  } catch (e) {
    proHistoryItems.value = []
    ElMessage({ message: '历史记录读取失败: ' + (e?.message || e), type: 'error' })
  } finally {
    proHistoryLoading.value = false
  }
}

/** 加载某条历史记录：按需读取完整渲染元数据后复用实时计算的渲染链路（proLayers） */
const loadProHistory = async item => {
  if (!proHistoryPlayable(item)) {
    ElMessage({
      message: '该记录缺少网格坐标信息，无法在三维场景中回放',
      type: 'warning',
    })
    return
  }
  const detail = await fetchHistoryDetail(item, jobId => modelService.getProHistoryDetail(jobId))
  if (!detail) return
  proHistoryVisible.value = false
  dialog_avainit.value = false
  $emit('proLayers', { result: { status: 'ok', ...(detail.result || {}) } })
  ElMessage({
    message: '已加载 ' + (detail.createdAtText || item.createdAtText || detail.jobId) + ' 的模拟结果',
    type: 'success',
    duration: 2500,
  })
}

const resetFloodProInputs = () => {
  if (floodRunning.value) return
  proSimName.value = ''
  proInputSource.value = 'files'
  proAvainitJobId.value = ''
  proAvainitSourceItem.value = null
  proAvainitLabel.value = ''
  proAvainitDemFile.value = null
  proAvainitDemName.value = ''
  avainitCesiumFill.value = true
  avainitDownstreamExtensionM.value = '12000'
  avainitMaxDomainCells.value = '150000'
  avainitCesiumProgress.value = null
  Object.assign(form2, {
    bed: '0.05',
    nn: '0.0125',
    dx: '30',
    dy: '30',
    rous: '2700',
    rouf: '1000',
    interval: '10',
    Tmax: '200',
    depthScale: '100',
    field: 'solid',
  })
  new Set([...Object.keys(proFiles), ...Object.keys(proFileNames)]).forEach(key => {
    delete proFiles[key]
    delete proFileNames[key]
  })
  proAnchorLon.value = '95.0020'
  proAnchorLat.value = '30.2354'
  proSourceCrs.value = 'EPSG:32646'
  Object.values(proUploadRefs).forEach(refItem => refItem?.clearFiles?.())
}

// 冰岩崩动力学模型（测试，界面已隐藏）
const resetFloodTestInputs = () => {
  Object.assign(form2Test, {
    bed: '24',
    nn: '0.0125',
    dx: '20',
    dy: '20',
    rous: '2700',
    rouf: '1000',
    interval: '10',
    Tmax: '100',
  })
  renderMethod.value = 'debrisflow'
}

// 冰岩崩起动模型（默认 / 反演 / 楔形三种模式共用弹窗）
const resetAvainitInputs = () => {
  if (floodRunning.value || avainitChainRunning.value) return
  resetFloodProInputs()
  avainitChainRunning.value = false
  if (!avainitKeepPolygonOnOpen) {
    avainitPolygon.value = []
    avainitTerrainInfo.value = null
  }
  avainitKeepPolygonOnOpen = false
  avainitDrawing.value = false
  avainitDemFile.value = null
  avainitDemName.value = ''
  avainitCesiumFill.value = true
  avainitDownstreamExtensionM.value = '12000'
  avainitMaxDomainCells.value = '150000'
  avainitCesiumProgress.value = null
  avainitDemUploadRef.value?.clearFiles?.()
  avainitSourceRatio.value = '100'
  Object.assign(form_avainit, {
    slope_angle: '60',
    slide_angle: '15',
    cohesion: '15',
    friction_angle: '20',
    rock_density: '20',
    permeability: '0.0001',
    ice_thickness: '4',
    fissure_height: '10',
    melt_duration: '240',
    slide_length: '20',
    rock_bridge_length: '5',
    plane_normal_depth: '1',
  })
  Object.assign(form_bedding_inverted, {
    melt_duration: '240',
    slope_angle: '30',
    inverse_angle: '70',
    ice_thickness: '5',
    slope_height: '10',
    bedding_space: '20',
    rock_bridge_length: '5',
    plane_normal_depth: '1',
    fracture_tensile_strength: '20',
    rock_tensile_strength: '15',
    rock_density: '20',
    permeability: '0.0001',
  })
  Object.assign(form_bedding_wedget, {
    slope_angle: '55',
    normal_vector: '1,1,1',
    cohesion: '15',
    friction_angle: '20',
    rock_density: '20',
    permeability: '0.0001',
    ice_thickness: '5',
    slope_height: '10',
    square: '200',
    fracture: '0.5',
    rock_bridge_length: '5',
    melt_duration: '240',
  })
  form_avainit_location.longitude = '95.0020'
  form_avainit_location.latitude = '30.2354'
  radio_avainit.value = 1
}

// 堵江溃决灾害链模型（静态示例帧渲染）
const kuijueLoading = ref(false)
const kuijueDemFile = ref(null)
const kuijueDemName = ref('')
const kuijueDemUploadRef = ref(null)
let kuijueKeepAllOnOpen = false
const formKuijue = reactive({
  breach_lon: '',
  breach_lat: '',
  // 隐藏参数保留默认值，保持与后端 kuijue_start 接口兼容
  total_volume: '1000000',
  initial_depth: '0',
  manning: '0.035',
  grid_resolution: '10',
  duration: '3600',
  inflow_discharge: '800',
  sediment_fraction: '25',
  dam_permeability: '0.0008',
  breach_width: '30',
  breach_erosion_rate: '0.6',
  channel_slope: '0.012',
  peak_discharge: '2500',
})
const resetKuijueInputs = () => {
  if (kuijueKeepAllOnOpen) {
    kuijueKeepAllOnOpen = false
    return
  }
  Object.assign(formKuijue, {
    breach_lon: '',
    breach_lat: '',
    total_volume: '1000000',
    initial_depth: '0',
    manning: '0.035',
    grid_resolution: '10',
    duration: '3600',
    inflow_discharge: '800',
    sediment_fraction: '25',
    dam_permeability: '0.0008',
    breach_width: '30',
    breach_erosion_rate: '0.6',
    channel_slope: '0.012',
    peak_discharge: '2500',
  })
  kuijueDemFile.value = null
  kuijueDemName.value = ''
  kuijueDemUploadRef.value?.clearFiles?.()
}
const handleChainSimulationDialogOpen = () => {
  if (kuijueKeepAllOnOpen) {
    kuijueKeepAllOnOpen = false
    simulationMode.value = 'kuijue'
    return
  }
  simulationMode.value = 'glacier'
  resetAlphaInputs()
  resetKuijueInputs()
}
const handleKuijueDem = uploadFile => {
  const f = uploadFile?.raw || uploadFile
  const name = String(f?.name || '')
  if (f && !/\.tiff?$/i.test(name)) {
    ElMessage({ message: 'DEM 仅支持 .tif / .tiff 文件', type: 'warning' })
    kuijueDemFile.value = null
    kuijueDemName.value = ''
    queueMicrotask(() => kuijueDemUploadRef.value?.clearFiles?.())
    return
  }
  kuijueDemFile.value = f || null
  kuijueDemName.value = name
  queueMicrotask(() => kuijueDemUploadRef.value?.clearFiles?.())
}
const triggerKuijueDem = () => {
  const el = kuijueDemUploadRef.value?.$el?.querySelector?.('input[type=file]')
  if (!el) return
  el.value = ''
  el.click()
}
const startKuijueBreachPick = () => {
  kuijueKeepAllOnOpen = true
  simulationMode.value = 'kuijue'
  dialogAlpha.value = false
  $emit('breachPointPickStart')
}
const onKuijueBreachPicked = (lon, lat) => {
  kuijueKeepAllOnOpen = true
  simulationMode.value = 'kuijue'
  formKuijue.breach_lon = Number(lon).toFixed(6)
  formKuijue.breach_lat = Number(lat).toFixed(6)
  dialogAlpha.value = true
}
const onKuijueBreachPickCancelled = () => {
  kuijueKeepAllOnOpen = true
  simulationMode.value = 'kuijue'
  dialogAlpha.value = true
}
onMounted(() => {
  emitter.on('risk-chain:open-basin-scenario', openBasinScenarioEditor)
  emitter.on('risk-chain:open-gully-scenario', openGullyScenarioEditor)
  emitter.on('risk-chain:open-child-gullies', enterRiskChainStage2FromBasin)
  emitter.on('risk-chain:focus-parent-basin', focusRiskChainParentBasin)
})

onBeforeUnmount(() => {
  emitter.off('risk-chain:open-basin-scenario', openBasinScenarioEditor)
  emitter.off('risk-chain:open-gully-scenario', openGullyScenarioEditor)
  emitter.off('risk-chain:open-child-gullies', enterRiskChainStage2FromBasin)
  emitter.off('risk-chain:focus-parent-basin', focusRiskChainParentBasin)
})

defineExpose({
  onTerrainPolygonDrawn,
  onTerrainDrawCancelled,
  onAvainitPolygonDrawn,
  enterRiskChainStage2FromBasin,
  resetRiskChainState,
  openBasinScenarioEditor,
  openGullyScenarioEditor,
  onAvainitDrawCancelled,
  onKuijueBreachPicked,
  onKuijueBreachPickCancelled,
})
const submitKuijue = async () => {
  if (kuijueLoading.value) return
  if (!kuijueDemFile.value) {
    ElMessage({ message: '请上传地形高程数据 DEM', type: 'warning' })
    return
  }
  if (!formKuijue.breach_lon || !formKuijue.breach_lat) {
    ElMessage({ message: '请在地图上选取溃口位置', type: 'warning' })
    return
  }
  const totalVolume = Number(formKuijue.total_volume)
  const initialDepth = Number(formKuijue.initial_depth)
  const manning = Number(formKuijue.manning)
  const gridResolution = Number(formKuijue.grid_resolution)
  const duration = Number(formKuijue.duration)
  if (!(totalVolume > 0)) {
    ElMessage({ message: '溃决洪水总水量必须大于 0', type: 'warning' })
    return
  }
  if (!(initialDepth >= 0) || !(manning > 0) || !(gridResolution > 0) || !(duration > 0)) {
    ElMessage({ message: '请检查初始水深、曼宁糙率、网格分辨率和模拟总时长', type: 'warning' })
    return
  }
  kuijueLoading.value = true
  try {
    const fd = new FormData()
    Object.entries(formKuijue).forEach(([key, value]) => fd.append(key, String(value)))
    fd.append('dem', kuijueDemFile.value, kuijueDemFile.value.name || 'dem.tif')
    const result = await modelService.runKuijue(fd)
    if (!result || result.status !== 'ok') {
      throw new Error(result?.message || '堵江溃决灾害链模型启动失败')
    }
    dialogAlpha.value = false
    $emit('kuijueLayers', {
      label: '堵江溃决灾害链模型',
      result: buildDynamicsRenderResult(result),
    })
    ElMessage({ message: '堵江溃决灾害链模型开始渲染', type: 'success', duration: 2500 })
  } catch (error) {
    const detail = error?.response?.data || error?.message || error
    ElMessage({ message: '堵江溃决灾害链模型启动失败: ' + String(detail), type: 'error', duration: 6000 })
  } finally {
    kuijueLoading.value = false
  }
}
// 泥石流启动物源计算模型（SDP）
const resetSdpInputs = () => {
  if (sdpLoading.value) return
  formSDP.ice_content = '0.2'
  sdpSimName.value = ''
  fileNameRain.value = ''
  fileNameTemp.value = ''
  fileNameOutput.value = ''
  fileRainPath.value = ''
  fileTempPath.value = ''
  fileOutputPath.value = ''
  uploadRainRef.value?.clearFiles?.()
  uploadTempRef.value?.clearFiles?.()
  uploadOutputRef.value?.clearFiles?.()
}

// 全域风险分析
const resetQuanYuInputs = () => {
  if (quanYuLoading.value) return
  new Set([...Object.keys(quanYuFiles), ...Object.keys(quanYuFileNames)]).forEach(key => {
    delete quanYuFiles[key]
    delete quanYuFileNames[key]
  })
  Object.values(uploadRefsQuanYu).forEach(refItem => refItem?.clearFiles?.())
}

// 冰岩崩坡体位移监测预警（测试版）
const resetInverseVInputs = () => {
  Object.assign(form_inverseV, {
    name: '',
    longitude: '',
    latitude: '',
    file: '',
  })
  fileName_inverseV.value = ''
  selectedDisplFile.value = null
  uploadRef.value?.clearFiles?.()
}

// 冰川泥石流监测预警模型（机器学习 / 深度学习共用弹窗）
const resetSeismicInputs = () => {
  if (dlLoading.value) return
  Object.assign(formSeismic, {
    threshold: 2.5,
    short_window: 30,
    long_window: 240,
    segment_duration: 10,
    total_duration: 60,
    sampling_rate: 100,
    longitude: 97.5,
    latitude: 31.0,
  })
  Object.assign(formSeismicDL, {
    voltageColumn: 'Voltage_mV',
    longitude: '97.5',
    latitude: '31.0',
  })
  fileNameSeismic.value = ''
  fileNameSeismicDL.value = ''
  fileSeismic.value = null
  fileSeismicDL.value = null
  seismicModelType.value = 'ml'
  uploadRefSeismic.value?.clearFiles?.()
  uploadRefSeismicDL.value?.clearFiles?.()
}
</script>
<style lang="scss" scoped>
/* 模型集数据卡片的勾选弹窗：弹窗节点挂在 body 上，样式需用 :global 才能命中 */
:global(.data-layer-popover.el-popover.el-popper) {
  background: linear-gradient(180deg, rgba(7, 28, 56, 0.97), rgba(4, 16, 34, 0.97));
  border: 1px solid rgba(56, 225, 255, 0.55);
  box-shadow: 0 0 18px rgba(56, 225, 255, 0.25);
  border-radius: 6px;
  padding: 10px 12px;
  color: #eaf6ff;
}

:global(.data-layer-popover.el-popper .el-popper__arrow::before) {
  background: rgba(7, 28, 56, 0.97);
  border: 1px solid rgba(56, 225, 255, 0.55);
}

:global(.data-layer-popover .el-checkbox) {
  display: flex;
  align-items: center;
  height: 26px;
  margin-right: 0;
}

:global(.data-layer-popover .el-checkbox__label) {
  color: #dbeaf7;
  font-size: 13px;
}

:global(.data-layer-popover .el-checkbox__inner) {
  background-color: transparent;
  border-color: rgba(56, 225, 255, 0.65);
}

:global(.data-layer-popover .el-checkbox__input.is-checked .el-checkbox__inner),
:global(.data-layer-popover .el-checkbox__input.is-indeterminate .el-checkbox__inner) {
  background-color: #1e88e5;
  border-color: #38e1ff;
}

:global(.data-layer-popover .el-checkbox__input.is-checked .el-checkbox__inner::after) {
  border-color: #ffffff;
}

:global(.data-layer-popover .el-checkbox__input.is-checked + .el-checkbox__label) {
  color: #38e1ff;
}

:global(.data-layer-popover .el-select__wrapper) {
  background-color: rgba(255, 255, 255, 0.06);
  box-shadow: none;
  border: 1px solid rgba(56, 225, 255, 0.35);
}

:global(.data-layer-popover .el-select__selected-item),
:global(.data-layer-popover .el-select__placeholder) {
  color: #eaf6ff;
}

/* 模型集里的静态数据卡片（勾选UI） */
.data-layer-count {
  margin-left: 6px;
  color: #38e1ff;
  font-size: 12px;
}
.data-layer-panel {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.data-layer-panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  color: #38e1ff;
  font-size: 14px;
}
.data-layer-panel-actions a {
  margin-left: 10px;
  font-size: 12px;
  color: #38e1ff;
  text-decoration: none;
}

.data-layer-panel-actions a:hover {
  color: #8ceaff;
}
.data-layer-panel-hint {
  margin: 2px 0 4px;
  font-size: 12px;
  line-height: 16px;
  color: #9fc6e6;
}
:global(.data-layer-popover .data-layer-tree) {
  max-height: 455px;
  overflow: auto;
  padding-right: 4px;
  --el-tree-node-content-height: 27px;
  --el-tree-text-color: #dceeff;
  background: transparent;
}
:global(.data-layer-popover .data-layer-tree .el-tree-node__content) {
  border-radius: 5px;
}
:global(.data-layer-popover .data-layer-tree .el-tree-node__content:hover) {
  background: rgba(41, 119, 181, 0.22);
}
:global(.data-layer-popover .data-layer-tree .el-tree-node__label) {
  color: #dceeff;
  font-size: 13px;
}
:global(.data-layer-popover .data-layer-tree .el-tree-node.is-current > .el-tree-node__content) {
  background: transparent;
}
.data-layer-time {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 6px;
  font-size: 12px;
  color: #9fc6e6;
}

:deep(.el-button.is-plain) {
  --el-fill-color-blank: transparent;
  --el-border-color: transparent;
  --el-button-hover-border-color: transparent;
  --el-button-text-color: white; //
  --el-font-family:
    'Source Han Sans', 'Trebuchet MS', 'Lucida Sans Unicode', 'Lucida Grande',
    'Lucida Sans', Arial, sans-serif;
  font-size: 15px;
  padding: 0;
  /* 模型条目变多：压缩按钮高度，让左侧面板装下全部分类（超出可滚动） */
  height: 28px;
  line-height: 28px;
  // --el-color-primary: transparent;
}

:deep(.el-checkbox) {
  margin-right: 10px;
}

:deep(.el-checkbox__label) {
  padding-left: 2px;
}

.left {
  position: absolute;
  // max-height: 850px;
  top: 62px;
  left: 10px;
  background: url('../assets/img/left_theme_3.png');
  background-size: cover;
  width: 400px;
  height: 819px;
}

.name {
  position: absolute;
  top: 45px;
  left: 15px;
  writing-mode: vertical-rl;
  /* 将文字竖向排列，从上到下 */
  // text-orientation: upright; /* 旋转文字，使其从下到上显示 */
  // white-space: nowrap; /* 防止文字换行 */
  letter-spacing: 2px;
  color: rgba(255, 255, 255, 1);
  font-size: 18px;
  // transform: rotate(0deg); /* 旋转文字，使其从下到上显示 */
}

.left .total_theme {
  position: absolute;
  top: 50px;
  left: 60px;
  /* 模型/数据卡片变多：内容超出时面板内滚动，不再溢出背景边框 */
  max-height: 745px;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 6px;
}

.left .total_theme::-webkit-scrollbar {
  width: 6px;
}

.left .total_theme::-webkit-scrollbar-thumb {
  background: rgba(56, 225, 255, 0.45);
  border-radius: 3px;
}

.left .total_theme::-webkit-scrollbar-thumb:hover {
  background: rgba(56, 225, 255, 0.75);
}

.left .total_theme::-webkit-scrollbar-track {
  background: transparent;
}

.left .total_theme .theme {
  margin: 10px 0;
}

.theme .title {
  width: 300px;
  text-align: left;
  padding-left: 10px;
  line-height: 32px;
  font-weight: 500;
  letter-spacing: 1px;
  color: rgba(255, 255, 255, 1);
  font-size: 20px;
  // background: url(../assets/img/left_theme_1.png);
}

.theme.theme--chain-simulation-order {
  display: flex;
  flex-direction: column;
}

.theme--chain-simulation-order > .title {
  order: 1;
}

.theme--chain-simulation-order > #bar {
  order: 2;
}

.theme--chain-simulation-order > .box {
  order: 3;
}

.theme--chain-simulation-order > .avalanche-simulation-entry {
  order: 4;
}

.theme--chain-simulation-order > .chain-simulation-entry {
  order: 5;
}

#bar {
  width: 310px;
  display: block;
  /* 将图片设置为块级元素 */
  // vertical-align: middle; /* 使用垂直居中对齐方式 */
}

.theme .title img {
  width: 300px;
  color: #606266;
}

/* [调整] hover 仅文字变蓝（由 el-button 自带样式提供），
   不再出现背景光框/位移，与上方其它模型保持一致 */
.regulation-entry {
  cursor: pointer;
}
.terrain-dialog-header {
  display: flex;
  align-items: baseline;
  gap: 12px;
}
.terrain-dialog-title {
  color: #ffffff;
  font-size: 22px;
  letter-spacing: 1px;
}
.terrain-dialog-tag {
  font-size: 12px;
  padding: 1px 8px;
  border-radius: 10px;
  border: 1px solid currentColor;
  opacity: 0.9;
}
.terrain-panel {
  padding: 2px 6px 0;
  /* 断链调控面板输入项较多：内容超长时面板内滚动，保证底部按钮始终可达 */
  max-height: 70vh;
  overflow-y: auto;
}
.terrain-desc {
  margin: 0 0 14px;
  padding: 8px 10px;
  border-left: 3px solid #5ab0ff;
  background: rgba(255, 255, 255, 0.06);
  color: #dbe7ff;
  font-size: 13px;
  line-height: 1.7;
}
.terrain-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
.terrain-label {
  color: #ffffff;
  font-size: 14px;
}
.terrain-status {
  color: #ffd166;
  font-size: 12px;
}
.terrain-barrier-list {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 260px;
  overflow: auto;
}
.terrain-barrier-item {
  padding: 8px 10px;
  border: 1px solid rgba(90, 176, 255, 0.22);
  border-radius: 8px;
  background: rgba(5, 20, 36, 0.42);
}
.terrain-barrier-item.is-active {
  border-color: rgba(83, 190, 255, 0.65);
  box-shadow: inset 0 0 0 1px rgba(83, 190, 255, 0.25);
}
.terrain-barrier-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.terrain-barrier-index {
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
}
.terrain-barrier-state {
  flex: 1;
  color: #9fc6e6;
  font-size: 12px;
}
.terrain-barrier-actions {
  display: inline-flex;
  gap: 6px;
}
.terrain-barrier-form {
  margin-top: 8px;
}

.terrain-param-caption {
  position: relative;
  margin: 10px 0 8px;
  padding-left: 10px;
  color: #d9ecff;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.6px;
}

.terrain-param-caption::before {
  content: '';
  position: absolute;
  left: 0;
  top: 2px;
  bottom: 2px;
  width: 3px;
  border-radius: 2px;
  background: rgba(90, 176, 255, 0.85);
}

.terrain-param-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;
}

.terrain-barrier-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.terrain-barrier-form :deep(.el-form-item__label) {
  display: block;
  float: none;
  width: auto !important;
  height: auto;
  margin-bottom: 5px;
  padding: 0;
  color: #b9d6f1;
  font-size: 12px;
  line-height: 1.2;
  text-align: left !important;
}

.terrain-barrier-form :deep(.el-form-item__content) {
  width: 100%;
  margin-left: 0 !important;
}

.terrain-barrier-form :deep(.el-input),
.terrain-barrier-form :deep(.el-select) {
  width: 100% !important;
}

.terrain-barrier-form :deep(.el-input__wrapper),
.terrain-barrier-form :deep(.el-select__wrapper) {
  min-height: 36px;
  padding: 0 10px;
  border-radius: 8px;
  background: rgba(5, 20, 36, 0.58);
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.24);
  font-size: 14px;
  transition: background 0.2s, box-shadow 0.2s;
}

.terrain-barrier-form :deep(.el-input__wrapper:hover),
.terrain-barrier-form :deep(.el-select__wrapper:hover) {
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.42);
}

.terrain-barrier-form :deep(.el-input__wrapper.is-focus),
.terrain-barrier-form :deep(.el-select__wrapper.is-focused) {
  background: rgba(7, 28, 49, 0.82);
  box-shadow: inset 0 0 0 1px rgba(91, 200, 255, 0.85), 0 0 0 3px rgba(55, 150, 255, 0.1);
}

.terrain-barrier-form :deep(.el-input__inner) {
  color: #eaf4ff;
  font-size: 14px;
}

.terrain-barrier-form :deep(.el-input__inner::placeholder) {
  color: rgba(150, 181, 210, 0.52);
}

.terrain-barrier-form :deep(.el-input__wrapper.is-disabled),
.terrain-barrier-form :deep(.el-input__inner[readonly]) {
  color: #9fc0dd;
}
.terrain-barrier-form :deep(.el-form-item) {
  margin-bottom: 0;
}
.terrain-form {
  margin-top: 14px;
}
.terrain-unit {
  margin-left: 8px;
  color: #9aa7c7;
  font-size: 12px;
}
.terrain-compare-hint {
  color: #9fc6e6;
}
.terrain-hint {
  margin: 0 0 14px;
  color: #9aa7c7;
  font-size: 12px;
  line-height: 1.6;
}
.terrain-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
.box {
  height: 28px;
  font-weight: 500;
  letter-spacing: 1px;
  /* 添加字间距 */
  line-height: 28px;
  /* 添加行距，可以根据需要调整值 */
  // color: rgba(255, 255, 255, 1);
  color: #606266;
  text-align: left;
  font-size: 15px;
  padding-left: 10px;
  padding-top: 2px;
}

.box img {
  height: 12px;
  width: 12px;
  margin-right: 5px;
  filter: grayscale(100%) brightness(50%); //降低亮度
  vertical-align: middle; //使图片底部与相邻文本的中部对齐
}

.box-used img {
  filter: grayscale(100%) brightness(100%);
}

.p_bottom {
  padding-bottom: 2px;
}

/* 正方形的样式 */
.square {
  position: fixed;
  right: 365px;
  bottom: 100px;
  width: 130px;
  /* 宽度保持不变 */
  height: 140px;
  /* 减小正方形容器的高度 */
  background-color: transparent;
  /* 去掉背景色 */
  display: flex;
  flex-direction: column;
  /* 垂直布局 */
  align-items: center;
  justify-content: flex-start;
  /* 顶部对齐 */
  color: white;
  font-size: 18px;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  opacity: 0;
  transform: scale(0);
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
  /* 默认过渡样式 */
}

/* 关闭按钮的样式 */
.close-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  font-size: 20px;
  color: rgba(255, 255, 255, 0.2);
  cursor: pointer;
  user-select: none;
}

.close-btn:hover {
  color: #f56c6c;
}

/* 风险图例的容器 */
.legend {
  display: flex;
  flex-direction: column;
  /* 纵向排列 */
  justify-content: flex-start;
  width: 80%;
  margin-top: 10px;
}

/* 每个图例项的样式 */
.legend-item {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

/* 每个小正方形的样式 */
.color-box {
  width: 20px;
  height: 20px;
  border-radius: 3px;
  border: 1px solid #fff;
  /* 添加边框以增强对比 */
  margin-right: 8px;
  /* 正方形与文本之间的间距 */
}

/* 图例文本的样式 */
.legend-text {
  font-size: 14px;
  color: white;
}

/* 为 transition 设置过渡效果 */
.fade-enter-active,
.fade-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
}

.fade-enter,
.fade-leave-to

/* .fade-leave-active 在离开时生效 */ {
  opacity: 0;
  transform: scale(0);
}

:deep(.el-dialog.dialog_trigrs) {
  --el-dialog-bg-color: transparent;
  width: 776px;
  height: 503px;
  background-image: url('../assets/img/fz173.png');
  background-size: 100% 100%;
}

:deep(.el-dialog.dialog_lightGBM) {
  --el-dialog-bg-color: transparent;
  margin-top: 15%;
  width: 450px;
  height: 350px;
  background-image: url('../assets/img/fz173.png');
  background-size: 100% 100%;
}

:deep(.el-dialog.dialog_seismic) {
  --el-dialog-bg-color: transparent;
  margin-top: 15%;
  width: 700px;
  height: 360px;
  background-image: url('../assets/img/fz173.png');
  background-size: 100% 100%;
}

:deep(.el-dialog.dialog_quanyu) {
  --el-dialog-bg-color: transparent;
  margin-top: 3%;
  width: 560px;
  background-image: url('../assets/img/fz174.png');
  background-size: 100% 100%;
}
:deep(.el-dialog.dialog_quanyu .el-form-item__label) {
  color: #c8e6ff;
}
:deep(.el-dialog.dialog_quanyu .el-input__wrapper) {
  background: rgba(255,255,255,0.1);
  box-shadow: 0 0 0 1px #38e1ff66 inset;
}
:deep(.el-dialog.dialog_quanyu .el-select .el-input__wrapper) {
  background: rgba(255,255,255,0.1);
  box-shadow: 0 0 0 1px #38e1ff66 inset;
}

:deep(.el-dialog.dialog_avaflow) {
  --el-dialog-bg-color: transparent;
  margin-top: 15%;
  width: 450px;
  height: 300px;
  background-image: url('../assets/img/fz173.png');
  background-size: 100% 100%;
}

:deep(.el-dialog.dialog_flood) {
  --el-dialog-bg-color: transparent;
  margin-top: 10%;
  width: 450px;
  height: 420px;
  background-image: url('../assets/img/fz173.png');
  background-size: 100% 100%;
}

:deep(.el-dialog.dialog_inverseV) {
  --el-dialog-bg-color: transparent;
  margin-top: 15%;
  width: 450px;
  height: 280px;
  background-image: url('../assets/img/fz173.png');
  background-size: 100% 100%;
}
:deep(.el-dialog.dialog_avainit) {
  --el-dialog-bg-color: transparent;
  margin-top: 7vh;
  width: min(640px, calc(100vw - 32px));
  height: auto;
  max-height: 88vh;
  border-radius: 16px;
  border: 1px solid rgba(94, 178, 255, 0.35);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.03) inset;
  background-image: linear-gradient(180deg, rgba(5, 22, 40, 0.18), rgba(5, 22, 40, 0.72)), url('../assets/img/fz175.png');
  background-size: 100% 100%;
  overflow: hidden;
}

:deep(.el-dialog.dialog_avainit .el-dialog__header) {
  padding: 18px 42px 0 22px;
}

:deep(.el-dialog.dialog_avainit .el-dialog__body) {
  max-height: calc(88vh - 84px);
  padding: 6px 22px 20px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(96, 180, 255, 0.5) transparent;
}

:deep(.el-dialog.dialog_avainit .el-dialog__body::-webkit-scrollbar) {
  width: 6px;
}

:deep(.el-dialog.dialog_avainit .el-dialog__body::-webkit-scrollbar-thumb) {
  border-radius: 999px;
  background: rgba(96, 180, 255, 0.45);
}

:deep(.el-dialog.dialog_avainit .el-dialog__headerbtn) {
  top: 14px;
  right: 14px;
  z-index: 5;
}

.avainit-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-right: 30px;
}

.avainit-header-text {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-left: 14px;
}

.avainit-header-text::before {
  content: '';
  position: absolute;
  left: 0;
  top: 3px;
  width: 4px;
  height: 40px;
  border-radius: 999px;
  background: linear-gradient(180deg, #35d5ff, #2f7cff 55%, rgba(47, 124, 255, 0));
  box-shadow: 0 0 14px rgba(53, 213, 255, 0.6);
}

.avainit-title {
  color: #f2f8ff;
  font-size: 22px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: 0.5px;
}

.avainit-subtitle {
  color: rgba(178, 210, 238, 0.72);
  font-size: 12px;
  letter-spacing: 1.2px;
}

.avainit-header .help-icon {
  margin-top: 4px;
  color: rgba(164, 214, 255, 0.85);
  font-size: 19px;
  cursor: pointer;
  transition: color 0.2s, transform 0.2s;
}

.avainit-header .help-icon:hover {
  color: #ffffff;
  transform: scale(1.08);
}

.avainit-mode-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 6px;
  padding: 8px 10px 8px 12px;
  border: 1px solid rgba(93, 174, 255, 0.18);
  border-radius: 12px;
  background: rgba(8, 28, 48, 0.52);
}

.avainit-field-caption {
  color: #d9ecff;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.6px;
  white-space: nowrap;
}

.avainit-mode-row :deep(.el-radio-group) {
  display: flex;
  flex: 1;
  gap: 4px;
  padding: 3px;
  border-radius: 9px;
  background: rgba(4, 18, 32, 0.55);
}

.avainit-mode-row :deep(.el-radio) {
  flex: 1;
  align-items: center;
  justify-content: center;
  height: 30px;
  margin-right: 0;
  padding: 0 10px;
  border-radius: 7px;
  transition: background 0.2s, color 0.2s, box-shadow 0.2s;
}

.avainit-mode-row :deep(.el-radio.is-checked) {
  background: linear-gradient(135deg, rgba(45, 160, 255, 0.32), rgba(53, 213, 255, 0.18));
  box-shadow: inset 0 0 0 1px rgba(83, 190, 255, 0.55);
}

.avainit-mode-row :deep(.el-radio__label) {
  color: #cfe6ff;
  font-size: 14px;
  padding-left: 6px;
}

.avainit-mode-row :deep(.el-radio.is-checked .el-radio__label) {
  color: #ffffff;
  font-weight: 600;
}

.avainit-mode-row :deep(.el-radio__inner) {
  border-color: rgba(150, 205, 255, 0.65);
  background: transparent;
}

.avainit-mode-row :deep(.el-radio.is-checked .el-radio__inner) {
  border-color: #63d7ff;
  background: #63d7ff;
  box-shadow: 0 0 10px rgba(99, 215, 255, 0.55);
}

.avainit-chain-divider {
  margin: 16px 0 8px;
  padding: 12px 14px 10px;
  border: 1px solid rgba(93, 174, 255, 0.22);
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(13, 48, 82, 0.78), rgba(8, 28, 48, 0.54));
}

.avainit-chain-divider > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
}

.avainit-chain-divider .avainit-location-hint {
  text-align: right;
}
.avainit-location {
  margin-top: 10px;
  padding: 10px 12px 12px;
  border: 1px solid rgba(93, 174, 255, 0.18);
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(8, 28, 48, 0.62), rgba(8, 28, 48, 0.4));
}

.avainit-location-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 8px;
}

.avainit-location-hint {
  color: rgba(160, 196, 226, 0.65);
  font-size: 11px;
  letter-spacing: 0.5px;
}

.avainit-region-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.avainit-region-summary {
  color: rgba(160, 196, 226, 0.78);
  font-size: 12px;
}

.avainit-dem-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 10px;
}

.avainit-location-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.avainit-location-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  color: rgba(190, 218, 244, 0.8);
  font-size: 12px;
}

.avainit-location-item :deep(.el-input__wrapper) {
  min-height: 34px;
  padding: 0 10px;
  border-radius: 8px;
  background: rgba(5, 20, 36, 0.58);
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.24);
  transition: box-shadow 0.2s, background 0.2s;
}

.avainit-location-item :deep(.el-input__wrapper:hover) {
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.42);
}

.avainit-location-item :deep(.el-input__wrapper.is-focus) {
  background: rgba(7, 28, 49, 0.82);
  box-shadow: inset 0 0 0 1px rgba(91, 200, 255, 0.85), 0 0 0 3px rgba(55, 150, 255, 0.1);
}

.avainit-location-item :deep(.el-input__inner) {
  color: #eaf4ff;
  font-size: 14px;
}

.avainit-location-item :deep(.el-input__inner::placeholder) {
  color: rgba(150, 181, 210, 0.52);
}

.form_avainit {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 18px;
  width: 100%;
  margin: 12px 0 0;
}

.form_avainit :deep(.el-form-item) {
  min-width: 0;
  margin-bottom: 14px;
}

.form_avainit :deep(.el-form-item__label) {
  height: auto;
  margin-bottom: 3px;
  padding: 0;
  color: #b9d6f1;
  font-size: 12px;
  line-height: 1.2;
}

.form_avainit :deep(.el-input__wrapper) {
  min-height: 34px;
  padding: 0 10px;
  border-radius: 8px;
  background: rgba(5, 20, 36, 0.58);
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.24);
  transition: box-shadow 0.2s, background 0.2s;
}

.form_avainit :deep(.el-input__wrapper:hover) {
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.42);
}

.form_avainit :deep(.el-input__wrapper.is-focus) {
  background: rgba(7, 28, 49, 0.82);
  box-shadow: inset 0 0 0 1px rgba(91, 200, 255, 0.85), 0 0 0 3px rgba(55, 150, 255, 0.1);
}

.form_avainit :deep(.el-input__inner) {
  color: #eaf4ff;
  font-size: 14px;
}

.form_avainit :deep(.el-input__inner::placeholder) {
  color: rgba(150, 181, 210, 0.52);
}

.kuijue-static-hint {
  color: #8fb4cc;
  font-size: 12px;
  line-height: 1.6;
  padding: 2px 0 8px;
}
.kuijue-breach-picker {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  width: 100%;
}

.kuijue-breach-coord {
  color: #9fe7ff;
  font-size: 12px;
}

.kuijue-breach-empty {
  color: #8aa9c3;
  font-size: 12px;
}

.form_flood.kuijue-stage-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 18px;
  width: 100%;
  max-height: calc(100vh - 220px);
  margin: 12px 0 0;
  padding-right: 6px;
  overflow-y: auto;
}

.kuijue-input-note {
  grid-column: 1 / -1;
  padding: 9px 12px;
  border: 1px solid rgba(91, 200, 255, 0.18);
  border-left: 3px solid #42c8d8;
  border-radius: 7px;
  color: #9fc7de;
  font-size: 12px;
  line-height: 1.55;
  background: rgba(17, 74, 92, 0.16);
}

.kuijue-stage-card {
  grid-column: 1 / -1;
  padding: 13px 14px 2px;
  border: 1px solid rgba(92, 171, 220, 0.2);
  border-radius: 10px;
  background: linear-gradient(145deg, rgba(8, 31, 51, 0.78), rgba(7, 48, 56, 0.42));
  box-shadow: inset 0 1px 0 rgba(188, 235, 255, 0.05);
}

.kuijue-stage-card--lake {
  border-left: 3px solid #5b9c84;
}

.kuijue-stage-card--breach {
  border-left: 3px solid #2f91c4;
}

.kuijue-stage-card--flood {
  border-left: 3px solid #286249;
}

.kuijue-stage-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 11px;
}

.kuijue-stage-head strong {
  display: block;
  color: #e9f7ff;
  font-size: 14px;
  letter-spacing: 0.04em;
}

.kuijue-stage-head p {
  margin: 2px 0 0;
  color: #7fa8c1;
  font-size: 11px;
  line-height: 1.35;
}

.kuijue-stage-index {
  flex: 0 0 auto;
  min-width: 48px;
  padding: 3px 7px;
  border: 1px solid rgba(93, 205, 235, 0.38);
  border-radius: 999px;
  color: #a8efff;
  font-size: 11px;
  text-align: center;
  background: rgba(28, 128, 151, 0.2);
}

.kuijue-stage-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 18px;
}

.kuijue-stage-form::-webkit-scrollbar {
  width: 6px;
}

.kuijue-stage-form::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(71, 160, 199, 0.34);
}

.avainit-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 4px;
  padding-top: 12px;
  border-top: 1px solid rgba(104, 181, 255, 0.15);
}

.avainit-actions .avainit-cancel {
  min-width: 78px;
  color: #c9def3;
  border-color: rgba(128, 181, 229, 0.45);
  background: rgba(9, 28, 47, 0.45);
}

.avainit-actions .avainit-submit {
  min-width: 98px;
  border: none;
  color: #ffffff;
  background: linear-gradient(135deg, #2f8cff, #24c6ff);
  box-shadow: 0 8px 20px rgba(31, 143, 255, 0.28);
}

.avainit-actions .avainit-submit:hover {
  background: linear-gradient(135deg, #3d98ff, #39d1ff);
  box-shadow: 0 10px 24px rgba(31, 143, 255, 0.4);
}

:deep(.el-input__wrapper) {
  padding: 1px 0px;
}

:deep(.el-input) {
  --el-input-bg-color: transparent;
  --el-input-border-color: transparent;
}

:deep(.el-select__wrapper) {
  background-color: transparent;
}

:deep(.el-select__wrapper) {
  box-shadow: 0 0 0 1px transparent inset;
  font-size: 18px;
}

:deep(.el-dialog__title) {
  color: rgba(255, 255, 255, 1);
  font-size: 24px;
}

:deep(.el-form-item__label) {
  color: rgba(255, 255, 255, 1);
  font-size: 18px;
  //line-height: 50px;
}

:deep(.el-input__inner) {
  color: rgba(166, 166, 166, 1);
  font-size: 18px;
}

:deep(.el-select__placeholder) {
  color: rgba(166, 166, 166, 1);
}

:deep(.el-checkbox) {
  --el-checkbox-text-color: rgba(166, 166, 166, 1);
}

:deep(.el-dialog.dialog_trigrs .el-dialog__header) {
  padding: 30px 0px 0px 48px;
}

:deep(.el-dialog.dialog_avaflow .el-dialog__header) {
  padding: 0px 0px 0px 22px;
  line-height: 30px;
}

:deep(.el-dialog.dialog_flood .el-dialog__header) {
  padding-bottom: 0px;
  padding-top: 16px;
  padding-left: 20px;
}

:deep(.el-dialog.dialog_inverseV .el-dialog__header) {
  padding-bottom: 0px;
  padding-left: 20px;
}

:deep(.header.el-dialog_header.show-close) {
  padding: 15px 25px 16px 0px;
}

:deep(.el-input-group__append, .el-input-group__prepend) {
  background-color: transparent;
}

:deep(.el-input-group__append, .el-input-group__prepend) {
  padding: 0px;
}

:deep(
  .el-input-group__append .el-button,
  .el-input-group__append .el-select,
  .el-input-group__prepend .el-button,
  .el-input-group__prepend .el-select
) {
  margin: 0px;
}

.form_trigrs {
  display: flex;
  flex-wrap: wrap;
  /*子元素在必要时换行*/
  width: 650px;
  margin-top: 10px;
  margin-left: 50px;
}

.form_avaflow {
  display: flex;
  flex-wrap: wrap;
  /*子元素在必要时换行*/
  width: 370px;
  margin-top: 10px;
  margin-left: 28px;
}

.form_flood {
  display: flex;
  flex-wrap: wrap;
  /*子元素在必要时换行*/
  width: 380px;
  margin-top: 10px;
  margin-left: 8px;
}

.form_inverseV {
  display: flex;
  flex-wrap: wrap;
  /*子元素在必要时换行*/
  // width: 500px;
  margin-top: 50px;
  margin-left: -12px;
  height: 80px;
}

.el-form-item {
  flex: 1 1 50%;
  /* 每个表单项宽度为45%（两列布局） */
  margin-bottom: 30px;
  /* 每个表单项之间的间距 */
}

/* 强制特定项的宽度和布局 */
.el-form-item.form1_avaflow,
.el-form-item.form2_avaflow {
  flex: 1 1 45%;
  /* 地点和色带为一行 */
}

.el-form-item.form3_avaflow,
.el-form-item.form4_avaflow {
  flex: 1 1 45%;
  /* 地点和色带为一行 */
}

.el-form-item.form3_trigrs {
  flex: 1 1 100%;
  /* 预测时间为一行 */
}

.el-form-item.form4_trigrs {
  flex: 1 1 100%;
  /* 入渗率为一行 */
}

.el-form-item:nth-child(5),
.el-form-item:nth-child(6) {
  flex: 1 1 45%;
  /* 初始地下水位和土壤最大深度为一行 */
}

.el-form-item:nth-child(7),
.el-form-item:nth-child(8) {
  flex: 1 1 45%;
  /* 水力扩散系数和饱和渗透系数为一行 */
}

.b_ex {
  margin-left: 440px;
}
.b_ex_avaflow {
  margin-left: 180px;
}

#name_par {
  font-size: 20px;
  color: rgba(39, 99, 202, 1);
  margin-left: 78px;
}

#name_par2 {
  font-size: 16px;
  color: rgba(39, 99, 202, 1);
  margin-left: 27px;
  line-height: 34px;
}

#name_par3 {
  font-size: 16px;
  color: rgba(39, 99, 202, 1);
  margin-left: 27px;
  line-height: 34px;
}

.barrage-container {
  position: fixed;
  top: 50%;
  left: 0;
  width: 100%;
  height: 50px;
  overflow: hidden;
  z-index: 1000;
  pointer-events: none;
}

.barrage-text {
  position: absolute;
  white-space: nowrap;
  font-size: 24px;
  color: red;
  animation: barrage-scroll 10s linear infinite;
}

@keyframes barrage-scroll {
  0% {
    transform: translateX(100%);
  }
  100% {
    transform: translateX(-100%);
  }
}
/* ===== Beautified input dialogs: risk source & glacier debris flow susceptibility ===== */
:deep(.el-dialog.dialog_trigrs),
:deep(.el-dialog.dialog_lightGBM) {
  --el-dialog-bg-color: transparent;
  margin-top: 7vh;
  width: min(720px, calc(100vw - 32px)) !important;
  height: auto !important;
  max-height: 88vh;
  border: 1px solid rgba(94, 178, 255, 0.35);
  border-radius: 16px;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.03) inset;
  background-image: linear-gradient(180deg, rgba(5, 22, 40, 0.18), rgba(5, 22, 40, 0.72)), url('../assets/img/fz175.png');
  background-size: 100% 100%;
  overflow: hidden;
}

:deep(.el-dialog.dialog_lightGBM) {
  width: min(660px, calc(100vw - 32px)) !important;
}

:deep(.el-dialog.dialog_trigrs .el-dialog__header),
:deep(.el-dialog.dialog_lightGBM .el-dialog__header) {
  padding: 18px 42px 0 22px;
}

:deep(.el-dialog.dialog_trigrs .el-dialog__headerbtn),
:deep(.el-dialog.dialog_lightGBM .el-dialog__headerbtn) {
  top: 14px;
  right: 14px;
  z-index: 5;
}

:deep(.el-dialog.dialog_trigrs .el-dialog__body),
:deep(.el-dialog.dialog_lightGBM .el-dialog__body) {
  max-height: calc(88vh - 84px);
  padding: 8px 22px 20px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(96, 180, 255, 0.5) transparent;
}

:deep(.el-dialog.dialog_trigrs .el-dialog__body::-webkit-scrollbar),
:deep(.el-dialog.dialog_lightGBM .el-dialog__body::-webkit-scrollbar) {
  width: 6px;
}

:deep(.el-dialog.dialog_trigrs .el-dialog__body::-webkit-scrollbar-thumb),
:deep(.el-dialog.dialog_lightGBM .el-dialog__body::-webkit-scrollbar-thumb) {
  border-radius: 999px;
  background: rgba(96, 180, 255, 0.45);
}

.model-dialog-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-right: 28px;
}

.model-dialog-heading {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-left: 14px;
}

.model-dialog-heading::before {
  content: '';
  position: absolute;
  left: 0;
  top: 3px;
  width: 4px;
  height: 40px;
  border-radius: 999px;
  background: linear-gradient(180deg, #35d5ff, #2f7cff 55%, rgba(47, 124, 255, 0));
  box-shadow: 0 0 14px rgba(53, 213, 255, 0.6);
}

.model-dialog-title {
  color: #f2f8ff;
  font-size: 22px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: 0.5px;
}

.model-dialog-subtitle {
  color: rgba(178, 210, 238, 0.72);
  font-size: 12px;
  letter-spacing: 1.2px;
}

.model-dialog-header .help-icon {
  margin-top: 4px;
  color: rgba(164, 214, 255, 0.85);
  font-size: 19px;
  cursor: pointer;
  transition: color 0.2s, transform 0.2s;
}

.model-dialog-header .help-icon:hover {
  color: #ffffff;
  transform: scale(1.08);
}

.trigrs-form,
.gbm-form {
  display: grid;
  width: 100%;
  margin: 6px 0 0;
  column-gap: 18px;
  row-gap: 14px;
  align-items: start;
}

.trigrs-form {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.gbm-form {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.trigrs-form :deep(.el-form-item),
.gbm-form :deep(.el-form-item) {
  min-width: 0;
  margin-bottom: 0;
}

.trigrs-form :deep(.el-form-item__label),
.gbm-form :deep(.el-form-item__label) {
  display: block;
  float: none;
  width: auto !important;
  height: auto;
  margin-bottom: 5px;
  padding: 0;
  color: #b9d6f1;
  font-size: 12px;
  line-height: 1.2;
  text-align: left !important;
}

.trigrs-form :deep(.el-form-item__content),
.gbm-form :deep(.el-form-item__content) {
  width: 100%;
  margin-left: 0 !important;
}

.trigrs-form :deep(.el-input),
.gbm-form :deep(.el-input),
.trigrs-form :deep(.el-select),
.gbm-form :deep(.el-select) {
  width: 100% !important;
}

.trigrs-form :deep(.el-input__wrapper),
.trigrs-form :deep(.el-select__wrapper),
.gbm-form :deep(.el-input__wrapper),
.gbm-form :deep(.el-select__wrapper) {
  min-height: 36px;
  padding: 0 10px;
  border-radius: 8px;
  background: rgba(5, 20, 36, 0.58);
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.24);
  font-size: 14px;
  transition: background 0.2s, box-shadow 0.2s;
}

.trigrs-form :deep(.el-input__wrapper:hover),
.trigrs-form :deep(.el-select__wrapper:hover),
.gbm-form :deep(.el-input__wrapper:hover),
.gbm-form :deep(.el-select__wrapper:hover) {
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.42);
}

.trigrs-form :deep(.el-input__wrapper.is-focus),
.trigrs-form :deep(.el-select__wrapper.is-focused),
.gbm-form :deep(.el-input__wrapper.is-focus),
.gbm-form :deep(.el-select__wrapper.is-focused) {
  background: rgba(7, 28, 49, 0.82);
  box-shadow: inset 0 0 0 1px rgba(91, 200, 255, 0.85), 0 0 0 3px rgba(55, 150, 255, 0.1);
}

.trigrs-form :deep(.el-input__inner),
.gbm-form :deep(.el-input__inner) {
  color: #eaf4ff;
  font-size: 14px;
}

.trigrs-form :deep(.el-input__inner::placeholder),
.gbm-form :deep(.el-input__inner::placeholder) {
  color: rgba(150, 181, 210, 0.52);
}

.trigrs-form :deep(.el-select__placeholder),
.gbm-form :deep(.el-select__placeholder) {
  color: rgba(150, 181, 210, 0.62);
}

.trigrs-form :deep(.el-checkbox-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.trigrs-form :deep(.el-checkbox) {
  margin-right: 0;
  padding: 4px 10px;
  border: 1px solid rgba(104, 181, 255, 0.22);
  border-radius: 999px;
  background: rgba(5, 20, 36, 0.5);
  transition: background 0.2s, border-color 0.2s, box-shadow 0.2s;
}

.trigrs-form :deep(.el-checkbox__label) {
  padding-left: 4px;
  color: #cfe6ff;
  font-size: 13px;
}

.trigrs-form :deep(.el-checkbox.is-checked) {
  border-color: rgba(83, 190, 255, 0.55);
  background: linear-gradient(135deg, rgba(45, 160, 255, 0.32), rgba(53, 213, 255, 0.18));
  box-shadow: inset 0 0 0 1px rgba(83, 190, 255, 0.35);
}

.trigrs-time-field,
.trigrs-wide-field,
.trigrs-actions,
.gbm-file-field,
.gbm-param-row,
.gbm-actions {
  grid-column: 1 / -1;
}

.gbm-param-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.gbm-param-row :deep(.el-form-item) {
  width: 100%;
}

.trigrs-actions :deep(.el-form-item__content),
.gbm-actions :deep(.el-form-item__content) {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.trigrs-actions,
.gbm-actions {
  padding-top: 4px;
  border-top: 1px solid rgba(104, 181, 255, 0.15);
}

.trigrs-cancel,
.gbm-cancel {
  min-width: 78px;
  color: #c9def3;
  border-color: rgba(128, 181, 229, 0.45) !important;
  background: rgba(9, 28, 47, 0.45) !important;
}

.trigrs-cancel:hover,
.gbm-cancel:hover {
  color: #ffffff;
  border-color: rgba(128, 181, 229, 0.7) !important;
  background: rgba(16, 46, 74, 0.68) !important;
}

.trigrs-submit,
.gbm-submit {
  min-width: 98px;
  border: none !important;
  color: #ffffff !important;
  background: linear-gradient(135deg, #2f8cff, #24c6ff) !important;
  box-shadow: 0 8px 20px rgba(31, 143, 255, 0.28);
}

.trigrs-submit:hover,
.gbm-submit:hover {
  background: linear-gradient(135deg, #3d98ff, #39d1ff) !important;
  box-shadow: 0 10px 24px rgba(31, 143, 255, 0.4);
}

.gbm-file-field :deep(.el-input-group__append) {
  padding: 0 !important;
  border: none;
  background: transparent;
}

.gbm-upload-trigger {
  width: 38px;
  height: 34px;
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  border-radius: 0 8px 8px 0;
  color: #ffffff !important;
  background: linear-gradient(135deg, #2f8cff, #24c6ff) !important;
}

.gbm-upload-trigger:hover {
  background: linear-gradient(135deg, #3d98ff, #39d1ff) !important;
}

.gbm-file-field :deep(.el-input__wrapper) {
  border-radius: 8px 0 0 8px;
}
:global(.el-dialog.scenario-dialog-pro) {
  --el-dialog-bg-color: transparent;
  width: min(780px, calc(100vw - 32px)) !important;
  margin-top: 7vh;
  border: 1px solid rgba(72, 190, 245, 0.42);
  border-radius: 14px;
  background:
    radial-gradient(circle at 14% 0%, rgba(31, 135, 209, 0.18), transparent 36%),
    linear-gradient(180deg, rgba(5, 27, 49, 0.98), rgba(4, 19, 36, 0.99));
  box-shadow:
    0 28px 80px rgba(0, 0, 0, 0.62),
    0 0 28px rgba(24, 138, 201, 0.16),
    inset 0 0 0 1px rgba(255, 255, 255, 0.025);
  overflow: hidden;
}

:global(.el-dialog.scenario-dialog-pro .el-dialog__header) {
  padding: 18px 42px 14px 22px;
  border-bottom: 1px solid rgba(77, 180, 232, 0.18);
  background: linear-gradient(90deg, rgba(15, 68, 108, 0.3), rgba(15, 68, 108, 0.05));
}

:global(.el-dialog.scenario-dialog-pro .el-dialog__body) {
  max-height: calc(88vh - 88px);
  padding: 16px 22px 20px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(96, 180, 255, 0.5) transparent;
}

.scenario-dialog-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.scenario-dialog-emblem {
  display: grid;
  flex: 0 0 38px;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 1px solid rgba(74, 203, 255, 0.55);
  border-radius: 9px;
  color: #8ceaff;
  background: linear-gradient(180deg, rgba(29, 120, 174, 0.38), rgba(10, 48, 78, 0.55));
  box-shadow: 0 0 16px rgba(50, 190, 255, 0.18) inset;
  font-size: 17px;
  font-weight: 700;
}

.scenario-dialog-header .model-dialog-heading {
  flex: 1;
  gap: 5px;
}

.scenario-dialog-header .model-dialog-title {
  font-size: 20px;
  letter-spacing: 0.8px;
}

.scenario-dialog-header .model-dialog-subtitle {
  color: rgba(143, 190, 221, 0.8);
  letter-spacing: 0.4px;
}

.scenario-status-pill {
  padding: 3px 9px;
  border: 1px solid rgba(72, 196, 244, 0.3);
  border-radius: 999px;
  color: #81dfff;
  background: rgba(24, 105, 150, 0.22);
  font-size: 10.5px;
  white-space: nowrap;
}

.scenario-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.scenario-context-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 11px;
  border-left: 3px solid #36c9ff;
  border-radius: 4px 7px 7px 4px;
  color: #87aec7;
  background: linear-gradient(90deg, rgba(24, 100, 149, 0.2), rgba(15, 52, 82, 0.08));
  font-size: 11.5px;
  line-height: 17px;
}

.scenario-context-strip b {
  color: #7fe7ff;
  font-weight: 600;
}

.scenario-context-label {
  color: #a9cde2;
}

.scenario-context-grid {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr);
  gap: 18px;
}

.scenario-context-grid > div {
  display: flex;
  align-items: center;
  gap: 7px;
}

.scenario-context-note {
  justify-self: end;
  color: #789bb2;
}

.scenario-section {
  padding: 12px 13px 13px;
  border: 1px solid rgba(70, 157, 201, 0.2);
  border-radius: 9px;
  background: linear-gradient(180deg, rgba(10, 48, 78, 0.32), rgba(7, 31, 53, 0.22));
}

.scenario-section-head,
.scenario-result-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.scenario-section-head > span,
.scenario-result-heading > span {
  position: relative;
  padding-left: 10px;
  color: #e1f5ff;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.4px;
}

.scenario-section-head > span::before,
.scenario-result-heading > span::before {
  content: '';
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 0;
  width: 3px;
  border-radius: 99px;
  background: linear-gradient(180deg, #4fe0ff, #2776ff);
  box-shadow: 0 0 8px rgba(62, 206, 255, 0.42);
}

.scenario-section-head small,
.scenario-result-heading small {
  color: #6f94ac;
  font-size: 10.5px;
}

:global(.scenario-dialog-pro .scenario-form .el-form-item) {
  margin-bottom: 0;
}

:global(.scenario-dialog-pro .scenario-form .el-form-item__label) {
  margin-bottom: 5px;
  color: #91b7cf;
  font-size: 11.5px;
  line-height: 16px;
}

.scenario-field-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 11px 13px;
}

.scenario-field-grid-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

:global(.scenario-dialog-pro .el-input__wrapper) {
  min-height: 32px;
  border-radius: 6px;
  background: rgba(4, 24, 43, 0.78);
  box-shadow: 0 0 0 1px rgba(75, 163, 207, 0.28) inset;
}

:global(.scenario-dialog-pro .el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px rgba(83, 198, 239, 0.48) inset;
}

:global(.scenario-dialog-pro .el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 1px #38cfff inset,
    0 0 10px rgba(45, 193, 255, 0.14);
}

:global(.scenario-dialog-pro .el-input__inner) {
  color: #dff6ff;
  font-size: 12px;
}

:global(.scenario-dialog-pro .el-input-group__append) {
  padding: 0 9px;
  border-left: 1px solid rgba(75, 163, 207, 0.22);
  color: #709ab3;
  background: rgba(11, 49, 76, 0.8);
  box-shadow: none;
  font-size: 10.5px;
}

.scenario-result-panel {
  padding: 12px 13px 13px;
  border: 1px solid rgba(73, 205, 255, 0.34);
  border-radius: 9px;
  background:
    linear-gradient(120deg, rgba(22, 103, 145, 0.24), rgba(8, 39, 66, 0.26)),
    rgba(5, 29, 51, 0.35);
}

.scenario-kpi-grid {
  display: grid;
  gap: 9px;
}

.scenario-kpi-grid-basin {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.scenario-kpi-grid-gully {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.scenario-kpi {
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid rgba(74, 170, 214, 0.18);
  border-radius: 7px;
  background: rgba(4, 26, 46, 0.46);
}

.scenario-kpi.primary {
  border-color: rgba(72, 207, 255, 0.42);
  background: linear-gradient(180deg, rgba(20, 105, 154, 0.3), rgba(6, 39, 64, 0.36));
}

.scenario-kpi span {
  display: block;
  margin-bottom: 5px;
  color: #7399b1;
  font-size: 10.5px;
}

.scenario-kpi b {
  color: #8ceaff;
  font-size: 17px;
  font-weight: 650;
  line-height: 1.15;
  text-shadow: 0 0 12px rgba(74, 207, 255, 0.18);
}

.scenario-result-panel-gully {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: 12px;
}

.scenario-hazard-summary {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 10px 12px;
  border-right: 1px solid rgba(77, 176, 220, 0.22);
}

.scenario-hazard-summary span {
  color: #789eb5;
  font-size: 10.5px;
}

.scenario-hazard-summary b {
  margin: 7px 0 5px;
  color: #ffc76b;
  font-size: 21px;
  line-height: 1.15;
}

.scenario-hazard-summary small {
  color: #78a3bd;
  font-size: 10.5px;
  line-height: 16px;
}

.scenario-empty-result {
  padding: 12px 13px;
  border: 1px dashed rgba(69, 157, 201, 0.24);
  border-radius: 8px;
  color: #6f93aa;
  background: rgba(5, 28, 48, 0.2);
  font-size: 11.5px;
  text-align: center;
}

.scenario-footer {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  padding-top: 2px;
}

:global(.scenario-dialog-pro .scenario-primary-btn.el-button) {
  min-width: 116px;
  border: 1px solid rgba(71, 210, 255, 0.58);
  border-radius: 6px;
  color: #dffaff;
  background: linear-gradient(180deg, #1b9dd1, #136a9f);
  box-shadow: 0 8px 18px rgba(12, 106, 158, 0.26);
}

:global(.scenario-dialog-pro .scenario-primary-btn.el-button:hover) {
  border-color: #73e4ff;
  background: linear-gradient(180deg, #25b5e6, #187db7);
}

:global(.scenario-dialog-pro .scenario-secondary-btn.el-button) {
  border: 1px solid rgba(86, 164, 206, 0.32);
  border-radius: 6px;
  color: #9fc2d6;
  background: rgba(9, 44, 70, 0.62);
}

:global(.scenario-dialog-pro .scenario-secondary-btn.el-button:hover) {
  border-color: rgba(89, 201, 241, 0.46);
  color: #d5f4ff;
  background: rgba(14, 65, 96, 0.72);
}

@media (max-width: 760px) {
  .scenario-field-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .scenario-kpi-grid-gully { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .scenario-result-panel-gully { grid-template-columns: 1fr; }
  .scenario-hazard-summary {
    border-right: 0;
    border-bottom: 1px solid rgba(77, 176, 220, 0.22);
  }
}

@media (max-width: 560px) {
  .scenario-field-grid,
  .scenario-field-grid-2,
  .scenario-kpi-grid-basin { grid-template-columns: 1fr; }
  .scenario-context-grid { grid-template-columns: 1fr 1fr; }
  .scenario-context-note { grid-column: 1 / -1; justify-self: start; }
  .scenario-status-pill { display: none; }
}

#name_par.trigrs-section-label,
#name_par_gbm.gbm-section-label,
#name_par_gully_dam.gbm-section-label {
  position: relative;
  margin: 2px 0 0;
  padding-left: 10px;
  color: #d9ecff;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.8px;
}

#name_par.trigrs-section-label::before,
#name_par_gbm.gbm-section-label::before,
#name_par_gully_dam.gbm-section-label::before {
  content: '';
  display: inline-block;
  width: 4px;
  height: 12px;
  margin-right: 8px;
  border-radius: 999px;
  background: linear-gradient(180deg, #35d5ff, #2f7cff);
  box-shadow: 0 0 8px rgba(53, 213, 255, 0.55);
  vertical-align: -1px;
}

/* ===== Beautified input dialogs: full risk / displacement / seismic ===== */
:deep(.el-dialog.dialog_fullRisk),
:deep(.el-dialog.dialog_inverseV),
:deep(.el-dialog.dialog_seismic) {
  --el-dialog-bg-color: transparent;
  margin-top: 7vh;
  width: min(700px, calc(100vw - 32px)) !important;
  height: auto !important;
  max-height: 88vh;
  border: 1px solid rgba(94, 178, 255, 0.35);
  border-radius: 16px;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.03) inset;
  background-image: linear-gradient(180deg, rgba(5, 22, 40, 0.18), rgba(5, 22, 40, 0.72)), url('../assets/img/fz175.png');
  background-size: 100% 100%;
  overflow: hidden;
}

:deep(.el-dialog.dialog_inverseV) {
  width: min(640px, calc(100vw - 32px)) !important;
}

:deep(.el-dialog.dialog_seismic) {
  width: min(780px, calc(100vw - 32px)) !important;
}

:deep(.el-dialog.dialog_fullRisk > .el-dialog__header),
:deep(.el-dialog.dialog_inverseV > .el-dialog__header),
:deep(.el-dialog.dialog_seismic > .el-dialog__header) {
  padding: 18px 42px 0 22px;
}

:deep(.el-dialog.dialog_fullRisk > .el-dialog__headerbtn),
:deep(.el-dialog.dialog_inverseV > .el-dialog__headerbtn),
:deep(.el-dialog.dialog_seismic > .el-dialog__headerbtn) {
  top: 14px;
  right: 14px;
  z-index: 8;
}

:deep(.el-dialog.dialog_fullRisk > .el-dialog__body),
:deep(.el-dialog.dialog_inverseV > .el-dialog__body),
:deep(.el-dialog.dialog_seismic > .el-dialog__body) {
  max-height: calc(88vh - 84px);
  padding: 8px 22px 20px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(96, 180, 255, 0.5) transparent;
}

:deep(.el-dialog.dialog_fullRisk > .el-dialog__body::-webkit-scrollbar),
:deep(.el-dialog.dialog_inverseV > .el-dialog__body::-webkit-scrollbar),
:deep(.el-dialog.dialog_seismic > .el-dialog__body::-webkit-scrollbar) {
  width: 6px;
}

:deep(.el-dialog.dialog_fullRisk > .el-dialog__body::-webkit-scrollbar-thumb),
:deep(.el-dialog.dialog_inverseV > .el-dialog__body::-webkit-scrollbar-thumb),
:deep(.el-dialog.dialog_seismic > .el-dialog__body::-webkit-scrollbar-thumb) {
  border-radius: 999px;
  background: rgba(96, 180, 255, 0.45);
}

.help-anchor {
  position: relative;
  flex: 0 0 auto;
  margin-top: 4px;
}

.help-anchor .help-icon {
  margin-top: 0;
}

.quanyu-section-label,
.seismic-section-label {
  position: relative;
  margin: 2px 0 12px;
  padding-left: 10px;
  color: #d9ecff;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.8px;
}

.quanyu-section-label::before,
.seismic-section-label::before {
  content: '';
  display: inline-block;
  width: 4px;
  height: 12px;
  margin-right: 8px;
  border-radius: 999px;
  background: linear-gradient(180deg, #35d5ff, #2f7cff);
  box-shadow: 0 0 8px rgba(53, 213, 255, 0.55);
  vertical-align: -1px;
}

.quanyu-form,
.inverse-form,
.seismic-form {
  width: 100%;
  margin: 8px 0 0;
}

.quanyu-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  row-gap: 14px;
}

.quanyu-row-2,
.quanyu-param-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 18px;
  width: 100%;
}

.quanyu-note {
  color: rgba(166, 196, 224, 0.78);
  font-size: 12px;
  line-height: 1.7;
}

.quanyu-note b {
  color: #cfe4ff;
  font-weight: 600;
}

.inverse-form {
  height: auto;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 18px;
  row-gap: 14px;
}

.inverse-file-field {
  grid-column: 1 / -1;
}

.quanyu-form :deep(.el-form-item),
.inverse-form :deep(.el-form-item),
.seismic-form :deep(.el-form-item) {
  min-width: 0;
  margin-bottom: 0;
}

.quanyu-form :deep(.el-form-item__label),
.inverse-form :deep(.el-form-item__label),
.seismic-form :deep(.el-form-item__label) {
  display: block;
  float: none;
  width: auto !important;
  height: auto;
  margin-bottom: 5px;
  padding: 0;
  color: #b9d6f1;
  font-size: 12px;
  line-height: 1.2;
  text-align: left !important;
}

.quanyu-form :deep(.el-form-item__content),
.inverse-form :deep(.el-form-item__content),
.seismic-form :deep(.el-form-item__content) {
  width: 100%;
  margin-left: 0 !important;
}

.quanyu-form :deep(.el-input),
.inverse-form :deep(.el-input),
.seismic-form :deep(.el-input) {
  width: 100% !important;
}

.quanyu-form :deep(.el-input__wrapper),
.inverse-form :deep(.el-input__wrapper),
.seismic-form :deep(.el-input__wrapper) {
  min-height: 36px;
  padding: 0 10px;
  border-radius: 8px;
  background: rgba(5, 20, 36, 0.58);
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.24);
  font-size: 14px;
  transition: background 0.2s, box-shadow 0.2s;
}

.quanyu-form :deep(.el-input__wrapper:hover),
.inverse-form :deep(.el-input__wrapper:hover),
.seismic-form :deep(.el-input__wrapper:hover) {
  box-shadow: inset 0 0 0 1px rgba(104, 181, 255, 0.42);
}

.quanyu-form :deep(.el-input__wrapper.is-focus),
.inverse-form :deep(.el-input__wrapper.is-focus),
.seismic-form :deep(.el-input__wrapper.is-focus) {
  background: rgba(7, 28, 49, 0.82);
  box-shadow: inset 0 0 0 1px rgba(91, 200, 255, 0.85), 0 0 0 3px rgba(55, 150, 255, 0.1);
}

.quanyu-form :deep(.el-input__inner),
.inverse-form :deep(.el-input__inner),
.seismic-form :deep(.el-input__inner) {
  color: #eaf4ff;
  font-size: 14px;
}

.quanyu-form :deep(.el-input__inner::placeholder),
.inverse-form :deep(.el-input__inner::placeholder),
.seismic-form :deep(.el-input__inner::placeholder) {
  color: rgba(150, 181, 210, 0.52);
}

.quanyu-form :deep(.el-input-group__append),
.inverse-form :deep(.el-input-group__append),
.seismic-form :deep(.el-input-group__append) {
  padding: 0 !important;
  border: none;
  background: transparent;
}

.quanyu-file-field :deep(.el-input__wrapper),
.inverse-file-field :deep(.el-input__wrapper),
.seismic-file-field :deep(.el-input__wrapper),
.seismic-dl-file-field :deep(.el-input__wrapper) {
  border-radius: 8px 0 0 8px;
}

.quanyu-upload-trigger,
.inverse-upload-trigger,
.seismic-upload-trigger {
  width: 38px;
  height: 34px;
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  border-radius: 0 8px 8px 0;
  color: #ffffff !important;
  background: linear-gradient(135deg, #2f8cff, #24c6ff) !important;
  box-shadow: none;
}

.quanyu-upload-trigger:hover,
.inverse-upload-trigger:hover,
.seismic-upload-trigger:hover {
  background: linear-gradient(135deg, #3d98ff, #39d1ff) !important;
}

.quanyu-actions,
.seismic-actions {
  grid-column: 1 / -1;
  margin-top: 2px;
  padding-top: 14px;
  border-top: 1px solid rgba(104, 181, 255, 0.15);
}

.quanyu-actions :deep(.el-form-item__content),
.seismic-actions :deep(.el-form-item__content) {
  display: flex !important;
  justify-content: flex-end;
  gap: 12px;
}

.inverse-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 2px;
  padding-top: 14px;
  border-top: 1px solid rgba(104, 181, 255, 0.15);
}

.quanyu-submit,
.inverse-submit,
.seismic-submit {
  min-width: 98px;
  border: none !important;
  color: #ffffff !important;
  background: linear-gradient(135deg, #2f8cff, #24c6ff) !important;
  box-shadow: 0 8px 20px rgba(31, 143, 255, 0.28);
}

.quanyu-submit:hover,
.inverse-submit:hover,
.seismic-submit:hover {
  background: linear-gradient(135deg, #3d98ff, #39d1ff) !important;
  box-shadow: 0 10px 24px rgba(31, 143, 255, 0.4);
}

.quanyu-cancel,
.inverse-cancel,
.seismic-cancel {
  min-width: 78px;
  color: #c9def3;
  border-color: rgba(128, 181, 229, 0.45) !important;
  background: rgba(9, 28, 47, 0.45) !important;
}

.quanyu-cancel:hover,
.inverse-cancel:hover,
.seismic-cancel:hover {
  color: #ffffff;
  border-color: rgba(128, 181, 229, 0.7) !important;
  background: rgba(16, 46, 74, 0.68) !important;
}

.seismic-mode-switch {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  margin: 4px 0 16px;
  padding: 10px 12px;
  border: 1px solid rgba(104, 181, 255, 0.18);
  border-radius: 10px;
  background: rgba(5, 20, 36, 0.42);
}

.seismic-mode-label {
  color: #b9d6f1;
  font-size: 13px;
  letter-spacing: 0.5px;
}

.seismic-mode-switch :deep(.el-radio-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.seismic-mode-switch :deep(.el-radio) {
  margin-right: 0;
  padding: 5px 12px;
  border: 1px solid rgba(104, 181, 255, 0.22);
  border-radius: 999px;
  background: rgba(5, 20, 36, 0.5);
  transition: background 0.2s, border-color 0.2s, box-shadow 0.2s;
}

.seismic-mode-switch :deep(.el-radio__input) {
  display: none;
}

.seismic-mode-switch :deep(.el-radio__label) {
  padding: 0;
  color: #cfe6ff;
  font-size: 13px;
}

.seismic-mode-switch :deep(.el-radio.is-checked) {
  border-color: rgba(83, 190, 255, 0.55);
  background: linear-gradient(135deg, rgba(45, 160, 255, 0.32), rgba(53, 213, 255, 0.18));
  box-shadow: inset 0 0 0 1px rgba(83, 190, 255, 0.35);
}

.seismic-mode-switch :deep(.el-radio.is-checked .el-radio__label) {
  color: #ffffff;
}

.seismic-form {
  display: block !important;
}

.seismic-form-dl {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 18px;
}

.seismic-dl-file-field,
.seismic-dl-row,
.seismic-form-dl .seismic-actions {
  grid-column: 1 / -1;
}

.seismic-dl-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.seismic-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 14px;
}

.seismic-row-top {
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.9fr) minmax(0, 0.9fr);
}

.seismic-row:last-of-type {
  margin-bottom: 0;
}

.seismic-row :deep(.el-form-item) {
  width: 100%;
  margin-bottom: 0;
}

.seismic-row :deep(.el-form-item__content) {
  width: 100%;
  margin-left: 0 !important;
}

@media (max-width: 680px) {
  .inverse-form,
  .seismic-form-dl,
  .seismic-row,
  .seismic-row-top,
  .seismic-dl-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .seismic-dl-file-field,
  .seismic-dl-row,
  .seismic-form-dl .seismic-actions {
    grid-column: auto;
  }

  .model-dialog-title {
    font-size: 19px;
  }
}
</style>
<style>
/* ===== 数值计算模型「查看参数说明」弹窗统一样式 ===== */
.model-help-dialog {
  max-width: 94vw;
  border-radius: 14px;
  overflow: hidden;
  background-color: rgba(5, 15, 44, 0.98) !important;
  background-image: linear-gradient(180deg, rgba(12, 34, 88, 0.94), rgba(4, 11, 32, 0.98)),
    url('../assets/img/fz174.png') !important;
  background-size: cover, cover !important;
  background-position: center, center !important;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(90, 176, 255, 0.35) !important;
}

.model-help-dialog .el-dialog__header {
  margin: 0;
  padding: 16px 24px 12px;
  border-bottom: 1px solid rgba(96, 168, 255, 0.28);
  background: linear-gradient(90deg, rgba(24, 78, 170, 0.55), rgba(10, 30, 80, 0.05));
}

.model-help-dialog .el-dialog__headerbtn {
  top: 14px;
  right: 14px;
  font-size: 18px;
}

.model-help-dialog .el-dialog__headerbtn .el-dialog__close {
  color: #cfe6ff;
}

.model-help-dialog .el-dialog__body {
  padding: 0;
}

.model-help-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-right: 34px;
}

.model-help-title {
  font-size: 20px;
  font-weight: 700;
  color: #eaf4ff;
  letter-spacing: 0.5px;
}

.model-help-subtitle {
  font-size: 12px;
  line-height: 18px;
  color: #7fd4ff;
  border: 1px solid rgba(127, 212, 255, 0.55);
  border-radius: 999px;
  padding: 1px 10px;
  background: rgba(20, 90, 170, 0.25);
  white-space: nowrap;
}

.model-help-dialog .help-body {
  max-height: 62vh;
  overflow-y: auto;
  padding: 8px 26px 26px;
  font-family: 'Microsoft YaHei', Arial, sans-serif;
  font-size: 15px;
  line-height: 1.8;
  color: #cfdcf2;
  scrollbar-width: thin;
  scrollbar-color: #3c8dff rgba(8, 20, 50, 0.6);
}

.model-help-dialog .help-body::-webkit-scrollbar {
  width: 10px;
}

.model-help-dialog .help-body::-webkit-scrollbar-track {
  background: rgba(8, 20, 50, 0.6);
  border-radius: 8px;
}

.model-help-dialog .help-body::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #3c8dff, #1b5fd0);
  border-radius: 8px;
  border: 2px solid rgba(5, 15, 44, 0.9);
}

/* 正文统一覆盖原先写死在标签里的浅色主题颜色 */
.model-help-dialog .help-body *:not(a) {
  color: #cfdcf2 !important;
}

.model-help-dialog .help-body p {
  margin: 10px 0 16px;
}

.model-help-dialog .help-body h2 {
  font-size: 18px !important;
  color: #9fe0ff !important;
  margin: 22px 0 10px !important;
  padding: 6px 0 6px 12px;
  border-left: 3px solid #35a8ff;
  background: linear-gradient(90deg, rgba(36, 110, 200, 0.28), rgba(36, 110, 200, 0));
  border-radius: 0 6px 6px 0;
}

.model-help-dialog .help-body h3 {
  font-size: 16px !important;
  color: #b8e6ff !important;
  margin: 16px 0 8px !important;
}

.model-help-dialog .help-body h4 {
  font-size: 15px !important;
  color: #b8e6ff !important;
}

.model-help-dialog .help-body strong {
  color: #ffd98a !important;
  font-weight: 600;
}

.model-help-dialog .help-body a {
  color: #7fd4ff !important;
  text-decoration: underline;
}

.model-help-dialog .help-body ul,
.model-help-dialog .help-body ol {
  margin: 8px 0 16px;
  padding-left: 24px;
}

.model-help-dialog .help-body li {
  margin-bottom: 6px;
}

.model-help-dialog .help-body li::marker {
  color: #4fb2ff !important;
}

.model-help-dialog .help-body table {
  width: 100%;
  border-collapse: collapse;
  margin: 12px 0 20px;
  font-size: 14px;
  background: rgba(8, 22, 58, 0.72);
}

.model-help-dialog .help-body th,
.model-help-dialog .help-body td {
  border: 1px solid rgba(96, 168, 255, 0.28) !important;
  padding: 9px 12px !important;
  text-align: left;
  vertical-align: top;
}

.model-help-dialog .help-body tr {
  background: transparent !important;
}

.model-help-dialog .help-body tbody tr:first-child td {
  background: rgba(40, 110, 205, 0.38) !important;
  color: #eaf4ff !important;
  font-weight: 600 !important;
}

.model-help-dialog .help-body tbody tr:nth-child(even) td {
  background: rgba(16, 40, 92, 0.4) !important;
}

/* 历史模拟记录表：表头单独着色（边框/字号沿用 help-body 的表格样式） */
.model-help-dialog .help-body .pro-history-table thead th {
  background: rgba(40, 110, 205, 0.45) !important;
  color: #eaf4ff !important;
  font-weight: 600 !important;
}

.model-help-dialog .help-body .pro-history-table th,
.model-help-dialog .help-body .pro-history-table td {
  white-space: nowrap;
  vertical-align: middle;
}

.model-help-dialog .help-body .pro-history-table .history-jobid {
  font-size: 12px;
  opacity: 0.75;
}

.model-help-dialog .help-body img {
  display: block;
  /* 结果示例图占满弹窗宽度，高度只做视口级保护（原来限死 460px，示例图显得偏小） */
  width: 100%;
  height: auto;
  max-width: 100%;
  /* 与正文可视高度（62vh）一致，避免图片被截断 */
  max-height: 62vh;
  cursor: zoom-in;
  margin: 14px auto;
  border-radius: 10px;
  border: 1px solid rgba(96, 168, 255, 0.3);
  /* 弹窗挂在 .box 内，父级 .box img{filter:grayscale(100%)} 会穿透进来把结果示例图变成黑白，这里强制恢复原色 */
  filter: none !important;
  -webkit-filter: none !important;
}

/* 结果示例图点击后的全屏预览层 */
.help-image-preview {
  position: fixed;
  inset: 0;
  z-index: 5000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2vh 2vw;
  background: rgba(2, 8, 24, 0.92);
  cursor: zoom-out;
}

.help-image-preview img {
  max-width: 96vw;
  max-height: 96vh;
  border-radius: 10px;
  border: 1px solid rgba(96, 168, 255, 0.35);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.7);
}

.model-help-dialog .help-body code,
.model-help-dialog .help-body pre {
  font-family: Consolas, 'Courier New', monospace;
  background: rgba(8, 20, 50, 0.85) !important;
  border: 1px solid rgba(96, 168, 255, 0.25);
  border-radius: 6px;
}

.model-help-dialog .help-body code {
  padding: 1px 6px;
}

.model-help-dialog .help-body pre {
  padding: 12px 14px;
  overflow-x: auto;
}

@media (max-width: 1360px) {
  .model-help-dialog .help-body {
    max-height: 58vh;
  }
}
/* 冰川泥石流灾害链风险源判识模型 */
:deep(.el-dialog.gully-dam-dialog) {
  width: min(680px, calc(100vw - 32px)) !important;
}

.gdm-route-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.gdm-route-bar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: center;
  gap: 8px;
  padding: 12px;
  border: 1px solid rgba(80, 184, 255, 0.24);
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(10, 44, 78, 0.72), rgba(7, 25, 45, 0.55));
}

.gdm-route-step {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 8px;
  align-items: center;
  min-width: 0;
}

.gdm-route-step b {
  grid-row: 1 / span 2;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  color: #06192c;
  font-size: 12px;
  background: linear-gradient(135deg, #7fe7ff, #4b8fff);
  box-shadow: 0 0 12px rgba(85, 190, 255, 0.38);
}

.gdm-route-step span {
  color: #e5f5ff;
  font-weight: 700;
  font-size: 13px;
}

.gdm-route-step small {
  color: #8eb8d7;
  font-size: 11px;
}

.gdm-route-bar > i {
  display: none;
}

.gdm-stage-card {
  padding: 14px;
  border: 1px solid rgba(97, 181, 255, 0.2);
  border-radius: 10px;
  background: rgba(4, 18, 33, 0.56);
}

.gdm-stage-heading {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(104, 181, 255, 0.14);
}

.gdm-stage-heading > b {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  color: #81e9ff;
  border: 1px solid rgba(91, 208, 255, 0.48);
  background: rgba(23, 99, 149, 0.2);
}

.gdm-stage-heading > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.gdm-stage-heading strong {
  color: #e6f6ff;
  font-size: 15px;
}

.gdm-stage-heading small {
  color: #8eb8d7;
  font-size: 11.5px;
  line-height: 16px;
}

.gdm-stage-heading > span {
  padding: 4px 9px;
  border-radius: 999px;
  color: #8ceaff;
  font-size: 11px;
  white-space: nowrap;
  background: rgba(36, 143, 211, 0.14);
  border: 1px solid rgba(80, 196, 255, 0.24);
}

.gdm-subtitle {
  margin: 10px 0 6px;
  color: #9fd4f5;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.gdm-grid {
  display: grid;
  gap: 10px 12px;
}

.gdm-grid-5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.gdm-grid-4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.gdm-grid-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.gdm-grid :deep(.el-form-item) {
  margin-bottom: 0;
}

.gdm-matrix {
  display: grid;
  grid-template-columns: 1.2fr 1fr 1fr;
  overflow: hidden;
  border: 1px solid rgba(104, 181, 255, 0.22);
  border-radius: 8px;
}

.gdm-matrix > div {
  display: grid;
  place-items: center;
  min-height: 42px;
  padding: 6px;
  color: #dceeff;
  font-size: 12px;
  border-right: 1px solid rgba(104, 181, 255, 0.14);
  border-bottom: 1px solid rgba(104, 181, 255, 0.14);
}

.gdm-matrix-corner,
.gdm-matrix-head,
.gdm-matrix-rowhead {
  color: #9fc6e6 !important;
  font-weight: 600;
  background: rgba(18, 61, 94, 0.36);
}

.gdm-grade {
  font-weight: 800;
  font-size: 15px !important;
}

.gdm-grade-1 { color: #ff6464 !important; background: rgba(180, 34, 34, 0.2); }
.gdm-grade-2 { color: #ffad42 !important; background: rgba(180, 105, 24, 0.18); }
.gdm-grade-3 { color: #ffe36e !important; background: rgba(154, 130, 21, 0.18); }
.gdm-grade-4 { color: #69e0bf !important; background: rgba(24, 137, 106, 0.16); }

.gdm-implementation-note {
  margin: 10px 0 0;
  padding: 8px 10px;
  border-left: 3px solid rgba(92, 199, 255, 0.55);
  color: #8fb6d3;
  font-size: 11.5px;
  line-height: 17px;
  background: rgba(20, 69, 105, 0.18);
}

@media (max-width: 760px) {
  .gdm-route-bar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gdm-grid-5, .gdm-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gdm-stage-heading { grid-template-columns: auto 1fr; }
  .gdm-stage-heading > span { grid-column: 2; justify-self: start; }
}

:deep(.el-dialog.risk-chain-dialog) {
  width: min(760px, calc(100vw - 32px)) !important;
}

.risk-chain-nav {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 10px;
  margin: 2px 0 12px;
  padding: 8px;
  border: 1px solid rgba(79, 184, 255, 0.22);
  border-radius: 9px;
  background: rgba(7, 28, 48, 0.55);
}

.risk-chain-nav button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 36px;
  border: 1px solid transparent;
  border-radius: 7px;
  color: #9fc6e6;
  background: transparent;
  cursor: pointer;
}

.risk-chain-nav button b {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: #b8d9f2;
  border: 1px solid rgba(117, 182, 229, 0.48);
}

.risk-chain-nav button.active {
  color: #ffffff;
  border-color: rgba(74, 193, 255, 0.48);
  background: linear-gradient(135deg, rgba(35, 116, 180, 0.72), rgba(29, 158, 204, 0.45));
}

.risk-chain-nav button.active b {
  color: #06182b;
  border-color: transparent;
  background: #7fe7ff;
}

.risk-chain-nav button:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.risk-chain-nav > i {
  color: #5dbbec;
  font-style: normal;
}

.risk-chain-stage {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.risk-chain-summary {
  margin-top: 8px;
  padding: 10px 12px;
  border: 1px solid rgba(66, 192, 255, 0.28);
  border-radius: 9px;
  background: rgba(10, 48, 79, 0.48);
}

.risk-chain-summary-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  color: #dff5ff;
  font-weight: 700;
  font-size: 13px;
}

.risk-chain-summary-head button {
  border: none;
  color: #7fe7ff;
  background: transparent;
  cursor: pointer;
  font-size: 12px;
}

.risk-chain-levels {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.risk-chain-levels > div {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.04);
}

.risk-chain-levels b { font-size: 17px; }
.risk-chain-levels span { color: #a6c9e4; font-size: 11px; }
.risk-chain-levels .lv-极高 b { color: #ff6464; }
.risk-chain-levels .lv-高 b { color: #ff9f43; }
.risk-chain-levels .lv-中 b { color: #f3d34a; }
.risk-chain-levels .lv-低 b { color: #4cc9f0; }
.risk-chain-levels .lv-极低 b { color: #2ec4b6; }

.risk-chain-lock {
  margin-top: 8px;
  color: #9fc6e6;
  font-size: 11.5px;
}

.risk-chain-lock b { color: #7fe7ff; }

.risk-chain-empty,
.risk-chain-upload-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 8px 0 14px;
}

.risk-chain-upload-card {
  padding: 11px 12px;
  border: 1px solid rgba(78, 196, 255, 0.24);
  border-radius: 8px;
  background: rgba(17, 65, 101, 0.2);
}

.risk-chain-upload-title {
  margin-bottom: 7px;
  color: #d8f4ff;
  font-size: 12px;
  font-weight: 600;
}

.risk-chain-upload-note {
  margin-top: 6px;
  color: #719bb8;
  font-size: 10.5px;
  line-height: 15px;
}

.risk-chain-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  padding: 8px 10px;
  border: 1px solid rgba(80, 196, 255, 0.25);
  border-radius: 7px;
  color: #9ed9f2;
  background: rgba(15, 64, 102, 0.22);
  font-size: 11.5px;
}

.risk-chain-progress-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #4fd1ff;
  box-shadow: 0 0 10px rgba(79, 209, 255, 0.8);
  animation: risk-chain-pulse 1.1s ease-in-out infinite;
}

@keyframes risk-chain-pulse {
  50% { opacity: 0.35; transform: scale(0.75); }
}

@media (max-width: 720px) {
  .risk-chain-upload-grid { grid-template-columns: 1fr; }
}

.risk-chain-inherit {
  margin-bottom: 4px;
  padding: 8px 10px;
  border-left: 3px solid rgba(78, 196, 255, 0.58);
  color: #91bad8;
  font-size: 11.5px;
  line-height: 17px;
  background: rgba(20, 74, 112, 0.18);
}

.risk-chain-inherit b {
  color: #7fe7ff;
}

.risk-chain-inline-action {
  margin-left: 8px;
  padding: 1px 7px;
  border: 1px solid rgba(78, 196, 255, 0.48);
  border-radius: 4px;
  color: #8bdfff;
  background: transparent;
  cursor: pointer;
  font-size: 11px;
}

.risk-chain-stage2-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  color: #a9cee7;
  font-size: 12px;
}

.risk-chain-stage2-stats b { color: #7fe7ff; font-size: 15px; }

.gully-dam-route-note {
  margin: 0 0 2px;
  padding: 7px 10px;
  border-left: 3px solid rgba(77, 201, 255, 0.65);
  border-radius: 0 6px 6px 0;
  color: #9fd4f5;
  font-size: 12px;
  letter-spacing: 0.3px;
  background: rgba(25, 88, 132, 0.2);
}

.gully-dam-file-hint {
  grid-column: 1 / -1;
  margin-top: -5px;
  color: #8fb6d3;
  font-size: 11.5px;
  line-height: 18px;
}
.gully-dam-file-hint code {
  color: #7fe7ff;
  font-family: Consolas, Monaco, monospace;
}

.gully-dam-wide-field {
  grid-column: 1 / -1;
}
.gully-dam-formula-grid {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  padding: 11px 12px;
  border: 1px solid rgba(104, 181, 255, 0.18);
  border-radius: 8px;
  background: rgba(5, 20, 36, 0.48);
}
.gully-dam-formula-grid > div {
  min-width: 0;
}
.gully-dam-formula-grid span {
  display: block;
  margin-bottom: 5px;
  color: #9fc6e6;
  font-size: 11.5px;
}
.gully-dam-formula-grid code {
  color: #d9ecff;
  font-family: Consolas, Monaco, monospace;
  font-size: 11px;
  line-height: 18px;
  white-space: normal;
  word-break: break-word;
}
</style>
