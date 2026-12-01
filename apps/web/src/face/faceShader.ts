export const vertexShader = `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const fragmentShader = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uMouthOpen;
uniform float uMouthWidth;
uniform float uMouthRound;
uniform float uBlink;
uniform float uBrowRaise;
uniform float uHeadYaw;
uniform float uHeadPitch;
uniform float uHeadRoll;
uniform float uGazeX;
uniform float uGazeY;
uniform float uTime;

out vec4 outColor;

const float SKIN = 1.0;
const float EYE = 3.0;
const float HAIR = 4.0;
const float TEETH = 5.0;
const float MOUTH = 6.0;
const float TONGUE = 7.0;
const float CLOTH = 8.0;

const vec3 PIVOT = vec3(0.0, -0.85, -0.1);
const vec3 EYE_CENTER = vec3(0.255, 0.122, 0.645);
const float EYE_RADIUS = 0.114;

mat3 headRotation;
float jawDrop;
float lipHalfWidth;
float smileCurve;
float lidUpper;
float lidLower;
float browLift;
float worry;

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / k1;
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

mat3 rotX(float a) {
  float c = cos(a), s = sin(a);
  return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c);
}

mat3 rotY(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
}

mat3 rotZ(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0);
}

vec3 toHead(vec3 p) {
  return transpose(headRotation) * (p - PIVOT) + PIVOT;
}

vec3 mouthSpace(vec3 p) {
  return vec3(p.x, p.y - smileCurve * p.x * p.x, p.z);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), u.x), u.y);
}

float upperFace(vec3 p, vec3 m) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = sdEllipsoid(p - vec3(0.0, 0.14, 0.0), vec3(0.74, 0.86, 0.84));
  d = smin(d, sdEllipsoid(q - vec3(0.32, -0.08, 0.46), vec3(0.25, 0.2, 0.26)), 0.26);
  d = smin(d, sdEllipsoid(q - vec3(0.25, 0.27 + browLift * 0.4, 0.6), vec3(0.2, 0.065, 0.16)), 0.1);
  d = smax(d, -sdEllipsoid(q - vec3(0.255, 0.112, 0.83), vec3(0.15, 0.1, 0.1)), 0.06);
  d = smin(d, sdCapsule(p, vec3(0.0, 0.12, 0.79), vec3(0.0, -0.15, 0.93), 0.05), 0.08);
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.17, 0.92), vec3(0.075, 0.07, 0.075)), 0.06);
  d = smin(d, sdEllipsoid(q - vec3(0.072, -0.2, 0.85), vec3(0.055, 0.045, 0.055)), 0.04);
  d = smax(d, -sdEllipsoid(q - vec3(0.042, -0.235, 0.88), vec3(0.022, 0.012, 0.03)), 0.015);
  float ear = sdEllipsoid(q - vec3(0.75, 0.0, -0.03), vec3(0.075, 0.18, 0.125));
  ear = smax(ear, -sdEllipsoid(q - vec3(0.8, -0.01, 0.0), vec3(0.04, 0.11, 0.07)), 0.03);
  d = smin(d, ear, 0.05);
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.34, 0.6), vec3(0.29, 0.15, 0.22)), 0.2);
  d = smin(d, sdCapsule(p, vec3(0.0, -0.45, -0.14), vec3(0.0, -1.4, -0.16), 0.35), 0.22);
  return d;
}

float upperLip(vec3 m) {
  return sdEllipsoid(m - vec3(0.0, -0.395, 0.79 + uMouthRound * 0.035), vec3(lipHalfWidth, 0.04, 0.04));
}

float lowerFace(vec3 p) {
  float d = sdEllipsoid(p - vec3(0.0, -0.33, 0.12), vec3(0.58, 0.52, 0.6));
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.68, 0.52), vec3(0.2, 0.14, 0.2)), 0.14);
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.52, 0.58), vec3(0.26, 0.13, 0.2)), 0.18);
  return d;
}

float lowerLip(vec3 m) {
  return sdEllipsoid(m - vec3(0.0, -0.462, 0.768 + uMouthRound * 0.035), vec3(lipHalfWidth * 0.9, 0.047, 0.042));
}

float mouthCavity(vec3 m) {
  return sdEllipsoid(m - vec3(0.0, -0.428 - jawDrop * 0.5, 0.74), vec3(lipHalfWidth * mix(0.85, 0.7, uMouthOpen), 0.008 + jawDrop * 0.5, 0.16));
}

float teeth(vec3 m, vec3 jaw) {
  vec3 bend = vec3(m.x, m.y, m.z + 1.6 * m.x * m.x);
  float upper = sdRoundBox(bend - vec3(0.0, -0.415, 0.745), vec3(lipHalfWidth * 0.62, 0.022, 0.03), 0.015);
  vec3 lowerBend = vec3(jaw.x, jaw.y, jaw.z + 1.6 * jaw.x * jaw.x);
  float lower = sdRoundBox(lowerBend - vec3(0.0, -0.44, 0.72), vec3(lipHalfWidth * 0.56, 0.018, 0.03), 0.014);
  return min(upper, lower);
}

float eyelids(vec3 p) {
  vec3 e = vec3(abs(p.x), p.y, p.z) - EYE_CENTER;
  float shell = abs(length(e) - EYE_RADIUS - 0.014) - 0.01;
  float upper = max(shell, -dot(e, vec3(0.0, cos(lidUpper), sin(lidUpper))));
  float lower = max(shell, -dot(e, vec3(0.0, -cos(lidLower), sin(lidLower))));
  return min(upper, lower);
}

float hairline(vec3 q) {
  float side = smoothstep(0.2, 0.7, abs(q.x));
  return dot(q - vec3(0.0, 0.66 - 0.32 * side, 0.68), normalize(vec3(0.0, 0.877, -0.481)));
}

float hairCap(vec3 p) {
  float tuft = noise(vec2(atan(p.x, p.z) * 9.0, p.y * 7.0));
  float cap = sdEllipsoid(p - vec3(0.0, 0.2, -0.04), vec3(0.785, 0.95, 0.9)) - 0.012 * tuft;
  float line = hairline(p);
  float ears = sdEllipsoid(vec3(abs(p.x), p.y, p.z) - vec3(0.76, -0.02, -0.02), vec3(0.16, 0.24, 0.2));
  cap += 0.035 * (1.0 - smoothstep(0.0, 0.18, line));
  return smax(smax(cap, -line, 0.04), -ears, 0.06);
}

vec2 pick(vec2 a, vec2 b) {
  return a.x < b.x ? a : b;
}

vec2 map(vec3 world) {
  vec2 torso = vec2(sdEllipsoid(world - vec3(0.0, -1.86, -0.25), vec3(1.35, 0.7, 0.62)), CLOTH);
  vec3 p = toHead(world);
  float bound = length(p - vec3(0.0, -0.2, 0.0)) - 1.45;
  if (bound > 0.3) {
    return pick(torso, vec2(bound, SKIN));
  }
  vec3 jawOffset = vec3(0.0, jawDrop, -jawDrop * 0.35);
  vec3 jawP = p + jawOffset;
  vec3 m = mouthSpace(p);
  vec3 jm = mouthSpace(jawP);

  float upper = upperFace(p, m);
  float lower = lowerFace(jawP);
  float uLip = upperLip(m);
  float lLip = lowerLip(jm);
  float lips = min(uLip, lLip);
  float face = smin(smin(upper, lower, 0.12), lips, 0.05);
  float cavity = mouthCavity(m);
  face = smax(face, -cavity, 0.018);
  face = smin(face, eyelids(p), 0.025);
  float neckJoin = smin(face, torso.x, 0.18);

  vec2 result = vec2(neckJoin, torso.x < face ? CLOTH : SKIN);
  if (result.y == SKIN) {
    if (cavity > -0.03 && cavity < 0.012 && face > -0.005) result.y = abs(cavity) < 0.006 ? MOUTH : result.y;
  }
  result = pick(result, vec2(teeth(m, jm), TEETH));
  result = pick(result, vec2(sdEllipsoid(jm - vec3(0.0, -0.468, 0.66), vec3(lipHalfWidth * 0.7, 0.03, 0.09)), TONGUE));
  result = pick(result, vec2(length(vec3(abs(p.x), p.y, p.z) - EYE_CENTER) - EYE_RADIUS, EYE));
  result = pick(result, vec2(hairCap(p), HAIR));
  return result;
}

float sdf(vec3 p) {
  return map(p).x;
}

vec3 normalAt(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float h = 0.0008;
  return normalize(k.xyy * sdf(p + k.xyy * h) + k.yyx * sdf(p + k.yyx * h) + k.yxy * sdf(p + k.yxy * h) + k.xxx * sdf(p + k.xxx * h));
}

vec2 march(vec3 ro, vec3 rd) {
  float t = 4.3;
  for (int i = 0; i < 140; i++) {
    vec2 hit = map(ro + rd * t);
    if (hit.x < 0.0006 * t) return vec2(t, hit.y);
    t += hit.x * 0.85;
    if (t > 9.0) break;
  }
  return vec2(-1.0, 0.0);
}

float softShadow(vec3 ro, vec3 rd) {
  float result = 1.0;
  float t = 0.02;
  for (int i = 0; i < 40; i++) {
    float h = sdf(ro + rd * t);
    result = min(result, 6.0 * h / t);
    t += clamp(h, 0.01, 0.15);
    if (result < 0.01 || t > 3.0) break;
  }
  return clamp(result, 0.0, 1.0);
}

float occlusion(vec3 p, vec3 n) {
  float occ = 0.0;
  float weight = 1.0;
  for (int i = 1; i <= 5; i++) {
    float h = 0.015 * float(i * i);
    occ += (h - sdf(p + n * h)) * weight;
    weight *= 0.7;
  }
  return clamp(1.0 - 2.2 * occ, 0.0, 1.0);
}

vec3 browColor(vec3 q, vec3 base) {
  vec3 m = vec3(abs(q.x), q.y, q.z);
  if (m.z < 0.45 || m.x < 0.06 || m.x > 0.46) return base;
  float along = clamp((m.x - 0.08) / 0.34, 0.0, 1.0);
  float center = 0.305 + browLift + 0.035 * sin(along * 3.0) + worry * 0.07 * (1.0 - along) - worry * 0.02;
  float thickness = mix(0.045, 0.02, along);
  float strands = noise(vec2(m.x * 90.0, m.y * 30.0));
  float amount = (1.0 - smoothstep(thickness * 0.6, thickness, abs(m.y - center))) * smoothstep(0.06, 0.1, m.x);
  return mix(base, vec3(0.09, 0.06, 0.05) * (0.7 + 0.6 * strands), amount * 0.92);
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

vec3 background(vec2 uv) {
  vec3 top = vec3(0.045, 0.06, 0.13);
  vec3 bottom = vec3(0.01, 0.015, 0.035);
  vec3 color = mix(bottom, top, smoothstep(-0.6, 0.6, uv.y));
  color += vec3(0.25, 0.2, 0.12) * 0.18 * exp(-3.0 * length(uv - vec2(-0.15, 0.25)));
  return color;
}

vec3 shade(vec3 pos, vec3 rd, float material) {
  vec3 n = normalAt(pos);
  vec3 q = toHead(pos);
  vec3 base = albedo(material, q);
  float ao = occlusion(pos, n);

  vec3 keyDir = normalize(vec3(-0.45, 0.5, 0.85));
  vec3 fillDir = normalize(vec3(0.8, 0.1, 0.5));
  vec3 rimDir = normalize(vec3(0.3, 0.6, -0.9));
  vec3 keyColor = vec3(1.3, 1.12, 0.95);
  vec3 fillColor = vec3(0.16, 0.2, 0.32);
  vec3 rimColor = vec3(0.8, 0.85, 1.1);

  float shadow = softShadow(pos + n * 0.004, keyDir);
  float skinLike = material == SKIN ? 1.0 : 0.0;
  float lip = material == SKIN ? lipMask(q) : 0.0;
  float wrap = mix(0.0, 0.35, skinLike);
  float ndl = dot(n, keyDir);
  float diffuse = clamp((ndl + wrap) / (1.0 + wrap), 0.0, 1.0);
  vec3 scatter = vec3(1.0, 0.35, 0.22) * skinLike * smoothstep(-0.2, 0.25, ndl) * (1.0 - smoothstep(0.25, 0.7, ndl)) * 0.35;
  vec3 keyShadow = mix(vec3(shadow), pow(vec3(shadow), vec3(1.0, 1.6, 2.2)), skinLike);

  vec3 light = keyColor * diffuse * keyShadow + scatter * keyColor;
  light += fillColor * clamp(dot(n, fillDir) * 0.5 + 0.5, 0.0, 1.0) * ao;
  light += vec3(0.05, 0.06, 0.09) * ao * (0.5 + 0.5 * n.y);
  float rim = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.0) * clamp(dot(n, rimDir) + 0.4, 0.0, 1.0);
  light += rimColor * rim * 0.7 * ao;

  vec3 color = base * light;

  vec3 halfway = normalize(keyDir - rd);
  float gloss = material == EYE ? 220.0 : lip > 0.5 ? 60.0 : material == TEETH ? 80.0 : material == HAIR ? 30.0 : 24.0;
  float strength = material == EYE ? 1.4 : lip > 0.5 ? 0.3 : material == TEETH ? 0.3 : material == HAIR ? 0.12 : material == CLOTH ? 0.03 : 0.12;
  float fresnel = 0.04 + 0.96 * pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 5.0);
  color += keyColor * pow(clamp(dot(n, halfway), 0.0, 1.0), gloss) * strength * shadow * (0.5 + fresnel);
  if (material == EYE) {
    color += vec3(0.9) * pow(clamp(dot(reflect(rd, n), normalize(vec3(-0.4, 0.5, 0.8))), 0.0, 1.0), 400.0) * ao;
    color *= mix(0.55, 1.0, smoothstep(0.6, 1.0, ao));
  }
  if (material == MOUTH || material == TONGUE) color = base * (0.3 + 0.6 * ao) + color * 0.3;
  if (material == TEETH) color = max(color, base * 0.35);
  return color;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;

  headRotation = rotY(uHeadYaw) * rotX(-uHeadPitch) * rotZ(uHeadRoll);
  jawDrop = uMouthOpen * 0.13;
  lipHalfWidth = mix(mix(0.12, 0.19, uMouthWidth), 0.075, uMouthRound);
  smileCurve = (uMouthWidth - 0.45) * 1.6 * (1.0 - uMouthOpen) * (1.0 - uMouthRound);
  worry = max(-uBrowRaise, 0.0);
  browLift = uBrowRaise * 0.05;
  float lidOpen = -0.4 - 0.3 * max(uBrowRaise, 0.0) + 0.3 * worry;
  lidUpper = mix(lidOpen, 1.62, uBlink);
  lidLower = mix(-0.62, -0.4, uBlink);

  vec3 ro = vec3(0.0, -0.18, 5.9);
  vec3 rd = normalize(vec3(uv, -1.95));

  vec3 color = background(uv);
  vec2 hit = march(ro, rd);
  if (hit.x > 0.0) {
    color = shade(ro + rd * hit.x, rd, hit.y);
  }

  color *= 1.0 - 0.35 * dot(uv, uv);
  color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
  color = pow(clamp(color, 0.0, 1.0), vec3(0.4545));
  outColor = vec4(color, 1.0);
}
`;
