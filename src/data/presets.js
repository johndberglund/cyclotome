/**
 * Built-in Cyclotomic Space-Filling Curve Presets (Pure Exact Q(zeta_{2n}))
 *
 * Every preset in PRESET_CATALOG generates a verified single connected
 * space-filling curve (either a single closed shrubbery contour around a
 * spanning tree, or a single unbroken Hamiltonian directed tile path):
 *
 * 1. 5-Fold Pentagon Shrubbery (n=5, exact lambda = phi^2, 18 tiles, tree contour)
 * 2. 4-Fold Square Shrubbery (n=4, exact lambda = 3, 5 tiles, tree contour)
 * 3. 4-Fold Hilbert Curve (n=4, exact lambda = 2, 1 square tile, directed path)
 * 4. 6-Fold Gosper Flowsnake (n=6, exact rotated lambda = 2 + zeta_12^10, 1 hex tile, directed path)
 * 5. Dynamic Regular n-Gon Packing Generator (n = 5..16, exact E(n))
 */

import {
  computeNGonPacking,
  cycAdd,
  cycAverage,
  cycFromCoeffs,
  cycFromSteps,
  cycMul,
  cycRotate,
  cycSub,
  cycToCartesian,
  cycUnit,
  cycZero,
} from '../math/cyclotomic.js';

export const DRAFTING_TILE_COLORS = [
  '#DBEAFE',
  '#FEF3C7',
  '#D1FAE5',
  '#EDE9FE',
  '#FFE4E6',
  '#E0F2FE',
  '#FEF9C3',
  '#F3E8FF',
  '#CCFBF1',
  '#FFEDD5',
];

function parsePortList(codes) {
  return codes.map((c) => {
    const [base, tStr] = c.split('@');
    const port = {
      type: base[0] === 'v' ? 'vertex' : 'midpoint',
      index: parseInt(base.slice(1), 10),
    };
    if (port.type !== 'vertex' && tStr !== undefined) {
      const tVal = parseFloat(tStr);
      if (Number.isFinite(tVal) && Math.abs(tVal - 0.5) > 1e-4) {
        port.t = tVal;
      }
    }
    return port;
  });
}

function buildRulePlacements(prefix, entries, n) {
  return entries.map(([tileId, coeffs, rotation, reflected], idx) => ({
    uid: `${prefix}_${idx}`,
    tileId,
    origin: cycFromCoeffs(coeffs, 1, n),
    rotation: rotation || 0,
    reflected: !!reflected,
    reversePath: false,
  }));
}

/**
 * PRESET 1: 5-Fold Pentagon Space-Filling Shrubbery (n = 5, exact lambda = phi^2)
 * 18 exact cyclotomic tile types (8 pentagons 1A-1H, 5 skinny triangles 2A-2E,
 * 5 fat triangles 3A-3E) forming a single unbroken curve with 100% aligned tree branches.
 */
