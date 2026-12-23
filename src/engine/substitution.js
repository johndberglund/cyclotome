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
 * Resolve a tree port (vertex or edge midpoint) in base-tile Cartesian coordinates.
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
  return {
    x: (verts[i0].x + verts[i1].x) / 2,
    y: (verts[i0].y + verts[i1].y) / 2,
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
 * Analyze border overlaps for a substitution rule against its enlarged target outline.
 * Returns indices of placements crossing the boundary and grouped edge overlap patterns.
 */
export function analyzeRuleOverlaps(parentTile, rule, tileMap, inflation, n) {
  const targetPoly = getEnlargedTargetCartesian(parentTile, inflation, n);
  if (!rule || !rule.placements || targetPoly.length < 3) {
    return { overlappingUids: new Set(), edgePatterns: [], targetPoly };
  }

  const overlappingUids = new Set();
  const EPS = 1e-4;

  for (const pl of rule.placements) {
    const poly = getPlacementCartesian(pl, tileMap, n);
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
      overlappingUids.add(pl.uid);
    } else if (hasOutside) {
      const c = polygonCentroidCart(poly);
      if (pointInPolygonCart(c, targetPoly)) overlappingUids.add(pl.uid);
    }
  }

  // Group target edge lengths & count border-touching placements along each edge
  const edgePatterns = [];
  for (let e = 0; e < targetPoly.length; e++) {
    const a = targetPoly[e];
    const b = targetPoly[(e + 1) % targetPoly.length];
    const len = distCart(a, b);
    const touching = [];
    for (const pl of rule.placements) {
      const poly = getPlacementCartesian(pl, tileMap, n);
      const touches = poly.some((v) => distToSegmentCart(v, a, b) < 1e-3);
      if (touches) touching.push(pl.tileId);
    }
    edgePatterns.push({
      edgeIndex: e,
      length: len,
      touchingCount: touching.length,
      signature: touching.join('-'),
    });
  }

  return { overlappingUids, edgePatterns, targetPoly };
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
 * Specifically:
 *   Given a placement at level L with similarity transform (O, S, theta, flip):
 *   A child placement c in rule[tileId] has local origin c_orig, rotation c_rot * pi/n,
 *   and reflection c_flip.
 *   To keep child tiles at constant unit size while expanding outward by lambda^k:
 *     - Scale parent origin O by lambda (re + i*im) -> O_scaled
 *     - Apply parent's (theta, flip) to c_orig -> child world origin
 *     - Compose reflections and rotations:
 *         childFlip = flip ^ c_flip
 *         childAngle = flip ? (theta - c_rot * pi/n) : (theta + c_rot * pi/n)
 */
export function expandSubstitutions(seedPlacements, tiles, rules, inflation, depth, n) {
  const tileMap = new Map(tiles.map((t) => [t.id, t]));
  const stepAngle = Math.PI / n;
  const lambdaCyc = inflation?.cyc || null;
  const lambdaIsReal = lambdaCyc ? cycIsReal(lambdaCyc, n) : Math.abs(inflation?.angleRad || 0) < 1e-10;
  const lambdaCart = lambdaCyc ? cycToCartesian(lambdaCyc, n) : null;
  const lambdaScale = lambdaCart ? Math.hypot(lambdaCart.x, lambdaCart.y) : inflation?.scale || 2;
  const lambdaAngle = lambdaCart ? Math.atan2(lambdaCart.y, lambdaCart.x) : inflation?.angleRad || 0;
  const unitOneCyc = cycUnit(0, n);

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

  let capped = false;
  let reachedDepth = 0;
  const targetDepth = Math.max(0, Math.min(8, Math.round(depth || 0)));

  for (let iter = 0; iter < targetDepth; iter++) {
    // Pre-check projected tile count so we never stop mid-level and leave missing gaps
    let projectedCount = 0;
    for (const inst of current) {
      const rule = rules[inst.tileId];
      projectedCount +=
        rule && rule.placements && rule.placements.length > 0 ? rule.placements.length : 1;
      if (projectedCount > MAX_EXPANDED_TILES) {
        capped = true;
        break;
      }
    }
    if (capped) break;

    const next = [];
    for (const inst of current) {
      const rule = rules[inst.tileId];
      // Exact cyclotomic propagation stays bit-for-bit exact in Q(zeta_{2n}) at every level
      // whenever lambda is an exact CycPoint (and real, or tile is unreflected).
      const canUseExactCyc = !!(lambdaCyc && inst.exactCyc && (lambdaIsReal || !inst.reflected));

      if (!rule || !rule.placements || rule.placements.length === 0) {
        // Keep un-substituted tile scaled up by lambda so geometry stays coherent
        if (canUseExactCyc) {
          const nextOriginCyc = cycMul(inst.originCyc, lambdaCyc, n);
          const nextScaleCyc = cycMul(inst.scaleCyc, lambdaCyc, n);
          const nextOriginCart = cycToCartesian(nextOriginCyc, n);
          const nextScaleCart = cycToCartesian(nextScaleCyc, n);
          next.push({
            ...inst,
            origin: nextOriginCart,
            originCyc: nextOriginCyc,
            scale: Math.hypot(nextScaleCart.x, nextScaleCart.y),
            scaleCyc: nextScaleCyc,
            hasUnitScale: false,
            angleRad: inst.angleRad + lambdaAngle,
            exactCyc: true,
            depth: iter + 1,
          });
        } else {
          const scaledOrigin = transformCartesianPoint(
            inst.origin,
            { x: 0, y: 0 },
            lambdaScale,
            lambdaAngle,
            false
          );
          next.push({
            ...inst,
            origin: scaledOrigin,
            originCyc: null,
            scale: inst.scale * lambdaScale,
            scaleCyc: null,
            hasUnitScale: false,
            angleRad: inst.angleRad + lambdaAngle,
            exactCyc: false,
            depth: iter + 1,
          });
        }
        continue;
      }

      // Respect path reversal ordering: if parent is reversed, traverse children in reverse!
      const orderedChildren = inst.reversePath
        ? rule.placements.slice().reverse()
        : rule.placements;

      if (canUseExactCyc) {
        const parentOriginScaledCyc = cycMul(inst.originCyc, lambdaCyc, n);

        for (let cIdx = 0; cIdx < orderedChildren.length; cIdx++) {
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

          next.push({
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

          next.push({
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
    current = next;
    reachedDepth = iter + 1;
  }

  // Precompute world vertices (directly from exact cyclotomic points whenever available)
  const expanded = current.map((inst) => {
    const tile = tileMap.get(inst.tileId);
    let worldVerts = [];
    if (tile) {
      if (inst.exactCyc && inst.originCyc && inst.rotSteps !== null) {
        worldVerts = (tile.vertices || []).map((v) => {
          const oriented = cycRotate(inst.reflected ? cycReflectX(v, n) : v, inst.rotSteps, n);
          const scaled = inst.hasUnitScale ? oriented : cycMul(oriented, inst.scaleCyc, n);
          return cycToCartesian(cycAdd(inst.originCyc, scaled, n), n);
        });
      } else {
        const baseVerts = getTileBaseCartesian(tile, n);
        worldVerts = baseVerts.map((v) =>
          transformCartesianPoint(v, inst.origin, inst.scale, inst.angleRad, inst.reflected)
        );
      }
    }
    return {
      ...inst,
      tile,
      vertices: worldVerts,
    };
  });

  return { instances: expanded, capped, reachedDepth };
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

