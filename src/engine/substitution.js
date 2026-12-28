/**
 * Substitution Tiling Expander, Overlap Analyzer & Directed Path Stitcher
 *
 * Operates on TileDef collections, SubRule mappings, and Seed Patches using
 * the project's constant inflation factor lambda.
 */

import {
  computeNGonPacking,
  cycAdd,
  cycAverage,
  cycClone,
  cycIsReal,
  cycMul,
  cycReflectX,
  cycRotate,
  cycSub,
  cycToCartesian,
  cycUnit,
  cycZero,
  distCart,
  distToSegmentCart,
  mod,
  pointInPolygonCart,
  polygonCentroidCart,
  transformCartesianPoint,
  transformCycPoint,
} from '../math/cyclotomic.js';

export const MAX_EXPANDED_TILES = 25000;

/**
 * Compute Cartesian vertices for a base tile definition.
 */
export function getTileBaseCartesian(tile, n) {
  return (tile.vertices || []).map((v) => cycToCartesian(v, n));
}

/**
 * Return normalized fractional edge parameter t in (0, 1) for an edge port (defaults to 0.5 midpoint).
 */
export function getTilePortT(port) {
  if (!port || typeof port.t !== 'number' || !Number.isFinite(port.t)) return 0.5;
  return Math.max(0.001, Math.min(0.999, port.t));
}

/**
 * Resolve a tree port (vertex or edge position at fraction t, default 0.5 midpoint)
 * in base-tile Cartesian coordinates.
 */
export function getTilePortCartesian(tile, port, n) {
  const verts = getTileBaseCartesian(tile, n);
  if (!verts.length) return { x: 0, y: 0 };
  if (port.type === 'vertex') {
    const idx = ((port.index % verts.length) + verts.length) % verts.length;
    return verts[idx];
  }
  const i0 = ((port.index % verts.length) + verts.length) % verts.length;
  const i1 = (i0 + 1) % verts.length;
  const t = getTilePortT(port);
  return {
    x: verts[i0].x + (verts[i1].x - verts[i0].x) * t,
    y: verts[i0].y + (verts[i1].y - verts[i0].y) * t,
  };
}

/**
 * Compute the center hub of a tile in base-tile Cartesian coordinates.
 */
export function getTileCenterCartesian(tile, n) {
  if (tile.tree && tile.tree.center) {
    return cycToCartesian(tile.tree.center, n);
  }
  return polygonCentroidCart(getTileBaseCartesian(tile, n));
}

/**
 * Compute the enlarged target polygon vertices for a parent tile under global inflation.
 */
export function getEnlargedTargetCartesian(tile, inflation, n) {
  const base = tile.vertices || [];
  if (inflation && inflation.cyc) {
    return base.map((v) => cycToCartesian(cycMul(v, inflation.cyc, n), n));
  }
  const scale = inflation?.scale || 2;
  const angleRad = inflation?.angleRad || 0;
  return base.map((v) =>
    transformCartesianPoint(cycToCartesian(v, n), { x: 0, y: 0 }, scale, angleRad, false)
  );
}

/**
 * Compute world Cartesian vertices for a single TilePlacement at scale=1.
 */
export function getPlacementCartesian(placement, tileMap, n) {
  const tile = tileMap.get(placement.tileId);
  if (!tile) return [];
  return (tile.vertices || []).map((v) =>
    cycToCartesian(transformCycPoint(v, placement, n), n)
  );
}

/**
 * Compute exact CycPoint vertices for a single TilePlacement.
 */
export function getPlacementCycVertices(placement, tileMap, n) {
  const tile = tileMap.get(placement.tileId);
  if (!tile) return [];
  return (tile.vertices || []).map((v) => transformCycPoint(v, placement, n));
}

/**
 * Test whether two simple polygons have a genuine interior overlap (not merely touching at an edge or vertex).
 */
function polygonsInteriorOverlap(polyA, polyB) {
  const mA = polyA.length;
  const mB = polyB.length;
  if (mA < 3 || mB < 3) return false;
  const EPS = 1e-3;

  // Fast AABB reject
  let minXA = Infinity, maxXA = -Infinity, minYA = Infinity, maxYA = -Infinity;
  for (const p of polyA) {
    if (p.x < minXA) minXA = p.x;
    if (p.x > maxXA) maxXA = p.x;
    if (p.y < minYA) minYA = p.y;
    if (p.y > maxYA) maxYA = p.y;
  }
  let minXB = Infinity, maxXB = -Infinity, minYB = Infinity, maxYB = -Infinity;
  for (const p of polyB) {
    if (p.x < minXB) minXB = p.x;
    if (p.x > maxXB) maxXB = p.x;
    if (p.y < minYB) minYB = p.y;
    if (p.y > maxYB) maxYB = p.y;
  }
  if (maxXA < minXB - EPS || maxXB < minXA - EPS || maxYA < minYB - EPS || maxYB < minYA - EPS) {
    return false;
  }

  const strictlyInside = (pt, poly) => {
    let winding = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      if (distToSegmentCart(pt, a, b) <= EPS) {
        return false;
      }
      const ax = a.x - pt.x;
      const ay = a.y - pt.y;
      const bx = b.x - pt.x;
      const by = b.y - pt.y;
      winding += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
    }
    return Math.abs(winding) > Math.PI;
  };

  // 1. Any edge of A properly crosses any edge of B
  for (let i = 0; i < mA; i++) {
    const a1 = polyA[i];
    const a2 = polyA[(i + 1) % mA];
    for (let j = 0; j < mB; j++) {
      if (segmentsProperlyCross(a1, a2, polyB[j], polyB[(j + 1) % mB])) {
        return true;
      }
    }
  }

  // 2. Any vertex, edge midpoint, or centroid of A strictly inside B (or vice versa)
  const samplePts = (poly) => {
    const pts = [polygonCentroidCart(poly)];
    for (let i = 0; i < poly.length; i++) {
      const p0 = poly[i];
      const p1 = poly[(i + 1) % poly.length];
      pts.push(p0);
      pts.push({ x: (p0.x + p1.x) * 0.5, y: (p0.y + p1.y) * 0.5 });
    }
    return pts;
  };

  for (const p of samplePts(polyA)) {
    if (strictlyInside(p, polyB)) return true;
  }
  for (const p of samplePts(polyB)) {
    if (strictlyInside(p, polyA)) return true;
  }

  // 3. Exact coincident polygon footprints
  if (mA === mB && footprintsMatchVerts(polyA, polyB, EPS)) {
    return true;
  }

  return false;
}

/**
 * Bijective unordered vertex-set match between two polygons within tolerance eps.
 */
function footprintsMatchVerts(vertsA, vertsB, eps = 1.5e-3) {
  const m = vertsA.length;
  if (m !== vertsB.length || m === 0) return false;
  const used = new Uint8Array(m);
  for (let i = 0; i < m; i++) {
    const a = vertsA[i];
    let found = -1;
    for (let j = 0; j < m; j++) {
      if (used[j]) continue;
      if (Math.abs(a.x - vertsB[j].x) <= eps && Math.abs(a.y - vertsB[j].y) <= eps) {
        if (distCart(a, vertsB[j]) <= eps) {
          found = j;
          break;
        }
      }
    }
    if (found < 0) return false;
    used[found] = 1;
  }
  return true;
}

/**
 * Analyze border overhangs and intra-rule internal overlaps for a substitution rule
 * against its enlarged target outline.
 * Returns indices of placements crossing the boundary, placements colliding internally,
 * and grouped edge overlap patterns.
 */
