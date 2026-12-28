/**
 * Phase 1 — Base Shape Designer (Pure Vanilla JS + HTML5 Canvas)
 *
 * Features:
 * - Cyclotomic polygon + degenerate segment/point creation in Q(zeta_{2n})
 * - Turtle-graphics keyboard stepping (Left/Right rotate, Space step elbow, Enter commit, D finish)
 * - Clickable 2n-star vector compass
 * - Absolute (from base #0) vs Relative (from last vertex) movement
 * - Unreduced & reduced cyclotomic coordinate input + live Cartesian readout
 * - Erase Vertex, Set Base Point (#0), Duplicate, Rotate/Reflect/Scale, Orientation Dot
 * - Local Cyclotomic / Cartesian JSON save & load per shape
 */

import { DRAFTING_TILE_COLORS } from '../data/presets.js';
import {
  cycAdd,
  cycAverage,
  cycFromSteps,
  cycReflectX,
  cycRotate,
  cycScaleRat,
  cycSub,
  cycToCartesian,
  cycUnit,
  cycZero,
  formatCycPoint,
  mod,
  parseCycInput,
} from '../math/cyclotomic.js';
import {
  CanvasCamera,
  drawDraftingBackdrop,
  drawTileEdgeVectorsCanvas,
  drawTileShapeCanvas,
  renderTileThumbnail,
} from '../canvas/viewport.js';
import { getTileCenterCartesian, getTilePortCartesian } from '../engine/substitution.js';
import { buildTreeAndContours, drawCurveArrowsCanvas, drawCurveLoopCanvas } from '../engine/treeTracer.js';
import { exportSingleTileJSON } from '../io/exporter.js';

