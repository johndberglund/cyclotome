/**
 * Built-in Cyclotomic Substitution & Space-Filling Curve Presets
 *
 * Includes:
 * 1. n=5 Pentagon Shrubbery (Edge-Midpoint 5-Loop Tree — exact Q(zeta_10) phi^2 system)
 * 2. n=5 Vertex-Branch Shrubbery (PDF pages 3-6 construction)
 * 3. n=5 Split-Tile Directed Path Loop (PDF pages 7-13 single-path tile traversal)
 * 4. n=5 Penrose Kites & Darts (classic varied-length cyclotomic substitution)
 * 5. Dynamic Regular n-Gon Packing Generator (PDF pages 1-2, n = 5..13)
 * 6. Blank Custom Workspace (any n >= 3)
 */

import {
  computeNGonPacking,
  cycAdd,
  cycAverage,
  cycFromSteps,
  cycMul,
  cycRotate,
  cycSub,
  cycToCartesian,
  cycUnit,
  cycZero,
} from '../math/cyclotomic.js';

export const DRAFTING_TILE_COLORS = [
  '#FEF3C7', // warm drafting parchment gold
  '#DBEAFE', // blueprint sky
  '#D1FAE5', // botanical sage
  '#EDE9FE', // soft plum tint
  '#FFE4E6', // rose wash
  '#E0F2FE', // cyan draft
  '#FEF9C3', // pale lemon
  '#F3E8FF', // lilac
  '#CCFBF1', // mint
  '#FFEDD5', // apricot
];

/**
 * Shared exact n=5 geometry builders in Q(zeta_10):
 *  - phi   = u_1 + u_9
 *  - 1/phi = u_2 + u_8
 *  - phi^2 = u_0 + u_1 + u_9
 */
function buildN5CoreGeometry() {
  const n = 5;
  const u0 = cycUnit(0, n);
  const u1 = cycUnit(1, n);
  const u2 = cycUnit(2, n);
  const u3 = cycUnit(3, n);
  const u4 = cycUnit(4, n);
  const u8 = cycUnit(8, n);
  const u9 = cycUnit(9, n);

  const phi = cycAdd(u1, u9, n); // (phi, 0)
  const phi2 = cycAdd(u0, phi, n); // (1 + phi, 0) = (phi^2, 0)
  const invPhi = cycAdd(u2, u8, n); // (1/phi, 0)

  // Regular pentagon (unit side along u_0)
  const p0 = cycZero(n);
  const p1 = u0;
  const p2 = cycAdd(u0, u2, n);
  const p3 = cycAdd(p2, u4, n);
  const p4 = u3;
  const pentVerts = [p0, p1, p2, p3, p4];
  const pentCenter = cycAverage(pentVerts, n);

  // Skinny triangle S (base 1/phi along u_0, legs 1 along u_2 & u_8, angles 72-72-36)
  const skinnyVerts = [cycZero(n), invPhi, u2];
  const skinnyCenter = cycAverage(skinnyVerts, n);

  // Fat triangle F (base phi along u_0, legs 1 along u_1 & u_9, angles 36-36-108)
  const fatVerts = [cycZero(n), phi, u1];
  const fatCenter = cycAverage(fatVerts, n);

  // Exact enlarged pentagon corners V_j = phi^2 * pentVerts[j]
  const V = pentVerts.map((v) => cycMul(v, phi2, n));

  return {
    n,
    u0,
    u1,
    u2,
    u3,
    u4,
    u8,
    u9,
    phi,
    phi2,
    invPhi,
    pentVerts,
    pentCenter,
    skinnyVerts,
    skinnyCenter,
    fatVerts,
    fatCenter,
    V,
  };
}

