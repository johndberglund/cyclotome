/**
 * Planar Tree-Branch Offset Contour Tracer ("Shrubbery" Engine)
 *
 * 1. Builds an embedded planar graph from all expanded tiles' tree ports.
 * 2. Detects vertex collisions (shared tile vertices with >2 incident branches
 *    or non-opposite acute branch crossings).
 * 3. Performs half-edge Euler tour traversal around each tree component to emit
 *    exact +-w/2 offset contours (midpoint edge offsets & perpendicular vertex
 *    bisector offsets) stitched seamlessly into closed space-filling loops.
 * 4. Provides C1-smooth quadratic Bezier spline rendering for Canvas and SVG.
 */

import { distCart } from '../math/cyclotomic.js';
import {
  getTileCenterCartesian,
  getTilePortCartesian,
  instanceToWorld,
} from './substitution.js';

/**
 * Trace tree branches and offset contours across all expanded tile instances.
 */
export function buildTreeAndContours(instances, n, offsetWidth = 0.14) {
  const MERGE_EPS = 0.012;
  const MERGE_EPS_SQ = MERGE_EPS * MERGE_EPS;
  const nodes = new Map(); // id -> { key, x, y, neighbors: Set<key>, isTileVertex: boolean, portTypes: Set<string>, tileUids: Set<string> }
  const buckets = new Map(); // "gx,gy" -> Array<node>
  const edges = []; // { aKey, bKey, a, b, tileUid, tileId }
  const edgeSet = new Set();
  let nextNodeId = 1;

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
      isTileVertex: false,
      portTypes: new Set(),
      tileUids: new Set(),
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
    if (!tile || !tile.tree || !tile.tree.ports || tile.tree.ports.length === 0) continue;

    const localCenter = getTileCenterCartesian(tile, n);
    const worldCenter = instanceToWorld(inst, localCenter);
    const hubNode = getOrCreateNode(worldCenter);
    hubNode.tileUids.add(inst.uid);

    for (const port of tile.tree.ports) {
      const localPort = getTilePortCartesian(tile, port, n);
      const worldPort = instanceToWorld(inst, localPort);
      const portNode = getOrCreateNode(worldPort);
      portNode.portTypes.add(port.type);
      portNode.tileUids.add(inst.uid);
      if (port.type === 'vertex') {
        portNode.isTileVertex = true;
      }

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
  const adj = new Map(); // key -> Array<{ toKey, angle, len }>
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

  // Traverse all directed half-edges to extract closed contour loops.
  // We offset to the RIGHT bank of each directed edge (n = (uy, -ux) in math Y-up).
  // To hug the right bank around a vertex without crossing any spoke, pick the NEXT
  // outgoing edge CCW from the reverse/twin edge (twinIdx + 1).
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

      while (guard < 200000) {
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

  // Compute +-w/2 offset polylines for each half-edge cycle
  const halfW = Math.max(0.015, offsetWidth / 2);
  const loops = [];

  for (const tour of rawTours) {
    const pts = [];
    const m = tour.length;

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
      // Right-hand normal in Y-up standard math coords: (uy, -ux)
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

      // Leaf tip: ePrev goes into a degree-1 leaf and eNext bounces right back
      if (ePrev.from === eNext.to) {
        pts.push({ x: pCur.x + n1x * d, y: pCur.y + n1y * d });
        pts.push({ x: pCur.x + ux1 * (d * 0.9), y: pCur.y + uy1 * (d * 0.9) });
        pts.push({ x: pCur.x + n2x * d, y: pCur.y + n2y * d });
        continue;
      }

      // Straight pass-through (shared edge midpoint or opposite vertex bisector)
      const dot = ux1 * ux2 + uy1 * uy2;
      if (dot > 0.996) {
        const ax = (n1x + n2x) / 2;
        const ay = (n1y + n2y) / 2;
        const al = Math.hypot(ax, ay) || 1;
        pts.push({ x: pCur.x + (ax / al) * d, y: pCur.y + (ay / al) * d });
        continue;
      }

      const p1x = pCur.x + n1x * d;
      const p1y = pCur.y + n1y * d;
      const p2x = pCur.x + n2x * d;
      const p2y = pCur.y + n2y * d;

      // cross < 0 is an INNER/concave right turn (inside the wedge between two adjacent spokes).
      // cross > 0 is an OUTER/convex left turn (wrapping around the outside of a bend).
      const cross = ux1 * uy2 - uy1 * ux2;

      if (Math.abs(cross) > 1e-4) {
        const t = ((p2x - p1x) * uy2 - (p2y - p1y) * ux2) / cross;
        const mx = p1x + t * ux1;
        const my = p1y + t * uy1;
        const miterDist = Math.hypot(mx - pCur.x, my - pCur.y);

        if (cross < 0) {
          // Inner wedge corner: NEVER push crossed (p1, p2); clamp along the inner bisector instead
          const maxInner = Math.max(d, 0.45 * Math.min(len1, len2));
          if (miterDist <= maxInner) {
            pts.push({ x: mx, y: my });
          } else {
            const bx = mx - pCur.x;
            const by = my - pCur.y;
            const bl = Math.hypot(bx, by) || 1;
            pts.push({ x: pCur.x + (bx / bl) * maxInner, y: pCur.y + (by / bl) * maxInner });
          }
          continue;
        }

        // Outer convex corner: allow clean miter up to 1.65*d, otherwise bevel smoothly outside
        if (miterDist <= d * 1.65) {
          pts.push({ x: mx, y: my });
          continue;
        }
      }

      // Clean outer bevel
      pts.push({ x: p1x, y: p1y });
      pts.push({ x: p2x, y: p2y });
    }

    // Deduplicate ultra-close consecutive points
    const cleaned = [];
    for (const p of pts) {
      if (cleaned.length === 0 || distCart(cleaned[cleaned.length - 1], p) > 1e-4) {
        cleaned.push(p);
      }
    }
    if (cleaned.length >= 3 && distCart(cleaned[0], cleaned[cleaned.length - 1]) < 1e-4) {
      cleaned.pop();
    }

    if (cleaned.length >= 3) {
      loops.push({ points: cleaned, closed: true });
    }
  }

  return {
    nodeCount: nodes.size,
    edges,
    loops,
    collisions,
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
