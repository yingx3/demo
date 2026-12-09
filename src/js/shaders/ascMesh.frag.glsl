uniform float uOpacity;

in vec3 vNormal;
in float vDepth;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 lightDir = normalize(vec3(-0.42, 0.82, 0.38));
  float diffuse = max(dot(normal, lightDir), 0.0);
  float sideAmount = 1.0 - smoothstep(0.18, 0.75, abs(normal.y));
  vec3 baseColor = getColorByValue(vDepth);
  vec3 shaded = baseColor * (0.38 + 0.62 * diffuse);
  shaded = mix(shaded, shaded * 0.58, sideAmount);
  out_FragColor = vec4(shaded, uOpacity);
}