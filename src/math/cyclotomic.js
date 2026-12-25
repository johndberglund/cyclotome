/**
 * Exact Cyclotomic Field Engine Q(zeta_{2n})
 *
 * Angle quantum: zeta = pi / n (180 deg / n).
 * 2n unit directions: k = 0 .. 2n - 1, where u_k = (cos(k * pi / n), sin(k * pi / n)).
 * Exact identity: u_{k + n} = -u_k.
 *
 * A CycPoint is represented exactly as:
 *   {
 *     coeffs: Int[] of length n,
 *     denom: positive Int (1 for lattice points, 2 for midpoints, n for centroids),
 *     steps?: Int[] (optional unreduced direction list preserving turtle walks)
 *   }
 * representing (1 / denom) * sum_{k=0}^{n-1} coeffs[k] * zeta^k.
 */

export function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function lcm(a, b) {
  if (!a || !b) return 1;
  return Math.abs((a * b) / gcd(a, b));
}

export function mod(k, m) {
  return ((k % m) + m) % m;
}

/**
 * Normalize a CycPoint: canonical length-n integer coeffs & reduced positive denom.
 */
export function normalizePoint(p, n) {
  const denom = Math.max(1, Math.round(p.denom || 1));
  const coeffs = new Array(n).fill(0);
  const src = p.coeffs || [];
  for (let i = 0; i < Math.min(n, src.length); i++) {
    coeffs[i] = Math.round(src[i] || 0);
  }

  let g = denom;
  for (let i = 0; i < n; i++) {
    if (coeffs[i] !== 0) g = gcd(g, coeffs[i]);
  }
  if (g > 1) {
    for (let i = 0; i < n; i++) coeffs[i] /= g;
  }
  const out = { coeffs, denom: denom / g };
  if (Array.isArray(p.steps)) {
    out.steps = p.steps.map((s) => mod(Math.round(s), 2 * n));
  }
  return out;
}

export function cycZero(n) {
  return { coeffs: new Array(n).fill(0), denom: 1, steps: [] };
}

export function cycUnit(dir, n) {
  const d = mod(Math.round(dir), 2 * n);
  const coeffs = new Array(n).fill(0);
  if (d < n) {
    coeffs[d] = 1;
  } else {
    coeffs[d - n] = -1;
  }
  return { coeffs, denom: 1, steps: [d] };
}

export function cycFromSteps(steps, n) {
  const coeffs = new Array(n).fill(0);
  const cleanSteps = [];
  for (const raw of steps || []) {
    const d = mod(Math.round(raw), 2 * n);
    cleanSteps.push(d);
    if (d < n) coeffs[d] += 1;
    else coeffs[d - n] -= 1;
  }
  return { coeffs, denom: 1, steps: cleanSteps };
}

export function cycFromCoeffs(coeffs, denom = 1, n = coeffs.length) {
  return normalizePoint({ coeffs, denom }, n);
}

export function cycClone(p, n) {
  const out = { coeffs: p.coeffs.slice(0, n), denom: p.denom || 1 };
  while (out.coeffs.length < n) out.coeffs.push(0);
  if (Array.isArray(p.steps)) out.steps = p.steps.slice();
  return out;
}

export function cycAdd(a, b, n) {
  const dA = a.denom || 1;
  const dB = b.denom || 1;
  const d = lcm(dA, dB);
  const mA = d / dA;
  const mB = d / dB;
  const coeffs = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    coeffs[i] = (a.coeffs[i] || 0) * mA + (b.coeffs[i] || 0) * mB;
  }
  const res = normalizePoint({ coeffs, denom: d }, n);
  if (Array.isArray(a.steps) && Array.isArray(b.steps) && dA === 1 && dB === 1) {
    res.steps = [...a.steps, ...b.steps];
  }
  return res;
}

export function cycSub(a, b, n) {
  const dA = a.denom || 1;
  const dB = b.denom || 1;
  const d = lcm(dA, dB);
  const mA = d / dA;
  const mB = d / dB;
  const coeffs = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    coeffs[i] = (a.coeffs[i] || 0) * mA - (b.coeffs[i] || 0) * mB;
  }
  return normalizePoint({ coeffs, denom: d }, n);
}