export function createPentagonShrubberyPreset() {
  const n = 5;
  const phi2 = cycFromCoeffs([2, 0, 1, -1, 0], 1, n);
  const lambdaCart = cycToCartesian(phi2, n);

  const pentVerts = [
    cycZero(n),
    cycFromSteps([0], n),
    cycFromSteps([0, 2], n),
    cycFromSteps([0, 2, 4], n),
    cycFromSteps([0, 2, 4, 6], n),
  ];
  const skinnyVerts = [
    cycZero(n),
    cycFromSteps([2], n),
    cycFromSteps([2, 8], n),
  ];
  const fatVerts = [
    cycZero(n),
    cycFromSteps([1], n),
    cycFromSteps([1, 9], n),
  ];

  const shapeVerts = {
    pent: pentVerts,
    skinny: skinnyVerts,
    fat: fatVerts,
  };

  const tileSpecs = [
    ['shape_1a', 'Shape 1A', 'pent', '#DBEAFE', ['m0']],
    ['shape_2a', 'Shape 2A', 'skinny', '#DBEAFE', ['v1']],
    ['shape_3a', 'Shape 3A', 'fat', '#D1FAE5', ['v1', 'm1', 'm0']],
    ['shape_1b', 'Shape 1B', 'pent', '#EDE9FE', ['m0', 'm1', 'm2', 'm3', 'm4']],
    ['shape_2b', 'Shape 2B', 'skinny', '#FFE4E6', ['v1', 'm2']],
    ['shape_1c', 'Shape 1C', 'pent', '#E0F2FE', ['m0', 'm1', 'm2', 'm3', 'm4', 'v3', 'v2', 'v1', 'v0', 'v4']],
    ['shape_3b', 'Shape 3B', 'fat', '#FEF9C3', ['m0']],
    ['shape_1d', 'Shape 1D', 'pent', '#F3E8FF', ['v3', 'm4', 'm1']],
    ['shape_2c', 'Shape 2C', 'skinny', '#CCFBF1', ['m0', 'm1', 'm2']],
    ['shape_3c', 'Shape 3C', 'fat', '#FFEDD5', ['v1', 'm1', 'm0', 'm2']],
    ['shape_1e', 'Shape 1E', 'pent', '#FEF3C7', ['m0', 'v3']],
    ['shape_1f', 'Shape 1F', 'pent', '#DBEAFE', ['m4', 'm1']],
    ['shape_2d', 'Shape 2D', 'skinny', '#D1FAE5', ['m0', 'm1']],
    ['shape_3d', 'Shape 3D', 'fat', '#EDE9FE', ['m0', `m2@${(2 - (1 + Math.sqrt(5)) / 2) / 2}`]],
    ['shape_2e', 'Shape 2E', 'skinny', '#FFE4E6', ['m2']],
    ['shape_1g', 'Shape 1G', 'pent', '#E0F2FE', ['v3', 'm4', 'm1', 'm0']],
    ['shape_3e', 'Shape 3E', 'fat', '#FEF9C3', ['m0', 'm2']],
    ['shape_1h', 'Shape 1H', 'pent', '#F3E8FF', ['m4', 'm1', 'm0']],
  ];

  const tiles = tileSpecs.map(([id, name, geomKey, color, portCodes]) => {
    const verts = shapeVerts[geomKey].map((v) => ({
      coeffs: v.coeffs.slice(),
      denom: v.denom,
      steps: v.steps ? v.steps.slice() : undefined,
    }));
    return {
      id,
      name,
      color,
      kind: 'polygon',
      vertices: verts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: cycAverage(verts, n),
        ports: parsePortList(portCodes),
      },
      paths: [],
    };
  });

  const ruleSpecs = {
    shape_1a: [
      ['shape_1a', [0, 1, 0, 1, -1], 4, 0],
      ['shape_1a', [1, 1, 1, 0, 0], 6, 0],
      ['shape_1a', [1, 1, 1, 1, 0], 8, 0],
      ['shape_1a', [0, 1, 1, 1, 0], 0, 0],
      ['shape_1a', [0, 1, 0, 1, 0], 2, 0],
      ['shape_2a', [1, 1, 1, 0, -1], 2, 0],
      ['shape_2a', [1, 2, 1, 1, 0], 4, 0],
      ['shape_2a', [0, 1, 1, 2, 0], 6, 0],
      ['shape_2a', [-1, 1, 0, 1, 0], 8, 0],
      ['shape_1c', [0, 1, 0, 1, -1], 1, 0],
      ['shape_2b', [1, 0, 0, 0, 0], 0, 0],
    ],
    shape_2a: [
      ['shape_3a', [0, 0, 0, 0, 0], 0, 0],
      ['shape_2b', [0, 1, 0, 1, 0], 0, 0],
      ['shape_2b', [0, 1, 1, 0, 0], 5, 0],
      ['shape_3b', [2, -1, 2, -2, 1], 3, 0],
      ['shape_3b', [0, 0, 0, 0, 0], 2, 1],
    ],
    shape_3a: [
      ['shape_3b', [1, 1, 0, 0, -1], 0, 0],
      ['shape_3b', [0, 1, 0, 0, -1], 5, 1],
      ['shape_1d', [0, 1, 0, 0, -1], 0, 0],
      ['shape_2c', [1, 0, 1, 0, 0], 6, 0],
      ['shape_2c', [1, 2, 0, 0, -1], 4, 0],
    ],
    shape_1b: [
      ['shape_1a', [0, 1, 1, 1, 0], 0, 0],
      ['shape_1a', [0, 1, 0, 1, 0], 2, 0],
      ['shape_1a', [0, 1, 0, 1, -1], 4, 0],
      ['shape_1a', [1, 1, 1, 0, 0], 6, 0],
      ['shape_1a', [1, 1, 1, 1, 0], 8, 0],
      ['shape_2b', [1, 0, 0, 0, 0], 0, 0],
      ['shape_2b', [1, 1, 1, 0, -1], 2, 0],
      ['shape_2b', [1, 2, 1, 1, 0], 4, 0],
      ['shape_2b', [0, 1, 1, 2, 0], 6, 0],
      ['shape_2b', [-1, 1, 0, 1, 0], 8, 0],
      ['shape_1c', [1, 0, 1, 0, 0], 1, 0],
    ],
    shape_2b: [
      ['shape_3b', [0, 1, 0, 0, -1], 3, 0],
      ['shape_3b', [0, 0, 0, 0, 0], 2, 1],
      ['shape_2b', [0, 1, 0, 1, 0], 0, 0],
      ['shape_2b', [0, 1, 1, 0, 0], 5, 0],
      ['shape_3c', [0, 0, 0, 0, 0], 0, 0],
    ],
    shape_1c: [
      ['shape_2b', [1, 0, 0, 0, 0], 0, 0],
      ['shape_2b', [1, 1, 1, 0, -1], 2, 0],
      ['shape_2b', [1, 2, 1, 1, 0], 4, 0],
      ['shape_2b', [0, 1, 1, 2, 0], 6, 0],
      ['shape_2b', [-1, 1, 0, 1, 0], 8, 0],
      ['shape_1c', [1, 0, 1, 0, 0], 1, 0],
      ['shape_1e', [1, 0, 1, 0, 0], 4, 0],
      ['shape_1e', [1, 1, 1, 0, 0], 6, 0],
      ['shape_1e', [0, 2, 0, 2, -1], 8, 0],
      ['shape_1e', [0, 1, 1, 1, 0], 0, 0],
      ['shape_1e', [0, 1, 0, 1, 0], 2, 0],
    ],
    shape_3b: [
      ['shape_3b', [0, 2, -1, 1, -2], 0, 0],
      ['shape_3b', [0, 1, 0, 0, -1], 5, 1],
      ['shape_2c', [1, 0, 1, 0, 0], 6, 0],
      ['shape_1f', [0, 1, 0, 0, -1], 0, 0],
      ['shape_2d', [0, 3, -1, 1, -2], 4, 0],
    ],
    shape_1d: [
      ['shape_1a', [0, 1, 0, 1, -1], 4, 0],
      ['shape_1a', [1, 1, 1, 0, 0], 6, 0],
      ['shape_1a', [1, 1, 1, 1, 0], 8, 0],
      ['shape_1a', [0, 1, 0, 1, 0], 2, 0],
      ['shape_2a', [1, 2, 1, 1, 0], 4, 0],
      ['shape_2a', [0, 1, 1, 2, 0], 6, 0],
      ['shape_2a', [1, 0, 0, 0, 0], 0, 0],
      ['shape_1c', [0, 1, 0, 1, -1], 1, 0],
      ['shape_2b', [0, 0, 1, 0, 1], 8, 0],
      ['shape_2b', [2, 0, 2, -1, 0], 2, 0],
      ['shape_1e', [0, 1, 1, 1, 0], 0, 0],
    ],
    shape_2c: [
      ['shape_2b', [0, 1, 1, 0, 0], 5, 0],
      ['shape_3d', [2, -1, 2, -2, 1], 3, 0],
      ['shape_3d', [0, 0, 0, 0, 0], 2, 1],
      ['shape_3c', [0, 0, 0, 0, 0], 0, 0],
      ['shape_2e', [0, 1, 0, 1, 0], 0, 0],
    ],
    shape_3c: [
      ['shape_3b', [1, 1, 0, 0, -1], 0, 0],
      ['shape_3b', [0, 1, 0, 0, -1], 5, 1],
      ['shape_2c', [1, 0, 1, 0, 0], 6, 0],
      ['shape_2c', [1, 2, 0, 0, -1], 4, 0],
      ['shape_1g', [0, 1, 0, 0, -1], 0, 0],
    ],
    shape_1e: [
      ['shape_1a', [0, 1, 0, 1, -1], 4, 0],
      ['shape_1a', [1, 1, 1, 0, 0], 6, 0],
      ['shape_1a', [1, 1, 1, 1, 0], 8, 0],
      ['shape_1a', [0, 1, 0, 1, 0], 2, 0],
      ['shape_2a', [1, 1, 1, 0, -1], 2, 0],
      ['shape_2a', [1, 2, 1, 1, 0], 4, 0],
      ['shape_2a', [0, 1, 1, 2, 0], 6, 0],
      ['shape_2a', [-1, 1, 0, 1, 0], 8, 0],
      ['shape_1c', [0, 1, 0, 1, -1], 1, 0],
      ['shape_2b', [1, 0, 0, 0, 0], 0, 0],
      ['shape_1e', [0, 1, 1, 1, 0], 0, 0],
    ],
    shape_1f: [
      ['shape_1a', [0, 1, 0, 1, -1], 4, 0],
      ['shape_1a', [1, 1, 1, 0, 0], 6, 0],
      ['shape_1a', [1, 1, 1, 1, 0], 8, 0],
      ['shape_1a', [0, 1, 1, 1, 0], 0, 0],
      ['shape_1a', [0, 1, 0, 1, 0], 2, 0],
      ['shape_2a', [1, 2, 1, 1, 0], 4, 0],
      ['shape_2a', [0, 1, 1, 2, 0], 6, 0],
      ['shape_1c', [0, 1, 0, 1, -1], 1, 0],
      ['shape_2a', [1, 0, 0, 0, 0], 0, 0],
      ['shape_2b', [-2, 2, -1, 2, -1], 8, 0],
      ['shape_2b', [2, 0, 2, -1, 0], 2, 0],
    ],
    shape_2d: [
      ['shape_3a', [0, 0, 0, 0, 0], 0, 0],
      ['shape_2b', [0, 1, 1, 0, 0], 5, 0],
      ['shape_2e', [0, 1, 0, 1, 0], 0, 0],
      ['shape_3d', [2, -1, 2, -2, 1], 3, 0],
      ['shape_3d', [0, 0, 0, 0, 0], 2, 1],
    ],
    shape_3d: [
      ['shape_3b', [0, 1, 0, 0, -1], 5, 1],
      ['shape_2c', [1, 0, 1, 0, 0], 6, 0],
      ['shape_1f', [0, 1, 0, 0, -1], 0, 0],
      ['shape_2d', [0, 3, -1, 1, -2], 4, 0],
      ['shape_3e', [0, 2, -1, 1, -2], 0, 0],
    ],
    shape_2e: [
      ['shape_3b', [0, 1, 0, 0, -1], 3, 0],
      ['shape_3b', [0, 0, 0, 0, 0], 2, 1],
      ['shape_2b', [0, 1, 1, 0, 0], 5, 0],
      ['shape_3c', [0, 0, 0, 0, 0], 0, 0],
      ['shape_2e', [0, 1, 0, 1, 0], 0, 0],
    ],
    shape_1g: [
      ['shape_1a', [0, 1, 0, 1, -1], 4, 0],
      ['shape_1a', [1, 1, 1, 0, 0], 6, 0],
      ['shape_1a', [1, 1, 1, 1, 0], 8, 0],
      ['shape_1a', [0, 1, 0, 1, 0], 2, 0],
      ['shape_2a', [1, 2, 1, 1, 0], 4, 0],
      ['shape_2a', [0, 1, 1, 2, 0], 6, 0],
      ['shape_1c', [0, 1, 0, 1, -1], 1, 0],
      ['shape_2b', [0, 0, 1, 0, 1], 8, 0],
      ['shape_2b', [2, 0, 2, -1, 0], 2, 0],
      ['shape_1e', [0, 1, 1, 1, 0], 0, 0],
      ['shape_2b', [1, 0, 0, 0, 0], 0, 0],
    ],
    shape_3e: [
      ['shape_3b', [0, 1, 0, 0, -1], 5, 1],
      ['shape_2c', [1, 0, 1, 0, 0], 6, 0],
      ['shape_2d', [0, 3, -1, 1, -2], 4, 0],
      ['shape_3b', [0, 2, -1, 1, -2], 0, 0],
      ['shape_1h', [0, 1, 0, 0, -1], 0, 0],
    ],
    shape_1h: [
      ['shape_1a', [0, 1, 0, 1, -1], 4, 0],
      ['shape_1a', [1, 1, 1, 0, 0], 6, 0],
      ['shape_1a', [1, 1, 1, 1, 0], 8, 0],
      ['shape_1a', [0, 1, 1, 1, 0], 0, 0],
      ['shape_1a', [0, 1, 0, 1, 0], 2, 0],
      ['shape_2a', [1, 2, 1, 1, 0], 4, 0],
      ['shape_2a', [0, 1, 1, 2, 0], 6, 0],
      ['shape_1c', [0, 1, 0, 1, -1], 1, 0],
      ['shape_2b', [-2, 2, -1, 2, -1], 8, 0],
      ['shape_2b', [2, 0, 2, -1, 0], 2, 0],
      ['shape_2b', [1, 0, 0, 0, 0], 0, 0],
    ],
  };

  const rules = {};
  for (const [tid, entries] of Object.entries(ruleSpecs)) {
    rules[tid] = { placements: buildRulePlacements(tid, entries, n) };
  }

  return {
    id: 'pentagon-shrubbery-5',
    name: '5-Fold Pentagon Space-Filling Curve',
    description:
      '18-tile 5-fold pentagonal shrubbery in Q(ζ₁₀) with exact φ² inflation, tracing a single unbroken space-filling curve.',
    n,
    inflation: {
      scale: lambdaCart.x,
      angleRad: 0,
      re: lambdaCart.x,
      im: 0,
      cyc: phi2,
      label: `φ² ≈ ${lambdaCart.x.toFixed(4)} (exact)`,
    },
    tiles,
    rules,
    seedPatch: [
      {
        uid: 'seed_5_0',
        tileId: 'shape_1a',
        origin: cycZero(n),
        rotation: 0,
        reflected: false,
        reversePath: false,
      },
    ],
    defaultExplorer: {
      iterationDepth: 2,
      curveMode: 'tree',
      offsetWidth: 0.14,
      bezierSmooth: true,
      bezierTension: 0.78,
      showTiles: true,
      showTree: false,
      showCurves: true,
    },
  };
}

