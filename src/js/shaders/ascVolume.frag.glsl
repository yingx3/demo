uniform sampler2D terrainTexture;
uniform sampler2D depthCurrentTexture;
uniform sampler2D depthNextTexture;
uniform vec2 uGridSize;
uniform float uTerrainMin;
uniform float uTerrainMax;
uniform float uGlobalMax;
uniform float uViewMinHeight;
uniform float uViewMaxHeight;
uniform float uVerticalSpan;
uniform float uWorldWidth;
uniform float uWorldHeight;
uniform float uFrameBlend;
uniform float uOpacity;
uniform float uDensity;
uniform int uMode;
uniform int uMaxSteps;

in vec3 vOrigin;
in vec3 vDirection;
in vec2 vSt;

float sampleTerrain(vec2 uv) {
  return texture(terrainTexture, clamp(uv, vec2(0.0), vec2(1.0))).r;
}

float sampleDepth(vec2 uv) {
  vec2 safeUv = clamp(uv, vec2(0.0), vec2(1.0));
  float currentDepth = texture(depthCurrentTexture, safeUv).r;
  float nextDepth = texture(depthNextTexture, safeUv).r;
  return mix(currentDepth, nextDepth, clamp(uFrameBlend, 0.0, 1.0));
}

float localTerrainHeight(vec2 uv) {
  float terrainWorld = mix(uTerrainMin, uTerrainMax, sampleTerrain(uv));
  return (terrainWorld - uViewMinHeight) / max(uVerticalSpan, 0.000001);
}

float localTopHeight(vec2 uv) {
  float terrainWorld = mix(uTerrainMin, uTerrainMax, sampleTerrain(uv));
  float topWorld = terrainWorld + sampleDepth(uv) * uGlobalMax;
  return (topWorld - uViewMinHeight) / max(uVerticalSpan, 0.000001);
}

vec3 surfaceNormal(vec2 uv) {
  vec2 texel = vec2(1.0) / max(uGridSize, vec2(1.0));
  float left = localTopHeight(uv - vec2(texel.x, 0.0));
  float right = localTopHeight(uv + vec2(texel.x, 0.0));
  float down = localTopHeight(uv - vec2(0.0, texel.y));
  float up = localTopHeight(uv + vec2(0.0, texel.y));
  vec3 tangentX = vec3(2.0 * texel.x, right - left, 0.0);
  vec3 tangentZ = vec3(0.0, up - down, 2.0 * texel.y);
  return normalize(cross(tangentZ, tangentX));
}

