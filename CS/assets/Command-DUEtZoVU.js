const r=`// Render\r
const vec3 backgroundColor = vec3(0.2);\r
// Terrain\r
const float transitionTime = 5.0;\r
const float transitionPercent = 0.3;\r
const int octaves = 7;\r
// Water simulation\r
const float attenuation = 0.995;\r
const float strenght = 0.00525;\r
const float minTotalFlow = 0.00001;\r
const float initialWaterLevel = 0.;\r
const int radius = 0;\r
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
// vec3 getColorByValue(float v){\r
//     vec3 colorRamp[5];\r
//     colorRamp[0]=vec3(55., 149., 196.) / 255.;\r
//     colorRamp[1]=vec3(161., 194., 153.) / 255.;\r
//     colorRamp[2]=vec3(250., 250., 102.) / 255.;\r
//     colorRamp[3]=vec3(250., 146., 55.) / 255.;\r
//     colorRamp[4]=vec3(232., 24., 21.) / 255.;\r
//     return colorRamp[int(clamp(v/.2,0.,4.))];\r
// }\r
\r
// Fog by IQ https://iquilezles.org/articles/fog\r
\r
vec3 applyFog(in vec3 rgb, vec3 fogColor, in float distance) {\r
  float fogAmount = exp(-distance);\r
  return mix(fogColor, rgb, fogAmount);\r
}\r
\r
// 在5个颜色之间进行插值的函数\r
vec3 getColorByValue(float value) {\r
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
}`;export{r as C};
