/**
 * Phase 3 — Substitution Explorer, Curves & Tree Tracing (Pure Vanilla JS + HTML5 Canvas)
 *
 * Features:
 * - Split-Screen (Base Tile Interactive Tree/Path Decorator + Substituted Level Canvas) or Full Canvas
 * - Live iteration depth stepping (0..5) with tile/edge/loop counts & safety cap notice
 * - Interactive Tree-Branch port editor: click vertices or edge midpoints on any base tile
 * - Interactive Directed Tile Path editor: click snap points to build/reverse per-tile paths
 * - Bidirectional editing: click any substituted tile to select & decorate its parent base tile
 * - Half-edge +-w/2 offset contour tracing, vertex-collision warnings, and C1 Bezier smoothing
 */

import {
  cycAverage,
  cycToCartesian,
  distCart,
  pointInPolygonCart,
} from '../math/cyclotomic.js';
import {
  buildDirectedPaths,
  expandSubstitutions,
  getTileBaseCartesian,
  getTileCenterCartesian,
  getTilePortCartesian,
} from '../engine/substitution.js';
import { buildTreeAndContours, drawCurveLoopCanvas } from '../engine/treeTracer.js';
import {
  CanvasCamera,
  drawDraftingBackdrop,
  drawTileShapeCanvas,
  renderTileThumbnail,
} from '../canvas/viewport.js';

const CURVE_INKS = [
  { hex: '#6D28D9', name: 'Royal Plum' },
  { hex: '#0F172A', name: 'Drafting Ink' },
  { hex: '#1D4ED8', name: 'Blueprint Cobalt' },
  { hex: '#B45309', name: 'Burnished Gold' },
  { hex: '#047857', name: 'Botanical Emerald' },
];

