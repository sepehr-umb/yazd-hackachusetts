import type { AudioFrame } from "./faceAnimator";

const FFT_SIZE = 2048;
const MIN_DB = -100;
const MAX_DB = -30;
const BYTE_MAX = 255;

export type OfflineSpectrum = { at(seconds: number): AudioFrame & { bins: Uint8Array } };

function blackman(size: number) {
  const window = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const x = (2 * Math.PI * i) / size;
    window[i] = 0.42 - 0.5 * Math.cos(x) + 0.08 * Math.cos(2 * x);
  }
  return window;
}

function fft(real: Float64Array, imag: Float64Array) {
  const n = real.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j] ?? 0, real[i] ?? 0];
      [imag[i], imag[j]] = [imag[j] ?? 0, imag[i] ?? 0];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const step = (-2 * Math.PI) / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < size / 2; k++) {
        const cos = Math.cos(step * k);
        const sin = Math.sin(step * k);
        const a = start + k;
        const b = a + size / 2;
        const re = (real[b] ?? 0) * cos - (imag[b] ?? 0) * sin;
        const im = (real[b] ?? 0) * sin + (imag[b] ?? 0) * cos;
        real[b] = (real[a] ?? 0) - re;
        imag[b] = (imag[a] ?? 0) - im;
        real[a] = (real[a] ?? 0) + re;
        imag[a] = (imag[a] ?? 0) + im;
      }
    }
  }
}

export function createOfflineSpectrum(samples: Float32Array, sampleRate: number): OfflineSpectrum {
  const window = blackman(FFT_SIZE);
  const hzPerBin = sampleRate / FFT_SIZE;

  return {
    at(seconds) {
      const end = Math.round(seconds * sampleRate);
      const real = new Float64Array(FFT_SIZE);
      const imag = new Float64Array(FFT_SIZE);
      for (let i = 0; i < FFT_SIZE; i++) {
        const index = end - FFT_SIZE + i;
        real[i] =
          index >= 0 && index < samples.length ? (samples[index] ?? 0) * (window[i] ?? 0) : 0;
      }
      fft(real, imag);
      const bins = new Uint8Array(FFT_SIZE / 2);
      for (let i = 0; i < bins.length; i++) {
        const magnitude = Math.hypot(real[i] ?? 0, imag[i] ?? 0) / FFT_SIZE;
        const db = magnitude > 0 ? 20 * Math.log10(magnitude) : -Infinity;
        bins[i] = Math.round(
          Math.min(1, Math.max(0, (db - MIN_DB) / (MAX_DB - MIN_DB))) * BYTE_MAX,
        );
      }
      return { bins, hzPerBin };
    },
  };
}
