in vec3 position;
in vec3 normal;
in float depth;

out vec3 vNormal;
out float vDepth;
out vec3 vLocalPosition;

void main() {
  vNormal = normal;
  vDepth = depth;
  vLocalPosition = position;
  gl_Position = czm_modelViewProjection * vec4(position, 1.0);
}