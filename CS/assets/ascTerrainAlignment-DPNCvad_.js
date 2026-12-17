const F=`uniform vec3 uPalette0;
uniform vec3 uPalette1;
uniform vec3 uPalette2;
uniform vec3 uPalette3;
uniform vec3 uPalette4;

vec3 getPaletteColor(float value) {
  vec3 colorRamp[5];
  colorRamp[0] = uPalette0;
  colorRamp[1] = uPalette1;
  colorRamp[2] = uPalette2;
  colorRamp[3] = uPalette3;
  colorRamp[4] = uPalette4;

  value = clamp(value, 0.0, 1.0);
  float scaledValue = value * 4.0;
  int index = int(floor(scaledValue));
  float t = scaledValue - floor(scaledValue);
  vec3 color1;
  vec3 color2;

  if (index == 0) {
    color1 = colorRamp[0];
    color2 = colorRamp[1];
  } else if (index == 1) {
    color1 = colorRamp[1];
    color2 = colorRamp[2];
  } else if (index == 2) {
    color1 = colorRamp[2];
    color2 = colorRamp[3];
  } else {
    color1 = colorRamp[3];
    color2 = colorRamp[4];
  }
  return mix(color1, color2, t);
}
`;function S(e,n,r){const i=new Float32Array((e==null?void 0:e.length)||0),o=Number(n),l=Number(r)-o;for(let u=0;u<i.length;u++){const c=Number(e[u]);Number.isFinite(c)&&(i[u]=l>1e-6?Math.min(1,Math.max(0,(c-o)/l)):0)}return i}function M(e,n){const r=Number(e);if(!Number.isFinite(r))throw new Error(`ASC volume requires a finite ${n}`);return r}function w(e,n){return String(e).replace(/\/$/,"")+"/"+encodeURIComponent(n)}function y(e,n={}){if(!e||typeof e!="object")throw new Error("ASC volume result is required");if(!e.terrainAsc)throw new Error("ASC volume terrain ASC is required");const r=e.meta||{},i=M(r.ncols,"ncols"),o=M(r.nrows,"nrows"),a=M(r.cellsize,"cellsize"),l=Math.max(0,M(r.globalMax,"globalMax")),u=M(r.terrainMin,"terrainMin"),c=M(r.terrainMax,"terrainMax"),h=Number.isFinite(Number(r.volumeMin))?Number(r.volumeMin):u,s=Number.isFinite(Number(r.volumeMax))?Number(r.volumeMax):c+l,v=s-h;if(!(v>0))throw new Error("ASC volume range must be greater than zero");if(!(i>0&&o>0&&a>0))throw new Error("ASC volume grid dimensions are invalid");const N=Math.max(2,Number(n.maxDimension)||512),t=Math.max(1,Math.max(i,o)/N),b=Math.max(2,Math.round(i/t)),m=Math.max(2,Math.round(o/t)),x=Array.isArray(e.frameFiles)?e.frameFiles:[];if(!x.length||!e.ascBase)throw new Error("ASC volume frames are required");const f=Array.isArray(e.bbox)?e.bbox.map(Number):[];if(f.length!==4||!f.every(Number.isFinite))throw new Error("ASC volume bbox is required");const d=Array.isArray(r.frameLabels)?r.frameLabels.map(Number).filter(Number.isFinite):[];return{ncols:i,nrows:o,cellsize:a,width:b,height:m,textureScale:t,globalMax:l,terrainMin:u,terrainMax:c,volumeMin:h,volumeMax:s,verticalSpan:v,widthMeters:i*a,heightMeters:o*a,centerLon:M(r.centerLon,"centerLon"),centerLat:M(r.centerLat,"centerLat"),bbox:f,terrainUrl:e.terrainAsc,frameFiles:x,frameLabels:d,frameUrls:x.map(p=>w(e.ascBase,p))}}function P(e,n){return Cesium.BoundingSphere.transform(e,n,new Cesium.BoundingSphere)}function A(e,n,r,i,o){const a=Math.max(0,Math.min(n-1,Math.floor(i))),l=Math.max(0,Math.min(r-1,Math.floor(o))),u=Math.min(n-1,a+1),c=Math.min(r-1,l+1),h=Math.min(1,Math.max(0,i-a)),s=Math.min(1,Math.max(0,o-l)),v=[[e[l*n+a],(1-h)*(1-s)],[e[l*n+u],h*(1-s)],[e[c*n+a],(1-h)*s],[e[c*n+u],h*s]];let N=0,t=0;for(const[b,m]of v)!(m>0)||!Number.isFinite(b)||(N+=b*m,t+=m);return t>0?N/t:NaN}function R(e,n,r,i,o,a){if(!(n>0&&r>0&&o>1&&a>1))throw new Error("sampled terrain grid is invalid");const l=o*a;if(!i||i.length!==l)throw new Error("sampled terrain heights do not match the sample grid");const u=new Float32Array(l),c=new Float32Array(l);let h=0,s=0;for(let t=0;t<a;t++){const b=t/(a-1)*(r-1);for(let m=0;m<o;m++){const x=m/(o-1)*(n-1),f=t*o+m,d=Number(i[f]),p=A(e,n,r,x,b);if(u[f]=Number.isFinite(d)?d:NaN,Number.isFinite(d)&&Number.isFinite(p)){const g=d-p;c[f]=g,h+=g,s+=1}else c[f]=NaN}}const v=s?h/s:0;for(let t=0;t<c.length;t++)Number.isFinite(c[t])||(c[t]=v);const N=new Float32Array(n*r);for(let t=0;t<r;t++){const b=r>1?t/(r-1)*(a-1):0;for(let m=0;m<n;m++){const x=n>1?m/(n-1)*(o-1):0,f=t*n+m,d=Number(e[f]),p=A(c,o,a,x,b),g=A(u,o,a,x,b);N[f]=Number.isFinite(d)?d+p:g}}return N}export{y as b,R as m,S as n,F as p,P as t};
