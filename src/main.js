/**
 * Cyclotome — Pure Vanilla JS Entry Point & 3-Zone Application Shell
 *
 * Mounts the strict 3-zone Top Bar, active workspace phase view,
 * Presets & Regular n-Gon Packing Generator modal, Export/Import popover,
 * keyboard Undo/Redo, and non-blocking toast notifications.
 */

import './index.css';
import {
  buildNGonPackingPreset,
  createBlankProject,
  PRESET_CATALOG,
} from './data/presets.js';
import { computeNGonPacking } from './math/cyclotomic.js';
import {
  exportCanvasPNG,
  exportCurveCoordinatesJSON,
  exportProjectJSON,
  exportSubstitutedSVG,
  exportUserGuidePDF,
  parseImportedJSON,
} from './io/exporter.js';
import {
  exportSubstitutionSheetPDF,
  exportSubstitutionSheetSVG,
} from './io/ruleSheetExporter.js';
import { store } from './state/store.js';
import { mountPhaseShapes } from './views/phaseShapes.js';
import { mountPhaseSubs } from './views/phaseSubs.js';
import { mountPhaseExplorer } from './views/phaseExplorer.js';

const appRoot = document.getElementById('app');

appRoot.innerHTML = `
  <!-- Strict 3-Zone Top Bar Contract -->
  <header class="h-14 px-6 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-8 shrink-0 z-20">
    <!-- Zone 1: Single-line Brand Wordmark -->
    <a href="#top" data-role="brand-home" class="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0">
      Cyclotome
    </a>

    <!-- Zone 2: 4 Clean Single-Line Navigation Links -->
    <nav class="flex items-center gap-7 text-sm font-medium text-[#475569]">
      <button type="button" data-nav="shapes" class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0">1. Base Shapes</button>
      <button type="button" data-nav="subs" class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0">2. Substitutions</button>
      <button type="button" data-nav="explorer" class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0">3. Explorer &amp; Curves</button>
      <button type="button" data-nav="presets" class="py-1 border-b-2 border-transparent hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">Presets</button>
    </nav>

    <!-- Zone 3: 1 Primary Action -->
    <div class="relative shrink-0">
      <button
        type="button"
        data-role="export-trigger"
        class="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        Export
      </button>

      <!-- Anchored Export / Import Popover -->
      <div
        data-role="export-menu"
        class="hidden absolute right-0 mt-2 w-64 bg-white border border-[#CBD5E1] rounded-lg shadow-lg py-1.5 z-40 text-xs"
      >
        <div class="px-3 py-1.5 text-[11px] font-medium text-[#64748B]">Vector &amp; Image Plates</div>
        <button type="button" data-exp="svg" class="w-full px-3 py-2 text-left text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-between">
          <span>Export Layered SVG</span>
          <span class="font-mono text-[10px] text-[#64748B]">.svg</span>
        </button>
        <button type="button" data-exp="png" class="w-full px-3 py-2 text-left text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-between">
          <span>Export Canvas PNG</span>
          <span class="font-mono text-[10px] text-[#64748B]">.png</span>
        </button>
        <button type="button" data-exp="rules-svg" class="w-full px-3 py-2 text-left text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-between">
          <span>Export Rules Sheet (SVG)</span>
          <span class="font-mono text-[10px] text-[#64748B]">.svg</span>
        </button>
        <button type="button" data-exp="rules-pdf" class="w-full px-3 py-2 text-left text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-between">
          <span>Export Rules Sheet (PDF)</span>
          <span class="font-mono text-[10px] text-[#64748B]">.pdf</span>
        </button>
        <div class="my-1 border-t border-[#E2E8F0]"></div>
        <div class="px-3 py-1.5 text-[11px] font-medium text-[#64748B]">Project &amp; Coordinate Files</div>
        <button type="button" data-exp="json-cyc" class="w-full px-3 py-2 text-left text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-between">
          <span>Save Cyclotomic JSON</span>
          <span class="font-mono text-[10px] text-[#64748B]">exact</span>
        </button>
        <button type="button" data-exp="json-cart" class="w-full px-3 py-2 text-left text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-between">
          <span>Save Cartesian JSON</span>
          <span class="font-mono text-[10px] text-[#64748B]">x, y</span>
        </button>
        <button type="button" data-exp="curves" class="w-full px-3 py-2 text-left text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-between">
          <span>Export Curve Coordinates</span>
          <span class="font-mono text-[10px] text-[#64748B]">.json</span>
        </button>
        <div class="my-1 border-t border-[#E2E8F0]"></div>
        <button type="button" data-exp="import" class="w-full px-3 py-2 text-left text-[#1D4ED8] font-medium hover:bg-[#EFF6FF] flex items-center justify-between">
          <span>Import Cyclotomic JSON...</span>
          <span class="font-mono text-[10px]">open</span>
        </button>
        <div class="my-1 border-t border-[#E2E8F0]"></div>
        <button
          type="button"
          data-exp="guide-pdf"
          class="w-full px-3 py-2 text-left text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-between"
        >
          <span>Download User Guide</span>
          <span class="font-mono text-[10px] text-[#64748B]">.pdf</span>
        </button>
        <div class="my-1 border-t border-[#E2E8F0]"></div>
        <div class="px-3 py-1.5 flex items-center justify-between gap-2">
          <button type="button" data-exp="undo" class="flex-1 py-1 text-center bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#F1F5F9] rounded text-[#334155]">Undo (Ctrl+Z)</button>
          <button type="button" data-exp="redo" class="flex-1 py-1 text-center bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#F1F5F9] rounded text-[#334155]">Redo</button>
        </div>
      </div>
    </div>
  </header>

  <!-- Active Phase Stage -->
  <main data-role="phase-host" class="flex-1 flex min-h-0 overflow-hidden"></main>

  <!-- Hidden File Input for Local JSON Import -->
  <input data-role="file-input" type="file" accept=".json,application/json" class="hidden" />

  <!-- Presets & Regular n-Gon Packing Generator Modal -->
  <div data-role="presets-modal" class="hidden fixed inset-0 z-50 bg-[#0F172A]/40 flex items-center justify-center p-6">
    <div class="bg-white border border-[#CBD5E1] rounded-xl shadow-xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
      <div class="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
        <div>
          <h2 class="text-base font-semibold text-[#0F172A]">Starter Presets &amp; n-Gon Packing Generator</h2>
          <p class="text-xs text-[#475569] mt-0.5">Each preset lists its cyclotomic field order <span class="font-mono">n</span> in Q(ζ<sub>2n</sub>), giving <span class="font-mono">2n</span> unit step directions (up to D<sub>2n</sub> local rotational symmetry).</p>
        </div>
        <button type="button" data-close-modal class="px-2.5 py-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded">Close</button>
      </div>

      <div class="p-6 overflow-y-auto studio-scroll space-y-6">
        <!-- Curated Presets Sections -->
        <div class="space-y-5" data-role="preset-cards"></div>

        <!-- Regular n-Gon Packing Explorer (PDF pp. 1-2) -->
        <div class="pt-5 border-t border-[#E2E8F0] space-y-3">
          <div class="flex items-center justify-between gap-4">
            <div>
              <h3 class="text-sm font-semibold text-[#0F172A]">Regular n-Gon Packing Generator (n = 5..16)</h3>
              <p class="text-xs text-[#475569] mt-0.5">Computes the minimal cyclotomic expansion factor E(n) and spawns n corner polygons plus rim wedge.</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <label for="ngon-select" class="text-xs text-[#475569]">n =</label>
              <select id="ngon-select" data-role="ngon-select" class="px-2.5 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded">
                ${[5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
                  .map((k) => `<option value="${k}" ${k === 7 ? 'selected' : ''}>${k}</option>`)
                  .join('')}
              </select>
              <button type="button" data-act="spawn-ngon" class="px-3.5 py-1.5 text-xs font-medium bg-[#1D4ED8] text-white hover:bg-[#1E40AF] rounded whitespace-nowrap">
                Generate Packing
              </button>
            </div>
          </div>
          <div data-role="ngon-formula" class="text-xs font-mono text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded px-3 py-2 tabular-nums"></div>
        </div>

        <!-- Blank Custom Field -->
        <div class="pt-5 border-t border-[#E2E8F0] flex items-center justify-between gap-4">
          <div>
            <h3 class="text-sm font-semibold text-[#0F172A]">Blank Cyclotomic Workspace</h3>
            <p class="text-xs text-[#475569] mt-0.5">Start fresh in Phase 1 with any cyclotomic order n ≥ 2.</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <input data-role="blank-n" type="number" min="2" max="24" value="7" class="w-16 px-2.5 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded" />
            <button type="button" data-act="spawn-blank" class="px-3.5 py-1.5 text-xs font-medium bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] rounded whitespace-nowrap">
              New Blank Project
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Toast Stack -->
  <div data-role="toast-stack" class="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none"></div>
`;

