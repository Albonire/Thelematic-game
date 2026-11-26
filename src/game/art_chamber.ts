// ───────────────────────────────────────────────────────────────
//  HADES.NET · Generador pictórico de terrenos orgánicos
//  Pinta cualquier ChamberShape (claros, puentes, nichos y abismos)
//  con correspondencia exacta 1:1 a la SDF de colisión, extrusión
//  vertical 3D de acantilados/casco, detalles arquitectónicos de
//  puentes, sellos tallados y contrafuertes en las puertas.
// ───────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import { K, OX, OY, WORLD, MAP_W, MAP_H, px, py } from './config';
import type { Biome } from './art_env';
import { floorPlanks, floorStone, floorGrass, carvedCircle } from './art_env';
import type { ChamberShape, BridgeDef } from './chambers';
import { signedDistanceToChamber, chamberNormal } from './chambers';
import { INK, rngf, mkCanvas, reg, lgrad, poly, fillStroke, hexToRgba, parseHex } from './artutil';

/** Dibuja los tablones transversales, bordillos y postes de un puente orgánico en espacio mundo. */
function drawBridgeDetails(ctx: CanvasRenderingContext2D, br: BridgeDef, b: Biome, r: () => number) {
  const dx = br.x1 - br.x0;
  const dy = br.y1 - br.y0;
  const len = Math.hypot(dx, dy) || 1;
  const tx = dx / len;
  const ty = dy / len;
  const nx = -ty;
  const ny = tx;
  const hw = br.halfW;

  ctx.save();
  if (br.style === 'plank') {
    // Pasarela de tablones húmedos transversales con remaches y barandas
    const step = 22;
    const n = Math.floor(len / step);
    for (let i = 0; i <= n; i++) {
      const dist = (i / Math.max(1, n)) * len;
      const cx = br.x0 + tx * dist;
      const cy = br.y0 + ty * dist;
      const pw = hw - 6 + (r() - 0.5) * 6;
      const xA = cx - nx * pw;
      const yA = cy - ny * pw;
      const xB = cx + nx * pw;
      const yB = cy + ny * pw;
      // Sombra de junta entre tablones
      ctx.strokeStyle = 'rgba(3,7,9,0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(xA, yA);
      ctx.lineTo(xB, yB);
      ctx.stroke();
      // Filo húmedo iluminado
      ctx.strokeStyle = 'rgba(135,230,218,0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(xA + tx * 2, yA + ty * 2);
      ctx.lineTo(xB + tx * 2, yB + ty * 2);
      ctx.stroke();
      // Remaches metálicos en ambos extremos del tablón
      for (const side of [-1, 1]) {
        const rx = cx + nx * side * (pw - 5) + tx * 8;
        const ry = cy + ny * side * (pw - 5) + ty * 8;
        ctx.fillStyle = '#070b0d';
        ctx.beginPath();
        ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#86a2a6';
        ctx.beginPath();
        ctx.arc(rx - 0.5, ry - 0.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Largueros laterales de madera con abrazaderas de hierro
    for (const side of [-1, 1]) {
      const off = side * (hw - 8);
      ctx.strokeStyle = '#04080a';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(br.x0 + nx * off, br.y0 + ny * off);
      ctx.lineTo(br.x1 + nx * off, br.y1 + ny * off);
      ctx.stroke();
      ctx.strokeStyle = '#2d4b4e';
      ctx.lineWidth = 5.4;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(150,235,222,0.26)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  } else if (br.style === 'stone') {
    // Puente de piedra labrada con adoquines transversales, bordillos cincelados y rombos rúnicos
    const step = 28;
    const n = Math.floor(len / step);
    for (let i = 0; i <= n; i++) {
      const dist = (i / Math.max(1, n)) * len;
      const cx = br.x0 + tx * dist;
      const cy = br.y0 + ty * dist;
      const pw = hw - 8;
      ctx.strokeStyle = 'rgba(5,5,12,0.78)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(cx - nx * pw, cy - ny * pw);
      ctx.lineTo(cx + nx * pw, cy + ny * pw);
      ctx.stroke();
      ctx.strokeStyle = hexToRgba(b.rimHex, 0.2);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - nx * (pw - 4) + tx * 2, cy - ny * (pw - 4) + ty * 2);
      ctx.lineTo(cx + nx * (pw - 4) + tx * 2, cy + ny * (pw - 4) + ty * 2);
      ctx.stroke();
      // Placa rúnica en rombo cada dos adoquines
      if (i > 0 && i < n && i % 2 === 0) {
        ctx.strokeStyle = hexToRgba(b.magicHex, 0.34);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + tx * 7, cy + ty * 7);
        ctx.lineTo(cx + nx * 6, cy + ny * 6);
        ctx.lineTo(cx - tx * 7, cy - ty * 7);
        ctx.lineTo(cx - nx * 6, cy - ny * 6);
        ctx.closePath();
        ctx.stroke();
      }
    }
    // Bordillos de piedra tallada a ambos lados + guía rúnica central tenue
    for (const side of [-1, 1]) {
      const off = side * (hw - 9);
      ctx.strokeStyle = '#05050c';
      ctx.lineWidth = 15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(br.x0 + nx * off, br.y0 + ny * off);
      ctx.lineTo(br.x1 + nx * off, br.y1 + ny * off);
      ctx.stroke();
      ctx.strokeStyle = b.id === 'erebus' ? '#3d3b62' : '#575044';
      ctx.lineWidth = 7.6;
      ctx.stroke();
      ctx.strokeStyle = hexToRgba(b.rimHex, 0.34);
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
    // Línea rúnica central discreta
    ctx.strokeStyle = hexToRgba(b.magicHex, 0.24);
    ctx.lineWidth = 2.2;
    ctx.setLineDash([12, 16]);
    ctx.beginPath();
    ctx.moveTo(br.x0, br.y0);
    ctx.lineTo(br.x1, br.y1);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // Calzada terrosa / empedrada (Campos de Lamento)
    ctx.lineCap = 'round';
    for (const [w, col] of [
      [hw * 1.12, 'rgba(18,14,10,0.52)'],
      [hw * 0.86, '#4c3e2c'],
      [hw * 0.54, '#5e4e38'],
    ] as [number, string][]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(br.x0, br.y0);
      ctx.lineTo(br.x1, br.y1);
      ctx.stroke();
    }
    // Losas incrustadas a lo largo de la calzada con bisel superior
    const n = Math.max(3, Math.floor(len / 40));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const cx = br.x0 + dx * t + (r() - 0.5) * 14;
      const cy = br.y0 + dy * t + (r() - 0.5) * 14;
      const rx = 14 + r() * 8;
      const ry = 9 + r() * 6;
      const ang = Math.atan2(dy, dx);
      ctx.fillStyle = '#58534a';
      ctx.strokeStyle = '#12100d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220,210,192,0.22)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(cx - 1.5, cy - 1.5, rx * 0.72, ry * 0.65, ang, Math.PI, Math.PI * 1.9);
      ctx.stroke();
    }
  }

  // Postes / bolardos de piedra o bronce en los extremos y centro del puente
  const posts = Math.max(2, Math.round(len / 110));
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    for (const side of [-1, 1]) {
      const px0 = br.x0 + dx * t + nx * side * (hw - 8);
      const py0 = br.y0 + dy * t + ny * side * (hw - 8);
      ctx.fillStyle = 'rgba(2,3,7,0.68)';
      ctx.beginPath();
      ctx.ellipse(px0 + 4, py0 + 5, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = br.style === 'plank' ? '#2e4e50' : b.id === 'erebus' ? '#4a4772' : '#635c4f';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(px0, py0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Remate de bronce/oro cincelado en la cabeza del bolardo
      ctx.strokeStyle = br.style === 'plank' ? '#92b6b8' : '#d6b668';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px0, py0, 4.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = hexToRgba(b.rimHex, 0.45);
      ctx.beginPath();
      ctx.arc(px0 - 2.2, py0 - 2.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Pinta un pequeño muro-contrafuerte esculpido detrás de cada puerta de salida para integrarla al acantilado. */
function drawDoorButtress(ctx: CanvasRenderingContext2D, wx: number, wy: number, side: 'E' | 'W', b: Biome) {
  const sx = px(wx, wy);
  const sy = py(wx, wy);
  const span = 148 * K;
  const dirX = side === 'E' ? 1 : -1;
  const dx = dirX * span;
  const dy = span * 0.5;
  const h = 195;

  const x0 = sx - dx;
  const y0 = sy - dy;
  const x1 = sx + dx;
  const y1 = sy + dy;

  ctx.save();
  // Silueta esculpida con almenas / perfil natural irregular
  ctx.beginPath();
  ctx.moveTo(x0, y0 + 8);
  ctx.lineTo(x0, y0 - h * 0.72);
  ctx.quadraticCurveTo(sx - dx * 0.45, sy - dy * 0.45 - h * 1.02, sx, sy - h * 1.08);
  ctx.quadraticCurveTo(sx + dx * 0.45, sy + dy * 0.45 - h * 1.02, x1, y1 - h * 0.68);
  ctx.lineTo(x1, y1 + 8);
  ctx.closePath();

  const topCol = b.id === 'erebus' ? '#2f2d52' : b.id === 'oceanus' ? '#1d3e44' : '#3d3832';
  const botCol = b.id === 'erebus' ? '#0d0d1a' : b.id === 'oceanus' ? '#071519' : '#161411';
  fillStroke(
    ctx,
    lgrad(ctx, sx, sy - h, sx, sy + 20, [
      [0, topCol],
      [0.58, botCol],
      [1, '#030408'],
    ]),
    INK,
    3.8,
  );

  // Hiladas de sillares, juntas de mortero y biseles recortados dentro del contrafuerte
  ctx.save();
  ctx.clip();
  for (let row = 0; row < 6; row++) {
    const lift = 22 + row * 31;
    // Junta isométrica paralela a la base del muro
    ctx.strokeStyle = 'rgba(2,3,8,0.68)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - lift);
    ctx.lineTo(x1, y1 - lift);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(b.rimHex, 0.14);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - lift + 2);
    ctx.lineTo(x1, y1 - lift + 2);
    ctx.stroke();
    // Juntas verticales alternadas de mampostería
    const cols = 5;
    for (let c = 1; c < cols; c++) {
      const f = (c + (row % 2 === 0 ? 0.25 : -0.15)) / cols;
      const jx = x0 + (x1 - x0) * f;
      const jy = y0 + (y1 - y0) * f;
      ctx.strokeStyle = 'rgba(2,3,8,0.58)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(jx, jy - lift);
      ctx.lineTo(jx, jy - lift - 31);
      ctx.stroke();
    }
  }
  // Pilares contrafuertes laterales en relieve
  for (const frac of [0.1, 0.9]) {
    const bx = x0 + (x1 - x0) * frac;
    const by = y0 + (y1 - y0) * frac;
    ctx.fillStyle = 'rgba(2,3,8,0.34)';
    ctx.fillRect(bx - 12, by - h * 0.85, 24, h * 0.9);
    ctx.strokeStyle = hexToRgba(b.rimHex, 0.18);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by - h * 0.82);
    ctx.lineTo(bx - 12, by);
    ctx.stroke();
  }
  ctx.restore();

  // Filo superior iluminado con luz lunar / abisal
  ctx.strokeStyle = hexToRgba(b.rimHex, 0.38);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x0 + dirX * 6, y0 - h * 0.72);
  ctx.quadraticCurveTo(sx - dx * 0.45, sy - dy * 0.45 - h * 1.02, sx, sy - h * 1.08);
  ctx.quadraticCurveTo(sx + dx * 0.45, sy + dy * 0.45 - h * 1.02, x1 - dirX * 6, y1 - h * 0.68);
  ctx.stroke();

  // Sombra de contacto y musgo en la base del muro
  ctx.strokeStyle = 'rgba(2,3,6,0.88)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x0, y0 + 2);
  ctx.lineTo(x1, y1 + 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Construye (y almacena en caché) la textura completa del suelo y acantilados
 * 3D extruidos de una cámara orgánica específica.
 */
export function drawChamberTerrain(scene: Phaser.Scene, b: Biome, chamber: ChamberShape): string {
  const texKey = `chamber_floor_${chamber.id}`;
  if (scene.textures.exists(texKey)) return texKey;

  const r = rngf(chamber.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17) >>> 0);

  // ── 1. Rasterizar SDF exacta en cuadrícula compacta (370 × 370 ≈ 4 u. mundo/px) ──
  const GRID = 370;
  const cell = WORLD / GRID;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = GRID;
  maskCanvas.height = GRID;
  const maskCtx = maskCanvas.getContext('2d')!;
  const maskImg = maskCtx.createImageData(GRID, GRID);

  const rimCanvas = document.createElement('canvas');
  rimCanvas.width = GRID;
  rimCanvas.height = GRID;
  const rimCtx = rimCanvas.getContext('2d')!;
  const rimImg = rimCtx.createImageData(GRID, GRID);

  const [rimR, rimG, rimB] = parseHex(b.rimHex);
  const cliffSamples: { x: number; y: number; light: boolean }[] = [];

  for (let gy = 0; gy < GRID; gy++) {
    const wy = (gy + 0.5) * cell;
    for (let gx = 0; gx < GRID; gx++) {
      const wx = (gx + 0.5) * cell;
      const d = signedDistanceToChamber(wx, wy, chamber);
      const idx = (gy * GRID + gx) * 4;

      // Máscara interior con antialiasing suave (exactamente d <= 0)
      const alpha = Math.max(0, Math.min(1, -d / 5.5 + 0.5));
      if (alpha > 0.004) {
        maskImg.data[idx] = 255;
        maskImg.data[idx + 1] = 255;
        maskImg.data[idx + 2] = 255;
        maskImg.data[idx + 3] = Math.round(alpha * 255);
      }

      // Borde en tinta fuerte + bisel iluminado arriba-izquierda + AO interior orgánico
      if (d <= 2.5 && d >= -84) {
        const inside = -d;
        if (inside < 7.5) {
          // Contorno de tinta oscuro en el labio del acantilado / abismo
          const inkA = Math.max(0, Math.min(1, (1 - Math.abs(inside - 2.2) / 5.5) * alpha));
          rimImg.data[idx] = 5;
          rimImg.data[idx + 1] = 6;
          rimImg.data[idx + 2] = 12;
          rimImg.data[idx + 3] = Math.round(inkA * 242);
        } else if (inside < 15.5) {
          // Bisel superior iluminado en bordes que miran a la luz clave (arriba-izquierda)
          const n = chamberNormal(wx, wy, chamber);
          const lit = Math.max(0, (-n.x - n.y) * 0.72);
          if (lit > 0.12) {
            const hlA = lit * (1 - Math.abs(inside - 11.2) / 4.4) * 0.44;
            rimImg.data[idx] = rimR;
            rimImg.data[idx + 1] = rimG;
            rimImg.data[idx + 2] = rimB;
            rimImg.data[idx + 3] = Math.round(hlA * 255);
          } else {
            const aoA = (1 - inside / 84) * 0.48;
            rimImg.data[idx] = 4;
            rimImg.data[idx + 1] = 5;
            rimImg.data[idx + 2] = 11;
            rimImg.data[idx + 3] = Math.round(aoA * 255);
          }
        } else {
          // Oclusión ambiental suave que se difumina hacia el interior del claro
          const t = 1 - (inside - 15.5) / 68.5;
          const aoA = t * t * 0.44;
          rimImg.data[idx] = 4;
          rimImg.data[idx + 1] = 5;
          rimImg.data[idx + 2] = 11;
          rimImg.data[idx + 3] = Math.round(aoA * 255);
        }

        // Muestrear aristas frontales (caras visibles del acantilado en isométrico) para añadir grietas/costillas
        if ((gx + gy) % 6 === 0 && Math.abs(d) < 3.2) {
          const n = chamberNormal(wx, wy, chamber);
          if (n.x + n.y > 0.25) {
            cliffSamples.push({ x: wx, y: wy, light: n.y > n.x });
          }
        }
      }
    }
  }
  maskCtx.putImageData(maskImg, 0, 0);
  rimCtx.putImageData(rimImg, 0, 0);

  // ── 2. Proyectar la máscara orgánica a espacio isométrico (MAP_W × MAP_H) ──
  const isoMask = document.createElement('canvas');
  isoMask.width = MAP_W;
  isoMask.height = MAP_H;
  const isoMaskCtx = isoMask.getContext('2d')!;
  isoMaskCtx.setTransform(K, K / 2, -K, K / 2, OX, OY);
  isoMaskCtx.drawImage(maskCanvas, 0, 0, WORLD, WORLD);
  isoMaskCtx.setTransform(1, 0, 0, 1, 0, 0);

  // Crear versiones tintadas de la silueta para extrusión rápida del acantilado 3D
  const makeSilhouette = (color: string) => {
    const sc = document.createElement('canvas');
    sc.width = MAP_W;
    sc.height = MAP_H;
    const sctx = sc.getContext('2d')!;
    sctx.drawImage(isoMask, 0, 0);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = color;
    sctx.fillRect(0, 0, MAP_W, MAP_H);
    return sc;
  };

  const cliffDeep = makeSilhouette('#030408');
  const cliffMid = makeSilhouette(b.edge[1]);
  const cliffTop = makeSilhouette(b.edge[0]);

  // ── 3. Pintar la superficie pictórica del bioma + puentes + sellos en espacio mundo ──
  const worldFloor = document.createElement('canvas');
  worldFloor.width = WORLD;
  worldFloor.height = WORLD;
  const wfCtx = worldFloor.getContext('2d')!;
  if (b.floor === 'planks') floorPlanks(wfCtx, r, WORLD, true);
  else if (b.floor === 'stone') floorStone(wfCtx, r, WORLD, true);
  else floorGrass(wfCtx, r, WORLD, true);

  // Sellos rituales centrados en los claros de esta cámara específica
  for (const s of chamber.seals) {
    if (b.floor === 'planks') {
      carvedCircle(wfCtx, s.x, s.y, s.r, 'rgba(2,7,9,0.88)', 'rgba(130,215,200,0.34)', s.big, 'rgba(218,186,104,0.22)');
    } else if (b.floor === 'stone') {
      carvedCircle(wfCtx, s.x, s.y, s.r, 'rgba(4,4,10,0.9)', 'rgba(186,166,245,0.34)', s.big, 'rgba(226,193,118,0.2)');
    } else {
      wfCtx.beginPath();
      wfCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      wfCtx.lineWidth = s.big ? 28 : 18;
      wfCtx.strokeStyle = 'rgba(54,43,31,0.78)';
      wfCtx.stroke();
      carvedCircle(wfCtx, s.x, s.y, s.r, 'rgba(16,13,10,0.72)', 'rgba(218,200,175,0.22)', s.big, 'rgba(227,136,170,0.18)');
    }
  }

  // Detalles arquitectónicos sobre los puentes (tablones, bordillos, postes)
  for (const br of chamber.bridges) {
    drawBridgeDetails(wfCtx, br, b, r);
  }

  // ── 4. Componer el lienzo final isométrico (MAP_W × MAP_H) ──
  const { c, ctx } = mkCanvas(MAP_W, MAP_H);

  // 4a. Sombra abisal proyectada profundamente debajo de las islas y puentes
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.drawImage(cliffDeep, 0, 74);
  ctx.globalAlpha = 0.5;
  ctx.drawImage(cliffDeep, -6, 84);
  ctx.drawImage(cliffDeep, 6, 84);
  ctx.restore();

  // 4b. Extrusión vertical 3D del espesor del acantilado / casco de barco / talud de tierra
  const th = b.floor === 'grass' ? 54 : 62;
  for (let dy = th; dy >= 2; dy -= 3) {
    const frac = dy / th; // 1 abajo -> 0 arriba
    const layer = frac > 0.62 ? cliffDeep : frac > 0.26 ? cliffMid : cliffTop;
    ctx.drawImage(layer, 0, dy);
  }

  // 4c. Grietas verticales, estratos de roca, costillas de casco y musgo colgante sobre acantilados visibles
  ctx.save();
  for (const s of cliffSamples) {
    const sx = px(s.x, s.y);
    const sy = py(s.x, s.y);
    // Comprobar que justo debajo (hacia el abismo) realmente hay acantilado expuesto
    if (signedDistanceToChamber(s.x + 14, s.y + 14, chamber) < -4) continue;
    const drop = th * (0.72 + r() * 0.28);
    ctx.strokeStyle = b.floor === 'grass' ? 'rgba(18,14,10,0.86)' : 'rgba(3,4,8,0.78)';
    ctx.lineWidth = b.floor === 'grass' ? 2.2 : 2.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy + 2);
    ctx.lineTo(sx + (b.floor === 'grass' ? (r() - 0.5) * 6 : (r() - 0.5) * 3), sy + drop);
    ctx.stroke();
    // Estrato horizontal rocoso / bisel de cornisa
    if (r() < 0.45) {
      const midY = sy + drop * (0.34 + r() * 0.25);
      ctx.strokeStyle = 'rgba(2,3,8,0.52)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(sx - 9, midY);
      ctx.lineTo(sx + 9, midY + 3);
      ctx.stroke();
    }
    if (s.light && b.floor !== 'grass') {
      ctx.strokeStyle = hexToRgba(b.rimHex, 0.22);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(sx + 2.2, sy + 4);
      ctx.lineTo(sx + 2.2, sy + th * 0.58);
      ctx.stroke();
    }
    // Pequeños mechones de musgo / raíces en el borde superior del talud
    if (r() < 0.28) {
      ctx.fillStyle = b.floor === 'planks' ? 'rgba(42,96,82,0.58)' : b.floor === 'stone' ? 'rgba(54,84,66,0.55)' : 'rgba(64,86,48,0.65)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 4, 5 + r() * 4, 2.5 + r() * 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4d. Proyectar el suelo pictórico del bioma recortado exactamente por isoMask
  const surfaceCanvas = document.createElement('canvas');
  surfaceCanvas.width = MAP_W;
  surfaceCanvas.height = MAP_H;
  const surfCtx = surfaceCanvas.getContext('2d')!;
  surfCtx.setTransform(K, K / 2, -K, K / 2, OX, OY);
  surfCtx.drawImage(worldFloor, 0, 0);
  surfCtx.drawImage(rimCanvas, 0, 0, WORLD, WORLD);
  surfCtx.setTransform(1, 0, 0, 1, 0, 0);
  surfCtx.globalCompositeOperation = 'destination-in';
  surfCtx.drawImage(isoMask, 0, 0);
  ctx.drawImage(surfaceCanvas, 0, 0);

  // 4e. Contrafuertes arquitectónicos detrás de las puertas E y W en el borde norte
  drawDoorButtress(ctx, chamber.doors.E.x, chamber.doors.E.y, 'E', b);
  drawDoorButtress(ctx, chamber.doors.W.x, chamber.doors.W.y, 'W', b);

  // 4f. Sutiles rocas o costillas de casco en el borde de los abismos interiores
  for (const ch of chamber.chasms) {
    const cx = px(ch.cx, ch.cy);
    const cy = py(ch.cx, ch.cy);
    const rx = ch.rx * K * 1.1;
    const ry = ch.ry * K * 0.55;
    ctx.save();
    poly(ctx, [
      [cx - rx * 0.7, cy - ry * 0.2],
      [cx, cy - ry * 0.75],
      [cx + rx * 0.7, cy - ry * 0.2],
      [cx, cy + ry * 0.75],
    ]);
    ctx.restore();
    // Bruma abisal oscura saliendo del fondo del pozo
    const g = ctx.createRadialGradient(cx, cy + 12, 8, cx, cy + 12, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(2,3,8,0.72)');
    g.addColorStop(0.65, hexToRgba(b.rimHex, 0.08));
    g.addColorStop(1, 'rgba(2,3,8,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  reg(scene, texKey, c);
  return texKey;
}
