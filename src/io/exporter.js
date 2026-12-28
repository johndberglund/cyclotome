/**
 * Local File Export & Import Suite
 *
 * Supports:
 * - Full Project / Collection / Tile / Patch JSON in Cyclotomic or Cartesian format
 * - Layered publication-grade SVG (tiles, trees, continuous Bezier curves)
 * - High-DPI PNG canvas capture
 * - Joined Curve Coordinates JSON
 */

import { cycFromCoeffs, cycToCartesian, cycToUnreducedSteps, cycZero } from '../math/cyclotomic.js';
import { buildDirectedPaths, expandSubstitutions } from '../engine/substitution.js';
import { buildTreeAndContours, curveLoopToSvgPath } from '../engine/treeTracer.js';
import { USER_GUIDE_PDF_BASE64 } from '../data/userGuidePdf.js';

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

function slugify(name) {
  return (name || 'cyclotome')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Serialize a CycPoint into either exact Cyclotomic JSON or Cartesian JSON.
 */
function serializePoint(pt, n, format) {
  if (format === 'cartesian') {
    const c = cycToCartesian(pt, n);
    return { x: Number(c.x.toFixed(6)), y: Number(c.y.toFixed(6)) };
  }
  const out = { coeffs: pt.coeffs, denom: pt.denom || 1 };
  const steps = cycToUnreducedSteps(pt, n);
  if (steps) out.steps = steps;
  return out;
}

export function exportProjectJSON(state, format = 'cyclotomic') {
  const n = state.n;
  const payload = {
    schema: 'cyclotome-project-v1',
    coordinateFormat: format,
    name: state.projectName,
    n,
    allowOverhangs: !!state.allowOverhangs,
    inflation:
      format === 'cartesian'
        ? { scale: state.inflation.scale, angleRad: state.inflation.angleRad, label: state.inflation.label }
        : state.inflation,
    tiles: state.tiles.map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      kind: t.kind,
      baseIndex: t.baseIndex || 0,
      showOrientationMark: !!t.showOrientationMark,
      vertices: (t.vertices || []).map((v) => serializePoint(v, n, format)),
      tree: t.tree
        ? {
            center: serializePoint(t.tree.center, n, format),
            ports: t.tree.ports || [],
          }
        : null,
      paths: (t.paths || []).map((p) => ({
        directed: p.directed !== false,
        points: (p.points || []).map((pt) => serializePoint(pt, n, format)),
      })),
    })),
    rules: Object.fromEntries(
      Object.entries(state.rules).map(([tid, rule]) => [
        tid,
        {
          placements: (rule.placements || []).map((pl) => ({
            uid: pl.uid,
            tileId: pl.tileId,
            origin: serializePoint(pl.origin, n, format),
            rotation: pl.rotation || 0,
            reflected: !!pl.reflected,
            reversePath: !!pl.reversePath,
          })),
        },
      ])
    ),
    seedPatch: state.seedPatch.map((pl) => ({
      uid: pl.uid,
      tileId: pl.tileId,
      origin: serializePoint(pl.origin, n, format),
      rotation: pl.rotation || 0,
      reflected: !!pl.reflected,
      reversePath: !!pl.reversePath,
    })),
    defaultExplorer: state.explorer?.curveMode
      ? {
          curveMode: state.explorer.curveMode,
          iterationDepth: state.explorer.iterationDepth,
        }
      : undefined,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${slugify(state.projectName)}-${format}.json`);
}

export function exportSingleTileJSON(tile, n, format = 'cyclotomic') {
  const payload = {
    schema: 'cyclotome-tile-v1',
    coordinateFormat: format,
    n,
    tile: {
      id: tile.id,
      name: tile.name,
      color: tile.color,
      kind: tile.kind,
      showOrientationMark: !!tile.showOrientationMark,
      vertices: (tile.vertices || []).map((v) => serializePoint(v, n, format)),
      tree: tile.tree
        ? {
            center: serializePoint(tile.tree.center, n, format),
            ports: tile.tree.ports || [],
          }
        : null,
      paths: (tile.paths || []).map((p) => ({
        directed: p.directed !== false,
        points: (p.points || []).map((pt) => serializePoint(pt, n, format)),
      })),
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${slugify(tile.name)}-${format}.json`);
}

