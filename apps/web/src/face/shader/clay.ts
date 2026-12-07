export const clay = `
vec3 boilOffset;

float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), u.x), mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), u.x), u.y),
    mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), u.x), mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0)), u.x), u.y),
    u.z
  );
}

float fbm3(vec3 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amplitude * noise3(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    amplitude *= 0.5;
  }
  return sum;
}

float clayWobble(vec3 p) {
  vec3 phase = vec3(1.3, 4.1, 2.7) + boilOffset * 0.35;
  return 0.0035 * sin(p.x * 9.0 + phase.x) * sin(p.y * 11.0 + phase.y) * sin(p.z * 8.0 + phase.z);
}

float fingerprints(vec3 q) {
  vec3 cell = floor(q * 3.0);
  vec3 local = fract(q * 3.0) - 0.5;
  float present = step(0.62, hash3(cell + 11.0));
  vec3 center = (vec3(hash3(cell), hash3(cell + 3.0), hash3(cell + 7.0)) - 0.5) * 0.5;
  float d = length(local - center);
  float spot = 1.0 - smoothstep(0.08, 0.16, d);
  return present * spot * sin(d * 260.0);
}

float clayHeight(vec3 q) {
  vec3 b = boilOffset * 0.03;
  float broad = fbm3(q * 3.2 + b);
  float n = noise3(q * 6.0 + 2.0 + b);
  float presses = n * n * n;
  float grain = noise3(q * 90.0 + b * 3.0);
  float streaks = noise3(vec3(q.x * 40.0, q.y * 5.0, q.z * 40.0) + b * 2.0);
  return 0.6 * broad - 0.6 * presses + 0.01 * grain + 0.012 * streaks + 0.004 * fingerprints(q);
}

vec3 clayNormal(vec3 n, vec3 q, float strength) {
  const float e = 0.004;
  vec3 gradient = vec3(
    clayHeight(q + vec3(e, 0.0, 0.0)) - clayHeight(q - vec3(e, 0.0, 0.0)),
    clayHeight(q + vec3(0.0, e, 0.0)) - clayHeight(q - vec3(0.0, e, 0.0)),
    clayHeight(q + vec3(0.0, 0.0, e)) - clayHeight(q - vec3(0.0, 0.0, e))
  ) / (2.0 * e);
  vec3 tangential = gradient - dot(gradient, n) * n;
  return normalize(n - strength * tangential);
}
`;
