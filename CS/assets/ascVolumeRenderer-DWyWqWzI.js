import{R as y,g as M,C as S}from"./Util-BZUGupU-.js";import{C}from"./Command-DUEtZoVU.js";import{b as D,m as w,n as b,t as F,p as N}from"./ascTerrainAlignment-DPNCvad_.js";import{p as d,a as P,r as A,n as U,i as G,c as I}from"./index-1y7RrKum.js";const V=`in vec3 position;
in vec2 st;

out vec3 vOrigin;
out vec3 vDirection;
out vec2 vSt;

void main() {
  vOrigin = czm_encodedCameraPositionMCHigh + czm_encodedCameraPositionMCLow;
  vDirection = position - vOrigin;
  vSt = st;
  gl_Position = czm_modelViewProjection * vec4(position, 1.0);
}`,L=`uniform sampler2D terrainTexture;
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
`;function v(p,e,t){if(p.ncols!==e.ncols||p.nrows!==e.nrows||Math.abs(Number(p.cellsize)-Number(e.cellsize))>1e-6)throw new Error(`${t} grid does not match the ASC result grid`)}class B{constructor({viewer:e,result:t,options:i={}}){var r;if(!((r=e==null?void 0:e.scene)!=null&&r.context))throw new Error("Cesium viewer context is required for ASC volume rendering");this.viewer=e,this.result=t,this.options=i,this.model=null,this.mode=i.mode==="surface"?"surface":"volume",this.opacity=Number.isFinite(Number(i.opacity))?Number(i.opacity):.86,this.density=Number.isFinite(Number(i.density))?Number(i.density):.12,this.maxSteps=Math.max(32,Math.min(128,Number(i.maxSteps)||96)),this.frameDurationMs=Math.max(60,Number(i.frameDurationMs)||240),this.frameBlend=0,this.currentIndex=0,this.nextIndex=0,this.currentTexture=null,this.nextTexture=null,this.terrainTexture=null,this.primitive=null,this.playing=!1,this.rafId=0,this.playStartedAt=0,this.frameLoadGeneration=0,this.destroyed=!1,this.onDataUpdate=i.onDataUpdate,this.paletteProvider=typeof i.paletteProvider=="function"?i.paletteProvider:null,this.activePalette=null}async load(){this.model=D(this.result,{maxDimension:this.options.maxDimension||512});const e=[this.model.terrainUrl,this.model.frameUrls[0],this.model.frameUrls[1]||this.model.frameUrls[0]],[t,i,r]=await Promise.all(e.map(m=>this.fetchText(m))),n=d(t);await this.alignTerrainToViewer(n);const a=d(i),s=d(r);return v(n,a,"terrain"),v(s,a,"next flow frame"),this.terrainTexture=this.createFloatTexture(this.normalizeGrid(n,this.model.terrainMin,this.model.terrainMax)),this.currentTexture=this.createFloatTexture(this.normalizeGrid(a,0,this.model.globalMax)),this.nextTexture=this.createFloatTexture(this.normalizeGrid(s,0,this.model.globalMax)),this.currentIndex=0,this.nextIndex=this.model.frameUrls.length>1?1:0,this.updatePalette(0,0),this.buildPrimitive(),this}async fetchText(e){const t=await fetch(e);if(!t.ok)throw new Error(`ASC volume frame load failed (${t.status}): ${e}`);return t.text()}async alignTerrainToViewer(e){if(this.options.alignToCesiumTerrain===!1||!this.viewer.terrainProvider)return;const t=Math.max(9,Math.min(65,Number(this.options.terrainSampleCols)||33)),i=Math.max(9,Math.min(65,Number(this.options.terrainSampleRows)||33)),r=[],[n,a,s,m]=this.model.bbox;for(let o=0;o<i;o++){const T=m-o/(i-1)*(m-a);for(let x=0;x<t;x++){const g=n+x/(t-1)*(s-n);r.push(Cesium.Cartographic.fromDegrees(g,T))}}let u=[];try{u=await Cesium.sampleTerrainMostDetailed(this.viewer.terrainProvider,r.map(o=>Cesium.Cartographic.clone(o)))}catch(o){console.warn("[AscVolumeRenderer] Cesium terrain alignment failed:",o);return}const l=u.map(o=>Number(o==null?void 0:o.height));if(l.filter(Number.isFinite).length<l.length*.25){console.warn("[AscVolumeRenderer] Cesium terrain alignment skipped: insufficient samples");return}e.values=w(e.values,e.ncols,e.nrows,l,t,i);let c=1/0,f=-1/0;for(const o of e.values)Number.isFinite(o)&&(o<c&&(c=o),o>f&&(f=o));Number.isFinite(c)&&Number.isFinite(f)&&(this.model.terrainMin=c,this.model.terrainMax=f,this.model.volumeMin=c,this.model.volumeMax=f+this.model.globalMax,this.model.verticalSpan=this.model.volumeMax-this.model.volumeMin)}normalizeGrid(e,t,i){const r=P(e.values,e.ncols,e.nrows,this.model.width,this.model.height,!1);return b(r,t,i)}createFloatTexture(e){return y.createTexture({context:this.viewer.scene.context,width:this.model.width,height:this.model.height,pixelFormat:Cesium.PixelFormat.RED,pixelDatatype:Cesium.PixelDatatype.FLOAT,sampler:new Cesium.Sampler({minificationFilter:Cesium.TextureMinificationFilter.LINEAR,magnificationFilter:Cesium.TextureMagnificationFilter.LINEAR,wrapS:Cesium.TextureWrap.CLAMP_TO_EDGE,wrapT:Cesium.TextureWrap.CLAMP_TO_EDGE}),source:{arrayBufferView:e},flipY:!1})}buildPrimitive(){var u,l;const e=this.model,t=M([e.centerLon,e.centerLat,e.volumeMin+e.verticalSpan/2],[90,0,0],[e.widthMeters,e.verticalSpan,e.heightMeters]),i=Cesium.BoxGeometry.fromDimensions({vertexFormat:Cesium.VertexFormat.POSITION_AND_ST,dimensions:new Cesium.Cartesian3(1,1,1)}),r=Cesium.BoxGeometry.createGeometry(i),n=Cesium.GeometryPipeline.createAttributeLocations(r),a={terrainTexture:()=>this.terrainTexture,depthCurrentTexture:()=>this.currentTexture,depthNextTexture:()=>this.nextTexture,uGridSize:()=>new Cesium.Cartesian2(e.width,e.height),uTerrainMin:()=>e.terrainMin,uTerrainMax:()=>e.terrainMax,uGlobalMax:()=>e.globalMax,uViewMinHeight:()=>e.volumeMin,uViewMaxHeight:()=>e.volumeMax,uVerticalSpan:()=>e.verticalSpan,uWorldWidth:()=>e.widthMeters,uWorldHeight:()=>e.heightMeters,uFrameBlend:()=>this.frameBlend,uOpacity:()=>this.opacity,uDensity:()=>this.density,uMode:()=>this.mode==="surface"?0:1,uMaxSteps:()=>this.maxSteps},s=[C,L],m=[];(l=(u=this.activePalette)==null?void 0:u.rgb)!=null&&l.length&&(m.push("ASC_USE_PALETTE"),s.splice(1,0,N),this.activePalette.rgb.forEach((h,c)=>{a[`uPalette${c}`]=()=>new Cesium.Cartesian3(h[0],h[1],h[2])})),this.primitive=new S({commandType:"Draw",geometry:r,attributeLocations:n,modelMatrix:t,boundingVolume:F(r.boundingSphere,t),pass:Cesium.Pass.TRANSLUCENT,uniformMap:a,vertexShaderSource:new Cesium.ShaderSource({sources:[V]}),fragmentShaderSource:new Cesium.ShaderSource({sources:s,...m.length?{defines:m}:{}}),rawRenderState:{depthTest:{enabled:!0},depthMask:!1,cull:{enabled:!1},blending:Cesium.BlendingState.ALPHA_BLEND}}),this.viewer.scene.primitives.add(this.primitive)}setMode(e){this.mode=e==="volume"?"volume":"surface"}setOpacity(e){const t=Number(e);Number.isFinite(t)&&(this.opacity=Math.min(1,Math.max(0,t)))}setDensity(e){const t=Number(e);Number.isFinite(t)&&(this.density=Math.max(1e-4,t))}async setFrame(e){var l,h;if(!((h=(l=this.model)==null?void 0:l.frameUrls)!=null&&h.length))return!1;this.pause();const t=this.model.frameUrls.length,i=I(e,t),r=(i+1)%t,n=++this.frameLoadGeneration,[a,s]=await Promise.all([this.fetchText(this.model.frameUrls[i]),this.fetchText(this.model.frameUrls[r])]);if(this.destroyed||n!==this.frameLoadGeneration)return!1;const m=this.createFloatTexture(this.normalizeGrid(d(a),0,this.model.globalMax)),u=this.createFloatTexture(this.normalizeGrid(d(s),0,this.model.globalMax));return this.destroyed||n!==this.frameLoadGeneration?(m.destroy(),u.destroy(),!1):(this.replaceFrameTextures(m,u,i,r),this.frameBlend=0,this.updatePalette(i,0),this.emitDataUpdate(i,{playing:!1,ended:!1}),!0)}replaceFrameTextures(e,t,i,r){const n=this.currentTexture,a=this.nextTexture;this.currentTexture=e,this.nextTexture=t,this.currentIndex=i,this.nextIndex=r,n&&n!==this.currentTexture&&n.destroy(),a&&a!==this.nextTexture&&a!==this.currentTexture&&a.destroy()}async loadNextTexture(e){const t=++this.frameLoadGeneration,i=await this.fetchText(this.model.frameUrls[e]);if(this.destroyed||t!==this.frameLoadGeneration)return;const r=this.createFloatTexture(this.normalizeGrid(d(i),0,this.model.globalMax)),n=this.nextTexture;this.nextTexture=r,this.nextIndex=e,n&&n!==this.currentTexture&&n!==this.nextTexture&&n.destroy()}advanceTo(e){if(this.updatePalette(e,this.frameBlend),e===this.currentIndex)return;const t=this.currentTexture;this.currentTexture=this.nextTexture,this.currentIndex=e,t&&t!==this.currentTexture&&t.destroy(),this.nextIndex=e;const i=(e+1)%this.model.frameUrls.length;this.loadNextTexture(i).catch(r=>{console.warn("[AscVolumeRenderer] next frame load failed:",r)})}play(e=this.frameDurationMs){var a,s;this.pause(),this.frameDurationMs=Math.max(60,Number(e)||this.frameDurationMs);const t=((s=(a=this.model)==null?void 0:a.frameUrls)==null?void 0:s.length)||0;if(!t)return;const i=Math.max(0,Math.min(t-1,this.currentIndex+(Number(this.frameBlend)||0)));if(i>=t-1){this.playing=!1,this.frameBlend=0,this.emitDataUpdate(t-1,{playing:!1,ended:!0});return}this.playing=!0,this.playStartedAt=performance.now();let r=-1;const n=m=>{if(!this.playing||!this.model)return;const u=i+(m-this.playStartedAt)/this.frameDurationMs;if(u>=t-1){this.playing=!1,this.rafId=0,this.frameBlend=0,this.emitDataUpdate(t-1,{playing:!1,ended:!0}),this.setFrame(t-1).catch(h=>{console.warn("[AscVolumeRenderer] final frame load failed:",h)});return}const l=Math.floor(u);this.frameBlend=u-l,this.advanceTo(l),l!==r&&(r=l,this.emitDataUpdate(l,{playing:!0,ended:!1})),this.rafId=requestAnimationFrame(n)};this.rafId=requestAnimationFrame(n)}pause(){this.playing=!1,this.rafId&&(cancelAnimationFrame(this.rafId),this.rafId=0)}resolvePalette(e){var a,s;if(!this.paletteProvider)return null;const t=((a=this.model)==null?void 0:a.frameLabels)||[],i=((s=this.model)==null?void 0:s.frameFiles)||[],r=A(t,e,i[e]),n=this.paletteProvider(r,e,i[e]);return U(n,r)}updatePalette(e,t){if(!this.paletteProvider||!this.model){this.activePalette=null;return}const i=this.model.frameUrls.length,r=i>1?(e+1)%i:e,n=this.resolvePalette(e),a=this.resolvePalette(r);this.activePalette=G(n,a,t)}emitDataUpdate(e,t={}){var i,r,n;this.onDataUpdate&&this.onDataUpdate({index:e,frameCount:((r=(i=this.model)==null?void 0:i.frameUrls)==null?void 0:r.length)||0,frameTime:((n=this.activePalette)==null?void 0:n.frameTime)??null,palette:this.activePalette,playing:this.playing,...t})}destroy(){var e,t,i;if(this.destroyed=!0,this.frameLoadGeneration+=1,this.pause(),this.primitive&&((t=(e=this.viewer)==null?void 0:e.scene)!=null&&t.primitives))try{this.viewer.scene.primitives.remove(this.primitive)}catch(r){console.warn("[AscVolumeRenderer] primitive remove failed:",r)}this.primitive=null;for(const r of[this.terrainTexture,this.currentTexture,this.nextTexture])try{(i=r==null?void 0:r.destroy)==null||i.call(r)}catch(n){console.warn("[AscVolumeRenderer] texture destroy failed:",n)}this.terrainTexture=null,this.currentTexture=null,this.nextTexture=null}}export{B as AscVolumeRenderer,B as default};
