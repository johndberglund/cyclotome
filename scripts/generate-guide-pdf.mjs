/**
 * Generates the Cyclotome User Guide PDF at public/cyclotome-user-guide.pdf
 * Run with: node scripts/generate-guide-pdf.mjs
 */

import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const OUT_PATH = path.resolve('public/cyclotome-user-guide.pdf');
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

// Palette matching the Cyclotome drafting studio
const C = {
  ink: '#0F172A',
  body: '#334155',
  muted: '#64748B',
  cobalt: '#1D4ED8',
  cobaltBg: '#EFF6FF',
  cobaltBorder: '#BFDBFE',
  emerald: '#047857',
  emeraldBg: '#ECFDF5',
  emeraldBorder: '#A7F3D0',
  plum: '#6D28D9',
  plumBg: '#F5F3FF',
  plumBorder: '#DDD6FE',
  amber: '#B45309',
  amberBg: '#FFFBEB',
  amberBorder: '#FDE68A',
  surface: '#F8FAFC',
  border: '#E2E8F0',
  rule: '#CBD5E1',
  white: '#FFFFFF',
};

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN = 52;
const CONTENT_W = PAGE_W - MARGIN * 2;
const BOTTOM_LIMIT = PAGE_H - 58;

const doc = new PDFDocument({
  size: 'LETTER',
  margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
  bufferPages: true,
  info: {
    Title: 'Cyclotome — User Guide & Reference Manual',
    Author: 'Cyclotome',
    Subject: 'Exact Cyclotomic Substitution Tilings & Space-Filling Curves',
    Keywords: 'cyclotomic, substitution tiling, space-filling curve, Hilbert, Peano, Sierpinski, Gosper, Penrose, Ammann-Beenker, Danzer, pentagon',
  },
});

const outStream = fs.createWriteStream(OUT_PATH);
doc.pipe(outStream);

// ── Layout helpers ──────────────────────────────────────────────────────────

function ensureSpace(neededHeight) {
  if (doc.y + neededHeight > BOTTOM_LIMIT) {
    doc.addPage();
    doc.y = MARGIN + 8;
  }
}

function sectionHeading(num, title) {
  ensureSpace(120);
  if (doc.y > MARGIN + 12) {
    doc.y += 10;
  }
  const y = doc.y;
  // Small numbered badge
  doc
    .save()
    .roundedRect(MARGIN, y + 1, 22, 18, 4)
    .fill(C.cobalt)
    .fillColor(C.white)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(String(num), MARGIN, y + 5, { width: 22, align: 'center' })
    .restore();

  doc
    .fillColor(C.ink)
    .font('Helvetica-Bold')
    .fontSize(15)
    .text(title, MARGIN + 30, y + 1, { width: CONTENT_W - 30 });

  const lineY = doc.y + 4;
  doc
    .save()
    .moveTo(MARGIN, lineY)
    .lineTo(MARGIN + CONTENT_W, lineY)
    .lineWidth(0.75)
    .strokeColor(C.border)
    .stroke()
    .restore();

  doc.y = lineY + 10;
}

function subHeading(title) {
  ensureSpace(82);
  doc.y += 4;
  doc
    .fillColor(C.ink)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text(title, MARGIN, doc.y, { width: CONTENT_W });
  doc.y += 3;
}

function para(text, opts = {}) {
  const font = opts.font || 'Helvetica';
  const size = opts.size || 9.5;
  const color = opts.color || C.body;
  const width = opts.width || CONTENT_W;
  const x = opts.x ?? MARGIN;
  doc.font(font).fontSize(size);
  const h = doc.heightOfString(text, { width, lineGap: 2.5 });
  ensureSpace(h + 6);
  doc.fillColor(color).text(text, x, doc.y, { width, lineGap: 2.5 });
  doc.y += opts.after ?? 6;
}

function bullet(lead, text) {
  const indent = 14;
  const textW = CONTENT_W - indent;
  const full = lead ? `${lead}: ${text}` : text;
  doc.font('Helvetica').fontSize(9.5);
  const h = doc.heightOfString(full, { width: textW, lineGap: 2.2 });
  ensureSpace(h + 5);
  const y = doc.y;

  // Dot marker
  doc
    .save()
    .circle(MARGIN + 5, y + 5, 2)
    .fill(C.cobalt)
    .restore();

  if (lead) {
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor(C.ink)
      .text(`${lead}: `, MARGIN + indent, y, { width: textW, continued: true, lineGap: 2.2 })
      .font('Helvetica')
      .fillColor(C.body)
      .text(text, { lineGap: 2.2 });
  } else {
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(C.body)
      .text(text, MARGIN + indent, y, { width: textW, lineGap: 2.2 });
  }
  doc.y += 4;
}

function callout(title, body, theme = 'cobalt') {
  const palettes = {
    cobalt: { bg: C.cobaltBg, border: C.cobaltBorder, accent: C.cobalt },
    emerald: { bg: C.emeraldBg, border: C.emeraldBorder, accent: C.emerald },
    plum: { bg: C.plumBg, border: C.plumBorder, accent: C.plum },
    amber: { bg: C.amberBg, border: C.amberBorder, accent: C.amber },
  };
  const pal = palettes[theme] || palettes.cobalt;
  const padX = 12;
  const padY = 9;
  const innerW = CONTENT_W - padX * 2 - 4;

  doc.font('Helvetica-Bold').fontSize(9.5);
  const titleH = doc.heightOfString(title, { width: innerW });
  doc.font('Helvetica').fontSize(9);
  const bodyH = doc.heightOfString(body, { width: innerW, lineGap: 2.2 });
  const boxH = padY * 2 + titleH + bodyH + 4;

  ensureSpace(boxH + 10);
  const y = doc.y;

  doc
    .save()
    .roundedRect(MARGIN, y, CONTENT_W, boxH, 5)
    .fillAndStroke(pal.bg, pal.border)
    .rect(MARGIN, y, 3.5, boxH)
    .fill(pal.accent)
    .restore();

  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor(pal.accent)
    .text(title, MARGIN + padX + 2, y + padY, { width: innerW });

  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(C.body)
    .text(body, MARGIN + padX + 2, y + padY + titleH + 3, { width: innerW, lineGap: 2.2 });

  doc.y = y + boxH + 10;
}