export function analyzeRuleOverlaps(parentTile, rule, tileMap, inflation, n) {
  const targetPoly = parentTile ? getEnlargedTargetCartesian(parentTile, inflation, n) : [];
  if (!rule || !rule.placements) {
    return {
      overlappingUids: new Set(),
      internalOverlapUids: new Set(),
      edgePatterns: [],
      targetPoly,
    };
  }

  const overlappingUids = new Set();
  const internalOverlapUids = new Set();
  const EPS = 1e-4;

  const polyList = rule.placements.map((pl) => ({
    uid: pl.uid,
    tileId: pl.tileId,
    poly: getPlacementCartesian(pl, tileMap, n),
  }));

  // 1. Target-outline border crossings / overhangs
  if (targetPoly.length >= 3) {
    for (const item of polyList) {
      const poly = item.poly;
      if (poly.length === 0) continue;
      let hasOutside = false;
      let hasInside = false;
      for (const v of poly) {
        let onEdge = false;
        for (let e = 0; e < targetPoly.length; e++) {
          const a = targetPoly[e];
          const b = targetPoly[(e + 1) % targetPoly.length];
          if (distToSegmentCart(v, a, b) < EPS) {
            onEdge = true;
            break;
          }
        }
        if (onEdge) continue;
        if (pointInPolygonCart(v, targetPoly)) hasInside = true;
        else hasOutside = true;
      }
      if (hasOutside && hasInside) {
        overlappingUids.add(item.uid);
      } else if (hasOutside) {
        const c = polygonCentroidCart(poly);
        if (pointInPolygonCart(c, targetPoly)) overlappingUids.add(item.uid);
      }
    }
  }

  // 2. Intra-rule internal tile-on-tile collisions (always an error, even in Overhang Mode)
  for (let i = 0; i < polyList.length; i++) {
    if (polyList[i].poly.length < 3) continue;
    for (let j = i + 1; j < polyList.length; j++) {
      if (polyList[j].poly.length < 3) continue;
      if (polygonsInteriorOverlap(polyList[i].poly, polyList[j].poly)) {
        internalOverlapUids.add(polyList[i].uid);
        internalOverlapUids.add(polyList[j].uid);
      }
    }
  }

  // 3. Group target edge lengths & count border-touching placements along each edge
  const edgePatterns = [];
  if (targetPoly.length >= 3) {
    for (let e = 0; e < targetPoly.length; e++) {
      const a = targetPoly[e];
      const b = targetPoly[(e + 1) % targetPoly.length];
      const len = distCart(a, b);
      const touching = [];
      for (const item of polyList) {
        const touches = item.poly.some((v) => distToSegmentCart(v, a, b) < 1e-3);
        if (touches) touching.push(item.tileId);
      }
      edgePatterns.push({
        edgeIndex: e,
        length: len,
        touchingCount: touching.length,
        signature: touching.join('-'),
      });
    }
  }

  return { overlappingUids, internalOverlapUids, edgePatterns, targetPoly };
}

/**
 * Compute world Cartesian vertices for an expansion instance using exact cyclotomic
 * coordinates whenever available, falling back to Cartesian similarity transform.
 */
function computeInstanceWorldVerts(inst, tile, baseVertsMap, n) {
  if (!tile) return [];
  if (inst.exactCyc && inst.originCyc && inst.rotSteps !== null) {
    return (tile.vertices || []).map((v) => {
      const oriented = cycRotate(inst.reflected ? cycReflectX(v, n) : v, inst.rotSteps, n);
      const scaled = inst.hasUnitScale ? oriented : cycMul(oriented, inst.scaleCyc, n);
      return cycToCartesian(cycAdd(inst.originCyc, scaled, n), n);
    });
  }
  let baseVerts = baseVertsMap.get(tile.id);
  if (!baseVerts) {
    baseVerts = getTileBaseCartesian(tile, n);
    baseVertsMap.set(tile.id, baseVerts);
  }
  return baseVerts.map((v) =>
    transformCartesianPoint(v, inst.origin, inst.scale, inst.angleRad, inst.reflected)
  );
}

/**
 * Check whether two instances sharing the exact same polygon footprint agree on tile type,
 * world-space tree ports, and directed path geometry. Returns a conflict descriptor or null.
 */
function checkMergedInstanceConflict(kept, dup, tileMap, n, depthLevel, centroid) {
  const keptTile = tileMap.get(kept.tileId);
  const dupTile = tileMap.get(dup.tileId);
  const keptName = keptTile?.name || kept.tileId;
  const dupName = dupTile?.name || dup.tileId;

  if (kept.tileId !== dup.tileId) {
    return {
      centroid,
      x: centroid.x,
      y: centroid.y,
      tileId: kept.tileId,
      tileName: keptName,
      otherTileId: dup.tileId,
      otherTileName: dupName,
      depth: depthLevel,
      kind: 'tile-type',
      message: `${keptName} vs ${dupName} placed on the same footprint (level ${depthLevel})`,
    };
  }

  const tile = keptTile;
  if (!tile) return null;

  const PORT_EPS = 2.5e-3;

  // Check tree ports compatibility (unordered world port set + hub center)
  const ports = tile.tree?.ports || [];
  if (ports.length > 0) {
    const localPorts = ports.map((p) => getTilePortCartesian(tile, p, n));
    const worldPortsA = localPorts.map((lp) => instanceToWorld(kept, lp));
    const worldPortsB = localPorts.map((lp) => instanceToWorld(dup, lp));
    const localCenter = getTileCenterCartesian(tile, n);
    const centerA = instanceToWorld(kept, localCenter);
    const centerB = instanceToWorld(dup, localCenter);

    if (
      !footprintsMatchVerts(worldPortsA, worldPortsB, PORT_EPS) ||
      distCart(centerA, centerB) > PORT_EPS
    ) {
      return {
        centroid,
        x: centroid.x,
        y: centroid.y,
        tileId: kept.tileId,
        tileName: keptName,
        otherTileId: dup.tileId,
        otherTileName: dupName,
        depth: depthLevel,
        kind: 'tree-ports',
        message: `${keptName} merged with mismatched tree ports (level ${depthLevel})`,
      };
    }
  }

  // Check directed tile path compatibility (if paths are defined on this tile)
  const paths = (tile.paths || []).filter((p) => (p.points || []).length > 0);
  if (paths.length > 0) {
    const mapPathPts = (inst) => {
      const list = inst.reversePath ? paths.slice().reverse() : paths;
      const out = [];
      for (const p of list) {
        const pts = (p.points || []).map((cp) => instanceToWorld(inst, cycToCartesian(cp, n)));
        if (inst.reversePath) pts.reverse();
        out.push(...pts);
      }
      return out;
    };
    const ptsA = mapPathPts(kept);
    const ptsB = mapPathPts(dup);
    let same = ptsA.length === ptsB.length;
    if (same) {
      for (let i = 0; i < ptsA.length; i++) {
        if (distCart(ptsA[i], ptsB[i]) > PORT_EPS) {
          same = false;
          break;
        }
      }
    }
    if (!same) {
      return {
        centroid,
        x: centroid.x,
        y: centroid.y,
        tileId: kept.tileId,
        tileName: keptName,
        otherTileId: dup.tileId,
        otherTileName: dupName,
        depth: depthLevel,
        kind: 'tile-path',
        message: `${keptName} merged with conflicting tile path direction/geometry (level ${depthLevel})`,
      };
    }
  }

  return null;
}

/**
 * Spatial footprint deduplicator for a single expansion level.
 * Uses a 0.25-unit centroid grid probing the 3x3 cell neighborhood so footprints right on a
 * cell boundary never miss each other, then verifies exact unordered vertex coincidence.
 */
function createLevelDeduplicator(tileMap, baseVertsMap, n, depthLevel) {
  const CELL = 0.25;
  const EPS = 1.5e-3;
  const grid = new Map();
  const kept = [];
  const conflicts = [];
  const conflictSeen = new Set();
  let mergedCount = 0;

  const cellKey = (gx, gy) => `${gx},${gy}`;

  return {
    add(inst) {
      const tile = tileMap.get(inst.tileId);
      const verts = computeInstanceWorldVerts(inst, tile, baseVertsMap, n);
      const centroid =
        verts.length > 0
          ? polygonCentroidCart(verts)
          : { x: inst.origin?.x || 0, y: inst.origin?.y || 0 };
      const gx = Math.floor(centroid.x / CELL);
      const gy = Math.floor(centroid.y / CELL);

      // Probe 3x3 neighboring centroid cells for an existing coincident footprint
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const bucket = grid.get(cellKey(gx + dx, gy + dy));
          if (!bucket) continue;
          for (const entry of bucket) {
            if (entry.verts.length !== verts.length) continue;
            if (
              Math.abs(entry.centroid.x - centroid.x) > EPS ||
              Math.abs(entry.centroid.y - centroid.y) > EPS
            ) {
              continue;
            }
            const match =
              verts.length > 0
                ? footprintsMatchVerts(entry.verts, verts, EPS)
                : distCart(entry.centroid, centroid) <= EPS;
            if (match) {
              mergedCount++;
              const conflict = checkMergedInstanceConflict(
                entry.inst,
                inst,
                tileMap,
                n,
                depthLevel,
                entry.centroid
              );
              if (conflict) {
                const ck = `${conflict.kind}:${Math.round(entry.centroid.x * 100)},${Math.round(entry.centroid.y * 100)}:${depthLevel}`;
                if (!conflictSeen.has(ck)) {
                  conflictSeen.add(ck);
                  conflicts.push(conflict);
                }
              }
              return false;
            }
          }
        }
      }

      const key = cellKey(gx, gy);
      let bucket = grid.get(key);
      if (!bucket) {
        bucket = [];
        grid.set(key, bucket);
      }
      bucket.push({ inst, verts, centroid });
      kept.push(inst);
      return true;
    },
    getKept: () => kept,
    getMergedCount: () => mergedCount,
    getConflicts: () => conflicts,
    getUniqueCount: () => kept.length,
  };
}

