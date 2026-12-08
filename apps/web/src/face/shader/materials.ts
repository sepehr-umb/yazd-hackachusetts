export const materials = `
vec3 eyeColor(vec3 q) {
  vec3 m = vec3(abs(q.x), q.y, q.z);
  vec3 local = normalize(m - EYE_CENTER);
  vec3 gaze = normalize(vec3(uGazeX * sign(q.x) * 0.45, uGazeY * 0.4, 1.0));
  float angle = acos(clamp(dot(local, gaze), -1.0, 1.0));
  vec3 sclera = vec3(0.93, 0.91, 0.87);
  vec3 iris = vec3(0.22, 0.15, 0.11);
  vec3 color = mix(iris, sclera, smoothstep(0.41, 0.45, angle));
  return mix(vec3(0.03), color, smoothstep(0.21, 0.24, angle));
}

vec3 albedo(float material, vec3 q) {
  if (material == EYE) return eyeColor(q);
  if (material == HAIR || material == BROW) return vec3(0.15, 0.08, 0.05) * (0.85 + 0.3 * noise3(q * 6.0));
  if (material == LIP) return vec3(0.6, 0.24, 0.23) * (0.92 + 0.12 * noise3(q * 8.0));
  if (material == BUBBLE) return vec3(0.93, 0.9, 0.82) * (0.94 + 0.08 * noise3(q * 5.0));
  if (material == DOT) return vec3(0.12, 0.12, 0.17);
  if (material == TEETH) return vec3(0.85, 0.83, 0.78);
  if (material == TONGUE) return vec3(0.5, 0.25, 0.25);
  if (material == MOUTH) return vec3(0.3, 0.12, 0.12);
  if (material == CLOTH) return vec3(0.13, 0.22, 0.3) * (0.9 + 0.2 * noise3(q * 25.0));
  vec3 clayTone = vec3(0.7, 0.37, 0.23);
  float mottle = noise3(q * 3.0 + 4.0);
  return clayTone * (0.94 + 0.1 * mottle);
}
`;