function drawTable(headers, rows, colWidths) {
  const padX = 7;
  const padY = 5.5;
  const headerH = 22;

  function renderHeader() {
    const y = doc.y;
    doc
      .save()
      .rect(MARGIN, y, CONTENT_W, headerH)
      .fill(C.ink)
      .restore();
    let cx = MARGIN;
    headers.forEach((h, i) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .fillColor(C.white)
        .text(h, cx + padX, y + 6.5, { width: colWidths[i] - padX * 2 });
      cx += colWidths[i];
    });
    doc.y = y + headerH;
  }

  ensureSpace(headerH + 26);
  renderHeader();

  rows.forEach((row, rIdx) => {
    let maxH = 0;
    row.forEach((cell, cIdx) => {
      const isMono = cIdx === 0 && cell.startsWith('`');
      const clean = isMono ? cell.slice(1, -1) : cell;
      doc.font(isMono ? 'Courier-Bold' : cIdx === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(8.5);
      const ch = doc.heightOfString(clean, { width: colWidths[cIdx] - padX * 2, lineGap: 1.8 });
      if (ch > maxH) maxH = ch;
    });
    const rowH = maxH + padY * 2;
    if (doc.y + rowH > BOTTOM_LIMIT) {
      doc.addPage();
      doc.y = MARGIN + 8;
      renderHeader();
    }
    const y = doc.y;
    doc
      .save()
      .rect(MARGIN, y, CONTENT_W, rowH)
      .fill(rIdx % 2 === 0 ? C.white : C.surface)
      .moveTo(MARGIN, y + rowH)
      .lineTo(MARGIN + CONTENT_W, y + rowH)
      .lineWidth(0.5)
      .strokeColor(C.border)
      .stroke()
      .restore();

    let cx = MARGIN;
    row.forEach((cell, cIdx) => {
      const isMono = cIdx === 0 && cell.startsWith('`');
      const clean = isMono ? cell.slice(1, -1) : cell;
      doc
        .font(isMono ? 'Courier-Bold' : cIdx === 0 ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(8.5)
        .fillColor(isMono ? C.cobalt : cIdx === 0 ? C.ink : C.body)
        .text(clean, cx + padX, y + padY, { width: colWidths[cIdx] - padX * 2, lineGap: 1.8 });
      cx += colWidths[cIdx];
    });
    doc.y = y + rowH;
  });

  doc.y += 10;
}

// ── Custom Vector Diagrams ──────────────────────────────────────────────────

/**
 * Diagram 1: 5-fold 10-star cyclotomic compass + unit pentagon + phi^2 outline
 */
function drawCyclotomicDiagram() {
  const boxH = 148;
  ensureSpace(boxH + 14);
  const y0 = doc.y;

  doc
    .save()
    .roundedRect(MARGIN, y0, CONTENT_W, boxH, 6)
    .fillAndStroke(C.surface, C.border)
    .restore();

  // Left: 2n-Star Compass (n=5 => 10 unit rays at 36 deg)
  const cx = MARGIN + 95;
  const cy = y0 + 66;
  const r = 41;
  doc.save();
  doc.circle(cx, cy, r).lineWidth(0.6).strokeColor(C.rule).stroke();
  for (let k = 0; k < 10; k++) {
    const ang = -(k * Math.PI) / 5; // PDF y is downward
    const x2 = cx + Math.cos(ang) * r;
    const y2 = cy + Math.sin(ang) * r;
    const isHighlight = k === 0 || k === 2;
    doc
      .moveTo(cx, cy)
      .lineTo(x2, y2)
      .lineWidth(isHighlight ? 1.6 : 0.8)
      .strokeColor(isHighlight ? C.cobalt : '#94A3B8')
      .stroke();
    const lx = cx + Math.cos(ang) * (r + 11);
    const ly = cy + Math.sin(ang) * (r + 11);
    doc
      .font(isHighlight ? 'Courier-Bold' : 'Courier')
      .fontSize(7.5)
      .fillColor(isHighlight ? C.cobalt : C.muted)
      .text(String(k), lx - 5, ly - 4, { width: 10, align: 'center' });
  }
  doc.circle(cx, cy, 2.5).fill(C.ink);
  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(C.ink)
    .text('2n-Star Compass (n = 5, 36° steps)', MARGIN + 14, y0 + boxH - 17, {
      width: 165,
      align: 'center',
    });
  doc.restore();

  // Middle: Unit Pentagon constructed by steps [0, 2, 4, 6, 8]
  const px0 = MARGIN + 225;
  const py0 = y0 + 104;
  const side = 38;
  const pts = [{ x: px0, y: py0 }];
  for (const dir of [0, 2, 4, 6]) {
    const prev = pts[pts.length - 1];
    const ang = -(dir * Math.PI) / 5;
    pts.push({ x: prev.x + Math.cos(ang) * side, y: prev.y + Math.sin(ang) * side });
  }
  doc.save();
  doc.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) doc.lineTo(pts[i].x, pts[i].y);
  doc.closePath().fillAndStroke('#DBEAFE', C.cobalt);

  // Base #0 marker and orientation dot
  doc.circle(pts[0].x, pts[0].y, 3.5).fill(C.ink);
  doc
    .font('Courier-Bold')
    .fontSize(7.5)
    .fillColor(C.ink)
    .text('#0', pts[0].x - 14, pts[0].y + 2);
  doc
    .font('Courier')
    .fontSize(7.5)
    .fillColor(C.cobalt)
    .text('step 0', (pts[0].x + pts[1].x) / 2 - 14, pts[0].y + 5);
  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(C.ink)
    .text('Exact Polygon: steps [0, 2, 4, 6]', MARGIN + 185, y0 + boxH - 17, {
      width: 155,
      align: 'center',
    });
  doc.restore();

  // Right: Algebraic explanation block
  const rx = MARGIN + 355;
  const rw = CONTENT_W - 367;
  doc.save();
  doc
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .fillColor(C.ink)
    .text('Exact Q(zeta_2n) Coordinates', rx, y0 + 18, { width: rw });
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(C.body)
    .text(
      'Every vertex and tile placement is stored as an exact integer linear combination of unit vectors divided by a denominator—never rounded floating-point decimals.',
      rx,
      y0 + 33,
      { width: rw, lineGap: 2 }
    );
  doc
    .roundedRect(rx, y0 + 90, rw, 36, 4)
    .fillAndStroke(C.white, C.border);
  doc
    .font('Courier')
    .fontSize(7.5)
    .fillColor(C.cobalt)
    .text('n = 5: zeta = 36° (pi/5)', rx + 7, y0 + 97, { width: rw - 14, lineBreak: false })
    .fillColor(C.ink)
    .text('phi^2 = [2, 0, 1, -1, 0]', rx + 7, y0 + 111, { width: rw - 14, lineBreak: false });
  doc.restore();

  doc.y = y0 + boxH + 10;
}