export function mountPhaseExplorer(container, store) {
  container.innerHTML = `
    <div class="flex flex-1 min-h-0 w-full overflow-hidden">
      <!-- Left Split Pane: Base Tile Tree / Path Decorator (hidden in Full view) -->
      <aside data-role="split-pane" class="w-80 shrink-0 bg-[#F8FAFC] border-r border-[#E2E8F0] flex flex-col min-h-0">
        <div class="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-[#0F172A] truncate">Tile Decorator</h2>
          <div class="inline-flex items-center p-0.5 bg-[#E2E8F0]/70 rounded text-[11px] shrink-0">
            <button data-decmode="tree" class="px-2 py-0.5 rounded whitespace-nowrap">Tree Ports</button>
            <button data-decmode="path" class="px-2 py-0.5 rounded whitespace-nowrap">Tile Path</button>
          </div>
        </div>

        <!-- Compact Tile Selector Strip -->
        <div data-role="tile-strip" class="px-3 py-2 border-b border-[#E2E8F0] flex items-center gap-1.5 overflow-x-auto studio-scroll bg-white"></div>

        <!-- Interactive Base Tile Editor Canvas -->
        <div class="relative h-64 bg-white border-b border-[#E2E8F0] shrink-0">
          <canvas data-role="tile-canvas" class="w-full h-full block cursor-pointer"></canvas>
          <div data-role="tile-hint" class="absolute bottom-2 left-2 right-2 text-[11px] text-[#475569] bg-white/90 border border-[#E2E8F0] rounded px-2 py-1 text-center pointer-events-none">
            Click vertices or edge midpoints to toggle tree branches
          </div>
        </div>

        <!-- Decorator Actions -->
        <div data-role="decorator-controls" class="p-4 flex-1 overflow-y-auto studio-scroll space-y-3 text-xs"></div>
      </aside>

      <!-- Center Substituted Tiling & Curve Canvas -->
      <section class="flex-1 flex flex-col min-w-0 min-h-0 relative bg-white">
        <!-- Workspace Sub-toolbar -->
        <div class="h-11 px-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-4 shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="inline-flex items-center p-0.5 bg-[#E2E8F0]/70 rounded-md">
              <button data-viewmode="split" class="px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors">Split Screen</button>
              <button data-viewmode="single" class="px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors">Full Canvas</button>
            </div>
            <div class="h-4 w-px bg-[#CBD5E1]"></div>
            <div class="flex items-center gap-1.5">
              <span class="text-xs text-[#475569] whitespace-nowrap">Iteration</span>
              <button data-iter="dec" class="w-6 h-6 flex items-center justify-center bg-white border border-[#CBD5E1] rounded text-xs font-medium hover:bg-[#F1F5F9]">−</button>
              <span data-role="iter-val" class="w-6 text-center text-xs font-mono font-semibold text-[#0F172A] tabular-nums">2</span>
              <button data-iter="inc" class="w-6 h-6 flex items-center justify-center bg-white border border-[#CBD5E1] rounded text-xs font-medium hover:bg-[#F1F5F9]">+</button>
            </div>
          </div>

          <div data-role="metrics-strip" class="flex items-center gap-2.5 text-xs font-mono text-[#475569] tabular-nums whitespace-nowrap shrink-0"></div>
        </div>

        <div class="flex-1 relative min-h-0 overflow-hidden">
          <canvas data-role="main-canvas" class="w-full h-full block cursor-grab"></canvas>

          <!-- Floating Bottom-Left Camera Controls -->
          <div class="absolute bottom-3 left-3 flex items-center gap-1 bg-white/95 border border-[#CBD5E1] rounded-md px-1.5 py-1 shadow-xs">
            <button data-cam="zoom-out" class="w-7 h-7 flex items-center justify-center text-sm text-[#334155] hover:bg-[#F1F5F9] rounded">−</button>
            <span data-role="zoom-label" class="px-1.5 text-xs font-mono tabular-nums text-[#475569]">100%</span>
            <button data-cam="zoom-in" class="w-7 h-7 flex items-center justify-center text-sm text-[#334155] hover:bg-[#F1F5F9] rounded">+</button>
            <div class="h-4 w-px bg-[#E2E8F0] mx-0.5"></div>
            <button data-cam="fit" class="px-2 h-7 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Fit</button>
          </div>

          <div class="absolute bottom-3 right-3 bg-white/95 border border-[#E2E8F0] rounded-md px-3 py-1.5 text-[11px] text-[#475569] pointer-events-none">
            Click any substituted tile to edit its base decoration · Drag to pan · Scroll to zoom
          </div>
        </div>
      </section>

      <!-- Right Curve & Layer Inspector -->
      <aside class="w-72 shrink-0 bg-[#F8FAFC] border-l border-[#E2E8F0] flex flex-col min-h-0 overflow-y-auto studio-scroll">
        <!-- Curve Engine Mode -->
        <div class="p-4 border-b border-[#E2E8F0] space-y-3">
          <h3 class="text-xs font-semibold text-[#0F172A]">Curve Source</h3>
          <div class="grid grid-cols-3 gap-1 p-0.5 bg-[#E2E8F0]/70 rounded-md text-xs">
            <button data-curvemode="tree" class="py-1 font-medium rounded whitespace-nowrap transition-colors">From Tree</button>
            <button data-curvemode="path" class="py-1 font-medium rounded whitespace-nowrap transition-colors">Tile Paths</button>
            <button data-curvemode="both" class="py-1 font-medium rounded whitespace-nowrap transition-colors">Both</button>
          </div>
          <p data-role="curve-source-hint" class="hidden text-[11px] text-[#475569] leading-snug"></p>

          <!-- Offset Width Slider -->
          <div class="space-y-1">
            <div class="flex items-center justify-between text-xs">
              <label for="offset-w-range" class="text-[#334155]">Branch Offset (w)</label>
              <span data-role="offset-w-val" class="font-mono text-[#0F172A] tabular-nums">0.14</span>
            </div>
            <input id="offset-w-range" data-role="offset-w-range" type="range" min="0.04" max="0.40" step="0.01" class="w-full draft-range" />
          </div>

          <!-- Bezier Smoothness -->
          <div class="space-y-2 pt-1">
            <label class="flex items-center justify-between text-xs text-[#334155] cursor-pointer select-none">
              <span>Bezier Curve Smoothing</span>
              <input data-role="bezier-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
            </label>
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <label for="tension-range" class="text-[#475569]">Rounding Tension</label>
                <span data-role="tension-val" class="font-mono text-[#0F172A] tabular-nums">0.78</span>
              </div>
              <input id="tension-range" data-role="tension-range" type="range" min="0.05" max="1.00" step="0.05" class="w-full draft-range" />
            </div>
          </div>

          <!-- Curve Ink Color -->
          <div class="space-y-1.5 pt-1">
            <div class="text-xs text-[#475569]">Curve Ink</div>
            <div data-role="ink-swatches" class="flex items-center gap-2"></div>
          </div>
        </div>

        <!-- Layer Toggles -->
        <div class="p-4 border-b border-[#E2E8F0] space-y-2 text-xs">
          <h3 class="text-xs font-semibold text-[#0F172A] mb-2">Drafting Layers</h3>
          <label class="flex items-center justify-between text-[#334155] cursor-pointer select-none">
            <span>Space-Filling Curves</span>
            <input data-layer="showCurves" type="checkbox" class="rounded border-[#CBD5E1]" />
          </label>
          <label class="flex items-center justify-between text-[#334155] cursor-pointer select-none">
            <span>Tree Branches (green)</span>
            <input data-layer="showTree" type="checkbox" class="rounded border-[#CBD5E1]" />
          </label>
          <label class="flex items-center justify-between text-[#334155] cursor-pointer select-none">
            <span>Auto-Color Tiles</span>
            <input data-layer="showTiles" type="checkbox" class="rounded border-[#CBD5E1]" />
          </label>
          <label class="flex items-center justify-between text-[#334155] cursor-pointer select-none">
            <span>Tile Outlines</span>
            <input data-layer="showOutlines" type="checkbox" class="rounded border-[#CBD5E1]" />
          </label>
          <label class="flex items-center justify-between text-[#334155] cursor-pointer select-none">
            <span>Orientation Marks</span>
            <input data-layer="showOrientationMarks" type="checkbox" class="rounded border-[#CBD5E1]" />
          </label>
          <label class="flex items-center justify-between text-[#334155] cursor-pointer select-none">
            <span>Vertex Collision Markers</span>
            <input data-layer="showCollisions" type="checkbox" class="rounded border-[#CBD5E1]" />
          </label>
        </div>

        <!-- Vertex Collision Diagnostics -->
        <div class="p-4 space-y-2">
          <h3 class="text-xs font-semibold text-[#0F172A]">Topology Diagnostics</h3>
          <div data-role="diag-box" class="text-xs space-y-1.5"></div>
        </div>
      </aside>
    </div>
  `;

  const splitPaneEl = container.querySelector('[data-role="split-pane"]');
  const tileStripEl = container.querySelector('[data-role="tile-strip"]');
  const tileCanvas = container.querySelector('[data-role="tile-canvas"]');
  const tileHintEl = container.querySelector('[data-role="tile-hint"]');
  const decoratorControlsEl = container.querySelector('[data-role="decorator-controls"]');
  const mainCanvas = container.querySelector('[data-role="main-canvas"]');
  const iterValEl = container.querySelector('[data-role="iter-val"]');
  const metricsStripEl = container.querySelector('[data-role="metrics-strip"]');
  const zoomLabelEl = container.querySelector('[data-role="zoom-label"]');
  const offsetRangeEl = container.querySelector('[data-role="offset-w-range"]');
  const offsetValEl = container.querySelector('[data-role="offset-w-val"]');
  const bezierToggleEl = container.querySelector('[data-role="bezier-toggle"]');
  const tensionRangeEl = container.querySelector('[data-role="tension-range"]');
  const tensionValEl = container.querySelector('[data-role="tension-val"]');
  const inkSwatchesEl = container.querySelector('[data-role="ink-swatches"]');
  const diagBoxEl = container.querySelector('[data-role="diag-box"]');
  const curveSourceHintEl = container.querySelector('[data-role="curve-source-hint"]');

  const mainCam = new CanvasCamera({ cx: 0, cy: 0, zoom: 55 });
  const tileCam = new CanvasCamera({ cx: 0.5, cy: 0.5, zoom: 110 });

  let cachedResult = null;
  let lastFitSig = null;
  let isPanning = false;
  let panStart = { x: 0, y: 0 };
  let panMoved = false;
  let hoveredPort = null;

  function recomputeGeometry(state) {
    const { instances, capped, reachedDepth } = expandSubstitutions(
      state.seedPatch,
      state.tiles,
      state.rules,
      state.inflation,
      state.explorer.iterationDepth,
      state.n
    );

    const treeRes =
      state.explorer.curveMode === 'tree' || state.explorer.curveMode === 'both'
        ? buildTreeAndContours(instances, state.n, state.explorer.offsetWidth)
        : { nodeCount: 0, edges: [], loops: [], collisions: [] };

    const pathRes =
      state.explorer.curveMode === 'path' || state.explorer.curveMode === 'both'
        ? buildDirectedPaths(instances, state.n)
        : { chains: [], rawSegmentCount: 0 };

    cachedResult = { instances, capped, reachedDepth, treeRes, pathRes };
    return cachedResult;
  }

  function fitMainView() {
    if (!cachedResult) return;
    const pts = [];
    for (const inst of cachedResult.instances) {
      pts.push(...inst.vertices);
    }
    if (pts.length === 0) {
      pts.push({ x: -1, y: -1 }, { x: 1, y: 1 });
    }
    mainCam.fitPoints(pts, 0.1);
    renderMainCanvas();
  }

  /**
   * Collect interactive clickable snap anchors on the active base tile (vertices, midpoints, center).
   */
  function getTileEditorAnchors(tile, n) {
    if (!tile || !tile.vertices || tile.vertices.length === 0) return [];
    const verts = tile.vertices;
    const anchors = [];
    verts.forEach((v, idx) => {
      anchors.push({
        type: 'vertex',
        index: idx,
        cyc: v,
        cart: cycToCartesian(v, n),
      });
    });
    if (verts.length >= 2) {
      const edgeCount = verts.length === 2 ? 1 : verts.length;
      for (let i = 0; i < edgeCount; i++) {
        const midCyc = cycAverage([verts[i], verts[(i + 1) % verts.length]], n);
        anchors.push({
          type: 'midpoint',
          index: i,
          cyc: midCyc,
          cart: cycToCartesian(midCyc, n),
        });
      }
    }
    if (verts.length >= 3) {
      const centerCyc = tile.tree?.center || cycAverage(verts, n);
      anchors.push({
        type: 'center',
        index: 0,
        cyc: centerCyc,
        cart: cycToCartesian(centerCyc, n),
      });
    }
    return anchors;
  }

  function renderTileCanvas() {
    const s = store.getState();
    const tile = store.getActiveTile();
    const ctx = tileCam.syncCanvas(tileCanvas);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, tileCam.width, tileCam.height);
    if (!tile) return;

    const verts = getTileBaseCartesian(tile, s.n);
    tileCam.fitPoints(verts, 0.24);

    drawTileShapeCanvas(ctx, verts, tileCam, {
      fill: tile.color || '#DBEAFE',
      stroke: '#334155',
      lineWidth: 1.6,
      showOrientationMark: !!tile.showOrientationMark,
    });

    const mode = s.explorer.editDecorationMode;
    const centerCart = getTileCenterCartesian(tile, s.n);
    const sCenter = tileCam.worldToScreen(centerCart);

    if (mode === 'tree') {
      // Draw active tree branches
      const ports = tile.tree?.ports || [];
      ctx.save();
      ctx.strokeStyle = '#047857';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (const port of ports) {
        const pCart = getTilePortCartesian(tile, port, s.n);
        const sp = tileCam.worldToScreen(pCart);
        ctx.beginPath();
        ctx.moveTo(sCenter.x, sCenter.y);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
      }
      ctx.fillStyle = '#047857';
      ctx.beginPath();
      ctx.arc(sCenter.x, sCenter.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw clickable vertex & midpoint port toggles
      const anchors = getTileEditorAnchors(tile, s.n).filter((a) => a.type !== 'center');
      for (const anc of anchors) {
        const isActive = ports.some((p) => p.type === anc.type && p.index === anc.index);
        const isHov = hoveredPort && hoveredPort.type === anc.type && hoveredPort.index === anc.index;
        const sp = tileCam.worldToScreen(anc.cart);
        ctx.save();
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, isActive || isHov ? 6.5 : 5, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? '#047857' : '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = isHov ? 2.2 : 1.5;
        ctx.strokeStyle = isActive ? '#FFFFFF' : isHov ? '#1D4ED8' : '#64748B';
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Directed Path preview & clickable points
      const paths = tile.paths || [];
      ctx.save();
      ctx.strokeStyle = s.explorer.curveColor || '#6D28D9';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const pathObj of paths) {
        const pts = (pathObj.points || []).map((cp) => cycToCartesian(cp, s.n));
        if (pts.length === 1) {
          const sp = tileCam.worldToScreen(pts[0]);
          ctx.fillStyle = s.explorer.curveColor || '#6D28D9';
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (pts.length >= 2) {
          drawCurveLoopCanvas(
            ctx,
            pts,
            false,
            s.explorer.bezierSmooth,
            s.explorer.bezierTension,
            (p) => tileCam.worldToScreen(p)
          );
          // Direction arrow at end
          const last = tileCam.worldToScreen(pts[pts.length - 1]);
          ctx.fillStyle = '#B45309';
          ctx.beginPath();
          ctx.arc(last.x, last.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      const anchors = getTileEditorAnchors(tile, s.n);
      for (const anc of anchors) {
        const isHov = hoveredPort && hoveredPort.type === anc.type && hoveredPort.index === anc.index;
        const sp = tileCam.worldToScreen(anc.cart);
        ctx.save();
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, isHov ? 6.5 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = isHov ? '#6D28D9' : '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = isHov ? '#FFFFFF' : '#6D28D9';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function renderMainCanvas() {
    const s = store.getState();
    const ex = s.explorer;
    const ctx = mainCam.syncCanvas(mainCanvas);
    drawDraftingBackdrop(ctx, mainCam, s.n, { showRays: false, showOrigin: false });
    zoomLabelEl.textContent = `${Math.round((mainCam.zoom / 55) * 100)}%`;

    if (!cachedResult) return;
    const { instances, treeRes, pathRes } = cachedResult;

    // 1. Tile fills & outlines
    if (ex.showTiles || ex.showOutlines) {
      const outlineWidth = Math.max(0.45, Math.min(1.2, mainCam.zoom * 0.015));
      for (const inst of instances) {
        drawTileShapeCanvas(ctx, inst.vertices, mainCam, {
          fill: ex.showTiles ? (ex.autoColor ? inst.tile?.color || '#F1F5F9' : '#FFFFFF') : 'none',
          stroke: ex.showOutlines ? '#475569' : 'none',
          lineWidth: outlineWidth,
          alpha: 0.92,
          showOrientationMark: ex.showOrientationMarks,
          reflected: inst.reflected,
        });
      }
    }

    // 2. Tree branches
    if (ex.showTree && treeRes.edges.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(4, 120, 87, 0.58)';
      ctx.lineWidth = Math.max(0.8, Math.min(2.2, mainCam.zoom * 0.025));
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const e of treeRes.edges) {
        const a = mainCam.worldToScreen(e.a);
        const b = mainCam.worldToScreen(e.b);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 3. Space-filling curve loops (tree-traced & directed tile paths)
    if (ex.showCurves) {
      const strokeW = Math.max(1.1, Math.min(3.4, mainCam.zoom * 0.042));
      ctx.save();
      ctx.strokeStyle = ex.curveColor || '#6D28D9';
      ctx.lineWidth = strokeW;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const w2s = (p) => mainCam.worldToScreen(p);
      for (const loop of treeRes.loops) {
        drawCurveLoopCanvas(ctx, loop.points, loop.closed, ex.bezierSmooth, ex.bezierTension, w2s);
      }
      for (const chain of pathRes.chains) {
        drawCurveLoopCanvas(ctx, chain.points, chain.closed, ex.bezierSmooth, ex.bezierTension, w2s);
      }
      ctx.restore();
    }

    // 4. Vertex-collision warnings
    if (ex.showCollisions && treeRes.collisions.length > 0) {
      ctx.save();
      for (const col of treeRes.collisions) {
        const sp = mainCam.worldToScreen(col);
        ctx.strokeStyle = col.severity === 'error' ? '#DC2626' : '#D97706';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = col.severity === 'error' ? 'rgba(220,38,38,0.22)' : 'rgba(217,119,6,0.22)';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function renderUI() {
    const s = store.getState();
    const ex = s.explorer;
    const res = recomputeGeometry(s);

    // Split screen visibility
    splitPaneEl.classList.toggle('hidden', ex.viewMode !== 'split');

    container.querySelectorAll('[data-viewmode]').forEach((btn) => {
      const active = btn.dataset.viewmode === ex.viewMode;
      btn.className = `px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
        active ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
      }`;
    });

    container.querySelectorAll('[data-curvemode]').forEach((btn) => {
      const active = btn.dataset.curvemode === ex.curveMode;
      btn.className = `py-1 font-medium rounded whitespace-nowrap transition-colors ${
        active ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
      }`;
    });

    container.querySelectorAll('[data-decmode]').forEach((btn) => {
      const active = btn.dataset.decmode === ex.editDecorationMode;
      btn.className = `px-2 py-0.5 rounded whitespace-nowrap transition-colors ${
        active ? 'bg-white text-[#0F172A] font-medium shadow-xs' : 'text-[#475569]'
      }`;
    });

    iterValEl.textContent = String(ex.iterationDepth);

    const totalLoops = res.treeRes.loops.length + res.pathRes.chains.length;
    metricsStripEl.innerHTML = `
      <span>${res.instances.length.toLocaleString()} tile${res.instances.length === 1 ? '' : 's'}</span>
      <span aria-hidden="true">·</span>
      <span>${totalLoops} curve${totalLoops === 1 ? '' : 's'}</span>
      <span aria-hidden="true">·</span>
      <span>n = ${s.n}</span>
      ${res.capped ? `<span class="text-[#B45309] font-medium">· Capped at level ${res.reachedDepth} (next &gt; 25k tiles)</span>` : ''}
    `;

    if (ex.curveMode === 'path' && res.pathRes.chains.length === 0) {
      curveSourceHintEl.textContent =
        'No manual Tile Paths drawn yet. Switch to From Tree (and uncheck Tree Branches below to hide the green tree), or draw paths in Tile Decorator → Tile Path.';
      curveSourceHintEl.classList.remove('hidden');
    } else {
      curveSourceHintEl.classList.add('hidden');
    }

    // Sliders & toggles
    offsetRangeEl.value = String(ex.offsetWidth);
    offsetValEl.textContent = ex.offsetWidth.toFixed(2);
    bezierToggleEl.checked = !!ex.bezierSmooth;
    tensionRangeEl.value = String(ex.bezierTension);
    tensionValEl.textContent = ex.bezierTension.toFixed(2);

    container.querySelectorAll('[data-layer]').forEach((chk) => {
      chk.checked = !!ex[chk.dataset.layer];
    });

    // Ink swatches
    inkSwatchesEl.innerHTML = '';
    for (const ink of CURVE_INKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = ink.name;
      btn.className = `w-6 h-6 rounded-full border-2 transition-transform ${
        ex.curveColor === ink.hex ? 'border-[#0F172A] scale-110' : 'border-white shadow-xs'
      }`;
      btn.style.backgroundColor = ink.hex;
      btn.addEventListener('click', () => {
        store.mutate((st) => {
          st.explorer.curveColor = ink.hex;
        });
      });
      inkSwatchesEl.appendChild(btn);
    }

    // Tile strip
    const activeTile = store.getActiveTile();
    tileStripEl.innerHTML = '';
    for (const t of s.tiles) {
      const isSel = activeTile && t.id === activeTile.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = t.name;
      btn.className = `p-1 rounded border shrink-0 flex items-center gap-1.5 transition-colors ${
        isSel ? 'border-[#1D4ED8] bg-[#EFF6FF]' : 'border-[#E2E8F0] bg-white hover:bg-[#F1F5F9]'
      }`;
      const thumb = document.createElement('canvas');
      renderTileThumbnail(thumb, t, s.n, 34);
      const lbl = document.createElement('span');
      lbl.className = `text-[11px] font-medium pr-1 whitespace-nowrap ${isSel ? 'text-[#1D4ED8]' : 'text-[#334155]'}`;
      lbl.textContent = t.name;
      btn.appendChild(thumb);
      btn.appendChild(lbl);
      btn.addEventListener('click', () => store.selectTile(t.id));
      tileStripEl.appendChild(btn);
    }

    // Decorator sub-controls
    tileHintEl.textContent =
      ex.editDecorationMode === 'tree'
        ? 'Click vertices or edge midpoints to toggle tree branches'
        : 'Click vertices, midpoints, or center to append directed path points';

    if (activeTile) {
      if (ex.editDecorationMode === 'tree') {
        const ports = activeTile.tree?.ports || [];
        decoratorControlsEl.innerHTML = `
          <div class="flex items-center justify-between">
            <span class="font-semibold text-[#0F172A]">${activeTile.name}</span>
            <span class="font-mono text-[#047857]">${ports.length} branch${ports.length === 1 ? '' : 'es'}</span>
          </div>
          <p class="text-[11px] text-[#475569] leading-relaxed">
            Branches connect from the tile hub to selected boundary ports. Midpoint ports offset ±w/2 along the edge; vertex ports offset perpendicular to the angle bisector.
          </p>
          <div class="grid grid-cols-2 gap-1.5 pt-1">
            <button data-tact="all-mids" class="px-2 py-1.5 bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded font-medium whitespace-nowrap">All Midpoints</button>
            <button data-tact="all-verts" class="px-2 py-1.5 bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded font-medium whitespace-nowrap">All Vertices</button>
            <button data-tact="clear-ports" class="col-span-2 px-2 py-1.5 bg-white border border-[#CBD5E1] text-[#DC2626] hover:bg-[#FEF2F2] rounded font-medium whitespace-nowrap">Clear Tile Branches</button>
          </div>
        `;
        decoratorControlsEl.querySelector('[data-tact="all-mids"]').addEventListener('click', () => {
          store.mutate(
            (st) => {
              const t = st.tiles.find((x) => x.id === activeTile.id);
              if (!t) return;
              const edgeCount = t.vertices.length === 2 ? 1 : t.vertices.length;
              t.tree = {
                center: t.tree?.center || cycAverage(t.vertices, st.n),
                ports: Array.from({ length: edgeCount }, (_, i) => ({ type: 'midpoint', index: i })),
              };
            },
            { history: true }
          );
        });
        decoratorControlsEl.querySelector('[data-tact="all-verts"]').addEventListener('click', () => {
          store.mutate(
            (st) => {
              const t = st.tiles.find((x) => x.id === activeTile.id);
              if (!t) return;
              t.tree = {
                center: t.tree?.center || cycAverage(t.vertices, st.n),
                ports: t.vertices.map((_, i) => ({ type: 'vertex', index: i })),
              };
            },
            { history: true }
          );
        });
        decoratorControlsEl.querySelector('[data-tact="clear-ports"]').addEventListener('click', () => {
          store.mutate(
            (st) => {
              const t = st.tiles.find((x) => x.id === activeTile.id);
              if (t && t.tree) t.tree.ports = [];
            },
            { history: true }
          );
        });
      } else {
        const ptsCount = activeTile.paths?.[0]?.points?.length || 0;
        decoratorControlsEl.innerHTML = `
          <div class="flex items-center justify-between">
            <span class="font-semibold text-[#0F172A]">${activeTile.name}</span>
            <span class="font-mono text-[#6D28D9]">${ptsCount} path pt${ptsCount === 1 ? '' : 's'}</span>
          </div>
          <p class="text-[11px] text-[#475569] leading-relaxed">
            Directed tile paths propagate forward through substitutions and respect tile order and reversal flags. Switch Curve Generation to "Paths" or "Both" to view.
          </p>
          <div class="grid grid-cols-2 gap-1.5 pt-1">
            <button data-pact="rev-path" class="px-2 py-1.5 bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded font-medium whitespace-nowrap">Reverse Path</button>
            <button data-pact="pop-pt" class="px-2 py-1.5 bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded font-medium whitespace-nowrap">Undo Point</button>
            <button data-pact="clear-path" class="col-span-2 px-2 py-1.5 bg-white border border-[#CBD5E1] text-[#DC2626] hover:bg-[#FEF2F2] rounded font-medium whitespace-nowrap">Clear Path</button>
          </div>
        `;
        decoratorControlsEl.querySelector('[data-pact="rev-path"]').addEventListener('click', () => {
          store.mutate(
            (st) => {
              const t = st.tiles.find((x) => x.id === activeTile.id);
              if (t?.paths?.[0]) t.paths[0].points.reverse();
            },
            { history: true }
          );
        });
        decoratorControlsEl.querySelector('[data-pact="pop-pt"]').addEventListener('click', () => {
          store.mutate(
            (st) => {
              const t = st.tiles.find((x) => x.id === activeTile.id);
              if (t?.paths?.[0] && t.paths[0].points.length > 0) t.paths[0].points.pop();
            },
            { history: true }
          );
        });
        decoratorControlsEl.querySelector('[data-pact="clear-path"]').addEventListener('click', () => {
          store.mutate(
            (st) => {
              const t = st.tiles.find((x) => x.id === activeTile.id);
              if (t) t.paths = [];
            },
            { history: true }
          );
        });
      }
    }

    // Topology Diagnostics (never hue-only: always explicit icon + clear text)
    const errs = res.treeRes.collisions.filter((c) => c.severity === 'error');
    const warns = res.treeRes.collisions.filter((c) => c.severity === 'warning');
    if (ex.curveMode === 'path') {
      diagBoxEl.innerHTML = `
        <div class="text-[#334155]">✓ Directed path mode active · ${res.pathRes.chains.length} stitched chain${res.pathRes.chains.length === 1 ? '' : 's'}</div>
      `;
    } else if (errs.length === 0 && warns.length === 0) {
      diagBoxEl.innerHTML = `
        <div class="text-[#047857] font-medium">✓ Clean topology — 0 vertex collisions</div>
        <div class="text-[11px] text-[#475569] font-mono tabular-nums">${res.treeRes.edges.length} tree edges · ${res.treeRes.loops.length} closed loop${res.treeRes.loops.length === 1 ? '' : 's'}</div>
      `;
    } else {
      diagBoxEl.innerHTML = `
        ${
          errs.length > 0
            ? `<div class="text-[#DC2626] font-medium">▲ ${errs.length} vertex collision${errs.length === 1 ? '' : 's'} (&gt;2 branches at a corner)</div>`
            : ''
        }
        ${
          warns.length > 0
            ? `<div class="text-[#B45309] font-medium">! ${warns.length} sharp vertex turn${warns.length === 1 ? '' : 's'}</div>`
            : ''
        }
        <p class="text-[11px] text-[#475569]">Toggle corner ports on the left Tile Decorator or switch to edge-midpoint ports to resolve crossings.</p>
      `;
    }

    // Auto-fit when switching preset or iteration depth
    const fitSig = `${s.projectId}:${ex.iterationDepth}`;
    if (fitSig !== lastFitSig) {
      lastFitSig = fitSig;
      setTimeout(() => fitMainView(), 0);
    } else {
      renderMainCanvas();
    }
    renderTileCanvas();
  }

  // Bind controls
  container.querySelectorAll('[data-viewmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.mutate((s) => {
        s.explorer.viewMode = btn.dataset.viewmode;
      });
      setTimeout(() => renderMainCanvas(), 10);
    });
  });

  container.querySelectorAll('[data-curvemode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.mutate((s) => {
        s.explorer.curveMode = btn.dataset.curvemode;
        if (btn.dataset.curvemode === 'path') s.explorer.editDecorationMode = 'path';
        if (btn.dataset.curvemode === 'tree') s.explorer.editDecorationMode = 'tree';
      });
    });
  });

  container.querySelectorAll('[data-decmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.mutate((s) => {
        s.explorer.editDecorationMode = btn.dataset.decmode;
      });
    });
  });

  container.querySelector('[data-iter="dec"]').addEventListener('click', () => {
    store.mutate((s) => {
      s.explorer.iterationDepth = Math.max(0, s.explorer.iterationDepth - 1);
    });
  });
  container.querySelector('[data-iter="inc"]').addEventListener('click', () => {
    store.mutate((s) => {
      s.explorer.iterationDepth = Math.min(5, s.explorer.iterationDepth + 1);
    });
  });

  offsetRangeEl.addEventListener('input', () => {
    store.mutate((s) => {
      s.explorer.offsetWidth = parseFloat(offsetRangeEl.value);
    });
  });
  bezierToggleEl.addEventListener('change', () => {
    store.mutate((s) => {
      s.explorer.bezierSmooth = bezierToggleEl.checked;
    });
  });
  tensionRangeEl.addEventListener('input', () => {
    store.mutate((s) => {
      s.explorer.bezierTension = parseFloat(tensionRangeEl.value);
    });
  });

  container.querySelectorAll('[data-layer]').forEach((chk) => {
    chk.addEventListener('change', () => {
      store.mutate((s) => {
        s.explorer[chk.dataset.layer] = chk.checked;
      });
    });
  });

  // Camera buttons
  container.querySelector('[data-cam="zoom-in"]').addEventListener('click', () => {
    mainCam.zoomAtScreen(mainCam.width / 2, mainCam.height / 2, 1.25);
    renderMainCanvas();
  });
  container.querySelector('[data-cam="zoom-out"]').addEventListener('click', () => {
    mainCam.zoomAtScreen(mainCam.width / 2, mainCam.height / 2, 0.8);
    renderMainCanvas();
  });
  container.querySelector('[data-cam="fit"]').addEventListener('click', fitMainView);

  // Tile canvas click/hover for port & path editing
  function findAnchorNear(sx, sy) {
    const s = store.getState();
    const tile = store.getActiveTile();
    if (!tile) return null;
    const anchors = getTileEditorAnchors(tile, s.n).filter(
      (a) => s.explorer.editDecorationMode === 'path' || a.type !== 'center'
    );
    let best = null;
    let bestD = 16;
    for (const a of anchors) {
      const sp = tileCam.worldToScreen(a.cart);
      const d = Math.hypot(sp.x - sx, sp.y - sy);
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  tileCanvas.addEventListener('mousemove', (e) => {
    const rect = tileCanvas.getBoundingClientRect();
    const anc = findAnchorNear(e.clientX - rect.left, e.clientY - rect.top);
    const changed =
      (anc?.type !== hoveredPort?.type || anc?.index !== hoveredPort?.index);
    if (changed) {
      hoveredPort = anc;
      renderTileCanvas();
    }
  });
  tileCanvas.addEventListener('mouseleave', () => {
    hoveredPort = null;
    renderTileCanvas();
  });
  tileCanvas.addEventListener('click', (e) => {
    const rect = tileCanvas.getBoundingClientRect();
    const anc = findAnchorNear(e.clientX - rect.left, e.clientY - rect.top);
    if (!anc) return;
    const s = store.getState();
    const tile = store.getActiveTile();
    if (!tile) return;

    if (s.explorer.editDecorationMode === 'tree') {
      store.toggleTreePort(tile.id, anc.type, anc.index);
    } else {
      store.mutate(
        (st) => {
          const t = st.tiles.find((x) => x.id === tile.id);
          if (!t) return;
          if (!t.paths || t.paths.length === 0) {
            t.paths = [{ directed: true, points: [] }];
          }
          t.paths[0].points.push(anc.cyc);
          if (st.explorer.curveMode === 'tree') {
            st.explorer.curveMode = 'both';
          }
        },
        { history: true }
      );
    }
  });

  // Main canvas pan, zoom, and bidirectional click-to-inspect tile
  mainCanvas.addEventListener('mousedown', (e) => {
    isPanning = true;
    panStart = { x: e.clientX, y: e.clientY };
    panMoved = false;
    mainCanvas.classList.replace('cursor-grab', 'cursor-grabbing');
  });

  function onMouseMove(e) {
    if (!isPanning) return;
    const dx = e.clientX - panStart.x;
    const dy = e.clientY - panStart.y;
    if (Math.hypot(dx, dy) > 3) panMoved = true;
    mainCam.panByScreen(dx, dy);
    panStart = { x: e.clientX, y: e.clientY };
    renderMainCanvas();
  }

  function onMouseUp(e) {
    if (!isPanning) return;
    isPanning = false;
    mainCanvas.classList.replace('cursor-grabbing', 'cursor-grab');

    if (!panMoved && cachedResult) {
      const rect = mainCanvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        const wPt = mainCam.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        for (let i = cachedResult.instances.length - 1; i >= 0; i--) {
          const inst = cachedResult.instances[i];
          if (inst.vertices.length >= 3 && pointInPolygonCart(wPt, inst.vertices)) {
            if (inst.tileId !== store.getState().activeTileId) {
              store.selectTile(inst.tileId);
              store.toast(`Inspecting base tile: ${inst.tile?.name || inst.tileId}`);
            }
            break;
          }
        }
      }
    }
  }

  mainCanvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const rect = mainCanvas.getBoundingClientRect();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      mainCam.zoomAtScreen(e.clientX - rect.left, e.clientY - rect.top, factor);
      renderMainCanvas();
    },
    { passive: false }
  );

  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  const ro = new ResizeObserver(() => {
    renderMainCanvas();
    renderTileCanvas();
  });
  ro.observe(mainCanvas);
  ro.observe(tileCanvas);

  const unsub = store.subscribe(() => renderUI());
  renderUI();

  return {
    getCanvas: () => mainCanvas,
    destroy() {
      unsub();
      ro.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    },
  };
}
