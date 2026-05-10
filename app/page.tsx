"use client";

import React, { useMemo, useState } from "react";
import BlochScene  from "../components/BlochScene";
import GateButtons from "../components/GateButtons";
import {
  anglesToState,
  applyGate,
  complexToString,
  fmt,
  interpolateStates,
  measureState,
  normalizeState,
  stateToBloch,
} from "../lib/quantum";
import { GateName, QubitState } from "../types/quantum";

function animateTransition(
  from: QubitState,
  to: QubitState,
  setState: (s: QubitState) => void,
  onDone: () => void,
  duration = 450
) {
  const start = performance.now();

  function frame(now: number) {
    const t = Math.min(1, (now - start) / duration);
    setState(interpolateStates(from, to, t));

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      setState(normalizeState(to));
      onDone();
    }
  }

  requestAnimationFrame(frame);
}

export default function Page() {
  const [state, setState] = useState<QubitState>(anglesToState(60, 0, 0));
  const [isAnimating, setIsAnimating] = useState(false);
  const [lastMeasurement, setLastMeasurement] = useState<string>("None");

  const [alphaRe, setAlphaRe] = useState("0.866");
  const [alphaIm, setAlphaIm] = useState("0");
  const [betaRe, setBetaRe] = useState("0");
  const [betaIm, setBetaIm] = useState("0.5");

  const bloch = useMemo(() => stateToBloch(state), [state]);

  function syncInputsFromState(s: QubitState) {
    setAlphaRe(s.alpha.re.toFixed(6));
    setAlphaIm(s.alpha.im.toFixed(6));
    setBetaRe(s.beta.re.toFixed(6));
    setBetaIm(s.beta.im.toFixed(6));
  }

  function updateFromAmplitudeInputs() {
    const next: QubitState = {
      alpha: {
        re: Number(alphaRe) || 0,
        im: Number(alphaIm) || 0,
      },
      beta: {
        re: Number(betaRe) || 0,
        im: Number(betaIm) || 0,
      },
    };

    const normalized = normalizeState(next);
    setState(normalized);
    syncInputsFromState(normalized);
  }

  function runGate(gate: GateName) {
    if (isAnimating) return;
    setIsAnimating(true);
    const target = applyGate(state, gate);
    animateTransition(state, target, setState, () => {
      syncInputsFromState(target);
      setIsAnimating(false);
    });
  }

  function measure() {
    if (isAnimating) return;
    const result = measureState(state);
    setState(result.collapsed);
    syncInputsFromState(result.collapsed);
    setLastMeasurement(result.result === 0 ? "|0⟩" : "|1⟩");
  }

  function resetToZero() {
    const s = anglesToState(0, 0, 0);
    setState(s);
    syncInputsFromState(s);
    setLastMeasurement("None");
  }

  function setPreset(thetaDeg: number, phiYDeg: number) {
    const s = anglesToState(thetaDeg, phiYDeg, 0);
    setState(s);
    syncInputsFromState(s);
    setLastMeasurement("None");
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Bloch Sphere Visualizer</h1>
          {/* <p className="mt-2 text-slate-300 max-w-4xl">
            Improved version with amplitude inputs, animated gates, measurement simulation,
            and corrected azimuthal angle measured from <strong>+Y axis</strong>.
          </p> */}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-6">
          <section className="h-[580px] rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
            <BlochScene state={state} />
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-5">
            <div>
              <h2 className="text-xl font-semibold">Amplitude Input</h2>
              <p className="text-sm text-slate-400 mt-1">
                Enter α and β, then normalize automatically.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-slate-300">α real</label>
                <input
                  value={alphaRe}
                  onChange={(e) => setAlphaRe(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                />
              </div>
              <div>
                <label className="text-sm text-slate-300">α imag</label>
                <input
                  value={alphaIm}
                  onChange={(e) => setAlphaIm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                />
              </div>
              <div>
                <label className="text-sm text-slate-300">β real</label>
                <input
                  value={betaRe}
                  onChange={(e) => setBetaRe(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                />
              </div>
              <div>
                <label className="text-sm text-slate-300">β imag</label>
                <input
                  value={betaIm}
                  onChange={(e) => setBetaIm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                />
              </div>
            </div>

            <button
              onClick={updateFromAmplitudeInputs}
              className="w-full rounded-lg bg-blue-700 px-4 py-2 hover:bg-blue-600"
            >
              Update from α, β
            </button>

            <div className="rounded-xl bg-slate-950 p-4 font-mono text-sm leading-7">
              <div>Normalized state:</div>
              <div>α = {complexToString(state.alpha)}</div>
              <div>β = {complexToString(state.beta)}</div>
            </div>

            <div className="rounded-xl bg-slate-950 p-4 font-mono text-sm leading-7">
              <div>Derived Bloch data:</div>
              <div>x = {fmt(bloch.x)}</div>
              <div>y = {fmt(bloch.y)}</div>
              <div>z = {fmt(bloch.z)}</div>
              <div>θ from +Z = {fmt(bloch.thetaDeg)}°</div>
              <div>φᵧ from +Y = {fmt(bloch.phiYDeg)}°</div>
              <div>standard phase δ = {fmt(bloch.deltaDeg)}°</div>
              <div>global phase χ ≈ {fmt(bloch.globalPhaseDeg)}°</div>
            </div>

            <div className="rounded-xl bg-slate-950 p-4 font-mono text-sm leading-7">
              <div>Measurement probabilities:</div>
              <div>P(0) = |α|² = {fmt(bloch.p0)}</div>
              <div>P(1) = |β|² = {fmt(bloch.p1)}</div>
              <div>Last measurement = {lastMeasurement}</div>
            </div>

            <GateButtons
              onGate={runGate}
              onMeasure={measure}
              onReset={resetToZero}
              disabled={isAnimating}
            />

            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-2">Presets</h3>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <button
                  onClick={() => setPreset(0, 0)}
                  className="rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700"
                >
                  |0⟩
                </button>
                <button
                  onClick={() => setPreset(180, 0)}
                  className="rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700"
                >
                  |1⟩
                </button>
                <button
                  onClick={() => setPreset(90, 90)}
                  className="rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700"
                >
                  |+⟩
                </button>
                <button
                  onClick={() => setPreset(90, 270)}
                  className="rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700"
                >
                  |-⟩
                </button>
                <button
                  onClick={() => setPreset(90, 0)}
                  className="rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700"
                >
                  |+i⟩
                </button>
                <button
                  onClick={() => setPreset(90, 180)}
                  className="rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700"
                >
                  |-i⟩
                </button>
              </div>
            </div>

            {isAnimating && (
              <div className="text-sm text-amber-300">Animating gate transition...</div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}