/**
 * Diagram 2: Tree-Branch Contour ("Shrubbery") vs Directed Tile Paths
 */
function drawCurveModesDiagram() {
  const boxH = 142;
  ensureSpace(boxH + 14);
  const y0 = doc.y;
  const halfW = (CONTENT_W - 12) / 2;

  // Left box: From Tree (Shrubbery)
  doc.save();
  doc.roundedRect(MARGIN, y0, halfW, boxH, 6).fillAndStroke(C.surface, C.border);

  // Draw 2x2 grid of squares with a green spanning tree + snipped purple contour
  const gx = MARGIN + 22;
  const gy = y0 + 28;
  const s = 38;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      doc
        .rect(gx + c * s, gy + r * s, s, s)
        .lineWidth(0.75)
        .fillAndStroke('#EFF6FF', '#94A3B8');
    }
  }
  const c00 = { x: gx + s * 0.5, y: gy + s * 0.5 };
  const c10 = { x: gx + s * 1.5, y: gy + s * 0.5 };
  const c11 = { x: gx + s * 1.5, y: gy + s * 1.5 };
  const c01 = { x: gx + s * 0.5, y: gy + s * 1.5 };
  const exitPt = { x: gx + s * 0.5, y: gy + s * 2 }; // bottom edge exit

  // Green spanning tree (single exterior exit at bottom-left)
  doc
    .moveTo(exitPt.x, exitPt.y)
    .lineTo(c01.x, c01.y)
    .lineTo(c00.x, c00.y)
    .lineTo(c10.x, c10.y)
    .lineTo(c11.x, c11.y)
    .lineWidth(2.2)
    .strokeColor(C.emerald)
    .stroke();
  for (const pt of [c00, c10, c11, c01]) {
    doc.circle(pt.x, pt.y, 2.5).fill(C.emerald);
  }
  // Purple snipped offset contour hugging the green tree cleanly
  const o = 7.5;
  const loopPts = [
    [exitPt.x - o, exitPt.y],
    [c00.x - o, c00.y - o],
    [c10.x + o, c10.y - o],
    [c11.x + o, c11.y + o],
    [c11.x - o, c11.y + o],
    [c10.x - o, c10.y + o],
    [c00.x + o, c00.y + o],
    [exitPt.x + o, exitPt.y],
  ];
  doc.moveTo(loopPts[0][0], loopPts[0][1]);
  for (let i = 1; i < loopPts.length; i++) doc.lineTo(loopPts[i][0], loopPts[i][1]);
  doc.lineWidth(1.8).lineJoin('round').strokeColor(C.plum).stroke();
  // Two snipped boundary endpoints
  doc.circle(exitPt.x - o, exitPt.y, 2.5).fill(C.plum);
  doc.circle(exitPt.x + o, exitPt.y, 2.5).fill(C.plum);

  // Caption on right side of left card
  const lx = gx + s * 2 + 12;
  const lw = halfW - (s * 2 + 44);
  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor(C.emerald)
    .text('1. From Tree', lx, y0 + 18, { width: lw });
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(C.body)
    .text(
      'Branches connect tile hubs through shared ports. An offset contour wraps around the tree; snipping the single exterior exit creates one unbroken open curve.',
      lx,
      y0 + 32,
      { width: lw, lineGap: 2 }
    );
  doc.restore();

  // Right box: Directed Tile Paths (Hilbert style)
  const rx0 = MARGIN + halfW + 12;
  doc.save();
  doc.roundedRect(rx0, y0, halfW, boxH, 6).fillAndStroke(C.surface, C.border);

  const hx = rx0 + 22;
  const hy = y0 + 28;
  const cells = [
    { c: 0, r: 1, num: '1', tag: 'R' },
    { c: 0, r: 0, num: '2', tag: '' },
    { c: 1, r: 0, num: '3', tag: '' },
    { c: 1, r: 1, num: '4', tag: 'R' },
  ];
  for (const cell of cells) {
    doc
      .rect(hx + cell.c * s, hy + cell.r * s, s, s)
      .lineWidth(0.75)
      .fillAndStroke('#F5F3FF', '#94A3B8');
    doc
      .font('Courier-Bold')
      .fontSize(7.5)
      .fillColor(C.muted)
      .text(`${cell.num}${cell.tag ? '·' + cell.tag : ''}`, hx + cell.c * s + 4, hy + cell.r * s + 4);
  }
  const hPts = cells.map((cell) => ({ x: hx + (cell.c + 0.5) * s, y: hy + (cell.r + 0.5) * s }));
  doc.moveTo(hPts[0].x, hPts[0].y);
  for (let i = 1; i < hPts.length; i++) doc.lineTo(hPts[i].x, hPts[i].y);
  doc.lineWidth(2).strokeColor(C.plum).stroke();
  for (const pt of hPts) {
    doc.circle(pt.x, pt.y, 3).fill(C.plum);
  }

  const rtx = hx + s * 2 + 12;
  const rtw = halfW - (s * 2 + 44);
  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor(C.plum)
    .text('2. Tile Paths', rtx, y0 + 18, { width: rtw });
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(C.body)
    .text(
      'Tiles are visited in Placement Order (1 -> 2 -> 3 -> 4). A single center dot per tile links consecutive centers; reflections and path reversals steer deeper turns.',
      rtx,
      y0 + 32,
      { width: rtw, lineGap: 2 }
    );
  doc.restore();

  doc.y = y0 + boxH + 10;
}

