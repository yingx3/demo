uniform float uOpacity;
uniform float uTime;
uniform float uFlowActive;

in vec3 vNormal;
in float vDepth;
in vec3 vLocalPosition;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 lightDir = normalize(vec3(-0.42, 0.82, 0.38));
  float diffuse = max(dot(normal, lightDir), 0.0);
  float sideAmount = 1.0 - smoothstep(0.18, 0.75, abs(normal.y));
  float topAmount = smoothstep(0.35, 0.85, abs(normal.y));
  vec3 baseColor = getColorByValue(vDepth);
  vec3 shaded = baseColor * (0.38 + 0.62 * diffuse);
  shaded = mix(shaded, shaded * 0.46, sideAmount);

  float streamA = 0.5 + 0.5 * sin(
    dot(vLocalPosition.xz, vec2(0.045, 0.075)) - uTime * 1.35
  );
  float streamB = 0.5 + 0.5 * sin(
    dot(vLocalPosition.xz, vec2(0.105, -0.028)) - uTime * 2.15
  );
  float flowHighlight = pow(streamA, 8.0) * 0.10 + pow(streamB, 12.0) * 0.05;
  shaded += vec3(0.18, 0.10, 0.035) * flowHighlight * uFlowActive * topAmount;

  out_FragColor = vec4(shaded, uOpacity);
}