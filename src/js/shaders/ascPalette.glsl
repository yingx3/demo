uniform vec3 uPalette0;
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