function buildN5SubstitutionPlacements(core, ids) {
  const { n, u0, u1, u2, phi, phi2, V } = core;
  const { pCenterId, pOuterId, skinnyId, fatId } = ids;

  // Enlarged Pentagon (6 pentagons + 5 skinnies)
  const pentPlacements = [
    // Central inverted pentagon
    {
      uid: 'p_c',
      tileId: pCenterId,
      origin: cycAdd(u0, u2, n),
      rotation: 1,
      reflected: false,
      reversePath: false,
    },
  ];
  for (let j = 0; j < 5; j++) {
    pentPlacements.push({
      uid: `p_o_${j}`,
      tileId: pOuterId,
      origin: V[j],
      rotation: (2 * j) % 10,
      reflected: false,
      reversePath: false,
    });
  }
  for (let j = 0; j < 5; j++) {
    pentPlacements.push({
      uid: `p_s_${j}`,
      tileId: skinnyId,
      origin: cycAdd(V[j], cycUnit((2 * j) % 10, n), n),
      rotation: (2 * j) % 10,
      reflected: false,
      reversePath: false,
    });
  }

  // Enlarged Skinny S (3 fatties + 2 skinnies)
  const phiU2 = cycRotate(phi, 2, n);
  const skinnyPlacements = [
    {
      uid: 's_f1',
      tileId: fatId,
      origin: cycZero(n),
      rotation: 0,
      reflected: false,
      reversePath: false,
    },
    {
      uid: 's_f2',
      tileId: fatId,
      origin: cycZero(n),
      rotation: 2,
      reflected: true,
      reversePath: false,
    },
    {
      uid: 's_f3',
      tileId: fatId,
      origin: phi,
      rotation: 3,
      reflected: false,
      reversePath: false,
    },
    {
      uid: 's_s1',
      tileId: skinnyId,
      origin: phiU2,
      rotation: 0,
      reflected: false,
      reversePath: false,
    },
    {
      uid: 's_s2',
      tileId: skinnyId,
      origin: phiU2,
      rotation: 0,
      reflected: true,
      reversePath: false,
    },
  ];

  // Enlarged Fat F (1 pentagon + 2 skinnies + 2 fatties)
  const fatPlacements = [
    {
      uid: 'f_p',
      tileId: pCenterId,
      origin: phi,
      rotation: 0,
      reflected: false,
      reversePath: false,
    },
    {
      uid: 'f_f1',
      tileId: fatId,
      origin: cycZero(n),
      rotation: 0,
      reflected: false,
      reversePath: false,
    },
    {
      uid: 'f_f2',
      tileId: fatId,
      origin: phi2,
      rotation: 0,
      reflected: false,
      reversePath: false,
    },
    {
      uid: 'f_s1',
      tileId: skinnyId,
      origin: u1,
      rotation: 1,
      reflected: true,
      reversePath: false,
    },
    {
      uid: 'f_s2',
      tileId: skinnyId,
      origin: cycAdd(phi2, u2, n),
      rotation: 9,
      reflected: true,
      reversePath: false,
    },
  ];

  return { pentPlacements, skinnyPlacements, fatPlacements };
}

/**
 * PRESET 1: n=5 Pentagon Shrubbery (Edge-Midpoint 5-Loop Space-Filling Curve)
 * Solves PDF Page 14 cleanly with exact 5-fold symmetry and zero vertex collisions.
 */