vec4 renderSurface(vec3 rayOrigin, vec3 rayDirection, float tNear, float tFar) {
  int steps = max(48, min(uMaxSteps * 3, 256));
  float minStep = max((tFar - tNear) / float(steps), 0.000001);
  vec3 lightDir = normalize(vec3(-0.35, 0.82, 0.45));
  float t = tNear;
  float previousT = tNear;

  for (int i = 0; i < 256; i++) {
    if (i >= steps || t > tFar) break;

    vec3 p = rayOrigin + rayDirection * t;
    vec2 uv = clamp(p.xz + 0.5, vec2(0.0), vec2(1.0));
    float depthNorm = sampleDepth(uv);
    float terrainY = localTerrainHeight(uv);
    float topY = localTopHeight(uv);

    bool hasFlow = depthNorm >= 0.00005;
    bool insideFlow = hasFlow && p.y >= terrainY && p.y <= topY;

    if (insideFlow) {
      float lowT = previousT;
      float highT = t;
      for (int refine = 0; refine < 10; refine++) {
        float midT = 0.5 * (lowT + highT);
        vec3 midP = rayOrigin + rayDirection * midT;
        vec2 midUv = clamp(midP.xz + 0.5, vec2(0.0), vec2(1.0));
        float midDepth = sampleDepth(midUv);
        float midTerrain = localTerrainHeight(midUv);
        float midTop = localTopHeight(midUv);
        bool midInside = midDepth >= 0.00005 && midP.y >= midTerrain && midP.y <= midTop;
        if (midInside) {
          highT = midT;
        } else {
          lowT = midT;
        }
      }

      vec3 hitP = rayOrigin + rayDirection * highT;
      vec2 hitUv = clamp(hitP.xz + 0.5, vec2(0.0), vec2(1.0));
      float hitDepthNorm = sampleDepth(hitUv);
      vec3 normal = surfaceNormal(hitUv);
      float diffuse = max(dot(normal, lightDir), 0.0);
      float rim = pow(1.0 - max(dot(normal, -rayDirection), 0.0), 2.0);
      #ifdef ASC_USE_PALETTE
        vec3 baseColor = getPaletteColor(hitDepthNorm);
        vec3 rimColor = getPaletteColor(1.0) * 0.24;
      #else
        vec3 baseColor = getColorByValue(hitDepthNorm);
        vec3 rimColor = vec3(0.10, 0.07, 0.03);
      #endif
      vec3 shaded = baseColor * (0.48 + 0.52 * diffuse) + rim * rimColor;
      return vec4(shaded, uOpacity);
    }

    previousT = t;
    if (hasFlow && p.y > topY && rayDirection.y < -0.001) {
      float verticalGap = p.y - topY;
      float advance = verticalGap / max(-rayDirection.y, 0.05) * 0.8;
      t += max(minStep, min(advance, (tFar - tNear) * 0.20));
    } else {
      t += minStep;
    }
  }

  discard;
}
vec4 renderVolume(vec3 rayOrigin, vec3 rayDirection, float tNear, float tFar) {
  int steps = max(64, min(uMaxSteps * 4, 384));
  float minStep = max((tFar - tNear) / float(steps), 0.0000005);
  vec3 accumulatedColor = vec3(0.0);
  float transmittance = 1.0;
  float t = tNear;

  for (int i = 0; i < 384; i++) {
    if (i >= steps || t > tFar) break;

    vec3 p = rayOrigin + rayDirection * t;
    vec2 uv = clamp(p.xz + 0.5, vec2(0.0), vec2(1.0));
    float depthNorm = sampleDepth(uv);
    float terrainY = localTerrainHeight(uv);
    float topY = localTopHeight(uv);

    if (depthNorm < 0.00005) {
      t += minStep;
      continue;
    }

    if (p.y < terrainY) {
      t += minStep;
      continue;
    }

    if (p.y > topY) {
      if (rayDirection.y < -0.001) {
        float verticalGap = p.y - topY;
        float advance = verticalGap / max(-rayDirection.y, 0.05) * 0.85;
        t += max(minStep, min(advance, (tFar - tNear) * 0.20));
      } else {
        t += minStep;
      }
      continue;
    }

    float thicknessLocal = max(topY - terrainY, 0.0000005);
    float acrossRay = thicknessLocal / max(abs(rayDirection.y), 0.05);
    float localStep = max(minStep, acrossRay * 0.22);
    float worldStep = localStep * uVerticalSpan;
    float sigma = uDensity * (0.35 + 0.65 * depthNorm);
    float sampleAlpha = 1.0 - exp(-sigma * worldStep);
    #ifdef ASC_USE_PALETTE
      vec3 sampleColor = getPaletteColor(depthNorm);
    #else
      vec3 sampleColor = getColorByValue(depthNorm);
    #endif
    accumulatedColor += transmittance * sampleAlpha * sampleColor;
    transmittance *= 1.0 - sampleAlpha;
    if (transmittance < 0.01) break;
    t += localStep;
  }

  if (transmittance >= 0.999) discard;
  return vec4(accumulatedColor, (1.0 - transmittance) * uOpacity);
}
void main() {
  vec3 rayDirection = normalize(vDirection);
  vec2 hit = hitBox(vOrigin, rayDirection);
  if (hit.x > hit.y || hit.y < 0.0) discard;

  float tNear = max(hit.x, 0.0);
  float tFar = hit.y;
  if (tNear >= tFar) discard;

  if (uMode == 0) {
    out_FragColor = renderSurface(vOrigin, rayDirection, tNear, tFar);
  } else {
    out_FragColor = renderVolume(vOrigin, rayDirection, tNear, tFar);
  }
}
