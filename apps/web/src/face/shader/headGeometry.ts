export const headGeometry = `
float upperFace(vec3 p, vec3 m) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = sdEllipsoid(p - vec3(0.0, 0.14, 0.0), vec3(0.74, 0.86, 0.84));
  d = smin(d, sdEllipsoid(q - vec3(0.32, -0.08, 0.46), vec3(0.25, 0.2, 0.26)), 0.26);
  d = smin(d, sdEllipsoid(q - vec3(0.25, 0.27 + browLift * 0.4, 0.6), vec3(0.2, 0.065, 0.16)), 0.1);
  d = smax(d, -sdEllipsoid(q - vec3(0.255, 0.115, 0.83), vec3(0.155, 0.115, 0.1)), 0.06);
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
`;