export function createPentagonShrubberyPreset() {
  const core = buildN5CoreGeometry();
  const { n, phi, phi2, pentVerts, pentCenter, skinnyVerts, skinnyCenter, fatVerts, fatCenter } = core;

  const tiles = [
    {
      id: 'P_center',
      name: 'Pentagon Hub',
      color: '#FEF3C7',
      kind: 'polygon',
      vertices: pentVerts,
      baseIndex: 0,
      showOrientationMark: false,
      tree: {
        center: pentCenter,
        ports: [
          { type: 'midpoint', index: 0 },
          { type: 'midpoint', index: 1 },
          { type: 'midpoint', index: 2 },
          { type: 'midpoint', index: 3 },
          { type: 'midpoint', index: 4 },
        ],
      },
      paths: [],
    },
    {
      id: 'P_outer',
      name: 'Pentagon Rim',
      color: '#DBEAFE',
      kind: 'polygon',
      vertices: pentVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: pentCenter,
        ports: [
          { type: 'midpoint', index: 2 }, // joins Pentagon Hub across shared edge
          { type: 'midpoint', index: 1 }, // joins adjacent Skinny leg
        ],
      },
      paths: [],
    },
    {
      id: 'S_skinny',
      name: 'Skinny Bridge',
      color: '#D1FAE5',
      kind: 'polygon',
      vertices: skinnyVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: skinnyCenter,
        ports: [
          { type: 'midpoint', index: 0 }, // base midpoint bridges across parent edge
          { type: 'midpoint', index: 2 }, // left leg joins Pentagon Rim
        ],
      },
      paths: [],
    },
    {
      id: 'S_leaf',
      name: 'Skinny Cap',
      color: '#CCFBF1',
      kind: 'polygon',
      vertices: skinnyVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: skinnyCenter,
        ports: [
          { type: 'midpoint', index: 2 }, // inward-only cap prevents cycles between rim pentagons
        ],
      },
      paths: [],
    },
    {
      id: 'F_fat',
      name: 'Fat Triangle',
      color: '#EDE9FE',
      kind: 'polygon',
      vertices: fatVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: fatCenter,
        ports: [
          { type: 'midpoint', index: 0 },
          { type: 'midpoint', index: 1 },
          { type: 'midpoint', index: 2 },
        ],
      },
      paths: [],
    },
  ];

  // Central pentagon connects out all 5 edges (5-fold symmetry)
  const { pentPlacements, fatPlacements } = buildN5SubstitutionPlacements(core, {
    pCenterId: 'P_center',
    pOuterId: 'P_outer',
    skinnyId: 'S_skinny',
    fatId: 'F_fat',
  });

  // Outer rim pentagon connects ONLY across edge 2 (into P_center) and edge 1 (into S_skinny);
  // edges 0, 3, 4 use S_leaf caps so adjacent outer pentagons never create closed cycles.
  const outerPentPlacements = pentPlacements.map((pl, idx) => {
    const copy = { ...pl, uid: `po_${idx}` };
    if (pl.uid === 'p_s_0' || pl.uid === 'p_s_3' || pl.uid === 'p_s_4') {
      copy.tileId = 'S_leaf';
    }
    return copy;
  });

  // Enlarged Skinny: 3 Fatties + 2 Skinnies joined across shared base midpoint
  const phiU2 = cycRotate(phi, 2, n);
  const skinnyPlacements = [
    { uid: 's_f1', tileId: 'F_fat', origin: cycZero(n), rotation: 0, reflected: false, reversePath: false },
    { uid: 's_f2', tileId: 'F_fat', origin: cycZero(n), rotation: 2, reflected: true, reversePath: false },
    { uid: 's_f3', tileId: 'F_fat', origin: phi, rotation: 3, reflected: false, reversePath: false },
    { uid: 's_s1', tileId: 'S_skinny', origin: phiU2, rotation: 0, reflected: false, reversePath: false },
    { uid: 's_s2', tileId: 'S_skinny', origin: phiU2, rotation: 0, reflected: true, reversePath: false },
  ];

  // Enlarged Fat: central P_center + 2 Fatties + 2 S_leaf caps (clean internal tree)
  const cleanFatPlacements = fatPlacements.map((pl, idx) => ({
    ...pl,
    uid: `cf_${idx}`,
    tileId: pl.tileId === 'S_skinny' ? 'S_leaf' : pl.tileId,
  }));

  const rules = {
    P_center: { placements: pentPlacements },
    P_outer: { placements: outerPentPlacements },
    S_skinny: { placements: skinnyPlacements },
    S_leaf: { placements: skinnyPlacements.map((p, i) => ({ ...p, uid: `sl_${i}` })) },
    F_fat: { placements: cleanFatPlacements },
  };

  const lambdaCart = cycToCartesian(phi2, n);

  return {
    id: 'pentagon-shrubbery-5',
    name: 'n=5 Pentagon Shrubbery (5-Loop Edge Tree)',
    description:
      'Exact phi^2 5-fold pentagon substitution with edge-midpoint shrubbery trees that trace into unbroken 5-fold symmetric space-filling loops with zero vertex collisions.',
    n,
    inflation: {
      scale: lambdaCart.x,
      angleRad: 0,
      re: lambdaCart.x,
      im: 0,
      cyc: phi2,
      label: 'φ² = 1 + φ ≈ 2.6180',
    },
    tiles,
    rules,
    seedPatch: [
      {
        uid: 'seed_0',
        tileId: 'P_center',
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
      showTree: true,
      showCurves: true,
    },
  };
}

/**
 * PRESET 2: n=5 Vertex-Branch Shrubbery (PDF Pages 3-6)
 */
export function createPentagonVertexPreset() {
  const core = buildN5CoreGeometry();
  const { n, phi2, pentVerts, pentCenter, skinnyVerts, skinnyCenter, fatVerts, fatCenter } = core;

  const tiles = [
    {
      id: 'P_red',
      name: 'Central Pentagon (5-Vertex)',
      color: '#FFE4E6',
      kind: 'polygon',
      vertices: pentVerts,
      baseIndex: 0,
      showOrientationMark: false,
      tree: {
        center: pentCenter,
        ports: [
          { type: 'vertex', index: 0 },
          { type: 'vertex', index: 1 },
          { type: 'vertex', index: 2 },
          { type: 'vertex', index: 3 },
          { type: 'vertex', index: 4 },
        ],
      },
      paths: [],
    },
    {
      id: 'P_yellow',
      name: 'Outer Pentagon',
      color: '#FEF3C7',
      kind: 'polygon',
      vertices: pentVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: pentCenter,
        ports: [
          { type: 'vertex', index: 0 },
          { type: 'vertex', index: 1 },
          { type: 'vertex', index: 4 },
        ],
      },
      paths: [],
    },
    {
      id: 'S_blue',
      name: 'Skinny Triangle',
      color: '#DBEAFE',
      kind: 'polygon',
      vertices: skinnyVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: skinnyCenter,
        ports: [
          { type: 'vertex', index: 2 }, // apex joins central pentagon vertex directly!
          { type: 'midpoint', index: 0 },
        ],
      },
      paths: [],
    },
    {
      id: 'F_green',
      name: 'Fat Triangle',
      color: '#D1FAE5',
      kind: 'polygon',
      vertices: fatVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: fatCenter,
        ports: [
          { type: 'vertex', index: 2 },
          { type: 'midpoint', index: 0 },
        ],
      },
      paths: [],
    },
  ];

  const { pentPlacements, skinnyPlacements, fatPlacements } = buildN5SubstitutionPlacements(core, {
    pCenterId: 'P_red',
    pOuterId: 'P_yellow',
    skinnyId: 'S_blue',
    fatId: 'F_green',
  });

  const lambdaCart = cycToCartesian(phi2, n);

  return {
    id: 'pentagon-vertex-pdf',
    name: 'n=5 Vertex-Branch Shrubbery (PDF pp. 3-6)',
    description:
      'Matches the vertex-passing pentagon tree construction from your notes where central branches pass through corners into opposite skinny triangle apexes.',
    n,
    inflation: {
      scale: lambdaCart.x,
      angleRad: 0,
      re: lambdaCart.x,
      im: 0,
      cyc: phi2,
      label: 'φ² = 1 + φ ≈ 2.6180',
    },
    tiles,
    rules: {
      P_red: { placements: pentPlacements },
      P_yellow: { placements: pentPlacements.map((p, i) => ({ ...p, uid: `py_${i}` })) },
      S_blue: { placements: skinnyPlacements },
      F_green: { placements: fatPlacements },
    },
    seedPatch: [
      {
        uid: 'seed_0',
        tileId: 'P_red',
        origin: cycZero(n),
        rotation: 0,
        reflected: false,
        reversePath: false,
      },
    ],
    defaultExplorer: {
      iterationDepth: 2,
      curveMode: 'tree',
      offsetWidth: 0.13,
      bezierSmooth: true,
      bezierTension: 0.72,
      showTiles: true,
      showTree: true,
      showCurves: true,
    },
  };
}

