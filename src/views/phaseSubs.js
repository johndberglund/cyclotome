/**
 * Phase 2 — Substitution Rules & Patch Builder (Pure Vanilla JS + HTML5 Canvas)
 *
 * Features:
 * - Left-side Tile Collection gallery (drag onto canvas or click to add)
 * - Two modes: Substitution Rule (linked to active parent tile) & Standalone Seed Patch
 * - Exact cyclotomic vertex-to-vertex, midpoint, and centroid magnetic snapping
 * - Left/Right arrows rotate by +-zeta, Up arrow reflects over x-axis, Copy/Paste/Delete, Shift multi-select
 * - Tile placement order list with Up/Down reordering & Reverse Order
 * - Interactive 2-point Inflation Calibration locking global lambda across all tiles
 * - Enlarged target ghost outline, border-overlap highlighting & edge-pattern readout
 * - Patch Save (Cyclotomic / Cartesian JSON) & Load
 */

import {
  computeComplexRatio,
  computeNGonPacking,
  cycAdd,
  cycAverage,
  cycExactDiv,
  cycMul,
  cycReflectX,
  cycRotate,
  cycSub,
  cycToCartesian,
  cycUnit,
  cycZero,
  distCart,
  formatExactInflationLabel,
  matchExactCyclotomicLambda,
  mod,
  pointInPolygonCart,
  transformCartesianPoint,
} from '../math/cyclotomic.js';
import {
  analyzeRuleOverlaps,
  analyzeRulePathDirections,
  analyzeRulePortAlignment,
  applyChildPortsFromParent,
  applyParentPortsFromRule,
  applyRulePathReversals,
  backPropagateAllRulePorts,
  buildDirectedPaths,
  expandSubstitutions,
  findOffGridPlacements,
  getEnlargedTargetCartesian,
  getPlacementCartesian,
  getSnapPointsForPlacement,
  getTileCenterCartesian,
  getTilePortCartesian,
  getTilePortT,
  snapPlacementListToExactLattice,
} from '../engine/substitution.js';
import { buildTreeAndContours, drawCurveArrowsCanvas, drawCurveLoopCanvas } from '../engine/treeTracer.js';
import {
  CanvasCamera,
  drawDraftingBackdrop,
  drawTileEdgeVectorsCanvas,
  drawTileShapeCanvas,
  renderTileThumbnail,
} from '../canvas/viewport.js';
import { exportPatchJSON } from '../io/exporter.js';

