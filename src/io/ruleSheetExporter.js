/**
 * Substitution Rules Sheet Exporter (Layered Vector SVG + Multi-Page Vector PDF)
 *
 * Generates publication-ready reference sheets displaying every base tile alongside
 * its enlarged substitution rule (target outline, child tiles, tree branches,
 * offset curves or directed tile paths with arrowheads) plus the Seed Patch.
 *
 * Pure client-side ES module with zero external dependencies so exports download
 * reliably via in-memory Blobs inside any browser or iframe environment.
 */

import { cycToCartesian } from '../math/cyclotomic.js';
import {
  analyzeRuleOverlaps,
  buildDirectedPaths,
  expandSubstitutions,
  getEnlargedTargetCartesian,
  getTileBaseCartesian,
  getTileCenterCartesian,
  getTilePortCartesian,
} from '../engine/substitution.js';
import { buildTreeAndContours, curveLoopToSvgPath } from '../engine/treeTracer.js';

function slugify(name) {
  return (name || 'cyclotome')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Convert Unicode mathematical symbols into clean ASCII for built-in PDF Type1 Helvetica.
 */
function toPdfAscii(str) {
  return String(str ?? '')
    .replace(/φ/g, 'phi')
    .replace(/ζ/g, 'zeta')
    .replace(/λ/g, 'lambda')
    .replace(/×/g, 'x')
    .replace(/→/g, '->')
    .replace(/·/g, ' | ')
    .replace(/≈/g, '~')
    .replace(/√/g, 'sqrt')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/°/g, ' deg')
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (ch) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(ch)))
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (ch) => '^' + String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(ch)))
    .replace(/[^\x20-\x7E]/g, '?');
}

function pdfEscape(str) {
  return toPdfAscii(str).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function hexToRgb01(hex) {
  const clean = String(hex || '#FFFFFF').replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) / 255;
    const g = parseInt(clean[1] + clean[1], 16) / 255;
    const b = parseInt(clean[2] + clean[2], 16) / 255;
    return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return [1, 1, 1];
}

function computeBounds(pts) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  if (!Number.isFinite(minX)) {
    return { minX: -0.5, maxX: 0.5, minY: -0.5, maxY: 0.5, w: 1, h: 1, cx: 0, cy: 0 };
  }
  const w = Math.max(0.25, maxX - minX);
  const h = Math.max(0.25, maxY - minY);
  return { minX, maxX, minY, maxY, w, h, cx: (minX + maxX) * 0.5, cy: (minY + maxY) * 0.5 };
}

/**
 * Compute arrowhead triangles along a polyline in screen/page coordinates (y-down).
 */
function computeArrowTriangles(points, closed, mapPt, opts = {}) {
  if (!points || points.length < 2) return [];
  const sPts = points.map(mapPt);
  const m = sPts.length;
  const arrowSize = opts.size ?? 4.5;
  const minSegPx = opts.minSegPx ?? 10;
  const maxArrows = opts.maxArrows ?? 32;
  const segCount = closed ? m : m - 1;
  const heads = [];

  for (let i = 0; i < segCount && heads.length < maxArrows; i++) {
    const a = sPts[i];
    const b = sPts[(i + 1) % m];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < minSegPx) continue;
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const tip = { x: mx + ux * (arrowSize * 0.65), y: my + uy * (arrowSize * 0.65) };
    const baseX = mx - ux * (arrowSize * 0.55);
    const baseY = my - uy * (arrowSize * 0.55);
    const wing = arrowSize * 0.56;
    heads.push([
      tip,
      { x: baseX + px * wing, y: baseY + py * wing },
      { x: baseX - px * wing, y: baseY - py * wing },
    ]);
  }
  return heads;
}

/**
 * Prepare geometry records for every base tile rule plus the Seed Patch.
 */