/**
 * Recursive Substitution Engine
 *
 * Each expanded instance is stored with a 2D similarity transform in Cartesian
 * space (origin, scale, angleRad, reflected) plus exact cyclotomic level-0 origin
 * when depth === 0. Because substitution scales down by 1/lambda per iteration
 * (or scales up by lambda^k so base tiles remain unit size), we keep base tiles
 * at unit size by scaling parent positions by lambda at each step!
 *
 * When `options.deduplicate` is true (Overhang Mode), coincident polygon footprints
 * spawned by neighboring parents are merged at the end of EVERY iteration step
 * before the next inflation level runs, and asymmetric tree-port / tile-type
 * disagreements are recorded in `mergeStats.conflicts`.
 */
export function expandSubstitutions(
  seedPlacements,
  tiles,
  rules,
  inflation,
  depth,
  n,
  options = {}
) {
  const deduplicate = !!options.deduplicate;
  const tileMap = new Map(tiles.map((t) => [t.id, t]));
  const baseVertsMap = new Map();
  const stepAngle = Math.PI / n;
  const lambdaCyc = inflation?.cyc || null;
  const lambdaIsReal = lambdaCyc ? cycIsReal(lambdaCyc, n) : Math.abs(inflation?.angleRad || 0) < 1e-10;
  const lambdaCart = lambdaCyc ? cycToCartesian(lambdaCyc, n) : null;
  const lambdaScale = lambdaCart ? Math.hypot(lambdaCart.x, lambdaCart.y) : inflation?.scale || 2;
  const lambdaAngle = lambdaCart ? Math.atan2(lambdaCart.y, lambdaCart.x) : inflation?.angleRad || 0;
  const unitOneCyc = cycUnit(0, n);

  const mergeStats = {
    enabled: deduplicate,
    totalMerged: 0,
    perLevelMerged: [],
    conflicts: [],
  };

  let current = seedPlacements.map((pl, idx) => {
    const originCyc = pl.origin ? cycClone(pl.origin, n) : cycZero(n);
    const rotSteps = mod(Math.round(pl.rotation || 0), 2 * n);
    const origCart = cycToCartesian(originCyc, n);
    return {
      uid: pl.uid || `seed_${idx}`,
      tileId: pl.tileId,
      origin: origCart,
      originCyc,
      scale: 1,
      scaleCyc: unitOneCyc,
      hasUnitScale: true,
      rotSteps,
      angleRad: rotSteps * stepAngle,
      reflected: !!pl.reflected,
      reversePath: !!pl.reversePath,
      exactCyc: !!lambdaCyc,
      depth: 0,
    };
  });

  // Deduplicate seed patch itself if Overhang Mode is active
  if (deduplicate && current.length > 1) {
    const seedDeduper = createLevelDeduplicator(tileMap, baseVertsMap, n, 0);
    for (const inst of current) {
      seedDeduper.add(inst);
    }
    const seedMerged = seedDeduper.getMergedCount();
    if (seedMerged > 0) {
      mergeStats.totalMerged += seedMerged;
      mergeStats.perLevelMerged.push({ depth: 0, merged: seedMerged });
      mergeStats.conflicts.push(...seedDeduper.getConflicts());
      current = seedDeduper.getKept();
    }
  }

  const isCycSafeForMul = (pt) => {
    if (!pt) return false;
    if ((pt.denom || 1) > 1e7) return false;
    for (let i = 0; i < pt.coeffs.length; i++) {
      if (Math.abs(pt.coeffs[i] || 0) > 1e7) return false;
    }
    return true;
  };
  const lambdaCycSafe = isCycSafeForMul(lambdaCyc);

  let capped = false;
  let reachedDepth = 0;
  const targetDepth = Math.max(0, Math.min(20, Math.round(depth || 0)));

  for (let iter = 0; iter < targetDepth; iter++) {
    // In standard edge-to-edge mode, pre-check projected tile count before allocating
    if (!deduplicate) {
      let projectedCount = 0;
      for (const inst of current) {
        const rule = rules[inst.tileId];
        projectedCount += rule && rule.placements ? rule.placements.length : 0;
        if (projectedCount > MAX_EXPANDED_TILES) {
          capped = true;
          break;
        }
      }
      if (capped) break;
    }

    const next = [];
    const deduper = deduplicate
      ? createLevelDeduplicator(tileMap, baseVertsMap, n, iter + 1)
      : null;
    const MAX_RAW_SPAWNS = MAX_EXPANDED_TILES * 4;
    let rawSpawned = 0;
    let levelCapped = false;

    const pushChild = (childInst) => {
      rawSpawned++;
      if (deduper) {
        deduper.add(childInst);
        if (deduper.getUniqueCount() > MAX_EXPANDED_TILES || rawSpawned > MAX_RAW_SPAWNS) {
          levelCapped = true;
        }
      } else {
        next.push(childInst);
      }
    };

    for (const inst of current) {
      if (levelCapped) break;
      const rule = rules[inst.tileId];
      if (!rule || !rule.placements || rule.placements.length === 0) {
        // Empty substitution rule drops this tile from the next iteration
        continue;
      }

      // Exact cyclotomic propagation stays bit-for-bit exact in Q(zeta_{2n}) at every level
      // whenever lambda is an exact CycPoint (and real, or tile is unreflected) within safe int range.
      const canUseExactCyc = !!(
        lambdaCycSafe &&
        inst.exactCyc &&
        (lambdaIsReal || !inst.reflected) &&
        isCycSafeForMul(inst.originCyc) &&
        isCycSafeForMul(inst.scaleCyc)
      );

      // Respect path reversal ordering: if parent is reversed, traverse children in reverse!
      const orderedChildren = inst.reversePath
        ? rule.placements.slice().reverse()
        : rule.placements;

      if (canUseExactCyc) {
        const parentOriginScaledCyc = cycMul(inst.originCyc, lambdaCyc, n);

        for (let cIdx = 0; cIdx < orderedChildren.length; cIdx++) {
          if (levelCapped) break;
          const ch = orderedChildren[cIdx];
          const chOrigCyc = ch.origin ? cycClone(ch.origin, n) : cycZero(n);
          const orientedCyc = cycRotate(
            inst.reflected ? cycReflectX(chOrigCyc, n) : chOrigCyc,
            inst.rotSteps,
            n
          );
          const scaledChildOffsetCyc = inst.hasUnitScale
            ? orientedCyc
            : cycMul(orientedCyc, inst.scaleCyc, n);
          const childOriginCyc = cycAdd(parentOriginScaledCyc, scaledChildOffsetCyc, n);
          const chRotSteps = Math.round(ch.rotation || 0);
          const childRotSteps = mod(
            inst.reflected ? inst.rotSteps - chRotSteps : inst.rotSteps + chRotSteps,
            2 * n
          );
          const childReflected = inst.reflected !== !!ch.reflected;
          const childReverse = inst.reversePath !== !!ch.reversePath;

          pushChild({
            uid: `${inst.uid}_${cIdx}`,
            tileId: ch.tileId,
            origin: cycToCartesian(childOriginCyc, n),
            originCyc: childOriginCyc,
            scale: inst.scale,
            scaleCyc: inst.scaleCyc,
            hasUnitScale: inst.hasUnitScale,
            rotSteps: childRotSteps,
            angleRad: childRotSteps * stepAngle,
            reflected: childReflected,
            reversePath: childReverse,
            exactCyc: true,
            depth: iter + 1,
          });
        }
      } else {
        // Fallback Cartesian similarity expansion (when lambda is non-cyclotomic float)
        const parentOriginScaled = transformCartesianPoint(
          inst.origin,
          { x: 0, y: 0 },
          lambdaScale,
          lambdaAngle,
          false
        );

        // For reflected parents under a rotated inflation lambda = r*e^(i*phi),
        // lambda * e^(i*theta) * conj(z) = e^(i*(theta + 2*phi)) * conj(lambda * z).
        const parentEffAngle = inst.reflected ? inst.angleRad + 2 * lambdaAngle : inst.angleRad;

        for (let cIdx = 0; cIdx < orderedChildren.length; cIdx++) {
          if (levelCapped) break;
          const ch = orderedChildren[cIdx];
          const chLocalOrigin = cycToCartesian(ch.origin, n);
          const childWorldOrigin = transformCartesianPoint(
            chLocalOrigin,
            parentOriginScaled,
            inst.scale,
            parentEffAngle,
            inst.reflected
          );
          const chRotRad = (ch.rotation || 0) * stepAngle;
          const childAngle = inst.reflected
            ? parentEffAngle - chRotRad
            : parentEffAngle + chRotRad;
          const childReflected = inst.reflected !== !!ch.reflected;
          const childReverse = inst.reversePath !== !!ch.reversePath;

          pushChild({
            uid: `${inst.uid}_${cIdx}`,
            tileId: ch.tileId,
            origin: childWorldOrigin,
            originCyc: null,
            scale: inst.scale,
            scaleCyc: null,
            hasUnitScale: inst.hasUnitScale,
            rotSteps: null,
            angleRad: childAngle,
            reflected: childReflected,
            reversePath: childReverse,
            exactCyc: false,
            depth: iter + 1,
          });
        }
      }
    }

    if (levelCapped) {
      capped = true;
      break;
    }

    if (deduper) {
      const lvMerged = deduper.getMergedCount();
      mergeStats.totalMerged += lvMerged;
      mergeStats.perLevelMerged.push({ depth: iter + 1, merged: lvMerged });
      mergeStats.conflicts.push(...deduper.getConflicts());
      current = deduper.getKept();
    } else {
      current = next;
    }
    reachedDepth = iter + 1;
  }

  // Precompute world vertices (directly from exact cyclotomic points whenever available)
  const expanded = current.map((inst) => {
    const tile = tileMap.get(inst.tileId);
    const worldVerts = computeInstanceWorldVerts(inst, tile, baseVertsMap, n);
    return {
      ...inst,
      tile,
      vertices: worldVerts,
    };
  });

  return { instances: expanded, capped, reachedDepth, mergeStats };
}

