import{a as S,R as p,C as F,g as H,b,c as D}from"./Util-BZUGupU-.js";import{C as P}from"./Command-DUEtZoVU.js";import{p as O,b as z,c as E,f as I}from"./index-EmlZ_4Cy.js";import"./index-CnY1PnFB.js";const k=`\r
// compute Terrain and update water level 1st pass\r
uniform sampler2D TerrainWaterMap;\r
uniform sampler2D OutFlow;\r
uniform sampler2D heightMap;\r
uniform sampler2D lakeMap;\r
uniform sampler2D rangeMap;\r
uniform sampler2D waterHeightMap;\r
uniform float iTime;\r
uniform int iFrame;\r
uniform vec4 waterAdd;\r
uniform vec2 resolution;\r
uniform vec4 range;\r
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
            if(texelFetch(rangeMap, p + ivec2(i, j), 0).r != 0.)\r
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
            if(texelFetch(lakeMap, p + ivec2(i, j), 0).r != 0.)\r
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
\r
        // float debris = texelFetch(waterHeightMap, p, 0).r * 5. / heightRange;\r
        float debris = texture(waterHeightMap, uv).r * (range.y - range.x) / heightRange;\r
\r
        float waterDept = height.y - totalOutFlow + totalInFlow;\r
        if(waterDept < debris)\r
            waterDept = debris;\r
\r
        if(readinitWater(p) != 0. && iFrame < 5)\r
            waterDept += 0.00002;\r
\r
        canFlow = readCanFLow(p);\r
\r
        fortranData = blur(waterHeightMap, p).r;\r
    }\r
\r
    out_FragColor = vec4(terrainElevation, waterDept, canFlow, fortranData);\r
}`,L=`\r
// Update Outflow 1st pass\r
uniform sampler2D iChannel0;\r
uniform sampler2D iChannel1;\r
uniform sampler2D waterHeightMap;\r
uniform sampler2D rangeMap;\r
uniform float iTime;\r
uniform int iFrame;\r
vec2 readHeight(ivec2 p) {\r
    p = clamp(p, ivec2(0), ivec2(textureSize - 1));\r
    return texelFetch(iChannel0, p, 0).xy;\r
}\r
\r
float readCanFLow(ivec2 p) {\r
    int sum = 0;\r
    for(int i = -radius; i <= radius; i++) for(int j = -radius; j <= radius; j++) {\r
            if(texelFetch(rangeMap, p + ivec2(i, j), 0).r != 0.)\r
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
    nOutFlow = attenuation * oOutFlow + strenght * nOutFlow;\r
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
\r
    out_FragColor = nOutFlow;\r
}`,N=`\r
// water level 2nd pass\r
uniform sampler2D iChannel0;\r
uniform sampler2D iChannel1;\r
uniform sampler2D rangeMap;\r
uniform sampler2D waterHeightMap;\r
uniform vec4 range;\r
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
            if(texelFetch(rangeMap, p + ivec2(i, j), 0).r != 0.)\r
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
    vec2 uv = gl_FragCoord.xy / float(textureSize);\r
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
\r
    // float debris = texelFetch(waterHeightMap, p, 0).r * 5. / heightRange;\r
    float debris = texture(waterHeightMap, uv).r * (range.y - range.x) / heightRange;\r
    float waterDept = height.y - totalOutFlow + totalInFlow;\r
    if(waterDept < debris)\r
        waterDept = debris;\r
\r
    float canFlow = readCanFLow(p);\r
\r
    float fortranData = blur(waterHeightMap, p).r;\r
\r
    out_FragColor = vec4(height.x, waterDept, canFlow, fortranData);\r
}`,V=`\r
// Update Outflow 2nd pass\r
uniform sampler2D iChannel0;\r
uniform sampler2D iChannel1;\r
uniform sampler2D waterHeightMap;\r
uniform sampler2D rangeMap;\r
uniform float iTime;\r
uniform int iFrame;\r
vec2 readHeight(ivec2 p) {\r
    p = clamp(p, ivec2(0), ivec2(textureSize - 1));\r
    return texelFetch(iChannel0, p, 0).xy;\r
}\r
\r
float readCanFLow(ivec2 p) {\r
    int sum = 0;\r
    for(int i = -radius; i <= radius; i++) for(int j = -radius; j <= radius; j++) {\r
            if(texelFetch(rangeMap, p + ivec2(i, j), 0).r != 0.)\r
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
    nOutFlow = attenuation * oOutFlow + strenght * nOutFlow;\r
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
\r
    out_FragColor = nOutFlow;\r
}`,W=`uniform ivec2 rect;\r
uniform sampler2D rangeMap;\r
uniform sampler2D waterHeightMap;\r
void main() {\r
   // Outside ?\r
    if(max(gl_FragCoord.x, gl_FragCoord.y) > float(textureSize))\r
        discard;\r
\r
    ivec2 p = ivec2(gl_FragCoord.xy);\r
    ivec2 p2 = ivec2(gl_FragCoord.xy);\r
    if(rect.x > rect.y)\r
        p2.y -= (rect.x - rect.y) / 2;\r
    else\r
        p2.x -= (rect.y - rect.x) / 2;\r
    float canFlow = 0.;\r
    if(texelFetch(rangeMap, p, 0).r != 0.)\r
        canFlow = 1.;\r
    if(texelFetch(waterHeightMap, p2, 0).r != 0.)\r
        canFlow = 1.;\r
\r
    out_FragColor = vec4(vec3(canFlow), 1.);\r
}`,G=`\r
// Created by David Gallardo - xjorma/2021\r
// License Creative Commons Attribution-NonCommercial-ShareAlike 3.0\r
#define AA\r
#define GAMMA 1\r
uniform sampler2D iChannel0;\r
// uniform sampler2D iChannel1;\r
uniform sampler2D heightMap;\r
uniform sampler2D rangeMap;\r
uniform sampler2D waterHeightMap;\r
uniform sampler2D phase2;\r
uniform sampler2D phase3;\r
uniform vec4 waterColor;\r
uniform vec4 lightWaterColor;\r
uniform vec2 iResolution;\r
uniform float iTime;\r
uniform int iFrame;\r
uniform bool renderTerrain;\r
uniform bool renderHeatMap;\r
// Pre-computed frame mode: draw the depth map straight from the texture, no ray-march.\r
uniform bool renderDirectFrames;\r
// Image-based frame sets store the normalised depth as a raw IEEE-754 float32 inside RGBA8.\r
uniform bool renderPackedFrames;\r
float unpackFloat(vec4 texel) {\r
  // 24-bit integer packed into RGB (little endian), alpha kept at 1.0 to avoid\r
  // the premultiplied-alpha rounding that would corrupt a byte-exact float32 layout.\r
  float q = texel.r * 255.0 + texel.g * 255.0 * 256.0 + texel.b * 255.0 * 65536.0;\r
  return q / 16777215.0;\r
}\r
uniform bool renderOriginData;\r
uniform bool renderOriginData2;\r
uniform bool renderOriginData3;\r
in vec3 vo;\r
in vec3 vd;\r
in vec2 v_st;\r
const vec3 light = vec3(0., 4., 2.);\r
const float boxHeight = 0.45;\r
vec2 getHeight(in vec3 p) {\r
  //  p = (p + 1.0) * 0.5;\r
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
  if(ret.y < 0.0)\r
    discard;\r
  ret.x = max(ret.x, 0.0);\r
\r
  // ---- Pre-computed frame modes: sample the depth texture and return BEFORE the ----\r
  // ---- terrain / water ray-march. The flat DEM used by initBoxFlat() has max == min, ----\r
  // ---- so its normalised value is NaN; running the ray-march first makes wt NaN and ----\r
  // ---- the "if(wt < ret.y)" test discards every fragment (frames load, nothing shows). ----\r
  if(renderPackedFrames) {\r
    vec3 ppos = clamp(ro + rd * ret.x, vec3(-0.5), vec3(0.5));\r
    vec2 puv = clamp(ppos.xz + 0.5, vec2(0.0), vec2(1.0));\r
    float packedV = unpackFloat(texture(waterHeightMap, puv));\r
    if(packedV < 0.00001)\r
      discard;\r
    // 整个过程的最大流深远大于单帧最大流深，线性映射会几乎透明，这里抬一下低值可见度\r
    float visV = pow(clamp(packedV, 0.0, 1.0), 0.6);\r
    return vec4(getColorByValue(visV), smoothstep(0.0, 1.0, visV));\r
  }\r
  if(renderDirectFrames) {\r
    vec3 dpos = clamp(ro + rd * ret.x, vec3(-0.5), vec3(0.5));\r
    vec2 duv = (dpos.xz + 0.5) * vec2(float(textureSize)) / iResolution.xy;\r
    duv = clamp(duv, vec2(0.0), vec2(1.0));\r
    float directV = texture(waterHeightMap, duv).x;\r
    if(directV < 0.00001)\r
      discard;\r
    return vec4(getColorByValue(directV), smoothstep(0.0, 1.0, directV));\r
  }\r
\r
  vec3 p = ro + ret.x * rayDir;\r
\r
  if(ret.x > 0.0) {\r
    vec3 pi = ro + rd * ret.x;\r
    vec4 tc;\r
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
    }\r
    if(wt < ret.y) {\r
      float dist = (min(tt, ret.y) - wt);\r
      vec3 p = waterNormal;\r
      vec3 lightDir = normalize(light - (ro + rd * wt));\r
      tc.xyz = applyFog(tc.xyz, waterColor.xyz, dist * 15.0 * 17.);\r
      float spec = pow(max(0., dot(lightDir, reflect(rd, waterNormal))), 20.0);\r
      if(spec < .01)\r
        spec *= 5.;\r
    } else {\r
      discard;\r
    }\r
    float alpha = 1.;\r
\r
    float heatV = texture(waterHeightMap, (ro + rd * tt).xz + .5).x;\r
    // float heatV = texture(rangeMap, (ro + rd * tt).xz + .5).x;\r
\r
    if(renderOriginData3) {\r
      return texture(phase3, (ro + rd * tt).xz + .5);\r
    }\r
    if(renderOriginData2) {\r
      return texture(phase2, (ro + rd * tt).xz + .5);\r
    }\r
\r
    if(renderOriginData) {\r
          //  if(heatV < 0.00001 ) discard;\r
      return vec4(vec3(heatV), 1.);\r
    }\r
    // 预计算帧分支已提前到光线步进之前（见 Render 开头）\r
\r
\r
    if(renderHeatMap) {\r
      if(heatV < 0.00001)\r
        discard;\r
\r
      vec3 hColor = getColorByValue(heatV);\r
      float alpha = smoothstep(0.0, 1.0, heatV);\r
\r
      return vec4(hColor, alpha);\r
    }\r
\r
    if(!renderTerrain && (tt - wt) < 0.0008)\r
      tc.a = 0.;\r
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
  // vec4 c = texture(rangeMap, v_st);\r
  // // out_FragColor = getVectorColor(v_st);\r
  // out_FragColor = vec4(c.xyz, 1.);\r
  // return;\r
\r
  vec3 tot = vec3(0.0);\r
  vec3 rayDir = normalize(vd);\r
  vec4 col = Render(vo, rayDir);\r
  tot += col.rgb;\r
  out_FragColor = vec4(tot, col.a);\r
}\r
`,j=async(y,e)=>{const t=[];return e.forEach((r,i)=>{const a=new Promise((o,s)=>{if(r.height=y.scene.sampleHeight(r),!r.height)debugger;if(r.height==null)debugger;o(r),console.log("finshed:"+i)});t.push(a)}),Promise.all(t)};class K{constructor(e){this._viewer=e.viewer,this._width=e.width??1024,this._height=e.height??1024,this.cellSize=e.cellSize??30,this.rect=new Cesium.Cartesian2(e.rect[0],e.rect[1]),this._resolution=new Cesium.Cartesian2(this._width,this._height),this._waterAdd=new Cesium.Cartesian4(0,0,0,0),this.deepWaterColor=e.deepWaterColor??"#5C4225",this.lightWaterColor=e.lightWaterColor??"#B78C12",this.renderTerrain=e.renderTerrain??!1,this.renderHeatMap=e.renderHeatMap??!1,this.renderOriginData=e.renderOriginData??!1,this.renderOriginData2=e.renderOriginData2??!1,this.renderOriginData3=e.renderOriginData3??!1,this.renderDirectFrames=e.renderDirectFrames??!1,this.renderPackedFrames=e.renderPackedFrames??!1,this.LakeGeoJson=e.debrisJSON,this.lakeName=e.lakeName,this.range=new Cesium.Cartesian2(e.range[0],e.range[1]),this.dataSet=[],this.dataSet2=[],this.dataSet3=[],this.renderSpeed=1,this.preRender=e.preRender,this.postRender=e.postRender,this.onDataUpdate=e.onDataUpdate}async initBoxFlat(e){this.center=e.center,this.flatMinThickness=Number.isFinite(Number(e.minThickness))?Number(e.minThickness):20,this.heightOffsetOverride=0,this.renderPackedFrames=e.renderPackedFrames===!0,this.renderDirectFrames=!this.renderPackedFrames&&e.renderDirectFrames!==!1;const t=Number.isFinite(Number(e.terrainHeight))?Number(e.terrainHeight):0,r=Cesium.Cartographic.fromCartesian(this.center),i=r.longitude,a=r.latitude,o=new Array(this._width*this._height);for(let s=0;s<o.length;s++)o[s]={height:t,longitude:i,latitude:a};await this.genDemTexture(o),this.initShader(),await this.initTexture(),this.initFrameBuffer(),this.initRender()}async initBox(e){this.center=e.center;const t=this.lakeName=="YaAn"?YaAnHeight:await this.initTerrain(e.center,e.level);await this.genDemTexture(t),this.initShader(),await this.initTexture(),this.initFrameBuffer(),this.initRender()}initTerrain(e,t){const r=[];for(let i=0;i<this._height;i++)for(let a=0;a<this._width;a++){const o=[(a-this._width/2+.5)*this.cellSize,(i-this._height/2+.5)*this.cellSize],s=S(e,o);r.push(Cesium.Cartographic.fromCartesian(s))}return this.lakeName=="YaAn"?j(this._viewer,r):Cesium.sampleTerrain(this._viewer.terrainProvider,t,r)}genDemForModel(e){}loadImage(e){return new Promise((t,r)=>{const i=new Image;i.setAttribute("crossOrigin","anonymous"),i.src=e,i.onload=()=>{t(i)},i.onerror=()=>{r(new Error("图像加载失败"))}})}async genDemTexture(e){this.terrainData=e;const t=this._width,r=this._height,i=new Float32Array(t*r*4),a=new Float32Array(t*r*4);let o=0;const s=300,n=new ArrayBuffer(t*r*4),f=new ArrayBuffer(t*r*4),c=new ArrayBuffer(t*r*4),u=new ArrayBuffer(t*r*4),w=new DataView(n),C=new DataView(f),l=new DataView(c),m=new DataView(u);let x=0,v=999999;for(let g=0;g<r;g++)for(let d=0;d<t;d++){let h=g*t+d;x=Math.max(e[h].height,x),v=Math.min(e[h].height,v)}function M(g,d,h){return Math.min(Math.max(g,d),h)}for(let g=0;g<r;g++)for(let d=0;d<t;d++){let h=g*t+d,_=(r-1-g)*t+d;const T=x-v,B=T>1e-6?M((e[h].height-v)/T,0,1):.5;i[h*4]=i[h*4+1]=i[h*4+2]=i[h*4+3]=B,w.setInt32(_*4,e[h].height,!1),m.setInt32(_*4,100,!1);const A=O([Cesium.Math.toDegrees(e[h].longitude),Cesium.Math.toDegrees(e[h].latitude)]);this.LakeGeoJson.features.forEach(R=>{z(A,R)&&(a[h*4]=a[h*4+1]=a[h*4+2]=a[h*4+3]=1,C.setInt32(_*4,80,!1),o<s&&(l.setInt32(_*4,10,!1),o++))})}this.demMap=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:i}),this.lakeMap=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:a}),this.waterHeightMap=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:a}),this.phase2=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:a}),this.phase3=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:a}),this.rangeMap=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:a}),this.rangeTempMap=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:a}),this.max=x,this.min=v,this.texData=i,this.demBlob=new Blob([n],{type:"application/octet-stream"}),this.binghuBlob=new Blob([f],{type:"application/octet-stream"}),this.sourceBlob=new Blob([c],{type:"application/octet-stream"}),this.glacierBlob=new Blob([u],{type:"application/octet-stream"}),this.demBuffer=n,this.binghuBuffer=f,this.sourceBuffer=c,this.glacierBuffer=u}scaleDemTex(){const e=new Float32Array(this._width*this._height*4);for(let t=0;t<this._height;t++)for(let r=0;r<this._width;r++){const i=t*this._width+r,a=parseInt(t)*this._width+parseInt(r);e[i*4]=this.texData[a*4],e[i*4+1]=this.texData[a*4+1],e[i*4+2]=this.texData[a*4+2],e[i*4+3]=this.texData[a*4+3]}this.texData=e,this.demMap=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:e})}initShader(){this.Command=`precision highp float;
      const int textureSize = `+this._width+`;
      const float heightRange = `+(Number.isFinite(this.max-this.min)?Math.max(this.max-this.min,this.flatMinThickness||0).toFixed(6):"0.0")+";"+P,this.BufferA=k,this.BufferB=L,this.BufferC=N,this.BufferD=V,this.renderShaderSource=G,this.bufferRange=W}async initTexture(){this.texA=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._width*this._height*4)}),this.texB=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._width*this._height*4)}),this.texC=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._width*this._height*4)}),this.texD=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:new Float32Array(this._width*this._height*4)})}initFrameBuffer(){const e=this;this.quadGeometry=p.getFullscreenQuad(),this.Buffer_RangeT=new F({commandType:"Compute",uniformMap:{rect:()=>this.rect,rangeMap:()=>this.rangeMap,waterHeightMap:()=>this.waterHeightMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.bufferRange]}),geometry:this.quadGeometry,outputTexture:this.rangeTempMap,preExecute:function(){e.Buffer_RangeT.commandToExecute.outputTexture=e.rangeTempMap}}),this.Buffer_Range=new F({commandType:"Compute",uniformMap:{rect:()=>this.rect,rangeMap:()=>this.rangeTempMap,waterHeightMap:()=>this.waterHeightMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.bufferRange]}),geometry:this.quadGeometry,outputTexture:this.rangeMap,preExecute:function(){e.Buffer_Range.commandToExecute.outputTexture=e.rangeMap}}),this.Buffer_A=new F({commandType:"Compute",uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,waterAdd:()=>this._waterAdd,resolution:()=>this._resolution,range:()=>this.range,TerrainWaterMap:()=>this.texC,OutFlow:()=>this.texD,heightMap:()=>this.demMap,lakeMap:()=>this.lakeMap,rangeMap:()=>this.rangeMap,waterHeightMap:()=>this.waterHeightMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferA]}),geometry:this.quadGeometry,outputTexture:this.texA,preExecute:function(){e.Buffer_A.commandToExecute.outputTexture=e.texA}}),this.Buffer_B=new F({commandType:"Compute",uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,resolution:()=>this._resolution,iChannel0:()=>this.texA,iChannel1:()=>this.texD,waterHeightMap:()=>this.waterHeightMap,rangeMap:()=>this.rangeMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferB]}),geometry:this.quadGeometry,outputTexture:this.texB,preExecute:function(){e.Buffer_B.commandToExecute.outputTexture=e.texB}}),this.Buffer_C=new F({commandType:"Compute",uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,resolution:()=>this._resolution,range:()=>this.range,iChannel0:()=>this.texA,iChannel1:()=>this.texB,rangeMap:()=>this.rangeMap,waterHeightMap:()=>this.waterHeightMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferC]}),geometry:this.quadGeometry,outputTexture:this.texC,preExecute:function(){e.Buffer_C.commandToExecute.outputTexture=e.texC}}),this.Buffer_D=new F({commandType:"Compute",uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,resolution:()=>this._resolution,iChannel0:()=>this.texC,iChannel1:()=>this.texB,waterHeightMap:()=>this.waterHeightMap,rangeMap:()=>this.rangeMap},fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command,this.BufferD]}),geometry:this.quadGeometry,outputTexture:this.texD,preExecute:function(){e.Buffer_D.commandToExecute.outputTexture=e.texD}})}initRender(){const e={QZKC:-300,JLC:-300,YaAn:0,avaflow:-200},t=Cesium.Cartographic.fromCartesian(this.center),r=[Cesium.Math.toDegrees(t.longitude),Cesium.Math.toDegrees(t.latitude),this.min+(this.meshThickness=Math.max(this.max-this.min,this.flatMinThickness||0))/2+(e[this.lakeName]??0)*(this.heightOffsetOverride??1)],i=H(r,[90,0,0],[this._width*this.cellSize,this.meshThickness,this._height*this.cellSize]),a=Cesium.BoxGeometry.fromDimensions({vertexFormat:Cesium.VertexFormat.POSITION_AND_ST,dimensions:new Cesium.Cartesian3(1,1,1)}),o=Cesium.BoxGeometry.createGeometry(a),s=Cesium.GeometryPipeline.createAttributeLocations(o);this.fluidCommand=new F({commandType:"Draw",pass:this.renderPackedFrames||this.renderDirectFrames?Cesium.Pass.TRANSLUCENT:Cesium.Pass.OPAQUE,uniformMap:{iTime:()=>this.time,iFrame:()=>this.frame,iResolution:()=>this._resolution,iChannel0:()=>this.texC,heightMap:()=>this.demMap,waterColor:()=>Cesium.Color.fromCssColorString(n.deepWaterColor),lightWaterColor:()=>Cesium.Color.fromCssColorString(n.lightWaterColor),waterHeightMap:()=>this.waterHeightMap,phase2:()=>this.phase2,phase3:()=>this.phase3,rangeMap:()=>this.rangeMap,renderTerrain:()=>this.renderTerrain,renderHeatMap:()=>this.renderHeatMap,renderOriginData:()=>this.renderOriginData,renderOriginData2:()=>this.renderOriginData2,renderOriginData3:()=>this.renderOriginData3,renderDirectFrames:()=>this.renderDirectFrames,renderPackedFrames:()=>this.renderPackedFrames},geometry:o,modelMatrix:i,attributeLocations:s,vertexShaderSource:new Cesium.ShaderSource({sources:[`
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
                   `]}),fragmentShaderSource:new Cesium.ShaderSource({sources:[this.Command+this.renderShaderSource]}),rawRenderState:{depthTest:{enabled:!(this.renderPackedFrames||this.renderDirectFrames)},depthMask:!(this.renderPackedFrames||this.renderDirectFrames),blending:Cesium.BlendingState.ALPHA_BLEND}}),this._viewer.scene.primitives.add(this.Buffer_RangeT),this._viewer.scene.primitives.add(this.Buffer_Range),this._viewer.scene.primitives.add(this.Buffer_A),this._viewer.scene.primitives.add(this.Buffer_B),this._viewer.scene.primitives.add(this.Buffer_C),this._viewer.scene.primitives.add(this.Buffer_D),this._viewer.scene.primitives.add(this.fluidCommand);const n=this;this.time=0,this.frame=0,this.dataSetIdx=0,this.preEvent=()=>{n.preRender&&n.preRender(n)},this.postEvent=()=>{if(performance.now(),n.time+=.002*n.renderSpeed,n.frame+=.01*n.renderSpeed,n.dataSet.length){const f=Math.min(n.dataSet.length-1,Number.parseInt(n.frame*2%n.dataSet.length));!n._dataSetBusy&&(f!==n.dataSetIdx||!n._dataSetApplied)&&(n.dataSetIdx=f,n._dataSetApplied=!0,n._dataSetBusy=!0,Promise.resolve(n.updateDataSets(n.dataSetIdx)).catch(c=>console.warn("[DebrisFlow] updateDataSets failed:",c)).finally(()=>{n._dataSetBusy=!1})),n.onDataUpdate&&n.onDataUpdate(n)}n.postRender&&n.postRender(n)},this._viewer.scene.preRender.addEventListener(this.preEvent),this._viewer.scene.postRender.addEventListener(this.postEvent)}addWater(e,t){const{theta:r,distance:i}=b(this.center,e),a=i*Math.cos(Cesium.Math.toRadians(r)),o=i*Math.sin(Cesium.Math.toRadians(r));if(Math.abs(a)>this._height*this.cellSize||Math.abs(o)>this._width*this.cellSize){this._waterAdd.w=0;return}const s=parseInt(o/this.cellSize)+this._width/2,n=parseInt(a/this.cellSize)+this._height/2;this._waterAdd.x=s,this._waterAdd.y=this._height-1-n,this._waterAdd.z=t,this._waterAdd.w=1}StopAddWater(){this._waterAdd.w=0}async pushFortronData(e){this.dataSet.push("data:image/png;base64,"+e)}async updateDataSets(e){if(!this.dataSet||this.dataSet.length===0)return;(!(e>=0)||e>=this.dataSet.length)&&(e=this.dataSet.length-1);const t=await D(this.dataSet[e]),r=new Cesium.Texture({context:this._viewer.scene.frameState.context,source:t,flipY:!1,sampler:new Cesium.Sampler({wrapS:Cesium.TextureWrap.REPEAT,wrapT:Cesium.TextureWrap.REPEAT,magnificationFilter:Cesium.TextureMagnificationFilter.NEAREST,minificationFilter:Cesium.TextureMinificationFilter.NEAREST})});let i=this.waterHeightMap;if(this.waterHeightMap=r,i.destroy(),!this.dataSet2||!this.dataSet2.length)return;const a=await D(this.dataSet2[e]),o=new Cesium.Texture({context:this._viewer.scene.frameState.context,source:a,flipY:!1,sampler:new Cesium.Sampler({wrapS:Cesium.TextureWrap.REPEAT,wrapT:Cesium.TextureWrap.REPEAT,magnificationFilter:Cesium.TextureMagnificationFilter.LINEAR,minificationFilter:Cesium.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR})});if(o.generateMipmap(),i=this.phase2,this.phase2=o,i.destroy(),!this.dataSet3||!this.dataSet3.length)return;const s=await D(this.dataSet3[e]),n=new Cesium.Texture({context:this._viewer.scene.frameState.context,source:s,flipY:!1,sampler:new Cesium.Sampler({wrapS:Cesium.TextureWrap.REPEAT,wrapT:Cesium.TextureWrap.REPEAT,magnificationFilter:Cesium.TextureMagnificationFilter.LINEAR,minificationFilter:Cesium.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR})});n.generateMipmap(),i=this.phase3,this.phase3=n,i.destroy()}async setWaterHeight(e){const t=await D(e),r=new Cesium.Texture({context:this._viewer.scene.frameState.context,source:t,flipY:!1,sampler:new Cesium.Sampler({wrapS:Cesium.TextureWrap.REPEAT,wrapT:Cesium.TextureWrap.REPEAT,magnificationFilter:Cesium.TextureMagnificationFilter.LINEAR,minificationFilter:Cesium.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR})});r.generateMipmap();const i=this.waterHeightMap;this.waterHeightMap=r,i.destroy()}async getInundation(e){const t=this;return new Promise((i,a)=>{q(t.dataSet[t.dataSetIdx]).then(o=>{const s=[];for(let c=0;c<t._height;c++)for(let u=0;u<t._width;u++){c*t._width+u;let w=(t._height-1-c)*t._width+u;if(o[w*4]!=0&&o[w*4+1]!=0&&o[w*4+2]!=0){const C=[(u-t._width/2+.5)*t.cellSize,(c-t._height/2+.5)*t.cellSize],l=S(t.center,C),m=Cesium.Cartographic.fromCartesian(l);s.push(O([Cesium.Math.toDegrees(m.longitude),Cesium.Math.toDegrees(m.latitude)]))}}const n={units:"miles",maxEdge:10},f=E(I(s),n);i(f)})})}async loadAscAsWaterHeight(e,t){const i=(await fetch(e).then(l=>l.text())).trim().split(/\r?\n/),a={};for(let l=0;l<6;l++){const m=i[l].trim().split(/\s+/);a[m[0].toLowerCase()]=Number(m[1])}const o=a.ncols,s=a.nrows,n=a.nodata_value,f=new Float32Array(o*s);let c=0;for(let l=6;l<i.length;l++){const m=i[l].trim().split(/\s+/).map(Number);for(const x of m)c<f.length&&(f[c++]=x===n?0:x)}let u=Number(t);if(!(u>0)){u=0;for(const l of f)l>u&&(u=l)}this.range=new Cesium.Cartesian2(0,u);const w=new Float32Array(this._width*this._height*4);for(let l=0;l<this._height;l++)for(let m=0;m<this._width;m++){const x=Math.min(o-1,Math.floor(m/this._width*o)),v=Math.min(s-1,Math.floor(l/this._height*s)),M=s-1-v,g=f[M*o+x],d=Cesium.Math.clamp(g/u,0,1),h=(l*this._width+m)*4;w[h]=d,w[h+1]=d,w[h+2]=d,w[h+3]=1}const C=p.createTexture({context:this._viewer.scene.context,width:this._width,height:this._height,pixelFormat:Cesium.PixelFormat.RGBA,pixelDatatype:Cesium.PixelDatatype.FLOAT,arrayBufferView:w});this.waterHeightMap&&this.waterHeightMap.destroy(),this.waterHeightMap=C,console.log("[loadAscAsWaterHeight]",o,"x",s,"→",this._width,"x",this._height,"max:",u.toFixed(2))}remove(){var t;const e=[this.fluidCommand,this.Buffer_D,this.Buffer_C,this.Buffer_B,this.Buffer_A,this.Buffer_Range,this.Buffer_RangeT];for(const r of e)if(r&&!((t=r.isDestroyed)!=null&&t.call(r)))try{this._viewer.scene.primitives.remove(r)}catch(i){console.warn("[DebrisFlow] remove primitive failed:",i)}this.preEvent&&this._viewer.scene.preRender.removeEventListener(this.preEvent),this.postEvent&&this._viewer.scene.postRender.removeEventListener(this.postEvent)}destroy(){var t;try{this.remove()}catch(r){console.warn("[DebrisFlow] remove failed:",r)}const e=[this.demMap,this.lakeMap,this.waterHeightMap,this.phase2,this.phase3,this.rangeMap,this.rangeTempMap,this.texA,this.texB,this.texC,this.texD];for(const r of e)if(r&&!((t=r.isDestroyed)!=null&&t.call(r)))try{r.destroy()}catch(i){console.warn("[DebrisFlow] destroy texture failed:",i)}this.demMap=null,this.lakeMap=null,this.waterHeightMap=null,this.phase2=null,this.phase3=null,this.rangeMap=null,this.rangeTempMap=null,this.texA=null,this.texB=null,this.texC=null,this.texD=null}}const q=async y=>new Promise((t,r)=>{const i=new Image;i.onload=function(){const a=document.createElement("canvas");a.width=i.width,a.height=i.height;const o=a.getContext("2d");o.drawImage(i,0,0);const n=o.getImageData(0,0,a.width,a.height).data;t(n)},i.src=y});export{K as default};
