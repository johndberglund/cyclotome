/**
 * Central Vanilla JS Project Store (Pub/Sub + Undo/Redo + localStorage Auto-Save)
 */

import {
  createBlankProject,
  createPentagonShrubberyPreset,
  DRAFTING_TILE_COLORS,
} from '../data/presets.js';
import { cycAverage, cycUnit, cycZero } from '../math/cyclotomic.js';

const STORAGE_KEY = 'cyclotome_studio_v1';
const MAX_HISTORY = 60;

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function makeUid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function buildStateFromPreset(preset, phase = 'explorer') {
  const firstTileId = preset.tiles[0]?.id || null;
  const ex = preset.defaultExplorer || {};
  const hasTreePorts = (preset.tiles || []).some((t) => (t.tree?.ports || []).length > 0);
  const hasTilePaths = (preset.tiles || []).some((t) =>
    (t.paths || []).some((p) => (p.points || []).length > 0)
  );
  const inferredCurveMode =
    ex.curveMode ||
    (hasTilePaths && !hasTreePorts ? 'path' : hasTilePaths && hasTreePorts ? 'both' : 'tree');

  return {
    phase, // 'shapes' | 'subs' | 'explorer'
    projectId: preset.id,
    projectName: preset.name,
    n: preset.n,
    allowOverhangs: !!preset.allowOverhangs,
    inflation: preset.inflation,
    tiles: deepClone(preset.tiles),
    rules: deepClone(preset.rules),
    seedPatch: deepClone(preset.seedPatch),
    activeTileId: firstTileId,

    // Phase 1 UI state
    shapeEditor: {
      tool: 'turtle', // 'turtle' | 'erase' | 'setBase'
      stepMode: 'relative', // 'relative' | 'absolute'
      turtleAngle: 0,
      pendingSteps: [], // elbow vector chain before committing vertex
      coordDisplay: 'unreduced', // 'unreduced' | 'reduced'
      showTreeOverlay: true,
      showCurveOverlay: true,
      showEdgeVectors: false,
      isDrawing: false,
      hasAimedHeading: false,
    },

    // Phase 2 UI state
    subsEditor: {
      mode: 'rule', // 'rule' | 'patch'
      selectedUids: [],
      snapEnabled: true,
      showTargetGhost: true,
      showOverlapAlerts: true,
      showTreeOverlay: true,
      showCurveOverlay: true,
      showEdgeVectors: false,
      calibrating: null, // null | { step: 0..3, sourceA, sourceB, targetA, targetB }
      clipboard: [],
    },

    // Phase 3 UI state
    explorer: {
      iterationDepth: ex.iterationDepth ?? 2,
      viewMode: 'split', // 'split' | 'single'
      curveMode: inferredCurveMode, // 'tree' | 'path' | 'both'
      offsetWidth: ex.offsetWidth ?? 0.14,
      bezierSmooth: ex.bezierSmooth ?? true,
      bezierTension: ex.bezierTension ?? 0.78,
      showTiles: ex.showTiles ?? true,
      showOutlines: true,
      showOrientationMarks: false,
      showTree: ex.showTree ?? (inferredCurveMode !== 'path'),
      showCurves: ex.showCurves ?? true,
      showCurveArrows: ex.showCurveArrows ?? (inferredCurveMode === 'path'),
      showCollisions: true,
      showEdgeVectors: false,
      snipBoundaryEnds: ex.snipBoundaryEnds ?? true,
      editDecorationMode: inferredCurveMode === 'path' ? 'path' : 'tree', // 'tree' | 'path'
      curveColor: '#6D28D9',
      autoColor: true,
    },
  };
}

function extractSnapshot(state) {
  return deepClone({
    projectId: state.projectId,
    projectName: state.projectName,
    n: state.n,
    allowOverhangs: !!state.allowOverhangs,
    inflation: state.inflation,
    tiles: state.tiles,
    rules: state.rules,
    seedPatch: state.seedPatch,
    activeTileId: state.activeTileId,
  });
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.tiles) && parsed.tiles.length > 0 && parsed.n >= 2) {
      const base = buildStateFromPreset(createPentagonShrubberyPreset(), parsed.phase || 'explorer');
      return {
        ...base,
        ...parsed,
        shapeEditor: { ...base.shapeEditor, ...(parsed.shapeEditor || {}), pendingSteps: [], isDrawing: false, hasAimedHeading: false },
        subsEditor: { ...base.subsEditor, ...(parsed.subsEditor || {}), calibrating: null, clipboard: [] },
        explorer: { ...base.explorer, ...(parsed.explorer || {}) },
      };
    }
  } catch {
    // Ignore corrupted storage
  }
  return null;
}