/**
 * Transform a base-tile point into an expanded instance's world Cartesian space.
 */
export function instanceToWorld(inst, localCart) {
  return transformCartesianPoint(
    localCart,
    inst.origin,
    inst.scale,
    inst.angleRad,
    inst.reflected
  );
}

/**
 * Build continuous directed paths/loops from expanded tile instances' tile.paths definitions.
 */
export function buildDirectedPaths(instances, n) {
  const rawSegments = [];

  for (const inst of instances) {
    const tile = inst.tile;
    if (!tile || !tile.paths || tile.paths.length === 0) continue;

    const tilePaths = inst.reversePath ? tile.paths.slice().reverse() : tile.paths;
    for (const pathObj of tilePaths) {
      const pts = (pathObj.points || []).map((cp) =>
        instanceToWorld(inst, cycToCartesian(cp, n))
      );
      if (pts.length === 0) continue;
      if (inst.reversePath) pts.reverse();
      rawSegments.push({
        tileId: inst.tileId,
        uid: inst.uid,
        points: pts,
        directed: pathObj.directed !== false,
      });
    }
  }

  // Stitch sequential / adjacent polylines into continuous chains/loops
  const chains = [];
  const STITCH_EPS = 0.04;

  for (const seg of rawSegments) {
    if (chains.length > 0) {
      const prev = chains[chains.length - 1];
      const prevEnd = prev.points[prev.points.length - 1];
      const curStart = seg.points[0];
      if (distCart(prevEnd, curStart) < STITCH_EPS) {
        if (seg.points.length === 1) {
          // Single-point connector already matches
        } else {
          prev.points.push(...seg.points.slice(1));
        }
        continue;
      }
      // If both are single-point centroids (like PDF shapeMids centroid paths), link consecutive tiles!
      if (seg.points.length === 1 && prev.singlePointMode) {
        prev.points.push(seg.points[0]);
        continue;
      }
    }
    chains.push({
      points: seg.points.slice(),
      singlePointMode: seg.points.length === 1,
      closed: false,
    });
  }

  // Secondary endpoint stitching across disjoint segments
  let merged = true;
  while (merged && chains.length > 1) {
    merged = false;
    for (let i = 0; i < chains.length && !merged; i++) {
      for (let j = i + 1; j < chains.length && !merged; j++) {
        const a = chains[i].points;
        const b = chains[j].points;
        if (a.length < 2 || b.length < 2) continue;
        const aStart = a[0];
        const aEnd = a[a.length - 1];
        const bStart = b[0];
        const bEnd = b[b.length - 1];
        if (distCart(aEnd, bStart) < STITCH_EPS) {
          a.push(...b.slice(1));
          chains.splice(j, 1);
          merged = true;
        } else if (distCart(bEnd, aStart) < STITCH_EPS) {
          b.push(...a.slice(1));
          chains.splice(i, 1);
          merged = true;
        } else if (distCart(aEnd, bEnd) < STITCH_EPS) {
          a.push(...b.slice(0, -1).reverse());
          chains.splice(j, 1);
          merged = true;
        } else if (distCart(aStart, bStart) < STITCH_EPS) {
          chains[i].points = [...b.slice(1).reverse(), ...a];
          chains.splice(j, 1);
          merged = true;
        }
      }
    }
  }

  for (const ch of chains) {
    if (ch.points.length >= 3) {
      const d = distCart(ch.points[0], ch.points[ch.points.length - 1]);
      if (d < STITCH_EPS * 1.5) {
        ch.closed = true;
        if (d < STITCH_EPS) ch.points.pop();
      }
    }
  }

  return { chains, rawSegmentCount: rawSegments.length };
}

/**
 * Helper to compute a substitution placement's exact midpoint / centroid candidates for snapping.
 */
export function getSnapPointsForPlacement(placement, tileMap, n) {
  const cycVerts = getPlacementCycVertices(placement, tileMap, n);
  const snaps = [];
  for (let i = 0; i < cycVerts.length; i++) {
    snaps.push({
      cyc: cycVerts[i],
      cart: cycToCartesian(cycVerts[i], n),
      kind: 'vertex',
      placementUid: placement.uid,
      index: i,
    });
  }
  if (cycVerts.length >= 2) {
    const edgeCount = cycVerts.length === 2 ? 1 : cycVerts.length;
    for (let i = 0; i < edgeCount; i++) {
      const mid = cycAverage([cycVerts[i], cycVerts[(i + 1) % cycVerts.length]], n);
      snaps.push({
        cyc: mid,
        cart: cycToCartesian(mid, n),
        kind: 'midpoint',
        placementUid: placement.uid,
        index: i,
      });
    }
  }
  if (cycVerts.length >= 3) {
    const center = cycAverage(cycVerts, n);
    snaps.push({
      cyc: center,
      cart: cycToCartesian(center, n),
      kind: 'center',
      placementUid: placement.uid,
      index: 0,
    });
  }
  return snaps;
}

/**
 * Inspect all rules and seedPatch for placements that fell onto the approximate
 * fallback grid (origin.denom > 1, e.g. denom=8 from unsnapped drags).
 */
export function findOffGridPlacements(tiles, rules, seedPatch) {
  let totalCount = 0;
  const affectedRuleTileIds = [];
  const offGridUids = new Set();

  for (const t of tiles || []) {
    const list = rules?.[t.id]?.placements || [];
    let ruleBad = 0;
    for (const pl of list) {
      if ((pl.origin?.denom || 1) > 1) {
        totalCount++;
        ruleBad++;
        offGridUids.add(pl.uid);
      }
    }
    if (ruleBad > 0) affectedRuleTileIds.push(t.id);
  }

  let seedBad = 0;
  for (const pl of seedPatch || []) {
    if ((pl.origin?.denom || 1) > 1) {
      totalCount++;
      seedBad++;
      offGridUids.add(pl.uid);
    }
  }

  return { totalCount, affectedRuleTileIds, seedBad, offGridUids };
}

/**
 * Snap all off-grid (denom > 1) placements in a placement list onto their nearest
 * exact cyclotomic neighbor/target vertex (denom === 1) within maxSnapDist.
 * Mutates placements in place and returns count of snapped placements.
 */