function buildRuleSheetCardsData(state) {
  const n = state.n;
  const ex = state.explorer || {};
  const tileMap = new Map((state.tiles || []).map((t) => [t.id, t]));
  const snip = ex.snipBoundaryEnds !== false;
  const offsetW = ex.offsetWidth ?? 0.14;
  const curveMode = ex.curveMode || 'tree';
  const showTree = ex.showTree !== false;
  const showCurves = ex.showCurves !== false;
  const showTiles = ex.showTiles !== false;
  const autoColor = ex.autoColor !== false;
  const curveColor = ex.curveColor || '#6D28D9';
  const smooth = ex.bezierSmooth !== false;
  const tension = ex.bezierTension ?? 0.78;
  const allowOverhangs = !!state.allowOverhangs;

  const cards = [];

  for (const tile of state.tiles || []) {
    const rule = state.rules?.[tile.id] || { placements: [] };
    const placements = rule.placements || [];
    const parentVerts = getTileBaseCartesian(tile, n);
    const targetPoly = getEnlargedTargetCartesian(tile, state.inflation, n);
    const overlapInfo = analyzeRuleOverlaps(tile, rule, tileMap, state.inflation, n);

    // Parent decoration geometry
    const parentTreeEdges = [];
    const parentPortPts = [];
    const parentCenter = parentVerts.length ? getTileCenterCartesian(tile, n) : { x: 0, y: 0 };
    if (tile.tree?.ports?.length) {
      for (const p of tile.tree.ports) {
        const pt = getTilePortCartesian(tile, p, n);
        parentPortPts.push(pt);
        parentTreeEdges.push({ a: parentCenter, b: pt });
      }
    }
    const parentPathChains = (tile.paths || [])
      .map((p) => ({
        points: (p.points || []).map((cp) => cycToCartesian(cp, n)),
        closed: false,
      }))
      .filter((c) => c.points.length > 0);

    let parentTreeLoops = [];
    if (parentTreeEdges.length > 0 && (curveMode === 'tree' || curveMode === 'both') && parentVerts.length >= 2) {
      const single = [
        {
          uid: `p_${tile.id}`,
          tileId: tile.id,
          tile,
          origin: { x: 0, y: 0 },
          scale: 1,
          angleRad: 0,
          reflected: false,
          reversePath: false,
          vertices: parentVerts,
        },
      ];
      parentTreeLoops = buildTreeAndContours(single, n, offsetW, { snipBoundaryEnds: snip }).loops;
    }

    // Rule child instances + trees + curves
    const { instances } = expandSubstitutions(placements, state.tiles, {}, state.inflation, 0, n, {
      deduplicate: allowOverhangs,
    });

    const hasRuleTree = instances.some((inst) => (inst.tile?.tree?.ports?.length || 0) > 0);
    const hasRulePaths = instances.some((inst) =>
      (inst.tile?.paths || []).some((p) => (p.points || []).length > 0)
    );
    const useTree = hasRuleTree && (curveMode !== 'path' || !hasRulePaths);
    const usePaths = hasRulePaths && (curveMode !== 'tree' || !hasRuleTree);

    const treeRes = useTree
      ? buildTreeAndContours(instances, n, offsetW, { snipBoundaryEnds: snip })
      : { edges: [], loops: [] };
    const pathRes = usePaths ? buildDirectedPaths(instances, n) : { chains: [] };

    const parentPts = [...parentVerts];
    for (const l of parentTreeLoops) parentPts.push(...l.points);
    for (const c of parentPathChains) parentPts.push(...c.points);

    const subPts = [...targetPoly];
    for (const inst of instances) subPts.push(...inst.vertices);
    for (const l of treeRes.loops) subPts.push(...l.points);
    for (const c of pathRes.chains) subPts.push(...c.points);

    const overhangCount = overlapInfo.overlappingUids.size;
    const metaParts = [
      `${parentVerts.length}v`,
      `${placements.length} child${placements.length === 1 ? '' : 'ren'}`,
    ];
    if (allowOverhangs && overhangCount > 0) {
      metaParts.push(`${overhangCount} overhang${overhangCount === 1 ? '' : 's'}`);
    }

    cards.push({
      kind: 'rule',
      id: tile.id,
      title: tile.name || tile.id,
      meta: metaParts.join(' · '),
      parentTile: tile,
      parentVerts,
      parentBounds: computeBounds(parentPts),
      parentCenter,
      parentTreeEdges: useTree && showTree ? parentTreeEdges : [],
      parentTreeLoops: useTree && showCurves ? parentTreeLoops : [],
      parentPathChains: usePaths && showCurves ? parentPathChains : [],
      targetPoly,
      instances,
      overhangingUids: overlapInfo.overlappingUids,
      subBounds: computeBounds(subPts),
      treeEdges: useTree && showTree ? treeRes.edges : [],
      treeLoops: useTree && showCurves ? treeRes.loops : [],
      pathChains: usePaths && showCurves ? pathRes.chains : [],
      showArrows: usePaths || !!ex.showCurveArrows,
    });
  }

  // Append Seed Patch card so the full tiling definition is self-contained on the sheet
  if (state.seedPatch && state.seedPatch.length > 0) {
    const { instances } = expandSubstitutions(
      state.seedPatch,
      state.tiles,
      {},
      state.inflation,
      0,
      n,
      { deduplicate: allowOverhangs }
    );
    const hasTree = instances.some((inst) => (inst.tile?.tree?.ports?.length || 0) > 0);
    const hasPaths = instances.some((inst) =>
      (inst.tile?.paths || []).some((p) => (p.points || []).length > 0)
    );
    const useTree = hasTree && (curveMode !== 'path' || !hasPaths);
    const usePaths = hasPaths && (curveMode !== 'tree' || !hasTree);
    const treeRes = useTree
      ? buildTreeAndContours(instances, n, offsetW, { snipBoundaryEnds: snip })
      : { edges: [], loops: [] };
    const pathRes = usePaths ? buildDirectedPaths(instances, n) : { chains: [] };

    const pts = [];
    for (const inst of instances) pts.push(...inst.vertices);
    for (const l of treeRes.loops) pts.push(...l.points);
    for (const c of pathRes.chains) pts.push(...c.points);

    cards.push({
      kind: 'seed',
      id: '__seed_patch__',
      title: 'Seed Patch (Depth 0)',
      meta: `${instances.length} tile${instances.length === 1 ? '' : 's'}`,
      instances,
      overhangingUids: new Set(),
      subBounds: computeBounds(pts),
      treeEdges: useTree && showTree ? treeRes.edges : [],
      treeLoops: useTree && showCurves ? treeRes.loops : [],
      pathChains: usePaths && showCurves ? pathRes.chains : [],
      showArrows: usePaths || !!ex.showCurveArrows,
    });
  }

  return {
    cards,
    style: {
      showTiles,
      autoColor,
      curveColor,
      smooth,
      tension,
      allowOverhangs,
      lambdaLabel: state.inflation?.label || `${(state.inflation?.scale || 2).toFixed(4)}`,
      lambdaScale: state.inflation?.scale || 2,
      projectName: state.projectName || state.name || 'Cyclotome Project',
      n,
      tileCount: (state.tiles || []).length,
    },
  };
}

