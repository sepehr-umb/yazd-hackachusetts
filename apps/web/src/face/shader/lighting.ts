export const marching = `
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
  float t = 0.03 + 0.03 * hash(gl_FragCoord.xy);
  for (int i = 0; i < 96; i++) {
    float h = sdf(ro + rd * t);
    result = min(result, 3.0 * h / t);
    t += clamp(h, 0.004, 0.035) * (0.8 + 0.4 * hash(gl_FragCoord.yx + t));
    if (result < 0.005 || t > 2.5) break;
  }
  result = clamp(result, 0.0, 1.0);
  return result * result * (3.0 - 2.0 * result);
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
`;

export const lighting = `
vec3 background(vec2 uv) {
  vec3 top = vec3(0.045, 0.06, 0.13);
  vec3 bottom = vec3(0.01, 0.015, 0.035);
  vec3 color = mix(bottom, top, smoothstep(-0.6, 0.6, uv.y));
  color += vec3(0.25, 0.2, 0.12) * 0.18 * exp(-3.0 * length(uv - vec2(-0.15, 0.25)));
  return color;
}

vec3 shade(vec3 pos, vec3 rd, float material) {
  vec3 q = toHead(pos);
  vec3 n = normalAt(pos);
  float bump = material == SKIN ? 0.09 : material == HAIR ? 0.12 : material == BROW ? 0.1 : material == LIP ? 0.05 : material == BUBBLE ? 0.07 : material == DOT ? 0.03 : material == CLOTH ? 0.06 : material == TEETH ? 0.01 : 0.0;
  if (bump > 0.0) n = clayNormal(n, q, bump);
  vec3 base = albedo(material, q);
  float ao = occlusion(pos, n);

  vec3 keyDir = normalize(vec3(-0.35, 0.45, 0.9));
  vec3 fillDir = normalize(vec3(0.8, 0.1, 0.5));
  vec3 rimDir = normalize(vec3(0.3, 0.6, -0.9));
  vec3 keyColor = vec3(1.3, 1.12, 0.95);
  vec3 fillColor = vec3(0.36, 0.37, 0.48);
  vec3 rimColor = vec3(0.8, 0.85, 1.1);

  float shadow = mix(0.22, 1.0, softShadow(pos + n * 0.012, keyDir));
  float skinLike = material == SKIN || material == LIP ? 1.0 : 0.0;
  float wrap = mix(0.2, 0.5, skinLike);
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
  float gloss = material == EYE ? 300.0 : material == TEETH ? 40.0 : material == LIP ? 18.0 : 9.0;
  float strength = material == EYE ? 1.8 : material == TEETH ? 0.15 : material == CLOTH ? 0.02 : material == LIP ? 0.12 : 0.07;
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
`;