export function snapPlacementListToExactLattice(
  placements,
  parentTile,
  tileMap,
  inflation,
  n,
  maxSnapDist = 0.08
) {
  if (!placements || placements.length === 0) return 0;

  if (!parentTile && placements.length === 1 && (placements[0].origin?.denom || 1) > 1) {
    placements[0].origin = cycZero(n);
    return 1;
  }

  let effectiveLambdaCyc = inflation?.cyc || null;
  if (!effectiveLambdaCyc && inflation) {
    const packing = computeNGonPacking(n);
    if (
      Math.abs((inflation.scale || 0) - packing.expansionFactor) < 0.01 &&
      Math.abs(inflation.angleRad || 0) < 1e-3
    ) {
      effectiveLambdaCyc = packing.lambdaCyc;
    }
  }

  const baseCandidates = [cycZero(n)];
  if (parentTile && effectiveLambdaCyc) {
    for (const v of parentTile.vertices || []) {
      baseCandidates.push(cycMul(v, effectiveLambdaCyc, n));
    }
  }

  let fixed = 0;
  let changed = true;
  while (changed) {
    changed = false;
    const candidates = baseCandidates.slice();
    for (const pl of placements) {
      if ((pl.origin?.denom || 1) !== 1) continue;
      const ct = tileMap.get(pl.tileId);
      if (!ct) continue;
      for (const v of ct.vertices || []) {
        candidates.push(transformCycPoint(v, pl, n));
      }
    }

    for (const pl of placements) {
      if ((pl.origin?.denom || 1) === 1) continue;
      const ct = tileMap.get(pl.tileId);
      if (!ct) continue;
      const curXY = cycToCartesian(pl.origin, n);
      let best = null;
      for (const v of ct.vertices || []) {
        const localOff = cycRotate(pl.reflected ? cycReflectX(v, n) : v, pl.rotation || 0, n);
        for (const cand of candidates) {
          const newOrigin = cycSub(cand, localOff, n);
          if ((newOrigin.denom || 1) !== 1) continue;
          const newXY = cycToCartesian(newOrigin, n);
          const d = distCart(newXY, curXY);
          if (d <= maxSnapDist && (!best || d < best.d)) {
            best = { d, newOrigin };
          }
        }
      }
      if (best) {
        pl.origin = best.newOrigin;
        fixed++;
        changed = true;
      }
    }
  }

  return fixed;
}

/**
 * Normalize a derived port object, omitting `t` when it sits at the exact midpoint 0.5.
 */
function makeNormalizedEdgePort(index, t) {
  const clamped = Math.max(0.001, Math.min(0.999, t));
  if (Math.abs(clamped - 0.5) <= 1e-4) {
    return { type: 'midpoint', index };
  }
  return { type: 'midpoint', index, t: clamped };
}

/**
 * Enlarge a base-tile Cartesian point by the global inflation factor lambda.
 */
function enlargeBasePoint(pt, inflation, n) {
  if (inflation && inflation.cyc) {
    const lam = cycToCartesian(inflation.cyc, n);
    return {
      x: pt.x * lam.x - pt.y * lam.y,
      y: pt.x * lam.y + pt.y * lam.x,
    };
  }
  const scale = inflation?.scale || 2;
  const angleRad = inflation?.angleRad || 0;
  return transformCartesianPoint(pt, { x: 0, y: 0 }, scale, angleRad, false);
}

/**
 * Analyze boundary tree-port alignment between a parent tile and its substitution rule.
 *
 * Supports both directions of Up-Down workflows:
 * - Backward (Parent <- Rule): pulls every exiting child branch on the enlarged parent
 *   boundary back onto the original parent tile (exact vertex or edge fraction t).
 * - Forward (Children <- Parent): projects misaligned parent boundary ports onto the
 *   touching child tile edges to compute exact off-center child edge fractions t.
 */
export function analyzeRulePortAlignment(parentTile, rule, tiles, inflation, n) {
  const empty = {
    parentPorts: [],
    boundaryExits: [],
    derivedParentPorts: [],
    childAlignments: [],
    misalignedCount: 0,
    unmatchedExitCount: 0,
    alignedCount: 0,
    hasRuleTree: false,
  };
  if (!parentTile || !rule || !Array.isArray(rule.placements) || rule.placements.length === 0) {
    return empty;
  }

  const targetPoly = getEnlargedTargetCartesian(parentTile, inflation, n);
  const m = targetPoly.length;
  if (m < 2) return empty;
  const parentEdgeCount = m === 2 ? 1 : m;

  const { instances } = expandSubstitutions(rule.placements, tiles, {}, inflation, 0, n);

  const MERGE_EPS = 0.015;
  const BOUNDARY_EPS = 0.022;

  // Collect all child ports in enlarged rule space
  const allChildPorts = [];
  for (const inst of instances) {
    const tile = inst.tile;
    if (!tile?.tree?.ports?.length) continue;
    for (const port of tile.tree.ports) {
      const localPt = getTilePortCartesian(tile, port, n);
      const worldPt = instanceToWorld(inst, localPt);
      allChildPorts.push({
        inst,
        tile,
        port,
        worldPt,
      });
    }
  }
  if (allChildPorts.length === 0) return empty;

  // Identify degree-1 unmatched child ports that land on the enlarged parent boundary
  const boundaryExits = [];
  for (let i = 0; i < allChildPorts.length; i++) {
    const cp = allChildPorts[i];
    let paired = false;
    for (let j = 0; j < allChildPorts.length; j++) {
      if (i === j || allChildPorts[j].inst.uid === cp.inst.uid) continue;
      if (distCart(cp.worldPt, allChildPorts[j].worldPt) <= MERGE_EPS) {
        paired = true;
        break;
      }
    }
    if (paired) continue;

    // Project onto enlarged parent polygon vertices first, then edges
    let matchedVertex = -1;
    let bestVDist = BOUNDARY_EPS;
    for (let v = 0; v < m; v++) {
      const dv = distCart(cp.worldPt, targetPoly[v]);
      if (dv < bestVDist) {
        bestVDist = dv;
        matchedVertex = v;
      }
    }

    if (matchedVertex >= 0) {
      boundaryExits.push({
        worldPt: cp.worldPt,
        kind: 'vertex',
        parentIndex: matchedVertex,
        parentT: 0,
        derivedPort: { type: 'vertex', index: matchedVertex },
        childTileId: cp.tile.id,
        childTileName: cp.tile.name,
        childPort: cp.port,
        matchedParent: false,
      });
      continue;
    }

    let bestEdge = -1;
    let bestEDist = BOUNDARY_EPS;
    let bestT = 0.5;
    for (let e = 0; e < parentEdgeCount; e++) {
      const a = targetPoly[e];
      const b = targetPoly[(e + 1) % m];
      const de = distToSegmentCart(cp.worldPt, a, b);
      if (de < bestEDist) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const l2 = dx * dx + dy * dy;
        if (l2 > 1e-9) {
          const t = ((cp.worldPt.x - a.x) * dx + (cp.worldPt.y - a.y) * dy) / l2;
          if (t > 0.005 && t < 0.995) {
            bestEDist = de;
            bestEdge = e;
            bestT = t;
          }
        }
      }
    }

    if (bestEdge >= 0) {
      boundaryExits.push({
        worldPt: cp.worldPt,
        kind: 'edge',
        parentIndex: bestEdge,
        parentT: bestT,
        derivedPort: makeNormalizedEdgePort(bestEdge, bestT),
        childTileId: cp.tile.id,
        childTileName: cp.tile.name,
        childPort: cp.port,
        matchedParent: false,
      });
    }
  }

  // Deduplicate derived parent ports (preserving boundary order)
  const derivedParentPorts = [];
  for (const ex of boundaryExits) {
    const dp = ex.derivedPort;
    const dup = derivedParentPorts.some((p) => {
      if (p.type !== dp.type || p.index !== dp.index) return false;
      if (p.type === 'vertex') return true;
      return Math.abs(getTilePortT(p) - getTilePortT(dp)) < 0.005;
    });
    if (!dup) derivedParentPorts.push(dp);
  }

  // Evaluate each existing parent port against boundary exits & touching child edges
  const parentPorts = [];
  const childProposalMap = new Map(); // key: `${childTileId}:${edgeIndex}` -> proposals[]

  for (const pPort of parentTile.tree?.ports || []) {
    const basePt = getTilePortCartesian(parentTile, pPort, n);
    const worldPt = enlargeBasePoint(basePt, inflation, n);

    let matchedExit = null;
    let bestDist = MERGE_EPS;
    for (const ex of boundaryExits) {
      const d = distCart(worldPt, ex.worldPt);
      if (d <= bestDist) {
        bestDist = d;
        matchedExit = ex;
      }
    }

    if (matchedExit) {
      matchedExit.matchedParent = true;
      parentPorts.push({
        port: pPort,
        worldPt,
        matched: true,
        matchedExit,
        nearestExitOnSameEdge: null,
        dist: bestDist,
      });
      continue;
    }

    // Find nearest unmatched boundary exit on the same parent edge for visual dashed cue
    let nearestSameEdge = null;
    let nearestSameDist = Infinity;
    if (pPort.type !== 'vertex') {
      for (const ex of boundaryExits) {
        if (ex.kind === 'edge' && ex.parentIndex === pPort.index) {
          const d = distCart(worldPt, ex.worldPt);
          if (d < nearestSameDist) {
            nearestSameDist = d;
            nearestSameEdge = ex;
          }
        }
      }
    }

    // Find which child tile edge contains this enlarged parent port (for Forward Children <- Parent alignment)
    let bestChildHit = null;
    for (const inst of instances) {
      const cv = inst.vertices || [];
      const vc = cv.length;
      if (vc < 2) continue;
      const cEdgeCount = vc === 2 ? 1 : vc;
      for (let ce = 0; ce < cEdgeCount; ce++) {
        const ca = cv[ce];
        const cb = cv[(ce + 1) % vc];
        const de = distToSegmentCart(worldPt, ca, cb);
        if (de > BOUNDARY_EPS) continue;
        const dx = cb.x - ca.x;
        const dy = cb.y - ca.y;
        const l2 = dx * dx + dy * dy;
        if (l2 <= 1e-9) continue;
        const targetT = ((worldPt.x - ca.x) * dx + (worldPt.y - ca.y) * dy) / l2;
        if (targetT <= 0.008 || targetT >= 0.992) continue;

        const existingEdgePort = (inst.tile?.tree?.ports || []).find(
          (cp) => cp.type !== 'vertex' && cp.index === ce
        );
        const score = (existingEdgePort ? 0 : 10) + de;
        if (!bestChildHit || score < bestChildHit.score) {
          bestChildHit = {
            score,
            childTileId: inst.tileId,
            childTileName: inst.tile?.name || inst.tileId,
            edgeIndex: ce,
            targetT,
            hasExistingPort: !!existingEdgePort,
            currentT: existingEdgePort ? getTilePortT(existingEdgePort) : null,
          };
        }
      }
    }

    if (bestChildHit) {
      const k = `${bestChildHit.childTileId}:${bestChildHit.edgeIndex}`;
      if (!childProposalMap.has(k)) {
        childProposalMap.set(k, {
          childTileId: bestChildHit.childTileId,
          childTileName: bestChildHit.childTileName,
          edgeIndex: bestChildHit.edgeIndex,
          hasExistingPort: bestChildHit.hasExistingPort,
          currentT: bestChildHit.currentT,
          targets: [],
        });
      }
      childProposalMap.get(k).targets.push(bestChildHit.targetT);
    }

    parentPorts.push({
      port: pPort,
      worldPt,
      matched: false,
      matchedExit: null,
      nearestExitOnSameEdge: nearestSameEdge,
      dist: nearestSameEdge ? nearestSameDist : Infinity,
    });
  }

  const childAlignments = [];
  for (const item of childProposalMap.values()) {
    const t0 = item.targets[0];
    const conflict = item.targets.some((tv) => Math.abs(tv - t0) > 0.005);
    const avgT = item.targets.reduce((acc, v) => acc + v, 0) / item.targets.length;
    childAlignments.push({
      childTileId: item.childTileId,
      childTileName: item.childTileName,
      edgeIndex: item.edgeIndex,
      hasExistingPort: item.hasExistingPort,
      currentT: item.currentT,
      targetT: avgT,
      conflict,
    });
  }

  const alignedCount = parentPorts.filter((p) => p.matched).length;
  const misalignedCount = parentPorts.length - alignedCount;
  const unmatchedExitCount = boundaryExits.filter((ex) => !ex.matchedParent).length;

  return {
    parentPorts,
    boundaryExits,
    derivedParentPorts,
    childAlignments,
    misalignedCount,
    unmatchedExitCount,
    alignedCount,
    hasRuleTree: true,
  };
}