// ── COVER / PAGE 1 ──────────────────────────────────────────────────────────

// Top drafting accent band
doc.save().rect(0, 0, PAGE_W, 8).fill(C.cobalt).restore();

doc.y = MARGIN;
doc
  .font('Courier-Bold')
  .fontSize(9)
  .fillColor(C.cobalt)
  .text('CYCLOTOMIC SUBSTITUTION TILING & SPACE-FILLING CURVE WORKBENCH', MARGIN, doc.y);

doc.y += 6;
doc
  .font('Helvetica-Bold')
  .fontSize(26)
  .fillColor(C.ink)
  .text('Cyclotome User Guide', MARGIN, doc.y);

doc.y += 4;
doc
  .font('Helvetica')
  .fontSize(11)
  .fillColor(C.muted)
  .text(
    'Complete instructions for designing exact n-fold base shapes, building substitution rules, generating regular n-gon packings, and tracing single-curve space-filling curves.',
    MARGIN,
    doc.y,
    { width: CONTENT_W, lineGap: 3 }
  );

doc.y += 14;
drawCyclotomicDiagram();

sectionHeading(1, 'Overview & Workspace Layout');

para(
  'Cyclotome is a browser-based mathematical drafting studio for creating substitution tilings and space-filling curves in exact cyclotomic number fields Q(zeta_2n). Instead of approximating vertices with floating-point decimals (which drift apart after several iterations), every vertex, edge vector, tile placement, and inflation factor is stored algebraically so deep iterations stay mathematically airtight.'
);

subHeading('The Three-Phase Workflow');
bullet(
  '1. Base Shapes',
  'Design your prototiles (polygons, line segments, or points) in any cyclotomic order n = 2..24 using the 2n-star compass, keyboard turtle stepping, or direct cyclotomic coordinates.'
);
bullet(
  '2. Substitutions',
  'Define how each base tile subdivides into smaller tiles (Substitution Rule mode) and assemble your starting Seed Patch. Calibrate the global inflation factor lambda, enable Overhanging Tiles (Merge) when children cross parent edges, check path reversals, and align boundary tree ports.'
);
bullet(
  '3. Explorer & Curves',
  'Step through iterations up to depth 20 (capped at 25,000 tiles), decorate base tiles with Tree Ports or Directed Tile Paths, toggle Curve Direction Arrows, inspect topology and overhang diagnostics, tune offset width and Bezier smoothing, and export publication-grade SVG, PDF, PNG, or JSON.'
);
bullet(
  'Presets & Export (Top Bar)',
  'Click Presets to load 13 curated space-filling curves and substitution tilings, launch the Regular n-Gon Packing Generator, or start a blank workspace. Click Export for layered SVG, Rules Sheet SVG/PDF, PNG, Cyclotomic/Cartesian JSON, curve coordinates, JSON import, User Guide PDF, and Undo/Redo.'
);

callout(
  'Auto-Save & Undo History',
  'Your active workspace automatically saves in your browser storage, so refreshing will not lose your work. Press Ctrl+Z / Cmd+Z to undo and Ctrl+Shift+Z or Ctrl+Y to redo across all three phases. Loading a preset or importing a JSON file replaces the active workspace.',
  'cobalt'
);

// ── SECTION 2: PRESETS & REGULAR N-GON PACKING GENERATOR ────────────────────

sectionHeading(2, 'Presets & Regular n-Gon Packing Generator');

para(
  'Open the Presets button in the top navigation bar to access 13 curated presets (7 Space-Filling Curves and 6 Substitution Tilings), the Regular n-Gon Packing Generator, and the Blank Workspace launcher.'
);

callout(
  'Cyclotomic Order n vs. Rotational Symmetry (2n Directions / D_2n)',
  'In Cyclotome, order n specifies the cyclotomic field Q(zeta_2n), which provides 2n unit step directions separated by 180°/n (supporting up to D_2n local dihedral symmetry). For example, n = 2 provides 4 orthogonal directions (D_4: Hilbert, Peano, Chair), n = 3 provides 6 hexagonal directions (D_6: Gosper, Sphinx), n = 4 provides 8 directions (D_8: Sierpinski, Pinwheel, Ammann-Beenker), n = 5 provides 10 directions (D_10), and n = 7 provides 14 directions (D_14 rosettes in Danzer 7-Fold).',
  'emerald'
);

subHeading('Built-In Space-Filling Curve Presets (7)');

drawTable(
  ['Preset', 'Order & Scale', 'Curve Engine & Highlights'],
  [
    [
      '5-Fold Pentagon Space-Filling Curve',
      'n = 5 (D_10), phi^2 (~2.6180)',
      '18 exact tile types (pentagons 1A-1H, skinny triangles 2A-2E, fat triangles 3A-3E) using From Tree contour tracing with off-center fractional edge ports.',
    ],
    [
      'Penrose Kite & Dart Space-Filling Curve',
      'n = 5 (D_10), phi (~1.6180)',
      '14-tile Penrose P2 kite & dart shrubbery with Overhanging Tiles (Merge) enabled, tracing one unbroken closed space-filling curve at every depth.',
    ],
    [
      'Pautze 5-Fold Space-Filling Curve',
      'n = 5 (D_10), phi (~1.6180)',
      '4-tile golden-ratio substitution with directed tile paths forming a 5-fold quasiperiodic space-filling curve.',
    ],
    [
      'Hilbert Space-Filling Curve',
      'n = 2 (D_4), lambda = 2',
      'Single unit square in Q(zeta_4) with a 1-point center Tile Path and 2x2 reflected substitution tracing the classic orthogonal Hilbert curve.',
    ],
    [
      'Peano Space-Filling Curve',
      'n = 2 (D_4), lambda = 3',
      'Single unit square in Q(zeta_4) with a 3x3 reflected substitution tracing one continuous Peano curve.',
    ],
    [
      'Sierpinski Space-Filling Curve',
      'n = 4 (D_8), lambda = 2',
      'Right-isosceles triangle substitution around a 4-triangle square seed tracing the classic closed Sierpinski curve.',
    ],
    [
      'Gosper Flowsnake',
      'n = 3 (D_6), 2 + zeta_6^5 (sqrt(7))',
      'Single regular hexagon in Q(zeta_6) with a 7-hex rotated inflation rule and Path Direction Reversal, demonstrating exact complex inflation.',
    ],
  ],
  [136, 124, CONTENT_W - 260]
);

