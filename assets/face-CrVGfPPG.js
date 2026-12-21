(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=[`idle`,`listening`,`thinking`,`speaking`,`error`],t=[`orchestrator`,`comms`,`home`,`media`,`clarifier`,`settings`,`clock`],n=[`started`,`succeeded`,`failed`],r=[`user`,`assistant`],i={speechRate:{kind:`number`,min:.5,max:1.5,default:1},captionSize:{kind:`enum`,values:[`small`,`medium`,`large`,`extra-large`],default:`large`},highContrast:{kind:`boolean`,default:!0},silenceWaitMs:{kind:`integer`,min:800,max:4e3,default:1500}},a={speechRate:i.speechRate.default,captionSize:i.captionSize.default,highContrast:i.highContrast.default,silenceWaitMs:i.silenceWaitMs.default};function o(e){return typeof e==`string`&&Object.hasOwn(i,e)}function s(e,t){if(!o(e))return!1;let n=i[e];switch(n.kind){case`number`:return typeof t==`number`&&Number.isFinite(t)&&t>=n.min&&t<=n.max;case`integer`:return typeof t==`number`&&Number.isInteger(t)&&t>=n.min&&t<=n.max;case`enum`:return typeof t==`string`&&n.values.includes(t);case`boolean`:return typeof t==`boolean`}}function c(e){return typeof e==`object`&&!!e&&!Array.isArray(e)}function l(e,t){return typeof t==`string`&&e.includes(t)}function u(i){if(!c(i))return!1;switch(i.type){case`state`:return l(e,i.state);case`agent`:return l(t,i.agent);case`transcript`:return typeof i.text==`string`;case`tool_call`:return typeof i.tool==`string`&&l(n,i.status);case`speech`:return typeof i.audioUrl==`string`;case`caption`:return l(r,i.speaker)&&typeof i.text==`string`&&typeof i.english==`string`;case`setting_changed`:return o(i.name)&&s(i.name,i.value);case`settings_reset`:return!0;default:return!1}}var d={failure:{toolFailed:(e,t)=>`${e} failed: ${t}`,invalidToolCall:e=>`The assistant asked for an action it cannot do: ${e}`,tooManySteps:`The assistant took too many steps`,unroutable:`The assistant does not know how to help with that`,llmError:e=>`The language model failed: ${e}`},audio:{emptyRecording:`The recording was empty`,nothingHeard:`Nothing was heard in the recording`,transcriptionFailed:e=>`The recording could not be transcribed: ${e}`},textInput:{label:`Type a request`,send:`Send`},voice:{start:`Start recording`,stop:`Stop recording`,listening:`Listening`,thinking:`Thinking`,nothingHeard:`Nothing was heard`},companion:{talk:`Tap to talk`,talkTo:e=>`Tap to talk to ${e}`,stop:`Tap to stop`},shortcuts:{title:`Shortcuts`},characters:{orb:`Glowing orb`,face:`Face`},personalize:{open:`Personalize`,title:`Make it yours`,name:`Name`,color:`Color`,shape:`Shape`,character:`Character`,language:`Language`,done:`Done`,shapes:{circle:`Circle`,blob:`Blob`,ring:`Ring`},hues:{apricot:`Apricot`,coral:`Coral`,rose:`Rose`,terracotta:`Terracotta`,honey:`Honey`,marigold:`Marigold`}},request:{unexpectedResponse:`Unexpected response from the server`},captions:{translationUnavailable:`Translation unavailable`},activity:{title:`Activity`,details:`Details`,request:e=>`Request: ${e}`,state:e=>`State: ${e}`,agent:e=>`Agent: ${e}`,toolCall:(e,t)=>`Tool ${e}: ${t}`,speech:e=>`Speech: ${e}`,userCaption:(e,t)=>`You said: ${e} · English: ${t}`,assistantCaption:(e,t)=>`Assistant said: ${e} · English: ${t}`},settings:{names:{speechRate:`Speech rate`,captionSize:`Caption size`,highContrast:`High contrast`,silenceWaitMs:`Silence wait`},valueLabels:{on:`on`,off:`off`},changed:(e,t)=>`Setting changed: ${e} is now ${t}`,reset:`Settings reset to defaults`},clock:{unavailable:`The time is unavailable`}};function f(e){let t=e?.error;return typeof t==`string`?t:d.request.unexpectedResponse}function p(e,t,n,r){return e+(t-e)*(1-Math.exp(-r*n))}function m(e,t,n,r){let i={...e};for(let a of Object.keys(t))i[a]=p(e[a],t[a],n,r);return i}var h=30,g=25,ee=35,_=-55;function v(){let e=-1/0,t=!1;return{update(n,r){if(!Number.isFinite(n)||n<_)return t=!1,{level:0,voiced:t};n>e&&(e=n);let i=e-n;return t=t?i<ee:i<g,t&&(e+=(n-e)*(1-Math.exp(-.4*r))),{level:Math.min(1,Math.max(0,1-i/h)),voiced:t}}}}function y({attackRate:e=60,releaseRate:t=10,shapeRate:n=20}={}){let r={open:0,width:1,round:0};return{update(i,a){let o=i.open>r.open?e:t;return r={open:p(r.open,i.open,a,o),width:p(r.width,i.width,a,n),round:p(r.round,i.round,a,n)},r}}}var b={open:0,width:1,round:0},x=.45,S=.15,C=.75;function w(e,t,n){let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)}var te=e=>Math.min(1,Math.max(0,e)),T=(e,t,n)=>e+(t-e)*n;function ne({f1:e,f2:t},n){if(e===0)return{open:n*.7,width:.6,round:0};let r=w(300,750,e),i=1-w(900,1400,t),a=w(1500,2100,t),o=i*(1-.6*r);return{open:n*T(x,1,r),width:te(.6+.4*a-.5*o),round:o}}function re(e,t){if(!t.voiced)return b;let n=ne(e,t.level),r=w(.35,.65,e.hiss);return{open:T(n.open,S*Math.max(t.level,.5),r),width:T(n.width,C,r),round:T(n.round,n.round*.4,r)}}var ie=255,ae=-100,oe=80,se=5e3,ce=8e3,E=3500,D=400,O=90,k=[250,1e3],A=750,j=2900,M=300,N={loudnessDb:-1/0,f1:0,f2:0,hiss:0};function P(e){return ae+e/ie*70}function F(e){return 10*Math.log10(1+(e/D)**2)}function I(e,t,n){let r=new Float64Array(e.length);for(let i=0;i<e.length;i++){let a=[];for(let n=Math.max(0,i-t);n<=Math.min(e.length-1,i+t);n++)a.push(e[n]??0);r[i]=n(a)}return r}function L(e,t){let n=Math.min(e.length,Math.ceil(j/t)+2),r=new Float64Array(n);for(let i=0;i<n;i++)r[i]=P(e[i]??0)+F(i*t);let i=Math.max(1,Math.round(O/t));return I(I(r,i,e=>Math.max(...e)),i,e=>e.reduce((e,t)=>e+t,0)/e.length)}function R(e,t,n,r){let i=Math.max(1,Math.ceil(n/t)),a=Math.min(e.length-2,Math.floor(r/t)),o=-1,s=i;for(let t=i;t<=a;t++){let n=e[t]??-1/0;n>(e[s]??-1/0)&&(s=t),n>=(e[t-1]??-1/0)&&n>=(e[t+1]??-1/0)&&(o<0||n>(e[o]??-1/0))&&(o=t)}if(o<0)return s*t;let c=e[o-1]??0,l=e[o]??0,u=e[o+1]??0,d=c-2*l+u,f=d===0?0:.5*(c-u)/d;return(o+Math.max(-.5,Math.min(.5,f)))*t}function z(e,t){let n=0,r=0,i=0;for(let a=1;a<e.length;a++){let o=e[a]??0,s=a*t;if(o===0||s<oe||s>=ce)continue;let c=10**(P(o)/10);r+=c,s<se&&(n+=c),s>=E&&(i+=c)}if(r===0)return N;let a=L(e,t),o=R(a,t,k[0],k[1]),s=R(a,t,Math.max(A,o+M),j);return{loudnessDb:n>0?10*Math.log10(n):-1/0,f1:o,f2:s,hiss:i/r}}var B=.07,V=25,H=.25,U=.35,W={loudnessDb:-1/0,f1:0,f2:0,hiss:0};function G(){let e=v(),t=y({attackRate:40,releaseRate:22,shapeRate:16}),n=0,r=0,i=1/0;return{update(a,o){let s=a?z(a.bins,a.hzPerBin):W,c=e.update(s.loudnessDb,o);if(c.voiced&&s.f1>0&&s.hiss<U){let e=i>H||n===0;n=e?s.f1:p(n,s.f1,o,V),r=e?s.f2:p(r,s.f2,o,V),i=0}else c.voiced||(i+=o);let l=a?re({...s,f1:n,f2:r},c):b;return t.update(l,o)}}}var le=.25;function ue({events:e,context:t,settings:n,createAudio:r=()=>new Audio,onFinished:i=()=>{}}){let a=t.createAnalyser();a.smoothingTimeConstant=le;let o=t.createDelay(B*2);o.delayTime.value=B,o.connect(t.destination);let s=new Uint8Array(a.frequencyBinCount),c=r(),l=t.createMediaElementSource(c);l.connect(a),l.connect(o);let u=!1,d=0,f=()=>{u=!1,i()};c.onended=f;let p=async e=>{let r=++d;if(await t.resume(),r===d){c.pause(),c.src=e,c.preservesPitch=!0,c.playbackRate=n.get().speechRate,u=!0;try{await c.play()}catch(e){throw r===d&&f(),e}}},m=e.subscribe(e=>{e.type===`speech`&&p(e.audioUrl).catch(e=>console.error(e))});return{frame(){return u?(a.getByteFrequencyData(s),{bins:s,hzPerBin:t.sampleRate/a.fftSize}):null},dispose(){m(),c.pause()}}}function de({random:e=Math.random,minInterval:t=2,maxInterval:n=6,duration:r=.16}={}){let i=()=>t+e()*(n-t),a=i(),o=0,s=!1;return{update(e){if(s)o+=e;else{if(a-=e,a>0)return 0;s=!0,o=-a}return o>=r?(s=!1,a=i()-(o-r),0):Math.sin(Math.PI*o/r)}}}var K=(e,t,n)=>e+(t-e)*n;function fe(e,t,n){return{...e,blink:Math.max(e.blink,n),mouthOpen:Math.max(e.mouthOpen,t.open),mouthWidth:K(e.mouthWidth,t.width,t.open),mouthRound:K(e.mouthRound,t.round,t.open)}}var q={mouthOpen:0,mouthWidth:.6,mouthRound:0,blink:0,browRaise:0,headYaw:0,headPitch:0,headRoll:0,gazeX:0,gazeY:0,thought:0,thinkingFor:0},pe={idle:q,listening:{...q,browRaise:.6,headRoll:.08,headPitch:-.04},thinking:{...q,mouthWidth:.35,mouthRound:.5,browRaise:.25,headYaw:-.12,headPitch:.1,gazeX:-.6,gazeY:.6,thought:1},speaking:{...q,mouthWidth:.7,browRaise:.15},error:{...q,mouthWidth:.2,browRaise:-.8,headPitch:-.12,headRoll:-.04,gazeY:-.3}};function J(e){return{...pe[e]}}var me=2.3,he=.05,Y=e=>Math.min(1,Math.max(0,e));function X(e){let t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}function Z(e,t){let n=e/me,r=Math.floor(n),i=Y((n-r)/he),a=X(r-1+t)*2-1;return a+(X(r+t)*2-1-a)*i*i*(3-2*i)}function ge(e,t){let n=Y(t);return{yaw:.035*Math.sin(e*.37)+.015*Math.sin(e*.91+1.3),pitch:.02*Math.sin(e*.53+.7)+.05*n*Math.sin(e*5.1),roll:.015*Math.sin(e*.29+2.1),gazeX:.08*Z(e,0),gazeY:.05*Z(e,17)}}function _e(e,t){return{...e,headYaw:e.headYaw+t.yaw,headPitch:e.headPitch+t.pitch,headRoll:e.headRoll+t.roll,gazeX:e.gazeX+t.gazeX,gazeY:e.gazeY+t.gazeY}}var ve=6;function ye({random:e}={}){let t=`idle`,n=J(t),r=0,i=0,a=de({random:e}),o=G();return{get state(){return t},apply(e){e.type===`state`&&(t=e.state)},update(e,s){r+=e,i=t===`thinking`?i+e:0,n=m(n,J(t),e,ve);let c=fe(n,o.update(s,e),a.update(e));return{..._e(c,ge(r,c.mouthOpen)),thinkingFor:i}}}}function be({dwellMs:t=3e3,voices:n=[]}={}){let r=new Set,i=0,a=0,o,s=e=>r.forEach(t=>t(e)),c=()=>{let t=e[i]??`idle`;s({type:`state`,state:t});let r=n[a%n.length];t===`speaking`&&r!==void 0&&(a++,s({type:`speech`,audioUrl:r}))},l=()=>{clearInterval(o),o=void 0};return{subscribe(e){return r.add(e),()=>r.delete(e)},start(){o===void 0&&(c(),o=setInterval(()=>{i=(i+1)%e.length,c()},t))},stop:l,show(t){l(),i=e.indexOf(t),c()},speak(t){l(),i=e.indexOf(`speaking`),s({type:`state`,state:`speaking`}),s({type:`speech`,audioUrl:t})}}}var xe=1e-9;function Se(e=15){let t=-1/0,n;return{frame(r){if(e<=0)return r;let i=Math.floor(r.uTime*e+xe);return(!n||i!==t)&&(t=i,n={...r,uTime:i/e}),n}}}var Ce=.45,we=3;function Te(e){return Math.floor(e/Ce+1e-9)%we+1}function Ee(e,t){return{uMouthOpen:e.mouthOpen,uMouthWidth:e.mouthWidth,uMouthRound:e.mouthRound,uBlink:e.blink,uBrowRaise:e.browRaise,uHeadYaw:e.headYaw,uHeadPitch:e.headPitch,uHeadRoll:e.headRoll,uGazeX:e.gazeX,uGazeY:e.gazeY,uThought:e.thought,uDots:Te(e.thinkingFor),uTime:t}}var De=.1;function Oe({animator:e,renderer:t,getAudio:n,requestFrame:r,cancelFrame:i}){let a=0,o,s=0,c=Se(),l=i=>{o??=i;let u=Math.min((i-(s||i))/1e3,De);s=i;let d=(i-o)/1e3;t.render(c.frame(Ee(e.update(u,n()),d))),a=r(l)};return a=r(l),{stop(){i(a)}}}var Q=`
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
`,ke=`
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
`,Ae=`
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
`,je=`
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
`,Me=`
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
`,Ne=`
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
`,Pe=`
vec3 eyeColor(vec3 q) {
  vec3 m = vec3(abs(q.x), q.y, q.z);
  vec3 local = normalize(m - EYE_CENTER);
  vec3 gaze = normalize(vec3(uGazeX * sign(q.x) * 0.45, uGazeY * 0.4, 1.0));
  float angle = acos(clamp(dot(local, gaze), -1.0, 1.0));
  vec3 sclera = vec3(0.93, 0.91, 0.87);
  vec3 iris = vec3(0.22, 0.15, 0.11);
  vec3 color = mix(iris, sclera, smoothstep(0.41, 0.45, angle));
  return mix(vec3(0.03), color, smoothstep(0.21, 0.24, angle));
}

vec3 albedo(float material, vec3 q) {
  if (material == EYE) return eyeColor(q);
  if (material == HAIR || material == BROW) return vec3(0.15, 0.08, 0.05) * (0.85 + 0.3 * noise3(q * 6.0));
  if (material == LIP) return vec3(0.6, 0.24, 0.23) * (0.92 + 0.12 * noise3(q * 8.0));
  if (material == BUBBLE) return vec3(0.93, 0.9, 0.82) * (0.94 + 0.08 * noise3(q * 5.0));
  if (material == DOT) return vec3(0.12, 0.12, 0.17);
  if (material == TEETH) return vec3(0.85, 0.83, 0.78);
  if (material == TONGUE) return vec3(0.5, 0.25, 0.25);
  if (material == MOUTH) return vec3(0.3, 0.12, 0.12);
  if (material == CLOTH) return vec3(0.13, 0.22, 0.3) * (0.9 + 0.2 * noise3(q * 25.0));
  vec3 clayTone = vec3(0.7, 0.37, 0.23);
  float mottle = noise3(q * 3.0 + 4.0);
  return clayTone * (0.94 + 0.1 * mottle);
}
`,Fe=`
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

float sdRoundCone(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a;
  float l2 = dot(ba, ba);
  float rr = r1 - r2;
  float a2 = l2 - rr * rr;
  float il2 = 1.0 / l2;
  vec3 pa = p - a;
  float y = dot(pa, ba);
  float z = y - l2;
  vec3 xv = pa * l2 - ba * y;
  float x2 = dot(xv, xv);
  float y2 = y * y * l2;
  float z2 = z * z * l2;
  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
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

vec2 pick(vec2 a, vec2 b) {
  return a.x < b.x ? a : b;
}
`,Ie=`#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`,Le=[`#version 300 es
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
`,Fe,Q,ke,Ae,je,Me,Pe,Ne,`void main() {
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
`].join(`
`);function $(e,t,n){let r=e.createShader(t);if(!r)throw Error(`Could not create shader`);if(e.shaderSource(r,n),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(r)??`Shader compile failed`);return r}function Re(e){let t=e.createProgram();if(!t)throw Error(`Could not create program`);if(e.attachShader(t,$(e,e.VERTEX_SHADER,Ie)),e.attachShader(t,$(e,e.FRAGMENT_SHADER,Le)),e.linkProgram(t),!e.getProgramParameter(t,e.LINK_STATUS))throw Error(e.getProgramInfoLog(t)??`Program link failed`);return t}function ze(e){let t=e.getContext(`webgl2`);if(!t)throw Error(`WebGL2 is not available`);let n=Re(t),r=t.getUniformLocation(n,`uResolution`);return{render(i){let a=window.devicePixelRatio||1,o=Math.round(e.clientWidth*a),s=Math.round(e.clientHeight*a);(e.width!==o||e.height!==s)&&(e.width=o,e.height=s),t.viewport(0,0,o,s),t.useProgram(n),t.uniform2f(r,o,s);for(let[e,r]of Object.entries(i))t.uniform1f(t.getUniformLocation(n,e),r);t.drawArrays(t.TRIANGLES,0,3)}}}export{ue as a,f as c,o as d,s as f,e as g,t as h,ye as i,d as l,i as m,Oe as n,G as o,a as p,be as r,p as s,ze as t,u};