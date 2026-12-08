export const thoughtBubble = `
const vec3 BUBBLE_CENTER = vec3(1.32, 0.86, 0.1);
const float BUBBLE_SIZE = 1.12;
const float BUBBLE_FLATTEN = 1.9;

float puff(vec3 f, vec2 center, float radius) {
  return length(f - vec3(center, 0.0)) - radius;
}

float thoughtCloud(vec3 local) {
  vec3 f = vec3(local.xy, local.z * BUBBLE_FLATTEN);
  float d = puff(f, vec2(-0.24, -0.03), 0.19);
  d = smin(d, puff(f, vec2(-0.07, 0.09), 0.22), 0.07);
  d = smin(d, puff(f, vec2(0.13, 0.08), 0.21), 0.07);
  d = smin(d, puff(f, vec2(0.27, -0.04), 0.17), 0.07);
  d = smin(d, puff(f, vec2(-0.12, -0.12), 0.17), 0.07);
  d = smin(d, puff(f, vec2(0.1, -0.13), 0.17), 0.07);
  return d / BUBBLE_FLATTEN;
}

float thoughtDots(vec3 local) {
  float d = 1e3;
  for (int i = 0; i < 3; i++) {
    float shown = step(float(i) + 0.5, uDots);
    vec3 center = vec3(-0.16 + 0.16 * float(i), -0.02, 0.105);
    d = min(d, length(local - center) - 0.046 * shown + (1.0 - shown));
  }
  return d;
}

float popScale() {
  return uThought * (1.0 + 0.18 * sin(uThought * 3.14159));
}

vec2 thoughtBubbleAt(vec3 world) {
  if (uThought < 0.01) return vec2(1e3, BUBBLE);
  float s = popScale();
  vec2 result = vec2(length(world - vec3(0.78, 0.64, 0.28)) - 0.05 * s, BUBBLE);
  result = pick(result, vec2(length(world - vec3(0.95, 0.73, 0.22)) - 0.078 * s, BUBBLE));
  float size = s * BUBBLE_SIZE;
  vec3 local = (world - BUBBLE_CENTER) / size;
  float reach = length(local) - 0.55;
  if (reach > 0.2) return pick(result, vec2(reach * size, BUBBLE));
  local += vec3(0.0, 0.0, clayWobble(local * 2.0));
  result = pick(result, vec2(thoughtCloud(local) * size, BUBBLE));
  return pick(result, vec2(thoughtDots(local) * size, DOT));
}
`;