subHeading('Built-In Substitution Tiling Presets (6)');

drawTable(
  ['Preset', 'Order & Scale', 'Tiling Highlights'],
  [
    [
      'Chair Substitution',
      'n = 2 (D_4), lambda = 2',
      'Classic L-tromino chair rep-tile in Q(zeta_4) subdividing each chair into 4 half-scale copies across 3 colored tile types.',
    ],
    [
      'Sphinx Substitution',
      'n = 3 (D_6), lambda = 2',
      'Classic 2-tile chiral sphinx rep-tile substitution on the triangular lattice dividing each sphinx into 4 half-scale copies.',
    ],
    [
      'Pinwheel (1:3) Substitution',
      'n = 4 (D_8), sqrt(2) (~1.4142)',
      'Slow-growth right-triangle substitution cycling across 3 tile states; iterates cleanly up to depth 14 (16,386 tiles).',
    ],
    [
      'Ammann-Beenker Substitution',
      'n = 4 (D_8), 1 + sqrt(2) (~2.4142)',
      'Quasiperiodic square & 45° rhomb substitution with Overhanging Tiles (Merge) enabled to deduplicate boundary-straddling rhombi cleanly.',
    ],
    [
      'Socolar Birds & Bees Substitution',
      'n = 5 (D_10), phi^2 (~2.6180)',
      '3-tile 5-fold quasiperiodic substitution demonstrating empty-rule dropping: filler Shape 1 tiles disappear cleanly on the next iteration.',
    ],
    [
      'Danzer 7-Fold Substitution',
      'n = 7 (D_14), lambda ~ 2.8019',
      'Three-triangle Danzer aperiodic substitution in Q(zeta_14) featuring local 14-fold (D_14) rotational rosettes.',
    ],
  ],
  [136, 124, CONTENT_W - 260]
);

subHeading('Regular n-Gon Packing Generator (n = 5..16)');

para(
  'Inside the Presets modal, the Regular n-Gon Packing Generator lets you bootstrap a brand-new n-fold substitution workspace for any regular n-gon from n = 5 up to n = 16. Selecting a value of n displays a live algebraic preview formula before you click Generate Packing:'
);

bullet(
  'Exact Expansion Factor E(n)',
  'Computes the minimal exact cyclotomic scale factor E(n) needed to pack n unit regular n-gons around the corners of an enlarged regular n-gon without overlapping. For example, E(5) = phi^2 ~ 2.61803, E(6) = 3, and E(7) ~ 3.24698.'
);
bullet(
  'Contact Classification (n mod 4)',
  'Reports how neighboring corner polygons meet along the rim: Face-to-face contact (n = 8, 12, 16), equal-angle vertex contact (n = 6, 10, 14), smaller outer angle (n = 5, 9, 13), or larger outer angle (n = 7, 11, 15).'
);
bullet(
  'Automatic Central Tile & Rim Wedge',
  'When E(n) >= 2.4, the generator automatically places a properly rotated central n-gon inside the outer ring. Whenever a rim gap exists between adjacent corner polygons, it also creates a starter Rim Wedge base tile so you can design filler shapes and complete the substitution rule in Phase 2.'
);

subHeading('Blank Cyclotomic Workspace');
para(
  'At the bottom of the Presets modal, enter any cyclotomic order n from 2 to 24 and click New Blank Project. This drops you straight into Phase 1 (Base Shapes) with a single starter triangle and lambda = 2 so you can draft a custom tile family from scratch.'
);

// ── SECTION 3: PHASE 1 — BASE SHAPES ────────────────────────────────────────

sectionHeading(3, 'Phase 1: Designing Base Shapes');

para(
  'Phase 1 is where you create and edit your prototiles. The left rail lists all Base Shapes in your project, the center canvas is your drafting board, and the right inspector holds the Cyclotomic Field controls, 2n-Star Compass, Tile Transforms, and exact Vertex Table.'
);

subHeading('Creating & Stepping Shapes with Turtle Graphics');
bullet(
  'New Shape Buttons',
  'Click + Poly (polygon), Seg (degenerate 2-vertex line segment), or Pt (single point) in the left header to start a new tile.'
);
bullet(
  '2n-Star Vector Compass',
  'Displays all 2n unit vectors separated by 180°/n. Click any ray on the compass—or press Left/Right arrow keys to aim and Space to step—to chain one or more unit vectors into an "elbow" preview.'
);
bullet(
  'Placing Multiple Vertices',
  'Press Enter (or click Place Vertex) to append a new vertex at the end of your elbow. You can chain several vector steps before pressing Enter to jump directly to a composite cyclotomic point, or repeat Step + Place Vertex as many times as needed. Press D (or Close Shape) when finished.'
);
bullet(
  'Relative vs. Absolute Mode',
  'In Relative mode (default), new steps start from the last vertex you placed. Switch to Absolute mode in the top sub-toolbar to measure every elbow directly from Base Point #0.'
);

