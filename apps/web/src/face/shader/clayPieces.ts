export const clayPieces = `
float clayBrows(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float lift = browLift * 1.4;
  vec3 inner = vec3(0.075, 0.21 + lift + worry * 0.05, 0.722);
  vec3 arch = vec3(0.22, 0.235 + lift + worry * 0.02, 0.748);
  vec3 shoulder = vec3(0.31, 0.222 + lift - worry * 0.005, 0.728);
  vec3 outer = vec3(0.39, 0.2 + lift - worry * 0.02, 0.685);
  float front = sdRoundCone(q, inner, arch, 0.022, 0.021);
  float back = min(sdRoundCone(q, arch, shoulder, 0.021, 0.017), sdRoundCone(q, shoulder, outer, 0.017, 0.012));
  return min(front, back);
}

float clayHair(vec3 p) {
  float cap = sdEllipsoid(p - vec3(0.0, 0.37, -0.13), vec3(0.7, 0.76, 0.8));
  float sides = sdEllipsoid(vec3(abs(p.x), p.y, p.z) - vec3(0.5, 0.42, 0.0), vec3(0.24, 0.3, 0.42));
  float swoop = sdEllipsoid(p - vec3(0.08, 0.84, 0.34), vec3(0.46, 0.2, 0.32));
  float fringe = sdEllipsoid(p - vec3(0.06, 0.6, 0.5), vec3(0.46, 0.14, 0.21));
  float hair = smin(smin(smin(cap, sides, 0.12), swoop, 0.12), fringe, 0.1);
  float around = atan(p.x, p.z);
  hair += 0.013 * (1.0 - abs(sin(around * 11.0 + p.y * 4.0))) + 0.008 * sin(around * 5.0 + p.y * 2.0);
  float side = smoothstep(0.2, 0.6, abs(p.x));
  float line = dot(p - vec3(0.0, 0.54 - 0.3 * side, 0.68), normalize(vec3(0.0, 0.877, -0.481)));
  float ears = sdEllipsoid(vec3(abs(p.x), p.y, p.z) - vec3(0.62, -0.02, -0.03), vec3(0.14, 0.26, 0.2));
  return smax(smax(hair, -line, 0.03), -ears, 0.04);
}
`;