function portsEquivalent(a, b) {
  const listA = Array.isArray(a) ? a : [];
  const listB = Array.isArray(b) ? b : [];
  if (listA.length !== listB.length) return false;
  const norm = (list) =>
    list
      .map((p) => ({
        type: p.type === 'vertex' ? 'vertex' : 'midpoint',
        index: p.index,
        t: p.type === 'vertex' ? 0 : getTilePortT(p),
      }))
      .sort((x, y) => {
        if (x.type !== y.type) return x.type < y.type ? -1 : 1;
        if (x.index !== y.index) return x.index - y.index;
        return x.t - y.t;
      });
  const na = norm(listA);
  const nb = norm(listB);
  for (let i = 0; i < na.length; i++) {
    if (na[i].type !== nb[i].type || na[i].index !== nb[i].index) return false;
    if (Math.abs(na[i].t - nb[i].t) > 1e-4) return false;
  }
  return true;
}

/**
 * Work backwards from a single parent tile's substitution rule to set its boundary ports.
 * Mutates `parentTile.tree.ports` in place and returns { changed, portCount, ports }.
 */
export function applyParentPortsFromRule(parentTile, rule, tiles, inflation, n) {
  const info = analyzeRulePortAlignment(parentTile, rule, tiles, inflation, n);
  if (!info.hasRuleTree || info.derivedParentPorts.length === 0) {
    return { changed: false, portCount: 0, ports: [] };
  }
  const prev = parentTile.tree?.ports || [];
  const next = info.derivedParentPorts.map((p) => ({ ...p }));
  const changed = !portsEquivalent(prev, next);
  if (changed) {
    if (!parentTile.tree) {
      parentTile.tree = { center: cycAverage(parentTile.vertices, n), ports: [] };
    }
    parentTile.tree.ports = next;
  }
  return {
    changed,
    portCount: next.length,
    ports: next,
  };
}

/**
 * Snap misaligned child edge ports to match a parent tile's enlarged boundary ports.
 * Mutates affected child tiles' `tree.ports` in place and returns { updated, conflicts }.
 */
export function applyChildPortsFromParent(parentTile, rule, tiles, inflation, n) {
  const info = analyzeRulePortAlignment(parentTile, rule, tiles, inflation, n);
  const updated = [];
  const conflicts = [];

  for (const al of info.childAlignments) {
    if (al.conflict) {
      conflicts.push(al);
      continue;
    }
    const child = tiles.find((t) => t.id === al.childTileId);
    if (!child) continue;
    if (!child.tree) {
      child.tree = { center: cycAverage(child.vertices, n), ports: [] };
    }
    const normPort = makeNormalizedEdgePort(al.edgeIndex, al.targetT);
    const existingIdx = child.tree.ports.findIndex(
      (p) => p.type !== 'vertex' && p.index === al.edgeIndex
    );
    if (existingIdx >= 0) {
      const prevT = getTilePortT(child.tree.ports[existingIdx]);
      if (Math.abs(prevT - getTilePortT(normPort)) > 1e-4) {
        child.tree.ports[existingIdx] = normPort;
        updated.push({ ...al, newT: getTilePortT(normPort) });
      }
    } else {
      child.tree.ports.push(normPort);
      updated.push({ ...al, newT: getTilePortT(normPort) });
    }
  }

  return { updated, conflicts };
}

/**
 * Run a single port-level topological backward pass across all tiles' substitution rules
 * ("Up-Down" port derivation: independent/self-referencing boundary ports resolve first,
 * then parent edge ports that depend on them) so every parent tile's boundary ports match
 * where its substitution tree exits the enlarged outline.
 */