subHeading('Tools, Coordinates & Overlays');
bullet(
  'Drafting Tools',
  'Switch between Turtle Draw (add vertices), Set Base #0 (click any vertex to make it the local origin/anchor used for rotation and snapping in Phase 2), and Erase Vertex (click a vertex to remove it).'
);
bullet(
  'Direct Coordinate Input',
  'In the right inspector under Vertices & Coordinates, type either Unreduced unit-step lists like [0, 2, 2] or Reduced cyclotomic coordinates like (1, 0, -1)/2 and click Add. Toggle Unreduced / Reduced to inspect vertices in either form.'
);
bullet(
  'Tile Properties & Transforms',
  'Rename the active tile, pick a pastel drafting swatch, rotate by +zeta / -zeta, Reflect over the X-axis, Scale x2, or toggle Show orientation mark (draws a small dot near vertex #0 so rotations and reflections of symmetric shapes like squares or pentagons stay obvious).'
);
bullet(
  'Canvas Overlays',
  'Toggle Tree, Curve, and Edge Vectors in the sub-toolbar. Edge Vectors draws color-coded arrows and step labels along every edge so you can verify exact edge lengths and directions at a glance.'
);
bullet(
  'Single-Tile File Actions',
  'Use Duplicate, Delete, Save Cyc (exact cyclotomic JSON), Save XY (Cartesian JSON), or Load at the bottom of the left rail to reuse individual shapes across projects.'
);

// ── SECTION 4: PHASE 2 — SUBSTITUTIONS & SEED PATCH ─────────────────────────

sectionHeading(4, 'Phase 2: Substitution Rules & Seed Patch');

para(
  'Phase 2 defines how each base shape subdivides into smaller copies of your base shapes, and lets you assemble the starting Seed Patch for iteration 0.'
);

subHeading('Rule Mode vs. Seed Patch Mode');
bullet(
  'Substitution Rule Mode',
  'Click any tile in the left Tile Collection to edit its rule. The collapsible Starting Tile preview card at top-left reminds you of the parent tile shape and ports, while the dashed Target Outline on the canvas shows the parent enlarged by the global inflation factor lambda.'
);
bullet(
  'Seed Patch Mode',
  'Switch the top-left toggle to Seed Patch to arrange one or more starting tiles for iteration 0. In Seed Patch mode, Cyclotome automatically checks your tree topology and warns if your seed patch is not simply connected (disconnected or contains a cycle) or has more than one exterior branch exit.'
);

subHeading('Placing, Snapping & Transforming Tiles');
bullet(
  'Adding Tiles',
  'Drag any tile from the left Tile Collection onto the canvas, or click its + button. With Snap enabled, tiles magnetically snap vertex-to-vertex, edge-midpoint, center, and to the enlarged Target Outline vertices using exact cyclotomic arithmetic.'
);
bullet(
  'Selection & Editing',
  'Click a placed tile to select it, or Shift+Click to multi-select a group. Drag to reposition, press Left/Right to rotate by +-zeta, Up to reflect over the X-axis, Ctrl/Cmd+C and Ctrl/Cmd+V to copy/paste groups, and Delete/Backspace to remove.'
);
bullet(
  'Copy Pattern From...',
  'In the right sidebar under Placement Order, use Copy pattern from... to clone an existing tile rule onto the current tile—huge time-saver when building families of similar tiles (like Shape 1A through 1H).'
);

subHeading('Global Inflation Factor & 2-Point Calibration');
bullet(
  'Numeric & Exact Scale Buttons',
  'Type a scale in Global Inflation Factor and click Apply, or click the Exact button (such as Exact phi^2 or Exact E(n)) to lock onto the exact algebraic expansion factor for your current symmetry order.'
);
bullet(
  'Calibrate Scale (Complex / Rotated Inflation)',
  'Click Calibrate Scale in the sub-toolbar when your substitution is scaled and rotated (like the Gosper Flowsnake). Click the point on your patch corresponding to Base Point #0, then click the point corresponding to Vertex #1. Cyclotome computes the exact complex ratio lambda (both magnitude and rotation angle) and locks it globally.'
);
bullet(
  'Off-Grid Lattice Repair',
  'If any placement landed off the exact lattice (for instance from an unsnapped drag with denom > 1), an amber warning banner appears with a one-click Snap All to Exact Lattice button.'
);

subHeading('Overhanging Substitutions, Empty Rules & Path Checks');
bullet(
  'Overhanging Tiles (Merge)',
  'Some tilings—such as Penrose Kites & Darts, Ammann-Beenker, or Sub Rosa rhombic systems—have child tiles that intentionally extend beyond the enlarged parent boundary. Enable the per-project Overhanging Tiles (Merge) toggle (saved in Cyclotomic JSON) in Phase 2 or Phase 3: overhanging children highlight with dashed cerulean outlines (while genuine internal collisions between two children in the same rule stay red). During expansion, Cyclotome merges exact duplicate footprints at every iteration and flags any port, path, or tile-type conflicts with amber diamond markers.'
);
bullet(
  'Empty Substitution Rules (Dropped Tiles)',
  'If a base tile has zero placements in its substitution rule, Cyclotome drops that tile on the next iteration instead of carrying it forward. This supports temporary filler or void tiles (as used in Socolar Birds & Bees).'
);
bullet(
  'Path Direction Check & Auto-Fix',
  'When tiles carry directed Tile Paths, Phase 2 draws directional arrowheads along the curve and runs an automatic Path Direction Check. Any child tile pointing backward is tagged with flip? in Placement Order, and a one-click Auto-Fix Reversals button toggles Path Direction Reversal on all backward children.'
);

subHeading('Boundary Ports (Up-Down Alignment Solver)');
para(
  'When designing tree-based space-filling curves, a branch exiting a parent tile edge must land at the exact same spot as a child branch exiting the enlarged substitution boundary. Sometimes a child edge is only part of a longer expanded edge, so its port must sit off-center (at a fractional edge position t != 0.5). Cyclotome solves this visually and automatically:'
);
bullet(
  'Alignment Diamonds',
  'On the enlarged Target Outline, emerald diamonds indicate aligned boundary exits; amber diamonds with dashed offset connectors flag branches that do not line up yet.'
);
bullet(
  'Parent <- Rule (Upward)',
  'Works backwards from your substitution rule: wherever child tree branches exit the enlarged target boundary, Cyclotome automatically places or adjusts the parent tile ports to match (exact vertex or exact edge fraction t).'
);
bullet(
  'Children <- Parent (Downward)',
  'Pushes a misaligned parent boundary port forward onto the touching child tile edge, automatically updating that child tile edge port to the required fractional t.'
);
bullet(
  'Back-Propagate All Rules',
  'Runs a multi-pass backward pass across every rule in your project at once so all parent boundary ports inherit exact exit positions from their subdivisions.'
);