export function mountPhaseSubs(container, store, onRequestImportFile) {
  container.innerHTML = `
    <div class="flex flex-1 min-h-0 w-full overflow-hidden">
      <!-- Left Tile Collection Gallery -->
      <aside class="w-64 shrink-0 bg-[#F8FAFC] border-r border-[#E2E8F0] flex flex-col min-h-0">
        <!-- Starting / Parent Tile Reference Preview (visible in Substitution Rule mode) -->
        <div data-role="parent-preview-box" class="border-b border-[#E2E8F0] bg-white shrink-0">
          <div class="px-3.5 py-2 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-[10px] uppercase tracking-wider font-semibold text-[#475569]">Starting Tile</div>
              <div data-role="parent-preview-name" class="text-xs font-semibold text-[#1D4ED8] truncate"></div>
            </div>
            <button data-act="toggle-parent-preview" type="button" class="px-1.5 py-0.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 rounded" title="Hide / show starting tile preview">−</button>
          </div>
          <div data-role="parent-preview-body" class="p-2.5 bg-white">
            <canvas data-role="parent-preview-canvas" class="w-full h-[148px] block rounded border border-[#E2E8F0] bg-[#FAFBFD]"></canvas>
            <div data-role="parent-preview-meta" class="mt-1.5 flex items-center justify-between text-[11px] font-mono text-[#475569] tabular-nums"></div>
          </div>
        </div>

        <div class="px-4 py-2.5 border-b border-[#E2E8F0]">
          <h2 class="text-sm font-semibold text-[#0F172A]">Tile Collection</h2>
          <p class="text-[11px] text-[#475569] mt-0.5">Click a tile to edit its rule · drag or + to place</p>
        </div>
        <div data-role="gallery" class="flex-1 overflow-y-auto studio-scroll divide-y divide-[#E2E8F0]"></div>
        <div class="p-3 border-t border-[#E2E8F0] bg-[#F1F5F9]/60 space-y-1.5">
          <div class="text-[11px] font-medium text-[#475569]">Save / Load Active Patch</div>
          <div class="flex gap-1.5">
            <button data-act="save-patch-cyc" class="flex-1 px-2 py-1.5 text-xs bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC] rounded whitespace-nowrap">Save Cyc</button>
            <button data-act="save-patch-cart" class="flex-1 px-2 py-1.5 text-xs bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC] rounded whitespace-nowrap">Save XY</button>
            <button data-act="load-patch" class="px-2 py-1.5 text-xs bg-white border border-[#CBD5E1] text-[#1D4ED8] hover:bg-[#EFF6FF] rounded whitespace-nowrap">Load</button>
          </div>
        </div>
      </aside>

      <!-- Main Patch / Substitution Canvas -->
      <section class="flex-1 flex flex-col min-w-0 min-h-0 relative bg-white">
        <!-- Sub-toolbar -->
        <div class="h-11 px-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-4 shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="inline-flex items-center p-0.5 bg-[#E2E8F0]/70 rounded-md">
              <button data-submode="rule" class="px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors">Substitution Rule</button>
              <button data-submode="patch" class="px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors">Seed Patch</button>
            </div>
            <div class="h-4 w-px bg-[#CBD5E1]"></div>
            <span data-role="editing-context" class="text-xs font-medium text-[#0F172A] truncate"></span>
          </div>

          <div class="flex items-center gap-3 text-xs shrink-0">
            <label class="flex items-center gap-1.5 text-[#334155] cursor-pointer select-none whitespace-nowrap">
              <input data-role="snap-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
              <span>Snap</span>
            </label>
            <label class="flex items-center gap-1.5 text-[#334155] cursor-pointer select-none whitespace-nowrap">
              <input data-role="ghost-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
              <span>Target Outline</span>
            </label>
            <label class="flex items-center gap-1.5 text-[#334155] cursor-pointer select-none whitespace-nowrap">
              <input data-role="tree-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
              <span>Tree</span>
            </label>
            <label class="flex items-center gap-1.5 text-[#334155] cursor-pointer select-none whitespace-nowrap">
              <input data-role="curve-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
              <span>Curve</span>
            </label>
            <label class="flex items-center gap-1.5 text-[#334155] cursor-pointer select-none whitespace-nowrap">
              <input data-role="edgevec-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
              <span>Edge Vectors</span>
            </label>
            <button data-act="calibrate" class="px-2.5 py-1 text-xs font-medium bg-white border border-[#CBD5E1] text-[#1D4ED8] hover:bg-[#EFF6FF] rounded whitespace-nowrap">Calibrate Scale</button>
          </div>
        </div>

        <!-- Calibration Banner (hidden unless calibrating) -->
        <div data-role="calib-banner" class="hidden px-4 py-2 bg-[#EFF6FF] border-b border-[#BFDBFE] flex items-center justify-between gap-3 text-xs text-[#1E3A8A]">
          <span data-role="calib-text">Click the patch point matching Base Point #0 of the enlarged parent tile.</span>
          <button data-act="cancel-calib" class="px-2 py-0.5 text-xs font-medium bg-white border border-[#93C5FD] text-[#1D4ED8] rounded whitespace-nowrap">Cancel</button>
        </div>

        <div class="flex-1 relative min-h-0 overflow-hidden">
          <canvas data-role="subs-canvas" class="w-full h-full block cursor-default"></canvas>

          <!-- Floating Bottom-Left Camera Controls -->
          <div class="absolute bottom-3 left-3 flex items-center gap-1 bg-white/95 border border-[#CBD5E1] rounded-md px-1.5 py-1 shadow-xs">
            <button data-cam="zoom-out" class="w-7 h-7 flex items-center justify-center text-sm text-[#334155] hover:bg-[#F1F5F9] rounded">−</button>
            <span data-role="zoom-label" class="px-1.5 text-xs font-mono tabular-nums text-[#475569]">100%</span>
            <button data-cam="zoom-in" class="w-7 h-7 flex items-center justify-center text-sm text-[#334155] hover:bg-[#F1F5F9] rounded">+</button>
            <div class="h-4 w-px bg-[#E2E8F0] mx-0.5"></div>
            <button data-cam="fit" class="px-2 h-7 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Fit</button>
          </div>

          <!-- Keyboard Shortcut Legend -->
          <div class="absolute bottom-3 right-3 bg-white/95 border border-[#E2E8F0] rounded-md px-3 py-1.5 text-[11px] text-[#475569] flex items-center gap-2.5 pointer-events-none">
            <span><kbd class="font-mono font-medium text-[#0F172A]">←/→</kbd> Rotate ζ</span>
            <span aria-hidden="true">·</span>
            <span><kbd class="font-mono font-medium text-[#0F172A]">↑</kbd> Reflect X</span>
            <span aria-hidden="true">·</span>
            <span><kbd class="font-mono font-medium text-[#0F172A]">Shift+Click</kbd> Multi-select</span>
            <span aria-hidden="true">·</span>
            <span><kbd class="font-mono font-medium text-[#0F172A]">Del</kbd> Remove</span>
          </div>
        </div>
      </section>

      <!-- Right Inspector Deck -->
      <aside class="w-80 shrink-0 bg-[#F8FAFC] border-l border-[#E2E8F0] flex flex-col min-h-0 overflow-y-auto studio-scroll">
        <!-- Global Inflation & Overlap Summary -->
        <div class="p-4 border-b border-[#E2E8F0] space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-xs font-semibold text-[#0F172A]">Global Inflation Factor</h3>
            <span data-role="lambda-readout" class="text-xs font-mono text-[#1D4ED8] tabular-nums truncate">φ² ≈ 2.618</span>
          </div>
          <div class="flex items-center gap-1.5">
            <input data-role="lambda-input" type="number" step="0.0001" min="1.05" max="25" class="w-22 px-2 py-1 text-xs font-mono bg-white border border-[#CBD5E1] rounded" />
            <button data-act="set-lambda" class="px-2 py-1 text-xs font-medium bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Apply</button>
            <button data-act="exact-en-lambda" class="flex-1 px-2 py-1 text-xs font-medium bg-white border border-[#93C5FD] text-[#1D4ED8] hover:bg-[#EFF6FF] rounded whitespace-nowrap" title="Set exact cyclotomic expansion factor for this symmetry order">Exact φ²</button>
          </div>
          <div data-role="lambda-status" class="text-[11px]"></div>
          <div data-role="offgrid-banner" class="hidden p-2 rounded border border-[#F59E0B]/60 bg-[#FFFBEB] space-y-1.5">
            <div data-role="offgrid-text" class="text-[11px] font-medium text-[#92400E]"></div>
            <button data-act="snap-all-exact" type="button" class="w-full px-2 py-1 text-xs font-medium bg-white border border-[#F59E0B] text-[#92400E] hover:bg-[#FEF3C7] rounded whitespace-nowrap">Snap All to Exact Lattice</button>
          </div>
          <div class="pt-2 border-t border-[#E2E8F0] space-y-1">
            <label class="flex items-center justify-between gap-2 text-xs text-[#0F172A] font-medium cursor-pointer select-none">
              <span class="whitespace-nowrap">Overhanging Tiles (Merge)</span>
              <input data-role="overhang-toggle" type="checkbox" class="rounded border-[#CBD5E1]" />
            </label>
            <p data-role="overhang-hint" class="hidden text-[11px] text-[#0369A1] leading-snug">
              Tiles may overhang the target outline; duplicate footprints merge at each iteration.
            </p>
          </div>
          <div data-role="overlap-summary" class="text-xs text-[#475569]"></div>
          <div data-role="port-sync-box" class="hidden pt-2 border-t border-[#E2E8F0] space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold text-[#0F172A]">Boundary Ports (Up-Down)</span>
              <span data-role="port-sync-status" class="text-[11px] font-mono tabular-nums"></span>
            </div>
            <div data-role="port-sync-detail" class="text-[11px] text-[#475569] leading-snug"></div>
            <div class="grid grid-cols-2 gap-1.5">
              <button data-act="ports-from-rule" type="button" class="px-2 py-1 text-[11px] font-medium bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] rounded whitespace-nowrap" title="Work backwards from this substitution's exiting tree branches to set the parent tile's ports">Parent ← Rule</button>
              <button data-act="ports-to-children" type="button" class="px-2 py-1 text-[11px] font-medium bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] rounded whitespace-nowrap" title="Snap child tile edge ports to match this parent tile's enlarged boundary ports">Children ← Parent</button>
            </div>
            <button data-act="ports-backprop-all" type="button" class="w-full px-2 py-1 text-[11px] font-medium bg-white border border-[#93C5FD] text-[#1D4ED8] hover:bg-[#EFF6FF] rounded whitespace-nowrap" title="Run a topological backward pass from every substitution rule to derive where parent tree branches hit">Back-Propagate All Rules</button>
          </div>
          <div data-role="path-dir-box" class="hidden pt-2 border-t border-[#E2E8F0] space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold text-[#0F172A]">Path Direction Check</span>
              <span data-role="path-dir-status" class="text-[11px] font-mono tabular-nums"></span>
            </div>
            <div data-role="path-dir-detail" class="text-[11px] text-[#475569] leading-snug"></div>
            <button data-act="fix-path-reversals" type="button" class="hidden w-full px-2 py-1 text-[11px] font-medium bg-[#FFFBEB] border border-[#F59E0B] text-[#92400E] hover:bg-[#FEF3C7] rounded whitespace-nowrap" title="Automatically toggle Path Direction Reversal on child tiles pointing backward">Auto-Fix Path Reversals</button>
          </div>
        </div>

        <!-- Selected Tile Manipulation -->
        <div class="p-4 border-b border-[#E2E8F0] space-y-2.5">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold text-[#0F172A]">Selection Controls</h3>
            <span data-role="sel-count" class="text-xs font-mono text-[#475569] tabular-nums">0 selected</span>
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <button data-sel="rot-ccw" class="px-2 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded whitespace-nowrap">+ζ (←)</button>
            <button data-sel="rot-cw" class="px-2 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded whitespace-nowrap">−ζ (→)</button>
            <button data-sel="reflect" class="px-2 py-1.5 text-xs bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Reflect (↑)</button>
            <button data-sel="copy" class="px-2 py-1.5 text-xs bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Copy</button>
            <button data-sel="paste" class="px-2 py-1.5 text-xs bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Paste</button>
            <button data-sel="delete" class="px-2 py-1.5 text-xs bg-white border border-[#CBD5E1] text-[#DC2626] hover:bg-[#FEF2F2] rounded whitespace-nowrap">Delete</button>
          </div>
          <button data-sel="rev-path" class="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] rounded whitespace-nowrap">
            Toggle Path Direction Reversal
          </button>
        </div>

        <!-- Placement Order List -->
        <div class="p-4 flex-1 flex flex-col min-h-0 space-y-2.5">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold text-[#0F172A]">Placement Order</h3>
            <div class="flex items-center gap-1.5">
              <button data-act="reverse-order" class="px-2 py-0.5 text-[11px] font-medium bg-white border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] rounded whitespace-nowrap">Reverse</button>
              <button data-act="clear-all" class="px-2 py-0.5 text-[11px] font-medium bg-white border border-[#CBD5E1] text-[#DC2626] hover:bg-[#FEF2F2] rounded whitespace-nowrap">Clear</button>
            </div>
          </div>

          <div class="flex items-center gap-1.5">
            <select data-role="copy-from-select" class="flex-1 min-w-0 px-2 py-1 text-xs bg-white border border-[#CBD5E1] rounded text-[#0F172A]">
              <option value="">Copy pattern from...</option>
            </select>
            <button data-act="copy-from-btn" type="button" class="px-2.5 py-1 text-xs font-medium bg-white border border-[#CBD5E1] text-[#1D4ED8] hover:bg-[#EFF6FF] rounded whitespace-nowrap">Copy</button>
          </div>

          <div data-role="order-list" class="space-y-1 text-xs"></div>
        </div>
      </aside>
    </div>
  `;

  const canvas = container.querySelector('[data-role="subs-canvas"]');
  const galleryEl = container.querySelector('[data-role="gallery"]');
  const orderListEl = container.querySelector('[data-role="order-list"]');
  const editingContextEl = container.querySelector('[data-role="editing-context"]');
  const snapToggleEl = container.querySelector('[data-role="snap-toggle"]');
  const ghostToggleEl = container.querySelector('[data-role="ghost-toggle"]');
  const treeToggleEl = container.querySelector('[data-role="tree-toggle"]');
  const curveToggleEl = container.querySelector('[data-role="curve-toggle"]');
  const edgeVecToggleEl = container.querySelector('[data-role="edgevec-toggle"]');
  const zoomLabelEl = container.querySelector('[data-role="zoom-label"]');
  const lambdaReadoutEl = container.querySelector('[data-role="lambda-readout"]');
  const lambdaInputEl = container.querySelector('[data-role="lambda-input"]');
  const exactLambdaBtn = container.querySelector('[data-act="exact-en-lambda"]');
  const lambdaStatusEl = container.querySelector('[data-role="lambda-status"]');
  const offGridBannerEl = container.querySelector('[data-role="offgrid-banner"]');
  const offGridTextEl = container.querySelector('[data-role="offgrid-text"]');
  const overhangToggleEl = container.querySelector('[data-role="overhang-toggle"]');
  const overhangHintEl = container.querySelector('[data-role="overhang-hint"]');
  const overlapSummaryEl = container.querySelector('[data-role="overlap-summary"]');
  const portSyncBoxEl = container.querySelector('[data-role="port-sync-box"]');
  const portSyncStatusEl = container.querySelector('[data-role="port-sync-status"]');
  const portSyncDetailEl = container.querySelector('[data-role="port-sync-detail"]');
  const pathDirBoxEl = container.querySelector('[data-role="path-dir-box"]');
  const pathDirStatusEl = container.querySelector('[data-role="path-dir-status"]');
  const pathDirDetailEl = container.querySelector('[data-role="path-dir-detail"]');
  const fixPathRevBtn = container.querySelector('[data-act="fix-path-reversals"]');
  const selCountEl = container.querySelector('[data-role="sel-count"]');
  const calibBannerEl = container.querySelector('[data-role="calib-banner"]');
  const calibTextEl = container.querySelector('[data-role="calib-text"]');
  const parentPreviewBoxEl = container.querySelector('[data-role="parent-preview-box"]');
  const parentPreviewNameEl = container.querySelector('[data-role="parent-preview-name"]');
  const parentPreviewBodyEl = container.querySelector('[data-role="parent-preview-body"]');
  const parentPreviewCanvas = container.querySelector('[data-role="parent-preview-canvas"]');
  const parentPreviewMetaEl = container.querySelector('[data-role="parent-preview-meta"]');
  const parentPreviewToggleBtn = container.querySelector('[data-act="toggle-parent-preview"]');
  const copyFromSelectEl = container.querySelector('[data-role="copy-from-select"]');

  const camera = new CanvasCamera({ cx: 1.2, cy: 1.4, zoom: 85 });
  const parentCam = new CanvasCamera({ cx: 0, cy: 0, zoom: 60 });

  let dragState = null; // { type: 'pan' | 'move' | 'gallery', startWorld, placementsBackup, snapMarker, dragTileId, previewOrigin }
  let activeSnapMarker = null;
  let lastFitContextKey = null;
  let parentPreviewCollapsed = false;
  let clipboardSourceKey = null;

  function getActivePlacements(state) {
    if (state.subsEditor.mode === 'patch') return state.seedPatch;
    const tid = state.activeTileId || state.tiles[0]?.id;
    if (!tid) return [];
    return state.rules[tid]?.placements || [];
  }

  function mutateActivePlacements(updater, { history = true } = {}) {
    store.mutate(
      (s) => {
        if (s.subsEditor.mode === 'patch') {
          updater(s.seedPatch, s);
        } else {
          const tid = s.activeTileId || s.tiles[0]?.id;
          if (!tid) return;
          if (!s.rules[tid]) s.rules[tid] = { placements: [] };
          updater(s.rules[tid].placements, s);
        }
      },
      { history }
    );
  }

  function fitCurrentView() {
    const s = store.getState();
    const tileMap = new Map(s.tiles.map((t) => [t.id, t]));
    const placements = getActivePlacements(s);
    const pts = [];
    for (const pl of placements) {
      pts.push(...getPlacementCartesian(pl, tileMap, s.n));
    }
    if (s.subsEditor.mode === 'rule') {
      const parentTile = store.getActiveTile();
      if (parentTile) {
        pts.push(...getEnlargedTargetCartesian(parentTile, s.inflation, s.n));
      }
    }
    if (pts.length === 0) {
      pts.push({ x: -1, y: -1 }, { x: 2.5, y: 2.5 });
    }
    camera.fitPoints(pts, 0.16);
    renderCanvas();
  }

  /**
   * Collect all exact CycPoint snap targets on canvas (excluding dragged UIDs).
   */
  function collectSnapTargets(state, excludeUidSet) {
    const n = state.n;
    const tileMap = new Map(state.tiles.map((t) => [t.id, t]));
    const targets = [];

    // Origin snap
    targets.push({ cyc: cycZero(n), cart: { x: 0, y: 0 }, kind: 'origin' });

    // Enlarged target vertices & edge midpoints (in Rule mode)
    if (state.subsEditor.mode === 'rule') {
      const parent = store.getActiveTile();
      if (parent) {
        const targetLambdaCyc =
          state.inflation?.cyc ||
          matchExactCyclotomicLambda(state.inflation?.scale, state.inflation?.angleRad, n, 0.01);
        if (targetLambdaCyc) {
          const enlargedVerts = parent.vertices.map((v) => cycMul(v, targetLambdaCyc, n));
          for (const ev of enlargedVerts) {
            targets.push({ cyc: ev, cart: cycToCartesian(ev, n), kind: 'target' });
          }
          if (enlargedVerts.length >= 2) {
            for (let i = 0; i < enlargedVerts.length; i++) {
              const mid = cycAverage(
                [enlargedVerts[i], enlargedVerts[(i + 1) % enlargedVerts.length]],
                n
              );
              targets.push({ cyc: mid, cart: cycToCartesian(mid, n), kind: 'target-mid' });
            }
          }
        }
      }
    }

    const placements = getActivePlacements(state);
    for (const pl of placements) {
      if (excludeUidSet.has(pl.uid)) continue;
      targets.push(...getSnapPointsForPlacement(pl, tileMap, n));
    }
    return targets;
  }

  /**
   * Find best exact vertex-to-vertex / vertex-to-midpoint snap for a dragged placement.
   */
  function solveSnapOrigin(draggedPl, rawWorldOrigin, state, excludeUidSet) {
    const n = state.n;
    const tileMap = new Map(state.tiles.map((t) => [t.id, t]));
    const tile = tileMap.get(draggedPl.tileId);
    if (!tile) return { origin: draggedPl.origin, marker: null };

    const targets = collectSnapTargets(state, excludeUidSet);
    const snapRadiusWorld = 22 / camera.zoom;

    // Local transformed (reflected + rotated) vertices of dragged tile relative to its origin
    const localOffsets = tile.vertices.map((v) => {
      const ref = draggedPl.reflected ? cycReflectX(v, n) : v;
      const rot = cycRotate(ref, draggedPl.rotation || 0, n);
      return { cyc: rot, cart: cycToCartesian(rot, n) };
    });

    let bestDist = snapRadiusWorld;
    let bestOrigin = null;
    let bestMarker = null;

    if (state.subsEditor.snapEnabled) {
      for (const off of localOffsets) {
        const curVertWorld = {
          x: rawWorldOrigin.x + off.cart.x,
          y: rawWorldOrigin.y + off.cart.y,
        };
        for (const tgt of targets) {
          const d = distCart(curVertWorld, tgt.cart);
          if (d < bestDist) {
            bestDist = d;
            bestOrigin = cycSub(tgt.cyc, off.cyc, n);
            bestMarker = tgt.cart;
          }
        }
      }
    }

    if (bestOrigin) {
      return { origin: bestOrigin, marker: bestMarker };
    }

    // Fallback: quantize onto nearest fine rational grid along u_0 and u_1 / integer steps if no vertex snap
    // Represent free drag smoothly using exact 1/4 cyclotomic steps along nearest lattice or nearest unit combo
    const approx = approximateCycFromCartesian(rawWorldOrigin, n);
    return { origin: approx, marker: null };
  }

  function approximateCycFromCartesian(pt, n) {
    // Project onto (u_0, u_k) where u_k is closest to 90 deg, rounded to 1/4 unit for smooth free placement
    const kPerp = Math.max(1, Math.round(n / 2));
    const ax = Math.cos((kPerp * Math.PI) / n);
    const ay = Math.sin((kPerp * Math.PI) / n);
    const b = ay !== 0 ? pt.y / ay : 0;
    const a = pt.x - b * ax;
    const denom = 8;
    const ia = Math.round(a * denom);
    const ib = Math.round(b * denom);
    const coeffs = new Array(n).fill(0);
    coeffs[0] += ia;
    coeffs[kPerp] += ib;
    return { coeffs, denom };
  }

  function renderCanvas() {
    const s = store.getState();
    const n = s.n;
    const ctx = camera.syncCanvas(canvas);
    drawDraftingBackdrop(ctx, camera, n, { showRays: false, showOrigin: true });
    zoomLabelEl.textContent = `${Math.round((camera.zoom / 85) * 100)}%`;

    const tileMap = new Map(s.tiles.map((t) => [t.id, t]));
    const placements = getActivePlacements(s);
    const parentTile = store.getActiveTile();

    let overlapInfo = {
      overlappingUids: new Set(),
      internalOverlapUids: new Set(),
      edgePatterns: [],
      targetPoly: [],
    };
    if (s.subsEditor.mode === 'rule' && parentTile) {
      overlapInfo = analyzeRuleOverlaps(
        parentTile,
        s.rules[parentTile.id],
        tileMap,
        s.inflation,
        n
      );
    } else if (s.subsEditor.mode === 'patch' && placements.length > 1) {
      overlapInfo = analyzeRuleOverlaps(null, { placements }, tileMap, s.inflation, n);
    }

    // Draw placed tiles
    const selectedSet = new Set(s.subsEditor.selectedUids);
    for (let idx = 0; idx < placements.length; idx++) {
      const pl = placements[idx];
      const tile = tileMap.get(pl.tileId);
      if (!tile) continue;
      const verts = getPlacementCartesian(pl, tileMap, n);
      const isSel = selectedSet.has(pl.uid);
      const isInternalCollision =
        s.subsEditor.showOverlapAlerts && overlapInfo.internalOverlapUids.has(pl.uid);
      const isBorderCross =
        s.subsEditor.showOverlapAlerts && overlapInfo.overlappingUids.has(pl.uid);

      let strokeColor = '#334155';
      let lineWidth = 1.1;
      let dashed = false;
      if (isSel) {
        strokeColor = '#1D4ED8';
        lineWidth = 2.4;
      } else if (isInternalCollision) {
        strokeColor = '#DC2626';
        lineWidth = 2.0;
        dashed = true;
      } else if (isBorderCross) {
        strokeColor = s.allowOverhangs ? '#0284C7' : '#DC2626';
        lineWidth = s.allowOverhangs ? 1.6 : 1.8;
        dashed = true;
      }

      drawTileShapeCanvas(ctx, verts, camera, {
        fill: tile.color || '#DBEAFE',
        stroke: strokeColor,
        lineWidth,
        alpha: 0.92,
        showOrientationMark: true,
        dashed,
        reflected: !!pl.reflected,
      });

      // Subtle order number badge in centroid
      if (verts.length >= 2) {
        const c = cycToCartesian(
          cycAdd(pl.origin, cycRotate(pl.reflected ? cycReflectX(cycAverage(tile.vertices, n), n) : cycAverage(tile.vertices, n), pl.rotation || 0, n), n),
          n
        );
        const sc = camera.worldToScreen(c);
        ctx.save();
        ctx.fillStyle = isSel ? '#1D4ED8' : '#475569';
        ctx.font = '500 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), sc.x, sc.y);
        ctx.restore();
      }
    }

    // Draw enlarged target ghost outline + enlarged parent tree port indicators in Rule mode
    if (s.subsEditor.mode === 'rule' && s.subsEditor.showTargetGhost && overlapInfo.targetPoly.length >= 2) {
      drawTileShapeCanvas(ctx, overlapInfo.targetPoly, camera, {
        fill: 'none',
        stroke: '#1D4ED8',
        lineWidth: 2,
        dashed: true,
        alpha: 0.85,
      });

      if (s.subsEditor.showTreeOverlay !== false && parentTile) {
        const portAlign = analyzeRulePortAlignment(
          parentTile,
          s.rules[parentTile.id],
          s.tiles,
          s.inflation,
          n
        );
        const scale = s.inflation?.scale || 2;
        const angleRad = s.inflation?.angleRad || 0;
        const items =
          portAlign.parentPorts.length > 0
            ? portAlign.parentPorts
            : (parentTile.tree?.ports || []).map((port) => ({
                port,
                worldPt: transformCartesianPoint(
                  getTilePortCartesian(parentTile, port, n),
                  { x: 0, y: 0 },
                  scale,
                  angleRad,
                  false
                ),
                matched: true,
                nearestExitOnSameEdge: null,
              }));

        ctx.save();
        // Draw dashed amber gap connectors & rings for misaligned / unmatched boundary exits
        for (const item of items) {
          if (!item.matched && item.nearestExitOnSameEdge) {
            const pA = camera.worldToScreen(item.worldPt);
            const pB = camera.worldToScreen(item.nearestExitOnSameEdge.worldPt);
            ctx.save();
            ctx.strokeStyle = '#D97706';
            ctx.lineWidth = 1.8;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
            ctx.stroke();
            ctx.restore();
          }
        }
        for (const ex of portAlign.boundaryExits) {
          if (ex.matchedParent) continue;
          const sp = camera.worldToScreen(ex.worldPt);
          ctx.save();
          ctx.strokeStyle = '#0D9488';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([2.5, 2]);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 6.2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        // Draw enlarged parent port target diamonds (emerald = aligned, amber = off-center)
        for (const item of items) {
          const sp = camera.worldToScreen(item.worldPt);
          const isWarn = portAlign.hasRuleTree && !item.matched;
          ctx.fillStyle = isWarn ? '#FEF3C7' : '#FFFFFF';
          ctx.strokeStyle = isWarn ? '#D97706' : '#047857';
          ctx.lineWidth = isWarn ? 2.2 : 2;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y - 6);
          ctx.lineTo(sp.x + 6, sp.y);
          ctx.lineTo(sp.x, sp.y + 6);
          ctx.lineTo(sp.x - 6, sp.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Draw gallery drag ghost tile
    if (dragState && dragState.type === 'gallery' && dragState.previewPlacement) {
      const verts = getPlacementCartesian(dragState.previewPlacement, tileMap, n);
      const tile = tileMap.get(dragState.previewPlacement.tileId);
      drawTileShapeCanvas(ctx, verts, camera, {
        fill: tile?.color || '#DBEAFE',
        stroke: '#1D4ED8',
        lineWidth: 2,
        alpha: 0.65,
        showOrientationMark: true,
      });
    }

    // Optional cyclotomic edge-defining vectors on every placed tile
    if (s.subsEditor.showEdgeVectors && placements.length > 0) {
      for (const pl of placements) {
        const tile = tileMap.get(pl.tileId);
        if (!tile || !tile.vertices || tile.vertices.length < 2) continue;
        const verts = getPlacementCartesian(pl, tileMap, n);
        drawTileEdgeVectorsCanvas(
          ctx,
          {
            baseCycVerts: tile.vertices,
            worldVerts: verts,
            rotSteps: pl.rotation || 0,
            reflected: !!pl.reflected,
            scale: 1,
            minEdgePx: 22,
            showStepBreakdown: true,
            showLabels: true,
            compact: true,
          },
          camera,
          n
        );
      }
    }

    // Draw live tree branches, stitched offset curve loops, directed paths, and vertex-collision markers
    const showTreeOverlay = s.subsEditor.showTreeOverlay !== false;
    const showCurveOverlay = s.subsEditor.showCurveOverlay !== false;
    if (showTreeOverlay || showCurveOverlay) {
      const livePlacements =
        dragState && dragState.type === 'gallery' && dragState.previewPlacement
          ? [...placements, dragState.previewPlacement]
          : placements;
      if (livePlacements.length > 0) {
        const ex = s.explorer;
        const snip = ex.snipBoundaryEnds !== false;
        const { instances } = expandSubstitutions(
          livePlacements,
          s.tiles,
          s.rules,
          s.inflation,
          0,
          n,
          { deduplicate: !!s.allowOverhangs }
        );
        const treeRes = buildTreeAndContours(instances, n, ex.offsetWidth, { snipBoundaryEnds: snip });
        const pathRes = buildDirectedPaths(instances, n);
        const hasTree = treeRes.edges.length > 0;
        const hasPaths = pathRes.chains.length > 0;
        const useTree = hasTree && (ex.curveMode !== 'path' || !hasPaths);
        const usePaths = hasPaths && (ex.curveMode !== 'tree' || !hasTree);
        const w2s = (p) => camera.worldToScreen(p);

        if (useTree) {
          if (showTreeOverlay) {
            ctx.save();
            ctx.strokeStyle = 'rgba(4, 120, 87, 0.72)';
            ctx.lineWidth = Math.max(1.2, Math.min(2.4, camera.zoom * 0.028));
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (const e of treeRes.edges) {
              const a = w2s(e.a);
              const b = w2s(e.b);
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
            }
            ctx.stroke();
            ctx.restore();
          }

          if (showCurveOverlay && treeRes.loops.length > 0) {
            ctx.save();
            ctx.strokeStyle = ex.curveColor || '#6D28D9';
            ctx.lineWidth = Math.max(1.4, Math.min(3, camera.zoom * 0.036));
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (const loop of treeRes.loops) {
              drawCurveLoopCanvas(ctx, loop.points, loop.closed, ex.bezierSmooth, ex.bezierTension, w2s);
            }
            ctx.restore();
          }

          // In Seed Patch mode, visually mark exiting boundary branches (warn if > 1 or unmatched interior)
          if (s.subsEditor.mode === 'patch' && treeRes.topology?.exitingBranches?.length > 0) {
            const topo = treeRes.topology;
            const warnMultiple = topo.exteriorExitCount > 1;
            ctx.save();
            for (const exBr of topo.exitingBranches) {
              const sp = w2s(exBr);
              const isWarn = !exBr.isExterior || warnMultiple;
              ctx.strokeStyle = isWarn ? '#D97706' : '#047857';
              ctx.fillStyle = isWarn ? 'rgba(217,119,6,0.22)' : 'rgba(4,120,87,0.18)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(sp.x, sp.y, isWarn ? 7.5 : 5.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          }

          if (showTreeOverlay && treeRes.collisions.length > 0) {
            ctx.save();
            for (const col of treeRes.collisions) {
              const sp = w2s(col);
              ctx.strokeStyle = col.severity === 'error' ? '#DC2626' : '#D97706';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(sp.x, sp.y, 7, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle =
                col.severity === 'error' ? 'rgba(220,38,38,0.2)' : 'rgba(217,119,6,0.2)';
              ctx.fill();
            }
            ctx.restore();
          }
        }

        if (usePaths && showCurveOverlay) {
          const rulePathCheck =
            s.subsEditor.mode === 'rule' && parentTile
              ? analyzeRulePathDirections(
                  parentTile,
                  { placements: livePlacements },
                  s.tiles,
                  s.rules,
                  s.inflation,
                  n
                )
              : null;
          const ink = ex.curveColor || '#6D28D9';
          const lineW = Math.max(1.6, Math.min(3.2, camera.zoom * 0.038));

          if (rulePathCheck && rulePathCheck.mode === 'multipoint') {
            // Draw each child tile's own directed path & arrowheads (amber if pointing backward)
            for (const info of rulePathCheck.placementsInfo) {
              if (!info.worldPts || info.worldPts.length < 2) continue;
              const segColor = info.needsReverseToggle ? '#D97706' : ink;
              ctx.save();
              ctx.strokeStyle = segColor;
              ctx.lineWidth = lineW;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              drawCurveLoopCanvas(ctx, info.worldPts, false, ex.bezierSmooth, ex.bezierTension, w2s);
              ctx.restore();
              drawCurveArrowsCanvas(ctx, info.worldPts, false, w2s, {
                color: segColor,
                mode: 'segment',
                size: Math.max(5.5, Math.min(8.5, lineW * 2.7)),
                minSegPx: 10,
              });
            }
          } else {
            ctx.save();
            ctx.strokeStyle = ink;
            ctx.lineWidth = lineW;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (const chain of pathRes.chains) {
              drawCurveLoopCanvas(ctx, chain.points, chain.closed, ex.bezierSmooth, ex.bezierTension, w2s);
            }
            ctx.restore();
            for (const chain of pathRes.chains) {
              drawCurveArrowsCanvas(ctx, chain.points, chain.closed, w2s, {
                color: ink,
                mode: 'segment',
                size: Math.max(5.5, Math.min(8.5, lineW * 2.7)),
                minSegPx: 14,
              });
            }
            // Highlight centroid tiles flagged as needing path direction reversal
            if (rulePathCheck && rulePathCheck.needsToggleUids.length > 0) {
              ctx.save();
              for (const info of rulePathCheck.placementsInfo) {
                if (!info.needsReverseToggle || !info.currentStart) continue;
                const sp = w2s(info.currentStart);
                ctx.strokeStyle = '#D97706';
                ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              }
              ctx.restore();
            }
          }
        }
      }
    }

    // Draw calibration snap hints
    if (s.subsEditor.calibrating) {
      const targets = collectSnapTargets(s, new Set());
      ctx.save();
      for (const t of targets) {
        const sp = camera.worldToScreen(t.cart);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (s.subsEditor.calibrating.targetA) {
        const sp = camera.worldToScreen(s.subsEditor.calibrating.targetA);
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw active magnetic snap ring
    if (activeSnapMarker) {
      const sp = camera.worldToScreen(activeSnapMarker);
      ctx.save();
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function renderParentPreview() {
    const s = store.getState();
    const n = s.n;
    const parentTile = store.getActiveTile();
    const showBox = s.subsEditor.mode === 'rule' && !!parentTile;
    parentPreviewBoxEl.classList.toggle('hidden', !showBox);
    if (!showBox) return;

    parentPreviewNameEl.textContent = parentTile.name;
    parentPreviewBodyEl.classList.toggle('hidden', parentPreviewCollapsed);
    parentPreviewToggleBtn.textContent = parentPreviewCollapsed ? '+' : '−';

    const portCount = parentTile.tree?.ports?.length || 0;
    const pathCount = (parentTile.paths || []).filter((p) => (p.points || []).length > 0).length;
    const decorLabel =
      portCount > 0 && pathCount > 0
        ? `${portCount} ports · ${pathCount} path${pathCount === 1 ? '' : 's'}`
        : portCount > 0
          ? `${portCount} port${portCount === 1 ? '' : 's'}`
          : pathCount > 0
            ? `${pathCount} path${pathCount === 1 ? '' : 's'}`
            : parentTile.kind;
    parentPreviewMetaEl.innerHTML = `
      <span>${parentTile.vertices.length}v · ${decorLabel}</span>
      <span class="text-[#1D4ED8]">×${(s.inflation?.scale || 2).toFixed(2)}</span>
    `;

    if (parentPreviewCollapsed) return;

    const ctx = parentCam.syncCanvas(parentPreviewCanvas);
    ctx.fillStyle = '#FAFBFD';
    ctx.fillRect(0, 0, parentCam.width, parentCam.height);

    const verts = (parentTile.vertices || []).map((v) => cycToCartesian(v, n));
    if (!verts.length) return;

    const ex = s.explorer;
    const hasTree = portCount > 0;
    const hasPaths = pathCount > 0;
    const showTreeOverlay = s.subsEditor.showTreeOverlay !== false;
    const showCurveOverlay = s.subsEditor.showCurveOverlay !== false;
    const useTree = hasTree && (ex.curveMode !== 'path' || !hasPaths);
    const usePaths = hasPaths && (ex.curveMode !== 'tree' || !hasTree);
    const showTreeBranches = showTreeOverlay && useTree;
    const showTreeLoop = showCurveOverlay && useTree;
    const showPathsHere = showCurveOverlay && usePaths;

    // Precompute local offset curve loop if curve is visible so we include its points in the fit bounds
    let treeRes = null;
    if (showTreeLoop && verts.length >= 2) {
      const singleInst = [
        {
          uid: 'parent_preview',
          tileId: parentTile.id,
          tile: parentTile,
          origin: { x: 0, y: 0 },
          scale: 1,
          angleRad: 0,
          reflected: false,
          reversePath: false,
          vertices: verts,
        },
      ];
      treeRes = buildTreeAndContours(singleInst, n, ex.offsetWidth, {
        snipBoundaryEnds: ex.snipBoundaryEnds !== false,
      });
    }

    const fitPts = verts.slice();
    if (showTreeBranches && parentTile.tree?.center) {
      fitPts.push(getTileCenterCartesian(parentTile, n));
    }
    if (treeRes) {
      for (const loop of treeRes.loops) {
        for (const pt of loop.points) fitPts.push(pt);
      }
    }
    if (showPathsHere) {
      for (const pathObj of parentTile.paths || []) {
        for (const cp of pathObj.points || []) {
          fitPts.push(cycToCartesian(cp, n));
        }
      }
    }

    parentCam.fitPoints(fitPts, 0.2);

    // Draw subtle origin cross
    const originS = parentCam.worldToScreen({ x: 0, y: 0 });
    ctx.save();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(originS.x - 8, originS.y);
    ctx.lineTo(originS.x + 8, originS.y);
    ctx.moveTo(originS.x, originS.y - 8);
    ctx.lineTo(originS.x, originS.y + 8);
    ctx.stroke();
    ctx.restore();

    // Draw starting tile shape
    drawTileShapeCanvas(ctx, verts, parentCam, {
      fill: parentTile.color || '#DBEAFE',
      stroke: '#0F172A',
      lineWidth: 1.5,
      alpha: 0.94,
      showOrientationMark: true,
    });

    if (s.subsEditor.showEdgeVectors && parentTile.vertices?.length >= 2) {
      drawTileEdgeVectorsCanvas(
        ctx,
        {
          baseCycVerts: parentTile.vertices,
          worldVerts: verts,
          minEdgePx: 14,
          showStepBreakdown: true,
          showLabels: true,
          compact: true,
        },
        parentCam,
        n
      );
    }

    const w2s = (p) => parentCam.worldToScreen(p);

    // Draw tree branches & ports
    if (showTreeBranches && verts.length >= 2) {
      const cCart = getTileCenterCartesian(parentTile, n);
      const sc = w2s(cCart);
      ctx.save();
      ctx.strokeStyle = 'rgba(4, 120, 87, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (const port of parentTile.tree.ports) {
        const sp = w2s(getTilePortCartesian(parentTile, port, n));
        ctx.beginPath();
        ctx.moveTo(sc.x, sc.y);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
        ctx.fillStyle = '#047857';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#047857';
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw local offset curve loop
    if (showTreeLoop && treeRes && treeRes.loops.length > 0) {
      ctx.save();
      ctx.strokeStyle = ex.curveColor || '#6D28D9';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const loop of treeRes.loops) {
        drawCurveLoopCanvas(ctx, loop.points, loop.closed, ex.bezierSmooth, ex.bezierTension, w2s);
      }
      ctx.restore();
    }

    // Draw directed paths
    if (showPathsHere) {
      ctx.save();
      ctx.strokeStyle = ex.curveColor || '#6D28D9';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const pathObj of parentTile.paths || []) {
        const pts = (pathObj.points || []).map((cp) => cycToCartesian(cp, n));
        if (pts.length === 1) {
          const sp = w2s(pts[0]);
          ctx.fillStyle = ex.curveColor || '#6D28D9';
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 3.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (pts.length >= 2) {
          drawCurveLoopCanvas(ctx, pts, false, ex.bezierSmooth, ex.bezierTension, w2s);
          drawCurveArrowsCanvas(ctx, pts, false, w2s, {
            color: ex.curveColor || '#6D28D9',
            mode: 'segment',
            size: 5.5,
            minSegPx: 10,
          });
          const sEnd = w2s(pts[pts.length - 1]);
          ctx.fillStyle = '#B45309';
          ctx.beginPath();
          ctx.arc(sEnd.x, sEnd.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Mark Base Point #0 (blue) and Vertex #1 (slate) to clarify orientation & calibration
    const markerCount = Math.min(2, verts.length);
    for (let i = 0; i < markerCount; i++) {
      const sp = w2s(verts[i]);
      ctx.save();
      ctx.fillStyle = i === 0 ? '#1D4ED8' : '#334155';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, i === 0 ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = i === 0 ? '#1D4ED8' : '#475569';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillText(`#${i}`, sp.x + 6, sp.y - 5);
      ctx.restore();
    }
  }

  function renderUI() {
    const s = store.getState();
    const n = s.n;
    const parentTile = store.getActiveTile();
    const tileMap = new Map(s.tiles.map((t) => [t.id, t]));
    const placements = getActivePlacements(s);

    const ctxKey = `${s.projectId}:${s.subsEditor.mode}:${parentTile?.id}`;
    if (ctxKey !== lastFitContextKey) {
      lastFitContextKey = ctxKey;
      setTimeout(() => fitCurrentView(), 0);
    }

    // Submode tabs
    container.querySelectorAll('[data-submode]').forEach((btn) => {
      const active = btn.dataset.submode === s.subsEditor.mode;
      btn.className = `px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
        active ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
      }`;
    });

    editingContextEl.textContent =
      s.subsEditor.mode === 'rule'
        ? `Enlarged Fill for: ${parentTile?.name || 'None'}`
        : `Standalone Seed Patch (${placements.length} tiles)`;

    snapToggleEl.checked = !!s.subsEditor.snapEnabled;
    ghostToggleEl.checked = !!s.subsEditor.showTargetGhost;
    treeToggleEl.checked = s.subsEditor.showTreeOverlay !== false;
    curveToggleEl.checked = s.subsEditor.showCurveOverlay !== false;
    edgeVecToggleEl.checked = !!s.subsEditor.showEdgeVectors;
    overhangToggleEl.checked = !!s.allowOverhangs;
    overhangHintEl.classList.toggle('hidden', !s.allowOverhangs);

    lambdaReadoutEl.textContent = s.inflation?.label || `${(s.inflation?.scale || 2).toFixed(4)}`;
    if (document.activeElement !== lambdaInputEl) {
      lambdaInputEl.value = (s.inflation?.scale || 2).toFixed(4);
    }
    exactLambdaBtn.textContent = n === 5 ? 'Exact φ²' : `Exact E(${n})`;

    if (s.inflation?.cyc) {
      lambdaStatusEl.innerHTML = `<span class="text-[#047857]">✓ Exact cyclotomic λ in Q(ζ<sub>${2 * n}</sub>) — zero rounding drift</span>`;
    } else {
      lambdaStatusEl.innerHTML = `<span class="text-[#B45309]">▲ Rounded decimal λ — use Exact ${n === 5 ? 'φ²' : `E(${n})`} or Calibrate Scale for exact coordinates</span>`;
    }

    const offGrid = findOffGridPlacements(s.tiles, s.rules, s.seedPatch);
    if (offGrid.totalCount > 0) {
      offGridBannerEl.classList.remove('hidden');
      const rulePart =
        offGrid.affectedRuleTileIds.length > 0
          ? `${offGrid.affectedRuleTileIds.length} rule${offGrid.affectedRuleTileIds.length === 1 ? '' : 's'}`
          : '';
      const seedPart = offGrid.seedBad > 0 ? 'seed patch' : '';
      const scope = [rulePart, seedPart].filter(Boolean).join(' + ');
      offGridTextEl.textContent = `▲ ${offGrid.totalCount} off-grid placement${offGrid.totalCount === 1 ? '' : 's'} (${scope}) — may split curves on deeper iterations.`;
    } else {
      offGridBannerEl.classList.add('hidden');
    }

    // Calibration banner
    if (s.subsEditor.calibrating) {
      calibBannerEl.classList.remove('hidden');
      calibTextEl.textContent =
        s.subsEditor.calibrating.step === 0
          ? `Step 1 of 2: Click the patch vertex/midpoint/center matching "${parentTile?.name}" Base Point #0.`
          : `Step 2 of 2: Click the patch point matching "${parentTile?.name}" Vertex #1 to lock global inflation λ.`;
    } else {
      calibBannerEl.classList.add('hidden');
    }

    // Overlap, edge pattern & live curve / seed-patch topology summary
    let curveStatusHtml = '';
    let seedPatchWarningsHtml = '';
    const needTopologyEval =
      placements.length > 0 &&
      (s.subsEditor.mode === 'patch' ||
        s.subsEditor.showTreeOverlay !== false ||
        s.subsEditor.showCurveOverlay !== false);

    if (needTopologyEval) {
      const snip = s.explorer.snipBoundaryEnds !== false;
      const { instances } = expandSubstitutions(
        placements,
        s.tiles,
        s.rules,
        s.inflation,
        0,
        n,
        { deduplicate: !!s.allowOverhangs }
      );
      const treeRes = buildTreeAndContours(instances, n, s.explorer.offsetWidth, {
        snipBoundaryEnds: snip,
      });
      const pathRes = buildDirectedPaths(instances, n);
      const colErrs = treeRes.collisions.filter((c) => c.severity === 'error').length;

      if (treeRes.edges.length > 0 || pathRes.chains.length > 0) {
        const loopCount = treeRes.loops.length + pathRes.chains.length;
        curveStatusHtml = `
          <div class="flex items-center justify-between text-[11px] pt-1 border-t border-[#E2E8F0] mt-1.5">
            <span>${colErrs > 0 ? `<span class="text-[#DC2626] font-medium">▲ ${colErrs} vertex collision${colErrs > 1 ? 's' : ''}</span>` : `<span class="text-[#047857]">✓ Clean branch topology</span>`}</span>
            <span class="font-mono text-[#6D28D9]">${loopCount} curve${loopCount === 1 ? '' : 's'}</span>
          </div>
        `;
      }

      if (s.subsEditor.mode === 'patch' && treeRes.edges.length > 0 && treeRes.topology) {
        const topo = treeRes.topology;
        const warnings = [];

        if (topo.exteriorExitCount > 1) {
          warnings.push(
            `▲ ${topo.exteriorExitCount} branches exit the seed patch (keep 1 exiting branch so snipping yields a single curve with 2 ends).`
          );
        }
        if (topo.interiorUnmatchedCount > 0) {
          warnings.push(
            `▲ ${topo.interiorUnmatchedCount} interior branch${topo.interiorUnmatchedCount === 1 ? ' stops' : 'es stop'} at a neighbor edge without connecting.`
          );
        }
        if (topo.components > 1) {
          warnings.push(
            `▲ Tree is disconnected (${topo.components} separate components) — not simply connected.`
          );
        }
        if (topo.cycles > 0) {
          warnings.push(
            `▲ Tree contains ${topo.cycles} closed cycle${topo.cycles === 1 ? '' : 's'} — not simply connected.`
          );
        }
        if (topo.unbranchedTileCount > 0) {
          warnings.push(
            `▲ ${topo.unbranchedTileCount} seed tile${topo.unbranchedTileCount === 1 ? ' has' : 's have'} no tree branches.`
          );
        }

        if (warnings.length > 0) {
          seedPatchWarningsHtml = `
            <div class="mt-2 p-2 rounded border border-[#F59E0B]/70 bg-[#FFFBEB] space-y-1 text-[11px] text-[#92400E] leading-snug">
              ${warnings.map((w) => `<div class="font-medium">${w}</div>`).join('')}
            </div>
          `;
        } else if (topo.isSimplyConnected && topo.exteriorExitCount === 1) {
          seedPatchWarningsHtml = `
            <div class="mt-2 p-2 rounded border border-[#A7F3D0] bg-[#ECFDF5] text-[11px] text-[#065F46] font-medium leading-snug">
              ✓ Simply connected tree · 1 exiting branch → single curve with 2 snipped ends.
            </div>
          `;
        } else if (topo.isSimplyConnected && topo.exteriorExitCount === 0) {
          seedPatchWarningsHtml = `
            <div class="mt-2 p-2 rounded border border-[#CBD5E1] bg-white text-[11px] text-[#475569] leading-snug">
              Simply connected tree · 0 exiting branches (forms 1 closed loop).
            </div>
          `;
        }
      }
    }

    if (s.subsEditor.mode === 'rule' && parentTile) {
      const info = analyzeRuleOverlaps(parentTile, s.rules[parentTile.id], tileMap, s.inflation, n);
      const ovCount = info.overlappingUids.size;
      const intCount = info.internalOverlapUids.size;
      const uniqueLengths = [...new Set(info.edgePatterns.map((e) => e.length.toFixed(3)))];
      const borderLabel =
        ovCount === 0
          ? 'All tiles inside target border'
          : s.allowOverhangs
            ? `<span class="text-[#0369A1] font-medium">↗ ${ovCount} overhang${ovCount > 1 ? 's' : ''} permitted</span>`
            : `<span class="text-[#DC2626] font-medium">▲ ${ovCount} border overlap${ovCount > 1 ? 's' : ''}</span>`;
      const internalWarnHtml =
        intCount > 0
          ? `<div class="text-[11px] text-[#DC2626] font-medium pt-0.5">▲ ${intCount} tiles overlap internally inside this rule</div>`
          : '';
      overlapSummaryEl.innerHTML = `
        <div class="flex items-center justify-between text-[11px] pt-1">
          <span>${borderLabel}</span>
          <span class="font-mono text-[#64748B]">${uniqueLengths.length} edge len${uniqueLengths.length === 1 ? '' : 's'}</span>
        </div>
        ${internalWarnHtml}
        ${curveStatusHtml}
      `;

      const portAlign = analyzeRulePortAlignment(
        parentTile,
        s.rules[parentTile.id],
        s.tiles,
        s.inflation,
        n
      );
      if (portAlign.hasRuleTree) {
        portSyncBoxEl.classList.remove('hidden');
        const customParentPorts = (parentTile.tree?.ports || []).filter(
          (p) => p.type !== 'vertex' && Math.abs(getTilePortT(p) - 0.5) > 1e-4
        );
        if (portAlign.misalignedCount === 0 && portAlign.unmatchedExitCount === 0) {
          portSyncStatusEl.innerHTML = `<span class="text-[#047857]">✓ ${portAlign.alignedCount} aligned</span>`;
          portSyncDetailEl.textContent =
            customParentPorts.length > 0
              ? `Custom edge ports: ${customParentPorts.map((p) => `#${p.index} @ ${getTilePortT(p).toFixed(3)}`).join(', ')}`
              : 'Parent ports match exiting substitution branches.';
        } else {
          const parts = [];
          if (portAlign.misalignedCount > 0) {
            parts.push(`${portAlign.misalignedCount} off-center`);
          }
          if (portAlign.unmatchedExitCount > 0 && portAlign.parentPorts.length === 0) {
            parts.push(`${portAlign.unmatchedExitCount} exit${portAlign.unmatchedExitCount === 1 ? '' : 's'} to derive`);
          }
          portSyncStatusEl.innerHTML = `<span class="text-[#B45309] font-medium">▲ ${parts.join(' · ') || 'mismatch'}</span>`;
          if (s.allowOverhangs && ovCount > 0) {
            portSyncDetailEl.textContent =
              'Overhang Mode active: exiting branches may sit on overhanging child edges rather than the enlarged parent border.';
          } else if (portAlign.childAlignments.length > 0 && !portAlign.childAlignments.some((a) => a.conflict)) {
            const preview = portAlign.childAlignments
              .map((a) => `${a.childTileName} e#${a.edgeIndex} → ${a.targetT.toFixed(3)}`)
              .join(', ');
            portSyncDetailEl.textContent = `Work backwards (Parent ← Rule) or align child: ${preview}.`;
          } else {
            portSyncDetailEl.textContent =
              'Derive parent ports backwards from this rule’s boundary exits, or align child edges to parent.';
          }
        }
      } else {
        portSyncBoxEl.classList.add('hidden');
      }

      const pathCheck = analyzeRulePathDirections(
        parentTile,
        s.rules[parentTile.id],
        s.tiles,
        s.rules,
        s.inflation,
        n
      );
      if (pathCheck.hasDirectedPaths) {
        pathDirBoxEl.classList.remove('hidden');
        if (pathCheck.canAutoFix) {
          pathDirStatusEl.innerHTML = `<span class="text-[#B45309] font-medium">▲ ${pathCheck.needsToggleUids.length} reversed</span>`;
          fixPathRevBtn.classList.remove('hidden');
          fixPathRevBtn.textContent = `Auto-Fix Reversals (#${pathCheck.needsToggleIndices.join(', #')})`;
        } else if (pathCheck.currentMismatchedSeams > 0) {
          pathDirStatusEl.innerHTML = `<span class="text-[#B45309] font-medium">▲ ${pathCheck.currentMismatchedSeams} gap${pathCheck.currentMismatchedSeams === 1 ? '' : 's'}</span>`;
          fixPathRevBtn.classList.add('hidden');
        } else {
          pathDirStatusEl.innerHTML = `<span class="text-[#047857]">✓ Aligned</span>`;
          fixPathRevBtn.classList.add('hidden');
        }
        pathDirDetailEl.textContent = pathCheck.summary;
      } else {
        pathDirBoxEl.classList.add('hidden');
      }
    } else {
      portSyncBoxEl.classList.add('hidden');
      pathDirBoxEl.classList.add('hidden');
      const patchOv =
        placements.length > 1
          ? analyzeRuleOverlaps(null, { placements }, tileMap, s.inflation, n)
          : { internalOverlapUids: new Set() };
      const patchIntCount = patchOv.internalOverlapUids.size;
      const patchIntHtml =
        patchIntCount > 0
          ? `<div class="text-[11px] text-[#DC2626] font-medium pt-0.5">▲ ${patchIntCount} seed tiles overlap internally</div>`
          : '';
      overlapSummaryEl.innerHTML = `
        <div class="text-[11px] text-[#64748B] pt-1">Seed patch feeds Phase 3 iteration depth 0.</div>
        ${patchIntHtml}
        ${curveStatusHtml}
        ${seedPatchWarningsHtml}
      `;
    }

    selCountEl.textContent = `${s.subsEditor.selectedUids.length} selected`;

    // Left Tile Gallery
    galleryEl.innerHTML = '';
    for (const t of s.tiles) {
      const isActiveRule = s.subsEditor.mode === 'rule' && parentTile && t.id === parentTile.id;
      const ruleCount = (s.rules[t.id]?.placements || []).length;
      const item = document.createElement('div');
      item.className = `px-3 py-2 flex items-center gap-2.5 transition-colors ${
        isActiveRule ? 'bg-[#EFF6FF]' : 'hover:bg-[#F1F5F9]'
      }`;

      const thumb = document.createElement('canvas');
      thumb.className = 'shrink-0 rounded bg-white border border-[#E2E8F0] cursor-grab';
      renderTileThumbnail(thumb, t, n, 48);
      thumb.title = 'Drag onto canvas to place copy';

      // Start gallery drag on mousedown on thumbnail
      thumb.addEventListener('mousedown', (e) => {
        e.preventDefault();
        dragState = {
          type: 'gallery',
          tileId: t.id,
          previewPlacement: {
            uid: store.makeUid('pl'),
            tileId: t.id,
            origin: cycZero(n),
            rotation: 0,
            reflected: false,
            reversePath: false,
          },
        };
      });

      const meta = document.createElement('button');
      meta.type = 'button';
      meta.className = 'flex-1 min-w-0 text-left';
      meta.innerHTML = `
        <div class="text-xs font-medium ${isActiveRule ? 'text-[#1D4ED8]' : 'text-[#0F172A]'} truncate">${t.name}</div>
        <div class="text-[11px] font-mono text-[#475569] tabular-nums">${ruleCount} sub-tile${ruleCount === 1 ? '' : 's'}</div>
      `;
      meta.addEventListener('click', () => {
        store.selectTile(t.id);
      });

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className =
        'w-7 h-7 shrink-0 rounded border border-[#CBD5E1] bg-white text-[#1D4ED8] hover:bg-[#EFF6FF] text-sm font-medium';
      addBtn.textContent = '+';
      addBtn.title = `Place copy of ${t.name}`;
      addBtn.addEventListener('click', () => {
        const uid = store.makeUid('pl');
        mutateActivePlacements((list) => {
          list.push({
            uid,
            tileId: t.id,
            origin: cycZero(n),
            rotation: 0,
            reflected: false,
            reversePath: false,
          });
        });
        store.mutate((st) => {
          st.subsEditor.selectedUids = [uid];
        });
      });

      item.appendChild(thumb);
      item.appendChild(meta);
      item.appendChild(addBtn);
      galleryEl.appendChild(item);
    }

    // Populate "Copy pattern from..." dropdown
    const prevCopyVal = copyFromSelectEl.value;
    copyFromSelectEl.innerHTML = '<option value="">Copy pattern from...</option>';
    for (const t of s.tiles) {
      if (s.subsEditor.mode === 'rule' && parentTile && t.id === parentTile.id) continue;
      const count = (s.rules[t.id]?.placements || []).length;
      if (count === 0) continue;
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `${t.name} (${count} tile${count === 1 ? '' : 's'})`;
      copyFromSelectEl.appendChild(opt);
    }
    if (s.subsEditor.mode === 'rule' && s.seedPatch.length > 0) {
      const opt = document.createElement('option');
      opt.value = '__seed__';
      opt.textContent = `Seed Patch (${s.seedPatch.length} tile${s.seedPatch.length === 1 ? '' : 's'})`;
      copyFromSelectEl.appendChild(opt);
    }
    if ([...copyFromSelectEl.options].some((o) => o.value === prevCopyVal)) {
      copyFromSelectEl.value = prevCopyVal;
    }

    // Placement Order List
    orderListEl.innerHTML = '';
    if (placements.length === 0) {
      orderListEl.innerHTML = `<div class="text-xs text-[#64748B] py-4 text-center border border-dashed border-[#CBD5E1] rounded">Drag tiles from the left gallery or click + to start building.</div>`;
    } else {
      const selSet = new Set(s.subsEditor.selectedUids);
      const revCheck =
        s.subsEditor.mode === 'rule' && parentTile
          ? analyzeRulePathDirections(parentTile, s.rules[parentTile.id], s.tiles, s.rules, s.inflation, n)
          : null;
      const needsRevSet = new Set(revCheck?.needsToggleUids || []);
      placements.forEach((pl, idx) => {
        const t = tileMap.get(pl.tileId);
        const isSel = selSet.has(pl.uid);
        const isOffGrid = (pl.origin?.denom || 1) > 1;
        const needsRev = needsRevSet.has(pl.uid);
        const row = document.createElement('div');
        row.className = `flex items-center justify-between gap-2 px-2 py-1.5 rounded border ${
          isSel
            ? 'bg-[#EFF6FF] border-[#93C5FD]'
            : isOffGrid || needsRev
              ? 'bg-[#FFFBEB] border-[#F59E0B]/60'
              : 'bg-white border-[#E2E8F0]'
        }`;
        row.innerHTML = `
          <button type="button" data-pick class="flex-1 min-w-0 text-left flex items-center gap-2">
            <span class="font-mono text-[11px] text-[#64748B] w-5">${idx + 1}.</span>
            <span class="w-2.5 h-2.5 rounded-xs border border-[#94A3B8] shrink-0" style="background:${t?.color || '#DBEAFE'}"></span>
            <span class="truncate text-[#0F172A]">${t?.name || pl.tileId}</span>
            ${isOffGrid ? `<span class="text-[10px] font-medium text-[#B45309] shrink-0" title="Not snapped to exact lattice (denom=${pl.origin.denom})">off-grid</span>` : ''}
            ${needsRev ? `<span class="text-[10px] font-medium text-[#B45309] shrink-0" title="Points backward — toggle Path Direction Reversal">flip?</span>` : ''}
            <span class="font-mono text-[10px] text-[#64748B] shrink-0">${pl.rotation || 0}ζ${pl.reflected ? '·R' : ''}${pl.reversePath ? '·←' : ''}</span>
          </button>
          <div class="flex items-center gap-0.5 shrink-0">
            <button type="button" data-mv="up" class="px-1 text-[#64748B] hover:text-[#0F172A]" title="Move earlier">↑</button>
            <button type="button" data-mv="down" class="px-1 text-[#64748B] hover:text-[#0F172A]" title="Move later">↓</button>
          </div>
        `;
        row.querySelector('[data-pick]').addEventListener('click', (e) => {
          store.mutate((st) => {
            if (e.shiftKey) {
              const set = new Set(st.subsEditor.selectedUids);
              if (set.has(pl.uid)) set.delete(pl.uid);
              else set.add(pl.uid);
              st.subsEditor.selectedUids = Array.from(set);
            } else {
              st.subsEditor.selectedUids = [pl.uid];
            }
          });
        });
        row.querySelector('[data-mv="up"]').addEventListener('click', () => {
          if (idx === 0) return;
          mutateActivePlacements((list) => {
            const [item] = list.splice(idx, 1);
            list.splice(idx - 1, 0, item);
          });
        });
        row.querySelector('[data-mv="down"]').addEventListener('click', () => {
          if (idx >= placements.length - 1) return;
          mutateActivePlacements((list) => {
            const [item] = list.splice(idx, 1);
            list.splice(idx + 1, 0, item);
          });
        });
        orderListEl.appendChild(row);
      });
    }

    renderParentPreview();
    renderCanvas();
  }

  // Selection operations
  function transformSelection(op) {
    const s = store.getState();
    const selSet = new Set(s.subsEditor.selectedUids);
    if (selSet.size === 0 && op !== 'paste') return;
    const n = s.n;

    const ctxKey = `${s.subsEditor.mode}:${s.activeTileId || ''}`;

    if (op === 'copy') {
      const list = getActivePlacements(s).filter((p) => selSet.has(p.uid));
      clipboardSourceKey = ctxKey;
      store.mutate((st) => {
        st.subsEditor.clipboard = JSON.parse(JSON.stringify(list));
      });
      store.toast(`Copied ${list.length} tile${list.length === 1 ? '' : 's'}`);
      return;
    }

    if (op === 'paste') {
      const clip = s.subsEditor.clipboard || [];
      if (!clip.length) return;
      const shouldNudge = clipboardSourceKey === ctxKey && getActivePlacements(s).length > 0;
      const newUids = [];
      mutateActivePlacements((list) => {
        for (const item of clip) {
          const copy = JSON.parse(JSON.stringify(item));
          copy.uid = store.makeUid('pl');
          if (shouldNudge) {
            copy.origin = cycAdd(copy.origin, cycUnit(0, n), n);
          }
          list.push(copy);
          newUids.push(copy.uid);
        }
      });
      store.mutate((st) => {
        st.subsEditor.selectedUids = newUids;
      });
      return;
    }

    if (op === 'delete') {
      mutateActivePlacements((list) => {
        for (let i = list.length - 1; i >= 0; i--) {
          if (selSet.has(list[i].uid)) list.splice(i, 1);
        }
      });
      store.mutate((st) => {
        st.subsEditor.selectedUids = [];
      });
      return;
    }

    mutateActivePlacements((list) => {
      const chosen = list.filter((p) => selSet.has(p.uid));
      if (!chosen.length) return;
      // Rotate/reflect around first selected tile's origin for cohesive group transforms
      const pivot = chosen[0].origin;
      for (const pl of chosen) {
        if (op === 'rot-ccw' || op === 'rot-cw') {
          const delta = op === 'rot-ccw' ? 1 : -1;
          pl.rotation = mod((pl.rotation || 0) + delta, 2 * n);
          const rel = cycSub(pl.origin, pivot, n);
          pl.origin = cycAdd(pivot, cycRotate(rel, delta, n), n);
        } else if (op === 'reflect') {
          pl.reflected = !pl.reflected;
          pl.rotation = mod(2 * n - (pl.rotation || 0), 2 * n);
          const rel = cycSub(pl.origin, pivot, n);
          pl.origin = cycAdd(pivot, cycReflectX(rel, n), n);
        } else if (op === 'rev-path') {
          pl.reversePath = !pl.reversePath;
        }
      }
    });
  }

  // Hit test placed tile at world point (top-most first)
  function hitTestPlacement(worldPt) {
    const s = store.getState();
    const tileMap = new Map(s.tiles.map((t) => [t.id, t]));
    const placements = getActivePlacements(s);
    for (let i = placements.length - 1; i >= 0; i--) {
      const pl = placements[i];
      const verts = getPlacementCartesian(pl, tileMap, s.n);
      if (verts.length >= 3 && pointInPolygonCart(worldPt, verts)) {
        return pl;
      }
      if (verts.length > 0 && verts.some((v) => distCart(v, worldPt) < 12 / camera.zoom)) {
        return pl;
      }
    }
    return null;
  }

  // Bind UI buttons
  container.querySelectorAll('[data-submode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.mutate((s) => {
        s.subsEditor.mode = btn.dataset.submode;
        s.subsEditor.selectedUids = [];
        s.subsEditor.calibrating = null;
      });
    });
  });

  snapToggleEl.addEventListener('change', () => {
    store.mutate((s) => {
      s.subsEditor.snapEnabled = snapToggleEl.checked;
    });
  });
  ghostToggleEl.addEventListener('change', () => {
    store.mutate((s) => {
      s.subsEditor.showTargetGhost = ghostToggleEl.checked;
    });
  });
  treeToggleEl.addEventListener('change', () => {
    store.mutate((s) => {
      s.subsEditor.showTreeOverlay = treeToggleEl.checked;
    });
  });
  curveToggleEl.addEventListener('change', () => {
    store.mutate((s) => {
      s.subsEditor.showCurveOverlay = curveToggleEl.checked;
    });
  });

  edgeVecToggleEl.addEventListener('change', () => {
    store.mutate((s) => {
      s.subsEditor.showEdgeVectors = edgeVecToggleEl.checked;
    });
  });

  overhangToggleEl.addEventListener('change', () => {
    const enabled = overhangToggleEl.checked;
    store.mutate(
      (s) => {
        s.allowOverhangs = enabled;
      },
      { history: true }
    );
    store.toast(
      enabled
        ? 'Overhang Mode enabled — duplicate footprints merge per iteration'
        : 'Overhang Mode disabled — standard edge-to-edge rule checking'
    );
  });

  parentPreviewToggleBtn.addEventListener('click', () => {
    parentPreviewCollapsed = !parentPreviewCollapsed;
    renderParentPreview();
  });

  container.querySelector('[data-act="calibrate"]').addEventListener('click', () => {
    const tile = store.getActiveTile();
    if (!tile || tile.vertices.length < 2) {
      store.toast('Need a tile with at least 2 vertices to calibrate scale', 'warning');
      return;
    }
    store.mutate((s) => {
      s.subsEditor.mode = 'rule';
      s.subsEditor.calibrating = { step: 0, targetA: null, targetB: null };
    });
  });
  container.querySelector('[data-act="cancel-calib"]').addEventListener('click', () => {
    store.mutate((s) => {
      s.subsEditor.calibrating = null;
    });
  });

  container.querySelector('[data-act="set-lambda"]').addEventListener('click', () => {
    const val = parseFloat(lambdaInputEl.value);
    if (!Number.isFinite(val) || val < 1.05 || val > 25) {
      store.toast('Enter an inflation scale between 1.05 and 25', 'warning');
      return;
    }
    const n = store.getState().n;
    const exactCyc = matchExactCyclotomicLambda(val, 0, n, 1e-3);
    store.mutate(
      (s) => {
        if (exactCyc) {
          const cart = cycToCartesian(exactCyc, s.n);
          s.inflation = {
            scale: Math.hypot(cart.x, cart.y),
            angleRad: Math.atan2(cart.y, cart.x),
            re: cart.x,
            im: cart.y,
            cyc: exactCyc,
            label: formatExactInflationLabel(exactCyc, s.n),
          };
        } else {
          s.inflation = {
            scale: val,
            angleRad: 0,
            re: val,
            im: 0,
            cyc: null,
            label: `${val.toFixed(4)}`,
          };
        }
      },
      { history: true }
    );
    if (exactCyc) {
      store.toast(`Locked exact cyclotomic λ = ${formatExactInflationLabel(exactCyc, n)}`);
    } else {
      store.toast(`Global inflation factor set to ${val.toFixed(4)} (decimal)`);
    }
  });

  exactLambdaBtn.addEventListener('click', () => {
    const n = store.getState().n;
    const packing = computeNGonPacking(n);
    const exactCyc = packing.lambdaCyc;
    const cart = cycToCartesian(exactCyc, n);
    const label = formatExactInflationLabel(exactCyc, n);
    store.mutate(
      (s) => {
        s.inflation = {
          scale: cart.x,
          angleRad: 0,
          re: cart.x,
          im: 0,
          cyc: exactCyc,
          label,
        };
      },
      { history: true }
    );
    store.toast(`Locked exact cyclotomic inflation ${label}`);
  });

  container.querySelector('[data-act="snap-all-exact"]').addEventListener('click', () => {
    let totalFixed = 0;
    let upgradedLambda = false;
    store.mutate(
      (s) => {
        // Also upgrade rounded E(n) decimal scale (e.g. 2.618) to exact cyclotomic E(n)
        if (!s.inflation?.cyc) {
          const exactCyc = matchExactCyclotomicLambda(
            s.inflation?.scale,
            s.inflation?.angleRad,
            s.n,
            0.01
          );
          if (exactCyc) {
            const cart = cycToCartesian(exactCyc, s.n);
            s.inflation = {
              scale: Math.hypot(cart.x, cart.y),
              angleRad: Math.atan2(cart.y, cart.x),
              re: cart.x,
              im: cart.y,
              cyc: exactCyc,
              label: formatExactInflationLabel(exactCyc, s.n),
            };
            upgradedLambda = true;
          }
        }
        const tileMap = new Map(s.tiles.map((t) => [t.id, t]));
        for (const t of s.tiles) {
          const rule = s.rules[t.id];
          if (rule?.placements?.length) {
            totalFixed += snapPlacementListToExactLattice(
              rule.placements,
              t,
              tileMap,
              s.inflation,
              s.n
            );
          }
        }
        if (s.seedPatch?.length) {
          totalFixed += snapPlacementListToExactLattice(
            s.seedPatch,
            null,
            tileMap,
            s.inflation,
            s.n
          );
        }
      },
      { history: true }
    );
    if (totalFixed > 0 || upgradedLambda) {
      const msg = [
        totalFixed > 0 ? `Snapped ${totalFixed} placement${totalFixed === 1 ? '' : 's'} to exact lattice` : '',
        upgradedLambda ? 'upgraded λ to exact Q(ζ)' : '',
      ]
        .filter(Boolean)
        .join(' and ');
      store.toast(msg);
    } else {
      store.toast('No nearby exact lattice vertex found for remaining off-grid tiles', 'warning');
    }
  });

  container.querySelector('[data-act="ports-from-rule"]').addEventListener('click', () => {
    const parentTile = store.getActiveTile();
    if (!parentTile) return;
    let res = null;
    store.mutate(
      (s) => {
        const t = s.tiles.find((x) => x.id === parentTile.id);
        if (!t) return;
        res = applyParentPortsFromRule(t, s.rules[t.id], s.tiles, s.inflation, s.n);
      },
      { history: true }
    );
    if (res && res.changed) {
      const offCenter = res.ports.filter((p) => p.type !== 'vertex' && typeof p.t === 'number');
      const note =
        offCenter.length > 0
          ? ` (${offCenter.map((p) => `edge #${p.index} → ${p.t.toFixed(4)}`).join(', ')})`
          : '';
      store.toast(`Derived ${res.portCount} port${res.portCount === 1 ? '' : 's'} on ${parentTile.name}${note}`);
    } else if (res && res.portCount > 0) {
      store.toast(`${parentTile.name} ports already match this substitution rule`);
    } else {
      store.toast('No exiting boundary branches found on the enlarged target outline', 'warning');
    }
  });

  container.querySelector('[data-act="ports-to-children"]').addEventListener('click', () => {
    const parentTile = store.getActiveTile();
    if (!parentTile) return;
    let res = null;
    store.mutate(
      (s) => {
        const t = s.tiles.find((x) => x.id === parentTile.id);
        if (!t) return;
        res = applyChildPortsFromParent(t, s.rules[t.id], s.tiles, s.inflation, s.n);
      },
      { history: true }
    );
    if (res && res.updated.length > 0) {
      const desc = res.updated
        .map((u) => `${u.childTileName} edge #${u.edgeIndex} → ${u.newT.toFixed(4)}`)
        .join(', ');
      store.toast(`Aligned ${desc}`);
    } else if (res && res.conflicts.length > 0) {
      const names = res.conflicts.map((c) => c.childTileName).join(', ');
      store.toast(`Conflicting positions on ${names} — duplicate the child tile into a variant first`, 'warning');
    } else {
      store.toast('All child edge ports already match the enlarged parent boundary');
    }
  });

  container.querySelector('[data-act="ports-backprop-all"]').addEventListener('click', () => {
    let res = null;
    store.mutate(
      (s) => {
        res = backPropagateAllRulePorts(s.tiles, s.rules, s.inflation, s.n);
      },
      { history: true }
    );
    if (res && res.updatedTiles.length > 0) {
      const names = res.updatedTiles.map((u) => u.name).join(', ');
      store.toast(`Back-propagated ports on ${res.updatedTiles.length} tile${res.updatedTiles.length === 1 ? '' : 's'}: ${names}`);
    } else {
      store.toast('All parent tile ports already match their substitution rules');
    }
  });

  fixPathRevBtn.addEventListener('click', () => {
    const parentTile = store.getActiveTile();
    if (!parentTile) return;
    let changed = 0;
    store.mutate(
      (s) => {
        const rule = s.rules[parentTile.id];
        if (!rule) return;
        const analysis = analyzeRulePathDirections(
          parentTile,
          rule,
          s.tiles,
          s.rules,
          s.inflation,
          s.n
        );
        changed = applyRulePathReversals(rule, analysis).changed;
      },
      { history: true }
    );
    if (changed > 0) {
      store.toast(`Toggled path direction reversal on ${changed} placement${changed === 1 ? '' : 's'}`);
    } else {
      store.toast('All path directions are already aligned');
    }
  });

  container.querySelectorAll('[data-sel]').forEach((btn) => {
    btn.addEventListener('click', () => transformSelection(btn.dataset.sel));
  });

  container.querySelector('[data-act="reverse-order"]').addEventListener('click', () => {
    mutateActivePlacements((list) => list.reverse());
    store.toast('Reversed tile placement order');
  });
  container.querySelector('[data-act="clear-all"]').addEventListener('click', () => {
    mutateActivePlacements((list) => {
      list.length = 0;
    });
    store.mutate((s) => {
      s.subsEditor.selectedUids = [];
    });
  });

  container.querySelector('[data-act="copy-from-btn"]').addEventListener('click', () => {
    const srcId = copyFromSelectEl.value;
    if (!srcId) {
      store.toast('Pick a shape to copy its substitution pattern from', 'warning');
      return;
    }
    const s = store.getState();
    const srcPlacements =
      srcId === '__seed__' ? s.seedPatch || [] : s.rules[srcId]?.placements || [];
    if (!srcPlacements.length) {
      store.toast('Selected source has no placed tiles', 'warning');
      return;
    }
    const srcName =
      srcId === '__seed__'
        ? 'Seed Patch'
        : s.tiles.find((t) => t.id === srcId)?.name || 'shape';
    const cloned = srcPlacements.map((pl) => ({
      ...JSON.parse(JSON.stringify(pl)),
      uid: store.makeUid('pl'),
    }));
    mutateActivePlacements((list) => {
      list.length = 0;
      list.push(...cloned);
    });
    store.mutate((st) => {
      st.subsEditor.selectedUids = [];
    });
    fitCurrentView();
    store.toast(`Copied ${cloned.length} tile${cloned.length === 1 ? '' : 's'} from ${srcName}`);
  });

  container.querySelector('[data-act="save-patch-cyc"]').addEventListener('click', () => {
    const s = store.getState();
    const label = s.subsEditor.mode === 'rule' ? store.getActiveTile()?.name || 'rule' : 'seed-patch';
    exportPatchJSON(getActivePlacements(s), label, s.n, 'cyclotomic');
    store.toast('Exported patch (Cyclotomic JSON)');
  });
  container.querySelector('[data-act="save-patch-cart"]').addEventListener('click', () => {
    const s = store.getState();
    const label = s.subsEditor.mode === 'rule' ? store.getActiveTile()?.name || 'rule' : 'seed-patch';
    exportPatchJSON(getActivePlacements(s), label, s.n, 'cartesian');
    store.toast('Exported patch (Cartesian JSON)');
  });
  container.querySelector('[data-act="load-patch"]').addEventListener('click', () => {
    onRequestImportFile();
  });

  container.querySelector('[data-cam="zoom-in"]').addEventListener('click', () => {
    camera.zoomAtScreen(camera.width / 2, camera.height / 2, 1.25);
    renderCanvas();
  });
  container.querySelector('[data-cam="zoom-out"]').addEventListener('click', () => {
    camera.zoomAtScreen(camera.width / 2, camera.height / 2, 0.8);
    renderCanvas();
  });
  container.querySelector('[data-cam="fit"]').addEventListener('click', fitCurrentView);

  // Canvas pointer events
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const worldPt = camera.screenToWorld(sx, sy);
    const s = store.getState();

    // Calibration click mode
    if (s.subsEditor.calibrating) {
      const targets = collectSnapTargets(s, new Set());
      let chosen = worldPt;
      let chosenCyc = null;
      let bestDist = 22 / camera.zoom;
      for (const t of targets) {
        const d = distCart(worldPt, t.cart);
        if (d < bestDist) {
          bestDist = d;
          chosen = t.cart;
          chosenCyc = t.cyc || null;
        }
      }

      if (s.subsEditor.calibrating.step === 0) {
        store.mutate((st) => {
          st.subsEditor.calibrating.step = 1;
          st.subsEditor.calibrating.targetA = chosen;
          st.subsEditor.calibrating.targetACyc = chosenCyc;
        });
      } else {
        const tile = store.getActiveTile();
        const sA = cycToCartesian(tile.vertices[0], s.n);
        const sB = cycToCartesian(tile.vertices[1], s.n);
        const ratio = computeComplexRatio(sA, sB, s.subsEditor.calibrating.targetA, chosen);
        if (!ratio || ratio.scale < 1.02) {
          store.toast('Calibration points must be distinct and enlarge the tile (scale > 1)', 'warning');
          return;
        }

        // Solve exact cyclotomic lambda = (targetB - targetA) / (sB - sA) whenever both points snapped
        let exactCyc = null;
        if (s.subsEditor.calibrating.targetACyc && chosenCyc) {
          const numCyc = cycSub(chosenCyc, s.subsEditor.calibrating.targetACyc, s.n);
          const denCyc = cycSub(tile.vertices[1], tile.vertices[0], s.n);
          exactCyc = cycExactDiv(numCyc, denCyc, s.n);
        }
        if (!exactCyc) {
          exactCyc = matchExactCyclotomicLambda(ratio.scale, ratio.angleRad, s.n, 1e-4);
        }

        const deg = ((ratio.angleRad * 180) / Math.PI).toFixed(1);
        store.mutate(
          (st) => {
            if (exactCyc) {
              const cart = cycToCartesian(exactCyc, s.n);
              st.inflation = {
                scale: Math.hypot(cart.x, cart.y),
                angleRad: Math.atan2(cart.y, cart.x),
                re: cart.x,
                im: cart.y,
                cyc: exactCyc,
                label: formatExactInflationLabel(exactCyc, s.n),
              };
            } else {
              st.inflation = {
                scale: ratio.scale,
                angleRad: ratio.angleRad,
                re: ratio.re,
                im: ratio.im,
                cyc: null,
                label:
                  Math.abs(ratio.angleRad) < 1e-3
                    ? `${ratio.scale.toFixed(4)}`
                    : `${ratio.scale.toFixed(4)} ∠${deg}°`,
              };
            }
            st.subsEditor.calibrating = null;
          },
          { history: true }
        );
        if (exactCyc) {
          store.toast(`Locked exact cyclotomic λ = ${formatExactInflationLabel(exactCyc, s.n)}`);
        } else {
          store.toast(`Locked global inflation factor λ = ${ratio.scale.toFixed(4)}`);
        }
      }
      return;
    }

    const hit = hitTestPlacement(worldPt);
    if (hit && e.button === 0) {
      let sel = s.subsEditor.selectedUids.slice();
      if (e.shiftKey) {
        if (sel.includes(hit.uid)) sel = sel.filter((id) => id !== hit.uid);
        else sel.push(hit.uid);
        store.mutate((st) => {
          st.subsEditor.selectedUids = sel;
        });
        return;
      }
      if (!sel.includes(hit.uid)) {
        sel = [hit.uid];
        store.mutate((st) => {
          st.subsEditor.selectedUids = sel;
        });
      }

      const placements = getActivePlacements(store.getState());
      const selItems = placements.filter((p) => sel.includes(p.uid));
      dragState = {
        type: 'move',
        primaryUid: hit.uid,
        startWorld: worldPt,
        initialOrigins: new Map(selItems.map((p) => [p.uid, cycToCartesian(p.origin, s.n)])),
        initialCycOrigins: new Map(selItems.map((p) => [p.uid, p.origin])),
        moved: false,
      };
      return;
    }

    // Background drag pans canvas
    if (!e.shiftKey) {
      store.mutate((st) => {
        st.subsEditor.selectedUids = [];
      });
    }
    dragState = {
      type: 'pan',
      lastX: e.clientX,
      lastY: e.clientY,
    };
  });

  function onMouseMove(e) {
    if (!dragState) return;
    const s = store.getState();

    if (dragState.type === 'pan') {
      camera.panByScreen(e.clientX - dragState.lastX, e.clientY - dragState.lastY);
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      renderCanvas();
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const worldPt = camera.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);

    if (dragState.type === 'gallery') {
      const solved = solveSnapOrigin(dragState.previewPlacement, worldPt, s, new Set());
      dragState.previewPlacement.origin = solved.origin;
      activeSnapMarker = solved.marker;
      renderCanvas();
      return;
    }

    if (dragState.type === 'move') {
      const dx = worldPt.x - dragState.startWorld.x;
      const dy = worldPt.y - dragState.startWorld.y;
      if (!dragState.moved && Math.hypot(dx, dy) * camera.zoom < 3) return;
      if (!dragState.moved) {
        dragState.moved = true;
        // Record history once at start of drag
        store.mutate(() => {}, { history: true });
      }

      const selSet = new Set(s.subsEditor.selectedUids);
      const placements = getActivePlacements(s);
      const primary = placements.find((p) => p.uid === dragState.primaryUid);
      if (!primary) return;

      const orig0 = dragState.initialOrigins.get(primary.uid);
      const rawTarget = { x: orig0.x + dx, y: orig0.y + dy };
      const solved = solveSnapOrigin(primary, rawTarget, s, selSet);
      activeSnapMarker = solved.marker;

      const deltaCyc = cycSub(solved.origin, dragState.initialCycOrigins.get(primary.uid), s.n);
      for (const pl of placements) {
        if (!selSet.has(pl.uid)) continue;
        const initCyc = dragState.initialCycOrigins.get(pl.uid);
        if (initCyc) {
          pl.origin = cycAdd(initCyc, deltaCyc, s.n);
        }
      }
      renderCanvas();
    }
  }

  function onMouseUp(e) {
    if (!dragState) return;
    if (dragState.type === 'gallery') {
      const rect = canvas.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (inside && dragState.previewPlacement) {
        const pl = dragState.previewPlacement;
        mutateActivePlacements((list) => {
          list.push(pl);
        });
        store.mutate((st) => {
          st.subsEditor.selectedUids = [pl.uid];
        });
      }
    } else if (dragState.type === 'move' && dragState.moved) {
      store.mutate(() => {}); // trigger UI + autosave
    }

    dragState = null;
    activeSnapMarker = null;
    renderCanvas();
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

  function onKeyDown(e) {
    if (store.getState().phase !== 'subs') return;
    if (
      e.target &&
      (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')
    ) {
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      transformSelection('rot-ccw');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      transformSelection('rot-cw');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      transformSelection('reflect');
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      transformSelection('delete');
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      const s = store.getState();
      const allUids = getActivePlacements(s).map((p) => p.uid);
      store.mutate((st) => {
        st.subsEditor.selectedUids = allUids;
      });
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      transformSelection('copy');
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      transformSelection('paste');
    } else if (e.key === 'Escape') {
      store.mutate((s) => {
        s.subsEditor.calibrating = null;
      });
    }
  }

  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('keydown', onKeyDown);

  const ro = new ResizeObserver(() => {
    renderParentPreview();
    renderCanvas();
  });
  ro.observe(canvas);
  ro.observe(parentPreviewCanvas);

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
