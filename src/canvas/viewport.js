/**
 * HiDPI HTML5 2D Canvas Viewport & Drafting Paper Renderer Helpers
 *
 * Provides crisp devicePixelRatio scaling, world <-> screen transforms
 * (standard math Y-up world coordinates!), smooth wheel zoom, drag pan,
 * fit-to-bounds, subtle architectural drafting grid, and tile thumbnail rendering.
 */

import {
  cycMinimalSteps,
  cycReflectX,
  cycRotate,
  cycSub,
  cycToCartesian,
  cycUnit,
  formatCycPoint,
  polygonCentroidCart,
} from '../math/cyclotomic.js';

export class CanvasCamera {
  constructor({ cx = 0, cy = 0, zoom = 90 } = {}) {
    this.cx = cx; // world X at center of canvas
    this.cy = cy; // world Y at center of canvas
    this.zoom = zoom; // pixels per world unit
    this.width = 800;
    this.height = 600;
  }

  syncCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    this.width = w;
    this.height = h;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  worldToScreen(pt) {
    return {
      x: this.width / 2 + (pt.x - this.cx) * this.zoom,
      y: this.height / 2 - (pt.y - this.cy) * this.zoom,
    };
  }

  screenToWorld(sx, sy) {
    return {
      x: this.cx + (sx - this.width / 2) / this.zoom,
      y: this.cy - (sy - this.height / 2) / this.zoom,
    };
  }

  zoomAtScreen(sx, sy, factor) {
    const before = this.screenToWorld(sx, sy);
    this.zoom = Math.max(6, Math.min(900, this.zoom * factor));
    const after = this.screenToWorld(sx, sy);
    this.cx += before.x - after.x;
    this.cy += before.y - after.y;
  }

  panByScreen(dx, dy) {
    this.cx -= dx / this.zoom;
    this.cy += dy / this.zoom;
  }

