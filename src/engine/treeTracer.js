/**
 * Planar Tree-Branch Offset Contour Tracer ("Shrubbery" Engine)
 *
 * 1. Builds an embedded planar graph from all expanded tiles' tree ports.
 * 2. Detects vertex collisions (shared tile vertices with >2 incident branches
 *    or non-opposite acute branch crossings) and computes full tree topology
 *    (connected components, cycles / simple connectivity, and boundary exits).
 * 3. Performs half-edge Euler tour traversal around each tree component to emit
 *    exact +-w/2 offset contours (midpoint edge offsets & perpendicular vertex
 *    bisector offsets).
 * 4. When `snipBoundaryEnds` is enabled (default), snips the contour cleanly
 *    along the tile boundary edge at every degree-1 exiting port so no curve
 *    segment protrudes outside the tile—turning a single exiting branch into
 *    one open space-filling curve with two boundary endpoints.
 * 5. Provides C1-smooth quadratic Bezier spline rendering for Canvas and SVG.
 */

import { distCart, distToSegmentCart } from '../math/cyclotomic.js';
import {
  getTileCenterCartesian,
  getTilePortCartesian,
  instanceToWorld,
} from './substitution.js';

function computeSnipEndpoints(pPrev, pCur, ux1, uy1, n1x, n1y, d) {
  const n2x = -n1x;
  const n2y = -n1y;
  const ref = pCur.portRefs?.[0];

  if (ref && (ref.portType === 'midpoint' || ref.portType === 'edge') && ref.edgeA && ref.edgeB) {
    const exRaw = ref.edgeB.x - ref.edgeA.x;
    const eyRaw = ref.edgeB.y - ref.edgeA.y;
    const edgeLen = Math.hypot(exRaw, eyRaw);
    if (edgeLen > 1e-6) {
      const ex = exRaw / edgeLen;
      const ey = eyRaw / edgeLen;
      const denom = ex * n1x + ey * n1y;
      const distToA = distCart(pCur, ref.edgeA);
      const distToB = distCart(pCur, ref.edgeB);
      const maxPlus = Math.min(0.88 * distToB, d * 2.2);
      const maxMinus = Math.min(0.88 * distToA, d * 2.2);
      let sIn;
      let sOut;
      if (Math.abs(denom) > 0.18) {
        const raw = d / denom;
        sIn = raw >= 0 ? Math.min(raw, maxPlus) : -Math.min(-raw, maxMinus);
        sOut = -raw >= 0 ? Math.min(-raw, maxPlus) : -Math.min(raw, maxMinus);
      } else {
        const sign = denom >= 0 ? 1 : -1;
        sIn = sign >= 0 ? Math.min(d, maxPlus) : -Math.min(d, maxMinus);
        sOut = -sign >= 0 ? Math.min(d, maxPlus) : -Math.min(d, maxMinus);
      }
      return {
        inPt: { x: pCur.x + ex * sIn, y: pCur.y + ey * sIn },
        outPt: { x: pCur.x + ex * sOut, y: pCur.y + ey * sOut },
      };
    }
  }

  if (ref && ref.portType === 'vertex' && ref.adjEdgeA && ref.adjEdgeB) {
    const makeEdgeVec = (other) => {
      const dx = other.x - pCur.x;
      const dy = other.y - pCur.y;
      const len = Math.hypot(dx, dy);
      return len > 1e-6 ? { ux: dx / len, uy: dy / len, len } : null;
    };
    const eA = makeEdgeVec(ref.adjEdgeA);
    const eB = makeEdgeVec(ref.adjEdgeB);
    if (eA && eB) {
      const dotA1 = eA.ux * n1x + eA.uy * n1y;
      const dotB1 = eB.ux * n1x + eB.uy * n1y;
      const rightEdge = dotA1 >= dotB1 ? eA : eB;
      const leftEdge = dotA1 >= dotB1 ? eB : eA;
      const rDen = rightEdge.ux * n1x + rightEdge.uy * n1y;
      const lDen = leftEdge.ux * n2x + leftEdge.uy * n2y;
      if (rDen > 0.15 && lDen > 0.15) {
        const sR = Math.min(d / rDen, Math.min(0.44 * rightEdge.len, d * 2.2));
        const sL = Math.min(d / lDen, Math.min(0.44 * leftEdge.len, d * 2.2));
        return {
          inPt: { x: pCur.x + rightEdge.ux * sR, y: pCur.y + rightEdge.uy * sR },
          outPt: { x: pCur.x + leftEdge.ux * sL, y: pCur.y + leftEdge.uy * sL },
        };
      }
    }
  }

  return {
    inPt: { x: pCur.x + n1x * d, y: pCur.y + n1y * d },
    outPt: { x: pCur.x + n2x * d, y: pCur.y + n2y * d },
  };
}

