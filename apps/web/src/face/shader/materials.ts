export const materials = `
vec3 browColor(vec3 q, vec3 base) {
  vec3 m = vec3(abs(q.x), q.y, q.z);
  if (m.z < 0.45 || m.x < 0.06 || m.x > 0.46) return base;
  float along = clamp((m.x - 0.08) / 0.34, 0.0, 1.0);
  float center = 0.305 + browLift + 0.035 * sin(along * 3.0) + worry * 0.07 * (1.0 - along) - worry * 0.02;
  float thickness = mix(0.05, 0.022, along) * smoothstep(0.0, 0.12, along + 0.04);
  float strands = noise(vec2(m.x * 90.0, m.y * 30.0));
  float amount = (1.0 - smoothstep(thickness * 0.25, thickness, abs(m.y - center))) * smoothstep(0.07, 0.12, m.x) * (0.75 + 0.25 * strands);
  return mix(base, vec3(0.09, 0.06, 0.045), amount * 0.92);
}

vec3 eyeColor(vec3 q) {
  vec3 m = vec3(abs(q.x), q.y, q.z);
  vec3 local = normalize(m - EYE_CENTER);
  vec3 gaze = normalize(vec3(uGazeX * sign(q.x) * 0.45, uGazeY * 0.4, 1.0));
  float angle = acos(clamp(dot(local, gaze), -1.0, 1.0));
  vec3 sclera = vec3(0.93, 0.9, 0.86) * mix(1.0, 0.8, smoothstep(0.5, 1.4, angle));
  vec2 flat2 = vec2(atan(local.y, local.x), angle);
  float fibers = noise(vec2(flat2.x * 12.0, angle * 30.0));
  vec3 iris = mix(vec3(0.16, 0.09, 0.04), vec3(0.42, 0.26, 0.12), smoothstep(0.05, 0.38, angle) * (0.6 + 0.4 * fibers));
  iris *= 1.0 - smoothstep(0.3, 0.4, angle) * 0.6;
  vec3 color = mix(iris, sclera, smoothstep(0.38, 0.42, angle));
  return mix(vec3(0.02), color, smoothstep(0.15, 0.18, angle));
}

vec3 hairColor(vec3 q, vec3 skin) {
  float strands = noise(vec2(atan(q.x, q.z) * 40.0, q.y * 6.0));
  float clumps = noise(vec2(atan(q.x, q.z) * 8.0, q.y * 2.0));
  vec3 hair = vec3(0.07, 0.05, 0.04) * (0.6 + 0.5 * strands + 0.3 * clumps);
  float density = smoothstep(0.02, 0.2, hairline(q) + 0.05 * (strands - 0.5));
  return mix(skin * 0.8, hair, density);
}

float lipOutline(vec2 p, vec2 center, vec2 radius) {
  return (length((p - center) / radius) - 1.0) * min(radius.x, radius.y);
}

float lipMask(vec3 q) {
  if (q.z < 0.6) return 0.0;
  vec3 m = mouthSpace(q);
  vec3 jm = mouthSpace(q + vec3(0.0, jawDrop, -jawDrop * 0.35));
  float upper = lipOutline(m.xy, vec2(0.0, -0.4), vec2(lipHalfWidth * 0.98, 0.032));
  float lower = lipOutline(jm.xy, vec2(0.0, -0.458), vec2(lipHalfWidth * 0.86, 0.038));
  return 1.0 - smoothstep(-0.002, 0.004, min(upper, lower));
}

vec3 albedo(float material, vec3 q) {
  if (material == EYE) return eyeColor(q);
    if (material == TEETH) return vec3(0.88, 0.85, 0.78);
  if (material == TONGUE) return vec3(0.62, 0.22, 0.24);
  if (material == MOUTH) return vec3(0.4, 0.09, 0.1);
    if (material == CLOTH) return vec3(0.06, 0.09, 0.13);
  vec3 skin = vec3(0.5, 0.32, 0.23);
  skin = mix(skin, vec3(0.82, 0.48, 0.4), smoothstep(0.25, 0.0, length(vec2(abs(q.x) - 0.33, q.y + 0.12))) * 0.35 * step(0.3, q.z));
  skin = mix(skin, vec3(0.7, 0.5, 0.42), smoothstep(-0.55, -0.85, q.y) * 0.3);
  skin *= 0.94 + 0.06 * noise(q.xy * 60.0);
  if (material == HAIR) return hairColor(q, skin);
  skin = mix(skin, vec3(0.5, 0.2, 0.19), lipMask(q) * 0.9);
  return browColor(q, skin);
}
`;
