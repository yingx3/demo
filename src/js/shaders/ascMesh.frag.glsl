uniform float uOpacity;
uniform float uTime;
uniform float uFlowActive;

in vec3 vNormal;
in float vDepth;
in vec3 vLocalPosition;

float ascHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float ascValueNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 local = fract(p);
  local = local * local * (3.0 - 2.0 * local);
  float a = ascHash21(cell);
  float b = ascHash21(cell + vec2(1.0, 0.0));
  float c = ascHash21(cell + vec2(0.0, 1.0));
  float d = ascHash21(cell + vec2(1.0, 1.0));
  return mix(mix(a, b, local.x), mix(c, d, local.x), local.y);
}

float ascFlowBand(vec2 position, vec2 direction, float frequency, float speed, float warp) {
  float phase = dot(position, normalize(direction)) * frequency - uTime * speed;
  phase += (ascValueNoise(position * 0.018 + vec2(uTime * 0.16, -uTime * 0.11)) - 0.5) * warp;
  return 0.5 + 0.5 * sin(phase);
}

void main() {
  vec3 normal = normalize(vNormal);
  vec3 lightDir = normalize(vec3(-0.42, 0.82, 0.38));
  float sideAmount = 1.0 - smoothstep(0.18, 0.75, abs(normal.y));
  float topAmount = smoothstep(0.35, 0.85, abs(normal.y));
  vec3 baseColor = getColorByValue(vDepth);

  vec2 flowDirA = vec2(0.78, 0.63);
  vec2 flowDirB = vec2(0.42, 0.91);
  float flowA = ascFlowBand(vLocalPosition.xz, flowDirA, 0.052, 1.45, 4.8);
  float flowB = ascFlowBand(vLocalPosition.xz, flowDirB, 0.094, 2.15, 3.4);
  float flowC = ascFlowBand(vLocalPosition.xz, vec2(-0.35, 0.94), 0.145, 2.85, 2.6);
  float flowPattern = flowA * 0.52 + flowB * 0.31 + flowC * 0.17;
  float crest = smoothstep(0.56, 0.84, flowPattern);
  float trough = 1.0 - smoothstep(0.18, 0.46, flowPattern);
  float activeTop = uFlowActive * topAmount;

  float rippleWarp = ascValueNoise(vLocalPosition.xz * 0.021 + vec2(uTime * 0.20, -uTime * 0.13));
  float ripplePhase = dot(vLocalPosition.xz, normalize(flowDirA)) * 0.075 - uTime * 1.9;
  ripplePhase += (rippleWarp - 0.5) * 5.0;
  float rippleSlope = cos(ripplePhase) * 0.24 * activeTop;
  vec3 rippledNormal = normalize(normal + vec3(-flowDirA.x, 0.0, -flowDirA.y) * rippleSlope);
  float diffuse = max(dot(rippledNormal, lightDir), 0.0);

  vec3 shaded = baseColor * (0.38 + 0.62 * diffuse);
  shaded = mix(shaded, shaded * 0.46, sideAmount);

  vec3 crestColor = mix(baseColor, vec3(0.96, 0.78, 0.46), 0.52);
  shaded = mix(shaded, crestColor, crest * activeTop * 0.50);
  shaded = mix(shaded, shaded * 0.70, trough * activeTop * 0.22);
  shaded += vec3(0.13, 0.085, 0.035) * pow(flowB, 9.0) * activeTop * 0.26;

  out_FragColor = vec4(shaded, uOpacity);
}