  fitPoints(points, paddingFrac = 0.14) {
    if (!points || points.length === 0) {
      this.cx = 0;
      this.cy = 0;
      this.zoom = 95;
      return;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const rawSpanX = maxX - minX;
    const rawSpanY = maxY - minY;
    const isSinglePoint = rawSpanX < 1e-6 && rawSpanY < 1e-6;
    const spanX = isSinglePoint ? 1 : Math.max(1e-3, rawSpanX);
    const spanY = isSinglePoint ? 1 : Math.max(1e-3, rawSpanY);
    this.cx = (minX + maxX) / 2;
    this.cy = (minY + maxY) / 2;
    const availW = Math.max(8, this.width * (1 - paddingFrac * 2));
    const availH = Math.max(8, this.height * (1 - paddingFrac * 2));
    this.zoom = Math.max(0.5, Math.min(360, Math.min(availW / spanX, availH / spanY)));
  }
}

/**
 * Draw crisp archival drafting paper background + subtle Cartesian grid + optional cyclotomic origin rays.
 */
export function drawDraftingBackdrop(ctx, camera, n, { showRays = false, showOrigin = true } = {}) {
  const { width, height } = camera;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Adaptive drafting grid spacing
  let step = 1;
  while (step * camera.zoom < 32) step *= 2;
  while (step * camera.zoom > 160) step /= 2;

  const tl = camera.screenToWorld(0, 0);
  const br = camera.screenToWorld(width, height);
  const startX = Math.floor(tl.x / step) * step;
  const endX = Math.ceil(br.x / step) * step;
  const startY = Math.floor(br.y / step) * step;
  const endY = Math.ceil(tl.y / step) * step;

  ctx.strokeStyle = '#F1F5F9';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = startX; x <= endX + step * 0.01; x += step) {
    const sx = Math.round(camera.worldToScreen({ x, y: 0 }).x) + 0.5;
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, height);
  }
  for (let y = startY; y <= endY + step * 0.01; y += step) {
    const sy = Math.round(camera.worldToScreen({ x: 0, y }).y) + 0.5;
    ctx.moveTo(0, sy);
    ctx.lineTo(width, sy);
  }
  ctx.stroke();

  if (showRays && n >= 3) {
    const origin = camera.worldToScreen({ x: 0, y: 0 });
    const radius = Math.hypot(width, height);
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    for (let k = 0; k < n; k++) {
      const ang = (k * Math.PI) / n;
      const dx = Math.cos(ang) * radius;
      const dy = -Math.sin(ang) * radius;
      ctx.beginPath();
      ctx.moveTo(origin.x - dx, origin.y - dy);
      ctx.lineTo(origin.x + dx, origin.y + dy);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (showOrigin) {
    const o = camera.worldToScreen({ x: 0, y: 0 });
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(o.x - 10, o.y);
    ctx.lineTo(o.x + 10, o.y);
    ctx.moveTo(o.x, o.y - 10);
    ctx.lineTo(o.x, o.y + 10);
    ctx.stroke();
  }
}

/**
 * Draw a tile polygon (or degenerate segment/point) with optional orientation mark.
 */
export function drawTileShapeCanvas(
  ctx,
  worldVerts,
  camera,
  {
    fill = '#DBEAFE',
    stroke = '#334155',
    lineWidth = 1.2,
    alpha = 1,
    showOrientationMark = false,
    dashed = false,
    reflected = false,
  } = {}
) {
  if (!worldVerts || worldVerts.length === 0) return;
  const sPts = worldVerts.map((v) => camera.worldToScreen(v));

  ctx.save();
  ctx.globalAlpha = alpha;
  if (dashed) ctx.setLineDash([6, 4]);

  if (sPts.length === 1) {
    ctx.fillStyle = stroke;
    ctx.beginPath();
    ctx.arc(sPts[0].x, sPts[0].y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (sPts.length === 2) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2, lineWidth);
    ctx.beginPath();
    ctx.moveTo(sPts[0].x, sPts[0].y);
    ctx.lineTo(sPts[1].x, sPts[1].y);
    ctx.stroke();
    ctx.fillStyle = stroke;
    for (const p of sPts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(sPts[0].x, sPts[0].y);
  for (let i = 1; i < sPts.length; i++) {
    ctx.lineTo(sPts[i].x, sPts[i].y);
  }
  ctx.closePath();

  if (fill && fill !== 'none') {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && stroke !== 'none') {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Subtle asymmetric orientation dot near vertex 0 -> vertex 1 to clarify symmetry & reflections
  if (showOrientationMark && worldVerts.length >= 3) {
    const c = polygonCentroidCart(worldVerts);
    const v0 = worldVerts[0];
    const v1 = worldVerts[1];
    // Mark sits 28% from v0 toward v1, pulled 26% toward centroid
    const mx = v0.x + (v1.x - v0.x) * 0.28;
    const my = v0.y + (v1.y - v0.y) * 0.28;
    const dotWorld = {
      x: mx + (c.x - mx) * 0.28,
      y: my + (c.y - my) * 0.28,
    };
    const ds = camera.worldToScreen(dotWorld);
    ctx.setLineDash([]);
    ctx.fillStyle = reflected ? '#B45309' : '#1D4ED8';
    ctx.beginPath();
    ctx.arc(ds.x, ds.y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawVectorArrowhead(ctx, x, y, ux, uy, size = 5.5) {
  const bx = x - ux * size;
  const by = y - uy * size;
  const px = -uy * (size * 0.55);
  const py = ux * (size * 0.55);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(bx + px, by + py);
  ctx.lineTo(bx - px, by - py);
  ctx.closePath();
  ctx.fill();
}

function drawHaloLabel(ctx, text, x, y, fontSize = 10, color = '#0369A1') {
  ctx.save();
  ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Draw the exact cyclotomic unit vectors defining each edge of a tile shape.
 * Supports both base tiles (Phase 1 / previews) and rotated/reflected/scaled instances (Phase 2 & 3).
 */
export function drawTileEdgeVectorsCanvas(
  ctx,
  {
    baseCycVerts,
    worldVerts = null,
    rotSteps = 0,
    reflected = false,
    scale = 1,
    angleRad = null,
    minEdgePx = 22,
    showStepBreakdown = true,
    showLabels = true,
    compact = false,
  },
  camera,
  n
) {
  if (!baseCycVerts || baseCycVerts.length < 2) return;
  const vCount = baseCycVerts.length;
  const edgeCount = vCount === 2 ? 1 : vCount;
  const wVerts = worldVerts || baseCycVerts.map((v) => cycToCartesian(v, n));
  if (wVerts.length < 2) return;

  const centroidW = polygonCentroidCart(wVerts);
  const centroidS = camera.worldToScreen(centroidW);

  const nominalRotRad = (rotSteps || 0) * (Math.PI / n);
  const extraRad = angleRad != null ? angleRad - nominalRotRad : 0;
  const cosEx = Math.cos(extraRad);
  const sinEx = Math.sin(extraRad);

  const stepWorldVec = (dir) => {
    const u = cycToCartesian(cycUnit(dir, n), n);
    return {
      x: scale * (u.x * cosEx - u.y * sinEx),
      y: scale * (u.x * sinEx + u.y * cosEx),
    };
  };

  ctx.save();
  const arrowColor = '#0369A1';
  const chainColor = '#0284C7';

  for (let i = 0; i < edgeCount; i++) {
    const aW = wVerts[i];
    const bW = wVerts[(i + 1) % vCount];
    const aS = camera.worldToScreen(aW);
    const bS = camera.worldToScreen(bW);
    const dxS = bS.x - aS.x;
    const dyS = bS.y - aS.y;
    const screenLen = Math.hypot(dxS, dyS);
    if (screenLen < minEdgePx) continue;

    const uxS = dxS / screenLen;
    const uyS = dyS / screenLen;

    let delta = cycSub(baseCycVerts[(i + 1) % vCount], baseCycVerts[i], n);
    if (reflected) delta = cycReflectX(delta, n);
    if (rotSteps) delta = cycRotate(delta, rotSteps, n);

    const steps = cycMinimalSteps(delta, n);

    // Outward normal on screen (away from tile centroid) for readable label offset
    const midSx = (aS.x + bS.x) / 2;
    const midSy = (aS.y + bS.y) / 2;
    let nxS = -uyS;
    let nyS = uxS;
    if ((midSx - centroidS.x) * nxS + (midSy - centroidS.y) * nyS < 0) {
      nxS = -nxS;
      nyS = -nyS;
    }

    const labelOffset = compact ? 9 : 12;
    const fontSize = compact ? 9 : 10.5;

    if (steps && steps.length === 1) {
      // Single unit vector directly along the edge
      ctx.fillStyle = arrowColor;
      const ax = aS.x + dxS * 0.6;
      const ay = aS.y + dyS * 0.6;
      drawVectorArrowhead(ctx, ax, ay, uxS, uyS, compact ? 4.8 : 6);

      if (showLabels && screenLen >= (compact ? 26 : 18)) {
        drawHaloLabel(ctx, `[${steps[0]}]`, midSx + nxS * labelOffset, midSy + nyS * labelOffset, fontSize, arrowColor);
      }
    } else if (steps && steps.length >= 2 && steps.length <= 8) {
      const allSame = steps.every((d) => d === steps[0]);

      if (allSame) {
        // Collinear multi-step vector (e.g. [0, 0]): draw unit ticks + arrowheads along edge
        let curW = { x: aW.x, y: aW.y };
        ctx.fillStyle = chainColor;
        ctx.strokeStyle = chainColor;
        ctx.lineWidth = compact ? 1.2 : 1.6;
        for (let sIdx = 0; sIdx < steps.length; sIdx++) {
          const sv = stepWorldVec(steps[sIdx]);
          const nextW = { x: curW.x + sv.x, y: curW.y + sv.y };
          const p0 = camera.worldToScreen(curW);
          const p1 = camera.worldToScreen(nextW);
          const sdx = p1.x - p0.x;
          const sdy = p1.y - p0.y;
          const sl = Math.hypot(sdx, sdy);
          if (sl > 10) {
            drawVectorArrowhead(ctx, p0.x + sdx * 0.62, p0.y + sdy * 0.62, sdx / sl, sdy / sl, compact ? 4.2 : 5.2);
          }
          if (sIdx < steps.length - 1) {
            ctx.beginPath();
            ctx.arc(p1.x, p1.y, compact ? 2 : 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
          curW = nextW;
        }
        if (showLabels && screenLen >= (compact ? 34 : 24)) {
          drawHaloLabel(
            ctx,
            `[${steps.join(',')}]`,
            midSx + nxS * labelOffset,
            midSy + nyS * labelOffset,
            fontSize,
            arrowColor
          );
        }
      } else {
        // Non-collinear multi-vector edge: sort steps by signed angle relative to edge so chain forms a clean arch
        const edgeAng = Math.atan2(bW.y - aW.y, bW.x - aW.x);
        const ordered = steps
          .map((d) => {
            const sv = stepWorldVec(d);
            let rel = Math.atan2(sv.y, sv.x) - edgeAng;
            while (rel > Math.PI) rel -= Math.PI * 2;
            while (rel <= -Math.PI) rel += Math.PI * 2;
            return { d, sv, rel };
          })
          .sort((x, y) => y.rel - x.rel);

        if (showStepBreakdown) {
          let curW = { x: aW.x, y: aW.y };
          for (let sIdx = 0; sIdx < ordered.length; sIdx++) {
            const { d, sv } = ordered[sIdx];
            const nextW =
              sIdx === ordered.length - 1
                ? { x: bW.x, y: bW.y }
                : { x: curW.x + sv.x, y: curW.y + sv.y };
            const p0 = camera.worldToScreen(curW);
            const p1 = camera.worldToScreen(nextW);
            const sdx = p1.x - p0.x;
            const sdy = p1.y - p0.y;
            const sl = Math.hypot(sdx, sdy);

            ctx.save();
            ctx.strokeStyle = chainColor;
            ctx.lineWidth = compact ? 1.2 : 1.6;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            ctx.setLineDash([]);
            ctx.fillStyle = chainColor;
            if (sl > 11) {
              drawVectorArrowhead(ctx, p0.x + sdx * 0.62, p0.y + sdy * 0.62, sdx / sl, sdy / sl, compact ? 4 : 5);
            }
            if (sIdx < ordered.length - 1) {
              ctx.beginPath();
              ctx.arc(p1.x, p1.y, compact ? 2 : 2.6, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();

            // Individual step index label on spacious single-tile views
            if (showLabels && !compact && sl >= 34) {
              const smx = (p0.x + p1.x) / 2;
              const smy = (p0.y + p1.y) / 2;
              let snx = -sdy / sl;
              let sny = sdx / sl;
              if ((smx - midSx) * snx + (smy - midSy) * sny < 0) {
                snx = -snx;
                sny = -sny;
              }
              drawHaloLabel(ctx, String(d), smx + snx * 9, smy + sny * 9, 9.5, chainColor);
            }

            curW = nextW;
          }
        } else {
          ctx.fillStyle = arrowColor;
          drawVectorArrowhead(ctx, aS.x + dxS * 0.6, aS.y + dyS * 0.6, uxS, uyS, compact ? 4.5 : 5.5);
        }

        if (showLabels && screenLen >= (compact ? 36 : 26)) {
          // Place combined vector sum slightly inside edge so it doesn't collide with step labels
          const sumSign = showStepBreakdown && !compact ? -1 : 1;
          drawHaloLabel(
            ctx,
            `[${ordered.map((o) => o.d).join(',')}]`,
            midSx + nxS * labelOffset * sumSign,
            midSy + nyS * labelOffset * sumSign,
            fontSize,
            arrowColor
          );
        }
      }
    } else {
      // Fractional or very long vector: draw edge arrow + reduced coordinate label
      ctx.fillStyle = arrowColor;
      drawVectorArrowhead(ctx, aS.x + dxS * 0.6, aS.y + dyS * 0.6, uxS, uyS, compact ? 4.8 : 6);
      if (showLabels && screenLen >= (compact ? 42 : 28)) {
        const lbl = formatCycPoint(delta, n, 'reduced');
        drawHaloLabel(ctx, lbl, midSx + nxS * labelOffset, midSy + nyS * labelOffset, fontSize, arrowColor);
      }
    }
  }

  ctx.restore();
}

/**
 * Render a crisp miniature Canvas thumbnail for a base tile inside gallery lists.
 */
export function renderTileThumbnail(canvas, tile, n, size = 44) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const verts = (tile.vertices || []).map((v) => cycToCartesian(v, n));
  if (!verts.length) return;

  const fitPts = verts.slice();
  if (tile.tree && tile.tree.center) {
    fitPts.push(cycToCartesian(tile.tree.center, n));
  }
  if (tile.paths && tile.paths.length > 0) {
    for (const pathObj of tile.paths) {
      for (const cp of pathObj.points || []) {
        fitPts.push(cycToCartesian(cp, n));
      }
    }
  }

  const cam = new CanvasCamera();
  cam.width = size;
  cam.height = size;
  cam.fitPoints(fitPts, 0.16);

  drawTileShapeCanvas(ctx, verts, cam, {
    fill: tile.color || '#DBEAFE',
    stroke: '#334155',
    lineWidth: 1.2,
    showOrientationMark: !!tile.showOrientationMark,
  });

  // Mini tree preview if tile has ports
  if (tile.tree && tile.tree.ports && tile.tree.ports.length > 0) {
    const c = cycToCartesian(tile.tree.center, n);
    const cs = cam.worldToScreen(c);
    ctx.strokeStyle = '#047857';
    ctx.lineWidth = 1.1;
    for (const port of tile.tree.ports) {
      let pt;
      if (port.type === 'vertex') {
        pt = verts[port.index % verts.length];
      } else {
        const a = verts[port.index % verts.length];
        const b = verts[(port.index + 1) % verts.length];
        const t = typeof port.t === 'number' && Number.isFinite(port.t) ? Math.max(0.001, Math.min(0.999, port.t)) : 0.5;
        pt = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      if (!pt) continue;
      const ps = cam.worldToScreen(pt);
      ctx.beginPath();
      ctx.moveTo(cs.x, cs.y);
      ctx.lineTo(ps.x, ps.y);
      ctx.stroke();
    }
  }

  // Mini directed path preview if tile has paths
  if (tile.paths && tile.paths.length > 0) {
    ctx.strokeStyle = '#6D28D9';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const pathObj of tile.paths) {
      const pts = (pathObj.points || []).map((cp) => cam.worldToScreen(cycToCartesian(cp, n)));
      if (pts.length === 1) {
        ctx.fillStyle = '#6D28D9';
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (pts.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
      }
    }
  }
}
