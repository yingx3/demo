# HANDOFF_RESUME

更新时间：2026-12-14（Asia/Shanghai）

用途：新会话先读取本文件恢复项目上下文。不要重新读取旧对话，不要重跑已完成实验，不要删除 Git 历史或数据文件。

## 1. 项目位置

```text
前端：E:\Projects\ZHLXT\demo
后端：E:\Projects\ZHLXT\backend\hd-mao_0322
```

当前分支与基线：

```text
前端分支：mao0320
前端最新提交：3950591 chore: rename resource risk-source data node
后端分支：mao-0322
后端最新提交：96e2df73b fix: use latest 3d renderer data for alpha regulation results
```

两个仓库都不是批量提交模式。只提交明确修改的源码，不要 `git add .`。

## 2. 用户偏好与约束

- 使用中文沟通。
- 在当前分支直接开发，边开发边提交、推送。
- 涉及渲染、数据、时序的大改动，先分析方案，再动代码。
- 修改共享渲染代码时必须保留旧功能默认路径，不能为了新需求破坏已有模型。
- 新功能默认只影响目标入口，旧入口保持兼容。
- 视觉/三维改动要尽量用真实 Cesium 页面验证，不只看源码。
- 大文件数据、历史运行结果和无关图片不要误提交。

## 3. 当前未提交状态

前端 `src/components/LeTh.vue` 当前有未提交改动：

- 模型显示名称已局部改为“堵江溃决灾害链模型”（菜单、弹窗标题、渲染标签、提示文案）。
- 另有用户原有开关文案改动：`avainitCesiumFill` 的 active-text 从 `Cesium` 改为 `开启`。
- 这两类改动不要盲目混在一起提交；开关文案不是本轮渲染任务内容。

前端 `src/views/MapHome.vue` 当前有未提交改动：

- `kuijueLayers` 默认标签已改为“堵江溃决灾害链模型”，与上述模型更名对应。

前端还有大量无关变更，禁止批量提交：

```text
CS/ 构建产物
src/assets/output/waternet_results1.dbf
backups/
src/assets/img/yellow.png
```

后端已跟踪源码当前相对远端同步；历史任务目录、输出目录和其他未跟踪数据不要批量加入 Git。

## 4. 稳定完成的技术基线

### ASC 三维渲染

核心文件：

```text
src/js/ascMeshRenderer.js
src/js/ascVolumeRenderer.js
src/js/ascVolumeModel.js
src/js/ascMeshGeometry.js
src/js/ascTerrainAlignment.js
src/js/ascWorldBoundingSphere.js
src/js/shaders/ascMesh.frag.glsl
src/js/shaders/ascVolume.frag.glsl
```

稳定原则：

- ASC 几何在局部坐标构建，`modelMatrix` 负责定位；包围球必须转换为世界坐标，不能直接把局部 `geometry.boundingSphere` 交给 Cesium 视锥剔除。
- `terrain.asc` 与流量帧必须网格一致。
- 地形采样、网格侧壁、内部干洞过滤、NODATA 处理等修复不要回退。
- 三维网格优先，体积射线为第二分支，贴地影像为最终兜底。
- 所有模型入口最终复用 `tryRenderDynamics3D`，不要复制整套三维渲染器。

### 阶段调色板

核心文件：

```text
src/js/ascPalettes.js
src/js/shaders/ascPalette.glsl
```

当前约定：

- 泥石流段沿用原褐橙/红褐色。
- 堰塞湖：深青绿色系。
- 溃决洪水：深青绿色系，略亮于湖体。
- 泥石流到堰塞湖、堰塞湖到溃决洪水按帧颜色平滑过渡。
- 不传 `paletteProvider` 的旧模型继续走原 `Command.glsl` 默认色带。
- 目前只有 `kuijueLayers` 传入 `kuijuePaletteForTime`。
- 图例随阶段标题和色带切换。

### 溃决洪水灾害链数据

目录：

```text
E:\Projects\ZHLXT\backend\hd-mao_0322\suanfa\kuijue
```

已完成：

- 将原 30 帧扩展为 44 帧，新增 `Depth11–24` 中间过渡帧。
- 过渡由地形约束的前锋推进、源区收缩和湖体增长组成，不是简单线性淡入淡出。
- `frames_meta.json` 已包含新增帧。
- 大体积 ASC 文件保留在本地工作区，未随 Git 提交；生成脚本和测试已提交：
  ```text
  scripts/kuijue_transition.py
  scripts/kuijue_transition_test.py
  ```

### 冰岩崩与断链调控结果