function dedupePolyline(pts, closed) {
  const cleaned = [];
  for (const p of pts) {
    if (cleaned.length === 0 || distCart(cleaned[cleaned.length - 1], p) > 1e-4) {
      cleaned.push(p);
    }
  }
  if (closed && cleaned.length >= 3 && distCart(cleaned[0], cleaned[cleaned.length - 1]) < 1e-4) {
    cleaned.pop();
  }
  return cleaned;
}

/**
 * Trace tree branches, topology diagnostics, and offset contours across all expanded tile instances.
 */
export function buildTreeAndContours(
  instances,
  n,
  offsetWidth = 0.14,
  { snipBoundaryEnds = true } = {}
) {
  const MERGE_EPS = 0.012;
  const MERGE_EPS_SQ = MERGE_EPS * MERGE_EPS;
  const nodes = new Map();
  const buckets = new Map();
  const edges = [];
  const edgeSet = new Set();
  let nextNodeId = 1;
  let unbranchedTileCount = 0;

  function getOrCreateNode(pt) {
    const gx = Math.floor(pt.x / MERGE_EPS);
    const gy = Math.floor(pt.y / MERGE_EPS);
    let best = null;
    let bestDistSq = MERGE_EPS_SQ;

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const list = buckets.get(`${gx + dx},${gy + dy}`);
        if (!list) continue;
        for (const cand of list) {
          const ddx = cand.x - pt.x;
          const ddy = cand.y - pt.y;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 <= bestDistSq) {
            bestDistSq = d2;
            best = cand;
          }
        }
      }
    }
    if (best) return best;

    const key = `n${nextNodeId++}`;
    const node = {
      key,
      x: pt.x,
      y: pt.y,
      neighbors: new Set(),
      isHub: false,
      isPort: false,
      isTileVertex: false,
      portTypes: new Set(),
      tileUids: new Set(),
      portRefs: [],
    };
    nodes.set(key, node);
    const bKey = `${gx},${gy}`;
    let list = buckets.get(bKey);
    if (!list) {
      list = [];
      buckets.set(bKey, list);
    }
    list.push(node);
    return node;
  }

  for (const inst of instances) {
    const tile = inst.tile;
    if (!tile || !tile.tree || !tile.tree.ports || tile.tree.ports.length === 0) {
      unbranchedTileCount++;
      continue;
    }

    const localCenter = getTileCenterCartesian(tile, n);
    const worldCenter = instanceToWorld(inst, localCenter);
    const hubNode = getOrCreateNode(worldCenter);
    hubNode.isHub = true;
    hubNode.tileUids.add(inst.uid);

    const verts = inst.vertices || [];
    const vCount = verts.length;

    for (const port of tile.tree.ports) {
      const localPort = getTilePortCartesian(tile, port, n);
      const worldPort = instanceToWorld(inst, localPort);
      const portNode = getOrCreateNode(worldPort);
      portNode.isPort = true;
      portNode.portTypes.add(port.type);
      portNode.tileUids.add(inst.uid);
      if (port.type === 'vertex') {
        portNode.isTileVertex = true;
      }

      const ref = {
        tileUid: inst.uid,
        portType: port.type,
        portIndex: port.index,
      };
      if ((port.type === 'midpoint' || port.type === 'edge') && vCount >= 2) {
        const i0 = ((port.index % vCount) + vCount) % vCount;
        const i1 = (i0 + 1) % vCount;
        ref.edgeA = verts[i0];
        ref.edgeB = verts[i1];
      } else if (port.type === 'vertex' && vCount >= 3) {
        const idx = ((port.index % vCount) + vCount) % vCount;
        ref.adjEdgeA = verts[(idx - 1 + vCount) % vCount];
        ref.adjEdgeB = verts[(idx + 1) % vCount];
      }
      portNode.portRefs.push(ref);

      if (hubNode.key === portNode.key) continue;
      const eKey =
        hubNode.key < portNode.key
          ? `${hubNode.key}|${portNode.key}`
          : `${portNode.key}|${hubNode.key}`;
      if (!edgeSet.has(eKey)) {
        edgeSet.add(eKey);
        hubNode.neighbors.add(portNode.key);
        portNode.neighbors.add(hubNode.key);
        edges.push({
          aKey: hubNode.key,
          bKey: portNode.key,
          a: { x: hubNode.x, y: hubNode.y },
          b: { x: portNode.x, y: portNode.y },
          tileUid: inst.uid,
          tileId: inst.tileId,
        });
      }
    }
  }

  // Compute connected components & cycle count (first Betti number)
  let components = 0;
  const compVisited = new Set();
  for (const key of nodes.keys()) {
    if (compVisited.has(key)) continue;
    components++;
    const stack = [key];
    compVisited.add(key);
    while (stack.length > 0) {
      const curKey = stack.pop();
      const curNode = nodes.get(curKey);
      for (const nbKey of curNode.neighbors) {
        if (!compVisited.has(nbKey)) {
          compVisited.add(nbKey);
          stack.push(nbKey);
        }
      }
    }
  }
  const cycles = Math.max(0, edges.length - nodes.size + components);
  const isSimplyConnected = nodes.size > 0 && components === 1 && cycles === 0;

  // Identify degree-1 port nodes (boundary exits vs unmatched interior ports)
  const deg1PortNodes = [];
  for (const node of nodes.values()) {
    if (node.isPort && !node.isHub && node.neighbors.size === 1) {
      deg1PortNodes.push(node);
    }
  }

  // Classify each degree-1 port node as true exterior exit or interior unmatched port
  const exitingBranches = [];
  if (deg1PortNodes.length > 0) {
    // Precompute bounding boxes of all tiles for fast proximity filtering
    const tileBounds = instances.map((inst) => {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const v of inst.vertices || []) {
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
        if (v.y < minY) minY = v.y;
        if (v.y > maxY) maxY = v.y;
      }
      return { inst, minX: minX - MERGE_EPS, maxX: maxX + MERGE_EPS, minY: minY - MERGE_EPS, maxY: maxY + MERGE_EPS };
    });

    for (const node of deg1PortNodes) {
      let touchesOtherTile = false;
      for (const tb of tileBounds) {
        if (node.tileUids.has(tb.inst.uid)) continue;
        if (node.x < tb.minX || node.x > tb.maxX || node.y < tb.minY || node.y > tb.maxY) continue;
        const verts = tb.inst.vertices || [];
        const vc = verts.length;
        for (let i = 0; i < vc; i++) {
          const a = verts[i];
          const b = verts[(i + 1) % vc];
          if (distToSegmentCart(node, a, b) <= MERGE_EPS) {
            touchesOtherTile = true;
            break;
          }
        }
        if (touchesOtherTile) break;
      }

      exitingBranches.push({
        key: node.key,
        x: node.x,
        y: node.y,
        portType: node.portRefs[0]?.portType || 'midpoint',
        tileUid: node.portRefs[0]?.tileUid || null,
        isExterior: !touchesOtherTile,
      });
    }
  }

  const exteriorExitCount = exitingBranches.filter((b) => b.isExterior).length;
  const interiorUnmatchedCount = exitingBranches.length - exteriorExitCount;

  // Detect vertex collisions at shared tile corners
  const collisions = [];
  for (const node of nodes.values()) {
    if (!node.isTileVertex) continue;
    const deg = node.neighbors.size;
    if (deg > 2) {
      collisions.push({
        x: node.x,
        y: node.y,
        degree: deg,
        severity: 'error',
        message: `${deg} branches meet at a shared tile vertex (risk of curve self-intersection).`,
      });
    } else if (deg === 2) {
      const [k1, k2] = Array.from(node.neighbors);
      const n1 = nodes.get(k1);
      const n2 = nodes.get(k2);
      const v1x = n1.x - node.x;
      const v1y = n1.y - node.y;
      const v2x = n2.x - node.x;
      const v2y = n2.y - node.y;
      const l1 = Math.hypot(v1x, v1y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
      const angleDeg = (Math.acos(dot) * 180) / Math.PI;
      if (angleDeg < 110) {
        collisions.push({
          x: node.x,
          y: node.y,
          degree: deg,
          severity: 'warning',
          message: `Sharp vertex turn (${angleDeg.toFixed(0)} deg) at shared tile corner.`,
        });
      }
    }
  }

  // Build sorted adjacency lists (CCW by outgoing angle) for half-edge Euler tours
  const adj = new Map();
  for (const node of nodes.values()) {
    const list = [];
    for (const nbKey of node.neighbors) {
      const nb = nodes.get(nbKey);
      const dx = nb.x - node.x;
      const dy = nb.y - node.y;
      list.push({
        toKey: nbKey,
        angle: Math.atan2(dy, dx),
        len: Math.hypot(dx, dy),
      });
    }
    list.sort((a, b) => a.angle - b.angle);
    adj.set(node.key, list);
  }

  // Traverse all directed half-edges to extract Euler contour cycles.
  // Offset to the RIGHT bank of each directed edge (n = (uy, -ux) in math Y-up).
  // Pick the NEXT outgoing edge CCW from the twin edge (twinIdx + 1).
  const visited = new Set();
  const rawTours = [];

  for (const [uKey, list] of adj.entries()) {
    for (const item of list) {
      const startH = `${uKey}->${item.toKey}`;
      if (visited.has(startH)) continue;

      const tour = [];
      let curU = uKey;
      let curV = item.toKey;
      let guard = 0;

      while (guard < 1000000) {
        guard++;
        const hKey = `${curU}->${curV}`;
        if (visited.has(hKey)) break;
        visited.add(hKey);
        tour.push({ from: curU, to: curV });

        const vList = adj.get(curV);
        if (!vList || vList.length === 0) break;
        const twinIdx = vList.findIndex((e) => e.toKey === curU);
        if (twinIdx === -1) break;
        const nextIdx = (twinIdx + 1) % vList.length;
        curU = curV;
        curV = vList[nextIdx].toKey;
      }

      if (tour.length >= 2) {
        rawTours.push(tour);
      }
    }
  }

  // Compute +-w/2 offset polylines for each half-edge cycle, snipping boundary exits if enabled
  const halfW = Math.max(0.015, offsetWidth / 2);
  const loops = [];

  for (const tour of rawTours) {
    const m = tour.length;
    const cornerOps = new Array(m);
    const snipIndices = [];

    for (let i = 0; i < m; i++) {
      const ePrev = tour[i];
      const eNext = tour[(i + 1) % m];
      const pPrev = nodes.get(ePrev.from);
      const pCur = nodes.get(ePrev.to);
      const pNext = nodes.get(eNext.to);

      const dx1 = pCur.x - pPrev.x;
      const dy1 = pCur.y - pPrev.y;
      const len1 = Math.hypot(dx1, dy1) || 1e-6;
      const ux1 = dx1 / len1;
      const uy1 = dy1 / len1;
      const n1x = uy1;
      const n1y = -ux1;

      const dx2 = pNext.x - pCur.x;
      const dy2 = pNext.y - pCur.y;
      const len2 = Math.hypot(dx2, dy2) || 1e-6;
      const ux2 = dx2 / len2;
      const uy2 = dy2 / len2;
      const n2x = uy2;
      const n2y = -ux2;

      const d = Math.min(halfW, 0.36 * Math.min(len1, len2));

      // Leaf tip: ePrev goes into a degree-1 node and eNext bounces straight back
      if (ePrev.from === eNext.to) {
        if (snipBoundaryEnds && pCur.isPort && !pCur.isHub) {
          const { inPt, outPt } = computeSnipEndpoints(pPrev, pCur, ux1, uy1, n1x, n1y, d);
          cornerOps[i] = { snip: true, inPt, outPt };
          snipIndices.push(i);
          continue;
        }
        cornerOps[i] = {
          snip: false,
          pts: [
            { x: pCur.x + n1x * d, y: pCur.y + n1y * d },
            { x: pCur.x + ux1 * (d * 0.9), y: pCur.y + uy1 * (d * 0.9) },
            { x: pCur.x + n2x * d, y: pCur.y + n2y * d },
          ],
        };
        continue;
      }

      // Straight pass-through (shared edge midpoint or opposite vertex bisector)
      const dot = ux1 * ux2 + uy1 * uy2;
      if (dot > 0.996) {
        const ax = (n1x + n2x) / 2;
        const ay = (n1y + n2y) / 2;
        const al = Math.hypot(ax, ay) || 1;
        cornerOps[i] = {
          snip: false,
          pts: [{ x: pCur.x + (ax / al) * d, y: pCur.y + (ay / al) * d }],
        };
        continue;
      }

      const p1x = pCur.x + n1x * d;
      const p1y = pCur.y + n1y * d;
      const p2x = pCur.x + n2x * d;
      const p2y = pCur.y + n2y * d;

      const cross = ux1 * uy2 - uy1 * ux2;

      if (Math.abs(cross) > 1e-4) {
        const t = ((p2x - p1x) * uy2 - (p2y - p1y) * ux2) / cross;
        const mx = p1x + t * ux1;
        const my = p1y + t * uy1;
        const miterDist = Math.hypot(mx - pCur.x, my - pCur.y);

        if (cross < 0) {
          const maxInner = Math.max(d, 0.45 * Math.min(len1, len2));
          if (miterDist <= maxInner) {
            cornerOps[i] = { snip: false, pts: [{ x: mx, y: my }] };
          } else {
            const bx = mx - pCur.x;
            const by = my - pCur.y;
            const bl = Math.hypot(bx, by) || 1;
            cornerOps[i] = {
              snip: false,
              pts: [{ x: pCur.x + (bx / bl) * maxInner, y: pCur.y + (by / bl) * maxInner }],
            };
          }
          continue;
        }

        if (miterDist <= d * 1.65) {
          cornerOps[i] = { snip: false, pts: [{ x: mx, y: my }] };
          continue;
        }
      }

      // Clean outer bevel
      cornerOps[i] = {
        snip: false,
        pts: [
          { x: p1x, y: p1y },
          { x: p2x, y: p2y },
        ],
      };
    }

    if (snipIndices.length === 0) {
      const pts = [];
      for (let i = 0; i < m; i++) {
        pts.push(...cornerOps[i].pts);
      }
      const cleaned = dedupePolyline(pts, true);
      if (cleaned.length >= 3) {
        loops.push({ points: cleaned, closed: true });
      }
    } else {
      const k = snipIndices.length;
      for (let r = 0; r < k; r++) {
        const startIdx = snipIndices[r];
        const endIdx = snipIndices[(r + 1) % k];
        const pts = [cornerOps[startIdx].outPt];
        let idx = (startIdx + 1) % m;
        while (idx !== endIdx) {
          pts.push(...cornerOps[idx].pts);
          idx = (idx + 1) % m;
        }
        pts.push(cornerOps[endIdx].inPt);
        const cleaned = dedupePolyline(pts, false);
        if (cleaned.length >= 2) {
          loops.push({ points: cleaned, closed: false });
        }
      }
    }
  }

  const openCurveCount = loops.filter((l) => !l.closed).length;
  const closedLoopCount = loops.length - openCurveCount;

  return {
    nodeCount: nodes.size,
    edges,
    loops,
    collisions,
    topology: {
      components,
      cycles,
      isSimplyConnected,
      unbranchedTileCount,
      exitingBranches,
      exteriorExitCount,
      interiorUnmatchedCount,
      snippedEndCount: snipBoundaryEnds ? exitingBranches.length : 0,
      openCurveCount,
      closedLoopCount,
    },
  };
}

