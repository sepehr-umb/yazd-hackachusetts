export const headGeometry = `
float nose(vec3 p) {
  vec3 n = vec3(p.x * 1.15, p.y, p.z);
  float ridge = sdRoundCone(n, vec3(0.0, 0.07, 0.712), vec3(0.0, -0.265, 0.865), 0.03, 0.062);
  float base = sdEllipsoid(n - vec3(0.0, -0.305, 0.795), vec3(0.125, 0.044, 0.062));
  float d = smin(ridge, base, 0.045) * 0.87;
  float nostrils = sdEllipsoid(vec3(abs(p.x), p.y, p.z) - vec3(0.04, -0.352, 0.815), vec3(0.02, 0.008, 0.024));
  return smax(d, -nostrils, 0.012);
}

float upperFace(vec3 p, vec3 m) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = sdEllipsoid(p - vec3(0.0, 0.32, -0.12), vec3(0.63, 0.7, 0.72));
  d = smin(d, sdEllipsoid(p - vec3(0.0, 0.42, 0.22), vec3(0.5, 0.36, 0.46)), 0.2);
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.1, 0.16), vec3(0.53, 0.62, 0.58)), 0.3);
  d = smin(d, sdEllipsoid(q - vec3(0.36, -0.02, 0.45), vec3(0.17, 0.11, 0.17)), 0.2);
  d = smin(d, sdEllipsoid(q - vec3(0.25, 0.19 + browLift * 0.6, 0.62), vec3(0.16, 0.055, 0.12)), 0.1);
  d = smax(d, -sdEllipsoid(q - vec3(0.265, 0.055, 0.78), vec3(0.135, 0.095, 0.11)), 0.06);
  d = smin(d, sdEllipsoid(q - vec3(0.18, -0.2, 0.65), vec3(0.1, 0.11, 0.1)), 0.09);
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.29, 0.655), vec3(0.23, 0.12, 0.125)), 0.1);
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.1, 0.655), vec3(0.17, 0.2, 0.1)), 0.1);
  d = smin(d, nose(p), 0.05);
  float ear = sdEllipsoid(q - vec3(0.615, -0.0, -0.03), vec3(0.075, 0.215, 0.13));
  ear = smax(ear, -sdEllipsoid(q - vec3(0.665, -0.01, 0.0), vec3(0.038, 0.13, 0.07)), 0.03);
  d = smin(d, ear, 0.05);
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.44, 0.58), vec3(0.27, 0.14, 0.2)), 0.18);
  d = smin(d, sdCapsule(p, vec3(0.0, -0.55, -0.12), vec3(0.0, -1.4, -0.15), 0.29), 0.2);
  return d;
}

float upperLip(vec3 m) {
  float z = 0.768 + uMouthRound * 0.035;
  vec3 d = vec3(abs(m.x), m.y, m.z) - vec3(lipHalfWidth * 0.45, -0.497, z);
  d.y += d.x * 0.24;
  float wing = sdEllipsoid(d, vec3(lipHalfWidth * 0.6, 0.03, 0.042));
  float tubercle = sdEllipsoid(m - vec3(0.0, -0.512, z + 0.006), vec3(0.03, 0.017, 0.03));
  return smin(wing, tubercle, 0.02);
}

float lowerFace(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = sdEllipsoid(p - vec3(0.0, -0.46, 0.12), vec3(0.44, 0.36, 0.52));
  d = smin(d, sdCapsule(q, vec3(0.39, -0.38, 0.02), vec3(0.1, -0.77, 0.43), 0.06), 0.17);
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.75, 0.5), vec3(0.15, 0.1, 0.14)), 0.12);
  d = smin(d, sdEllipsoid(p - vec3(0.0, -0.64, 0.55), vec3(0.24, 0.12, 0.19)), 0.16);
  return d;
}

float lowerLip(vec3 m) {
  return sdEllipsoid(m - vec3(0.0, -0.556, 0.748 + uMouthRound * 0.035), vec3(lipHalfWidth * 0.82, 0.038, 0.048));
}

float mouthCavity(vec3 m) {
  return sdEllipsoid(m - vec3(0.0, -0.533 - jawDrop * 0.5, 0.71), vec3(lipHalfWidth * mix(0.85, 0.7, uMouthOpen), 0.008 + jawDrop * 0.5, 0.16));
}

float teeth(vec3 m, vec3 jaw) {
  vec3 bend = vec3(m.x, m.y, m.z + 1.6 * m.x * m.x);
  float upper = sdRoundBox(bend - vec3(0.0, -0.52, 0.715), vec3(lipHalfWidth * 0.62, 0.022, 0.03), 0.015);
  vec3 lowerBend = vec3(jaw.x, jaw.y, jaw.z + 1.6 * jaw.x * jaw.x);
  float lower = sdRoundBox(lowerBend - vec3(0.0, -0.545, 0.69), vec3(lipHalfWidth * 0.56, 0.018, 0.03), 0.014);
  return min(upper, lower);
}

float eyelids(vec3 p) {
  vec3 e = vec3(abs(p.x), p.y, p.z) - EYE_CENTER;
  float shell = abs(length(e) - EYE_RADIUS - 0.014) - 0.01;
  float upper = max(shell, -dot(e, vec3(0.0, cos(lidUpper), sin(lidUpper))));
  float lower = max(shell, -dot(e, vec3(0.0, -cos(lidLower), sin(lidLower))));
  return min(upper, lower);
}


vec2 map(vec3 world) {
  vec2 torso = vec2(sdEllipsoid(world - vec3(0.0, -1.86, -0.25), vec3(1.35, 0.7, 0.62)), CLOTH);
  vec3 p = toHead(world);
  float bound = length(p - vec3(0.0, -0.2, 0.0)) - 1.45;
  vec2 bubble = thoughtBubbleAt(world);
  if (bound > 0.3) {
    return pick(pick(torso, vec2(bound, SKIN)), bubble);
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
  float base = smin(upper, lower, 0.16);
  float face = smin(base, lips, 0.03);
  float cavity = mouthCavity(m);
  face = smax(face, -cavity, 0.018);
  face = smin(face, eyelids(p), 0.025);
  float brows = clayBrows(p);
  float hair = clayHair(p);
  float skin = face;
  face = smin(smin(face, brows, 0.012), hair, 0.015);
  face += clayWobble(p);
  float neckJoin = smin(face, torso.x, 0.18);

  vec2 result = vec2(neckJoin, torso.x < face ? CLOTH : SKIN);
  if (result.y == SKIN) {
    if (lips < base - 0.002 && cavity > 0.0) result.y = LIP;
    if (brows < skin) result.y = BROW;
    if (hair < min(skin, brows)) result.y = HAIR;
    if (cavity > -0.03 && cavity < 0.012 && face > -0.005) result.y = abs(cavity) < 0.006 ? MOUTH : result.y;
  }
  result = pick(result, vec2(teeth(m, jm), TEETH));
  result = pick(result, vec2(sdEllipsoid(jm - vec3(0.0, -0.573, 0.63), vec3(lipHalfWidth * 0.7, 0.03, 0.09)), TONGUE));
  result = pick(result, vec2(length(vec3(abs(p.x), p.y, p.z) - EYE_CENTER) - EYE_RADIUS, EYE));
  return pick(result, bubble);
}
`;