// ── SECTION 5: PHASE 3 — EXPLORER & CURVES ──────────────────────────────────

sectionHeading(5, 'Phase 3: Explorer & Space-Filling Curves');

para(
  'Phase 3 expands your Seed Patch through repeated substitutions and traces continuous space-filling curves. You can work in Split Screen (Tile Decorator on the left, live expanded tiling on the right) or switch to Full Canvas. Click any substituted tile on the main canvas to jump straight to editing its base tile in the Tile Decorator.'
);

drawCurveModesDiagram();

subHeading('Mode A: From Tree (Spanning-Tree Offset Contour / "Shrubbery")');
bullet(
  'Toggling Branches',
  'Set Tile Decorator to Tree Ports and Curve Source to From Tree. Click vertices or edge midpoints on the base tile canvas to toggle green tree branches from the tile hub to the boundary. Use All Midpoints, All Vertices, Derive Ports from Rule, or Clear Tile Branches for quick setup.'
);
bullet(
  'Sliding Off-Center Edge Ports',
  'Drag any active green edge port along its edge to slide its fractional position t in (0, 1) (it softly snaps to midpoint 0.5 and golden ratios), or fine-tune with the Edge Port Positions slider below. Click 1/2 to reset an edge port back to the exact midpoint.'
);
bullet(
  'Snip Boundary Ends',
  'Enabled by default. Whenever a tree branch exits the outer boundary of your patch, Cyclotome snips the offset curve cleanly along the tile edge so no loop protrudes outside the tile. A simply connected spanning tree with exactly 1 exterior exit produces a single unbroken open curve with two boundary endpoints.'
);
bullet(
  'Styling & Smoothing',
  'Adjust Branch Offset (w) to control spacing from the tree skeleton, toggle Bezier Curve Smoothing and Rounding Tension for C1-smooth corners, and pick from 5 Curve Ink colors.'
);
bullet(
  'Topology Diagnostics',
  'The bottom-right panel continuously reports whether the expanded tree is simply connected (1 component, 0 cycles), how many exterior exits and interior unmatched branches exist, and highlights any acute vertex collisions (where >2 branches cross or pinch at a shared vertex).'
);

subHeading('Mode B: Tile Paths (Directed Hamiltonian Curves)');
bullet(
  'Drawing a Tile Path',
  'Set Tile Decorator to Tile Path and Curve Source to Tile Paths. Click snap points on the base tile (vertices, edge midpoints, or the center dot) to append directed points. Use Reverse Path, Undo Point, or Clear Path to edit.'
);
bullet(
  'The 1-Point Center Trick (Hilbert & Gosper)',
  'If you click only the single center dot on a tile, Cyclotome automatically connects consecutive tiles center-to-center in the exact order they appear in your Phase 2 Placement Order list.'
);
bullet(
  'Ordering, Reflections & Reversals',
  'In Phase 2 (Substitutions), arrange tiles in visit order using the Up/Down arrows in Placement Order. Rotate or Reflect individual child tiles so entry/exit corners meet, and use Toggle Path Direction Reversal (shown as <-) on any child whose sub-path must be traversed backward at deeper iterations.'
);

callout(
  'Avoiding Crossings in Directed Tile Paths',
  'Make sure every child placement in your Phase 2 rule points strictly head-to-tail along the curve. Use the Curve Direction Arrows toggle to inspect flow direction visually, and click Auto-Fix Reversals in Phase 2 whenever flip? warnings appear so deeper iterations never cross themselves.',
  'plum'
);

subHeading('Iterations, Safety Cap & Drafting Layers');
bullet(
  'Iteration Depth (0..20)',
  'Use the - and + buttons in the top sub-toolbar to step from iteration 0 up to 20. Expansion automatically stops if the next level would exceed the 25,000-tile performance safety cap, and switches seamlessly to double-precision coordinates if exact integer denominators ever approach safe limits.'
);
bullet(
  'Drafting Layers & Diagnostics',
  'Independently toggle Space-Filling Curves, Tree Branches (green), Curve Direction Arrows, Auto-Color Tiles, Tile Outlines, Orientation Marks, Edge Vectors, Vertex Collision Markers, and Overhanging Tiles (Merge). When Overhang Mode is active, Explorer reports merged-tile counts and flags any merge conflicts in the Topology Diagnostics panel.'
);

// ── SECTION 6: EXPORT, IMPORT & FILE FORMATS ────────────────────────────────

sectionHeading(6, 'Exporting, Importing & Sharing Projects');

para(
  'Click the blue Export button in the top-right corner to open the file menu. All exports happen locally in your browser with zero server uploads.'
);