/**
 * PRESET 2: 4-Fold Square Space-Filling Shrubbery (n = 4, exact lambda = 3)
 * 5 square tile types forming an exact spanning tree whose offset contour is
 * a single unbroken closed space-filling loop at every iteration level.
 */
export function createSquareShrubberyPreset() {
  const n = 4;
  const threeCyc = cycFromCoeffs([3, 0, 0, 0], 1, n);
  const sqVerts = [
    cycZero(n),
    cycFromSteps([0], n),
    cycFromSteps([0, 2], n),
    cycFromSteps([0, 2, 4], n),
  ];

  const tileSpecs = [
    ['sq_leaf', 'Edge Leaf', '#DBEAFE', ['m0']],
    ['sq_hub', '8-Way Hub', '#E0F2FE', ['m0', 'm1', 'm3', 'v2', 'm2', 'v3', 'v0', 'v1']],
    ['sq_corner', 'Corner Leaf', '#D1FAE5', ['v0']],
    ['sq_straight', 'Straight Edge', '#EDE9FE', ['m0', 'm2']],
    ['sq_diag', 'Diagonal Bridge', '#FFE4E6', ['v0', 'v2']],
  ];

  const tiles = tileSpecs.map(([id, name, color, portCodes]) => {
    const verts = sqVerts.map((v) => ({
      coeffs: v.coeffs.slice(),
      denom: v.denom,
      steps: v.steps ? v.steps.slice() : undefined,
    }));
    return {
      id,
      name,
      color,
      kind: 'polygon',
      vertices: verts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: cycAverage(verts, n),
        ports: parsePortList(portCodes),
      },
      paths: [],
    };
  });

  const ruleSpecs = {
    sq_leaf: [
      ['sq_leaf', [1, 0, 1, 0], 2, 0],
      ['sq_leaf', [2, 0, 2, 0], 6, 0],
      ['sq_leaf', [1, 0, 2, 0], 0, 0],
      ['sq_hub', [1, 0, 1, 0], 0, 0],
      ['sq_corner', [2, 0, 2, 0], 0, 0],
      ['sq_corner', [1, 0, 2, 0], 2, 0],
      ['sq_corner', [1, 0, 1, 0], 4, 0],
      ['sq_corner', [2, 0, 1, 0], 6, 0],
      ['sq_straight', [1, 0, 0, 0], 0, 0],
    ],
    sq_hub: [
      ['sq_hub', [1, 0, 1, 0], 0, 0],
      ['sq_straight', [1, 0, 2, 0], 0, 0],
      ['sq_straight', [1, 0, 0, 0], 0, 0],
      ['sq_diag', [2, 0, 2, 0], 0, 0],
      ['sq_diag', [0, 0, 0, 0], 0, 0],
      ['sq_straight', [1, 0, 1, 0], 2, 0],
      ['sq_straight', [3, 0, 1, 0], 2, 0],
      ['sq_diag', [1, 0, 2, 0], 2, 0],
      ['sq_diag', [3, 0, 0, 0], 2, 0],
    ],
    sq_corner: [
      ['sq_leaf', [1, 0, 1, 0], 2, 0],
      ['sq_leaf', [2, 0, 1, 0], 4, 0],
      ['sq_leaf', [2, 0, 2, 0], 6, 0],
      ['sq_leaf', [1, 0, 2, 0], 0, 0],
      ['sq_hub', [1, 0, 1, 0], 0, 0],
      ['sq_corner', [2, 0, 2, 0], 0, 0],
      ['sq_corner', [1, 0, 2, 0], 2, 0],
      ['sq_corner', [2, 0, 1, 0], 6, 0],
      ['sq_diag', [0, 0, 0, 0], 0, 0],
    ],
    sq_straight: [
      ['sq_leaf', [1, 0, 1, 0], 2, 0],
      ['sq_leaf', [2, 0, 2, 0], 6, 0],
      ['sq_hub', [1, 0, 1, 0], 0, 0],
      ['sq_corner', [2, 0, 2, 0], 0, 0],
      ['sq_corner', [1, 0, 2, 0], 2, 0],
      ['sq_corner', [1, 0, 1, 0], 4, 0],
      ['sq_corner', [2, 0, 1, 0], 6, 0],
      ['sq_straight', [1, 0, 0, 0], 0, 0],
      ['sq_straight', [1, 0, 2, 0], 0, 0],
    ],
    sq_diag: [
      ['sq_leaf', [1, 0, 1, 0], 2, 0],
      ['sq_leaf', [2, 0, 1, 0], 4, 0],
      ['sq_leaf', [2, 0, 2, 0], 6, 0],
      ['sq_leaf', [1, 0, 2, 0], 0, 0],
      ['sq_hub', [1, 0, 1, 0], 0, 0],
      ['sq_corner', [1, 0, 2, 0], 2, 0],
      ['sq_corner', [2, 0, 1, 0], 6, 0],
      ['sq_diag', [0, 0, 0, 0], 0, 0],
      ['sq_diag', [2, 0, 2, 0], 0, 0],
    ],
  };

  const rules = {};
  for (const [tid, entries] of Object.entries(ruleSpecs)) {
    rules[tid] = { placements: buildRulePlacements(tid, entries, n) };
  }

  return {
    id: 'square-shrubbery-4',
    name: '4-Fold Square Shrubbery',
    description:
      '5-tile 3×3 square shrubbery with exact λ = 3 inflation, tracing a single unbroken closed space-filling loop across all depths.',
    n,
    inflation: {
      scale: 3,
      angleRad: 0,
      re: 3,
      im: 0,
      cyc: threeCyc,
      label: '3 (exact)',
    },
    tiles,
    rules,
    seedPatch: [
      {
        uid: 'seed_4_0',
        tileId: 'sq_leaf',
        origin: cycZero(n),
        rotation: 0,
        reflected: false,
        reversePath: false,
      },
    ],
    defaultExplorer: {
      iterationDepth: 2,
      curveMode: 'tree',
      offsetWidth: 0.14,
      bezierSmooth: true,
      bezierTension: 0.78,
      showTiles: true,
      showTree: false,
      showCurves: true,
    },
  };
}

