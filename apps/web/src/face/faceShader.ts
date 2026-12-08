export const vertexShader = `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

import { clay } from "./shader/clay";
import { clayPieces } from "./shader/clayPieces";
import { thoughtBubble } from "./shader/thoughtBubble";
import { headGeometry } from "./shader/headGeometry";
import { marching, lighting } from "./shader/lighting";
import { materials } from "./shader/materials";
import { primitives } from "./shader/primitives";

const header = `#version 300 es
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
uniform float uThought;
uniform float uDots;
uniform float uTime;

out vec4 outColor;

const float SKIN = 1.0;
const float LIP = 2.0;
const float HAIR = 4.0;
const float BROW = 9.0;
const float BUBBLE = 10.0;
const float DOT = 11.0;
const float EYE = 3.0;
const float TEETH = 5.0;
const float MOUTH = 6.0;
const float TONGUE = 7.0;
const float CLOTH = 8.0;

const vec3 PIVOT = vec3(0.0, -0.85, -0.1);
const vec3 EYE_CENTER = vec3(0.255, 0.06, 0.588);
const float EYE_RADIUS = 0.112;

mat3 headRotation;
float jawDrop;
float lipHalfWidth;
float smileCurve;
float lidUpper;
float lidLower;
float browLift;
float worry;
`;

const main = `void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;

  headRotation = rotY(uHeadYaw) * rotX(-uHeadPitch) * rotZ(uHeadRoll);
  boilOffset = vec3(fract(sin(uTime * 12.9898) * 43758.5453), fract(sin(uTime * 78.233) * 43758.5453), fract(sin(uTime * 37.719) * 43758.5453)) * 6.2831;
  jawDrop = uMouthOpen * 0.13;
  lipHalfWidth = mix(mix(0.12, 0.19, uMouthWidth), 0.075, uMouthRound);
  smileCurve = (uMouthWidth - 0.35) * 2.6 * (1.0 - uMouthOpen) * (1.0 - uMouthRound);
  worry = max(-uBrowRaise, 0.0);
  browLift = uBrowRaise * 0.05;
  float lidOpen = -0.36 - 0.12 * max(uBrowRaise, 0.0) + 0.3 * worry;
  lidUpper = mix(lidOpen, 1.62, uBlink);
  lidLower = mix(-0.72, -0.45, uBlink);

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

export const fragmentShader = [
  header,
  primitives,
  clay,
  clayPieces,
  thoughtBubble,
  headGeometry,
  marching,
  materials,
  lighting,
  main,
].join("\n");