class StudioStore {
  constructor() {
    this.state = loadSavedState() || buildStateFromPreset(createPentagonShrubberyPreset(), 'explorer');
    this.listeners = new Set();
    this.toastListeners = new Set();
    this.undoStack = [];
    this.redoStack = [];
    this._saveTimer = null;
  }

  getState() {
    return this.state;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onToast(fn) {
    this.toastListeners.add(fn);
    return () => this.toastListeners.delete(fn);
  }

  toast(message, tone = 'info') {
    for (const fn of this.toastListeners) {
      fn({ message, tone, id: makeUid('toast') });
    }
  }

  _emit() {
    for (const fn of this.listeners) {
      fn(this.state);
    }
    this._scheduleSave();
  }

  _scheduleSave() {
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch {
        // Ignore quota errors
      }
    }, 250);
  }

  mutate(updater, { history = false } = {}) {
    if (history) {
      this.undoStack.push(extractSnapshot(this.state));
      if (this.undoStack.length > MAX_HISTORY) this.undoStack.shift();
      this.redoStack = [];
    }
    updater(this.state);
    this._emit();
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  undo() {
    if (!this.undoStack.length) return false;
    this.redoStack.push(extractSnapshot(this.state));
    const snap = this.undoStack.pop();
    Object.assign(this.state, snap);
    this.state.subsEditor.selectedUids = [];
    this.state.shapeEditor.pendingSteps = [];
    this.state.shapeEditor.hasAimedHeading = false;
    this._emit();
    this.toast('Undid last change');
    return true;
  }

  redo() {
    if (!this.redoStack.length) return false;
    this.undoStack.push(extractSnapshot(this.state));
    const snap = this.redoStack.pop();
    Object.assign(this.state, snap);
    this.state.subsEditor.selectedUids = [];
    this.state.shapeEditor.pendingSteps = [];
    this.state.shapeEditor.hasAimedHeading = false;
    this._emit();
    this.toast('Redid change');
    return true;
  }

  loadPreset(preset, targetPhase = null) {
    this.undoStack.push(extractSnapshot(this.state));
    if (this.undoStack.length > MAX_HISTORY) this.undoStack.shift();
    this.redoStack = [];
    const nextPhase = targetPhase || this.state.phase;
    this.state = buildStateFromPreset(preset, nextPhase);
    this._emit();
    this.toast(`Loaded ${preset.name}`);
  }

  setPhase(phase) {
    if (this.state.phase === phase) return;
    this.mutate((s) => {
      s.phase = phase;
      s.subsEditor.calibrating = null;
    });
  }

  setSymmetryOrder(newN) {
    const clamped = Math.max(2, Math.min(24, Math.round(newN)));
    if (clamped === this.state.n) return;
    const blank = createBlankProject(clamped);
    this.loadPreset(blank, 'shapes');
  }

  getActiveTile() {
    return (
      this.state.tiles.find((t) => t.id === this.state.activeTileId) ||
      this.state.tiles[0] ||
      null
    );
  }

  selectTile(tileId) {
    this.mutate((s) => {
      s.activeTileId = tileId;
      const target = s.tiles.find((t) => t.id === tileId);
      s.shapeEditor.pendingSteps = [];
      s.shapeEditor.isDrawing = !!(target && (target.vertices?.length || 0) < 3);
      s.shapeEditor.hasAimedHeading = s.shapeEditor.isDrawing;
      s.subsEditor.selectedUids = [];
      s.subsEditor.calibrating = null;
    });
  }

  makeUniqueTileName(base, { numbered = false } = {}) {
    const existing = new Set(
      this.state.tiles.map((t) => (t.name || '').trim().toLowerCase())
    );
    const cleanBase = (base || 'Shape').trim();

    if (numbered) {
      const escaped = cleanBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`^${escaped}\\s+(\\d+)$`, 'i');
      let maxNum = 0;
      for (const t of this.state.tiles) {
        const m = (t.name || '').trim().match(re);
        if (m) {
          const val = parseInt(m[1], 10);
          if (val > maxNum) maxNum = val;
        }
      }
      let nextNum = maxNum + 1;
      while (existing.has(`${cleanBase} ${nextNum}`.toLowerCase())) {
        nextNum += 1;
      }
      return `${cleanBase} ${nextNum}`;
    }

    if (!existing.has(cleanBase.toLowerCase())) return cleanBase;
    let idx = 2;
    while (existing.has(`${cleanBase} ${idx}`.toLowerCase())) {
      idx += 1;
    }
    return `${cleanBase} ${idx}`;
  }

  createTile(kind = 'polygon') {
    const n = this.state.n;
    const id = makeUid('tile');
    const color = DRAFTING_TILE_COLORS[this.state.tiles.length % DRAFTING_TILE_COLORS.length];
    let vertices;
    let name;
    if (kind === 'point') {
      vertices = [cycZero(n)];
      name = this.makeUniqueTileName('Point', { numbered: true });
    } else if (kind === 'segment') {
      vertices = [cycZero(n), cycUnit(0, n)];
      name = this.makeUniqueTileName('Segment', { numbered: true });
    } else {
      vertices = [cycZero(n)];
      name = this.makeUniqueTileName('Shape', { numbered: true });
    }

    const tile = {
      id,
      name,
      color,
      kind,
      vertices,
      baseIndex: 0,
      showOrientationMark: true,
      tree: {
        center: cycAverage(vertices, n),
        ports: [],
      },
      paths: [],
    };

    this.mutate(
      (s) => {
        s.tiles.push(tile);
        s.rules[id] = { placements: [] };
        s.activeTileId = id;
        s.shapeEditor.pendingSteps = [];
        s.shapeEditor.tool = 'turtle';
        s.shapeEditor.isDrawing = true;
        s.shapeEditor.hasAimedHeading = true;
      },
      { history: true }
    );
    this.toast(`Created ${name}`);
    return tile;
  }

  duplicateTile(tileId) {
    const src = this.state.tiles.find((t) => t.id === tileId);
    if (!src) return null;
    const copy = deepClone(src);
    copy.id = makeUid('tile');
    const rootName = (src.name || 'Shape').replace(/\s+Copy(\s+\d+)?$/i, '');
    copy.name = this.makeUniqueTileName(`${rootName} Copy`);
    copy.color = DRAFTING_TILE_COLORS[this.state.tiles.length % DRAFTING_TILE_COLORS.length];

    this.mutate(
      (s) => {
        s.tiles.push(copy);
        const srcRule = deepClone(s.rules[tileId] || { placements: [] });
        srcRule.placements = (srcRule.placements || []).map((pl) => ({
          ...pl,
          uid: makeUid('pl'),
        }));
        s.rules[copy.id] = srcRule;
        s.activeTileId = copy.id;
      },
      { history: true }
    );
    this.toast(`Duplicated as ${copy.name}`);
    return copy;
  }

  deleteTile(tileId) {
    if (this.state.tiles.length <= 1) {
      this.toast('Keep at least one tile in the collection', 'warning');
      return;
    }
    const target = this.state.tiles.find((t) => t.id === tileId);
    this.mutate(
      (s) => {
        s.tiles = s.tiles.filter((t) => t.id !== tileId);
        delete s.rules[tileId];
        for (const rId of Object.keys(s.rules)) {
          s.rules[rId].placements = (s.rules[rId].placements || []).filter(
            (p) => p.tileId !== tileId
          );
        }
        s.seedPatch = s.seedPatch.filter((p) => p.tileId !== tileId);
        if (s.activeTileId === tileId) {
          s.activeTileId = s.tiles[0]?.id || null;
        }
      },
      { history: true }
    );
    if (target) this.toast(`Removed ${target.name}`);
  }

  toggleTreePort(tileId, type, index, t = 0.5) {
    this.mutate(
      (s) => {
        const tile = s.tiles.find((x) => x.id === tileId);
        if (!tile) return;
        if (!tile.tree) {
          tile.tree = { center: cycAverage(tile.vertices, s.n), ports: [] };
        }
        const idx = tile.tree.ports.findIndex((p) => p.type === type && p.index === index);
        if (idx >= 0) {
          tile.tree.ports.splice(idx, 1);
        } else {
          const port = { type, index };
          if (type !== 'vertex' && typeof t === 'number' && Math.abs(t - 0.5) > 1e-4) {
            port.t = Math.max(0.001, Math.min(0.999, t));
          }
          tile.tree.ports.push(port);
        }
      },
      { history: true }
    );
  }

  setTreePortT(tileId, edgeIndex, t, { history = true } = {}) {
    const clamped = Math.max(0.001, Math.min(0.999, t));
    this.mutate(
      (s) => {
        const tile = s.tiles.find((x) => x.id === tileId);
        if (!tile) return;
        if (!tile.tree) {
          tile.tree = { center: cycAverage(tile.vertices, s.n), ports: [] };
        }
        const port = tile.tree.ports.find((p) => p.type !== 'vertex' && p.index === edgeIndex);
        if (port) {
          if (Math.abs(clamped - 0.5) <= 1e-4) delete port.t;
          else port.t = clamped;
        } else {
          const next = { type: 'midpoint', index: edgeIndex };
          if (Math.abs(clamped - 0.5) > 1e-4) next.t = clamped;
          tile.tree.ports.push(next);
        }
      },
      { history }
    );
  }

  makeUid(prefix) {
    return makeUid(prefix);
  }
}

export const store = new StudioStore();