/**
 * PRESET 3: 4-Fold Hilbert Space-Filling Curve (n = 4, exact lambda = 2)
 * Single unit-square tile with exact reflected/rotated 2x2 substitution order
 * tracing a single continuous orthogonal space-filling curve at every depth.
 */
export function createHilbertCurvePreset() {
  const n = 4;
  const u0 = cycUnit(0, n);
  const u2 = cycUnit(2, n);
  const two = cycFromSteps([0, 0], n);
  const verts = [cycZero(n), u0, cycAdd(u0, u2, n), u2];
  const center = cycAverage(verts, n);

  const tiles = [
    {
      id: 'hilbert_sq',
      name: 'Hilbert Square',
      color: '#DBEAFE',
      kind: 'polygon',
      vertices: verts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: { center, ports: [] },
      paths: [{ id: 'p0', points: [center], directed: true }],
    },
  ];

  const rules = {
    hilbert_sq: {
      placements: [
        { uid: 'h_0', tileId: 'hilbert_sq', origin: cycZero(n), rotation: 2, reflected: true, reversePath: false },
        { uid: 'h_1', tileId: 'hilbert_sq', origin: u2, rotation: 0, reflected: false, reversePath: false },
        { uid: 'h_2', tileId: 'hilbert_sq', origin: cycAdd(u0, u2, n), rotation: 0, reflected: false, reversePath: false },
        { uid: 'h_3', tileId: 'hilbert_sq', origin: cycAdd(two, u2, n), rotation: 6, reflected: true, reversePath: false },
      ],
    },
  };

  return {
    id: 'hilbert-curve-4',
    name: 'Hilbert Space-Filling Curve',
    description:
      'Classic 2×2 Hilbert space-filling curve using exact reflections and tile placement ordering to trace one unbroken path.',
    n,
    inflation: {
      scale: 2,
      angleRad: 0,
      re: 2,
      im: 0,
      cyc: two,
      label: '2 (exact)',
    },
    tiles,
    rules,
    seedPatch: [
      {
        uid: 'seed_h_0',
        tileId: 'hilbert_sq',
        origin: cycZero(n),
        rotation: 0,
        reflected: false,
        reversePath: false,
      },
    ],
    defaultExplorer: {
      iterationDepth: 4,
      curveMode: 'path',
      offsetWidth: 0.14,
      bezierSmooth: true,
      bezierTension: 0.45,
      showTiles: true,
      showTree: false,
      showCurves: true,
    },
  };
}