const phaseHostEl = appRoot.querySelector('[data-role="phase-host"]');
const exportTriggerEl = appRoot.querySelector('[data-role="export-trigger"]');
const exportMenuEl = appRoot.querySelector('[data-role="export-menu"]');
const presetsModalEl = appRoot.querySelector('[data-role="presets-modal"]');
const presetCardsEl = appRoot.querySelector('[data-role="preset-cards"]');
const ngonSelectEl = appRoot.querySelector('[data-role="ngon-select"]');
const ngonFormulaEl = appRoot.querySelector('[data-role="ngon-formula"]');
const blankNEl = appRoot.querySelector('[data-role="blank-n"]');
const fileInputEl = appRoot.querySelector('[data-role="file-input"]');
const toastStackEl = appRoot.querySelector('[data-role="toast-stack"]');

let activeView = null;
let mountedPhase = null;

function requestImportFile() {
  fileInputEl.value = '';
  fileInputEl.click();
}

function mountCurrentPhase(phase) {
  if (mountedPhase === phase && activeView) return;
  if (activeView) {
    activeView.destroy();
    activeView = null;
  }
  mountedPhase = phase;
  phaseHostEl.innerHTML = '';

  if (phase === 'shapes') {
    activeView = mountPhaseShapes(phaseHostEl, store, requestImportFile);
  } else if (phase === 'subs') {
    activeView = mountPhaseSubs(phaseHostEl, store, requestImportFile);
  } else {
    activeView = mountPhaseExplorer(phaseHostEl, store);
  }
}

