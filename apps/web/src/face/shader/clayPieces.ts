export const clayPieces = `
float clayBrows(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float lift = browLift * 1.4;
  vec3 inner = vec3(0.09, 0.205 + lift + worry * 0.05, 0.712);
  vec3 arch = vec3(0.22, 0.228 + lift + worry * 0.02, 0.735);
  vec3 outer = vec3(0.35, 0.205 + lift - worry * 0.02, 0.665);
  return min(sdRoundCone(q, inner, arch, 0.034, 0.031), sdRoundCone(q, arch, outer, 0.031, 0.019));
}

float clayHair(vec3 p) {
  float cap = sdEllipsoid(p - vec3(0.0, 0.36, -0.13), vec3(0.67, 0.73, 0.77));
  float swoop = sdEllipsoid(p - vec3(0.08, 0.8, 0.36), vec3(0.42, 0.17, 0.3));
  float fringe = sdEllipsoid(p - vec3(0.06, 0.6, 0.5), vec3(0.44, 0.13, 0.2));
  float hair = smin(smin(cap, swoop, 0.12), fringe, 0.1);
  float strands = atan(p.x, p.z) * 16.0 + p.y * 4.0;
  hair += 0.009 * (1.0 - abs(sin(strands)));
  float side = smoothstep(0.2, 0.6, abs(p.x));
  float line = dot(p - vec3(0.0, 0.54 - 0.3 * side, 0.68), normalize(vec3(0.0, 0.877, -0.481)));
  float ears = sdEllipsoid(vec3(abs(p.x), p.y, p.z) - vec3(0.62, -0.02, -0.03), vec3(0.14, 0.26, 0.2));
  return smax(smax(hair, -line, 0.03), -ears, 0.04);
}
`;