/**
 * PRESET 4: 6-Fold Gosper Flowsnake (n = 6, exact rotated lambda = 2 + zeta_12^10, |lambda| = sqrt(7))
 * Single regular hexagon tile with 7-hex Gosper substitution and path reversal,
 * producing zero overlapping hexagons and a single unbroken space-filling curve.
 */
export function createGosperFlowsnakePreset() {
  const n = 6;
  const center = cycUnit(0, n);
  // Vertices ordered so #0 sits right at the origin (u_0 + u_6 = 0)
  const hexVerts = [6, 8, 10, 0, 2, 4].map((k) => cycAdd(center, cycUnit(k, n), n));
  const e = [
    cycAdd(cycUnit(0, n), cycUnit(2, n), n),
    cycAdd(cycUnit(2, n), cycUnit(4, n), n),
    cycAdd(cycUnit(4, n), cycUnit(6, n), n),
    cycAdd(cycUnit(6, n), cycUnit(8, n), n),
    cycAdd(cycUnit(8, n), cycUnit(10, n), n),
    cycAdd(cycUnit(10, n), cycUnit(0, n), n),
  ];

  // Exact Gosper L-system A -> A-B--B+A++AA+B- (B is reversed A)
  const placements = [];
  let h = 0;
  let pos = cycZero(n);
  let idx = 0;
  for (const ch of 'A-B--B+A++AA+B-') {
    if (ch === '+') {
      h = (h + 1) % 6;
    } else if (ch === '-') {
      h = (h + 5) % 6;
    } else if (ch === 'A') {
      placements.push({
        uid: `g_${idx++}`,
        tileId: 'gosper_hex',
        origin: pos,
        rotation: 2 * h,
        reflected: false,
        reversePath: false,
      });
      pos = cycAdd(pos, e[h], n);
    } else if (ch === 'B') {
      const nextPos = cycAdd(pos, e[h], n);
      placements.push({
        uid: `g_${idx++}`,
        tileId: 'gosper_hex',
        origin: nextPos,
        rotation: 2 * ((h + 3) % 6),
        reflected: false,
        reversePath: true,
      });
      pos = nextPos;
    }
  }

  const lambda = cycAdd(cycFromSteps([0, 0], n), cycUnit(10, n), n);
  const lCart = cycToCartesian(lambda, n);
  const scale = Math.hypot(lCart.x, lCart.y);
  const angleRad = Math.atan2(lCart.y, lCart.x);

  const tiles = [
    {
      id: 'gosper_hex',
      name: 'Gosper Hexagon',
      color: '#CCFBF1',
      kind: 'polygon',
      vertices: hexVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: { center, ports: [] },
      paths: [{ id: 'p0', points: [center], directed: true }],
    },
  ];

  return {
    id: 'gosper-flowsnake-6',
    name: 'Gosper Flowsnake (6-Fold)',
    description:
      'Hexagonal Peano-Gosper space-filling curve in Q(ζ₁₂) with exact complex inflation λ = 2 + ζ₁₂¹⁰ (|λ| = √7) and path reversal.',
    n,
    inflation: {
      scale,
      angleRad,
      re: lCart.x,
      im: lCart.y,
      cyc: lambda,
      label: `√7 ∠-19.1° (exact)`,
    },
    tiles,
    rules: {
      gosper_hex: { placements },
    },
    seedPatch: [
      {
        uid: 'seed_g_0',
        tileId: 'gosper_hex',
        origin: cycZero(n),
        rotation: 0,
        reflected: false,
        reversePath: false,
      },
    ],
    defaultExplorer: {
      iterationDepth: 3,
      curveMode: 'path',
      offsetWidth: 0.14,
      bezierSmooth: true,
      bezierTension: 0.55,
      showTiles: true,
      showTree: false,
      showCurves: true,
    },
  };
}