export function cycNeg(a, n) {
  const coeffs = a.coeffs.map((c) => -c);
  const res = normalizePoint({ coeffs, denom: a.denom || 1 }, n);
  if (Array.isArray(a.steps)) {
    res.steps = a.steps.map((s) => mod(s + n, 2 * n));
  }
  return res;
}

export function cycScaleRat(a, num, den = 1, n) {
  const rn = Math.round(num);
  const rd = Math.max(1, Math.round(den));
  const coeffs = a.coeffs.map((c) => c * rn);
  return normalizePoint({ coeffs, denom: (a.denom || 1) * rd }, n);
}

export function cycAverage(points, n) {
  if (!points || points.length === 0) return cycZero(n);
  let acc = cycZero(n);
  for (const p of points) {
    acc = cycAdd(acc, p, n);
  }
  return cycScaleRat(acc, 1, points.length, n);
}

/**
 * Multiply by zeta^k (counterclockwise rotation by k * pi / n).
 */
export function cycRotate(a, k, n) {
  const rot = mod(Math.round(k), 2 * n);
  if (rot === 0) return cycClone(a, n);
  const coeffs = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    const c = a.coeffs[j] || 0;
    if (c === 0) continue;
    const idx = mod(j + rot, 2 * n);
    if (idx < n) coeffs[idx] += c;
    else coeffs[idx - n] -= c;
  }
  const res = normalizePoint({ coeffs, denom: a.denom || 1 }, n);
  if (Array.isArray(a.steps)) {
    res.steps = a.steps.map((s) => mod(s + rot, 2 * n));
  }
  return res;
}

/**
 * Reflect across the x-axis (complex conjugation: zeta^j -> zeta^{2n - j}).
 */
export function cycReflectX(a, n) {
  const coeffs = new Array(n).fill(0);
  coeffs[0] = a.coeffs[0] || 0;
  for (let j = 1; j < n; j++) {
    const c = a.coeffs[j] || 0;
    if (c === 0) continue;
    // zeta^{2n - j} = -zeta^{n - j}
    coeffs[n - j] -= c;
  }
  const res = normalizePoint({ coeffs, denom: a.denom || 1 }, n);
  if (Array.isArray(a.steps)) {
    res.steps = a.steps.map((s) => mod(2 * n - s, 2 * n));
  }
  return res;
}

/**
 * Exact complex multiplication in Q(zeta_{2n}).
 */
export function cycMul(a, b, n) {
  const coeffs = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    const ca = a.coeffs[j] || 0;
    if (ca === 0) continue;
    for (let k = 0; k < n; k++) {
      const cb = b.coeffs[k] || 0;
      if (cb === 0) continue;
      const idx = mod(j + k, 2 * n);
      if (idx < n) coeffs[idx] += ca * cb;
      else coeffs[idx - n] -= ca * cb;
    }
  }
  return normalizePoint({ coeffs, denom: (a.denom || 1) * (b.denom || 1) }, n);
}

/**
 * Convert a CycPoint to Cartesian { x, y } (standard math coordinates, Y-up).
 */
export function cycToCartesian(p, n) {
  if (!p) return { x: 0, y: 0 };
  const denom = p.denom || 1;
  let x = 0;
  let y = 0;
  const step = Math.PI / n;
  for (let k = 0; k < n; k++) {
    const c = p.coeffs[k] || 0;
    if (c === 0) continue;
    const angle = k * step;
    x += c * Math.cos(angle);
    y += c * Math.sin(angle);
  }
  return { x: x / denom, y: y / denom };
}

/**
 * Convert a CycPoint to an unreduced step array when denom === 1.
 */
export function cycToUnreducedSteps(p, n) {
  if (Array.isArray(p.steps) && (p.denom || 1) === 1) {
    return p.steps.slice();
  }
  if ((p.denom || 1) !== 1) return null;
  const steps = [];
  for (let k = 0; k < n; k++) {
    const c = p.coeffs[k] || 0;
    if (c > 0) {
      for (let i = 0; i < c; i++) steps.push(k);
    } else if (c < 0) {
      for (let i = 0; i < -c; i++) steps.push(k + n);
    }
  }
  return steps;
}