drawTable(
  ['Export / Import Action', 'Format', 'What It Produces & Best Use'],
  [
    [
      'Export Layered SVG',
      '.svg',
      'Clean layered vector artwork of the expanded tiling containing separate groups for tile fills/outlines, green tree branches, and smooth quadratic Bezier space-filling curves—ready for Illustrator, Inkscape, laser cutters, or pen plotters.',
    ],
    [
      'Export Canvas PNG',
      '.png',
      'High-DPI raster snapshot of whichever phase canvas is currently open.',
    ],
    [
      'Export Rules Sheet (SVG)',
      '.svg',
      'Publication-grade layered vector plate showing every base tile alongside its enlarged substitution rule (target outline, overhangs, trees, curves & arrows) plus the Depth 0 Seed Patch—ideal for papers, slides, and documentation.',
    ],
    [
      'Export Rules Sheet (PDF)',
      '.pdf',
      'Auto-paginated multi-page US Letter vector PDF of every base tile substitution rule and Seed Patch, ready to print or embed directly in documents.',
    ],
    [
      'Save Cyclotomic JSON',
      '.json (exact)',
      'Lossless full project archive storing exact algebraic Q(zeta_2n) coefficients, unreduced step lists, all tiles, port fractions t, rules, inflation, Overhang Mode flag, and seed patch. Best format for GitHub repos and sharing.',
    ],
    [
      'Save Cartesian JSON',
      '.json (x, y)',
      'Full project exported with 6-decimal Cartesian coordinates for external scripts or geometry tools that do not parse cyclotomic tuples.',
    ],
    [
      'Export Curve Coordinates',
      '.json',
      'Joined polyline vertex arrays for all rendered tree loops and directed paths at the current iteration depth—ideal for plotting, CNC G-code, or mathematical analysis.',
    ],
    [
      'Import Cyclotomic JSON...',
      '.json',
      'Smart importer that automatically recognizes full projects (replaces workspace), single tiles (adds to Base Shapes), or patches (loads into active rule or Seed Patch).',
    ],
    [
      'Download User Guide',
      '.pdf',
      'Downloads this Cyclotome User Guide PDF directly from the Export menu for offline reference.',
    ],
  ],
  [138, 76, CONTENT_W - 214]
);

// ── SECTION 7: KEYBOARD & MOUSE QUICK REFERENCE ─────────────────────────────

sectionHeading(7, 'Keyboard & Mouse Quick Reference');

drawTable(
  ['Shortcut / Gesture', 'Where', 'Action'],
  [
    ['`Ctrl+Z / Cmd+Z`', 'Global', 'Undo last edit across shapes, rules, or tile decorations'],
    ['`Ctrl+Shift+Z / Ctrl+Y`', 'Global', 'Redo undone edit'],
    ['`Scroll / Drag / Fit`', 'All Canvases', 'Zoom toward cursor, pan viewport, or fit geometry to screen'],
    ['`Left / Right Arrows`', 'Phase 1: Shapes', 'Rotate turtle heading by +zeta / -zeta (180°/n)'],
    ['`Space`', 'Phase 1: Shapes', 'Step one unit vector in current turtle direction (extend elbow)'],
    ['`Enter`', 'Phase 1: Shapes', 'Commit vertex at end of current elbow'],
    ['`Backspace`', 'Phase 1: Shapes', 'Undo last elbow step (or remove last placed vertex)'],
    ['`D`', 'Phase 1: Shapes', 'Finish and close the active polygon'],
    ['`Left / Right Arrows`', 'Phase 2: Subs', 'Rotate selected placed tile(s) by +zeta / -zeta'],
    ['`Up Arrow`', 'Phase 2: Subs', 'Reflect selected placed tile(s) over the X-axis'],
    ['`Shift + Click`', 'Phase 2: Subs', 'Add or remove tiles from multi-selection'],
    ['`Ctrl+A / C / V`', 'Phase 2: Subs', 'Select all, copy, or paste selected tile placements'],
    ['`Delete / Backspace`', 'Phase 2: Subs', 'Remove selected tile placement(s) from active rule or seed'],
    ['`Escape`', 'Phase 2: Subs', 'Clear selection or cancel active scale calibration'],
    ['`Click Substituted Tile`', 'Phase 3: Explorer', 'Select and inspect that tile type in the left Tile Decorator'],
    ['`Drag Edge Port`', 'Phase 3: Decorator', 'Slide an active green tree port along its edge (snaps to 1/2 & phi)'],
  ],
  [138, 108, CONTENT_W - 246]
);

// ── STAMP RUNNING HEADERS & PAGE NUMBERS ON ALL PAGES ───────────────────────

const range = doc.bufferedPageRange();
for (let i = 0; i < range.count; i++) {
  doc.switchToPage(range.start + i);
  // Temporarily zero page margins while stamping header/footer so PDFKit never auto-adds pages
  const savedBottom = doc.page.margins.bottom;
  const savedTop = doc.page.margins.top;
  doc.page.margins.bottom = 0;
  doc.page.margins.top = 0;

  // Subtle top running header on pages 2+
  if (i > 0) {
    doc.save();
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(C.muted)
      .text('CYCLOTOME USER GUIDE', MARGIN, 24, { lineBreak: false })
      .font('Helvetica')
      .text('Exact Cyclotomic Tilings & Space-Filling Curves', MARGIN, 24, {
        width: CONTENT_W,
        align: 'right',
        lineBreak: false,
      });
    doc
      .moveTo(MARGIN, 37)
      .lineTo(MARGIN + CONTENT_W, 37)
      .lineWidth(0.5)
      .strokeColor(C.border)
      .stroke();
    doc.restore();
  }

  // Footer with page number
  doc.save();
  doc
    .moveTo(MARGIN, PAGE_H - 42)
    .lineTo(MARGIN + CONTENT_W, PAGE_H - 42)
    .lineWidth(0.5)
    .strokeColor(C.border)
    .stroke();
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(C.muted)
    .text('Cyclotome — Exact Q(zeta_2n) Space-Filling Curve Studio', MARGIN, PAGE_H - 33, {
      lineBreak: false,
    })
    .font('Courier')
    .text(`Page ${i + 1} of ${range.count}`, MARGIN, PAGE_H - 33, {
      width: CONTENT_W,
      align: 'right',
      lineBreak: false,
    });
  doc.restore();

  doc.page.margins.bottom = savedBottom;
  doc.page.margins.top = savedTop;
}

doc.end();

outStream.on('finish', () => {
  const buf = fs.readFileSync(OUT_PATH);
  const b64Path = path.resolve('src/data/userGuidePdf.js');
  fs.writeFileSync(
    b64Path,
    `// Auto-generated by scripts/generate-guide-pdf.mjs — do not edit by hand\nexport const USER_GUIDE_PDF_BASE64 =\n  '${buf.toString('base64')}';\n`
  );
  console.log(
    `Generated ${OUT_PATH} (${range.count} pages, ${(buf.length / 1024).toFixed(1)} KB) and ${b64Path}`
  );
});
