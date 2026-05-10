export type Complex = {
  re: number;
  im: number;
};

export type QubitState = {
  alpha: Complex;
  beta: Complex;
};

export type GateName = "X" | "Y" | "Z" | "H" | "S" | "T";

export type BlochInfo = {
  x: number;
  y: number;
  z: number;
  thetaDeg: number;
  phiYDeg: number;
  deltaDeg: number;
  globalPhaseDeg: number;
  p0: number;
  p1: number;
};