/**
 * PRESET 3: n=5 Directed Path Loop (Single-Path Tile Ordering & Reversal)
 * Demonstrates explicit tile.paths + placement order + reversePath like PDF pages 7-13.
 */
export function createDirectedPathLoopPreset() {
  const core = buildN5CoreGeometry();
  const { n, phi, phi2, pentVerts, pentCenter, skinnyVerts, skinnyCenter, fatVerts, fatCenter } = core;

  // Compute exact edge midpoints for each tile to create continuous directed path loops
  const pMid = (i) => cycAverage([pentVerts[i], pentVerts[(i + 1) % 5]], n);
  const sMid = (i) => cycAverage([skinnyVerts[i], skinnyVerts[(i + 1) % 3]], n);
  const fMid = (i) => cycAverage([fatVerts[i], fatVerts[(i + 1) % 3]], n);

  const tiles = [
    {
      id: 'P_loop',
      name: 'Pentagon Rosette',
      color: '#F3E8FF',
      kind: 'polygon',
      vertices: pentVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: pentCenter,
        ports: [
          { type: 'midpoint', index: 0 },
          { type: 'midpoint', index: 1 },
          { type: 'midpoint', index: 2 },
          { type: 'midpoint', index: 3 },
          { type: 'midpoint', index: 4 },
        ],
      },
      paths: [
        {
          directed: true,
          points: [
            pMid(0),
            cycAverage([pentCenter, pentVerts[1]], n),
            pMid(1),
            cycAverage([pentCenter, pentVerts[2]], n),
            pMid(2),
            cycAverage([pentCenter, pentVerts[3]], n),
            pMid(3),
            cycAverage([pentCenter, pentVerts[4]], n),
            pMid(4),
            cycAverage([pentCenter, pentVerts[0]], n),
            pMid(0),
          ],
        },
      ],
    },
    {
      id: 'S_arc',
      name: 'Skinny Path Tile',
      color: '#DBEAFE',
      kind: 'polygon',
      vertices: skinnyVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: skinnyCenter,
        ports: [
          { type: 'midpoint', index: 0 },
          { type: 'midpoint', index: 2 },
        ],
      },
      paths: [
        {
          directed: true,
          points: [sMid(2), skinnyCenter, sMid(0), skinnyCenter, sMid(1)],
        },
      ],
    },
    {
      id: 'F_arc',
      name: 'Fat Path Tile',
      color: '#FEF3C7',
      kind: 'polygon',
      vertices: fatVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: fatCenter,
        ports: [
          { type: 'midpoint', index: 0 },
          { type: 'midpoint', index: 1 },
          { type: 'midpoint', index: 2 },
        ],
      },
      paths: [
        {
          directed: true,
          points: [fMid(2), fatCenter, fMid(0), fatCenter, fMid(1)],
        },
      ],
    },
  ];

  const { pentPlacements, skinnyPlacements, fatPlacements } = buildN5SubstitutionPlacements(core, {
    pCenterId: 'P_loop',
    pOuterId: 'P_loop',
    skinnyId: 'S_arc',
    fatId: 'F_arc',
  });

  const lambdaCart = cycToCartesian(phi2, n);

  return {
    id: 'split-path-loop-5',
    name: 'n=5 Directed Tile Path Loop',
    description:
      'Demonstrates explicit directed curve segments attached to each tile with path stitching and reversal support across substitution levels.',
    n,
    inflation: {
      scale: lambdaCart.x,
      angleRad: 0,
      re: lambdaCart.x,
      im: 0,
      cyc: phi2,
      label: 'φ² = 1 + φ ≈ 2.6180',
    },
    tiles,
    rules: {
      P_loop: { placements: pentPlacements },
      S_arc: { placements: skinnyPlacements },
      F_arc: { placements: fatPlacements },
    },
    seedPatch: [
      {
        uid: 'seed_0',
        tileId: 'P_loop',
        origin: cycZero(n),
        rotation: 0,
        reflected: false,
        reversePath: false,
      },
    ],
    defaultExplorer: {
      iterationDepth: 2,
      curveMode: 'path',
      offsetWidth: 0.14,
      bezierSmooth: true,
      bezierTension: 0.75,
      showTiles: true,
      showTree: false,
      showCurves: true,
    },
  };
}