export function exportPatchJSON(placements, name, n, format = 'cyclotomic') {
  const payload = {
    schema: 'cyclotome-patch-v1',
    coordinateFormat: format,
    n,
    name,
    placements: placements.map((pl) => ({
      uid: pl.uid,
      tileId: pl.tileId,
      origin: serializePoint(pl.origin, n, format),
      rotation: pl.rotation || 0,
      reflected: !!pl.reflected,
      reversePath: !!pl.reversePath,
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${slugify(name)}-patch-${format}.json`);
}

export function exportCurveCoordinatesJSON(state) {
  const { instances } = expandSubstitutions(
    state.seedPatch,
    state.tiles,
    state.rules,
    state.inflation,
    state.explorer.iterationDepth,
    state.n,
    { deduplicate: !!state.allowOverhangs }
  );

  const treeRes =
    state.explorer.curveMode === 'tree' || state.explorer.curveMode === 'both'
      ? buildTreeAndContours(instances, state.n, state.explorer.offsetWidth, {
          snipBoundaryEnds: state.explorer.snipBoundaryEnds !== false,
        })
      : { loops: [], edges: [], collisions: [] };

  const pathRes =
    state.explorer.curveMode === 'path' || state.explorer.curveMode === 'both'
      ? buildDirectedPaths(instances, state.n)
      : { chains: [] };

  const payload = {
    schema: 'cyclotome-curves-v1',
    projectName: state.projectName,
    n: state.n,
    iterationDepth: state.explorer.iterationDepth,
    curveMode: state.explorer.curveMode,
    offsetWidth: state.explorer.offsetWidth,
    bezierSmooth: state.explorer.bezierSmooth,
    treeLoops: treeRes.loops.map((l) => ({
      closed: l.closed,
      points: l.points.map((p) => [Number(p.x.toFixed(5)), Number(p.y.toFixed(5))]),
    })),
    directedPaths: pathRes.chains.map((c) => ({
      closed: c.closed,
      points: c.points.map((p) => [Number(p.x.toFixed(5)), Number(p.y.toFixed(5))]),
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${slugify(state.projectName)}-curves-L${state.explorer.iterationDepth}.json`);
}

/**
 * Export layered vector SVG directly from exact expanded geometry.
 */
export function exportSubstitutedSVG(state) {
  const ex = state.explorer;
  const { instances } = expandSubstitutions(
    state.seedPatch,
    state.tiles,
    state.rules,
    state.inflation,
    ex.iterationDepth,
    state.n,
    { deduplicate: !!state.allowOverhangs }
  );

  const treeRes =
    ex.curveMode === 'tree' || ex.curveMode === 'both'
      ? buildTreeAndContours(instances, state.n, ex.offsetWidth, {
          snipBoundaryEnds: ex.snipBoundaryEnds !== false,
        })
      : { loops: [], edges: [], collisions: [] };

  const pathRes =
    ex.curveMode === 'path' || ex.curveMode === 'both'
      ? buildDirectedPaths(instances, state.n)
      : { chains: [] };

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const includePt = (p) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  };

  for (const inst of instances) {
    for (const v of inst.vertices) includePt(v);
  }
  for (const l of treeRes.loops) {
    for (const p of l.points) includePt(p);
  }
  for (const c of pathRes.chains) {
    for (const p of c.points) includePt(p);
  }

  if (!Number.isFinite(minX)) {
    minX = -1;
    maxX = 1;
    minY = -1;
    maxY = 1;
  }

  const width = Math.max(0.5, maxX - minX);
  const height = Math.max(0.5, maxY - minY);
  const pad = Math.max(width, height) * 0.08;
  const targetPx = 1200;
  const scale = targetPx / Math.max(width + pad * 2, height + pad * 2);
  const svgW = Math.round((width + pad * 2) * scale);
  const svgH = Math.round((height + pad * 2) * scale);

  const mapPt = (p) => ({
    x: (p.x - minX + pad) * scale,
    y: svgH - (p.y - minY + pad) * scale,
  });

  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">`
  );
  parts.push(`  <rect width="100%" height="100%" fill="#FFFFFF" />`);

  if (ex.showTiles) {
    parts.push(`  <g id="tiles" stroke="#334155" stroke-width="0.9" stroke-linejoin="round">`);
    for (const inst of instances) {
      if (inst.vertices.length >= 3) {
        const ptsStr = inst.vertices
          .map((v) => {
            const s = mapPt(v);
            return `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
          })
          .join(' ');
        const fill = ex.autoColor ? inst.tile?.color || '#F1F5F9' : '#FFFFFF';
        parts.push(`    <polygon points="${ptsStr}" fill="${fill}" />`);
      } else if (inst.vertices.length === 2) {
        const a = mapPt(inst.vertices[0]);
        const b = mapPt(inst.vertices[1]);
        parts.push(
          `    <line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke="#0F172A" stroke-width="1.5" />`
        );
      }
    }
    parts.push(`  </g>`);
  }

  if (ex.showTree && treeRes.edges.length > 0) {
    parts.push(`  <g id="trees" stroke="#047857" stroke-width="1.3" stroke-linecap="round" opacity="0.65">`);
    for (const e of treeRes.edges) {
      const a = mapPt(e.a);
      const b = mapPt(e.b);
      parts.push(
        `    <line x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" />`
      );
    }
    parts.push(`  </g>`);
  }

  if (ex.showCurves) {
    parts.push(
      `  <g id="curves" fill="none" stroke="${ex.curveColor || '#6D28D9'}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">`
    );
    for (const loop of treeRes.loops) {
      const d = curveLoopToSvgPath(loop.points, loop.closed, ex.bezierSmooth, ex.bezierTension, mapPt);
      if (d) parts.push(`    <path d="${d}" />`);
    }
    for (const chain of pathRes.chains) {
      const d = curveLoopToSvgPath(chain.points, chain.closed, ex.bezierSmooth, ex.bezierTension, mapPt);
      if (d) parts.push(`    <path d="${d}" />`);
    }
    parts.push(`  </g>`);
  }

  parts.push(`</svg>`);
  const blob = new Blob([parts.join('\n')], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${slugify(state.projectName)}-L${ex.iterationDepth}.svg`);
}

/**
 * Export the currently visible primary HTML5 Canvas as a crisp PNG image.
 */
export function exportCanvasPNG(canvasEl, filename = 'cyclotome.png') {
  if (!canvasEl) return false;
  canvasEl.toBlob((blob) => {
    if (blob) triggerDownload(blob, filename);
  }, 'image/png');
  return true;
}

/**
 * Parse an uploaded JSON file (project, tile, or patch in cyclotomic format).
 */
export function parseImportedJSON(rawText, currentN) {
  const data = JSON.parse(rawText);
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid JSON structure');
  }

  const normalizeLoadedPoint = (p, n) => {
    if (p && Array.isArray(p.coeffs)) {
      const res = cycFromCoeffs(p.coeffs, p.denom || 1, n);
      if (Array.isArray(p.steps)) res.steps = p.steps;
      return res;
    }
    return cycZero(n);
  };

  const normalizeLoadedPorts = (ports) =>
    (Array.isArray(ports) ? ports : []).map((port) => {
      const base = {
        type: port.type === 'vertex' ? 'vertex' : 'midpoint',
        index: Math.max(0, Math.round(port.index || 0)),
      };
      if (base.type !== 'vertex' && typeof port.t === 'number' && Number.isFinite(port.t)) {
        const clamped = Math.max(0.001, Math.min(0.999, port.t));
        if (Math.abs(clamped - 0.5) > 1e-5) base.t = clamped;
      }
      return base;
    });

  if (data.schema === 'cyclotome-project-v1' || Array.isArray(data.tiles)) {
    const n = Math.max(2, Math.min(24, Math.round(data.n || currentN || 5)));
    if (data.coordinateFormat === 'cartesian') {
      throw new Error(
        'Cartesian JSON files are intended for external plotters/CAD. Import a Cyclotomic JSON file to restore exact algebraic tiles.'
      );
    }
    const tiles = data.tiles.map((t) => ({
      ...t,
      vertices: (t.vertices || []).map((v) => normalizeLoadedPoint(v, n)),
      tree: t.tree
        ? {
            center: normalizeLoadedPoint(t.tree.center, n),
            ports: normalizeLoadedPorts(t.tree.ports),
          }
        : { center: cycZero(n), ports: [] },
      paths: (t.paths || []).map((p) => ({
        directed: p.directed !== false,
        points: (p.points || []).map((pt) => normalizeLoadedPoint(pt, n)),
      })),
    }));

    const rules = {};
    for (const [tid, r] of Object.entries(data.rules || {})) {
      rules[tid] = {
        placements: (r.placements || []).map((pl) => ({
          ...pl,
          origin: normalizeLoadedPoint(pl.origin, n),
        })),
      };
    }

    const seedPatch = (data.seedPatch || []).map((pl) => ({
      ...pl,
      origin: normalizeLoadedPoint(pl.origin, n),
    }));

    return {
      kind: 'project',
      project: {
        id: data.id || `imported_${Date.now()}`,
        name: data.name || 'Imported Cyclotomic Project',
        n,
        allowOverhangs: !!data.allowOverhangs,
        inflation: data.inflation || { scale: 2, angleRad: 0, re: 2, im: 0, cyc: null, label: '2.0000' },
        tiles,
        rules,
        seedPatch,
        defaultExplorer: data.defaultExplorer || undefined,
      },
    };
  }

  if (data.schema === 'cyclotome-tile-v1' && data.tile) {
    const n = data.n || currentN;
    if (data.coordinateFormat === 'cartesian') {
      throw new Error('Please import a Cyclotomic JSON tile file for exact cyclotomic vertices.');
    }
    const t = data.tile;
    return {
      kind: 'tile',
      n,
      tile: {
        ...t,
        id: `tile_${Date.now().toString(36)}`,
        vertices: (t.vertices || []).map((v) => normalizeLoadedPoint(v, n)),
        tree: t.tree
          ? { center: normalizeLoadedPoint(t.tree.center, n), ports: normalizeLoadedPorts(t.tree.ports) }
          : { center: cycZero(n), ports: [] },
        paths: (t.paths || []).map((p) => ({
          directed: p.directed !== false,
          points: (p.points || []).map((pt) => normalizeLoadedPoint(pt, n)),
        })),
      },
    };
  }

  if (data.schema === 'cyclotome-patch-v1' && Array.isArray(data.placements)) {
    const n = data.n || currentN;
    if (data.coordinateFormat === 'cartesian') {
      throw new Error('Please import a Cyclotomic JSON patch file.');
    }
    return {
      kind: 'patch',
      n,
      placements: data.placements.map((pl) => ({
        ...pl,
        origin: normalizeLoadedPoint(pl.origin, n),
      })),
    };
  }

  throw new Error('Unrecognized Cyclotome JSON schema');
}

/**
 * Download the bundled Cyclotome User Guide PDF via an in-memory Blob so it
 * never hits proxy auth redirects or subpath 404s inside preview iframes.
 */
export function exportUserGuidePDF() {
  const binary = atob(USER_GUIDE_PDF_BASE64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'application/pdf' });
  triggerDownload(blob, 'Cyclotome-User-Guide.pdf');
}
