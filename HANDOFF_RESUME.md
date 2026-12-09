# HANDOFF_RESUME

更新时间：2026-12-09（Asia/Shanghai）

本文件用于在新会话中快速恢复“冰川泥石流灾害链风险源判识平台”上下文。不要重新读取旧会话，不要重跑已完成实验。

## 1. 项目位置

```text
前端：E:\Projects\ZHLXT\demo
后端：E:\Projects\ZHLXT\backend\hd-mao_0322
```

Git 分支：

```text
前端：mao0320
后端：mao-0322
```

## 2. 当前重点任务

重构“沟谷堵江预测模型”为前后端分离：

- 前端只负责参数输入、上传 SHP、接收 GeoJSON、渲染结果。
- 后端执行 SHP 解析、CF 计算和 GeoJSON 生成。
- 输出 GeoJSON 每个要素只保留三个属性：
  ```text
  haz_label
  cf_stat
  cf_threshold
  ```
- 点击结果面弹出这三个字段。
- 点击结果面时增加黄色粗描边。
- 清除实体时同步清除结果图层、点击处理器、描边和图例。

## 3. 后端实现

接口：

```text
POST /admin/user/gully_damming
```

前端代理：

```text
/testapi/admin/user/gully_damming
```

关键文件：

```text
src/main/java/com/xyz/controller/AdminUserController.java
src/main/java/com/xyz/service/GullyDammingService.java
```

接口参数：

- `files`：SHP/DBF/SHX/PRJ/CPG，或完整 ZIP
- `cfThreshold`
- `gammaB`
- `gammaM`

后端行为：

- 保存任务到：
  ```text
  data/gully_damming_jobs/<jobId>/
  ```
- 读取 SHP/DBF。
- 重投影到 `EPSG:4326`。
- 执行 `FR → CF → K → B档 → A×B等级`。
- 结果保存：
  ```text
  data/gully_damming_jobs/<jobId>/result.geojson
  ```
- 返回：
  ```json
  {
    "status": "ok",
    "geojson": "...",
    "summary": {
      "total": 601,
      "computed": 515,
      "excluded": 86,
      "dam": 44,
      "threshold": -8.572,
      "levels": { "I": 18, "II": 26, "III": 76, "IV": 395, "NA": 86 }
    }
  }
  ```

实际案例文件测试结果：

```text
total=601
computed=515
excluded=86
dam=44
I=18, II=26, III=76, IV=395
GeoJSON properties=haz_label,cf_stat,cf_threshold
```

## 4. 前端实现

关键文件：

```text
src/components/LeTh.vue
src/js/gullyDamResultLayer.js
src/views/MapHome.vue
src/services/modelService.js
src/config/riskSourceCatalog.js
```

`LeTh.vue`：

- “灾害链风险源判识”下提供“沟谷堵江预测模型”卡片。
- 用户选择 SHP 配套文件或 ZIP。
- 提交到后端，不再在前端执行算法。
- 接收到 GeoJSON 后触发 `openLayers`。

`gullyDamResultLayer.js`：

- 独立 `GullyDamPredictionResult` 数据源。
- 独立点击处理器。
- 独立弹窗，仅读取：
  ```text
  haz_label
  cf_stat
  cf_threshold
  ```
- 风险等级颜色根据 `haz_label` 判断。
- 点击面后用实体自身 `PolygonHierarchy` 绘制 5px 黄色贴地粗描边。
- 不再按 GeoJSON 数组索引定位描边面。
- 清除实体时通过 `remove()` 完整清理数据源、描边、点击处理器和图例。

`MapHome.vue`：

- 结果管理实例：
  ```js
  gullyDamResultManager
  ```
- 清除实体时调用：
  ```js
  gullyDamResultManager.remove()
  ```
- 静态 WMS 与结果面点击通过空间范围和抑制标记仲裁，避免双弹窗。

## 5. 最近 Git 提交

前端：

```text
029f0cb refactor: remove study area boundary layer
6c25fe8 fix: outline the clicked gully result entity
17aac8e fix: clear gully result state with all entities
0a9aece fix: arbitrate gully result and WMS popup clicks
a3fca91 refactor: move gully damming calculation to backend
```

后端：

```text
52a5d6c1a feat: add backend gully damming calculation API
fcf406816 feat: add color styles for all risk source layers
7cb6f605d feat: add GeoServer styles for risk source layers
```

## 6. 已验证

- 后端 `mvn -q -DskipTests compile` 通过。
- 前端 `npx vite build` 通过。
- 使用 `damming_assessment_601` 实际调用接口通过。
- GeoJSON 属性严格只有三个字段。
- 案例统计与官方交付结果一致。

## 7. 新会话优先验证

1. 重启 Spring Boot 后端，确保 `/admin/user/gully_damming` 生效。
2. 上传 `damming_assessment_601` 的 SHP/DBF/SHX/PRJ/CPG。
3. 检查结果面颜色与图例。
4. 点击具体面：
   - 只出现一个弹窗。
   - 弹窗只有三个字段。
   - 黄色粗描边准确贴合被点击面。
5. 点击“清除实体”后：
   - 结果面消失。
   - 图例消失。
   - 点击原结果区域不再弹窗。
   - 事件处理器不再生效。

## 8. 注意不要误提交

前端当前存在用户文件：

```text
src/assets/img/yellow.png
```

前端还有运行时修改：

```text
src/assets/output/waternet_results1.dbf
```

后端存在大量历史未跟踪目录/ZIP：

```text
data/gully_damming_jobs/
data/Sedongpu_chain_figs/
data/Sedongpu_chain_geotiff/
outputs/
dist/
suanfa/*.zip
```

不要批量 `git add .`，只提交明确修改的源码。

## 9. 新会话建议开场

```text
继续 ZHLXT 冰川泥石流风险源判识平台。
请先读取 E:\Projects\ZHLXT\demo\HANDOFF_RESUME.md，
再检查前端 mao0320、后端 mao-0322 的 git status。
当前任务是验证沟谷堵江预测模型前后端分离后的：
单弹窗、三字段、粗描边定位、清除实体完整清理。
不要重跑已完成实验，不要提交 yellow.png 和历史输出目录。
```