function syncHeaderNav(state) {
  appRoot.querySelectorAll('[data-nav]').forEach((btn) => {
    const key = btn.dataset.nav;
    if (key === 'presets') return;
    const isActive = state.phase === key;
    btn.className = `py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'border-[#1D4ED8] text-[#0F172A] font-semibold'
        : 'border-transparent text-[#475569] hover:text-[#0F172A]'
    }`;
  });
}

function updateNGonFormulaPreview() {
  const n = parseInt(ngonSelectEl.value, 10) || 7;
  const info = computeNGonPacking(n);
  ngonFormulaEl.textContent = `n = ${n} · ζ = ${(180 / n).toFixed(2)}° · E(${n}) = ${info.expansionFactor.toFixed(5)} · ${info.contactType} · Center ${info.hasCenterFit ? 'fits cleanly' : 'tight/omitted'}`;
}

function renderPresetCards() {
  presetCardsEl.innerHTML = '';
  const groups = [
    { key: 'curves', label: 'Space-Filling Curves' },
    { key: 'tilings', label: 'Substitution Tilings' },
  ];
  for (const grp of groups) {
    const items = PRESET_CATALOG.filter((item) => (item.category || 'curves') === grp.key);
    if (items.length === 0) continue;

    const section = document.createElement('div');
    section.className = 'space-y-2.5';

    const heading = document.createElement('h3');
    heading.className = 'text-xs font-semibold uppercase tracking-wider text-[#64748B]';
    heading.textContent = `${grp.label} (${items.length})`;
    section.appendChild(heading);

    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-1 md:grid-cols-2 gap-3';

    for (const item of items) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className =
        'text-left p-3.5 bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] hover:border-[#93C5FD] rounded-lg transition-colors space-y-1';
      card.innerHTML = `
        <div class="text-sm font-semibold text-[#0F172A]">${item.title}</div>
        <div class="text-[11px] font-mono text-[#1D4ED8]">${item.subtitle}</div>
        <p class="text-xs text-[#475569] leading-relaxed pt-0.5">${item.description}</p>
      `;
      card.addEventListener('click', () => {
        store.loadPreset(item.build(), 'explorer');
        presetsModalEl.classList.add('hidden');
      });
      grid.appendChild(card);
    }

    section.appendChild(grid);
    presetCardsEl.appendChild(section);
  }
}

// Header navigation handlers
appRoot.querySelector('[data-role="brand-home"]').addEventListener('click', (e) => {
  e.preventDefault();
  store.setPhase('explorer');
});

appRoot.querySelectorAll('[data-nav]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.nav;
    if (key === 'presets') {
      updateNGonFormulaPreview();
      presetsModalEl.classList.remove('hidden');
    } else {
      store.setPhase(key);
    }
  });
});

// Presets modal handlers
appRoot.querySelector('[data-close-modal]').addEventListener('click', () => {
  presetsModalEl.classList.add('hidden');
});
presetsModalEl.addEventListener('click', (e) => {
  if (e.target === presetsModalEl) presetsModalEl.classList.add('hidden');
});
ngonSelectEl.addEventListener('change', updateNGonFormulaPreview);

appRoot.querySelector('[data-act="spawn-ngon"]').addEventListener('click', () => {
  const n = parseInt(ngonSelectEl.value, 10) || 7;
  store.loadPreset(buildNGonPackingPreset(n), 'subs');
  presetsModalEl.classList.add('hidden');
});