/**
 * Dynamic Regular n-Gon Packing Generator (n = 5..16)
 */
export function buildNGonPackingPreset(n = 7) {
  const safeN = Math.max(5, Math.min(16, Math.round(n)));
  const info = computeNGonPacking(safeN);
  const { vertices, lambdaCyc, expansionFactor, contactType, hasCenterFit } = info;
  const center = cycAverage(vertices, safeN);

  const ports = [];
  for (let i = 0; i < safeN; i++) {
    ports.push({ type: 'midpoint', index: i });
  }

  const V = vertices.map((v) => cycMul(v, lambdaCyc, safeN));
  const placements = [];

  for (let j = 0; j < safeN; j++) {
    placements.push({
      uid: `ng_o_${j}`,
      tileId: 'ngon_main',
      origin: V[j],
      rotation: (2 * j) % (2 * safeN),
      reflected: false,
      reversePath: false,
    });
  }

  if (hasCenterFit) {
    const bigCenter = cycAverage(V, safeN);
    const cRot = safeN % 2 === 1 ? 1 : 0;
    const rotatedCenter = cycRotate(center, cRot, safeN);
    const centralOrigin = cycSub(bigCenter, rotatedCenter, safeN);
    placements.unshift({
      uid: 'ng_center',
      tileId: 'ngon_main',
      origin: centralOrigin,
      rotation: cRot,
      reflected: false,
      reversePath: false,
    });
  }

  const tiles = [
    {
      id: 'ngon_main',
      name: `Regular ${safeN}-gon`,
      color: '#DBEAFE',
      kind: 'polygon',
      vertices,
      baseIndex: 0,
      showOrientationMark: false,
      tree: {
        center,
        ports,
      },
      paths: [],
    },
  ];

  if (info.gapBaseLen > 0.05) {
    const gapV = [cycZero(safeN), info.gapBase, cycUnit(2, safeN)];
    tiles.push({
      id: 'ngon_gap',
      name: `${safeN}-fold Rim Wedge`,
      color: '#FEF3C7',
      kind: 'polygon',
      vertices: gapV,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: cycAverage(gapV, safeN),
        ports: [{ type: 'midpoint', index: 0 }],
      },
      paths: [],
    });
  }

  return {
    id: `ngon-packing-${safeN}`,
    name: `Regular ${safeN}-Gon Packing (${contactType})`,
    description: `Minimal n-fold packing for n=${safeN} with exact cyclotomic expansion factor E(${safeN}) ≈ ${expansionFactor.toFixed(4)} (${contactType}).`,
    n: safeN,
    inflation: {
      scale: expansionFactor,
      angleRad: 0,
      re: expansionFactor,
      im: 0,
      cyc: lambdaCyc,
      label: `E(${safeN}) ≈ ${expansionFactor.toFixed(4)} (exact)`,
    },
    tiles,
    rules: {
      ngon_main: { placements },
    },
    seedPatch: [
      {
        uid: 'seed_0',
        tileId: 'ngon_main',
        origin: cycZero(safeN),
        rotation: 0,
        reflected: false,
        reversePath: false,
      },
    ],
    defaultExplorer: {
      iterationDepth: 1,
      curveMode: 'tree',
      offsetWidth: 0.16,
      bezierSmooth: true,
      bezierTension: 0.7,
      showTiles: true,
      showTree: true,
      showCurves: true,
    },
  };
}

/**
 * Blank custom workspace for any symmetry order n >= 3.
 */