/**
 * PRESET 4: Classic Penrose Robinson Triangles (n=5, varied-length cyclotomic substitution, inflation phi)
 * Golden gnomon (B / Half-Dart) & Golden triangle (A / Half-Kite) with exact phi inflation!
 */
export function createPenrosePreset() {
  const n = 5;
  const u0 = cycUnit(0, n);
  const u1 = cycUnit(1, n);
  const u2 = cycUnit(2, n);
  const u3 = cycUnit(3, n);
  const u9 = cycUnit(9, n);
  const phi = cycAdd(u1, u9, n); // (phi, 0)
  const phiU1 = cycRotate(phi, 1, n); // phi along 36 deg
  const phiU2 = cycRotate(phi, 2, n); // phi along 72 deg

  // Half-Kite A (acute golden triangle: base 1 along u_0, legs phi along u_2 & u_8, angles 72-72-36)
  // Actually let's use base 1 along u_0, apex at phi*u_2 => sides: base 1, left leg phi, right leg phi!
  // Check right leg: phi*u_2 - u_0 = (u_1 + u_3) - u_0. Length = phi! Angle at v0 = 72 deg!
  const aVerts = [cycZero(n), u0, phiU2];
  const aCenter = cycAverage(aVerts, n);

  // Half-Dart B (obtuse golden gnomon: base phi along u_0, legs 1 along u_1 & u_9, angles 36-36-108)
  const bVerts = [cycZero(n), phi, u1];
  const bCenter = cycAverage(bVerts, n);

  // Verify exact phi inflation:
  // Enlarged A = phi * [0, u0, phi*u2] = [0, phi*u0, phi^2*u2]
  // Split into 2 A's + 1 B:
  //  - A1: placed at phi*u_2? Let's verify exact vertices of phi*A:
  //    V0 = 0, V1 = phi*u0, V2 = phi^2*u2 = (1 + phi)*u2.
  //    Point P on left edge at u2 (distance 1 from V0): wait!
  //    From V0=0 to V1=phi*u0 (length phi), and V0=0 to u1 (length 1, 36 deg):
  //    B1 along bottom [0, phi*u0, u1]: exact B at origin 0, rot 0!
  //    Check remaining quad: V0=0, u1, V1=phi*u0, V2=phi^2*u2!
  //    Notice u1 to V2 = phi^2*u2 - u1: wait phi*u2 = u1 + u3, so phi^2*u2 = u2 + u1 + u3,
  //    so V2 - u1 = u2 + u3 = phi * u_{2.5}? No: u2 + u3 has angle 90 deg, length 2cos(18)? No!
  //    Let's place B on the LEFT edge instead:
  //    In enlarged A [0, phi*u0, phi^2*u2]:
  //    Distance from V1=phi*u0 to P=phi*u2:
  //    P - V1 = phi*u2 - phi*u0 = phi*(u2 - u0) = phi*(u2 + u5) = phi*u_... wait: u2 - u0 = (cos72-1, sin72) = (-0.691, 0.951), length = 2sin(36) = 1.1756 != 1!
  //    Ah! In acute golden triangle A [0, u0, phi*u2]:
  //    Check |phi*u2 - u0|: x = phi*cos72 - 1 = 0.5 - 1 = -0.5, y = phi*sin72 = 1.5388.
  //    Length = sqrt(0.25 + 2.368) = sqrt(2.618) = phi!! YES! (0.5 is exact midpoint of [0, 1]!)
  //    Now enlarge A by phi: V0 = 0, V1 = phi*u0, V2 = phi^2*u2!
  //    Let P = phi*u2 (on left edge V0-V2, distance phi from V0, distance 1 from V2!).
  //    Wait: check |V1 - P| = |phi*u0 - phi*u2| = phi * |u0 - u2|? No, |u0 - phi*u2| = phi, so let Q = u2 (distance 1 from V0) or R = V1 + u3!
  //    In standard Robinson subdivision of acute triangle (sides phi, phi, 1):
  //    Enlarged acute triangle has sides (phi^2, phi^2, phi).
  //    Cut from V1 (bottom-right corner) to point P on left leg at distance phi from V0 (so P = phi*u2, leaving distance 1 to V2):
  //    WAIT: Triangle (V0, V1, P) has sides V0-V1 = phi, V0-P = phi, angle at V0 = 72 deg!
  //    Wait: angle 72 deg with legs phi, phi has opposite side phi*2*sin(36) — NO! Acute golden triangle has apex angle 36 deg and base angles 72 deg!
  //    So the TWO EQUAL LEGS of length phi meet at V2 (angle 36 deg), NOT at V0!!
  //    Let's check: V0-V2 = phi, V1-V2 = phi, V0-V1 = 1!
  //    Enlarged: V0-V2 = phi^2, V1-V2 = phi^2, V0-V1 = phi!
  //    Cut 1: Point P on left leg at distance phi from V2 (so distance 1 from V0): P = u2!
  //    Check triangle (V0, V1, P) = (0, phi*u0, u2):
  //      V0-P = 1 (along u2, 72 deg), V0-V1 = phi (along u0, 0 deg), angle = 72 deg!
  //      Wait: in acute triangle (1, phi, phi), sides adjacent to 72 deg are 1 and phi!!
  //      SO (V0, V1, P) HAS SIDES (1, phi, phi) -> IT IS AN ACUTE TRIANGLE A (reflected/rotated)!!
  //      Check |V1 - P| = |phi*u0 - u2|: x = 1.618 - 0.309 = 1.309, y = -0.951 => len = sqrt(1.7135 + 0.9045) = sqrt(2.618) = phi!! EXACT!!
  //    Now check the remaining triangle (P, V1, V2) = (u2, phi*u0, phi^2*u2):
  //      P-V2 = phi (along u2), P-V1 = phi, V1-V2 = phi^2!
  //      That's an OBTUSE triangle of sides (phi, phi, phi^2) = phi * B!!
  //      Cut THAT into 1 B + 1 A! Point Q on right leg V1-V2 at distance phi from V2 (so distance 1 from V1):
  //      Direction from V1 to V2: in base A, (V2 - V1) has direction u3 (108 deg)!
  //      Check: phi*u2 - u0 = (0.5 - 1, 1.5388) = (-0.5, 1.5388) = phi * (cos 108, sin 108) = phi * u3! YES!!
  //      So Q = V1 + u3 = phi*u0 + u3!
  //      Check triangle (P, V1, Q) = (u2, phi*u0, phi*u0 + u3):
  //        V1-Q = 1 (along u3), P-V1 = phi, P-Q: Q - P = phi*u0 + u3 - u2.
  //        Check x: 1.618 - 0.309 - 0.309 = 1.0, y: 0.951 - 0.951 = 0 => Q - P = u0 (LENGTH 1)!!
  //        SO (P, V1, Q) HAS SIDES (1, 1, phi) -> EXACT OBTUSE TRIANGLE B!!
  //      And top triangle (P, Q, V2) = (u2, u2 + u0, phi^2*u2):
  //        Base P-Q = u0 (length 1)!!
  //        Left leg P-V2 = (phi^2 - 1)*u2 = phi*u2 (length phi)!!
  //        SO (P, Q, V2) IS EXACTLY BASE TRIANGLE A AT ORIGIN u2, ROTATION 0!!

  // NOW check Enlarged B = phi * [0, phi*u0, u1] = [0, phi^2*u0, phi*u1]:
  //   Sides: bottom = phi^2, left = phi (along u1), right = phi (along u9).
  //   Point R on bottom at distance phi from V0: R = phi*u0!
  //   - Left triangle (0, phi*u0, phi*u1): sides phi, phi, and |phi*u0 - phi*u1| = phi * (1/phi) = 1? Wait:
  //     |u0 - u1| = 2*sin(18) = 1/phi, so |phi*u0 - phi*u1| = 1!!
  //     SO (0, phi*u0, phi*u1) HAS SIDES (phi, phi, 1) -> EXACT ACUTE TRIANGLE A!!
  //     Its base of length 1 is (phi*u0 → phi*u1), direction:
  //     u1 - u0 = (0.809 - 1, 0.588) = (-0.191, 0.588) = (1/phi) * (cos 108, sin 108) = (1/phi)*u3!
  //     So phi*(u1 - u0) = u3!!
  //     Therefore A sits at origin = phi*u0, rotation = 3, unreflected!
  //     Check its vertices: v0 = phi*u0, v1 = phi*u0 + u3 = phi*u1 (check: x = 1.618-0.309 = 1.309 = phi*cos36, y = 0.951 = phi*sin36! YES!),
  //     v2 = phi*u0 + phi*u_{2+3} = phi*u0 + phi*u5 = phi*u0 - phi*u0 = 0!! EXACT!!
  //   - Right triangle (R, V1, V2) = (phi*u0, phi^2*u0, phi*u1):
  //     R-V1 = u0 (length 1), R-V2 = u3 (length 1), V1-V2 = phi (length phi)!
  //     Base of length phi is V2 → V1 (along u9), apex is R = phi*u0!
  //     Reflected B at origin = phi*u1, rotation = 9, reflected = true:
  //     In reflected B: v0=0, v1=phi*u0, v2=u9.
  //     Rotated by 9: v0 = phi*u1, v1 = phi*u1 + phi*u9 = phi*(u1+u9) = phi^2*u0 = V1!,
  //     v2 = phi*u1 + u_{9+9} = phi*u1 + u8 = phi*u0! (check: x = 1.309+0.309 = 1.618, y = 0.951-0.951 = 0! YES!)

  // Let's also verify A's first sub-tile (V0=0, V1=phi*u0, P=u2) and B sub-tile (P=u2, V1=phi*u0, Q=u2+u0):
  // - A_bottom (0, u2, phi*u0): base of length 1 is 0 → u2 (along u2), apex is phi*u0 (to the right of u2 -> reflected = true!).
  //   Check reflected A at origin = 0, rotation = 2, reflected = true:
  //   Reflected A: v0=0, v1=u0, v2=phi*u8.
  //   Rotated by 2: v0=0, v1=u2, v2=phi*u_{8+2} = phi*u0!! EXACT!!
  // - B_mid (P=u2, Q=u2+u0, V1=phi*u0):
  //   Base of length phi is P → V1? Check direction of V1 - P = phi*u0 - u2:
  //   x = 1.309 = phi*cos(-36), y = -0.951 = phi*sin(-36) => direction u9!!
  //   Apex is Q = u2 + u0 (above P → V1, so unreflected? Wait: base along u9, apex at +u0 from P: angle from u9 (-36) to u0 (0) is +36 = +1 -> UNREFLECTED!!).
  //   Check B at origin = u2, rotation = 9, reflected = false:
  //   v0 = u2, v1 = u2 + phi*u9 = phi*u0! (check: x = 0.309+1.309 = 1.618, y = 0.951-0.951 = 0! YES!),
  //   v2 = u2 + u_{1+9} = u2 + u0 = Q!! EXACT!!

  const aMid0 = cycAverage([aVerts[0], aVerts[1]], n);
  const aMid1 = cycAverage([aVerts[1], aVerts[2]], n);
  const aMid2 = cycAverage([aVerts[2], aVerts[0]], n);
  const bMid0 = cycAverage([bVerts[0], bVerts[1]], n);
  const bMid1 = cycAverage([bVerts[1], bVerts[2]], n);
  const bMid2 = cycAverage([bVerts[2], bVerts[0]], n);

  const tiles = [
    {
      id: 'A_kite',
      name: 'Half-Kite (Acute)',
      color: '#DBEAFE',
      kind: 'polygon',
      vertices: aVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: aCenter,
        ports: [
          { type: 'midpoint', index: 1 },
          { type: 'midpoint', index: 2 },
        ],
      },
      paths: [{ directed: true, points: [aMid2, aCenter, aMid1] }],
    },
    {
      id: 'B_dart',
      name: 'Half-Dart (Obtuse)',
      color: '#FEF3C7',
      kind: 'polygon',
      vertices: bVerts,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: bCenter,
        ports: [
          { type: 'midpoint', index: 0 },
          { type: 'midpoint', index: 1 },
          { type: 'midpoint', index: 2 },
        ],
      },
      paths: [{ directed: true, points: [bMid2, bCenter, bMid1] }],
    },
  ];

  // Build a 10-triangle Penrose Sun seed patch around the origin!
  const seedPatch = [];
  for (let k = 0; k < 5; k++) {
    seedPatch.push({
      uid: `sun_${2 * k}`,
      tileId: 'A_kite',
      origin: cycRotate(phiU2, (2 * k + 5) % 10, n), // place apex at origin!
      rotation: (2 * k) % 10,
      reflected: false,
      reversePath: false,
    });
    seedPatch.push({
      uid: `sun_${2 * k + 1}`,
      tileId: 'A_kite',
      origin: cycRotate(phiU2, (2 * k + 5) % 10, n),
      rotation: (2 * k + 4) % 10,
      reflected: true,
      reversePath: true,
    });
  }
  // Simpler exact 5-fold Penrose Star: 10 half-kites sharing apex V2 at (0,0)
  // Wait: in A_kite, V2 = phi*u2. To put V2 at (0,0), origin = -transform(phi*u2)!
  const starSeed = [];
  for (let k = 0; k < 5; k++) {
    const rot = (2 * k) % 10;
    const v2Rot = cycRotate(phiU2, rot, n);
    starSeed.push({
      uid: `star_a_${k}`,
      tileId: 'A_kite',
      origin: cycSub(cycZero(n), v2Rot, n),
      rotation: rot,
      reflected: false,
      reversePath: false,
    });
    // Reflected A has v2 = phi*u8; rotated by (2k + 4) gives phi*u_{2k+2} = v2Rot!
    const rotRef = (2 * k + 4) % 10;
    starSeed.push({
      uid: `star_ar_${k}`,
      tileId: 'A_kite',
      origin: cycSub(cycZero(n), v2Rot, n),
      rotation: rotRef,
      reflected: true,
      reversePath: true,
    });
  }

  const phiCart = cycToCartesian(phi, n);

  return {
    id: 'penrose-kites-darts',
    name: 'Penrose Half-Kites & Darts (n=5)',
    description:
      'Classic varied-length cyclotomic substitution (inflation factor φ) arranged as a 5-fold Penrose sun with Ammann-style ribbon curves.',
    n,
    inflation: {
      scale: phiCart.x,
      angleRad: 0,
      re: phiCart.x,
      im: 0,
      cyc: phi,
      label: 'φ ≈ 1.6180',
    },
    tiles,
    rules: {
      A_kite: {
        placements: [
          { uid: 'a_1', tileId: 'A_kite', origin: u2, rotation: 0, reflected: false, reversePath: false },
          { uid: 'a_2', tileId: 'A_kite', origin: cycZero(n), rotation: 2, reflected: true, reversePath: true },
          { uid: 'a_3', tileId: 'B_dart', origin: u2, rotation: 9, reflected: false, reversePath: false },
        ],
      },
      B_dart: {
        placements: [
          { uid: 'b_1', tileId: 'A_kite', origin: phi, rotation: 3, reflected: false, reversePath: false },
          { uid: 'b_2', tileId: 'B_dart', origin: phiU1, rotation: 9, reflected: true, reversePath: true },
        ],
      },
    },
    seedPatch: starSeed,
    defaultExplorer: {
      iterationDepth: 3,
      curveMode: 'path',
      offsetWidth: 0.14,
      bezierSmooth: true,
      bezierTension: 0.65,
      showTiles: true,
      showTree: false,
      showCurves: true,
    },
  };
}

