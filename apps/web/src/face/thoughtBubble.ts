const SECONDS_PER_DOT = 0.45;
const MAX_DOTS = 3;

export function thinkingDots(time: number): number {
  return (Math.floor(time / SECONDS_PER_DOT + 1e-9) % MAX_DOTS) + 1;
}