export function createBlankProject(n = 5) {
  const safeN = Math.max(3, Math.min(24, Math.round(n)));
  const u0 = cycUnit(0, safeN);
  const u2 = cycUnit(2, safeN);
  const starterVerts = [cycZero(safeN), u0, cycAdd(u0, u2, safeN)];
  const twoCyc = cycFromSteps([0, 0], safeN);

  return {
    id: `custom-${safeN}`,
    name: `Custom ${safeN}-Fold Project`,
    description: `Clean cyclotomic drafting studio for n=${safeN} (ζ = ${(180 / safeN).toFixed(2)}°).`,
    n: safeN,
    inflation: {
      scale: 2,
      angleRad: 0,
      re: 2,
      im: 0,
      cyc: twoCyc,
      label: '2 (exact)',
    },
    tiles: [
      {
        id: 'tile_1',
        name: 'Base Shape 1',
        color: '#DBEAFE',
        kind: 'polygon',
        vertices: starterVerts,
        baseIndex: 0,
        showOrientationMark: true,
        tree: {
          center: cycAverage(starterVerts, safeN),
          ports: [{ type: 'midpoint', index: 0 }],
        },
        paths: [],
      },
    ],
    rules: {
      tile_1: { placements: [] },
    },
    seedPatch: [
      {
        uid: 'seed_0',
        tileId: 'tile_1',
        origin: cycZero(safeN),
        rotation: 0,
        reflected: false,
        reversePath: false,
      },
    ],
    defaultExplorer: {
      iterationDepth: 1,
      curveMode: 'tree',
      offsetWidth: 0.14,
      bezierSmooth: true,
      bezierTension: 0.72,
      showTiles: true,
      showTree: true,
      showCurves: true,
    },
  };
}

/**
 * PRESET 5: Penrose P3 Thick & Thin Rhombs (n = 5, exact lambda = phi, Overhanging Mode)
 * Classic 5-fold quasiperiodic rhombic substitution tiling (the n=5 prototype of Sub Rosa
 * overhanging rhombic systems) with exact Q(zeta_10) coordinates and matching-edge ribbons.
 */
export function createPenroseP3Preset() {
  const n = 5;
  const phi = cycFromCoeffs([0, 1, 0, 0, -1], 1, n); // zeta^1 - zeta^4 = 2cos(36°) = phi
  const phiCart = cycToCartesian(phi, n);

  const thickVerts = [
    cycZero(n),
    cycFromSteps([0], n),
    cycFromSteps([0, 2], n),
    cycFromSteps([2], n),
  ];
  const thinVerts = [
    cycZero(n),
    cycFromSteps([0], n),
    cycFromSteps([0, 1], n),
    cycFromSteps([1], n),
  ];

  const T1 = phi;
  const T3 = cycMul(phi, cycFromSteps([2], n), n);
  const S = cycFromSteps([0, 2], n);
  const P0 = cycZero(n);
  const P2 = cycMul(phi, cycFromSteps([0, 1], n), n);
  const P3 = cycMul(phi, cycFromSteps([1], n), n);

  const flipThick = (orig, rot) => ({
    origin: cycAdd(orig, cycRotate(cycFromSteps([0, 2], n), rot, n), n),
    rotation: (rot + 5) % 10,
    reflected: false,
    reversePath: false,
  });

  const tiles = [
    {
      id: 'penrose_thick',
      name: 'Thick Rhomb',
      color: '#DBEAFE',
      kind: 'polygon',
      vertices: thickVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: cycAverage(thickVerts, n),
        ports: [
          { type: 'midpoint', index: 0 },
          { type: 'midpoint', index: 3 },
        ],
      },
      paths: [],
    },
    {
      id: 'penrose_thin',
      name: 'Thin Rhomb',
      color: '#FEF3C7',
      kind: 'polygon',
      vertices: thinVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: cycAverage(thinVerts, n),
        ports: [
          { type: 'midpoint', index: 0 },
          { type: 'midpoint', index: 1 },
        ],
      },
      paths: [],
    },
  ];

  const rules = {
    penrose_thick: {
      placements: [
        { uid: 'p3_th_0', tileId: 'penrose_thick', ...flipThick(cycZero(n), 0) },
        { uid: 'p3_th_1', tileId: 'penrose_thick', ...flipThick(T1, 1) },
        { uid: 'p3_th_2', tileId: 'penrose_thick', ...flipThick(T3, 9) },
        { uid: 'p3_th_3', tileId: 'penrose_thin', origin: S, rotation: 7, reflected: false, reversePath: false },
        { uid: 'p3_th_4', tileId: 'penrose_thin', origin: S, rotation: 5, reflected: true, reversePath: false },
      ],
    },
    penrose_thin: {
      placements: [
        { uid: 'p3_tn_0', tileId: 'penrose_thick', ...flipThick(P0, 0) },
        { uid: 'p3_tn_1', tileId: 'penrose_thick', ...flipThick(P2, 4) },
        { uid: 'p3_tn_2', tileId: 'penrose_thin', origin: P3, rotation: 7, reflected: false, reversePath: false },
        { uid: 'p3_tn_3', tileId: 'penrose_thin', origin: P3, rotation: 9, reflected: true, reversePath: false },
      ],
    },
  };

  // 5-fold Star seed patch (5 Thick Rhombs meeting at the origin)
  const seedPatch = [0, 2, 4, 6, 8].map((rot, idx) => ({
    uid: `p3_seed_${idx}`,
    tileId: 'penrose_thick',
    origin: cycZero(n),
    rotation: rot,
    reflected: false,
    reversePath: false,
  }));

  return {
    id: 'penrose-p3-rhombs',
    name: 'Penrose P3 Rhombs (Overhanging)',
    description:
      'Exact 5-fold Penrose P3 thick & thin rhombic substitution (λ = φ) with overhanging child rhombi merged cleanly per iteration.',
    n,
    allowOverhangs: true,
    inflation: {
      scale: phiCart.x,
      angleRad: 0,
      re: phiCart.x,
      im: 0,
      cyc: phi,
      label: 'φ ≈ 1.6180',
    },
    tiles,
    rules,
    seedPatch,
    defaultExplorer: {
      iterationDepth: 3,
      curveMode: 'tree',
      offsetWidth: 0.12,
      bezierSmooth: true,
      bezierTension: 0.72,
      showTiles: true,
      showTree: true,
      showCurves: true,
    },
  };
}

/**
 * PRESET 6: Penrose P2 Kites & Darts (n = 5, exact lambda = phi, Overhanging Mode)
 * Classic 5-fold Penrose Kite & Dart substitution where overhanging darts straddle
 * parent boundaries and merge across neighboring tiles at every iteration.
 */