export function backPropagateAllRulePorts(tiles, rules, inflation, n) {
  const tileMap = new Map(tiles.map((t) => [t.id, t]));
  const pKey = (tileId, type, index) => `${tileId}:${type === 'vertex' ? 'v' : 'e'}:${index}`;

  // Collect port-level dependencies: parentPortKey -> Set of childPortKeys
  const allPortKeys = new Set();
  const deps = new Map();
  const rdeps = new Map();
  const ensureKey = (k) => {
    if (!allPortKeys.has(k)) {
      allPortKeys.add(k);
      deps.set(k, new Set());
      rdeps.set(k, new Set());
    }
  };

  // Snapshot original ports per tile to track genuine changes
  const originalPortsByTile = new Map(
    tiles.map((t) => [t.id, (t.tree?.ports || []).map((p) => ({ ...p }))])
  );

  // First inspect each rule's boundary exits to build the port-level DAG
  for (const tile of tiles) {
    const rule = rules?.[tile.id];
    if (!rule?.placements?.length) continue;
    const info = analyzeRulePortAlignment(tile, rule, tiles, inflation, n);
    for (const ex of info.boundaryExits) {
      const parentK = pKey(tile.id, ex.derivedPort.type, ex.derivedPort.index);
      const childK = pKey(ex.childTileId, ex.childPort.type, ex.childPort.index);
      ensureKey(parentK);
      ensureKey(childK);
      if (childK !== parentK) {
        deps.get(parentK).add(childK);
        rdeps.get(childK).add(parentK);
      }
    }
  }

  // Kahn's topological sort on individual boundary ports (ignoring self-loops)
  const inDeg = new Map();
  const queue = [];
  for (const k of allPortKeys) {
    const d = deps.get(k).size;
    inDeg.set(k, d);
    if (d === 0) queue.push(k);
  }
  const portOrder = [];
  const seen = new Set();
  while (queue.length > 0) {
    const k = queue.shift();
    if (seen.has(k)) continue;
    seen.add(k);
    portOrder.push(k);
    for (const parentK of rdeps.get(k) || []) {
      const nd = (inDeg.get(parentK) || 1) - 1;
      inDeg.set(parentK, nd);
      if (nd === 0) queue.push(parentK);
    }
  }
  for (const k of allPortKeys) {
    if (!seen.has(k)) portOrder.push(k);
  }

  // Resolve each boundary port in topological order using up-to-date child port positions
  for (const k of portOrder) {
    const [tileId, kindCode, idxStr] = k.split(':');
    const idx = parseInt(idxStr, 10);
    const tile = tileMap.get(tileId);
    const rule = rules?.[tileId];
    if (!tile || !rule?.placements?.length) continue;

    const info = analyzeRulePortAlignment(tile, rule, tiles, inflation, n);
    const matching = info.derivedParentPorts.filter(
      (dp) => (dp.type === 'vertex' ? 'v' : 'e') === kindCode && dp.index === idx
    );
    if (matching.length === 0) continue;

    if (!tile.tree) {
      tile.tree = { center: cycAverage(tile.vertices, n), ports: [] };
    }
    const targetPort = matching[0];
    const existIdx = tile.tree.ports.findIndex(
      (p) => (p.type === 'vertex' ? 'v' : 'e') === kindCode && p.index === idx
    );
    if (existIdx >= 0) {
      tile.tree.ports[existIdx] = { ...targetPort };
    } else {
      tile.tree.ports.push({ ...targetPort });
    }
  }

  const updatedTiles = [];
  for (const tile of tiles) {
    const orig = originalPortsByTile.get(tile.id) || [];
    const cur = tile.tree?.ports || [];
    if (!portsEquivalent(orig, cur)) {
      updatedTiles.push({ tileId: tile.id, name: tile.name, ports: cur.map((p) => ({ ...p })) });
    }
  }

  return { updatedTiles };
}

function segmentsProperlyCross(a, b, c, d) {
  const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = cross(a, b, c);
  const d2 = cross(a, b, d);
  const d3 = cross(c, d, a);
  const d4 = cross(c, d, b);
  return (
    ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
    ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6))
  );
}

/**
 * Analyze whether any child placements in a substitution rule need
 * `Toggle Path Direction Reversal` (`reversePath`) so directed tile paths
 * connect strictly head-to-tail without crossing or splitting on deeper levels.
 *
 * Supports BOTH:
 * 1. Multi-point directed tile paths (e.g. vertex -> center -> vertex): uses exact
 *    O(k) dynamic programming on child start/end points & enlarged parent path ends.
 * 2. Single-point center tile paths (e.g. Hilbert / Gosper): expands each child
 *    1 level to check sub-chain seam distances and crossings across consecutive children.
 */