- 冰岩崩历史回放通过 `AscMeshRenderer` 渲染。
- 冰岩崩断链调控实时/历史结果走 `proLayers`，与冰岩崩灾害链全过程渲染链路一致。
- 断链调控三维结果中增加 `drawRegulationZones(meta.terrainEdits)`，显示拦挡/开槽范围示意。
- 修复 `ProTerrainPublisher`：调控任务输入为 `zl.txt / zb.txt` 时也能发布匹配的 `frames/terrain.asc`。

特殊历史任务：

```text
E:\softwares\nginx-1.26.2\nginx-1.26.2\html\pro\pro_1794807539304_b62e695e\frames
```

该任务原来的 `terrain.asc` 与流量帧网格不一致（`388×336` vs `352×379`），当前已替换为任务 `inputs/zl.txt` 对应的 `352×379` 地形，旧文件备份为：

```text
terrain.asc.mismatch.bak
```

该任务 `frames_meta.json` 已补齐 `terrainFile / terrainMin / terrainMax / volumeMin / volumeMax / frameLabels / renderMode`。

### 冰川泥石流沿程调控

- 前端实时与历史结果走 `alphaLayers`，与“冰川泥石流灾害链全过程模拟”使用同一 `betaLayers → tryRenderDynamics3D → AscMeshRenderer` 链路。
- 后端 `AvaflowAlphaController` 读取旧 `history_meta.json` 时，会根据 `frames/terrain.asc` 重新补齐地形三维元数据，避免历史结果回退到贴地渲染。
- 真实验证结果：沿程调控历史结果创建 `AscMeshRenderer`、42 个渲染状态和拦挡范围示意。

## 5. 界面与功能状态

### 模型名称和菜单

当前菜单顺序：

```text
冰川泥石流灾害链全过程模拟
冰岩崩灾害链全过程模拟
泥石流—堰塞湖—溃决洪水灾害链模拟
```

最新用户要求：将第三个模型统一改名为：

```text
堵江溃决灾害链模型
```

此更名已在工作树中局部修改，但尚未提交，恢复后先检查 `git diff -- src/components/LeTh.vue src/views/MapHome.vue`。

### 资源目录

- `RISK_SOURCE_TREE_NODE` 的显示名称已从“灾害链风险源判识”改为“灾害风险数据”。
- 只改显示名称，节点 ID 和加载逻辑不变。

### 常用点位

已实现：

- 易贡、色东普为内置常用点位，不可删除。
- 用户可以输入经纬度并保存自定义常用点位。
- 自定义点位显示 `×` 删除按钮。
- 使用 `localStorage` 的 `zhlxt.spatialFavoritePoints.v1` 持久化。
- 增加名称、坐标重复校验，越界校验和最多 30 个自定义点限制。

### 溃决洪水三阶段参数

“泥石流—堰塞湖—溃决洪水灾害链模拟”弹窗已分为：

1. 堰塞湖形成：初始水深、上游入湖流量、泥沙体积分数、坝体渗透系数。
2. 溃口发展与溃决：溃决总水量、初始溃口宽度、溃口下切速率、坝体曼宁糙率。
3. 溃决洪水传播：网格分辨率、模拟总时长、下游河床坡度、洪水峰值流量。

这些新增输入目前只用于界面展示，不参与现有示例帧计算逻辑。

## 6. 常用验证命令

前端：

```powershell
node src\js\ascPalettes.test.js
node src\js\ascVolumeModel.test.js
node src\js\ascWorldBoundingSphere.test.js
node src\js\ascMeshGeometry.test.js
node src\js\ascTerrainAlignment.test.js
node src\js\ascTerrainSampling.test.js
node src\js\ascMeshPlayback.test.js
node src\js\ascMeshTransform.test.js
node src\utils\spatialFavorites.test.js
node .\node_modules\vite\bin\vite.js build
```

后端：

```powershell
mvn -q -Dtest=ProTerrainPublisherTest,AvaflowAlphaTerrainMetadataTest,AscVolumeMetadataTest test
```

`vite build` 和浏览器验证在沙箱内可能遇到 `spawn EPERM` / 权限不足，需要按要求申请沙箱外执行。真实 Cesium 验证可使用临时无头 Chrome；验证完毕关闭进程。

## 7. 新会话建议开场

```text
继续 ZHLXT 冰岩崩/泥石流/堰塞湖/溃决洪水灾害链平台开发。
先读取 E:\Projects\ZHLXT\demo\HANDOFF_RESUME.md，
检查前端 mao0320 和后端 mao-0322 的 git status、最新提交和未提交改动。
优先确认当前未提交的“堵江溃决灾害链模型”更名以及 LeTh.vue 中不能混入的开关文案改动。
不要重跑已经完成的溃决洪水中间帧和三维渲染实验，不要提交 CS/、备份和无关数据文件。
```