/**
 * Compute world-to-box mapping (y-down coordinates) fitting bounds inside a rect.
 */
function makeBoxMapper(bounds, boxX, boxY, boxW, boxH, padFrac = 0.12, maxScale = Infinity) {
  const usableW = Math.max(10, boxW * (1 - padFrac * 2));
  const usableH = Math.max(10, boxH * (1 - padFrac * 2));
  const scale = Math.min(usableW / bounds.w, usableH / bounds.h, maxScale);
  const cx = boxX + boxW * 0.5;
  const cy = boxY + boxH * 0.5;
  return {
    scale,
    mapPt(p) {
      return {
        x: cx + (p.x - bounds.cx) * scale,
        y: cy - (p.y - bounds.cy) * scale,
      };
    },
  };
}

/**
 * Build a clean, layered vector SVG string containing all substitution rules + Seed Patch.
 */
export function buildSubstitutionSheetSVG(state) {
  const { cards, style } = buildRuleSheetCardsData(state);
  const count = cards.length;
  const cols = count <= 1 ? 1 : count <= 6 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(count / cols));

  const margin = 36;
  const headerH = 56;
  const gap = 18;
  const cardW = cols === 1 ? 640 : cols === 2 ? 480 : 380;
  const cardH = cols === 1 ? 300 : cols === 2 ? 236 : 210;
  const cardHeaderH = 28;

  const svgW = margin * 2 + cols * cardW + (cols - 1) * gap;
  const svgH = margin * 2 + headerH + rows * cardH + (rows - 1) * gap;

  const metaLine = [
    `n = ${style.n} (ζ = ${(180 / style.n).toFixed(1)}°)`,
    `λ = ${style.lambdaLabel}`,
    `${style.tileCount} tile${style.tileCount === 1 ? '' : 's'}`,
    style.allowOverhangs ? 'Overhang Mode (merge duplicates)' : 'Edge-to-edge',
  ].join(' · ');

  const cardBgParts = [];
  const tileParts = [];
  const targetParts = [];
  const treeParts = [];
  const curveParts = [];
  const labelParts = [];

  const drawCurveListSvg = (loops, isPath, mapper, showArrows, cardStrokeW) => {
    for (const loop of loops) {
      if (loop.points.length === 1) {
        const sp = mapper.mapPt(loop.points[0]);
        curveParts.push(
          `    <circle cx="${sp.x.toFixed(2)}" cy="${sp.y.toFixed(2)}" r="2.6" fill="${style.curveColor}" stroke="none" />`
        );
        continue;
      }
      const d = curveLoopToSvgPath(
        loop.points,
        loop.closed,
        style.smooth,
        style.tension,
        (p) => mapper.mapPt(p)
      );
      if (d) {
        curveParts.push(`    <path d="${d}" stroke-width="${cardStrokeW.toFixed(2)}" />`);
      }
      if (showArrows && isPath) {
        const heads = computeArrowTriangles(loop.points, loop.closed, (p) => mapper.mapPt(p), {
          size: Math.max(4.6, cardStrokeW * 3.0),
          minSegPx: 11,
          maxArrows: 40,
        });
        for (const tri of heads) {
          const pts = tri.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(' ');
          curveParts.push(`    <polygon points="${pts}" fill="${style.curveColor}" stroke="none" />`);
        }
      }
    }
  };

  cards.forEach((card, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = margin + col * (cardW + gap);
    const y = margin + headerH + row * (cardH + gap);

    // Card frame & header bar
    cardBgParts.push(
      `    <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="8" fill="#FAFBFD" stroke="#CBD5E1" stroke-width="1" />`
    );
    cardBgParts.push(
      `    <line x1="${x}" y1="${y + cardHeaderH}" x2="${x + cardW}" y2="${y + cardHeaderH}" stroke="#E2E8F0" stroke-width="1" />`
    );
    labelParts.push(
      `    <text x="${x + 12}" y="${y + 18}" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600" fill="#0F172A">${escapeXml(card.title)}</text>`
    );
    labelParts.push(
      `    <text x="${x + cardW - 12}" y="${y + 18}" text-anchor="end" font-family="ui-monospace, monospace" font-size="10" fill="#64748B">${escapeXml(card.meta)}</text>`
    );

    const bodyY = y + cardHeaderH + 4;
    const bodyH = cardH - cardHeaderH - 8;

    if (card.kind === 'rule') {
      const parentBoxX = x + 10;
      const parentBoxW = Math.round(cardW * 0.28);
      const arrowX1 = parentBoxX + parentBoxW + 6;
      const arrowW = Math.round(cardW * 0.08);
      const arrowX2 = arrowX1 + arrowW;
      const subBoxX = arrowX2 + 6;
      const subBoxW = x + cardW - 10 - subBoxX;

      const subMapper = makeBoxMapper(card.subBounds, subBoxX, bodyY, subBoxW, bodyH, 0.11);
      // Keep parent tile visually proportional (slightly larger than 1/lambda if lambda is huge so it stays legible)
      const proportionalMax = subMapper.scale * Math.min(2.1, Math.max(1.25, style.lambdaScale * 0.72));
      const parentMapper = makeBoxMapper(
        card.parentBounds,
        parentBoxX,
        bodyY,
        parentBoxW,
        bodyH,
        0.16,
        proportionalMax
      );

      // 1. Parent tile shape
      if (card.parentVerts.length >= 3) {
        const pts = card.parentVerts
          .map((v) => {
            const sp = parentMapper.mapPt(v);
            return `${sp.x.toFixed(2)},${sp.y.toFixed(2)}`;
          })
          .join(' ');
        const fill = style.showTiles ? (style.autoColor ? card.parentTile.color || '#DBEAFE' : '#FFFFFF') : 'none';
        tileParts.push(`    <polygon points="${pts}" fill="${fill}" stroke="#0F172A" stroke-width="1.15" />`);
      } else if (card.parentVerts.length === 2) {
        const a = parentMapper.mapPt(card.parentVerts[0]);
        const b = parentMapper.mapPt(card.parentVerts[1]);
        tileParts.push(
          `    <line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#0F172A" stroke-width="1.5" />`
        );
      }
      // Base point #0 marker on parent tile
      if (card.parentVerts.length >= 1) {
        const p0 = parentMapper.mapPt(card.parentVerts[0]);
        targetParts.push(
          `    <circle cx="${p0.x.toFixed(2)}" cy="${p0.y.toFixed(2)}" r="2.4" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="0.8" />`
        );
      }
      // Parent tree & curves
      for (const e of card.parentTreeEdges) {
        const a = parentMapper.mapPt(e.a);
        const b = parentMapper.mapPt(e.b);
        treeParts.push(
          `    <line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" />`
        );
      }
      drawCurveListSvg(card.parentTreeLoops, false, parentMapper, false, 1.45);
      drawCurveListSvg(card.parentPathChains, true, parentMapper, card.showArrows, 1.65);

      // 2. Center arrow (--x lambda-->)
      const midY = bodyY + bodyH * 0.5;
      cardBgParts.push(
        `    <line x1="${arrowX1}" y1="${midY.toFixed(1)}" x2="${(arrowX2 - 4).toFixed(1)}" y2="${midY.toFixed(1)}" stroke="#64748B" stroke-width="1.4" />`
      );
      cardBgParts.push(
        `    <polygon points="${arrowX2.toFixed(1)},${midY.toFixed(1)} ${(arrowX2 - 6).toFixed(1)},${(midY - 3.5).toFixed(1)} ${(arrowX2 - 6).toFixed(1)},${(midY + 3.5).toFixed(1)}" fill="#64748B" />`
      );
      labelParts.push(
        `    <text x="${((arrowX1 + arrowX2) * 0.5).toFixed(1)}" y="${(midY - 7).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="#1D4ED8">×λ</text>`
      );

      // 3. Substitution child tiles
      for (const inst of card.instances) {
        const isOv = style.allowOverhangs && card.overhangingUids.has(inst.uid);
        const stroke = isOv ? '#0284C7' : '#334155';
        const dashAttr = isOv ? ' stroke-dasharray="3 2"' : '';
        if (inst.vertices.length >= 3) {
          const pts = inst.vertices
            .map((v) => {
              const sp = subMapper.mapPt(v);
              return `${sp.x.toFixed(2)},${sp.y.toFixed(2)}`;
            })
            .join(' ');
          const fill = style.showTiles ? (style.autoColor ? inst.tile?.color || '#F1F5F9' : '#FFFFFF') : 'none';
          tileParts.push(
            `    <polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="0.9"${dashAttr} />`
          );
        } else if (inst.vertices.length === 2) {
          const a = subMapper.mapPt(inst.vertices[0]);
          const b = subMapper.mapPt(inst.vertices[1]);
          tileParts.push(
            `    <line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="${stroke}" stroke-width="1.3" />`
          );
        }
      }

      // Enlarged target outline (dashed blueprint)
      if (card.targetPoly.length >= 3) {
        const pts = card.targetPoly
          .map((v) => {
            const sp = subMapper.mapPt(v);
            return `${sp.x.toFixed(2)},${sp.y.toFixed(2)}`;
          })
          .join(' ');
        targetParts.push(
          `    <polygon points="${pts}" fill="none" stroke="#1D4ED8" stroke-width="1.35" stroke-dasharray="4.5 3" opacity="0.88" />`
        );
      } else if (card.targetPoly.length === 2) {
        const a = subMapper.mapPt(card.targetPoly[0]);
        const b = subMapper.mapPt(card.targetPoly[1]);
        targetParts.push(
          `    <line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#1D4ED8" stroke-width="1.35" stroke-dasharray="4.5 3" opacity="0.88" />`
        );
      }

      if (card.instances.length === 0) {
        labelParts.push(
          `    <text x="${(subBoxX + subBoxW * 0.5).toFixed(1)}" y="${(bodyY + bodyH * 0.5 + 3).toFixed(1)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#94A3B8">No rule placements</text>`
        );
      }

      // Substitution trees & curves
      for (const e of card.treeEdges) {
        const a = subMapper.mapPt(e.a);
        const b = subMapper.mapPt(e.b);
        treeParts.push(
          `    <line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" />`
        );
      }
      drawCurveListSvg(card.treeLoops, false, subMapper, false, 1.5);
      drawCurveListSvg(card.pathChains, true, subMapper, card.showArrows, 1.7);
    } else {
      // Seed Patch card (full-width body)
      const seedMapper = makeBoxMapper(card.subBounds, x + 12, bodyY, cardW - 24, bodyH, 0.1);
      for (const inst of card.instances) {
        if (inst.vertices.length >= 3) {
          const pts = inst.vertices
            .map((v) => {
              const sp = seedMapper.mapPt(v);
              return `${sp.x.toFixed(2)},${sp.y.toFixed(2)}`;
            })
            .join(' ');
          const fill = style.showTiles ? (style.autoColor ? inst.tile?.color || '#F1F5F9' : '#FFFFFF') : 'none';
          tileParts.push(`    <polygon points="${pts}" fill="${fill}" stroke="#334155" stroke-width="0.95" />`);
        }
      }
      for (const e of card.treeEdges) {
        const a = seedMapper.mapPt(e.a);
        const b = seedMapper.mapPt(e.b);
        treeParts.push(
          `    <line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" />`
        );
      }
      drawCurveListSvg(card.treeLoops, false, seedMapper, false, 1.5);
      drawCurveListSvg(card.pathChains, true, seedMapper, card.showArrows, 1.7);
    }
  });

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">`,
    `  <rect width="100%" height="100%" fill="#FFFFFF" />`,
    `  <g id="header">`,
    `    <text x="${margin}" y="${margin + 18}" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" fill="#0F172A">${escapeXml(style.projectName)} — Substitution Rules</text>`,
    `    <text x="${margin}" y="${margin + 37}" font-family="ui-monospace, monospace" font-size="11" fill="#475569">${escapeXml(metaLine)}</text>`,
    `    <line x1="${margin}" y1="${margin + 48}" x2="${svgW - margin}" y2="${margin + 48}" stroke="#E2E8F0" stroke-width="1" />`,
    `  </g>`,
    `  <g id="cards">`,
    ...cardBgParts,
    `  </g>`,
    `  <g id="tiles" stroke-linejoin="round">`,
    ...tileParts,
    `  </g>`,
    `  <g id="targets" stroke-linejoin="round">`,
    ...targetParts,
    `  </g>`,
    `  <g id="trees" stroke="#047857" stroke-width="1.25" stroke-linecap="round" opacity="0.72">`,
    ...treeParts,
    `  </g>`,
    `  <g id="curves" fill="none" stroke="${style.curveColor}" stroke-linecap="round" stroke-linejoin="round">`,
    ...curveParts,
    `  </g>`,
    `  <g id="labels">`,
    ...labelParts,
    `  </g>`,
    `</svg>`,
  ].join('\n');

  return svg;
}