/**
 * PRESET 5: Dynamic Regular n-Gon Packing Generator (PDF Pages 1-2, n = 5..13)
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

  // Enlarged vertices V_j = lambda * vertices[j]
  const V = vertices.map((v) => cycMul(v, lambdaCyc, safeN));
  const placements = [];

  // Place n corner n-gons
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

  // Place central n-gon if it fits cleanly inside the ring
  if (hasCenterFit) {
    const bigCenter = cycAverage(V, safeN);
    // Rotate central n-gon by pi/n (rotation = 1) for odd n so it nests cleanly, or 0 for even n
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

  // Also add the boundary gap triangle/wedge if gapBaseLen > 0.05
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
      label: `E(${safeN}) ≈ ${expansionFactor.toFixed(4)}`,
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
      label: '2.0000',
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

export const PRESET_CATALOG = [
  {
    id: 'pentagon-shrubbery-5',
    title: '5-Fold Pentagon Shrubbery',
    subtitle: 'n = 5 · Edge-midpoint 5-loop tree · φ² inflation',
    description:
      'Exact 5-fold pentagon, skinny, and fat triangle substitution with edge-midpoint shrubbery trees tracing unbroken space-filling loops.',
    build: createPentagonShrubberyPreset,
  },
  {
    id: 'pentagon-vertex-pdf',
    title: '5-Fold Vertex-Branch Tree',
    subtitle: 'n = 5 · PDF pp. 3–6 construction · φ² inflation',
    description:
      'Vertex-passing branch layout matching pages 3–6 of your notes, ideal for inspecting shared-corner collision detection.',
    build: createPentagonVertexPreset,
  },
  {
    id: 'split-path-loop-5',
    title: '5-Fold Directed Tile Paths',
    subtitle: 'n = 5 · Explicit tile paths & reversal · φ² inflation',
    description:
      'Demonstrates directed per-tile path segments stitched across iterations with placement ordering and path reversal.',
    build: createDirectedPathLoopPreset,
  },
  {
    id: 'penrose-kites-darts',
    title: 'Penrose Half-Kites & Darts',
    subtitle: 'n = 5 · Varied-length cyclotomic · φ inflation',
    description:
      'Classic Robinson golden-triangle substitution seeded as a 5-fold Penrose sun with ribbon curve paths.',
    build: createPenrosePreset,
  },
];
