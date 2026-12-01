/** Formelauswertung für Inhaltswerkzeuge (nur eigene, vertrauenswürdige Inhalte). */
export function evalExpr(expr, scope) {
  const lib = {
    sqrt: Math.sqrt, abs: Math.abs, min: Math.min, max: Math.max, PI: Math.PI, pow: Math.pow,
    sind: (d) => Math.sin((d * Math.PI) / 180), cosd: (d) => Math.cos((d * Math.PI) / 180),
    tand: (d) => Math.tan((d * Math.PI) / 180),
    asind: (x) => (Math.asin(x) * 180) / Math.PI, acosd: (x) => (Math.acos(x) * 180) / Math.PI, atand: (x) => (Math.atan(x) * 180) / Math.PI,
    atan2d: (y, x) => (Math.atan2(y, x) * 180) / Math.PI, hypot: Math.hypot,
  };
  const names = [...Object.keys(lib), ...Object.keys(scope)];
  const vals = [...Object.values(lib), ...Object.values(scope)];
  // eslint-disable-next-line no-new-func
  return Function(...names, `"use strict"; return (${expr});`)(...vals);
}

