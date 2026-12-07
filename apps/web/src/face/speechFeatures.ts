export type SpeechFeatures = {
  loudnessDb: number;
  f1: number;
  f2: number;
  hiss: number;
};

const BYTE_MAX = 255;
const MIN_DB = -100;
const MAX_DB = -30;
const SPEECH_LOW_HZ = 80;
const SPEECH_HIGH_HZ = 5000;
const SPECTRUM_TOP_HZ = 8000;
const HISS_HZ = 3500;
const EMPHASIS_CORNER_HZ = 400;
const ENVELOPE_HALF_WIDTH_HZ = 90;
const F1_RANGE: [number, number] = [250, 1000];
const F2_LOW_HZ = 750;
const F2_HIGH_HZ = 2900;
const F1_F2_GAP_HZ = 300;

const SILENT: SpeechFeatures = { loudnessDb: -Infinity, f1: 0, f2: 0, hiss: 0 };

function byteToDb(byte: number) {
  return MIN_DB + (byte / BYTE_MAX) * (MAX_DB - MIN_DB);
}

function emphasisDb(hz: number) {
  return 10 * Math.log10(1 + (hz / EMPHASIS_CORNER_HZ) ** 2);
}

function slide(values: Float64Array, half: number, pick: (window: number[]) => number) {
  const out = new Float64Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const window: number[] = [];
    for (let j = Math.max(0, i - half); j <= Math.min(values.length - 1, i + half); j++) {
      window.push(values[j] ?? 0);
    }
    out[i] = pick(window);
  }
  return out;
}

function envelope(bins: ArrayLike<number>, hzPerBin: number) {
  const top = Math.min(bins.length, Math.ceil(F2_HIGH_HZ / hzPerBin) + 2);
  const emphasized = new Float64Array(top);
  for (let i = 0; i < top; i++) emphasized[i] = byteToDb(bins[i] ?? 0) + emphasisDb(i * hzPerBin);
  const half = Math.max(1, Math.round(ENVELOPE_HALF_WIDTH_HZ / hzPerBin));
  const hull = slide(emphasized, half, (window) => Math.max(...window));
  return slide(
    hull,
    half,
    (window) => window.reduce((sum, value) => sum + value, 0) / window.length,
  );
}

function peakHz(curve: Float64Array, hzPerBin: number, fromHz: number, toHz: number) {
  const from = Math.max(1, Math.ceil(fromHz / hzPerBin));
  const to = Math.min(curve.length - 2, Math.floor(toHz / hzPerBin));
  let best = -1;
  let highest = from;
  for (let i = from; i <= to; i++) {
    const value = curve[i] ?? -Infinity;
    if (value > (curve[highest] ?? -Infinity)) highest = i;
    const isPeak = value >= (curve[i - 1] ?? -Infinity) && value >= (curve[i + 1] ?? -Infinity);
    if (isPeak && (best < 0 || value > (curve[best] ?? -Infinity))) best = i;
  }
  if (best < 0) return highest * hzPerBin;
  const left = curve[best - 1] ?? 0;
  const center = curve[best] ?? 0;
  const right = curve[best + 1] ?? 0;
  const bend = left - 2 * center + right;
  const shift = bend === 0 ? 0 : (0.5 * (left - right)) / bend;
  return (best + Math.max(-0.5, Math.min(0.5, shift))) * hzPerBin;
}

export function speechFeatures(bins: ArrayLike<number>, hzPerBin: number): SpeechFeatures {
  let speechPower = 0;
  let totalPower = 0;
  let hissPower = 0;
  for (let i = 1; i < bins.length; i++) {
    const byte = bins[i] ?? 0;
    const hz = i * hzPerBin;
    if (byte === 0 || hz < SPEECH_LOW_HZ || hz >= SPECTRUM_TOP_HZ) continue;
    const power = 10 ** (byteToDb(byte) / 10);
    totalPower += power;
    if (hz < SPEECH_HIGH_HZ) speechPower += power;
    if (hz >= HISS_HZ) hissPower += power;
  }
  if (totalPower === 0) return SILENT;

  const curve = envelope(bins, hzPerBin);
  const f1 = peakHz(curve, hzPerBin, F1_RANGE[0], F1_RANGE[1]);
  const f2 = peakHz(curve, hzPerBin, Math.max(F2_LOW_HZ, f1 + F1_F2_GAP_HZ), F2_HIGH_HZ);
  return {
    loudnessDb: speechPower > 0 ? 10 * Math.log10(speechPower) : -Infinity,
    f1,
    f2,
    hiss: hissPower / totalPower,
  };
}