appRoot.querySelector('[data-act="spawn-blank"]').addEventListener('click', () => {
  const n = parseInt(blankNEl.value, 10) || 5;
  store.loadPreset(createBlankProject(n), 'shapes');
  presetsModalEl.classList.add('hidden');
});

// Export popover handlers
exportTriggerEl.addEventListener('click', (e) => {
  e.stopPropagation();
  exportMenuEl.classList.toggle('hidden');
});
document.addEventListener('click', (e) => {
  if (!exportMenuEl.contains(e.target) && e.target !== exportTriggerEl) {
    exportMenuEl.classList.add('hidden');
  }
});

exportMenuEl.querySelectorAll('[data-exp]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const act = btn.dataset.exp;
    const s = store.getState();
    exportMenuEl.classList.add('hidden');

    if (act === 'svg') {
      exportSubstitutedSVG(s);
      store.toast('Exported layered vector SVG');
    } else if (act === 'png') {
      const c = activeView?.getCanvas?.();
      if (exportCanvasPNG(c, `${s.projectId}-plate.png`)) {
        store.toast('Exported canvas PNG plate');
      }
    } else if (act === 'rules-svg') {
      exportSubstitutionSheetSVG(s);
      store.toast('Exported Substitution Rules Sheet (SVG)');
    } else if (act === 'rules-pdf') {
      exportSubstitutionSheetPDF(s);
      store.toast('Exported Substitution Rules Sheet (PDF)');
    } else if (act === 'json-cyc') {
      exportProjectJSON(s, 'cyclotomic');
      store.toast('Saved Cyclotomic JSON project');
    } else if (act === 'json-cart') {
      exportProjectJSON(s, 'cartesian');
      store.toast('Saved Cartesian JSON project');
    } else if (act === 'curves') {
      exportCurveCoordinatesJSON(s);
      store.toast('Exported joined curve coordinates JSON');
    } else if (act === 'import') {
      requestImportFile();
    } else if (act === 'guide-pdf') {
      exportUserGuidePDF();
      store.toast('Downloaded Cyclotome User Guide PDF');
    } else if (act === 'undo') {
      store.undo();
    } else if (act === 'redo') {
      store.redo();
    }
  });
});

// Local JSON File Import handler
fileInputEl.addEventListener('change', () => {
  const file = fileInputEl.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = parseImportedJSON(String(reader.result || ''), store.getState().n);
      if (parsed.kind === 'project') {
        store.loadPreset(parsed.project, 'explorer');
      } else if (parsed.kind === 'tile') {
        if (parsed.n !== store.getState().n) {
          store.toast(
            `Tile was saved for n=${parsed.n}, while workspace is n=${store.getState().n}. Switch n first or import full project.`,
            'warning'
          );
          return;
        }
        parsed.tile.name = store.makeUniqueTileName(parsed.tile.name || 'Imported Shape');
        store.mutate(
          (st) => {
            st.tiles.push(parsed.tile);
            st.rules[parsed.tile.id] = { placements: [] };
            st.activeTileId = parsed.tile.id;
          },
          { history: true }
        );
        store.toast(`Imported shape: ${parsed.tile.name}`);
      } else if (parsed.kind === 'patch') {
        if (parsed.n !== store.getState().n) {
          store.toast(
            `Patch was saved for n=${parsed.n}, while workspace is n=${store.getState().n}.`,
            'warning'
          );
          return;
        }
        store.mutate(
          (st) => {
            if (st.phase === 'subs' && st.subsEditor.mode === 'rule' && st.activeTileId) {
              st.rules[st.activeTileId] = { placements: parsed.placements };
            } else {
              st.seedPatch = parsed.placements;
            }
          },
          { history: true }
        );
        store.toast(`Imported patch (${parsed.placements.length} tiles)`);
      }
    } catch (err) {
      store.toast(err.message || 'Could not import JSON file', 'warning');
    }
  };
  reader.readAsText(file);
});

// Global Undo/Redo keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (
    e.target &&
    (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')
  ) {
    return;
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) store.redo();
    else store.undo();
  } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    store.redo();
  }
});

// Non-blocking toast notifications
store.onToast(({ message, tone }) => {
  const el = document.createElement('div');
  const style =
    tone === 'warning'
      ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
      : 'bg-[#0F172A] border-[#1E293B] text-white';
  el.className = `px-3.5 py-2 rounded-lg border shadow-md text-xs font-medium transition-opacity duration-200 ${style}`;
  el.textContent = message;
  toastStackEl.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 220);
  }, 2400);
});

// Subscribe & initial mount
renderPresetCards();
store.subscribe((s) => {
  syncHeaderNav(s);
  mountCurrentPhase(s.phase);
});
syncHeaderNav(store.getState());
mountCurrentPhase(store.getState().phase);
