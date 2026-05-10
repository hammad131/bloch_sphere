"use client";

import React, { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Line, OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { QubitState } from "../types/quantum";
import { normalizeState, stateToBloch, degToRad } from "../lib/quantum";

type Props = {
  state: QubitState;
};

function toScene(v: THREE.Vector3) {
  // Math axes -> scene axes:
  // x stays x
  // z becomes vertical (scene y)
  // y becomes scene z
  return new THREE.Vector3(v.x, v.z, v.y);
}

function Arrow({
  from,
  to,
  color,
}: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  color: string;
}) {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = dir.length();
  const mid = from.clone().add(dir.clone().multiplyScalar(0.45));
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize()
  );

  return (
    <group>
      <mesh position={[mid.x, mid.y, mid.z]} quaternion={q}>
        <cylinderGeometry args={[0.015, 0.015, len * 0.85, 20]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh
        position={[to.x, to.y, to.z]}
        quaternion={q}
      >
        <coneGeometry args={[0.05, 0.14, 20]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

function Axis({
  dir,
  label,
  color,
}: {
  dir: THREE.Vector3;
  label: string;
  color: string;
}) {
  const from = new THREE.Vector3(0, 0, 0);
  const to = dir.clone().normalize().multiplyScalar(1.08);
  const textPos = dir.clone().normalize().multiplyScalar(1.25);

  return (
    <group>
      <Arrow from={from} to={to} color={color} />
      <Text
        position={[textPos.x, textPos.y, textPos.z]}
        fontSize={0.08}
        color={color}
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
    </group>
  );
}

export default function BlochScene({ state }: Props) {
  const s = normalizeState(state);
  const bloch = stateToBloch(s);

  const { x, y, z, thetaDeg, phiYDeg } = bloch;

  const vectorMath = new THREE.Vector3(x, y, z);
  const vectorScene = toScene(vectorMath);
  const projectionScene = toScene(new THREE.Vector3(x, y, 0));

  const equatorPoints = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      pts.push(toScene(new THREE.Vector3(Math.cos(a), Math.sin(a), 0)));
    }
    return pts;
  }, []);

  const thetaArc = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const theta = degToRad(thetaDeg);
    const phiY = degToRad(phiYDeg);
    const r = 0.38;

    for (let i = 0; i <= 80; i++) {
      const t = (i / 80) * theta;
      const px = r * Math.sin(t) * Math.sin(phiY);
      const py = r * Math.sin(t) * Math.cos(phiY);
      const pz = r * Math.cos(t);
      pts.push(toScene(new THREE.Vector3(px, py, pz)));
    }
    return pts;
  }, [thetaDeg, phiYDeg]);

  const phiArc = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const phiY = degToRad(phiYDeg);
    const r = 0.32;

    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * phiY;
      const px = r * Math.sin(a);
      const py = r * Math.cos(a);
      const pz = 0;
      pts.push(toScene(new THREE.Vector3(px, py, pz)));
    }
    return pts;
  }, [phiYDeg]);

  return (
    <Canvas camera={{ position: [2.5, 2.0, 2.7], fov: 45 }}>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 5, 4]} intensity={1.2} />

      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial color="#dbeafe" transparent opacity={0.14} />
      </mesh>

      <mesh>
        <sphereGeometry args={[1.003, 32, 32]} />
        <meshBasicMaterial color="#94a3b8" wireframe transparent opacity={0.18} />
      </mesh>

      <Line points={equatorPoints} color="#64748b" lineWidth={1.2} />
      <Line points={thetaArc} color="#22c55e" lineWidth={2} />
      <Line points={phiArc} color="#f59e0b" lineWidth={2} />

      {/* Axes */}
      <Axis dir={toScene(new THREE.Vector3(1, 0, 0))} label="+X" color="#ef4444" />
      <Axis dir={toScene(new THREE.Vector3(0, 1, 0))} label="+Y" color="#f59e0b" />
      <Axis dir={toScene(new THREE.Vector3(0, 0, 1))} label="+Z |0⟩" color="#22c55e" />
      <Axis dir={toScene(new THREE.Vector3(0, 0, -1))} label="|1⟩" color="#64748b" />

      {/* State vector */}
      <Arrow from={new THREE.Vector3(0, 0, 0)} to={vectorScene} color="#2563eb" />
      <mesh position={[vectorScene.x, vectorScene.y, vectorScene.z]}>
        <sphereGeometry args={[0.045, 24, 24]} />
        <meshStandardMaterial color="#1d4ed8" />
      </mesh>

      {/* Projection on equator */}
      <Line
        points={[new THREE.Vector3(0, 0, 0), projectionScene]}
        color="#334155"
        lineWidth={1}
      />
      <mesh position={[projectionScene.x, projectionScene.y, projectionScene.z]}>
        <sphereGeometry args={[0.028, 16, 16]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      <OrbitControls enableDamping />
    </Canvas>
  );
}
