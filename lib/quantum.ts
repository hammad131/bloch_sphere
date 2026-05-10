import { BlochInfo, Complex, GateName, QubitState } from "../types/quantum";

const EPS = 1e-10;

export const c = (re = 0, im = 0): Complex => ({ re, im });

export const add = (a: Complex, b: Complex): Complex => c(a.re + b.re, a.im + b.im);
export const sub = (a: Complex, b: Complex): Complex => c(a.re - b.re, a.im - b.im);
export const scale = (a: Complex, s: number): Complex => c(a.re * s, a.im * s);
export const mul = (a: Complex, b: Complex): Complex =>
  c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const conj = (a: Complex): Complex => c(a.re, -a.im);
export const abs2 = (a: Complex): number => a.re * a.re + a.im * a.im;
export const arg = (a: Complex): number => Math.atan2(a.im, a.re);

export const degToRad = (d: number) => (d * Math.PI) / 180;
export const radToDeg = (r: number) => (r * 180) / Math.PI;
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const normalizeAngleDeg = (d: number) => ((d % 360) + 360) % 360;

export const fromPolar = (mag: number, angleRad: number): Complex =>
  c(mag * Math.cos(angleRad), mag * Math.sin(angleRad));

export function normalizeState(state: QubitState): QubitState {
  const n = Math.sqrt(abs2(state.alpha) + abs2(state.beta));
  if (n < EPS) {
    return { alpha: c(1, 0), beta: c(0, 0) };
  }
  return {
    alpha: scale(state.alpha, 1 / n),
    beta: scale(state.beta, 1 / n),
  };
}

export function anglesToState(
  thetaDeg: number,
  phiYDeg: number,
  globalPhaseDeg = 0
): QubitState {
  const theta = degToRad(thetaDeg);
  const phiY = degToRad(phiYDeg);
  const chi = degToRad(globalPhaseDeg);

  // Standard phase measured from +X:
  const delta = Math.PI / 2 - phiY;

  const alpha = fromPolar(Math.cos(theta / 2), chi);
  const beta = fromPolar(Math.sin(theta / 2), chi + delta);

  return normalizeState({ alpha, beta });
}

export function stateToBloch(state: QubitState): BlochInfo {
  const s = normalizeState(state);
  const { alpha, beta } = s;

  const prod = mul(conj(alpha), beta);

  const x = 2 * prod.re;
  const y = 2 * prod.im;
  const z = abs2(alpha) - abs2(beta);

  const thetaDeg = radToDeg(Math.acos(clamp(z, -1, 1)));
  const deltaDeg = normalizeAngleDeg(radToDeg(Math.atan2(y, x)));

  // Correct azimuth from +Y axis:
  const phiYDeg = normalizeAngleDeg(radToDeg(Math.atan2(x, y)));

  const globalPhaseDeg = normalizeAngleDeg(
    radToDeg(abs2(alpha) > EPS ? arg(alpha) : arg(beta))
  );

  return {
    x,
    y,
    z,
    thetaDeg,
    phiYDeg,
    deltaDeg,
    globalPhaseDeg,
    p0: abs2(alpha),
    p1: abs2(beta),
  };
}

export function applyGate(state: QubitState, gate: GateName): QubitState {
  const s = normalizeState(state);
  const a = s.alpha;
  const b = s.beta;
  const invSqrt2 = 1 / Math.sqrt(2);

  switch (gate) {
    case "X":
      return normalizeState({ alpha: b, beta: a });

    case "Y":
      // [[0, -i], [i, 0]]
      return normalizeState({
        alpha: c(b.im, -b.re), // -i b
        beta: c(-a.im, a.re),  // i a
      });

    case "Z":
      return normalizeState({
        alpha: a,
        beta: c(-b.re, -b.im),
      });

    case "H":
      return normalizeState({
        alpha: scale(add(a, b), invSqrt2),
        beta: scale(sub(a, b), invSqrt2),
      });

    case "S":
      return normalizeState({
        alpha: a,
        beta: c(-b.im, b.re), // i b
      });

    case "T":
      return normalizeState({
        alpha: a,
        beta: mul(b, fromPolar(1, Math.PI / 4)),
      });

    default:
      return s;
  }
}

export function interpolateStates(a: QubitState, b: QubitState, t: number): QubitState {
  const mixed: QubitState = {
    alpha: c(a.alpha.re * (1 - t) + b.alpha.re * t, a.alpha.im * (1 - t) + b.alpha.im * t),
    beta: c(a.beta.re * (1 - t) + b.beta.re * t, a.beta.im * (1 - t) + b.beta.im * t),
  };
  return normalizeState(mixed);
}

export function measureState(state: QubitState): { result: 0 | 1; collapsed: QubitState } {
  const s = normalizeState(state);
  const p0 = abs2(s.alpha);
  const r = Math.random();

  if (r < p0) {
    return {
      result: 0,
      collapsed: { alpha: c(1, 0), beta: c(0, 0) },
    };
  }

  return {
    result: 1,
    collapsed: { alpha: c(0, 0), beta: c(1, 0) },
  };
}

export function fmt(v: number) {
  if (Math.abs(v) < 1e-10) return "0.000";
  return v.toFixed(3);
}

export function complexToString(z: Complex) {
  const sign = z.im >= 0 ? "+" : "-";
  return `${fmt(z.re)} ${sign} ${fmt(Math.abs(z.im))}i`;
}