/**
 * Find a shortest-L1 integer unit-vector step decomposition for a CycPoint (denom === 1),
 * applying exact cyclotomic closure identities (odd-n alternating sum and 3-fold identities
 * when 3 | n) so edge vectors like [0, 2, 4] simplify cleanly to [1, 3] in Q(zeta_10).
 */
export function cycMinimalSteps(p, n) {
  if (!p) return [];
  const norm = normalizePoint(p, n);
  if (norm.denom !== 1) return null;
  const c = norm.coeffs.slice();

  // Odd n identity: sum_{k=0}^{n-1} (-1)^k u_k = 0
  if (n % 2 === 1 && n >= 3) {
    const alt = c.map((val, k) => (k % 2 === 0 ? val : -val)).sort((a, b) => a - b);
    const med = alt[Math.floor(n / 2)];
    if (med !== 0) {
      for (let k = 0; k < n; k++) {
        c[k] -= k % 2 === 0 ? med : -med;
      }
    }
  }

  // 3-fold identity when 3 | n (e.g. n = 6, 9, 12): u_r - u_{r+m} + u_{r+2m} = 0
  if (n % 3 === 0 && n >= 6) {
    const m = n / 3;
    for (let r = 0; r < m; r++) {
      const triple = [c[r], -c[r + m], c[r + 2 * m]].sort((a, b) => a - b);
      const med = triple[1];
      if (med !== 0) {
        c[r] -= med;
        c[r + m] += med;
        c[r + 2 * m] -= med;
      }
    }
  }

  const steps = [];
  for (let k = 0; k < n; k++) {
    const v = c[k] || 0;
    if (v > 0) {
      for (let i = 0; i < v; i++) steps.push(k);
    } else if (v < 0) {
      for (let i = 0; i < -v; i++) steps.push(k + n);
    }
  }
  return steps;
}

/**
 * Reduce coordinates: for odd n, eliminate the (n-1)-th basis vector using
 * u_0 - u_1 + u_2 - ... + u_{n-1} = 0 (regular n-gon closure relation).
 */
export function cycReducedCoords(p, n) {
  const norm = normalizePoint(p, n);
  const c = norm.coeffs.slice();
  if (n % 2 === 1 && n >= 3) {
    const last = c[n - 1];
    if (last !== 0) {
      for (let k = 0; k < n - 1; k++) {
        // u_{n-1} = sum_{k=0}^{n-2} (-1)^{k+1} u_k
        const sign = k % 2 === 0 ? -1 : 1;
        c[k] += last * sign;
      }
      c[n - 1] = 0;
    }
    return { coeffs: c.slice(0, n - 1), denom: norm.denom, droppedLast: true };
  }
  return { coeffs: c, denom: norm.denom, droppedLast: false };
}

export function formatCycPoint(p, n, mode = 'unreduced') {
  if (!p) return '[]';
  if (mode === 'unreduced') {
    const steps = cycToUnreducedSteps(p, n);
    if (steps) return `[${steps.join(', ')}]`;
  }
  const red = cycReducedCoords(p, n);
  const vec = `(${red.coeffs.join(', ')})`;
  return red.denom === 1 ? vec : `${vec}/${red.denom}`;
}

/**
 * Parse unreduced vector sequence like "0, 2, 2" or "[0,2,8]" or reduced "(1,0,-1)/2".
 */
export function parseCycInput(text, n) {
  const trimmed = (text || '').trim();
  if (!trimmed || trimmed === '[]' || trimmed === '0') {
    return cycZero(n);
  }
  // Reduced form: (c0, c1, ...) or (c0, c1, ...)/d
  const parenMatch = trimmed.match(/^\(([^)]+)\)(?:\s*\/\s*(\d+))?$/);
  if (parenMatch) {
    const nums = parenMatch[1]
      .split(/[,\s]+/)
      .filter(Boolean)
      .map((s) => Number(s));
    if (nums.some((v) => !Number.isFinite(v))) return null;
    const denom = parenMatch[2] ? Math.max(1, parseInt(parenMatch[2], 10)) : 1;
    const coeffs = new Array(n).fill(0);
    for (let i = 0; i < Math.min(n, nums.length); i++) {
      coeffs[i] = Math.round(nums[i]);
    }
    return normalizePoint({ coeffs, denom }, n);
  }

  // Unreduced list of directions: [0, 2, 8] or "0 2 8" or "0,2,8"
  const cleaned = trimmed.replace(/^\[|\]$/g, '').trim();
  if (!cleaned) return cycZero(n);
  const tokens = cleaned.split(/[,\s]+/).filter(Boolean);
  const steps = tokens.map((s) => Number(s));
  if (steps.some((v) => !Number.isFinite(v))) return null;
  return cycFromSteps(steps, n);
}