export function analyzeRulePathDirections(parentTile, rule, tiles, rules, inflation, n) {
  const empty = {
    hasDirectedPaths: false,
    mode: 'none', // 'multipoint' | 'centroid' | 'none'
    placementsInfo: [],
    needsToggleUids: [],
    needsToggleIndices: [],
    currentMismatchedSeams: 0,
    optimalMismatchedSeams: 0,
    parentStartAligned: true,
    parentEndAligned: true,
    canAutoFix: false,
    summary: '',
  };

  const placements = rule?.placements || [];
  if (!parentTile || placements.length === 0) return empty;

  const { instances } = expandSubstitutions(placements, tiles, {}, inflation, 0, n);
  if (instances.length === 0) return empty;

  const STITCH_EPS = 0.045;
  const placementsInfo = [];
  let multiCount = 0;
  let centroidCount = 0;

  for (let i = 0; i < instances.length; i++) {
    const inst = instances[i];
    const pl = placements[i];
    const tile = inst.tile;
    const rawPts = tile?.paths?.[0]?.points || [];
    if (rawPts.length === 0) {
      placementsInfo.push({
        uid: pl.uid,
        index: i,
        tileName: tile?.name || pl.tileId,
        worldPts: [],
        currentReversed: !!pl.reversePath,
        needsReverseToggle: false,
        kind: 'none',
      });
      continue;
    }

    const worldPts = rawPts.map((cp) => instanceToWorld(inst, cycToCartesian(cp, n)));
    if (pl.reversePath) worldPts.reverse();

    if (worldPts.length >= 2) {
      multiCount++;
      placementsInfo.push({
        uid: pl.uid,
        index: i,
        tileName: tile?.name || pl.tileId,
        worldPts,
        currentStart: worldPts[0],
        currentEnd: worldPts[worldPts.length - 1],
        currentReversed: !!pl.reversePath,
        needsReverseToggle: false,
        kind: 'multipoint',
      });
    } else {
      centroidCount++;
      placementsInfo.push({
        uid: pl.uid,
        index: i,
        tileName: tile?.name || pl.tileId,
        worldPts,
        currentStart: worldPts[0],
        currentEnd: worldPts[0],
        currentReversed: !!pl.reversePath,
        needsReverseToggle: false,
        kind: 'centroid',
      });
    }
  }

  if (multiCount === 0 && centroidCount === 0) return empty;

  // ── CASE 1: Multi-point directed tile paths ───────────────────────────────
  if (multiCount > 0) {
    const active = placementsInfo.filter((info) => info.kind === 'multipoint');
    const k = active.length;

    const parentRaw = parentTile.paths?.[0]?.points || [];
    let parentStart = null;
    let parentEnd = null;
    if (parentRaw.length >= 2) {
      parentStart = enlargeBasePoint(cycToCartesian(parentRaw[0], n), inflation, n);
      parentEnd = enlargeBasePoint(cycToCartesian(parentRaw[parentRaw.length - 1], n), inflation, n);
    }

    const getIn = (idx, flip) => (flip ? active[idx].currentEnd : active[idx].currentStart);
    const getOut = (idx, flip) => (flip ? active[idx].currentStart : active[idx].currentEnd);

    const evalState = (flips) => {
      let mismatchedSeams = 0;
      let totalGap = 0;
      for (let i = 0; i < k - 1; i++) {
        const d = distCart(getOut(i, flips[i]), getIn(i + 1, flips[i + 1]));
        if (d > STITCH_EPS) {
          mismatchedSeams++;
          totalGap += d;
        }
      }
      const startOk = !parentStart || distCart(getIn(0, flips[0]), parentStart) <= STITCH_EPS;
      const endOk = !parentEnd || distCart(getOut(k - 1, flips[k - 1]), parentEnd) <= STITCH_EPS;
      return { mismatchedSeams, totalGap, startOk, endOk };
    };

    // O(k) DP over flip in {0, 1}
    const dpCost = Array.from({ length: k }, () => [Infinity, Infinity]);
    const dpPrev = Array.from({ length: k }, () => [0, 0]);

    for (let f0 = 0; f0 <= 1; f0++) {
      let cost = f0 * 0.01;
      if (parentStart) {
        const d0 = distCart(getIn(0, f0), parentStart);
        if (d0 > STITCH_EPS) cost += 1000 + d0 * 5;
      }
      if (k === 1 && parentEnd) {
        const de = distCart(getOut(0, f0), parentEnd);
        if (de > STITCH_EPS) cost += 1000 + de * 5;
      }
      dpCost[0][f0] = cost;
    }

    for (let i = 1; i < k; i++) {
      for (let fCur = 0; fCur <= 1; fCur++) {
        let best = Infinity;
        let bestPrev = 0;
        for (let fPrev = 0; fPrev <= 1; fPrev++) {
          const d = distCart(getOut(i - 1, fPrev), getIn(i, fCur));
          const seamCost = d <= STITCH_EPS ? 0 : 10000 + d * 10;
          let cand = dpCost[i - 1][fPrev] + seamCost + fCur * 0.01;
          if (i === k - 1 && parentEnd) {
            const de = distCart(getOut(i, fCur), parentEnd);
            if (de > STITCH_EPS) cand += 1000 + de * 5;
          }
          if (cand < best) {
            best = cand;
            bestPrev = fPrev;
          }
        }
        dpCost[i][fCur] = best;
        dpPrev[i][fCur] = bestPrev;
      }
    }

    const optFlips = new Array(k).fill(0);
    optFlips[k - 1] = dpCost[k - 1][1] < dpCost[k - 1][0] ? 1 : 0;
    for (let i = k - 2; i >= 0; i--) {
      optFlips[i] = dpPrev[i + 1][optFlips[i + 1]];
    }

    const curEval = evalState(new Array(k).fill(0));
    const optEval = evalState(optFlips);

    const curBadTotal =
      curEval.mismatchedSeams + (curEval.startOk ? 0 : 1) + (curEval.endOk ? 0 : 1);
    const optBadTotal =
      optEval.mismatchedSeams + (optEval.startOk ? 0 : 1) + (optEval.endOk ? 0 : 1);

    const needsToggleUids = [];
    const needsToggleIndices = [];
    if (optBadTotal < curBadTotal) {
      for (let i = 0; i < k; i++) {
        if (optFlips[i] === 1) {
          active[i].needsReverseToggle = true;
          needsToggleUids.push(active[i].uid);
          needsToggleIndices.push(active[i].index + 1);
        }
      }
    }

    let summary = '';
    if (needsToggleUids.length > 0) {
      summary = `${needsToggleUids.length} tile${needsToggleUids.length === 1 ? '' : 's'} (#${needsToggleIndices.join(', #')}) pointing backward — toggle path reversal to flow head-to-tail.`;
    } else if (curEval.mismatchedSeams === 0 && curEval.startOk && curEval.endOk) {
      summary = 'All child paths flow head-to-tail and match the parent path endpoints.';
    } else if (curEval.mismatchedSeams === 0) {
      summary = 'Child paths flow head-to-tail (endpoints differ from parent path orientation).';
    } else {
      summary = `${curEval.mismatchedSeams} disconnected seam${curEval.mismatchedSeams === 1 ? '' : 's'} — check placement order or tile rotations.`;
    }

    return {
      hasDirectedPaths: true,
      mode: 'multipoint',
      placementsInfo,
      needsToggleUids,
      needsToggleIndices,
      currentMismatchedSeams: curEval.mismatchedSeams,
      optimalMismatchedSeams: optEval.mismatchedSeams,
      parentStartAligned: curEval.startOk,
      parentEndAligned: curEval.endOk,
      canAutoFix: needsToggleUids.length > 0,
      summary,
    };
  }

  // ── CASE 2: Single-point centroid paths (Hilbert, Gosper, etc.) ───────────
  const active = placementsInfo.filter((info) => info.kind === 'centroid');
  const k = active.length;
  if (k < 2) {
    return {
      ...empty,
      hasDirectedPaths: true,
      mode: 'centroid',
      placementsInfo,
      summary: '1 centroid tile in rule.',
    };
  }

  // Expand each child 1 level to inspect its level-2 sub-chain endpoints
  const subChains = [];
  const intraSteps = [];
  for (let i = 0; i < k; i++) {
    const pl = placements[active[i].index];
    const subExp = expandSubstitutions([pl], tiles, rules, inflation, 1, n);
    const pts = [];
    for (const inst of subExp.instances) {
      const p0 = inst.tile?.paths?.[0]?.points?.[0];
      if (p0) pts.push(instanceToWorld(inst, cycToCartesian(p0, n)));
    }
    for (let m = 0; m < pts.length - 1; m++) {
      const d = distCart(pts[m], pts[m + 1]);
      if (d > 1e-5) intraSteps.push(d);
    }
    subChains.push(pts);
  }

  if (intraSteps.length === 0 || subChains.some((sc) => sc.length < 2)) {
    return {
      ...empty,
      hasDirectedPaths: true,
      mode: 'centroid',
      placementsInfo,
      summary: `Center-to-center path across ${k} tiles (add child rules to check deep seam reversals).`,
    };
  }

  intraSteps.sort((a, b) => a - b);
  const stepRef = intraSteps[Math.floor(intraSteps.length / 2)] || 1;
  const goodSeamMax = stepRef * 1.18;

  const getSubIn = (idx, flip) => {
    const sc = subChains[idx];
    return flip ? sc[sc.length - 1] : sc[0];
  };
  const getSubOut = (idx, flip) => {
    const sc = subChains[idx];
    return flip ? sc[0] : sc[sc.length - 1];
  };

  const seamCrossesSub = (pA, pB, subIdx) => {
    const sc = subChains[subIdx];
    for (let m = 0; m < sc.length - 1; m++) {
      if (segmentsProperlyCross(pA, pB, sc[m], sc[m + 1])) return true;
    }
    return false;
  };

  const evalCentroid = (flips) => {
    let longSeams = 0;
    let crossings = 0;
    let totalDist = 0;
    for (let i = 0; i < k - 1; i++) {
      const a = getSubOut(i, flips[i]);
      const b = getSubIn(i + 1, flips[i + 1]);
      const d = distCart(a, b);
      totalDist += d;
      if (d > goodSeamMax) longSeams++;
      if (seamCrossesSub(a, b, i) || seamCrossesSub(a, b, i + 1)) crossings++;
    }
    return { longSeams, crossings, totalDist };
  };

  const dpCost = Array.from({ length: k }, () => [Infinity, Infinity]);
  const dpPrev = Array.from({ length: k }, () => [0, 0]);
  dpCost[0][0] = 0;
  dpCost[0][1] = 0.01;

  for (let i = 1; i < k; i++) {
    for (let fCur = 0; fCur <= 1; fCur++) {
      let best = Infinity;
      let bestPrev = 0;
      for (let fPrev = 0; fPrev <= 1; fPrev++) {
        const a = getSubOut(i - 1, fPrev);
        const b = getSubIn(i, fCur);
        const d = distCart(a, b);
        const cross = seamCrossesSub(a, b, i - 1) || seamCrossesSub(a, b, i) ? 1 : 0;
        const seamCost = (d > goodSeamMax ? 10000 : 0) + cross * 5000 + d + fCur * 0.01;
        const cand = dpCost[i - 1][fPrev] + seamCost;
        if (cand < best) {
          best = cand;
          bestPrev = fPrev;
        }
      }
      dpCost[i][fCur] = best;
      dpPrev[i][fCur] = bestPrev;
    }
  }

  const optFlips = new Array(k).fill(0);
  optFlips[k - 1] = dpCost[k - 1][1] < dpCost[k - 1][0] ? 1 : 0;
  for (let i = k - 2; i >= 0; i--) {
    optFlips[i] = dpPrev[i + 1][optFlips[i + 1]];
  }

  const curEval = evalCentroid(new Array(k).fill(0));
  const optEval = evalCentroid(optFlips);

  const strictlyBetter =
    optEval.longSeams < curEval.longSeams ||
    optEval.crossings < curEval.crossings ||
    curEval.totalDist - optEval.totalDist > stepRef * 0.15;

  const needsToggleUids = [];
  const needsToggleIndices = [];
  if (strictlyBetter) {
    for (let i = 0; i < k; i++) {
      if (optFlips[i] === 1) {
        active[i].needsReverseToggle = true;
        needsToggleUids.push(active[i].uid);
        needsToggleIndices.push(active[i].index + 1);
      }
    }
  }

  let summary = '';
  if (needsToggleUids.length > 0) {
    summary = `${needsToggleUids.length} tile${needsToggleUids.length === 1 ? '' : 's'} (#${needsToggleIndices.join(', #')}) ${needsToggleUids.length === 1 ? 'creates' : 'create'} long/crossing seams on iteration 2 — toggle path reversal to align.`;
  } else if (curEval.longSeams === 0 && curEval.crossings === 0) {
    summary = `All ${k - 1} level-2 sub-chain seams align cleanly with zero crossings.`;
  } else {
    summary = `${curEval.longSeams} long seam${curEval.longSeams === 1 ? '' : 's'} on iteration 2 — try rotating, reflecting, or reordering child tiles.`;
  }

  return {
    hasDirectedPaths: true,
    mode: 'centroid',
    placementsInfo,
    needsToggleUids,
    needsToggleIndices,
    currentMismatchedSeams: curEval.longSeams + curEval.crossings,
    optimalMismatchedSeams: optEval.longSeams + optEval.crossings,
    parentStartAligned: true,
    parentEndAligned: true,
    canAutoFix: needsToggleUids.length > 0,
    summary,
  };
}

/**
 * Apply the recommended `reversePath` toggles from `analyzeRulePathDirections`
 * to a rule's placements in place.
 */
export function applyRulePathReversals(rule, analysis) {
  if (!rule?.placements || !analysis?.needsToggleUids?.length) {
    return { changed: 0 };
  }
  const toggleSet = new Set(analysis.needsToggleUids);
  let changed = 0;
  for (const pl of rule.placements) {
    if (toggleSet.has(pl.uid)) {
      pl.reversePath = !pl.reversePath;
      changed++;
    }
  }
  return { changed };
}
