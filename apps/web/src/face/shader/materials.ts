export const materials = `
vec3 eyeColor(vec3 q) {
  vec3 m = vec3(abs(q.x), q.y, q.z);
  vec3 local = normalize(m - EYE_CENTER);
  vec3 gaze = normalize(vec3(uGazeX * sign(q.x) * 0.45, uGazeY * 0.4, 1.0));
  float angle = acos(clamp(dot(local, gaze), -1.0, 1.0));
  vec3 sclera = vec3(0.9, 0.88, 0.85);
  vec3 iris = vec3(0.32, 0.27, 0.24);
  vec3 color = mix(iris, sclera, smoothstep(0.37, 0.41, angle));
  return mix(vec3(0.05), color, smoothstep(0.15, 0.18, angle));
}

vec3 albedo(float material, vec3 q) {
  if (material == EYE) return eyeColor(q);
  if (material == TEETH) return vec3(0.85, 0.83, 0.78);
  if (material == TONGUE) return vec3(0.5, 0.25, 0.25);
  if (material == MOUTH) return vec3(0.3, 0.12, 0.12);
  if (material == CLOTH) return vec3(0.06, 0.09, 0.13);
  return vec3(0.56, 0.4, 0.31);
}
`;