/**
 * Draw a polyline or closed loop onto a 2D Canvas context, with optional
 * C1-smooth quadratic Bezier corner rounding controlled by tension in [0, 1].
 */
export function drawCurveLoopCanvas(ctx, points, closed, smooth, tension, worldToScreen) {
  if (!points || points.length < 2) return;
  const sPts = points.map((p) => worldToScreen(p));
  const m = sPts.length;

  ctx.beginPath();

  if (!smooth || tension <= 0.02 || m < 3) {
    ctx.moveTo(sPts[0].x, sPts[0].y);
    for (let i = 1; i < m; i++) {
      ctx.lineTo(sPts[i].x, sPts[i].y);
    }
    if (closed) ctx.closePath();
    ctx.stroke();
    return;
  }

  const f = Math.max(0.05, Math.min(0.5, tension * 0.5));

  if (closed) {
    const startPrev = sPts[m - 1];
    const startCur = sPts[0];
    const p0x = startCur.x + (startPrev.x - startCur.x) * f;
    const p0y = startCur.y + (startPrev.y - startCur.y) * f;
    ctx.moveTo(p0x, p0y);

    for (let i = 0; i < m; i++) {
      const prev = sPts[(i - 1 + m) % m];
      const cur = sPts[i];
      const next = sPts[(i + 1) % m];
      const inX = cur.x + (prev.x - cur.x) * f;
      const inY = cur.y + (prev.y - cur.y) * f;
      const outX = cur.x + (next.x - cur.x) * f;
      const outY = cur.y + (next.y - cur.y) * f;
      ctx.lineTo(inX, inY);
      ctx.quadraticCurveTo(cur.x, cur.y, outX, outY);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(sPts[0].x, sPts[0].y);
    for (let i = 1; i < m - 1; i++) {
      const prev = sPts[i - 1];
      const cur = sPts[i];
      const next = sPts[i + 1];
      const inX = cur.x + (prev.x - cur.x) * f;
      const inY = cur.y + (prev.y - cur.y) * f;
      const outX = cur.x + (next.x - cur.x) * f;
      const outY = cur.y + (next.y - cur.y) * f;
      ctx.lineTo(inX, inY);
      ctx.quadraticCurveTo(cur.x, cur.y, outX, outY);
    }
    ctx.lineTo(sPts[m - 1].x, sPts[m - 1].y);
  }

  ctx.stroke();
}

/**
 * Draw crisp filled directional arrowheads along a polyline/curve in screen space.
 * Supports either:
 * - `mode: 'spaced'` (default): places arrowheads evenly spaced by screen-pixel arc length
 *   so curves remain clean at every zoom level and iteration depth.
 * - `mode: 'segment'`: places one arrowhead at the midpoint of each segment that is at
 *   least `minSegPx` long (ideal for base tiles and Phase 2 rule previews).
 */
export function drawCurveArrowsCanvas(ctx, points, closed, worldToScreen, opts = {}) {
  if (!points || points.length < 2) return;
  const sPts = points.map((p) => worldToScreen(p));
  const m = sPts.length;
  const color = opts.color || '#6D28D9';
  const arrowSize = opts.size ?? 5.5;
  const mode = opts.mode || 'spaced';
  const spacingPx = opts.spacingPx ?? 56;
  const minSegPx = opts.minSegPx ?? 14;
  const maxArrows = opts.maxArrows ?? 320;

  const drawHead = (x, y, ux, uy) => {
    const px = -uy;
    const py = ux;
    const tipX = x + ux * (arrowSize * 0.65);
    const tipY = y + uy * (arrowSize * 0.65);
    const baseX = x - ux * (arrowSize * 0.55);
    const baseY = y - uy * (arrowSize * 0.55);
    const wing = arrowSize * 0.56;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(baseX + px * wing, baseY + py * wing);
    ctx.lineTo(baseX - px * wing, baseY - py * wing);
    ctx.closePath();
    ctx.fill();
  };

  ctx.save();
  ctx.fillStyle = color;

  const segCount = closed ? m : m - 1;
  let drawn = 0;

  if (mode === 'segment') {
    for (let i = 0; i < segCount && drawn < maxArrows; i++) {
      const a = sPts[i];
      const b = sPts[(i + 1) % m];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < minSegPx) continue;
      drawHead((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, dx / len, dy / len);
      drawn++;
    }
  } else {
    let totalLen = 0;
    for (let i = 0; i < segCount; i++) {
      const a = sPts[i];
      const b = sPts[(i + 1) % m];
      totalLen += Math.hypot(b.x - a.x, b.y - a.y);
    }
    if (totalLen >= minSegPx) {
      const effSpacing = Math.max(spacingPx, totalLen / maxArrows);
      let nextDist = Math.min(effSpacing * 0.5, totalLen * 0.5);
      let accum = 0;
      for (let i = 0; i < segCount && drawn < maxArrows; i++) {
        const a = sPts[i];
        const b = sPts[(i + 1) % m];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 1e-3) continue;
        const ux = dx / len;
        const uy = dy / len;
        while (nextDist <= accum + len && drawn < maxArrows) {
          const t = (nextDist - accum) / len;
          drawHead(a.x + dx * t, a.y + dy * t, ux, uy);
          drawn++;
          nextDist += effSpacing;
        }
        accum += len;
      }
    }
  }

  ctx.restore();
}