export function createPenroseP2Preset() {
  const n = 5;
  const phi = cycFromCoeffs([0, 1, 0, 0, -1], 1, n);
  const phi2 = cycMul(phi, phi, n);
  const phiCart = cycToCartesian(phi, n);

  const kiteVerts = [
    cycZero(n),
    phi,
    cycMul(phi, cycFromSteps([1], n), n),
    cycMul(phi, cycFromSteps([2], n), n),
  ];
  const dartVerts = [
    cycZero(n),
    phi,
    cycFromSteps([1], n),
    cycMul(phi, cycFromSteps([2], n), n),
  ];

  const K1 = phi2;
  const K3 = cycMul(phi2, cycFromSteps([2], n), n);

  const tiles = [
    {
      id: 'penrose_kite',
      name: 'Penrose Kite',
      color: '#DBEAFE',
      kind: 'polygon',
      vertices: kiteVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: cycAverage(kiteVerts, n),
        ports: [
          { type: 'midpoint', index: 1 },
          { type: 'midpoint', index: 2 },
        ],
      },
      paths: [],
    },
    {
      id: 'penrose_dart',
      name: 'Penrose Dart',
      color: '#FFE4E6',
      kind: 'polygon',
      vertices: dartVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: cycAverage(dartVerts, n),
        ports: [
          { type: 'midpoint', index: 1 },
          { type: 'midpoint', index: 2 },
        ],
      },
      paths: [],
    },
  ];

  const rules = {
    penrose_kite: {
      placements: [
        { uid: 'p2_k_0', tileId: 'penrose_kite', origin: K1, rotation: 3, reflected: false, reversePath: false },
        { uid: 'p2_k_1', tileId: 'penrose_kite', origin: K3, rotation: 7, reflected: false, reversePath: false },
        { uid: 'p2_k_2', tileId: 'penrose_dart', origin: cycZero(n), rotation: 9, reflected: false, reversePath: false },
        { uid: 'p2_k_3', tileId: 'penrose_dart', origin: cycZero(n), rotation: 1, reflected: false, reversePath: false },
      ],
    },
    penrose_dart: {
      placements: [
        { uid: 'p2_d_0', tileId: 'penrose_kite', origin: cycZero(n), rotation: 0, reflected: false, reversePath: false },
        { uid: 'p2_d_1', tileId: 'penrose_dart', origin: K1, rotation: 4, reflected: false, reversePath: false },
        { uid: 'p2_d_2', tileId: 'penrose_dart', origin: K3, rotation: 6, reflected: false, reversePath: false },
      ],
    },
  };

  // 5-fold Sun seed patch (5 Kites meeting at the origin)
  const seedPatch = [0, 2, 4, 6, 8].map((rot, idx) => ({
    uid: `p2_seed_${idx}`,
    tileId: 'penrose_kite',
    origin: cycZero(n),
    rotation: rot,
    reflected: false,
    reversePath: false,
  }));

  return {
    id: 'penrose-p2-kites-darts',
    name: 'Penrose P2 Kites & Darts (Overhanging)',
    description:
      'Exact 5-fold Penrose Kite & Dart substitution (λ = φ) where overhanging darts straddle boundaries and deduplicate per iteration.',
    n,
    allowOverhangs: true,
    inflation: {
      scale: phiCart.x,
      angleRad: 0,
      re: phiCart.x,
      im: 0,
      cyc: phi,
      label: 'φ ≈ 1.6180',
    },
    tiles,
    rules,
    seedPatch,
    defaultExplorer: {
      iterationDepth: 3,
      curveMode: 'tree',
      offsetWidth: 0.14,
      bezierSmooth: true,
      bezierTension: 0.72,
      showTiles: true,
      showTree: true,
      showCurves: true,
    },
  };
}

export const PRESET_CATALOG = [
  {
    id: 'pentagon-shrubbery-5',
    title: '5-Fold Pentagon Space-Filling Curve',
    subtitle: 'n = 5 · 18-tile shrubbery · exact φ² inflation',
    description:
      'Exact 5-fold pentagonal shrubbery tracing a single unbroken space-filling curve across pentagons and golden triangles.',
    build: createPentagonShrubberyPreset,
  },
  {
    id: 'square-shrubbery-4',
    title: '4-Fold Square Shrubbery',
    subtitle: 'n = 4 · 5-tile 3×3 shrubbery · exact λ = 3',
    description:
      'Spanning-tree square substitution tracing a single unbroken closed space-filling curve at every depth.',
    build: createSquareShrubberyPreset,
  },
  {
    id: 'hilbert-curve-4',
    title: 'Hilbert Space-Filling Curve',
    subtitle: 'n = 4 · Directed tile path · exact λ = 2',
    description:
      'Classic 2×2 reflected Hilbert substitution tracing a single continuous orthogonal space-filling curve.',
    build: createHilbertCurvePreset,
  },
  {
    id: 'gosper-flowsnake-6',
    title: 'Gosper Flowsnake (6-Fold)',
    subtitle: 'n = 6 · Directed hex path · exact λ = 2 + ζ₁₂¹⁰ (√7)',
    description:
      '6-fold hexagonal Peano-Gosper fractal island tracing a single continuous curve via exact rotated inflation and path reversal.',
    build: createGosperFlowsnakePreset,
  },
  {
    id: 'penrose-p3-rhombs',
    title: 'Penrose P3 Rhombs (Overhanging)',
    subtitle: 'n = 5 · Overhanging rhombi · exact λ = φ',
    description:
      'Classic 5-fold quasiperiodic thick & thin rhombic substitution (the n=5 prototype of Sub Rosa) with per-iteration duplicate tile merging.',
    build: createPenroseP3Preset,
  },
  {
    id: 'penrose-p2-kites-darts',
    title: 'Penrose P2 Kites & Darts (Overhanging)',
    subtitle: 'n = 5 · Overhanging darts · exact λ = φ',
    description:
      'Classic 5-fold Penrose Kite & Dart substitution where overhanging darts straddle parent edges and merge across neighbors.',
    build: createPenroseP2Preset,
  },
];