export function mountPhaseShapes(container, store, onRequestImportFile) {
  container.innerHTML = `
    <div class="flex flex-1 min-h-0 w-full overflow-hidden">
      <!-- Left Tile Collection Rail -->
      <aside class="w-60 shrink-0 bg-[#F8FAFC] border-r border-[#E2E8F0] flex flex-col min-h-0">
        <div class="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 class="text-sm font-semibold text-[#0F172A]">Base Shapes</h2>
          <div class="flex items-center gap-1">
            <button data-act="new-poly" title="New polygon" class="px-2 py-1 text-xs font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] rounded whitespace-nowrap">+ Poly</button>
            <button data-act="new-seg" title="New degenerate segment" class="px-1.5 py-1 text-xs text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 rounded whitespace-nowrap">Seg</button>
            <button data-act="new-pt" title="New point shape" class="px-1.5 py-1 text-xs text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 rounded whitespace-nowrap">Pt</button>
          </div>
        </div>
        <div data-role="tile-list" class="flex-1 overflow-y-auto studio-scroll divide-y divide-[#E2E8F0]"></div>
        <div class="p-3 border-t border-[#E2E8F0] space-y-2 bg-[#F1F5F9]/60">
          <div class="flex gap-1.5">
            <button data-act="dup-tile" class="flex-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC] rounded whitespace-nowrap">Duplicate</button>
            <button data-act="del-tile" class="px-2.5 py-1.5 text-xs font-medium bg-white border border-[#CBD5E1] text-[#DC2626] hover:bg-[#FEF2F2] rounded whitespace-nowrap">Delete</button>
          </div>
          <div class="flex gap-1.5">
            <button data-act="save-tile-cyc" class="flex-1 px-2 py-1.5 text-xs text-[#475569] bg-white border border-[#CBD5E1] hover:text-[#0F172A] rounded whitespace-nowrap">Save Cyc</button>
            <button data-act="save-tile-cart" class="flex-1 px-2 py-1.5 text-xs text-[#475569] bg-white border border-[#CBD5E1] hover:text-[#0F172A] rounded whitespace-nowrap">Save XY</button>
            <button data-act="load-tile" class="px-2 py-1.5 text-xs text-[#1D4ED8] bg-white border border-[#CBD5E1] hover:bg-[#EFF6FF] rounded whitespace-nowrap">Load</button>
          </div>
        </div>
      </aside>

      <!-- Main Drafting Canvas -->
      <section class="flex-1 flex flex-col min-w-0 min-h-0 relative bg-white">
        <!-- Workspace Sub-toolbar -->
        <div class="h-11 px-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-4 shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="inline-flex items-center p-0.5 bg-[#E2E8F0]/70 rounded-md">
              <button data-tool="turtle" class="px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors">Turtle Draw</button>
              <button data-tool="setBase" class="px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors">Set Base #0</button>
              <button data-tool="erase" class="px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors">Erase Vertex</button>
            </div>
            <div class="h-4 w-px bg-[#CBD5E1]"></div>
            <div class="inline-flex items-center p-0.5 bg-[#E2E8F0]/70 rounded-md">
              <button data-stepmode="relative" class="px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors">Relative</button>
              <button data-stepmode="absolute" class="px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors">Absolute</button>
            </div>
            <div class="h-4 w-px bg-[#CBD5E1]"></div>
            <label class="flex items-center gap-1.5 text-xs text-[#334155] cursor-pointer select-none whitespace-nowrap">
              <input data-role="tree-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
              <span>Tree</span>
            </label>
            <label class="flex items-center gap-1.5 text-xs text-[#334155] cursor-pointer select-none whitespace-nowrap">
              <input data-role="curve-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
              <span>Curve</span>
            </label>
            <label class="flex items-center gap-1.5 text-xs text-[#334155] cursor-pointer select-none whitespace-nowrap">
              <input data-role="edgevec-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
              <span>Edge Vectors</span>
            </label>
          </div>

          <div class="flex items-center gap-3 text-xs text-[#475569] font-mono tabular-nums whitespace-nowrap shrink-0">
            <span data-role="turtle-readout">Angle 0·ζ (0.0°)</span>
            <span aria-hidden="true">·</span>
            <span data-role="elbow-readout">Elbow []</span>
          </div>
        </div>

        <div class="flex-1 relative min-h-0 overflow-hidden">
          <canvas data-role="main-canvas" class="w-full h-full block cursor-crosshair"></canvas>

          <!-- Floating Bottom-Left Camera Controls -->
          <div class="absolute bottom-3 left-3 flex items-center gap-1 bg-white/95 border border-[#CBD5E1] rounded-md px-1.5 py-1 shadow-xs">
            <button data-cam="zoom-out" class="w-7 h-7 flex items-center justify-center text-sm text-[#334155] hover:bg-[#F1F5F9] rounded" title="Zoom out">−</button>
            <span data-role="zoom-label" class="px-1.5 text-xs font-mono tabular-nums text-[#475569]">100%</span>
            <button data-cam="zoom-in" class="w-7 h-7 flex items-center justify-center text-sm text-[#334155] hover:bg-[#F1F5F9] rounded" title="Zoom in">+</button>
            <div class="h-4 w-px bg-[#E2E8F0] mx-0.5"></div>
            <button data-cam="fit" class="px-2 h-7 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Fit</button>
          </div>

          <!-- Keyboard Shortcut Legend -->
          <div class="absolute bottom-3 right-3 bg-white/95 border border-[#E2E8F0] rounded-md px-3 py-1.5 text-[11px] text-[#475569] flex items-center gap-2.5 pointer-events-none">
            <span><kbd class="font-mono font-medium text-[#0F172A]">←/→</kbd> Rotate ζ</span>
            <span aria-hidden="true">·</span>
            <span><kbd class="font-mono font-medium text-[#0F172A]">Space</kbd> Step</span>
            <span aria-hidden="true">·</span>
            <span><kbd class="font-mono font-medium text-[#0F172A]">Enter</kbd> Place Vertex</span>
            <span aria-hidden="true">·</span>
            <span><kbd class="font-mono font-medium text-[#0F172A]">D</kbd> Done</span>
          </div>
        </div>
      </section>

      <!-- Right Inspector Deck -->
      <aside class="w-80 shrink-0 bg-[#F8FAFC] border-l border-[#E2E8F0] flex flex-col min-h-0 overflow-y-auto studio-scroll">
        <!-- Cyclotomic Field n -->
        <div class="p-4 border-b border-[#E2E8F0] space-y-2.5">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold text-[#0F172A]">Cyclotomic Field</h3>
            <span data-role="field-meta" class="text-xs font-mono text-[#475569] tabular-nums">n = 5 · ζ = 36.0°</span>
          </div>
          <div class="flex items-center gap-2">
            <label for="shape-n-input" class="text-xs text-[#475569] whitespace-nowrap">Order n</label>
            <input id="shape-n-input" data-role="n-input" type="number" min="2" max="24" class="w-16 px-2 py-1 text-xs font-mono bg-white border border-[#CBD5E1] rounded" />
            <button data-act="apply-n" class="px-2.5 py-1 text-xs font-medium bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Switch n</button>
          </div>
        </div>

        <!-- Interactive 2n-Star Compass -->
        <div class="p-4 border-b border-[#E2E8F0] space-y-2.5">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold text-[#0F172A]">2n-Star Vector Compass</h3>
            <span class="text-[11px] text-[#475569]">Click ray to step</span>
          </div>
          <div class="flex justify-center">
            <canvas data-role="star-canvas" width="210" height="210" class="w-[210px] h-[210px] cursor-pointer"></canvas>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button data-act="turtle-step" class="px-2.5 py-1.5 text-xs font-medium bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Step Vector</button>
            <button data-act="turtle-commit" class="px-2.5 py-1.5 text-xs font-medium bg-[#1D4ED8] text-white hover:bg-[#1E40AF] rounded whitespace-nowrap">Place Vertex</button>
            <button data-act="turtle-clear" class="px-2.5 py-1.5 text-xs font-medium bg-white border border-[#CBD5E1] text-[#475569] hover:text-[#0F172A] rounded whitespace-nowrap">Clear Elbow</button>
            <button data-act="turtle-done" class="px-2.5 py-1.5 text-xs font-medium bg-white border border-[#CBD5E1] text-[#047857] hover:bg-[#ECFDF5] rounded whitespace-nowrap">Close Shape (D)</button>
          </div>
        </div>

        <!-- Active Tile Properties & Transforms -->
        <div class="p-4 border-b border-[#E2E8F0] space-y-3">
          <h3 class="text-xs font-semibold text-[#0F172A]">Tile Properties & Transforms</h3>
          <div class="flex items-center gap-2">
            <input data-role="tile-name" type="text" class="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded" placeholder="Tile name" />
            <div data-role="color-swatches" class="flex items-center gap-1 shrink-0"></div>
          </div>
          <div class="grid grid-cols-4 gap-1.5">
            <button data-xf="rot-ccw" class="px-2 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded whitespace-nowrap" title="Rotate +ζ">+ζ</button>
            <button data-xf="rot-cw" class="px-2 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded whitespace-nowrap" title="Rotate -ζ">−ζ</button>
            <button data-xf="reflect" class="px-2 py-1.5 text-xs bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded whitespace-nowrap" title="Reflect over x-axis">Reflect</button>
            <button data-xf="scale2" class="px-2 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded whitespace-nowrap" title="Scale by 2">×2</button>
          </div>
          <label class="flex items-center gap-2 text-xs text-[#334155] cursor-pointer select-none">
            <input data-role="ori-toggle" type="checkbox" class="rounded border-[#CBD5E1] text-[#1D4ED8]" />
            <span>Show orientation mark (clarify symmetric tiles)</span>
          </label>
        </div>

        <!-- Direct Cyclotomic Coordinate Input & Vertex Table -->
        <div class="p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold text-[#0F172A]">Vertices & Coordinates</h3>
            <div class="inline-flex items-center p-0.5 bg-[#E2E8F0]/70 rounded text-[11px]">
              <button data-coordmode="unreduced" class="px-2 py-0.5 rounded whitespace-nowrap">Unreduced</button>
              <button data-coordmode="reduced" class="px-2 py-0.5 rounded whitespace-nowrap">Reduced</button>
            </div>
          </div>

          <form data-role="coord-form" class="flex gap-1.5">
            <input
              data-role="coord-input"
              type="text"
              placeholder="[0, 2, 2] or (1,0,-1)/2"
              class="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded"
            />
            <button type="submit" class="px-2.5 py-1.5 text-xs font-medium bg-[#0F172A] text-white hover:bg-[#1E293B] rounded whitespace-nowrap">Add</button>
          </form>

          <div data-role="vertex-list" class="space-y-1 text-xs font-mono tabular-nums"></div>
        </div>
      </aside>
    </div>
  `;

  const canvas = container.querySelector('[data-role="main-canvas"]');
  const starCanvas = container.querySelector('[data-role="star-canvas"]');
  const tileListEl = container.querySelector('[data-role="tile-list"]');
  const vertexListEl = container.querySelector('[data-role="vertex-list"]');
  const zoomLabelEl = container.querySelector('[data-role="zoom-label"]');
  const turtleReadoutEl = container.querySelector('[data-role="turtle-readout"]');
  const elbowReadoutEl = container.querySelector('[data-role="elbow-readout"]');
  const fieldMetaEl = container.querySelector('[data-role="field-meta"]');
  const nInputEl = container.querySelector('[data-role="n-input"]');
  const tileNameEl = container.querySelector('[data-role="tile-name"]');
  const oriToggleEl = container.querySelector('[data-role="ori-toggle"]');
  const colorSwatchesEl = container.querySelector('[data-role="color-swatches"]');
  const coordFormEl = container.querySelector('[data-role="coord-form"]');
  const coordInputEl = container.querySelector('[data-role="coord-input"]');
  const treeToggleEl = container.querySelector('[data-role="tree-toggle"]');
  const curveToggleEl = container.querySelector('[data-role="curve-toggle"]');
  const edgeVecToggleEl = container.querySelector('[data-role="edgevec-toggle"]');

  const camera = new CanvasCamera({ cx: 0.5, cy: 0.5, zoom: 140 });
  let hoveredVertexIdx = -1;
  let hoveredStarDir = -1;
  let isPanning = false;
  let panLast = { x: 0, y: 0 };
  let lastFitTileId = null;

  function getAnchorPoint(tile, state) {
    const n = state.n;
    if (!tile || !tile.vertices || tile.vertices.length === 0) return cycZero(n);
    if (state.shapeEditor.stepMode === 'absolute') {
      return tile.vertices[0];
    }
    return tile.vertices[tile.vertices.length - 1];
  }

  function getCommitSteps(state) {
    const pending = state.shapeEditor.pendingSteps || [];
    if (pending.length === 0) {
      return [state.shapeEditor.turtleAngle];
    }
    if (state.shapeEditor.hasAimedHeading) {
      return [...pending, state.shapeEditor.turtleAngle];
    }
    return pending.slice();
  }

  function getElbowEndPoint(tile, state) {
    const n = state.n;
    const anchor = getAnchorPoint(tile, state);
    const steps = state.shapeEditor.isDrawing
      ? getCommitSteps(state)
      : state.shapeEditor.pendingSteps;
    if (!steps.length) return anchor;
    return cycAdd(anchor, cycFromSteps(steps, n), n);
  }

  function addUnitStep(dir) {
    store.mutate((s) => {
      const d = mod(dir, 2 * s.n);
      s.shapeEditor.turtleAngle = d;
      s.shapeEditor.pendingSteps.push(d);
      s.shapeEditor.isDrawing = true;
      s.shapeEditor.hasAimedHeading = false;
    });
  }

  function commitVertex() {
    const s = store.getState();
    const tile = store.getActiveTile();
    if (!tile) return;
    const steps = getCommitSteps(s);
    const anchor = getAnchorPoint(tile, s);
    const nextPt = cycAdd(anchor, cycFromSteps(steps, s.n), s.n);

    // If stepping back onto Base Point #0 after >= 3 vertices, close the polygon cleanly
    if (tile.vertices.length >= 3) {
      const baseCart = cycToCartesian(tile.vertices[0], s.n);
      const nextCart = cycToCartesian(nextPt, s.n);
      if (Math.hypot(nextCart.x - baseCart.x, nextCart.y - baseCart.y) < 1e-6) {
        store.mutate((st) => {
          st.shapeEditor.pendingSteps = [];
          st.shapeEditor.hasAimedHeading = false;
          st.shapeEditor.isDrawing = false;
        });
        fitActiveTile();
        store.toast('Polygon closed');
        return;
      }
    }

    store.mutate(
      (st) => {
        const t = st.tiles.find((x) => x.id === tile.id);
        if (!t) return;
        t.vertices.push(nextPt);
        t.kind = t.vertices.length >= 3 ? 'polygon' : t.vertices.length === 2 ? 'segment' : 'point';
        if (t.tree) t.tree.center = cycAverage(t.vertices, st.n);
        st.shapeEditor.pendingSteps = [];
        st.shapeEditor.hasAimedHeading = true;
        st.shapeEditor.isDrawing = true;
      },
      { history: true }
    );
  }

  function fitActiveTile() {
    const s = store.getState();
    const tile = store.getActiveTile();
    if (!tile) return;
    const pts = tile.vertices.map((v) => cycToCartesian(v, s.n));
    const elbowEnd = cycToCartesian(getElbowEndPoint(tile, s), s.n);
    pts.push(elbowEnd);
    camera.fitPoints(pts, 0.22);
    renderCanvas();
  }

  function renderStarCompass() {
    const s = store.getState();
    const n = s.n;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 210;
    if (starCanvas.width !== size * dpr) {
      starCanvas.width = size * dpr;
      starCanvas.height = size * dpr;
    }
    const ctx = starCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const r = 74;

    // Outer drafting ring
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const activeDir = mod(s.shapeEditor.turtleAngle, 2 * n);

    for (let k = 0; k < 2 * n; k++) {
      const ang = (k * Math.PI) / n;
      const dx = Math.cos(ang);
      const dy = -Math.sin(ang); // screen Y-down
      const isAct = k === activeDir;
      const isHov = k === hoveredStarDir;

      ctx.strokeStyle = isAct ? '#1D4ED8' : isHov ? '#B45309' : '#CBD5E1';
      ctx.lineWidth = isAct ? 2.4 : isHov ? 2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + dx * r, cy + dy * r);
      ctx.stroke();

      // Tip dot
      ctx.fillStyle = isAct ? '#1D4ED8' : isHov ? '#B45309' : '#64748B';
      ctx.beginPath();
      ctx.arc(cx + dx * r, cy + dy * r, isAct || isHov ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Number label outside circle (skip every second if 2n > 20)
      if (2 * n <= 24 || k % 2 === 0) {
        const lr = r + 15;
        ctx.fillStyle = isAct ? '#1D4ED8' : isHov ? '#B45309' : '#475569';
        ctx.font = `${isAct ? '600' : '400'} 10px "IBM Plex Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(k), cx + dx * lr, cy + dy * lr);
      }
    }

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function renderCanvas() {
    const s = store.getState();
    const n = s.n;
    const tile = store.getActiveTile();
    const ctx = camera.syncCanvas(canvas);
    drawDraftingBackdrop(ctx, camera, n, { showRays: true, showOrigin: true });

    zoomLabelEl.textContent = `${Math.round((camera.zoom / 100) * 100)}%`;

    if (!tile) return;
    const worldVerts = tile.vertices.map((v) => cycToCartesian(v, n));

    // Draw polygon / segment / point
    drawTileShapeCanvas(ctx, worldVerts, camera, {
      fill: tile.color || '#DBEAFE',
      stroke: '#0F172A',
      lineWidth: 1.7,
      alpha: 0.88,
      showOrientationMark: !!tile.showOrientationMark,
    });

    // Optional cyclotomic edge-defining vector overlay
    if (s.shapeEditor.showEdgeVectors && tile.vertices.length >= 2) {
      drawTileEdgeVectorsCanvas(
        ctx,
        {
          baseCycVerts: tile.vertices,
          worldVerts,
          minEdgePx: 14,
          showStepBreakdown: true,
          showLabels: true,
          compact: false,
        },
        camera,
        n
      );
    }

    // Draw tile tree branches, traced offset loop, and directed paths overlay
    const showTreeOverlay = s.shapeEditor.showTreeOverlay !== false;
    const showCurveOverlay = s.shapeEditor.showCurveOverlay !== false;
    if ((showTreeOverlay || showCurveOverlay) && worldVerts.length >= 2) {
      const ex = s.explorer;
      const w2s = (p) => camera.worldToScreen(p);
      const hasTree = tile.tree && Array.isArray(tile.tree.ports) && tile.tree.ports.length > 0;
      const hasPaths = Array.isArray(tile.paths) && tile.paths.some((p) => (p.points || []).length > 0);
      const useTree = hasTree && (ex.curveMode !== 'path' || !hasPaths);
      const usePaths = hasPaths && (ex.curveMode !== 'tree' || !hasTree);

      if (useTree && showTreeOverlay) {
        const centerCart = getTileCenterCartesian(tile, n);
        const sCenter = w2s(centerCart);
        ctx.save();
        ctx.strokeStyle = 'rgba(4, 120, 87, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (const port of tile.tree.ports) {
          const pCart = getTilePortCartesian(tile, port, n);
          const sp = w2s(pCart);
          ctx.beginPath();
          ctx.moveTo(sCenter.x, sCenter.y);
          ctx.lineTo(sp.x, sp.y);
          ctx.stroke();

          ctx.fillStyle = '#047857';
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#047857';
        ctx.beginPath();
        ctx.arc(sCenter.x, sCenter.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (useTree && showCurveOverlay) {
        // Local offset curve preview around this tile's tree
        const singleInst = [
          {
            uid: 'design_preview',
            tileId: tile.id,
            tile,
            origin: { x: 0, y: 0 },
            scale: 1,
            angleRad: 0,
            reflected: false,
            reversePath: false,
            vertices: worldVerts,
          },
        ];
        const treeRes = buildTreeAndContours(singleInst, n, ex.offsetWidth, {
          snipBoundaryEnds: ex.snipBoundaryEnds !== false,
        });
        if (treeRes.loops.length > 0) {
          ctx.save();
          ctx.strokeStyle = ex.curveColor || '#6D28D9';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const loop of treeRes.loops) {
            drawCurveLoopCanvas(ctx, loop.points, loop.closed, ex.bezierSmooth, ex.bezierTension, w2s);
          }
          ctx.restore();
        }
      }

      if (usePaths && showCurveOverlay) {
        ctx.save();
        ctx.strokeStyle = ex.curveColor || '#6D28D9';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const pathObj of tile.paths) {
          const pts = (pathObj.points || []).map((cp) => cycToCartesian(cp, n));
          if (pts.length === 1) {
            const sp = w2s(pts[0]);
            ctx.fillStyle = ex.curveColor || '#6D28D9';
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (pts.length >= 2) {
            drawCurveLoopCanvas(ctx, pts, false, ex.bezierSmooth, ex.bezierTension, w2s);
            drawCurveArrowsCanvas(ctx, pts, false, w2s, {
              color: ex.curveColor || '#6D28D9',
              mode: 'segment',
              size: 6,
              minSegPx: 14,
            });
            const sEnd = w2s(pts[pts.length - 1]);
            ctx.fillStyle = '#B45309';
            ctx.beginPath();
            ctx.arc(sEnd.x, sEnd.y, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    // Draw active turtle elbow chain & dotted heading vector while drawing (hidden once shape is closed)
    const showTurtlePreview =
      s.shapeEditor.tool === 'turtle' &&
      (s.shapeEditor.isDrawing || s.shapeEditor.pendingSteps.length > 0);
    if (showTurtlePreview) {
      const anchor = getAnchorPoint(tile, s);
      let cur = anchor;
      const chainPts = [cycToCartesian(cur, n)];
      for (const stepDir of s.shapeEditor.pendingSteps) {
        cur = cycAdd(cur, cycUnit(stepDir, n), n);
        chainPts.push(cycToCartesian(cur, n));
      }

      ctx.save();
      if (chainPts.length > 1) {
        // Draw amber dashed elbow segments leading to the current elbow tip
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        const p0 = camera.worldToScreen(chainPts[0]);
        ctx.moveTo(p0.x, p0.y);
        for (let i = 1; i < chainPts.length; i++) {
          const pi = camera.worldToScreen(chainPts[i]);
          ctx.lineTo(pi.x, pi.y);
        }
        ctx.stroke();

        // Intermediate elbow joints
        ctx.setLineDash([]);
        ctx.fillStyle = '#B45309';
        for (let i = 1; i < chainPts.length; i++) {
          const pi = camera.worldToScreen(chainPts[i]);
          ctx.beginPath();
          ctx.arc(pi.x, pi.y, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Blue dotted heading vector & exact commit target ring (always matches commitVertex)
      const tipCart = chainPts[chainPts.length - 1];
      const nextStepCart = cycToCartesian(cycAdd(cur, cycUnit(s.shapeEditor.turtleAngle, n), n), n);
      const tipScreen = camera.worldToScreen(tipCart);
      const nextScreen = camera.worldToScreen(nextStepCart);
      const headingIncludedInCommit =
        s.shapeEditor.pendingSteps.length === 0 || !!s.shapeEditor.hasAimedHeading;

      if (headingIncludedInCommit) {
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 1.9;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(tipScreen.x, tipScreen.y);
        ctx.lineTo(nextScreen.x, nextScreen.y);
        ctx.stroke();

        // Candidate commit ring at the tip of the dotted heading vector
        ctx.setLineDash([]);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(nextScreen.x, nextScreen.y, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Subtle heading preview ray (shows Space step direction without implying it is committed)
        ctx.strokeStyle = 'rgba(29, 78, 216, 0.34)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([2, 5]);
        ctx.beginPath();
        ctx.moveTo(tipScreen.x, tipScreen.y);
        ctx.lineTo(nextScreen.x, nextScreen.y);
        ctx.stroke();

        // Candidate commit ring sits right on the end of the amber elbow chain
        ctx.setLineDash([]);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(tipScreen.x, tipScreen.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw numbered vertices
    for (let i = 0; i < worldVerts.length; i++) {
      const sp = camera.worldToScreen(worldVerts[i]);
      const isBase = i === 0;
      const isHov = i === hoveredVertexIdx;

      ctx.save();
      if (isHov && s.shapeEditor.tool === 'erase') {
        ctx.fillStyle = '#DC2626';
        ctx.strokeStyle = '#FFFFFF';
      } else if (isBase || (isHov && s.shapeEditor.tool === 'setBase')) {
        ctx.fillStyle = '#1D4ED8';
        ctx.strokeStyle = '#FFFFFF';
      } else {
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#FFFFFF';
      }
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, isBase || isHov ? 6 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Vertex index label
      ctx.fillStyle = isBase ? '#1D4ED8' : '#334155';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillText(`#${i}`, sp.x + 8, sp.y - 7);
      ctx.restore();
    }
  }

  function renderUI() {
    const s = store.getState();
    const n = s.n;
    const tile = store.getActiveTile();

    if (tile && lastFitTileId !== tile.id) {
      lastFitTileId = tile.id;
      setTimeout(() => fitActiveTile(), 0);
    }

    // Sub-toolbar states
    container.querySelectorAll('[data-tool]').forEach((btn) => {
      const active = btn.dataset.tool === s.shapeEditor.tool;
      btn.className = `px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
        active ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
      }`;
    });

    container.querySelectorAll('[data-stepmode]').forEach((btn) => {
      const active = btn.dataset.stepmode === s.shapeEditor.stepMode;
      btn.className = `px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
        active ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
      }`;
    });

    container.querySelectorAll('[data-coordmode]').forEach((btn) => {
      const active = btn.dataset.coordmode === s.shapeEditor.coordDisplay;
      btn.className = `px-2 py-0.5 rounded whitespace-nowrap transition-colors ${
        active ? 'bg-white text-[#0F172A] font-medium shadow-xs' : 'text-[#475569]'
      }`;
    });

    const deg = ((s.shapeEditor.turtleAngle * 180) / n).toFixed(1);
    turtleReadoutEl.textContent = `Angle ${s.shapeEditor.turtleAngle}·ζ (${deg}°)`;
    const activeElbowSteps =
      s.shapeEditor.pendingSteps.length > 0 && s.shapeEditor.hasAimedHeading
        ? [...s.shapeEditor.pendingSteps, s.shapeEditor.turtleAngle]
        : s.shapeEditor.pendingSteps;
    elbowReadoutEl.textContent = `Elbow [${activeElbowSteps.join(', ')}]`;
    fieldMetaEl.textContent = `n = ${n} · ζ = ${(180 / n).toFixed(1)}°`;
    if (document.activeElement !== nInputEl) nInputEl.value = String(n);
    treeToggleEl.checked = s.shapeEditor.showTreeOverlay !== false;
    curveToggleEl.checked = s.shapeEditor.showCurveOverlay !== false;
    edgeVecToggleEl.checked = !!s.shapeEditor.showEdgeVectors;

    // Tile collection list
    tileListEl.innerHTML = '';
    for (const t of s.tiles) {
      const isSelected = tile && t.id === tile.id;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `w-full px-3 py-2.5 flex items-center gap-3 text-left transition-colors ${
        isSelected ? 'bg-[#EFF6FF]' : 'hover:bg-[#F1F5F9]'
      }`;
      const thumb = document.createElement('canvas');
      thumb.className = 'shrink-0 rounded bg-white border border-[#E2E8F0]';
      renderTileThumbnail(thumb, t, n, 48);

      const info = document.createElement('div');
      info.className = 'min-w-0 flex-1';
      info.innerHTML = `
        <div class="text-xs font-medium ${isSelected ? 'text-[#1D4ED8]' : 'text-[#0F172A]'} truncate">${t.name}</div>
        <div class="text-[11px] text-[#475569] font-mono tabular-nums">${t.vertices.length}v · ${t.kind}</div>
      `;
      row.appendChild(thumb);
      row.appendChild(info);
      row.addEventListener('click', () => store.selectTile(t.id));
      tileListEl.appendChild(row);
    }

    // Active tile properties
    if (tile) {
      if (document.activeElement !== tileNameEl) tileNameEl.value = tile.name;
      oriToggleEl.checked = !!tile.showOrientationMark;

      colorSwatchesEl.innerHTML = '';
      for (const col of DRAFTING_TILE_COLORS.slice(0, 6)) {
        const sw = document.createElement('button');
        sw.type = 'button';
        sw.className = `w-4 h-4 rounded-full border ${
          tile.color === col ? 'border-[#0F172A] scale-110' : 'border-[#CBD5E1]'
        }`;
        sw.style.backgroundColor = col;
        sw.title = col;
        sw.addEventListener('click', () => {
          store.mutate(
            (st) => {
              const target = st.tiles.find((x) => x.id === tile.id);
              if (target) target.color = col;
            },
            { history: true }
          );
        });
        colorSwatchesEl.appendChild(sw);
      }

      // Vertex list
      vertexListEl.innerHTML = '';
      tile.vertices.forEach((v, idx) => {
        const cart = cycToCartesian(v, n);
        const cycStr = formatCycPoint(v, n, s.shapeEditor.coordDisplay);
        const row = document.createElement('div');
        row.className =
          'flex items-center justify-between gap-2 px-2 py-1 rounded bg-white border border-[#E2E8F0]';
        row.innerHTML = `
          <div class="min-w-0 truncate">
            <span class="${idx === 0 ? 'text-[#1D4ED8] font-semibold' : 'text-[#475569]'}">#${idx}</span>
            <span class="text-[#0F172A] ml-1.5">${cycStr}</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <span class="text-[10px] text-[#64748B]">(${cart.x.toFixed(2)}, ${cart.y.toFixed(2)})</span>
            ${
              tile.vertices.length > 1
                ? `<button data-del-v="${idx}" class="text-[#94A3B8] hover:text-[#DC2626] px-1" title="Remove vertex">×</button>`
                : ''
            }
          </div>
        `;
        const delBtn = row.querySelector('[data-del-v]');
        if (delBtn) {
          delBtn.addEventListener('click', () => removeVertexAt(idx));
        }
        vertexListEl.appendChild(row);
      });
    }

    renderStarCompass();
    renderCanvas();
  }

  function removeVertexAt(idx) {
    const tile = store.getActiveTile();
    if (!tile || tile.vertices.length <= 1) return;
    store.mutate(
      (st) => {
        const t = st.tiles.find((x) => x.id === tile.id);
        if (!t || t.vertices.length <= 1) return;
        t.vertices.splice(idx, 1);
        t.kind = t.vertices.length >= 3 ? 'polygon' : t.vertices.length === 2 ? 'segment' : 'point';
        if (t.tree) {
          t.tree.center = cycAverage(t.vertices, st.n);
          t.tree.ports = t.tree.ports.filter((p) => p.index < t.vertices.length);
        }
      },
      { history: true }
    );
  }

  function setBaseVertex(idx) {
    const tile = store.getActiveTile();
    if (!tile || idx < 0 || idx >= tile.vertices.length) return;
    store.mutate(
      (st) => {
        const t = st.tiles.find((x) => x.id === tile.id);
        if (!t) return;
        const shift = t.vertices[idx];
        const reordered = [];
        for (let i = 0; i < t.vertices.length; i++) {
          reordered.push(cycSub(t.vertices[(idx + i) % t.vertices.length], shift, st.n));
        }
        t.vertices = reordered;
        if (t.tree) {
          t.tree.center = cycAverage(t.vertices, st.n);
          t.tree.ports = t.tree.ports.map((p) => ({
            ...p,
            index: mod(p.index - idx, t.vertices.length),
          }));
        }
        for (const p of t.paths || []) {
          p.points = p.points.map((pt) => cycSub(pt, shift, st.n));
        }
      },
      { history: true }
    );
    store.toast(`Set vertex #${idx} as new base point #0`);
  }

  function transformActiveTile(op) {
    const tile = store.getActiveTile();
    if (!tile) return;
    store.mutate(
      (st) => {
        const t = st.tiles.find((x) => x.id === tile.id);
        if (!t) return;
        const mapPt = (p) => {
          if (op === 'rot-ccw') return cycRotate(p, 1, st.n);
          if (op === 'rot-cw') return cycRotate(p, -1, st.n);
          if (op === 'reflect') return cycReflectX(p, st.n);
          if (op === 'scale2') return cycScaleRat(p, 2, 1, st.n);
          return p;
        };
        t.vertices = t.vertices.map(mapPt);
        if (t.tree) t.tree.center = cycAverage(t.vertices, st.n);
        for (const p of t.paths || []) {
          p.points = p.points.map(mapPt);
        }
      },
      { history: true }
    );
  }

  // Event bindings
  container.querySelector('[data-act="new-poly"]').addEventListener('click', () => store.createTile('polygon'));
  container.querySelector('[data-act="new-seg"]').addEventListener('click', () => store.createTile('segment'));
  container.querySelector('[data-act="new-pt"]').addEventListener('click', () => store.createTile('point'));
  container.querySelector('[data-act="dup-tile"]').addEventListener('click', () => {
    const t = store.getActiveTile();
    if (t) store.duplicateTile(t.id);
  });
  container.querySelector('[data-act="del-tile"]').addEventListener('click', () => {
    const t = store.getActiveTile();
    if (t) store.deleteTile(t.id);
  });
  container.querySelector('[data-act="save-tile-cyc"]').addEventListener('click', () => {
    const t = store.getActiveTile();
    if (t) {
      exportSingleTileJSON(t, store.getState().n, 'cyclotomic');
      store.toast(`Exported ${t.name} (Cyclotomic JSON)`);
    }
  });
  container.querySelector('[data-act="save-tile-cart"]').addEventListener('click', () => {
    const t = store.getActiveTile();
    if (t) {
      exportSingleTileJSON(t, store.getState().n, 'cartesian');
      store.toast(`Exported ${t.name} (Cartesian JSON)`);
    }
  });
  container.querySelector('[data-act="load-tile"]').addEventListener('click', () => {
    onRequestImportFile();
  });

  container.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.mutate((s) => {
        s.shapeEditor.tool = btn.dataset.tool;
      });
    });
  });

  container.querySelectorAll('[data-stepmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.mutate((s) => {
        s.shapeEditor.stepMode = btn.dataset.stepmode;
      });
    });
  });

  container.querySelectorAll('[data-coordmode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.mutate((s) => {
        s.shapeEditor.coordDisplay = btn.dataset.coordmode;
      });
    });
  });

  container.querySelector('[data-act="apply-n"]').addEventListener('click', () => {
    const val = parseInt(nInputEl.value, 10);
    if (Number.isFinite(val) && val >= 3 && val <= 24) {
      store.setSymmetryOrder(val);
    }
  });

  container.querySelector('[data-act="turtle-step"]').addEventListener('click', (e) => {
    e.currentTarget?.blur?.();
    addUnitStep(store.getState().shapeEditor.turtleAngle);
  });
  container.querySelector('[data-act="turtle-commit"]').addEventListener('click', (e) => {
    e.currentTarget?.blur?.();
    commitVertex();
  });
  container.querySelector('[data-act="turtle-clear"]').addEventListener('click', (e) => {
    e.currentTarget?.blur?.();
    store.mutate((s) => {
      s.shapeEditor.pendingSteps = [];
      s.shapeEditor.hasAimedHeading = !!s.shapeEditor.isDrawing;
    });
  });
  container.querySelector('[data-act="turtle-done"]').addEventListener('click', (e) => {
    e.currentTarget?.blur?.();
    store.mutate((s) => {
      s.shapeEditor.pendingSteps = [];
      s.shapeEditor.hasAimedHeading = false;
      s.shapeEditor.isDrawing = false;
    });
    fitActiveTile();
    store.toast('Polygon closed and saved to collection');
  });

  container.querySelectorAll('[data-xf]').forEach((btn) => {
    btn.addEventListener('click', () => transformActiveTile(btn.dataset.xf));
  });

  tileNameEl.addEventListener('change', () => {
    const tile = store.getActiveTile();
    if (!tile) return;
    store.mutate(
      (s) => {
        const t = s.tiles.find((x) => x.id === tile.id);
        if (t) t.name = tileNameEl.value.trim() || t.name;
      },
      { history: true }
    );
  });

  oriToggleEl.addEventListener('change', () => {
    const tile = store.getActiveTile();
    if (!tile) return;
    store.mutate((s) => {
      const t = s.tiles.find((x) => x.id === tile.id);
      if (t) t.showOrientationMark = oriToggleEl.checked;
    });
  });

  treeToggleEl.addEventListener('change', () => {
    store.mutate((s) => {
      s.shapeEditor.showTreeOverlay = treeToggleEl.checked;
    });
  });

  curveToggleEl.addEventListener('change', () => {
    store.mutate((s) => {
      s.shapeEditor.showCurveOverlay = curveToggleEl.checked;
    });
  });

  edgeVecToggleEl.addEventListener('change', () => {
    store.mutate((s) => {
      s.shapeEditor.showEdgeVectors = edgeVecToggleEl.checked;
    });
  });

  coordFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = store.getState();
    const tile = store.getActiveTile();
    if (!tile) return;
    const pt = parseCycInput(coordInputEl.value, s.n);
    if (!pt) {
      store.toast('Enter vector indices like [0, 2, 2] or reduced (1,0,-1)/2', 'warning');
      return;
    }
    const targetPt =
      s.shapeEditor.stepMode === 'relative'
        ? cycAdd(getAnchorPoint(tile, s), pt, s.n)
        : cycAdd(tile.vertices[0] || cycZero(s.n), pt, s.n);

    store.mutate(
      (st) => {
        const t = st.tiles.find((x) => x.id === tile.id);
        if (!t) return;
        t.vertices.push(targetPt);
        t.kind = t.vertices.length >= 3 ? 'polygon' : t.vertices.length === 2 ? 'segment' : 'point';
        if (t.tree) t.tree.center = cycAverage(t.vertices, st.n);
      },
      { history: true }
    );
    coordInputEl.value = '';
    fitActiveTile();
  });

  // Camera buttons
  container.querySelector('[data-cam="zoom-in"]').addEventListener('click', () => {
    camera.zoomAtScreen(camera.width / 2, camera.height / 2, 1.25);
    renderCanvas();
  });
  container.querySelector('[data-cam="zoom-out"]').addEventListener('click', () => {
    camera.zoomAtScreen(camera.width / 2, camera.height / 2, 0.8);
    renderCanvas();
  });
  container.querySelector('[data-cam="fit"]').addEventListener('click', fitActiveTile);

  // Star compass click & hover
  function starDirFromEvent(e) {
    const rect = starCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = -(e.clientY - rect.top - rect.height / 2);
    if (Math.hypot(x, y) < 12) return -1;
    const ang = Math.atan2(y, x);
    const n = store.getState().n;
    const k = Math.round((ang / Math.PI) * n);
    return mod(k, 2 * n);
  }

  starCanvas.addEventListener('mousemove', (e) => {
    const dir = starDirFromEvent(e);
    if (dir !== hoveredStarDir) {
      hoveredStarDir = dir;
      renderStarCompass();
    }
  });
  starCanvas.addEventListener('mouseleave', () => {
    hoveredStarDir = -1;
    renderStarCompass();
  });
  starCanvas.addEventListener('click', (e) => {
    const dir = starDirFromEvent(e);
    if (dir >= 0) addUnitStep(dir);
  });

  // Main canvas interactions
  function findVertexNearScreen(sx, sy) {
    const s = store.getState();
    const tile = store.getActiveTile();
    if (!tile) return -1;
    let best = -1;
    let bestDist = 14;
    tile.vertices.forEach((v, idx) => {
      const sp = camera.worldToScreen(cycToCartesian(v, s.n));
      const d = Math.hypot(sp.x - sx, sp.y - sy);
      if (d < bestDist) {
        bestDist = d;
        best = idx;
      }
    });
    return best;
  }

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const tool = store.getState().shapeEditor.tool;
    const vIdx = findVertexNearScreen(sx, sy);

    if (tool === 'erase' && vIdx >= 0) {
      removeVertexAt(vIdx);
      return;
    }
    if (tool === 'setBase' && vIdx >= 0) {
      setBaseVertex(vIdx);
      return;
    }

    isPanning = true;
    panLast = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  function onMouseMove(e) {
    if (isPanning) {
      camera.panByScreen(e.clientX - panLast.x, e.clientY - panLast.y);
      panLast = { x: e.clientX, y: e.clientY };
      renderCanvas();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom
    ) {
      const idx = findVertexNearScreen(e.clientX - rect.left, e.clientY - rect.top);
      if (idx !== hoveredVertexIdx) {
        hoveredVertexIdx = idx;
        renderCanvas();
      }
    }
  }

  function onMouseUp() {
    isPanning = false;
  }

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      camera.zoomAtScreen(e.clientX - rect.left, e.clientY - rect.top, factor);
      renderCanvas();
    },
    { passive: false }
  );

  // Keyboard turtle controls
  function onKeyDown(e) {
    if (store.getState().phase !== 'shapes') return;
    if (
      e.target &&
      (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')
    ) {
      return;
    }
    const s = store.getState();
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      store.mutate((st) => {
        st.shapeEditor.turtleAngle = mod(st.shapeEditor.turtleAngle + 1, 2 * st.n);
        st.shapeEditor.isDrawing = true;
        st.shapeEditor.hasAimedHeading = true;
      });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      store.mutate((st) => {
        st.shapeEditor.turtleAngle = mod(st.shapeEditor.turtleAngle - 1, 2 * st.n);
        st.shapeEditor.isDrawing = true;
        st.shapeEditor.hasAimedHeading = true;
      });
    } else if (e.key === ' ') {
      e.preventDefault();
      addUnitStep(s.shapeEditor.turtleAngle);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      commitVertex();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      if (s.shapeEditor.pendingSteps.length > 0 && s.shapeEditor.hasAimedHeading) {
        store.mutate((st) => {
          st.shapeEditor.hasAimedHeading = false;
        });
      } else if (s.shapeEditor.pendingSteps.length > 0) {
        store.mutate((st) => {
          st.shapeEditor.pendingSteps.pop();
          st.shapeEditor.hasAimedHeading = st.shapeEditor.pendingSteps.length === 0;
        });
      } else {
        const tile = store.getActiveTile();
        if (tile && tile.vertices.length > 1) {
          removeVertexAt(tile.vertices.length - 1);
        }
      }
    } else if (e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      store.mutate((st) => {
        st.shapeEditor.pendingSteps = [];
        st.shapeEditor.hasAimedHeading = false;
        st.shapeEditor.isDrawing = false;
      });
      fitActiveTile();
      store.toast('Polygon closed');
    }
  }

  window.addEventListener('keydown', onKeyDown);
  const ro = new ResizeObserver(() => renderCanvas());
  ro.observe(canvas);

  const unsub = store.subscribe(() => renderUI());
  renderUI();

  return {
    getCanvas: () => canvas,
    destroy() {
      unsub();
      ro.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}