/**
 * Convert a polyline or closed loop into an SVG path `d` string (Y-flipped for SVG).
 */
export function curveLoopToSvgPath(points, closed, smooth, tension, mapPt) {
  if (!points || points.length < 2) return '';
  const sPts = points.map(mapPt);
  const m = sPts.length;
  const fmt = (v) => v.toFixed(2);

  if (!smooth || tension <= 0.02 || m < 3) {
    let d = `M ${fmt(sPts[0].x)} ${fmt(sPts[0].y)}`;
    for (let i = 1; i < m; i++) {
      d += ` L ${fmt(sPts[i].x)} ${fmt(sPts[i].y)}`;
    }
    if (closed) d += ' Z';
    return d;
  }

  const f = Math.max(0.05, Math.min(0.5, tension * 0.5));
  let d = '';

  if (closed) {
    const startPrev = sPts[m - 1];
    const startCur = sPts[0];
    const p0x = startCur.x + (startPrev.x - startCur.x) * f;
    const p0y = startCur.y + (startPrev.y - startCur.y) * f;
    d = `M ${fmt(p0x)} ${fmt(p0y)}`;

    for (let i = 0; i < m; i++) {
      const prev = sPts[(i - 1 + m) % m];
      const cur = sPts[i];
      const next = sPts[(i + 1) % m];
      const inX = cur.x + (prev.x - cur.x) * f;
      const inY = cur.y + (prev.y - cur.y) * f;
      const outX = cur.x + (next.x - cur.x) * f;
      const outY = cur.y + (next.y - cur.y) * f;
      d += ` L ${fmt(inX)} ${fmt(inY)} Q ${fmt(cur.x)} ${fmt(cur.y)} ${fmt(outX)} ${fmt(outY)}`;
    }
    d += ' Z';
  } else {
    d = `M ${fmt(sPts[0].x)} ${fmt(sPts[0].y)}`;
    for (let i = 1; i < m - 1; i++) {
      const prev = sPts[i - 1];
      const cur = sPts[i];
      const next = sPts[i + 1];
      const inX = cur.x + (prev.x - cur.x) * f;
      const inY = cur.y + (prev.y - cur.y) * f;
      const outX = cur.x + (next.x - cur.x) * f;
      const outY = cur.y + (next.y - cur.y) * f;
      d += ` L ${fmt(inX)} ${fmt(inY)} Q ${fmt(cur.x)} ${fmt(cur.y)} ${fmt(outX)} ${fmt(outY)}`;
    }
    d += ` L ${fmt(sPts[m - 1].x)} ${fmt(sPts[m - 1].y)}`;
  }

  return d;
}