/**
 * Transform a CycPoint by a tile placement: reflect (optional) -> rotate -> translate.
 */
export function transformCycPoint(pt, placement, n) {
  let out = placement.reflected ? cycReflectX(pt, n) : cycClone(pt, n);
  out = cycRotate(out, placement.rotation || 0, n);
  out = cycAdd(out, placement.origin, n);
  return out;
}

/**
 * Cartesian complex helpers for arbitrary inflation transforms.
 */
export function transformCartesianPoint(pt, originCart, scale, angleRad, reflected) {
  const x0 = pt.x;
  const y0 = reflected ? -pt.y : pt.y;
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return {
    x: originCart.x + scale * (x0 * c - y0 * s),
    y: originCart.y + scale * (x0 * s + y0 * c),
  };
}

/**
 * Complex division (tB - tA) / (sB - sA) for 2-point inflation calibration.
 */
export function computeComplexRatio(sA, sB, tA, tB) {
  const dsx = sB.x - sA.x;
  const dsy = sB.y - sA.y;
  const dtx = tB.x - tA.x;
  const dty = tB.y - tA.y;
  const denom = dsx * dsx + dsy * dsy;
  if (denom < 1e-12) return null;
  const re = (dtx * dsx + dty * dsy) / denom;
  const im = (dty * dsx - dtx * dsy) / denom;
  const scale = Math.hypot(re, im);
  const angleRad = Math.atan2(im, re);
  return { re, im, scale, angleRad };
}

export function polygonCentroidCart(verts) {
  if (!verts || verts.length === 0) return { x: 0, y: 0 };
  if (verts.length === 1) return { x: verts[0].x, y: verts[0].y };
  if (verts.length === 2) {
    return { x: (verts[0].x + verts[1].x) / 2, y: (verts[0].y + verts[1].y) / 2 };
  }
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    const cross = a.x * b.y - b.x * a.y;
    area2 += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }
  if (Math.abs(area2) < 1e-9) {
    let sx = 0;
    let sy = 0;
    for (const v of verts) {
      sx += v.x;
      sy += v.y;
    }
    return { x: sx / verts.length, y: sy / verts.length };
  }
  return { x: cx / (3 * area2), y: cy / (3 * area2) };
}

