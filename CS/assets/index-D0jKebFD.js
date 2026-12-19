import{f as O}from"./index-BsWINQmM.js";import{a as D,R as g,c as S,b as B,C as _,g as R}from"./Util-BZUGupU-.js";import{p as A,b as z,c as b,f as H}from"./index-DGlSK6iC.js";const k=`// Render\r
const vec3 backgroundColor = vec3(0.2);\r
// Terrain\r
const float transitionTime = 5.0;\r
const float transitionPercent = 0.3;\r
const int octaves = 7;\r
// Water simulation\r
const float attenuation = 0.995;\r
const float strenght = 0.00525;\r
const float minTotalFlow = 0.0001;\r
const float initialWaterLevel = 0.0;\r
const int radius = 5;\r
\r
mat2 rot(in float ang) {\r
    return mat2(cos(ang), -sin(ang), sin(ang), cos(ang));\r
}\r
\r
// hash from Dave_Hoskins https://www.shadertoy.com/view/4djSRW\r
float hash12(vec2 p) {\r
    vec3 p3 = fract(vec3(p.xyx) * .1031);\r
    p3 += dot(p3, p3.yzx + 33.33);\r
    return fract((p3.x + p3.y) * p3.z);\r
}\r
\r
float hash13(vec3 p3) {\r
    p3 = fract(p3 * .1031);\r
    p3 += dot(p3, p3.zyx + 31.32);\r
    return fract((p3.x + p3.y) * p3.z);\r
}\r
\r
// Box intersection by IQ https://iquilezles.org/articles/boxfunctions\r
\r
vec2 boxIntersection(in vec3 ro, in vec3 rd, in vec3 rad, out vec3 oN) {\r
    vec3 m = 1.0 / rd;\r
    vec3 n = m * ro;\r
    vec3 k = abs(m) * rad;\r
    vec3 t1 = -n - k;\r
    vec3 t2 = -n + k;\r
\r
    float tN = max(max(t1.x, t1.y), t1.z);\r
    float tF = min(min(t2.x, t2.y), t2.z);\r
\r
    if(tN > tF || tF < 0.0)\r
        return vec2(-1.0); // no intersection\r
\r
    oN = -sign(rd) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);\r
\r
    return vec2(tN, tF);\r
}\r
\r
vec2 hitBox(vec3 orig, vec3 dir) {\r
    const vec3 box_min = vec3(-0.5);\r
    const vec3 box_max = vec3(0.5);\r
    vec3 inv_dir = 1.0 / dir;\r
    vec3 tmin_tmp = (box_min - orig) * inv_dir;\r
    vec3 tmax_tmp = (box_max - orig) * inv_dir;\r
    vec3 tmin = min(tmin_tmp, tmax_tmp);\r
    vec3 tmax = max(tmin_tmp, tmax_tmp);\r
    float t0 = max(tmin.x, max(tmin.y, tmin.z));\r
    float t1 = min(tmax.x, min(tmax.y, tmax.z));\r
    return vec2(t0, t1);\r
}\r
\r
vec4 blur(sampler2D tex, ivec2 uv) {\r
    int offset = 1;\r
  // 左上\r
    vec4 color = texelFetch(tex, ivec2(uv.x - offset, uv.y - offset), 0) * 0.0947416;\r
  // 上\r
    color += texelFetch(tex, ivec2(uv.x, uv.y - offset), 0) * 0.118318;\r
  // 右上\r
    color += texelFetch(tex, ivec2(uv.x + offset, uv.y + offset), 0) * 0.0947416;\r
  // 左\r
    color += texelFetch(tex, ivec2(uv.x - offset, uv.y), 0) * 0.118318;\r
  // 中\r
    color += texelFetch(tex, ivec2(uv.x, uv.y), 0) * 0.147761;\r
  // 右\r
    color += texelFetch(tex, ivec2(uv.x + offset, uv.y), 0) * 0.118318;\r
  // 左下\r
    color += texelFetch(tex, ivec2(uv.x - offset, uv.y + offset), 0) * 0.0947416;\r
  // 下\r
    color += texelFetch(tex, ivec2(uv.x, uv.y + offset), 0) * 0.118318;\r
  // 右下\r
    color += texelFetch(tex, ivec2(uv.x + offset, uv.y - offset), 0) * 0.0947416;\r
\r
    return color;\r
}\r
\r
vec3 getColorByValue(float v) {\r
    vec3 colorRamp[5];\r
    colorRamp[0] = vec3(55., 149., 196.) / 255.;\r
    colorRamp[1] = vec3(161., 194., 153.) / 255.;\r
    colorRamp[2] = vec3(250., 250., 102.) / 255.;\r
    colorRamp[3] = vec3(250., 146., 55.) / 255.;\r
    colorRamp[4] = vec3(232., 24., 21.) / 255.;\r
    return colorRamp[int(clamp(v / .2, 0., 4.))];\r
}\r
\r
// 在5个颜色之间进行插值的函数\r
vec3 getColorByValue2(float value) {\r
\r
    vec3 colorRamp[5];\r
    colorRamp[0] = vec3(140., 120., 90.) / 255.;\r
    colorRamp[1] = vec3(160., 130., 80.) / 255.;\r
    colorRamp[2] = vec3(140., 100., 55.) / 255.;\r
    colorRamp[3] = vec3(110., 70., 35.) / 255.;\r
    colorRamp[4] = vec3(70., 40., 20.) / 255.;\r
    // 将值限制在[0, 1]范围内\r
    value = clamp(value, 0.0, 1.0);\r
\r
    // 将值映射到[0, 4]的范围（5个颜色段有4个区间）\r
    float scaledValue = value * 4.0;\r
\r
    // 获取当前所在的区间索引\r
    int index = int(floor(scaledValue));\r
\r
    // 获取在当前区间内的插值因子\r
    float t = scaledValue - floor(scaledValue);\r
\r
    // 根据索引进行颜色插值\r
    // 使用if-else而不是动态数组索引，提高兼容性\r
    vec3 color1, color2;\r
\r
    if(index == 0) {\r
        color1 = colorRamp[0];\r
        color2 = colorRamp[1];\r
    } else if(index == 1) {\r
        color1 = colorRamp[1];\r
        color2 = colorRamp[2];\r
    } else if(index == 2) {\r
        color1 = colorRamp[2];\r
        color2 = colorRamp[3];\r
    } else { // index >= 3\r
        color1 = colorRamp[3];\r
        color2 = colorRamp[4];\r
    }\r
\r
    // 线性插值\r
    return mix(color1, color2, t);\r
}\r
\r
// Fog by IQ https://iquilezles.org/articles/fog\r
\r
vec3 applyFog(in vec3 rgb, vec3 fogColor, in float distance) {\r
    float fogAmount = exp(-distance);\r
    return mix(fogColor, rgb, fogAmount);\r
}`,V=`// compute Terrain and update water level 1st pass\r
uniform sampler2D TerrainWaterMap;\r
uniform sampler2D OutFlow;\r
uniform sampler2D heightMap;\r
uniform sampler2D lakeMap;\r
uniform sampler2D waterHeightMap;\r
uniform float iTime;\r
uniform int iFrame;\r
uniform vec4 waterAdd;\r
uniform vec2 resolution;\r
\r
vec2 readHeight(ivec2 p) {\r
    p = clamp(p, ivec2(0), ivec2(ivec2(resolution) - 1));\r
    return texelFetch(TerrainWaterMap, p, 0).xy;\r
}\r
\r
float readTerrain(ivec2 p) {\r
    p = clamp(p, ivec2(0), ivec2(ivec2(resolution) - 1));\r
    return texelFetch(heightMap, p, 0).r;\r
}\r
\r
float readCanFLow(ivec2 p) {\r
    int sum = 0;\r
    for(int i = -radius; i <= radius; i++) for(int j = -radius; j <= radius; j++) {\r
            if(texelFetch(lakeMap, ivec2(p.x, p.y) + ivec2(i, j), 0).r != 0.)\r
                sum++;\r
            if(texelFetch(waterHeightMap, p + ivec2(i, j), 0).r != 0.)\r
                sum++;\r
        }\r
    if(sum > radius * radius / 2)\r
        return 1.;\r
    return 0.;\r
}\r
\r
vec4 readOutFlow(ivec2 p) {\r
    if(p.x < 0 || p.y < 0 || p.x >= ivec2(resolution).x || p.y >= ivec2(resolution).y)\r
        return vec4(0);\r
    return texelFetch(OutFlow, p, 0);\r
}\r
\r
float readinitWater(ivec2 p) {\r
    int lakeRadius = 1;\r
    for(int i = -lakeRadius; i <= lakeRadius; i++) for(int j = -lakeRadius; j <= lakeRadius; j++) {\r
            if(texelFetch(lakeMap, ivec2(p.x, p.y) + ivec2(i, j), 0).r != 0.)\r
                return 1.;\r
        }\r
    return 0.;\r
}\r
\r
void main() {\r
   // Outside ?\r
    if(max(gl_FragCoord.x, gl_FragCoord.y) > float(textureSize))\r
        discard;\r
\r
   // Terrain\r
    vec2 uv = gl_FragCoord.xy / float(textureSize);\r
    float t = iTime / transitionTime;\r
    float terrainElevation = readTerrain(ivec2(gl_FragCoord.xy));\r
   // Water\r
    float waterDept = initialWaterLevel;\r
  //  if(terrainElevation<0.5) waterDept =  initialWaterLevel;\r
  //  else waterDept=0.;\r
\r
    float canFlow;\r
    float fortranData;\r
\r
    if(iFrame != 0) {\r
        ivec2 p = ivec2(gl_FragCoord.xy);\r
        vec2 height = readHeight(p);\r
        vec4 OutFlow = texelFetch(OutFlow, p, 0);\r
        float totalOutFlow = OutFlow.x + OutFlow.y + OutFlow.z + OutFlow.w;\r
        float totalInFlow = 0.0;\r
        totalInFlow += readOutFlow(p + ivec2(1, 0)).z;\r
        totalInFlow += readOutFlow(p + ivec2(0, 1)).w;\r
        totalInFlow += readOutFlow(p + ivec2(-1, 0)).x;\r
        totalInFlow += readOutFlow(p + ivec2(0, -1)).y;\r
        waterDept = height.y - totalOutFlow + totalInFlow;\r
\r
        if(readinitWater(p) != 0. && iFrame < 50)\r
            waterDept += 0.00002;\r
\r
        canFlow = readCanFLow(p);\r
      // fortranData = texelFetch(waterHeightMap, p, 0).r;\r
        fortranData = blur(waterHeightMap, p).r;\r
    }\r
\r
    out_FragColor = vec4(terrainElevation, waterDept, canFlow, fortranData);\r
}`,E=`// Update Outflow 1st pass\r
uniform sampler2D iChannel0;\r
uniform sampler2D iChannel1;\r
uniform sampler2D lakeMap;\r
uniform sampler2D rangeMap;\r
uniform sampler2D waterHeightMap;\r
uniform float iTime;\r
uniform float renderSpeed;\r
uniform int iFrame;\r
vec2 readHeight(ivec2 p) {\r
    p = clamp(p, ivec2(0), ivec2(textureSize - 1));\r
    return texelFetch(iChannel0, p, 0).xy;\r
}\r
\r
float readCanFLow(ivec2 p) {\r
    int sum = 0;\r
    for(int i = -radius; i <= radius; i++) for(int j = -radius; j <= radius; j++) {\r
            if(texelFetch(lakeMap, ivec2(p.x, p.y) + ivec2(i, j), 0).r != 0.)\r
                sum++;\r
            if(texelFetch(waterHeightMap, p + ivec2(i, j), 0).r != 0.)\r
                sum++;\r
        }\r
    if(sum > radius * radius / 2)\r
        return 1.;\r
    return 0.;\r
}\r
\r
float computeOutFlowDir(vec2 centerHeight, ivec2 pos) {\r
    if(readCanFLow(pos) == 0.)\r
        return 0.0;\r
    vec2 dirHeight = readHeight(pos);\r
    return max(0.0, (centerHeight.x + centerHeight.y) - (dirHeight.x + dirHeight.y));\r
}\r
\r
void main() {\r
    ivec2 p = ivec2(gl_FragCoord.xy);\r
   // Init to zero at frame 0\r
    if(iFrame == 0) {\r
        out_FragColor = vec4(0);\r
        return;\r
    }    \r
\r
   // Outside ?\r
    if(max(p.x, p.y) > textureSize)\r
        discard;\r
\r
    vec4 oOutFlow = texelFetch(iChannel1, p, 0);\r
    vec2 height = readHeight(p);\r
    vec4 nOutFlow;\r
    nOutFlow.x = computeOutFlowDir(height, p + ivec2(1, 0));\r
    nOutFlow.y = computeOutFlowDir(height, p + ivec2(0, 1));\r
    nOutFlow.z = computeOutFlowDir(height, p + ivec2(-1, 0));\r
    nOutFlow.w = computeOutFlowDir(height, p + ivec2(0, -1));\r
    nOutFlow = attenuation * oOutFlow + strenght * nOutFlow * renderSpeed;\r
    float totalFlow = nOutFlow.x + nOutFlow.y + nOutFlow.z + nOutFlow.w;\r
    if(totalFlow > minTotalFlow) {\r
        if(height.y < totalFlow) {\r
            nOutFlow = nOutFlow * (height.y / totalFlow);\r
        }\r
    } else {\r
        nOutFlow = vec4(0);\r
    }\r
\r
  // if (readCanFLow(p) ==0.)nOutFlow = vec4(0);\r
  // if (blur(iChannel0, p).b ==0.)nOutFlow = vec4(0);\r
\r
    out_FragColor = nOutFlow;\r
}`,I=`\r
// water level 2nd pass\r
uniform sampler2D iChannel0;\r
uniform sampler2D iChannel1;\r
uniform sampler2D lakeMap;\r
uniform sampler2D waterHeightMap;\r
uniform float iTime;\r
uniform int iFrame;\r
vec2 readHeight(ivec2 p) {\r
    p = clamp(p, ivec2(0), ivec2(textureSize - 1));\r
    return texelFetch(iChannel0, p, 0).xy;\r
}\r
\r
vec4 readOutFlow(ivec2 p) {\r
    if(p.x < 0 || p.y < 0 || p.x >= textureSize || p.y >= textureSize)\r
        return vec4(0);\r
    return texelFetch(iChannel1, p, 0);\r
}\r
\r
float readCanFLow(ivec2 p) {\r
    int sum = 0;\r
    for(int i = -radius; i <= radius; i++) for(int j = -radius; j <= radius; j++) {\r
            if(texelFetch(lakeMap, ivec2(p.x, p.y) + ivec2(i, j), 0).r != 0.)\r
                sum++;\r
            if(texelFetch(waterHeightMap, p + ivec2(i, j), 0).r != 0.)\r
                sum++;\r
        }\r
    if(sum > radius * radius / 2)\r
        return 1.;\r
    return 0.;\r
}\r
\r
void main() {\r
   // Outside ?\r
    if(max(gl_FragCoord.x, gl_FragCoord.y) > float(textureSize))\r
        discard;\r
\r
   // Water\r
    ivec2 p = ivec2(gl_FragCoord.xy);\r
    vec2 height = readHeight(p);\r
    vec4 OutFlow = texelFetch(iChannel1, p, 0);\r
    float totalOutFlow = OutFlow.x + OutFlow.y + OutFlow.z + OutFlow.w;\r
    float totalInFlow = 0.0;\r
    totalInFlow += readOutFlow(p + ivec2(1, 0)).z;\r
    totalInFlow += readOutFlow(p + ivec2(0, 1)).w;\r
    totalInFlow += readOutFlow(p + ivec2(-1, 0)).x;\r
    totalInFlow += readOutFlow(p + ivec2(0, -1)).y;\r
    float waterDept = height.y - totalOutFlow + totalInFlow;\r
\r
  //  waterDept = texelFetch(waterHeightMap, p, 0).r *20. / heightRange *20.;\r
  // waterDept = blur(iChannel0, p).g;\r
\r
    float canFlow = readCanFLow(p);\r
\r
  //  float fortranData = texelFetch(waterHeightMap, p, 0).r;\r
    float fortranData = blur(waterHeightMap, p).r;\r
\r
    out_FragColor = vec4(height.x, waterDept, canFlow, fortranData);\r
}`,P=`\r
// Update Outflow 2nd pass\r
uniform sampler2D iChannel0;\r
uniform sampler2D iChannel1;\r
uniform sampler2D lakeMap;\r
uniform sampler2D rangeMap;\r
uniform sampler2D waterHeightMap;\r
uniform float iTime;\r
uniform float renderSpeed;\r
uniform int iFrame;\r
vec2 readHeight(ivec2 p) {\r
    p = clamp(p, ivec2(0), ivec2(textureSize - 1));\r
    return texelFetch(iChannel0, p, 0).xy;\r
}\r
\r
float readCanFLow(ivec2 p) {\r
    int sum = 0;\r
    for(int i = -radius; i <= radius; i++) for(int j = -radius; j <= radius; j++) {\r
            if(texelFetch(lakeMap, ivec2(p.x, p.y) + ivec2(i, j), 0).r != 0.)\r
                sum++;\r
            if(texelFetch(waterHeightMap, p + ivec2(i, j), 0).r != 0.)\r
                sum++;\r
        }\r
    if(sum > radius * radius / 2)\r
        return 1.;\r
    return 0.;\r
}\r
\r
float computeOutFlowDir(vec2 centerHeight, ivec2 pos) {\r
    if(readCanFLow(pos) == 0.)\r
        return 0.0;\r
    vec2 dirHeight = readHeight(pos);\r
    return max(0.0, (centerHeight.x + centerHeight.y) - (dirHeight.x + dirHeight.y));\r
}\r
\r
void main() {\r
    ivec2 p = ivec2(gl_FragCoord.xy);\r
\r
   // Outside ?\r
    if(max(p.x, p.y) > textureSize)\r
        discard;\r
\r
    vec4 oOutFlow = texelFetch(iChannel1, p, 0);\r
    vec2 height = readHeight(p);\r
    vec4 nOutFlow;\r
    nOutFlow.x = computeOutFlowDir(height, p + ivec2(1, 0));\r
    nOutFlow.y = computeOutFlowDir(height, p + ivec2(0, 1));\r
    nOutFlow.z = computeOutFlowDir(height, p + ivec2(-1, 0));\r
    nOutFlow.w = computeOutFlowDir(height, p + ivec2(0, -1));\r
    nOutFlow = attenuation * oOutFlow + strenght * nOutFlow * renderSpeed;\r
    float totalFlow = nOutFlow.x + nOutFlow.y + nOutFlow.z + nOutFlow.w;\r
    if(totalFlow > minTotalFlow) {\r
        if(height.y < totalFlow) {\r
            nOutFlow = nOutFlow * (height.y / totalFlow);\r
        }\r
    } else {\r
        nOutFlow = vec4(0);\r
    }\r
\r
  //  if (readCanFLow(p) ==0.)nOutFlow = vec4(0);\r
  // if (blur(iChannel0, p).b ==0.)nOutFlow = vec4(0);\r
\r
    out_FragColor = nOutFlow;\r
}`,W=`// === Texture-driven vector field with "unmovable particle culling" ===\r
\r
uniform float iTime;\r
uniform float iTimeDelta;\r
uniform int iFrame;\r
uniform vec2 resolution;\r
uniform sampler2D vectorMap;   // prev state: .xy = last pos, .z = tracer\r
\r
// --- data texture (low-res grayscale) ---\r
uniform sampler2D dataTex;\r
uniform vec2 dataTexSize;   // pixel size of dataTex\r
uniform float dataThreshold; // mask threshold (0 => no data)\r
uniform float gradScale;     // gradient->speed scale\r
uniform int flowMode;      // 0:+∇S, 1:-∇S, 2:⊥LH, 3:⊥RH\r
\r
// --- NEW: kill particles that cannot move (too small gradient/velocity) ---\r
uniform float vKillEps;      // e.g. 1e-4 ~ 1e-3 (tune to dataset)\r
\r
const float pVel = 0.6;\r
const float decay = 0.01;\r
const float spawnRate = 0.005;\r
const int smpDst = 2;\r
\r
const uvec4 shft = uvec4(14U, 15U, 16U, 17U);\r
const float imf = 1.0 / float(0xFFFFFFFFU);\r
\r
vec2 invRes;\r
float frmAdj;\r
\r
// hash (keep)\r
vec4 bjhash128(vec4 p0) {\r
    uvec4 p = floatBitsToUint(p0);\r
    p ^= p >> shft;\r
    p *= uvec4(0xEAF649A9U, 0x6AF649A9U, 0x050C2D35U, 0xAAF649A9U);\r
    p ^= p.yzwx ^ p.zwxy;\r
    p ^= p >> shft.yzwx;\r
    p *= uvec4(0x21F0AAADU, 0x0D0C2D35U, 0xE8F649A9U, 0xD30332D3U);\r
    p ^= p.yzwx ^ p.zwxy;\r
    return vec4(p ^ p >> shft.wxyz) * imf;\r
}\r
\r
// mask sample (RGB equal grayscale)\r
float sampleMask(vec2 uv) {\r
    return texture(dataTex, uv).r;\r
}\r
\r
// central diff gradient\r
vec2 gradientAt(vec2 uv) {\r
    vec2 t = 1.0 / dataTexSize;\r
    float l = texture(dataTex, uv - vec2(t.x, 0.0)).r;\r
    float r = texture(dataTex, uv + vec2(t.x, 0.0)).r;\r
    float d = texture(dataTex, uv - vec2(0.0, t.y)).r;\r
    float u = texture(dataTex, uv + vec2(0.0, t.y)).r;\r
    return 0.5 * vec2(r - l, u - d);\r
}\r
\r
vec2 orientField(vec2 g) {\r
    if(flowMode == 1)\r
        return -g;\r
    if(flowMode == 2)\r
        return vec2(-g.y, g.x);\r
    if(flowMode == 3)\r
        return vec2(g.y, -g.x);\r
    return g;\r
}\r
\r
// neighborhood backtrace (only from movable & valid-data sources)\r
vec2 sc(vec2 pos) {\r
    vec2 uvCenter = pos * invRes;\r
    if(sampleMask(uvCenter) <= dataThreshold)\r
        return vec2(0.0);\r
\r
    for(int i = -smpDst; i <= smpDst; ++i) {\r
        for(int j = -smpDst; j <= smpDst; ++j) {\r
            vec2 spos = pos + vec2(i, j);\r
            vec2 suv = spos * invRes;\r
\r
            // source must have data\r
            if(sampleMask(suv) <= dataThreshold)\r
                continue;\r
\r
            // source must be able to move (non-trivial gradient)\r
            vec2 gS = orientField(gradientAt(suv));\r
            if(length(gS) <= vKillEps)\r
                continue;\r
\r
            vec2 res = texture(vectorMap, suv).xy;\r
            if(all(lessThan(abs(res - pos), vec2(0.5))))\r
                return res;\r
        }\r
    }\r
    return vec2(0.0);\r
}\r
\r
// particle step (culls unmovable ones)\r
vec3 ss(vec2 pos, vec2 scr) {\r
    vec2 uv = pos * invRes;\r
\r
    // must be valid data region\r
    float mask = sampleMask(uv);\r
    if(mask <= dataThreshold)\r
        return vec3(0.0);\r
\r
    // gradient-driven velocity\r
    vec2 g = orientField(gradientAt(uv));\r
    float glen = length(g);\r
\r
    // --- KILL: cannot move if gradient too small ---\r
    if(glen <= vKillEps)\r
        return vec3(0.0);\r
\r
    vec2 vdir = g / glen;\r
    vec2 v = vdir * (gradScale * glen) * pVel * frmAdj;\r
\r
    // spawn only when the field is movable\r
    vec4 hash = bjhash128(vec4(pos, float(iFrame), 1.738765));\r
    if(hash.w <= spawnRate * frmAdj * 800.0 / resolution.x) {\r
        scr = pos + hash.xy;\r
    }\r
\r
    // write next position and mark tracer = 1\r
    return any(greaterThan(scr, vec2(0.0))) ? vec3(scr + v, 1.0) : vec3(0.0);\r
}\r
\r
void main() {\r
    frmAdj = min(1.0, 144.0 * iTimeDelta);\r
    invRes = 1.0 / resolution.xy;\r
\r
    vec2 uv = gl_FragCoord.xy * invRes;\r
    float mask = sampleMask(uv);\r
    float rPrev = texture(vectorMap, uv).z;\r
\r
    // base tracer decay / mask clear\r
    float r = (mask > dataThreshold) ? max(0.0, rPrev - decay * frmAdj) : 0.0;\r
\r
    // backtrace only in data region\r
    vec2 scRes = (mask > dataThreshold) ? sc(gl_FragCoord.xy) : vec2(0.0);\r
    vec3 ssRes = ss(gl_FragCoord.xy, scRes);\r
\r
    // only if a movable particle actually persisted this frame, set tracer to 1\r
    if(ssRes.b > 0.5)\r
        r = 1.0;\r
\r
    out_FragColor = vec4(ssRes.xy, r, 1.0);\r
}\r
`,j=`\r
// Created by David Gallardo - xjorma/2021\r
// License Creative Commons Attribution-NonCommercial-ShareAlike 3.0\r
#define AA\r
#define GAMMA 1\r
uniform sampler2D iChannel0;\r
// uniform sampler2D iChannel1;\r
uniform sampler2D heightMap;\r
uniform sampler2D lakeMap;\r
uniform sampler2D waterHeightMap;\r
uniform sampler2D waterVectorMap;\r
uniform vec4 waterColor;\r
uniform vec4 lightWaterColor;\r
uniform vec2 iResolution;\r
uniform float iTime;\r
uniform int iFrame;\r
uniform bool renderTerrain;\r
uniform bool renderHeatMap;\r
uniform bool renderOriginData;\r
in vec3 vo;\r
in vec3 vd;\r
in vec2 v_st;\r
const vec3 light = vec3(0., 4., 2.);\r
const float boxHeight = 0.45;\r
vec2 getHeight(in vec3 p) {\r
  p = p + .5;\r
  vec2 p2 = p.xz * vec2(float(textureSize)) / iResolution.xy;\r
  p2 = min(p2, vec2(float(textureSize) - 0.5) / iResolution.xy);\r
  vec2 h = texture(iChannel0, p2).xy;\r
  h.y += h.x;\r
  return h - boxHeight;\r
}\r
\r
vec2 getAttr(in vec3 p) {\r
  //  p = (p + 1.0) * 0.5;\r
  p = p + .5;\r
  vec2 p2 = p.xz * vec2(float(textureSize)) / iResolution.xy;\r
  p2 = min(p2, vec2(float(textureSize) - 0.5) / iResolution.xy);\r
  vec2 h = texture(iChannel0, p2).zw;\r
  return h;\r
}\r
\r
vec2 getWaterHeight(in vec3 p) {\r
  //  p = (p + 1.0) * 0.5;\r
  p = p + .5;\r
  vec2 p2 = p.xz * vec2(float(textureSize)) / iResolution.xy;\r
  p2 = min(p2, vec2(float(textureSize) - 0.5) / iResolution.xy);\r
  vec2 h = texture(waterHeightMap, p2).xy;\r
  return h;\r
}\r
\r
vec3 getNormal(in vec3 p, int comp) {\r
  float d = 2.0 / float(textureSize);\r
  //  float d = 2.0 / float(iResolution.xy);\r
  float hMid = getHeight(p)[comp];\r
  float hRight = getHeight(p + vec3(d, 0, 0))[comp];\r
  float hTop = getHeight(p + vec3(0, 0, d))[comp];\r
  return normalize(cross(vec3(0, hTop - hMid, d), vec3(d, hRight - hMid, 0)));\r
}\r
\r
vec4 terrainColor(in vec3 p, in vec3 n, out float spec) {\r
  //  spec = 0.1;\r
  //  vec3 c = vec3(0.21, 0.50, 0.07);\r
  //  float cliff = smoothstep(0.8, 0.3, n.y);\r
  //  c = mix(c, vec3(0.25), cliff);\r
  //  spec = mix(spec, 0.3, cliff);\r
  //  float snow = smoothstep(0.05, 0.25, p.y) * smoothstep(0.5, 0.7, n.y);\r
  //  c = mix(c, vec3(0.95, 0.95, 0.85), snow);\r
  //  spec = mix(spec, 0.4, snow);\r
  //  vec3 t = texture(iChannel1, p.xz * 5.0).xyz;\r
  //  return mix(c, c * t, 0.75);\r
  // return vec4(.22,.49,.91,1.);\r
  // return vec4(p.y);\r
  // return vec4(.62,.79,.91,1.);\r
  // return vec4(0.7176,0.5508,0.0703,1.);\r
  return lightWaterColor;\r
}\r
\r
vec3 undergroundColor(float d) {\r
  vec3 color[4] = vec3[](vec3(0.5, 0.45, 0.5), vec3(0.40, 0.35, 0.25), vec3(0.55, 0.50, 0.4), vec3(0.45, 0.30, 0.20));\r
  d *= 6.0;\r
  d = min(d, 3.0 - 0.001);\r
  float fr = fract(d);\r
  float fl = floor(d);\r
  return mix(color[int(fl)], color[int(fl) + 1], fr);\r
}\r
\r
vec4 Render(in vec3 ro, in vec3 rd) {\r
  vec3 n;\r
  vec3 rayDir = normalize(rd);\r
  vec2 ret = hitBox(ro, rayDir);\r
  if(ret.x > ret.y)\r
    discard;\r
  ret.x = max(ret.x, 0.0);\r
  vec3 p = ro + ret.x * rayDir;\r
\r
  if(ret.x > 0.0) {\r
    vec3 pi = ro + rd * ret.x;\r
    vec4 tc;\r
    tc.a = 1.;\r
    vec3 tn;\r
    float tt = ret.x;\r
    vec2 h = getHeight(pi);\r
    float spec;\r
    if(pi.y < h.x) {\r
      tn = n;\r
      tc.xyz = undergroundColor(h.x - pi.y);\r
      tc.a = 0.;\r
    } else {\r
      for(int i = 0; i < 200; i++) {\r
        vec3 p = ro + rd * tt;\r
        float h = p.y - getHeight(p).x;\r
        if(h < 0.00002 || tt > ret.y)\r
          break;\r
        tt += h * 0.4 * .25;\r
      }\r
      tn = getNormal(ro + rd * tt, 0);\r
      tc = terrainColor(ro + rd * tt, tn, spec);\r
\r
          //  tc.xyz = getColorByValue(getHeight(ro + rd * tt).y);\r
    }\r
    {\r
      vec3 lightDir = normalize(light - (ro + rd * tt));\r
      tc.xyz = tc.xyz * (max(0.0, dot(lightDir, tn)) + 0.3);\r
      spec *= pow(max(0., dot(lightDir, reflect(rd, tn))), 10.0);\r
      tc.xyz += spec;\r
    }\r
    if(tt > ret.y) {\r
      tc.xyz = vec3(0, 0, 0.4);\r
    }\r
    float wt = ret.x;\r
    h = getHeight(pi);\r
    vec3 waterNormal;\r
    if(pi.y < h.y) {\r
      waterNormal = n;\r
    } else {\r
      for(int i = 0; i < 200; i++) {\r
        vec3 p = ro + rd * wt;\r
        float h = p.y - getHeight(p).y;\r
        if(h < 0.00002 || wt > min(tt, ret.y))\r
          break;\r
        wt += h * 0.4 * .25;\r
      }\r
      waterNormal = getNormal(ro + rd * wt, 1);\r
\r
          //  tc.rgb = mix(tc.rgb,vec3(1.,0.,0.),clamp((tt -wt)*10.,0.,1.));\r
    }\r
    if(wt < ret.y) {\r
      float dist = (min(tt, ret.y) - wt);\r
      vec3 p = waterNormal;\r
      vec3 lightDir = normalize(light - (ro + rd * wt));\r
          //  tc.xyz = applyFog( tc.xyz, vec3(0, 0, 0.4), dist * 15.0 * 17.);\r
          //  tc.xyz = applyFog( tc.xyz, vec3(0.7176,0.5508,0.0703), dist * 15.0 * 17.);\r
          //  tc.xyz = applyFog( tc.xyz, vec3(0.359375,0.2578125,0.14453125), dist * 15.0 * 17.);\r
      tc.xyz = applyFog(tc.xyz, waterColor.xyz, dist * 15.0 * 17.);\r
          //  if(renderHeatMap) tc.xyz = applyFog( tc.xyz, getColorByValue(getAttr((ro + rd * wt)).y * 4.), dist * 15.0 * 17.);\r
      float spec = pow(max(0., dot(lightDir, reflect(rd, waterNormal))), 20.0);\r
      if(spec < .01)\r
        spec *= 5.;\r
    } else {\r
      discard;\r
    }\r
    float alpha = 1.;\r
       //  if( h.y > 0.) alpha = 1.;\r
       //  else alpha = 0.;\r
       //  return vec4(tc,alpha);\r
      //  if(tt -wt < minTotalFlow *1. || h.y <=minTotalFlow) tc.a=0.;\r
      //  else tc.a = clamp(h.y / .2 , 0. ,1.) ;\r
\r
    float heatV = texture(waterHeightMap, (ro + rd * tt).xz + .5).x;\r
    if(renderOriginData) {\r
          //  if(heatV < 0.00001 ) discard;\r
      return vec4(heatV);\r
    }\r
    if(renderHeatMap) {\r
      vec3 hColor = getColorByValue2(heatV);\r
      if(heatV < 0.00001)\r
        discard;\r
      return vec4(hColor, 1.);\r
    }\r
\r
    vec4 arrow = texelFetch(waterVectorMap, ivec2((ro + rd * tt + .5).xz * iResolution * 4.), 0);\r
    if(!true) {\r
      if(arrow.a > 0.1 && length(arrow.xyz) > 0.1)\r
        tc.xyz = arrow.xyz;\r
    }\r
\r
    if(!renderTerrain && (tt - wt) < 0.00001)\r
      discard;\r
    return tc;\r
  }\r
  discard;\r
}\r
\r
vec3 vignette(vec3 color, vec2 q, float v) {\r
  color *= 0.3 + 0.8 * pow(16.0 * q.x * q.y * (1.0 - q.x) * (1.0 - q.y), v);\r
  return color;\r
}\r
\r
void main() {\r
  //  vec4 c = texture(waterHeightMap,v_st);\r
  // //  vec4 c = texelFetch(lakeMap, ivec2(gl_FragCoord.xy), 0);\r
  //  out_FragColor = vec4( c.xyz, 1. );\r
  //  return;\r
  vec3 tot = vec3(0.0);\r
  vec3 rayDir = normalize(vd);\r
  vec4 col = Render(vo, rayDir);\r
  tot += col.rgb;\r
  out_FragColor = vec4(tot, 1.);\r
}\r
`,L=async(T,e)=>{const r=[];return e.forEach((i,t)=>{const o=new Promise((a,c)=>{if(i.height=T.scene.sampleHeight(i),!i.height)debugger;if(i.height==null)debugger;a(i),console.log("finshed:"+t)});r.push(o)}),Promise.all(r)};class J{constructor(e){this._viewer=e.viewer,this._width=e.width??1024,this._height=e.height??1024,this.center=e.center,this.level=e.level,this.cellSize=e.cellSize??30,this._resolution=new Cesium.Cartesian2(this._width,this._height),this._vectorScale=4,this._vectorWidth=this._width*this._vectorScale,this._vectorHeight=this._height*this._vectorScale,this._vectorResolution=new Cesium.Cartesian2(this._vectorWidth,this._vectorHeight),this._waterAdd=new Cesium.Cartesian4(0,0,0,0),this.deepWaterColor="#5C4225",this.lightWaterColor="#B78C12",this.renderTerrain=e.renderTerrain??!1,this.renderHeatMap=e.renderHeatMap??!1,this.renderOriginData=e.renderOriginData??!1,this.LakeGeoJson=e.lakeJSON,this.debrisJSON=e.debrisJSON,this.lakeTex=e.lakeTex,this.sourceTex=e.sourceTex,this.lakeName=e.lakeName,this.dataSet=[],this.renderSpeed=1,this.preRender=e.preRender,this.postRender=e.postRender,this.onDataUpdate=e.onDataUpdate}async initData(){const e=await this.initTerrain(this.center,this.level);await this.genDemTexture(e,!0)}async initBox(e){const r=await this.initTerrain(this.center,this.level);await this.genDemTexture(r),this.initShader(),await this.initTexture(),this.initFrameBuffer(),this.initRender()}initTerrain(e,r){const i=[];for(let t=0;t<this._height;t++)for(let o=0;o<this._width;o++){const a=[(o-this._width/2+.5)*this.cellSize,(t-this._height/2+.5)*this.cellSize],c=D(e,a);i.push(Cesium.Cartographic.fromCartesian(c))}return this.lakeName=="YaAn"?L(this._viewer,i):Cesium.sampleTerrain(this._viewer.terrainProvider,r,i)}genDemForModel(e){}loadImage(e){return new Promise((r,i)=>{const t=new Image;t.setAttribute("crossOrigin","anonymous"),t.src=e,t.onload=()=>{r(t)},t.onerror=()=>{i(new Error("图像加载失败"))}})}async genDemTexture(e,r=!1){this.terrainData=e;const i=this._width,t=this._height,o=new Float32Array(i*t*4),a=new Float32Array(i*t*4),c=new ArrayBuffer(i*t*4),n=new ArrayBuffer(i*t*4),v=new ArrayBuffer(i*t*4),u=new ArrayBuffer(i*t*4),p=new DataView(c),m=new DataView(n),d=new DataView(v),y=new DataView(u);let s=0,h=999999;for(let f=0;f<t;f++)for(let x=0;x<i;x++){let l=f*i+x;s=Math.max(e[l].height,s),h=Math.min(e[l].height,h)}function w(f,x,l){return Math.min(Math.max(f,x),l)}for(let f=0;f<t;f++)for(let x=0;x<i;x++){let l=f*i+x;const M=w((e[l].height-h)/(s-h),0,1);o[l*4]=o[l*4+1]=o[l*4+2]=o[l*4+3]=M,p.setInt32(l*4,e[l].height,!1),y.setInt32(l*4,100,!1);const C=A([Cesium.Math.toDegrees(e[l].longitude),Cesium.Math.toDegrees(e[l].latitude)]);r&&(this.LakeGeoJson.features.forEach(F=>{z(C,F)&&(a[l*4]=a[l*4+1]=a[l*4+2]=a[l*4+3]=1,m.setInt32(l*4,80,!1))}),this.debrisJSON.features.forEach(F=>{z(C,F)&&d.setInt32(l*4,10,!1)}))}if(this.demMap=g.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:o}),this.lakeMap=g.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:a}),!r){const f=await S(this.lakeTex);this.lakeMap=new Cesium.Texture({context:this._viewer.scene.frameState.context,source:f,flipY:!1,sampler:new Cesium.Sampler({wrapS:Cesium.TextureWrap.REPEAT,wrapT:Cesium.TextureWrap.REPEAT,magnificationFilter:Cesium.TextureMagnificationFilter.LINEAR,minificationFilter:Cesium.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR})}),this.lakeMap.generateMipmap()}this.waterHeightMap=g.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:a}),this.max=s,this.min=h,this.texData=o,this.demBlob=new Blob([c],{type:"application/octet-stream"}),this.binghuBlob=new Blob([n],{type:"application/octet-stream"}),this.sourceBlob=new Blob([v],{type:"application/octet-stream"}),this.glacierBlob=new Blob([u],{type:"application/octet-stream"}),this.demBuffer=c,this.binghuBuffer=n,this.sourceBuffer=v,this.glacierBuffer=u,this.demBlob=this.genBlobWithHeader(p),this.binghuBlob=this.genBlobWithHeader(m),this.sourceBlob=this.genBlobWithHeader(d),this.glacierBlob=this.genBlobWithHeader(y)}genBlobWithHeader(e){const r=D(this.center,[(-this._width/2+.5)*this.cellSize,(this._height/2+.5)*this.cellSize]),i=D(this.center,[(this._width/2+.5)*this.cellSize,(-this._height/2+.5)*this.cellSize]);B(r,i),Cesium.Cartographic.fromCartesian(r);const t=Cesium.Cartographic.fromCartesian(D(r,[0,-this._height*this.cellSize])),o="+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs",a=Math.floor((Cesium.Math.toDegrees(t.longitude)+180)/6)+1,c=`+proj=utm +zone=${a} +ellps=WGS84 +datum=WGS84 +units=m +no_defs`,[n,v]=O(o,c,[Cesium.Math.toDegrees(t.longitude),Cesium.Math.toDegrees(t.latitude)]),u={ncols:this._width,nrows:this._height,xllcorner:n,yllcorner:v,cellsize:this.cellSize,NODATA_value:-9999,zone:"EPSG:326"+a},p=[`ncols         ${u.ncols}`,`nrows         ${u.nrows}`,`xllcorner     ${u.xllcorner}`,`yllcorner     ${u.yllcorner}`,`cellsize      ${u.cellsize}`,`NODATA_value  ${u.NODATA_value}`].join(`
`),m=[],d=[];for(let s=0;s<this._height;s++){m.length=0;for(let h=0;h<this._width;h++){s*this._width+h;let w=(this._height-1-s)*this._width+h;m.push(e.getInt32(w*4,!1))}d.push(m.join(" "))}const y=`${p}
${d.join(`
`)}`;return new Blob([y],{type:"text/plain;charset=utf-8"})}initShader(){this.Command=`precision highp float;
      const int textureSize = `+this._width+`;
      const float heightRange = `+(this.max-this.min)+";"+k,this.BufferA=V,this.BufferB=E,this.BufferC=I,this.BufferD=P,this.renderShaderSource=j,this.BufferVector=W}async initTexture(){this.texA=g.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._width*this._height*4)}),this.texB=g.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._width*this._height*4)}),this.texC=g.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._width*this._height*4)}),this.texD=g.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._width*this._height*4)}),this.texV=g.createTexture({context:this._viewer.scene.context,width:this._vectorWidth,height:this._vectorHeight,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._vectorWidth*this._vectorHeight*4),sampler:Cesium.Sampler.NEAREST}),this.texV_Temp=g.createTexture({context:this._viewer.scene.context,width:this._vectorWidth,height:this._vectorHeight,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._vectorWidth*this._vectorHeight*4),sampler:Cesium.Sampler.NEAREST})}initFrameBuffer(){const e=this;this.quadGeometry=g.getFullscreenQuad(),this.Buffer_Vector=new _({commandType:"Compute",uniformMap:{iTime:()=>this.iTime,iTimeDelta:()=>this.iTimeDelta,iFrame:()=>this.frame,resolution:()=>this._vectorResolution,vectorMap:()=>this.texV_Temp,dataTex:()=>this.texA,dataTexSize:()=>this._resolution,dataThreshold:()=>.001,gradScale:()=>40,flowMode:()=>1,vKillEps:()=>1e-4},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferVector]}),geometry:this.quadGeometry,outputTexture:this.texV,preExecute:function(){e.Buffer_Vector.commandToExecute.outputTexture=e.texV}}),this.Buffer_Vector_Temp=new _({commandType:"Compute",uniformMap:{iTime:()=>this.iTime,iTimeDelta:()=>this.iTimeDelta,iFrame:()=>this.frame,resolution:()=>this._vectorResolution,vectorMap:()=>this.texV,dataTex:()=>this.texA,dataTexSize:()=>this._resolution,dataThreshold:()=>.001,gradScale:()=>40,flowMode:()=>1,vKillEps:()=>1e-4},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferVector]}),geometry:this.quadGeometry,outputTexture:this.texV_Temp,preExecute:function(){e.Buffer_Vector_Temp.commandToExecute.outputTexture=e.texV_Temp}}),this.Buffer_A=new _({commandType:"Compute",uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,waterAdd:()=>this._waterAdd,resolution:()=>this._resolution,TerrainWaterMap:()=>this.texC,OutFlow:()=>this.texD,heightMap:()=>this.demMap,lakeMap:()=>this.lakeMap,waterHeightMap:()=>this.waterHeightMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferA]}),geometry:this.quadGeometry,outputTexture:this.texA,preExecute:function(){e.Buffer_A.commandToExecute.outputTexture=e.texA}}),this.Buffer_B=new _({commandType:"Compute",uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,renderSpeed:()=>this.renderSpeed,resolution:()=>this._resolution,iChannel0:()=>this.texA,iChannel1:()=>this.texD,lakeMap:()=>this.lakeMap,rangeMap:()=>this.rangeMap,waterHeightMap:()=>this.waterHeightMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferB]}),geometry:this.quadGeometry,outputTexture:this.texB,preExecute:function(){e.Buffer_B.commandToExecute.outputTexture=e.texB}}),this.Buffer_C=new _({commandType:"Compute",uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,resolution:()=>this._resolution,iChannel0:()=>this.texA,iChannel1:()=>this.texB,lakeMap:()=>this.lakeMap,waterHeightMap:()=>this.waterHeightMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferC]}),geometry:this.quadGeometry,outputTexture:this.texC,preExecute:function(){e.Buffer_C.commandToExecute.outputTexture=e.texC}}),this.Buffer_D=new _({commandType:"Compute",uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,renderSpeed:()=>this.renderSpeed,resolution:()=>this._resolution,iChannel0:()=>this.texC,iChannel1:()=>this.texB,lakeMap:()=>this.lakeMap,rangeMap:()=>this.rangeMap,waterHeightMap:()=>this.waterHeightMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferD]}),geometry:this.quadGeometry,outputTexture:this.texD,preExecute:function(){e.Buffer_D.commandToExecute.outputTexture=e.texD}})}initRender(){const e={QZKC:-300,JLC:-300,YaAn:0,XJB:0},r=Cesium.Cartographic.fromCartesian(this.center),i=[Cesium.Math.toDegrees(r.longitude),Cesium.Math.toDegrees(r.latitude),(this.max+this.min)/2+(e[this.lakeName]??0)],t=R(i,[90,0,0],[this._width*this.cellSize,this.max-this.min,this._height*this.cellSize]),o=Cesium.BoxGeometry.fromDimensions({vertexFormat:Cesium.VertexFormat.POSITION_AND_ST,dimensions:new Cesium.Cartesian3(1,1,1)}),a=Cesium.BoxGeometry.createGeometry(o),c=Cesium.GeometryPipeline.createAttributeLocations(a);this.fluidCommand=new _({commandType:"Draw",uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,iResolution:()=>this._resolution,iChannel0:()=>this.texC,heightMap:()=>this.demMap,lakeMap:()=>this.lakeMap,waterHeightMap:()=>this.waterHeightMap,waterVectorMap:()=>this.texV,waterColor:()=>Cesium.Color.fromCssColorString(n.deepWaterColor),lightWaterColor:()=>Cesium.Color.fromCssColorString(n.lightWaterColor),renderTerrain:()=>this.renderTerrain,renderHeatMap:()=>this.renderHeatMap,renderOriginData:()=>this.renderOriginData},geometry:a,modelMatrix:t,attributeLocations:c,vertexShaderSource:new Cesium.ShaderSource({sources:[`
                   in vec3 position;
                   in vec2 st;
                 
                   out vec3 vo;
                   out vec3 vd;
                   out vec2 v_st;
                   void main()
                   {    
                       vo = czm_encodedCameraPositionMCHigh + czm_encodedCameraPositionMCLow;
                       vd = position - vo;
                       v_st = st;
                       gl_Position = czm_modelViewProjection * vec4(position,1.0);
                   }
                   `]}),fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command+this.renderShaderSource]}),rawRenderState:{depthTest:{enabled:!0},blending:Cesium.BlendingState.ALPHA_BLEND}}),this._viewer.scene.primitives.add(this.Buffer_Vector),this._viewer.scene.primitives.add(this.Buffer_Vector_Temp),this._viewer.scene.primitives.add(this.Buffer_A),this._viewer.scene.primitives.add(this.Buffer_B),this._viewer.scene.primitives.add(this.Buffer_C),this._viewer.scene.primitives.add(this.Buffer_D),this._viewer.scene.primitives.add(this.fluidCommand);const n=this;this.time=1,this.frame=0,this.dataSetIdx=0,this.preEvent=()=>{n.preRender&&n.preRender(n)},this.postEvent=()=>{performance.now(),n.time+=.002*n.renderSpeed,n.frame+=.01*n.renderSpeed,n.dataSet.length&&(n.setWaterHeight(n.dataSet[n.dataSetIdx]),n.dataSetIdx=Number.parseInt(n.frame*2),n.dataSetIdx>=n.dataSet.length&&(n.dataSetIdx=n.dataSet.length-1),n.onDataUpdate&&n.onDataUpdate(n)),n.postRender&&n.postRender(n)},this._viewer.scene.preRender.addEventListener(this.preEvent),this._viewer.scene.postRender.addEventListener(this.postEvent)}addWater(e,r){const{theta:i,distance:t}=B(this.center,e),o=t*Math.cos(Cesium.Math.toRadians(i)),a=t*Math.sin(Cesium.Math.toRadians(i));if(Math.abs(o)>this._height*this.cellSize||Math.abs(a)>this._width*this.cellSize){this._waterAdd.w=0;return}const c=parseInt(a/this.cellSize)+this._width/2,n=parseInt(o/this.cellSize)+this._height/2;this._waterAdd.x=c,this._waterAdd.y=this._height-1-n,this._waterAdd.z=r,this._waterAdd.w=1}StopAddWater(){this._waterAdd.w=0}async pushFortronData(e){this.dataSet.push(e.image)}async setWaterHeight(e){const r=await S(e),i=new Cesium.Texture({context:this._viewer.scene.frameState.context,source:r,flipY:!1,sampler:new Cesium.Sampler({wrapS:Cesium.TextureWrap.REPEAT,wrapT:Cesium.TextureWrap.REPEAT,magnificationFilter:Cesium.TextureMagnificationFilter.LINEAR,minificationFilter:Cesium.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR})});i.generateMipmap();const t=this.waterHeightMap;this.waterHeightMap=i,t.destroy()}async loadAscAsWaterHeight(e,r){const t=(await fetch(e).then(s=>s.text())).trim().split(/\r?\n/),o={};for(let s=0;s<6;s++){const h=t[s].trim().split(/\s+/);o[h[0].toLowerCase()]=Number(h[1])}const a=o.ncols,c=o.nrows,n=o.nodata_value,v=new Float32Array(a*c);let u=0;for(let s=6;s<t.length;s++){const h=t[s].trim().split(/\s+/).map(Number);for(const w of h)u<v.length&&(v[u++]=w===n||w===0?-1:w)}const p=[];for(const s of v)s>0&&p.push(s);const m=r||Math.max(...p);this.range=new Cesium.Cartesian2(0,m);const d=new Float32Array(this._width*this._height*4);for(let s=0;s<this._height;s++)for(let h=0;h<this._width;h++){const w=Math.min(a-1,Math.floor(h/this._width*a)),f=Math.min(c-1,Math.floor(s/this._height*c)),x=c-1-f,l=v[x*a+w],M=l<0,C=M?0:Cesium.Math.clamp(l/m,0,1),F=(s*this._width+h)*4;d[F]=C,d[F+1]=C,d[F+2]=C,d[F+3]=M?0:1}const y=g.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:d});this.waterHeightMap&&this.waterHeightMap.destroy(),this.waterHeightMap=y,console.log("[WaterSimulate] ASC",a,"x",c,"→",this._width,"x",this._height,"max:",m.toFixed(2))}async getInundation(e){const r=this;return new Promise((t,o)=>{N(r.dataSet[Math.floor(r.dataSetIdx/15)]).then(a=>{const c=[];for(let u=0;u<r._height;u++)for(let p=0;p<r._width;p++){u*r._width+p;let m=(r._height-1-u)*r._width+p;if(a[m*4]!=0&&a[m*4+1]!=0&&a[m*4+2]!=0){const d=[(p-r._width/2+.5)*r.cellSize,(u-r._height/2+.5)*r.cellSize],y=D(r.center,d),s=Cesium.Cartographic.fromCartesian(y);c.push(A([Cesium.Math.toDegrees(s.longitude),Cesium.Math.toDegrees(s.latitude)]))}}const n={units:"miles",maxEdge:10},v=b(H(c),n);t(v)})})}remove(){this._viewer.scene.primitives.remove(this.fluidCommand),this._viewer.scene.primitives.remove(this.Buffer_D),this._viewer.scene.primitives.remove(this.Buffer_C),this._viewer.scene.primitives.remove(this.Buffer_B),this._viewer.scene.primitives.remove(this.Buffer_A),this._viewer.scene.primitives.remove(this.Buffer_Vector_Temp),this._viewer.scene.primitives.remove(this.Buffer_Vector),this._viewer.scene.preRender.removeEventListener(this.preEvent),this._viewer.scene.postRender.removeEventListener(this.postEvent)}}const N=async T=>new Promise((r,i)=>{const t=new Image;t.onload=function(){const o=document.createElement("canvas");o.width=t.width,o.height=t.height;const a=o.getContext("2d");a.drawImage(t,0,0);const n=a.getImageData(0,0,o.width,o.height).data;r(n)},t.src=T});export{J as default};