/**
 * Trigger browser Blob download for the Substitution Rules Sheet SVG.
 */
export function exportSubstitutionSheetSVG(state) {
  const svg = buildSubstitutionSheetSVG(state);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${slugify(state.projectName)}-substitution-rules.svg`);
}

/**
 * Emit a polyline or smooth quadratic Bezier loop into a PDF content stream (y-up PDF points).
 * Converts each quadratic Bezier Q(c, e) from s into an exact cubic Bezier c(c1, c2, e).
 */
function curveLoopToPdfOps(points, closed, smooth, tension, mapToPdfPt) {
  if (!points || points.length < 2) return '';
  const sPts = points.map(mapToPdfPt);
  const m = sPts.length;
  const f2 = (v) => v.toFixed(2);
  const ops = [];

  const quadToCubic = (sx, sy, qx, qy, ex, ey) => {
    const c1x = sx + (2 / 3) * (qx - sx);
    const c1y = sy + (2 / 3) * (qy - sy);
    const c2x = ex + (2 / 3) * (qx - ex);
    const c2y = ey + (2 / 3) * (qy - ey);
    return `${f2(c1x)} ${f2(c1y)} ${f2(c2x)} ${f2(c2y)} ${f2(ex)} ${f2(ey)} c`;
  };

  if (!smooth || tension <= 0.02 || m < 3) {
    ops.push(`${f2(sPts[0].x)} ${f2(sPts[0].y)} m`);
    for (let i = 1; i < m; i++) {
      ops.push(`${f2(sPts[i].x)} ${f2(sPts[i].y)} l`);
    }
    ops.push(closed ? 's' : 'S');
    return ops.join('\n');
  }

  const f = Math.max(0.05, Math.min(0.5, tension * 0.5));
  if (closed) {
    const startPrev = sPts[m - 1];
    const startCur = sPts[0];
    const p0x = startCur.x + (startPrev.x - startCur.x) * f;
    const p0y = startCur.y + (startPrev.y - startCur.y) * f;
    ops.push(`${f2(p0x)} ${f2(p0y)} m`);
    for (let i = 0; i < m; i++) {
      const prev = sPts[(i - 1 + m) % m];
      const cur = sPts[i];
      const next = sPts[(i + 1) % m];
      const inX = cur.x + (prev.x - cur.x) * f;
      const inY = cur.y + (prev.y - cur.y) * f;
      const outX = cur.x + (next.x - cur.x) * f;
      const outY = cur.y + (next.y - cur.y) * f;
      ops.push(`${f2(inX)} ${f2(inY)} l`);
      ops.push(quadToCubic(inX, inY, cur.x, cur.y, outX, outY));
    }
    ops.push('s');
  } else {
    ops.push(`${f2(sPts[0].x)} ${f2(sPts[0].y)} m`);
    for (let i = 1; i < m - 1; i++) {
      const prev = sPts[i - 1];
      const cur = sPts[i];
      const next = sPts[i + 1];
      const inX = cur.x + (prev.x - cur.x) * f;
      const inY = cur.y + (prev.y - cur.y) * f;
      const outX = cur.x + (next.x - cur.x) * f;
      const outY = cur.y + (next.y - cur.y) * f;
      ops.push(`${f2(inX)} ${f2(inY)} l`);
      ops.push(quadToCubic(inX, inY, cur.x, cur.y, outX, outY));
    }
    ops.push(`${f2(sPts[m - 1].x)} ${f2(sPts[m - 1].y)} l`);
    ops.push('S');
  }

  return ops.join('\n');
}

/**
 * Build a multi-page, spec-compliant vector PDF (Uint8Array) of all substitution rules.
 * Uses US Letter Portrait (612 x 792 pt), auto-paginating cleanly with 2 columns x 3-4 rows per page.
 */
export function buildSubstitutionSheetPDF(state) {
  const { cards, style } = buildRuleSheetCardsData(state);

  const pageW = 612;
  const pageH = 792;
  const margin = 36;
  const headerH = 48;
  const footerH = 22;
  const gap = 12;

  const cols = cards.length <= 2 ? 1 : 2;
  const rowsPerPage = cards.length <= 2 ? Math.max(1, cards.length) : cards.length <= 6 ? 3 : 4;
  const cardsPerPage = cols * rowsPerPage;
  const totalPages = Math.max(1, Math.ceil(cards.length / cardsPerPage));

  const cardW = (pageW - margin * 2 - (cols - 1) * gap) / cols;
  const availH = pageH - margin * 2 - headerH - footerH;
  const cardH = (availH - (rowsPerPage - 1) * gap) / rowsPerPage;
  const cardHeaderH = 20;

  // Convert y-down layout coordinates into y-up PDF coordinates
  const toPdfY = (yDown) => pageH - yDown;
  const f2 = (v) => v.toFixed(2);
  const rgbFill = (hex) => {
    const [r, g, b] = hexToRgb01(hex);
    return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`;
  };
  const rgbStroke = (hex) => {
    const [r, g, b] = hexToRgb01(hex);
    return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG`;
  };

  const pdfText = (text, x, yDown, font, size, hex, align = 'left') => {
    const clean = toPdfAscii(text);
    // Approximate width for Helvetica/Courier to right-align or center cleanly
    const charW = font === 'F3' ? size * 0.6 : size * 0.51;
    let drawX = x;
    if (align === 'right') drawX = x - clean.length * charW;
    else if (align === 'center') drawX = x - clean.length * charW * 0.5;
    return [
      'BT',
      rgbFill(hex),
      `/${font} ${f2(size)} Tf`,
      `1 0 0 1 ${f2(drawX)} ${f2(toPdfY(yDown))} Tm`,
      `(${pdfEscape(clean)}) Tj`,
      'ET',
    ].join('\n');
  };

  const pdfPoly = (ptsPdf, fillHex, strokeHex, lineW, dash = null) => {
    if (ptsPdf.length < 3) return '';
    const out = ['q', '1 j'];
    if (dash) out.push(`[${dash}] 0 d`);
    if (strokeHex) {
      out.push(rgbStroke(strokeHex));
      out.push(`${f2(lineW)} w`);
    }
    if (fillHex && fillHex !== 'none') {
      out.push(rgbFill(fillHex));
    }
    out.push(`${f2(ptsPdf[0].x)} ${f2(ptsPdf[0].y)} m`);
    for (let i = 1; i < ptsPdf.length; i++) {
      out.push(`${f2(ptsPdf[i].x)} ${f2(ptsPdf[i].y)} l`);
    }
    out.push('h');
    if (fillHex && fillHex !== 'none' && strokeHex) out.push('B');
    else if (fillHex && fillHex !== 'none') out.push('f');
    else out.push('S');
    out.push('Q');
    return out.join('\n');
  };

  const pdfLine = (aPdf, bPdf, strokeHex, lineW, dash = null) => {
    const out = ['q', '1 J'];
    if (dash) out.push(`[${dash}] 0 d`);
    out.push(rgbStroke(strokeHex));
    out.push(`${f2(lineW)} w`);
    out.push(`${f2(aPdf.x)} ${f2(aPdf.y)} m ${f2(bPdf.x)} ${f2(bPdf.y)} l S`);
    out.push('Q');
    return out.join('\n');
  };

  const pdfCircle = (cx, cyPdf, r, fillHex, strokeHex = null, lineW = 0.6) => {
    const k = r * 0.55228475;
    const out = ['q'];
    if (fillHex) out.push(rgbFill(fillHex));
    if (strokeHex) {
      out.push(rgbStroke(strokeHex));
      out.push(`${f2(lineW)} w`);
    }
    out.push(`${f2(cx + r)} ${f2(cyPdf)} m`);
    out.push(`${f2(cx + r)} ${f2(cyPdf + k)} ${f2(cx + k)} ${f2(cyPdf + r)} ${f2(cx)} ${f2(cyPdf + r)} c`);
    out.push(`${f2(cx - k)} ${f2(cyPdf + r)} ${f2(cx - r)} ${f2(cyPdf + k)} ${f2(cx - r)} ${f2(cyPdf)} c`);
    out.push(`${f2(cx - r)} ${f2(cyPdf - k)} ${f2(cx - k)} ${f2(cyPdf - r)} ${f2(cx)} ${f2(cyPdf - r)} c`);
    out.push(`${f2(cx + k)} ${f2(cyPdf - r)} ${f2(cx + r)} ${f2(cyPdf - k)} ${f2(cx + r)} ${f2(cyPdf)} c`);
    out.push(fillHex && strokeHex ? 'B' : fillHex ? 'f' : 'S');
    out.push('Q');
    return out.join('\n');
  };

  const metaLine = [
    `n = ${style.n} (zeta = ${(180 / style.n).toFixed(1)} deg)`,
    `lambda = ${style.lambdaLabel}`,
    `${style.tileCount} tile${style.tileCount === 1 ? '' : 's'}`,
    style.allowOverhangs ? 'Overhang Mode' : 'Edge-to-edge',
  ].join(' | ');

  const pageStreams = [];

  for (let pIdx = 0; pIdx < totalPages; pIdx++) {
    const ops = [];
    // White page background
    ops.push(`1 1 1 rg 0 0 ${pageW} ${pageH} re f`);

    // Header
    ops.push(pdfText(`${style.projectName} - Substitution Rules`, margin, margin + 15, 'F2', 14.5, '#0F172A'));
    ops.push(pdfText(metaLine, margin, margin + 30, 'F3', 8.5, '#475569'));
    ops.push(pdfLine({ x: margin, y: toPdfY(margin + 39) }, { x: pageW - margin, y: toPdfY(margin + 39) }, '#CBD5E1', 0.75));

    // Footer
    ops.push(
      pdfText(
        `Cyclotome Substitution Reference | Page ${pIdx + 1} of ${totalPages}`,
        pageW - margin,
        pageH - margin + 10,
        'F3',
        8,
        '#64748B',
        'right'
      )
    );

    const slice = cards.slice(pIdx * cardsPerPage, (pIdx + 1) * cardsPerPage);

    const emitCurvesPdf = (loops, isPath, mapper, showArrows, strokeW) => {
      const mapToPdf = (pt) => {
        const s = mapper.mapPt(pt);
        return { x: s.x, y: toPdfY(s.y) };
      };
      for (const loop of loops) {
        if (loop.points.length === 1) {
          const sp = mapToPdf(loop.points[0]);
          ops.push(pdfCircle(sp.x, sp.y, 1.8, style.curveColor));
          continue;
        }
        const pathOps = curveLoopToPdfOps(loop.points, loop.closed, style.smooth, style.tension, mapToPdf);
        if (pathOps) {
          ops.push('q', '1 J 1 j', rgbStroke(style.curveColor), `${f2(strokeW)} w`, pathOps, 'Q');
        }
        if (showArrows && isPath) {
          const heads = computeArrowTriangles(loop.points, loop.closed, (pt) => mapper.mapPt(pt), {
            size: Math.max(4.2, strokeW * 3.2),
            minSegPx: 9,
            maxArrows: 36,
          });
          for (const tri of heads) {
            ops.push(
              pdfPoly(
                tri.map((pt) => ({ x: pt.x, y: toPdfY(pt.y) })),
                style.curveColor,
                null,
                0
              )
            );
          }
        }
      }
    };

    slice.forEach((card, localIdx) => {
      const col = localIdx % cols;
      const row = Math.floor(localIdx / cols);
      const x = margin + col * (cardW + gap);
      const y = margin + headerH + row * (cardH + gap);

      // Card box
      ops.push(
        `q ${rgbFill('#FAFBFD')} ${rgbStroke('#CBD5E1')} 0.7 w ${f2(x)} ${f2(toPdfY(y + cardH))} ${f2(cardW)} ${f2(cardH)} re B Q`
      );
      ops.push(
        pdfLine(
          { x, y: toPdfY(y + cardHeaderH) },
          { x: x + cardW, y: toPdfY(y + cardHeaderH) },
          '#E2E8F0',
          0.6
        )
      );
      ops.push(pdfText(card.title, x + 8, y + 13.5, 'F2', 9.5, '#0F172A'));
      ops.push(pdfText(card.meta, x + cardW - 8, y + 13.5, 'F3', 7.5, '#64748B', 'right'));

      const bodyY = y + cardHeaderH + 4;
      const bodyH = cardH - cardHeaderH - 8;

      if (card.kind === 'rule') {
        const parentBoxX = x + 6;
        const parentBoxW = cardW * 0.28;
        const arrowX1 = parentBoxX + parentBoxW + 4;
        const arrowW = cardW * 0.08;
        const arrowX2 = arrowX1 + arrowW;
        const subBoxX = arrowX2 + 4;
        const subBoxW = x + cardW - 6 - subBoxX;

        const subMapper = makeBoxMapper(card.subBounds, subBoxX, bodyY, subBoxW, bodyH, 0.11);
        const proportionalMax = subMapper.scale * Math.min(2.1, Math.max(1.25, style.lambdaScale * 0.72));
        const parentMapper = makeBoxMapper(
          card.parentBounds,
          parentBoxX,
          bodyY,
          parentBoxW,
          bodyH,
          0.16,
          proportionalMax
        );
        const pMapPdf = (pt) => {
          const s = parentMapper.mapPt(pt);
          return { x: s.x, y: toPdfY(s.y) };
        };
        const sMapPdf = (pt) => {
          const s = subMapper.mapPt(pt);
          return { x: s.x, y: toPdfY(s.y) };
        };

        // Parent tile
        if (card.parentVerts.length >= 3) {
          const fill = style.showTiles ? (style.autoColor ? card.parentTile.color || '#DBEAFE' : '#FFFFFF') : 'none';
          ops.push(pdfPoly(card.parentVerts.map(pMapPdf), fill, '#0F172A', 0.85));
        } else if (card.parentVerts.length === 2) {
          ops.push(pdfLine(pMapPdf(card.parentVerts[0]), pMapPdf(card.parentVerts[1]), '#0F172A', 1.1));
        }
        if (card.parentVerts.length >= 1) {
          const p0 = pMapPdf(card.parentVerts[0]);
          ops.push(pdfCircle(p0.x, p0.y, 1.8, '#1D4ED8', '#FFFFFF', 0.5));
        }
        for (const e of card.parentTreeEdges) {
          ops.push(pdfLine(pMapPdf(e.a), pMapPdf(e.b), '#047857', 0.85));
        }
        emitCurvesPdf(card.parentTreeLoops, false, parentMapper, false, 1.05);
        emitCurvesPdf(card.parentPathChains, true, parentMapper, card.showArrows, 1.2);

        // Arrow
        const midY = bodyY + bodyH * 0.5;
        ops.push(pdfLine({ x: arrowX1, y: toPdfY(midY) }, { x: arrowX2 - 3, y: toPdfY(midY) }, '#64748B', 0.9));
        ops.push(
          pdfPoly(
            [
              { x: arrowX2, y: toPdfY(midY) },
              { x: arrowX2 - 4.5, y: toPdfY(midY - 2.6) },
              { x: arrowX2 - 4.5, y: toPdfY(midY + 2.6) },
            ],
            '#64748B',
            null,
            0
          )
        );
        ops.push(pdfText('x L', (arrowX1 + arrowX2) * 0.5, midY - 5.5, 'F3', 7, '#1D4ED8', 'center'));

        // Child tiles
        for (const inst of card.instances) {
          const isOv = style.allowOverhangs && card.overhangingUids.has(inst.uid);
          const stroke = isOv ? '#0284C7' : '#334155';
          const dash = isOv ? '2.4 1.6' : null;
          if (inst.vertices.length >= 3) {
            const fill = style.showTiles ? (style.autoColor ? inst.tile?.color || '#F1F5F9' : '#FFFFFF') : 'none';
            ops.push(pdfPoly(inst.vertices.map(sMapPdf), fill, stroke, 0.65, dash));
          } else if (inst.vertices.length === 2) {
            ops.push(pdfLine(sMapPdf(inst.vertices[0]), sMapPdf(inst.vertices[1]), stroke, 0.95));
          }
        }

        // Target outline (dashed blueprint)
        if (card.targetPoly.length >= 3) {
          ops.push(pdfPoly(card.targetPoly.map(sMapPdf), 'none', '#1D4ED8', 1.0, '3.5 2.2'));
        } else if (card.targetPoly.length === 2) {
          ops.push(pdfLine(sMapPdf(card.targetPoly[0]), sMapPdf(card.targetPoly[1]), '#1D4ED8', 1.0, '3.5 2.2'));
        }

        if (card.instances.length === 0) {
          ops.push(pdfText('No rule placements', subBoxX + subBoxW * 0.5, bodyY + bodyH * 0.5 + 3, 'F1', 8, '#94A3B8', 'center'));
        }

        // Rule tree & curves
        for (const e of card.treeEdges) {
          ops.push(pdfLine(sMapPdf(e.a), sMapPdf(e.b), '#047857', 0.85));
        }
        emitCurvesPdf(card.treeLoops, false, subMapper, false, 1.1);
        emitCurvesPdf(card.pathChains, true, subMapper, card.showArrows, 1.25);
      } else {
        // Seed Patch card
        const seedMapper = makeBoxMapper(card.subBounds, x + 8, bodyY, cardW - 16, bodyH, 0.1);
        const sMapPdf = (pt) => {
          const s = seedMapper.mapPt(pt);
          return { x: s.x, y: toPdfY(s.y) };
        };
        for (const inst of card.instances) {
          if (inst.vertices.length >= 3) {
            const fill = style.showTiles ? (style.autoColor ? inst.tile?.color || '#F1F5F9' : '#FFFFFF') : 'none';
            ops.push(pdfPoly(inst.vertices.map(sMapPdf), fill, '#334155', 0.7));
          }
        }
        for (const e of card.treeEdges) {
          ops.push(pdfLine(sMapPdf(e.a), sMapPdf(e.b), '#047857', 0.85));
        }
        emitCurvesPdf(card.treeLoops, false, seedMapper, false, 1.1);
        emitCurvesPdf(card.pathChains, true, seedMapper, card.showArrows, 1.25);
      }
    });

    pageStreams.push(ops.join('\n'));
  }

  // Assemble spec-compliant %PDF-1.4 document with exact byte offsets in xref table
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length; // 1-indexed PDF object number
  };

  // Reserve 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold, 5: F3 Courier
  addObj(''); // 1 placeholder
  addObj(''); // 2 placeholder
  addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>');

  const pageObjIds = [];
  const encoder = new TextEncoder();

  for (const streamStr of pageStreams) {
    const streamBytes = encoder.encode(streamStr);
    const contentId = addObj(`<< /Length ${streamBytes.length} >>\nstream\n${streamStr}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageObjIds.push(pageId);
  }

  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>`;

  const chunks = [];
  let offset = 0;
  const pushStr = (s) => {
    const b = encoder.encode(s);
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(offset);
    pushStr(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
  }

  const xrefOffset = offset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= objects.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

/**
 * Trigger browser Blob download for the multi-page vector Substitution Rules Sheet PDF.
 */
export function exportSubstitutionSheetPDF(state) {
  const bytes = buildSubstitutionSheetPDF(state);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  triggerDownload(blob, `${slugify(state.projectName)}-substitution-rules.pdf`);
}
