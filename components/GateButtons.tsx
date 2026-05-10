"use client";

import { GateName } from "../types/quantum";

type Props = {
  onGate: (gate: GateName) => void;
  onMeasure: () => void;
  onReset: () => void;
  disabled?: boolean;
};

const gates: GateName[] = ["X", "Y", "Z", "H", "S", "T"];

export default function GateButtons({
  onGate,
  onMeasure,
  onReset,
  disabled = false,
}: Props) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-300 mb-2">Qiskit-style Gates</h3>
        <div className="grid grid-cols-3 gap-2">
          {gates.map((gate) => (
            <button
              key={gate}
              onClick={() => onGate(gate)}
              disabled={disabled}
              className="rounded-lg bg-slate-800 px-3 py-2 hover:bg-slate-700 disabled:opacity-50"
            >
              {gate}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={onMeasure}
          disabled={disabled}
          className="rounded-lg bg-indigo-700 px-3 py-2 hover:bg-indigo-600 disabled:opacity-50"
        >
          Measure
        </button>
        <button
          onClick={onReset}
          disabled={disabled}
          className="rounded-lg bg-slate-700 px-3 py-2 hover:bg-slate-600 disabled:opacity-50"
        >
          Reset |0⟩
        </button>
      </div>
    </div>
  );
}