export function polygonAreaCart(verts) {
  if (!verts || verts.length < 3) return 0;
  let a = 0;
  for (let i = 0; i < verts.length; i++) {
    const p = verts[i];
    const q = verts[(i + 1) % verts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

export function pointInPolygonCart(pt, poly) {
  if (!poly || poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distToSegmentCart(p, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const l2 = vx * vx + vy * vy;
  if (l2 < 1e-12) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / l2));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

export function distCart(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Exact regular n-gon packing calculator (PDF pages 1-2).
 * Computes minimal expansion factor E(n) = (x_max - x_min) + 1 in Q(zeta_{2n}),
 * plus the mod-4 contact classification ("face-to-face" vs vertex angle types).
 */
export function computeNGonPacking(n) {
  const vertices = [];
  let cur = cycZero(n);
  vertices.push(cur);
  for (let j = 0; j < n - 1; j++) {
    cur = cycAdd(cur, cycUnit(2 * j, n), n);
    vertices.push(cur);
  }
  const cart = vertices.map((v) => cycToCartesian(v, n));
  let minIdx = 0;
  let maxIdx = 0;
  for (let i = 1; i < n; i++) {
    if (cart[i].x < cart[minIdx].x - 1e-9) minIdx = i;
    if (cart[i].x > cart[maxIdx].x + 1e-9) maxIdx = i;
  }
  // Exact algebraic x_max - x_min along u_0:
  // Because of horizontal symmetry, (v_max - v_min) has y=0 when projected symmetrically,
  // or we sum 2*cos(2*k*pi/n) for k such that cos(2*k*pi/n) > 0:
  let lambdaCyc = cycUnit(0, n); // +1 from the base edge itself
  // Add the width of the polygon along x-axis: 1 + sum_{k=1}^{floor((n-1)/4)} (u_{2k} + u_{2n-2k})
  // Wait: x_max - x_min = 1 + 2 * sum_{j=1..m} cos(2*pi*j/n) where 2*pi*j/n < pi/2 => 4*j < n
  lambdaCyc = cycAdd(lambdaCyc, cycUnit(0, n), n); // base edge 1 + gap base 1 = 2 so far
  for (let j = 1; 4 * j < n; j++) {
    lambdaCyc = cycAdd(lambdaCyc, cycUnit(2 * j, n), n);
    lambdaCyc = cycAdd(lambdaCyc, cycUnit(2 * n - 2 * j, n), n);
  }
  const exactExpansion = cycToCartesian(lambdaCyc, n).x;
  const mod4 = n % 4;
  let contactType = 'Vertex contact (equal angles)';
  if (mod4 === 0) contactType = 'Face-to-face contact';
  else if (mod4 === 1) contactType = 'Vertex contact (smaller outer angle)';
  else if (mod4 === 3) contactType = 'Vertex contact (larger outer angle)';

  const gapBase = cycSub(lambdaCyc, cycScaleRat(cycUnit(0, n), 2, 1, n), n);
  const gapBaseLen = cycToCartesian(gapBase, n).x;
  const hasCenterFit = exactExpansion >= 2.4; // central n-gon fits cleanly inside the ring

  return {
    n,
    vertices,
    lambdaCyc,
    expansionFactor: exactExpansion,
    gapBase,
    gapBaseLen,
    contactType,
    hasCenterFit,
  };
}

/**
 * If p equals a single unit vector zeta^k (k in 0..2n-1), return k; otherwise -1.
 */
export function cycUnitDir(p, n) {
  if (!p) return -1;
  const pc = cycToCartesian(p, n);
  if (Math.abs(Math.hypot(pc.x, pc.y) - 1) > 1e-9) return -1;
  for (let k = 0; k < 2 * n; k++) {
    const uc = cycToCartesian(cycUnit(k, n), n);
    if (Math.hypot(pc.x - uc.x, pc.y - uc.y) < 1e-9) return k;
  }
  return -1;
}

/**
 * True when a CycPoint lies on the real axis (imaginary part zero).
 */
export function cycIsReal(p, n) {
  if (!p) return true;
  return Math.abs(cycToCartesian(p, n).y) < 1e-10;
}

/**
 * Build a readable label for an exact cyclotomic inflation factor.
 */
export function formatExactInflationLabel(cyc, n) {
  const c = cycToCartesian(cyc, n);
  const scale = Math.hypot(c.x, c.y);
  const angleRad = Math.atan2(c.y, c.x);
  const packing = computeNGonPacking(n);
  const isRealPos = Math.abs(angleRad) < 1e-6;

  if (isRealPos && Math.abs(scale - packing.expansionFactor) < 1e-9) {
    return n === 5 ? `φ² ≈ ${scale.toFixed(4)} (exact)` : `E(${n}) ≈ ${scale.toFixed(4)} (exact)`;
  }
  if (isRealPos && n === 5 && Math.abs(scale - (1 + Math.sqrt(5)) / 2) < 1e-9) {
    return `φ ≈ ${scale.toFixed(4)} (exact)`;
  }
  if (isRealPos && Math.abs(scale - Math.round(scale)) < 1e-9) {
    return `${Math.round(scale)} (exact)`;
  }
  if (isRealPos) {
    return `${scale.toFixed(4)} (exact)`;
  }
  const deg = ((angleRad * 180) / Math.PI).toFixed(1);
  return `${scale.toFixed(4)} ∠${deg}° (exact)`;
}

/**
 * Exact division num / den in Q(zeta_{2n}) for 2-point calibration & scale solving.
 * Returns an exact CycPoint when solvable, or null if irrational/non-cyclotomic.
 */
export function cycExactDiv(num, den, n) {
  if (!num || !den) return null;
  const denCart = cycToCartesian(den, n);
  const denLenSq = denCart.x * denCart.x + denCart.y * denCart.y;
  if (denLenSq < 1e-12) return null;

  // Fast exact path: den is a unit vector zeta^k -> num / zeta^k = num * zeta^{-k}
  const unitK = cycUnitDir(den, n);
  if (unitK >= 0) {
    return cycRotate(num, -unitK, n);
  }

  // Fast path 2: den is a small integer/half-integer multiple of zeta^k
  const denLen = Math.sqrt(denLenSq);
  const halfLen = Math.round(denLen * 2);
  if (halfLen >= 1 && Math.abs(denLen - halfLen / 2) < 1e-9) {
    const denAngle = Math.atan2(denCart.y, denCart.x);
    const k = mod(Math.round((denAngle * n) / Math.PI), 2 * n);
    const testDen = cycScaleRat(cycUnit(k, n), halfLen, 2, n);
    const testCart = cycToCartesian(testDen, n);
    if (Math.hypot(testCart.x - denCart.x, testCart.y - denCart.y) < 1e-9) {
      return cycScaleRat(cycRotate(num, -k, n), 2, halfLen, n);
    }
  }

  // General exact match: compute numeric ratio, test canonical cyclotomic candidates and verify cand * den === num
  const numCart = cycToCartesian(num, n);
  const ratio = computeComplexRatio({ x: 0, y: 0 }, denCart, { x: 0, y: 0 }, numCart);
  if (!ratio) return null;

  const candidates = [];
  const packing = computeNGonPacking(n);
  candidates.push(packing.lambdaCyc);

  // Small integers & half-integers
  const nearHalf = Math.round(ratio.scale * 2);
  if (nearHalf >= 1 && nearHalf <= 40) {
    candidates.push(cycScaleRat(cycUnit(0, n), nearHalf, 2, n));
  }

  // For n = 5, also test exact golden-ratio combinations a + b*phi (phi = u_1 - u_4)
  if (n === 5) {
    const phi = cycSub(cycUnit(1, 5), cycUnit(4, 5), 5);
    for (let a = -6; a <= 8; a++) {
      for (let b = -6; b <= 8; b++) {
        if (a === 0 && b === 0) continue;
        const c = cycAdd(cycScaleRat(cycUnit(0, 5), a, 1, 5), cycScaleRat(phi, b, 1, 5), 5);
        candidates.push(c);
      }
    }
  }

  const rotApprox = mod(Math.round((ratio.angleRad * n) / Math.PI), 2 * n);
  const rotOffsets = [rotApprox, mod(rotApprox + 1, 2 * n), mod(rotApprox - 1, 2 * n)];
  for (const base of candidates) {
    for (const r of rotOffsets) {
      const cand = cycRotate(base, r, n);
      const prod = cycToCartesian(cycMul(cand, den, n), n);
      if (Math.hypot(prod.x - numCart.x, prod.y - numCart.y) < 1e-9) {
        return cand;
      }
    }
  }

  return null;
}

/**
 * Match a numeric (scale, angleRad) against exact cyclotomic constants (E(n), integers, phi for n=5).
 * Uses tolerance `tol` (e.g. 1e-3 for user-typed 4-digit decimals like 2.618).
 */
export function matchExactCyclotomicLambda(scale, angleRad, n, tol = 1e-3) {
  if (Math.abs(angleRad || 0) > 1e-3) return null;
  if (!Number.isFinite(scale) || scale <= 0) return null;

  // Exact integer (within 1e-6)
  const nearInt = Math.round(scale);
  if (nearInt >= 1 && Math.abs(scale - nearInt) < 1e-6) {
    return cycScaleRat(cycUnit(0, n), nearInt, 1, n);
  }

  // Exact n-gon packing expansion E(n)
  const packing = computeNGonPacking(n);
  if (Math.abs(scale - packing.expansionFactor) <= tol) {
    return packing.lambdaCyc;
  }

  // Exact golden ratio phi for n = 5
  if (n === 5) {
    const phiVal = (1 + Math.sqrt(5)) / 2;
    if (Math.abs(scale - phiVal) <= tol) {
      return cycSub(cycUnit(1, 5), cycUnit(4, 5), 5);
    }
  }

  return null;
}

