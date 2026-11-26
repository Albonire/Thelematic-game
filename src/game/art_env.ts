// ───────────────────────────────────────────────────────────────
//  Arte procedural del entorno — Fantasía oscura pictórica
//  Erebo (bosque de piedra y luna) · Océano (cubierta abisal) ·
//  Campos de Lamento (pradera brumosa y tumbas).
//  Luz clave isométrica unificada (arriba-izquierda), sombras
//  proyectadas 2:1, neblina atmosférica y bordes de tinta fuerte.
// ───────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import { K, OX, OY, WORLD, MAP_W, MAP_H, WALL_H } from './config';
import {
  INK,
  rngf,
  mkCanvas,
  reg,
  fillStroke,
  lgrad,
  rgrad,
  ell,
  poly,
  hexToRgba,
  isoShadow,
  painterlyGrain,
  inkHatch,
  rimStroke,
  drawLeafCluster,
  drawFlame,
} from './artutil';

export type BiomeId = 'erebus' | 'oceanus' | 'fields';

export interface Biome {
  id: BiomeId;
  name: string;
  floor: 'stone' | 'planks' | 'grass';
  wall: 'forest' | 'hull' | 'fence';
  ambient: 'motes' | 'foam' | 'petals';
  /** color de la magia/puertas del bioma */
  magic: number;
  magicHex: string;
  /** perfil atmosférico de neblina, antorchas y luz ambiental */
  fogTint: number;
  fogAlpha: number;
  torchTint: number;
  rimHex: string;
  entityTint: number;
  darknessAlpha: number;
  sky: [string, string, string];
  edge: [string, string];
  door: { frame: [string, string, string]; veil: string; skull: string };
}

export const BIOMES: Record<BiomeId, Biome> = {
  erebus: {
    id: 'erebus',
    name: 'Erebo',
    floor: 'stone',
    wall: 'forest',
    ambient: 'motes',
    magic: 0xa47cff,
    magicHex: '#a47cff',
    fogTint: 0x5c4f8a,
    fogAlpha: 0.22,
    torchTint: 0xffa64a,
    rimHex: '#b8b0e8',
    entityTint: 0xeeeaf9,
    darknessAlpha: 0.34,
    sky: ['#03040a', '#0a0c1d', '#050612'],
    edge: ['#2a283f', '#0a0a14'],
    door: { frame: ['#4d4868', '#29263a', '#161422'], veil: 'rgba(155,118,255,', skull: '#ddd6eb' },
  },
  oceanus: {
    id: 'oceanus',
    name: 'Océano',
    floor: 'planks',
    wall: 'hull',
    ambient: 'foam',
    magic: 0x3ce6ab,
    magicHex: '#3ce6ab',
    fogTint: 0x246b6c,
    fogAlpha: 0.24,
    torchTint: 0x5ce8b8,
    rimHex: '#8ce0d2',
    entityTint: 0xe6f7f4,
    darknessAlpha: 0.36,
    sky: ['#010508', '#051217', '#020608'],
    edge: ['#28413e', '#091212'],
    door: { frame: ['#3f5d60', '#1d3438', '#0f1f24'], veil: 'rgba(68,238,176,', skull: '#d8f0e4' },
  },
  fields: {
    id: 'fields',
    name: 'Campos de Lamento',
    floor: 'grass',
    wall: 'fence',
    ambient: 'petals',
    magic: 0xe388aa,
    magicHex: '#e388aa',
    fogTint: 0x6f6c7a,
    fogAlpha: 0.26,
    torchTint: 0xff9a42,
    rimHex: '#d8d0c4',
    entityTint: 0xf4f0ea,
    darknessAlpha: 0.34,
    sky: ['#0c0d14', '#1d1e27', '#101118'],
    edge: ['#3b382d', '#11100d'],
    door: { frame: ['#5c5649', '#343028', '#1d1a15'], veil: 'rgba(232,146,184,', skull: '#e8e0cf' },
  },
};

export const ORIGINS: Record<string, [number, number]> = {};
export const DOOR_U = 176;
export const DOOR_V = 254;
export const DOOR_W = Math.ceil(DOOR_U * K);
export const DOOR_H = DOOR_V + Math.ceil((DOOR_U * K) / 2);

// ═════════════ Texturas de atmósfera, neblina y focos de luz ═════════════
export function drawAtmosphere(scene: Phaser.Scene) {
  // Banda de neblina pictórica suave (se desplaza en parallax sobre la arena)
  {
    const W = 1280,
      H = 380;
    const { c, ctx } = mkCanvas(W, H);
    const r = rngf(901);
    for (let i = 0; i < 42; i++) {
      const x = r() * W;
      const y = 70 + r() * (H - 140);
      const rx = 120 + r() * 240;
      const ry = 34 + r() * 68;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = rgrad(ctx, 0, 0, 0, rx, [
        [0, `rgba(225,232,245,${0.08 + r() * 0.11})`],
        [0.55, `rgba(200,210,230,${0.03 + r() * 0.05})`],
        [1, 'rgba(200,210,230,0)'],
      ]);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Suavizado horizontal en bordes para bucle continuo
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = lgrad(ctx, 0, 0, W, 0, [
      [0, 'rgba(255,255,255,0)'],
      [0.14, 'rgba(255,255,255,1)'],
      [0.86, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    reg(scene, 'mist_band', c);
  }

  // Pozo de luz isométrico 2:1 para reflejos cálidos de antorchas y magia en el suelo
  {
    const W = 256,
      H = 128;
    const { c, ctx } = mkCanvas(W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(1, 0.5);
    ctx.fillStyle = rgrad(ctx, 0, 0, 4, 124, [
      [0, 'rgba(255,252,240,0.92)'],
      [0.24, 'rgba(255,244,220,0.48)'],
      [0.58, 'rgba(255,235,205,0.14)'],
      [1, 'rgba(255,230,190,0)'],
    ]);
    ctx.beginPath();
    ctx.arc(0, 0, 124, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    reg(scene, 'light_pool', c);
  }

  // Halo dramático de penumbra alrededor de la sala (deja respirar el centro y oscurece esquinas)
  {
    const W = MAP_W,
      H = MAP_H;
    const { c, ctx } = mkCanvas(W, H);
    ctx.fillStyle = rgrad(ctx, OX, OY + 350, 220, 920, [
      [0, 'rgba(2,3,7,0.02)'],
      [0.48, 'rgba(3,4,9,0.22)'],
      [0.78, 'rgba(2,3,7,0.58)'],
      [1, 'rgba(1,2,4,0.86)'],
    ]);
    ctx.fillRect(0, 0, W, H);
    reg(scene, 'dark_shroud', c);
  }
}

// ═════════════ Fondo ═════════════
export function drawBackground(scene: Phaser.Scene, b: Biome) {
  const { c, ctx } = mkCanvas(MAP_W, MAP_H);
  const r = rngf(b.id === 'erebus' ? 3 : b.id === 'oceanus' ? 4 : 5);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, MAP_H, [
    [0, b.sky[0]],
    [0.48, b.sky[1]],
    [1, b.sky[2]],
  ]);
  ctx.fillRect(0, 0, MAP_W, MAP_H);

  // Grano atmosférico sutil en el cielo
  painterlyGrain(ctx, 0, 0, MAP_W, MAP_H, b.id === 'erebus' ? 101 : b.id === 'oceanus' ? 102 : 103, 0.045, 240, b.rimHex, '#020307');

  if (b.id === 'erebus') {
    // Luna llena velada con halo dramático y nubes rasgadas
    const mx = Math.round(MAP_W * 0.62);
    const my = 178;
    ctx.fillStyle = rgrad(ctx, mx, my, 12, 360, [
      [0, 'rgba(220,214,252,0.34)'],
      [0.28, 'rgba(145,130,215,0.14)'],
      [0.65, 'rgba(70,60,130,0.05)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.fillRect(mx - 380, my - 360, 760, 720);

    // Disco lunar con cráteres pictóricos
    ell(ctx, mx, my, 52, 52);
    fillStroke(
      ctx,
      rgrad(ctx, mx - 13, my - 14, 4, 56, [
        [0, 'rgba(244,240,255,0.82)'],
        [0.6, 'rgba(195,186,232,0.62)'],
        [1, 'rgba(120,112,168,0.42)'],
      ]),
      'rgba(225,220,255,0.32)',
      1.6,
    );
    ctx.save();
    ell(ctx, mx, my, 50, 50);
    ctx.clip();
    for (let i = 0; i < 8; i++) {
      ell(ctx, mx - 30 + r() * 62, my - 30 + r() * 62, 5 + r() * 11, 4 + r() * 9, r());
      ctx.fillStyle = 'rgba(85,78,125,0.18)';
      ctx.fill();
    }
    ctx.restore();

    // Estrellas tenues en el cenit
    for (let i = 0; i < 65; i++) {
      const x = r() * MAP_W;
      const y = r() * 380;
      ell(ctx, x, y, 0.8 + r() * 1.4, 0.8 + r() * 1.4);
      ctx.fillStyle = `rgba(215,212,248,${0.12 + r() * 0.42})`;
      ctx.fill();
    }

    // Tres planos profundos de siluetas de árboles y cipreses oscuros entre niebla lunar
    // (sin ramas brillantes ni espirales flotantes en el vacío)
    const drawDarkTreeSilhouette = (
      tx: number,
      baseY: number,
      h: number,
      w: number,
      kind: 'cypress' | 'ancient',
      col: string,
      rimAlpha: number,
    ) => {
      ctx.save();
      ctx.fillStyle = col;
      if (kind === 'cypress') {
        ctx.beginPath();
        ctx.moveTo(tx - w * 0.42, baseY);
        ctx.bezierCurveTo(
          tx - w * 0.95,
          baseY - h * 0.28,
          tx - w * 0.62,
          baseY - h * 0.72,
          tx - w * 0.08,
          baseY - h,
        );
        ctx.quadraticCurveTo(tx, baseY - h * 1.04, tx + w * 0.08, baseY - h);
        ctx.bezierCurveTo(
          tx + w * 0.62,
          baseY - h * 0.72,
          tx + w * 0.95,
          baseY - h * 0.28,
          tx + w * 0.42,
          baseY,
        );
        ctx.closePath();
        ctx.fill();
        // Irregularidades orgánicas suaves en el borde de la copa del ciprés
        for (let k = 0; k < 5; k++) {
          const frac = 0.22 + k * 0.15;
          const bw = w * (0.74 - frac * 0.48);
          ell(ctx, tx - bw * 0.52, baseY - h * frac, bw * 0.42, h * 0.08, -0.2);
          ctx.fill();
          ell(ctx, tx + bw * 0.52, baseY - h * (frac + 0.03), bw * 0.4, h * 0.075, 0.2);
          ctx.fill();
        }
      } else {
        // Silueta orgánica de árbol antiguo del inframundo: tronco ahusado + copa frondosa
        const lean = (r() - 0.5) * w * 0.36;
        const crownY = baseY - h * 0.72;
        ctx.beginPath();
        ctx.moveTo(tx - w * 0.34, baseY);
        ctx.quadraticCurveTo(tx - w * 0.18 + lean * 0.4, baseY - h * 0.38, tx - w * 0.13 + lean, crownY + h * 0.1);
        ctx.lineTo(tx + w * 0.13 + lean, crownY + h * 0.1);
        ctx.quadraticCurveTo(tx + w * 0.2 + lean * 0.4, baseY - h * 0.38, tx + w * 0.36, baseY);
        ctx.closePath();
        ctx.fill();
        // Copa en silueta de racimos oscuros superpuestos
        const cx = tx + lean;
        const lobes: [number, number, number, number][] = [
          [0, -h * 0.16, w * 0.85, h * 0.2],
          [-w * 0.62, -h * 0.05, w * 0.64, h * 0.16],
          [w * 0.64, -h * 0.04, w * 0.62, h * 0.15],
          [-w * 0.34, -h * 0.24, w * 0.58, h * 0.15],
          [w * 0.36, -h * 0.22, w * 0.56, h * 0.14],
          [0, -h * 0.3, w * 0.48, h * 0.13],
        ];
        for (const [ox, oy, rx, ry] of lobes) {
          ell(ctx, cx + ox, crownY + oy, rx, ry);
          ctx.fill();
        }
      }
      // Sutil filo lunar únicamente en el costado que mira hacia la luna
      if (rimAlpha > 0.01) {
        const dir = tx < mx ? 1 : -1;
        ctx.strokeStyle = `rgba(182,176,232,${rimAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx + dir * w * 0.14, baseY - h * 0.94);
        ctx.quadraticCurveTo(tx + dir * w * 0.48, baseY - h * 0.58, tx + dir * w * 0.36, baseY - h * 0.18);
        ctx.stroke();
      }
      ctx.restore();
    };

    const planes: { count: number; col: string; hMin: number; hMax: number; wMin: number; wMax: number; mist: string }[] = [
      { count: 44, col: 'rgba(15,14,28,0.62)', hMin: 260, hMax: 520, wMin: 28, wMax: 68, mist: 'rgba(62,56,122,0.14)' },
      { count: 32, col: 'rgba(10,9,20,0.84)', hMin: 320, hMax: 620, wMin: 36, wMax: 84, mist: 'rgba(42,38,88,0.13)' },
      { count: 22, col: 'rgba(5,5,12,0.95)', hMin: 360, hMax: 690, wMin: 44, wMax: 96, mist: 'rgba(24,22,52,0.12)' },
    ];
    for (let layer = 0; layer < planes.length; layer++) {
      const p = planes[layer];
      for (let i = 0; i < p.count; i++) {
        const x = (i / p.count) * MAP_W + (r() - 0.5) * 95;
        const h = p.hMin + r() * (p.hMax - p.hMin);
        const w = p.wMin + r() * (p.wMax - p.wMin);
        const kind = r() < 0.62 ? 'cypress' : 'ancient';
        const distMoon = Math.abs(x - mx);
        const rimAlpha = layer === 1 && distMoon < 460 ? (1 - distMoon / 460) * 0.16 : 0;
        drawDarkTreeSilhouette(x, MAP_H + 16, h, w, kind, p.col, rimAlpha);
      }
      // Neblina atmosférica suave separando cada plano de siluetas
      for (let i = 0; i < 14; i++) {
        const x = r() * MAP_W;
        const y = 300 + r() * 680;
        const rad = 180 + r() * 290;
        ctx.fillStyle = rgrad(ctx, x, y, 0, rad, [
          [0, p.mist],
          [1, 'rgba(0,0,0,0)'],
        ]);
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }
  } else if (b.id === 'oceanus') {
    // Haces de luz subacuática cayendo desde la superficie oscura
    for (let i = 0; i < 7; i++) {
      const rx0 = 180 + i * 240 + (r() - 0.5) * 90;
      const rw = 80 + r() * 120;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(rx0, 0);
      ctx.lineTo(rx0 + rw, 0);
      ctx.lineTo(rx0 + rw + 210, MAP_H);
      ctx.lineTo(rx0 + 130, MAP_H);
      ctx.closePath();
      ctx.fillStyle = lgrad(ctx, rx0, 0, rx0 + 180, MAP_H, [
        [0, 'rgba(65,195,180,0.09)'],
        [0.5, 'rgba(30,115,120,0.04)'],
        [1, 'rgba(0,0,0,0)'],
      ]);
      ctx.fill();
      ctx.restore();
    }
    // Costillas de naufragio lejano en el abismo
    for (let i = 0; i < 12; i++) {
      const x = 100 + i * 155;
      ctx.strokeStyle = 'rgba(8,22,26,0.75)';
      ctx.lineWidth = 14 + r() * 10;
      ctx.beginPath();
      ctx.moveTo(x, MAP_H);
      ctx.quadraticCurveTo(x - 40, MAP_H - 280, x + 55, MAP_H - 520 - r() * 120);
      ctx.stroke();
    }
    for (let i = 0; i < 48; i++) {
      const x = r() * MAP_W,
        y = r() * MAP_H,
        rad = 100 + r() * 280;
      ctx.fillStyle = rgrad(ctx, x, y, 0, rad, [
        [0, r() < 0.4 ? 'rgba(28,125,112,0.16)' : 'rgba(18,75,98,0.15)'],
        [1, 'rgba(0,0,0,0)'],
      ]);
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // Corrientes abisales
    for (let i = 0; i < 20; i++) {
      const x = r() * MAP_W,
        y = r() * MAP_H * 0.9,
        s = 70 + r() * 210;
      ctx.strokeStyle = `rgba(145,220,214,${0.04 + r() * 0.09})`;
      ctx.lineWidth = 3 + r() * 9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + s, y - s * 0.55, x + s * 1.6, y + s * 0.45, x + s * 0.75, y + s * 0.85);
      ctx.stroke();
    }
    // Leviatán dormido con relieve y brillo bioluminiscente
    const hx = Math.round(MAP_W * 0.61),
      hy = 270;
    ctx.fillStyle = rgrad(ctx, hx, hy, 0, 440, [
      [0, 'rgba(58,215,190,0.24)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.fillRect(hx - 440, hy - 440, 880, 880);
    ctx.fillStyle = 'rgba(98,175,172,0.34)';
    ctx.beginPath();
    ctx.moveTo(hx - 330, hy + 195);
    ctx.bezierCurveTo(hx - 255, hy + 28, hx - 60, hy - 125, hx + 95, hy - 94);
    ctx.bezierCurveTo(hx + 245, hy - 62, hx + 308, hy + 38, hx + 336, hy + 174);
    ctx.quadraticCurveTo(hx, hy + 92, hx - 330, hy + 195);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(175,245,235,0.22)';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Ojo rasgado bioluminiscente
    ell(ctx, hx + 140, hy + 30, 28, 13, 0.28);
    ctx.fillStyle = 'rgba(205,255,242,0.72)';
    ctx.fill();
    ell(ctx, hx + 142, hy + 30, 6, 11, 0.28);
    ctx.fillStyle = 'rgba(6,24,24,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(180,245,234,0.26)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(hx + 200, hy + 60, 58 + i * 26, -0.72, 0.52);
      ctx.stroke();
    }
    for (let i = 0; i < 34; i++) {
      const x = hx - 220 + r() * 580,
        y = hy + 60 + r() * 420;
      ell(ctx, x, y, 2.5 + r() * 5.5, 2.5 + r() * 5.5);
      ctx.strokeStyle = `rgba(185,246,238,${0.14 + r() * 0.24})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  } else {
    // Campos de Lamento: luna cenicienta, colinas funerarias, mausoleos y sauce llorón
    ctx.fillStyle = rgrad(ctx, 1320, 180, 10, 320, [
      [0, 'rgba(235,220,210,0.22)'],
      [0.4, 'rgba(165,150,165,0.09)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.fillRect(980, -140, 680, 640);
    for (let i = 0; i < 6; i++) {
      const y = 410 + i * 108;
      ctx.fillStyle = `rgba(${28 + i * 5},${29 + i * 5},${36 + i * 6},0.94)`;
      ctx.beginPath();
      ctx.moveTo(0, MAP_H);
      for (let x = 0; x <= MAP_W; x += 36) {
        ctx.lineTo(x, y + Math.sin(x * 0.004 + i) * 42 + Math.sin(x * 0.013 + i * 3) * 14);
      }
      ctx.lineTo(MAP_W, MAP_H);
      ctx.fill();
      // Filo de bruma sobre la cresta de cada colina
      ctx.strokeStyle = `rgba(175,172,188,${0.09 + i * 0.015})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= MAP_W; x += 36) {
        const hy = y + Math.sin(x * 0.004 + i) * 42 + Math.sin(x * 0.013 + i * 3) * 14;
        x === 0 ? ctx.moveTo(x, hy) : ctx.lineTo(x, hy);
      }
      ctx.stroke();
    }
    // Almas errantes pálidas
    for (let i = 0; i < 46; i++) {
      const x = r() * MAP_W,
        y = 470 + r() * 500,
        h = 14 + r() * 24;
      ctx.fillStyle = `rgba(218,214,230,${0.08 + r() * 0.16})`;
      ell(ctx, x, y - h * 0.6, h * 0.34, h * 0.62);
      ctx.fill();
    }
    for (let i = 0; i < 30; i++) {
      const x = r() * MAP_W,
        y = r() * MAP_H,
        rad = 170 + r() * 380;
      ctx.fillStyle = rgrad(ctx, x, y, 0, rad, [
        [0, 'rgba(130,126,142,0.17)'],
        [1, 'rgba(0,0,0,0)'],
      ]);
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // Siluetas oscuras de cipreses funerarios y sauces llorones desdibujados en bruma cenicienta
    for (let i = 0; i < 28; i++) {
      const sx = (i / 28) * MAP_W + (r() - 0.5) * 80;
      const baseY = 580 + r() * 340;
      const h = 150 + r() * 220;
      const w = 22 + r() * 36;
      const isWillow = i % 4 === 0;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(18,17,22,0.82)' : 'rgba(12,11,15,0.92)';
      if (isWillow) {
        // Tronco inclinado y copa caída en silueta oscura orgánica
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.28, baseY);
        ctx.quadraticCurveTo(sx - w * 0.12, baseY - h * 0.45, sx - w * 0.08, baseY - h * 0.72);
        ctx.lineTo(sx + w * 0.14, baseY - h * 0.72);
        ctx.quadraticCurveTo(sx + w * 0.22, baseY - h * 0.45, sx + w * 0.32, baseY);
        ctx.closePath();
        ctx.fill();
        for (const [ox, oy, rx, ry] of [
          [0, -h * 0.78, w * 1.45, h * 0.24],
          [-w * 0.85, -h * 0.62, w * 0.72, h * 0.26],
          [w * 0.85, -h * 0.6, w * 0.74, h * 0.28],
          [0, -h * 0.9, w * 0.96, h * 0.18],
        ]) {
          ell(ctx, sx + ox, baseY + oy, rx, ry);
          ctx.fill();
        }
      } else {
        // Silueta estilizada de ciprés funerario
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.36, baseY);
        ctx.bezierCurveTo(sx - w * 0.78, baseY - h * 0.35, sx - w * 0.45, baseY - h * 0.76, sx, baseY - h);
        ctx.bezierCurveTo(sx + w * 0.45, baseY - h * 0.76, sx + w * 0.78, baseY - h * 0.35, sx + w * 0.36, baseY);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Viñeta de profundidad sobre el fondo
  ctx.fillStyle = rgrad(ctx, MAP_W / 2, MAP_H / 2, MAP_H * 0.28, MAP_W * 0.62, [
    [0, 'rgba(0,0,0,0)'],
    [1, 'rgba(1,2,4,0.68)'],
  ]);
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  reg(scene, 'bg_' + b.id, c);
}

// ═════════════ Suelo ═════════════
function ring(ctx: CanvasRenderingContext2D, cx: number, cy: number, rad: number, lw: number, col: string) {
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.lineWidth = lw;
  ctx.strokeStyle = col;
  ctx.stroke();
}

/** Sello grabado en el suelo con bisel tallado y sutil polvo dorado/arcano */
export function carvedCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  dark: string,
  light: string,
  big: boolean,
  inlay?: string,
) {
  // Relieve hundido exterior
  ring(ctx, cx, cy, R, 8, dark);
  ring(ctx, cx - 1.5, cy - 1.5, R - 2.5, 1.8, light);
  if (inlay) ring(ctx, cx, cy, R - 5, 1.1, inlay);
  ring(ctx, cx, cy, R * 0.86, 4.5, dark);
  ring(ctx, cx - 1, cy - 1, R * 0.86 - 2, 1.4, light);
  const n = big ? 48 : 20;
  ctx.lineWidth = 2.2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const long = i % 4 === 0;
    ctx.strokeStyle = dark;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * 0.88, cy + Math.sin(a) * R * 0.88);
    ctx.lineTo(cx + Math.cos(a) * R * (long ? 0.98 : 0.95), cy + Math.sin(a) * R * (long ? 0.98 : 0.95));
    ctx.stroke();
    if (long && inlay) {
      ctx.strokeStyle = inlay;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.lineWidth = 2.2;
    }
  }
  if (big) {
    ring(ctx, cx, cy, R * 0.58, 5.5, dark);
    ring(ctx, cx - 1, cy - 1, R * 0.58 - 2.5, 1.4, light);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 ? R * 0.25 : R * 0.56;
      i === 0 ? ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.strokeStyle = light;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (inlay) {
      ctx.strokeStyle = inlay;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    // Roseta central cincelada
    ring(ctx, cx, cy, R * 0.24, 3.5, dark);
    ring(ctx, cx, cy, R * 0.12, 2.5, dark);
    if (inlay) ring(ctx, cx, cy, R * 0.12, 1.2, inlay);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72);
      ctx.rotate(a + Math.PI / 2);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-6, 7);
      ctx.lineTo(-6, -7);
      ctx.lineTo(6, -7);
      ctx.lineTo(6, 2);
      ctx.lineTo(0, 2);
      ctx.stroke();
      if (inlay) {
        ctx.strokeStyle = inlay;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

export function floorPlanks(ctx: CanvasRenderingContext2D, r: () => number, W = WORLD, skipDefaultSeal = false) {
  ctx.fillStyle = '#091416';
  ctx.fillRect(0, 0, W, W);
  const pal = ['#16282c', '#1b3134', '#132226', '#1f3634', '#22312a', '#182b31', '#253732', '#142624'];
  const pw = 56;
  for (let row = 0; row * pw < W; row++) {
    let x = -r() * 190;
    const y0 = row * pw;
    while (x < W) {
      const len = 148 + r() * 230;
      ctx.fillStyle = pal[Math.floor(r() * pal.length)];
      ctx.fillRect(x + 1.5, y0 + 1.5, len - 3, pw - 3);
      // Bisel superior iluminado + caída inferior profunda
      ctx.fillStyle = lgrad(ctx, 0, y0, 0, y0 + pw, [
        [0, 'rgba(130,225,210,0.16)'],
        [0.14, 'rgba(130,225,210,0.03)'],
        [0.82, 'rgba(0,0,0,0.12)'],
        [1, 'rgba(0,0,0,0.44)'],
      ]);
      ctx.fillRect(x + 1.5, y0 + 1.5, len - 3, pw - 3);
      // Veta pictórica de madera húmeda
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 5; i++) {
        const gy = y0 + 7 + r() * (pw - 14);
        ctx.beginPath();
        ctx.moveTo(x + 4 + r() * 20, gy);
        ctx.bezierCurveTo(
          x + len * 0.3,
          gy + (r() - 0.5) * 7,
          x + len * 0.65,
          gy + (r() - 0.5) * 7,
          x + len - 5 - r() * 20,
          gy + (r() - 0.5) * 4,
        );
        ctx.stroke();
      }
      // Nudo de madera
      if (r() < 0.26) {
        ell(ctx, x + 22 + r() * (len - 44), y0 + 14 + r() * (pw - 28), 6.5, 3.2);
        fillStroke(ctx, 'rgba(6,13,14,0.62)', 'rgba(0,0,0,0.55)', 1.2);
      }
      // Junta de calafateo en tinta fuerte
      ctx.strokeStyle = '#030608';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y0 + 1, len - 2, pw - 2);
      // Clavos de hierro con pequeño brillo metálico
      for (const nx of [x + 9, x + len - 9]) {
        for (const ny of [y0 + 13, y0 + pw - 13]) {
          ctx.fillStyle = '#030608';
          ctx.beginPath();
          ctx.arc(nx, ny, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(155,215,205,0.28)';
          ctx.beginPath();
          ctx.arc(nx - 0.7, ny - 0.7, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      x += len;
    }
  }
  painterlyGrain(ctx, 0, 0, W, W, 302, 0.06, 260, '#88d6cb', '#020608');

  // Manchas oscuras de brea y combate antiguo
  for (let i = 0; i < 14; i++) {
    const x = 90 + r() * (W - 180),
      y = 90 + r() * (W - 180);
    const rad = 28 + r() * 34;
    ctx.fillStyle = rgrad(ctx, x, y, 0, rad, [
      [0, 'rgba(92,14,28,0.42)'],
      [0.6, 'rgba(55,10,20,0.18)'],
      [1, 'rgba(55,10,20,0)'],
    ]);
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  if (!skipDefaultSeal) {
    carvedCircle(ctx, W * 0.5, W * 0.5, 250, 'rgba(2,7,9,0.88)', 'rgba(130,215,200,0.34)', true, 'rgba(218,186,104,0.22)');
  }

  // Charcos húmedos con reflejo esmeralda pálido y borde especular
  for (let i = 0; i < 14; i++) {
    const x = 110 + r() * (W - 220),
      y = 110 + r() * (W - 220),
      rx = 32 + r() * 68,
      ry = rx * (0.42 + r() * 0.36),
      rot = r() * 3;
    ell(ctx, x, y, rx, ry, rot);
    ctx.fillStyle = rgrad(ctx, x - rx * 0.25, y - ry * 0.25, 4, rx, [
      [0, 'rgba(72,162,158,0.34)'],
      [0.55, 'rgba(24,78,86,0.36)'],
      [1, 'rgba(8,26,32,0.44)'],
    ]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(165,240,232,0.26)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Pequeño reflejo brillante dentro del charco
    ell(ctx, x - rx * 0.28, y - ry * 0.24, rx * 0.26, ry * 0.14, rot);
    ctx.fillStyle = 'rgba(195,255,246,0.16)';
    ctx.fill();
  }

  // Algas, musgo marino y percebes agrupados hacia los bordes
  for (let i = 0; i < 165; i++) {
    let x: number, y: number;
    if (r() < 0.66) {
      const side = Math.floor(r() * 4),
        t = r() * W,
        d = r() * 155;
      x = side === 0 ? d : side === 1 ? W - d : t;
      y = side === 2 ? d : side === 3 ? W - d : t;
      if (side < 2) y = t;
    } else {
      x = r() * W;
      y = r() * W;
    }
    const rad = 22 + r() * 62;
    ctx.fillStyle = rgrad(ctx, x, y, 0, rad, [
      [0, 'rgba(78,128,48,0.46)'],
      [0.55, 'rgba(50,92,42,0.22)'],
      [1, 'rgba(50,92,42,0)'],
    ]);
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    if (r() < 0.48) {
      const n = 3 + Math.floor(r() * 5);
      for (let j = 0; j < n; j++) {
        const bx = x + (r() - 0.5) * rad,
          by = y + (r() - 0.5) * rad,
          s = 2.6 + r() * 4.2;
        ell(ctx, bx, by, s * 1.3, s);
        fillStroke(ctx, '#8d9f62', INK, 1.5);
        ell(ctx, bx - s * 0.2, by - s * 0.2, s * 0.45, s * 0.35);
        ctx.fillStyle = '#25301f';
        ctx.fill();
      }
    }
  }
}

export function floorStone(ctx: CanvasRenderingContext2D, r: () => number, W = WORLD, skipDefaultSeal = false) {
  ctx.fillStyle = '#0c0d1b';
  ctx.fillRect(0, 0, W, W);
  const pal = ['#252740', '#202238', '#2a2a47', '#1b1d33', '#2e2f4a', '#23253e'];
  const cell = 74;
  const jit = () => (r() - 0.5) * 20;
  const n = Math.ceil(W / cell) + 2;
  const pts: { x: number; y: number }[][] = [];
  for (let j = 0; j <= n; j++) {
    pts.push([]);
    for (let i = 0; i <= n; i++) pts[j].push({ x: (i - 1) * cell + jit(), y: (j - 1) * cell + jit() });
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      if (r() < 0.055) continue; // hueco de tierra y musgo
      const a = pts[j][i],
        b = pts[j][i + 1],
        c2 = pts[j + 1][i + 1],
        d = pts[j + 1][i];
      poly(ctx, [
        [a.x + 3.5, a.y + 3.5],
        [b.x - 3.5, b.y + 3.5],
        [c2.x - 3.5, c2.y - 3.5],
        [d.x + 3.5, d.y - 3.5],
      ]);
      fillStroke(ctx, pal[Math.floor(r() * pal.length)], '#05050b', 3.2);
      // Sombreado direccional de losa (luz arriba-izquierda -> sombra abajo-derecha)
      ctx.fillStyle = lgrad(ctx, a.x, a.y, c2.x, c2.y, [
        [0, 'rgba(195,185,245,0.18)'],
        [0.35, 'rgba(130,120,180,0.03)'],
        [1, 'rgba(4,4,10,0.42)'],
      ]);
      ctx.fill();
      // Filo cincelado superior-izquierdo (atrapa luz lunar)
      ctx.strokeStyle = 'rgba(205,198,255,0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(d.x + 5, d.y - 5);
      ctx.lineTo(a.x + 5, a.y + 5);
      ctx.lineTo(b.x - 5, b.y + 5);
      ctx.stroke();

      // Fracturas orgánicas en piedra
      if (r() < 0.36) {
        ctx.strokeStyle = 'rgba(4,4,10,0.62)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const fx0 = a.x + 10 + r() * 28;
        const fx1 = a.x + 18 + r() * 32;
        const fy1 = a.y + 28 + r() * 22;
        ctx.moveTo(fx0, a.y + 8);
        ctx.lineTo(fx1, fy1);
        ctx.lineTo(a.x + 12 + r() * 40, d.y - 8);
        ctx.stroke();
        // Micro-bisel junto a la grieta
        ctx.strokeStyle = 'rgba(190,185,235,0.12)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(fx0 + 1.5, a.y + 8);
        ctx.lineTo(fx1 + 1.5, fy1);
        ctx.stroke();
      }
    }
  }
  painterlyGrain(ctx, 0, 0, W, W, 301, 0.07, 300, '#c4b8f0', '#030308');

  // Musgo oscuro entre juntas y hojarasca del bosque
  for (let i = 0; i < 145; i++) {
    const x = r() * W,
      y = r() * W,
      rad = 18 + r() * 48;
    ctx.fillStyle = rgrad(ctx, x, y, 0, rad, [
      [0, 'rgba(58,92,66,0.42)'],
      [0.6, 'rgba(38,62,48,0.18)'],
      [1, 'rgba(38,62,48,0)'],
    ]);
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 240; i++) {
    const x = r() * W,
      y = r() * W;
    ell(ctx, x, y, 4 + r() * 3.2, 2 + r() * 1.6, r() * 3);
    ctx.fillStyle = r() < 0.5 ? 'rgba(92,58,52,0.72)' : 'rgba(116,84,42,0.62)';
    ctx.fill();
  }
  // Floración rosada/violeta (Erebo) y setas luminosas con halo sutil
  const flor: [string, string] = ['rgba(232,150,224,0.88)', 'rgba(186,112,235,0.86)'];
  const flor2: [string, string] = ['rgba(155,192,245,0.82)', 'rgba(145,142,240,0.82)'];
  for (let i = 0; i < 48; i++) {
    const x = r() * W,
      y = r() * W;
    if (Math.hypot(x - 500, y - 500) < 250 && r() < 0.72) continue;
    flowerPatch(ctx, r, x, y, 26 + r() * 44, r() < 0.68 ? flor : flor2, r() < 0.68 ? 'rgba(220,120,210,0.15)' : 'rgba(145,172,240,0.12)');
  }
  for (let i = 0; i < 24; i++) {
    shroomPatch(ctx, r, r() * W, r() * W, 3 + Math.floor(r() * 4), 'rgba(155,178,245,0.34)');
  }
  if (!skipDefaultSeal) {
    // Sello de bruja (Witching Ward) con incrustación dorada/arcana sutil
    carvedCircle(ctx, W * 0.5, W * 0.5, 232, 'rgba(4,4,10,0.9)', 'rgba(186,166,245,0.34)', true, 'rgba(226,193,118,0.2)');
    [
      [W * 0.25, W * 0.25],
      [W * 0.75, W * 0.25],
      [W * 0.25, W * 0.75],
      [W * 0.75, W * 0.75],
    ].forEach(([x, y]) => carvedCircle(ctx, x, y, 60, 'rgba(4,4,10,0.84)', 'rgba(180,162,240,0.24)', false, 'rgba(164,124,255,0.16)'));
  }

  // Raíces monumentales que emergen de las paredes hacia las losas (con sombra en el suelo)
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const side = Math.floor(r() * 4);
    const t = r() * W;
    const x0 = side === 0 ? 0 : side === 1 ? W : t,
      y0 = side === 2 ? 0 : side === 3 ? W : t;
    const len = 125 + r() * 230;
    const ang = Math.atan2(500 - y0, 500 - x0) + (r() - 0.5) * 0.75;
    const x1 = x0 + Math.cos(ang) * len,
      y1 = y0 + Math.sin(ang) * len;
    const c1x = x0 + Math.cos(ang + 0.5) * len * 0.4;
    const c1y = y0 + Math.sin(ang + 0.5) * len * 0.4;
    const c2x = x1 - Math.cos(ang - 0.4) * len * 0.3;
    const c2y = y1 - Math.sin(ang - 0.4) * len * 0.3;
    // Sombra proyectada de la raíz sobre la piedra
    ctx.beginPath();
    ctx.moveTo(x0 + 4, y0 + 5);
    ctx.bezierCurveTo(c1x + 4, c1y + 5, c2x + 4, c2y + 5, x1 + 4, y1 + 5);
    ctx.strokeStyle = 'rgba(2,2,6,0.58)';
    ctx.lineWidth = 13;
    ctx.stroke();
    for (const [w, col] of [
      [12, '#05050b'],
      [7.5, '#2d2326'],
      [2.6, 'rgba(155,128,125,0.55)'],
    ] as [number, string][]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  }
}

export function floorGrass(ctx: CanvasRenderingContext2D, r: () => number, W = WORLD, skipDefaultSeal = false) {
  ctx.fillStyle = '#29342a';
  ctx.fillRect(0, 0, W, W);
  for (let i = 0; i < 190; i++) {
    const x = r() * W,
      y = r() * W,
      rad = 38 + r() * 125;
    const g = r();
    ctx.fillStyle = rgrad(ctx, x, y, 0, rad, [
      [0, g < 0.4 ? 'rgba(50,68,45,0.58)' : g < 0.76 ? 'rgba(30,40,34,0.6)' : 'rgba(78,84,60,0.44)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  painterlyGrain(ctx, 0, 0, W, W, 303, 0.065, 280, '#b5b89a', '#070a08');

  // Senderos de tierra húmeda y desgastada con bordes sombreados
  const path = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number) => {
    for (const [ww, col] of [
      [w + 18, 'rgba(16,13,10,0.62)'],
      [w, '#4c3e2c'],
      [w - 14, '#5e4e38'],
      [w - 28, 'rgba(128,110,82,0.28)'],
    ] as [number, string][]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.strokeStyle = col;
      ctx.lineWidth = ww;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  };
  path(300, 0, 520, 420, 0, 300, 56);
  path(0, 300, 560, 560, 1000, 760, 52);
  path(300, 0, 520, 520, 760, 1000, 52);

  // Losas antiguas semienterradas a lo largo de los senderos
  for (let i = 0; i < 36; i++) {
    const x = 80 + r() * 840,
      y = 80 + r() * 840;
    const sw = 18 + r() * 24,
      sh = 12 + r() * 16;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((r() - 0.5) * 0.6);
    poly(ctx, [
      [-sw / 2, -sh / 2],
      [sw / 2, -sh / 2 + 2],
      [sw / 2 - 2, sh / 2],
      [-sw / 2 + 2, sh / 2 - 1],
    ]);
    fillStroke(ctx, '#4f4c44', '#141210', 1.8);
    ctx.strokeStyle = 'rgba(210,204,188,0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-sw / 2 + 2, sh / 2 - 2);
    ctx.lineTo(-sw / 2 + 2, -sh / 2 + 2);
    ctx.lineTo(sw / 2 - 2, -sh / 2 + 3);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < 95; i++) {
    const x = r() * W,
      y = r() * W;
    ell(ctx, x, y, 3 + r() * 5, 2 + r() * 3, r() * 3);
    fillStroke(ctx, '#726a5d', 'rgba(0,0,0,0.58)', 1.1);
  }
  // Matas de hierba pictórica
  ctx.lineCap = 'round';
  for (let i = 0; i < 760; i++) {
    const x = r() * W,
      y = r() * W;
    const h = 8 + r() * 15;
    ctx.strokeStyle = r() < 0.45 ? 'rgba(94,114,72,0.82)' : 'rgba(42,56,38,0.92)';
    ctx.lineWidth = 1.6;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + k * 4, y - h * 0.6, x + k * 7, y - h);
      ctx.stroke();
    }
  }
  // Asfódelos (flores pálidas con centro dorado)
  for (let i = 0; i < 270; i++) {
    const x = r() * W,
      y = r() * W;
    if (r() < 0.5 && Math.hypot(x - 500, y - 500) < 160) continue;
    const s = 2.2 + r() * 2.3;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ell(ctx, x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.9, s * 0.55, a);
      ctx.fillStyle = r() < 0.35 ? 'rgba(238,200,214,0.92)' : 'rgba(232,228,218,0.9)';
      ctx.fill();
    }
    ell(ctx, x, y, s * 0.6, s * 0.6);
    ctx.fillStyle = '#d4b25c';
    ctx.fill();
  }
  const florV: [string, string] = ['rgba(205,152,226,0.84)', 'rgba(164,126,214,0.86)'];
  for (let i = 0; i < 36; i++) {
    const x = r() * W,
      y = r() * W;
    if (Math.hypot(x - 500, y - 500) < 210 && r() < 0.7) continue;
    flowerPatch(ctx, r, x, y, 24 + r() * 38, florV, 'rgba(186,138,225,0.12)');
  }
  for (let i = 0; i < 14; i++) shroomPatch(ctx, r, r() * W, r() * W, 3 + Math.floor(r() * 3), 'rgba(204,158,228,0.32)');
  // Zarzas en los bordes
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 66; i++) {
    const side = Math.floor(r() * 4),
      t = r() * W,
      d = 18 + r() * 115;
    const x = side === 0 ? d : side === 1 ? W - d : t,
      y = side === 2 ? d : side === 3 ? W - d : t;
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = '#140f0b';
      ctx.beginPath();
      const a = r() * Math.PI * 2,
        l = 20 + r() * 42;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
  }
  if (!skipDefaultSeal) {
    // Anillo ritual central en tierra apisonada y piedra
    ring(ctx, W * 0.5, W * 0.5, 192, 30, 'rgba(54,43,31,0.82)');
    carvedCircle(ctx, W * 0.5, W * 0.5, 192, 'rgba(16,13,10,0.68)', 'rgba(218,200,175,0.22)', false, 'rgba(227,136,170,0.18)');
  }
}

/** Cúmulo de flores brillantes con halo suave */
function flowerPatch(ctx: CanvasRenderingContext2D, r: () => number, cx: number, cy: number, rad: number, petal: [string, string], glow: string) {
  ctx.fillStyle = rgrad(ctx, cx, cy, 0, rad, [
    [0, glow],
    [1, 'rgba(0,0,0,0)'],
  ]);
  ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  const n = Math.floor(rad / 2.4);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2,
      d = Math.sqrt(r()) * rad * 0.85;
    const x = cx + Math.cos(a) * d,
      y = cy + Math.sin(a) * d * 0.62;
    const s = 1.6 + r() * 2.6;
    for (let k = 0; k < 5; k++) {
      const pa = (k / 5) * Math.PI * 2 + r();
      ell(ctx, x + Math.cos(pa) * s, y + Math.sin(pa) * s * 0.5, s * 0.62, s * 0.36, pa);
      ctx.fillStyle = r() < 0.35 ? petal[1] : petal[0];
      ctx.fill();
    }
    ell(ctx, x, y, s * 0.34, s * 0.34);
    ctx.fillStyle = r() < 0.5 ? 'rgba(255,250,235,0.92)' : petal[1];
    ctx.fill();
  }
}

/** Setas luminosas agrupadas */
function shroomPatch(ctx: CanvasRenderingContext2D, r: () => number, cx: number, cy: number, n: number, col: string) {
  ctx.fillStyle = rgrad(ctx, cx, cy, 0, 36, [
    [0, col],
    [1, 'rgba(0,0,0,0)'],
  ]);
  ctx.fillRect(cx - 36, cy - 36, 72, 72);
  for (let i = 0; i < n; i++) {
    const x = cx + (r() - 0.5) * 30,
      y = cy + (r() - 0.5) * 20,
      s = 3 + r() * 3.5;
    ctx.fillStyle = '#cfc6b6';
    ctx.fillRect(x - s * 0.22, y, s * 0.44, s * 0.8);
    ctx.beginPath();
    ctx.arc(x, y, s, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = col.replace(/[\d.]+\)$/, '0.96)');
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
}

function deckEdges(ctx: CanvasRenderingContext2D, b: Biome) {
  const W = WORLD;
  const Wd = W * K;
  const L = { x: OX - Wd, y: OY + Wd / 2 },
    B = { x: OX, y: OY + Wd },
    R = { x: OX + Wd, y: OY + Wd / 2 };
  const th = b.floor === 'grass' ? 40 : 48;
  const face = (a: { x: number; y: number }, bb: { x: number; y: number }, light: boolean) => {
    poly(ctx, [
      [a.x, a.y],
      [bb.x, bb.y],
      [bb.x, bb.y + th],
      [a.x, a.y + th],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, 0, a.y, 0, a.y + th + 35, [
        [0, light ? b.edge[0] : b.edge[1]],
        [0.55, light ? '#141521' : '#08090e'],
        [1, '#020306'],
      ]),
      INK,
      3.5,
    );
    // Filo biselado iluminado en el borde superior del podio
    ctx.strokeStyle = light ? hexToRgba(b.rimHex, 0.34) : hexToRgba(b.rimHex, 0.14);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 1.5);
    ctx.lineTo(bb.x, bb.y + 1.5);
    ctx.stroke();

    if (b.floor !== 'grass') {
      const n = 20;
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const x = a.x + (bb.x - a.x) * t,
          y = a.y + (bb.y - a.y) * t;
        ctx.strokeStyle = 'rgba(0,0,0,0.65)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + th);
        ctx.stroke();
        // Horizontal masonry/timber seam
        if (i % 2 === 0) {
          const x2 = a.x + (bb.x - a.x) * ((i + 1) / n);
          const y2 = a.y + (bb.y - a.y) * ((i + 1) / n);
          ctx.beginPath();
          ctx.moveTo(x, y + th * 0.48);
          ctx.lineTo(x2, y2 + th * 0.48);
          ctx.stroke();
        }
      }
    } else {
      // Raíces y terrones colgantes
      for (let i = 0; i < 46; i++) {
        const t = (i + 0.5) / 46;
        const x = a.x + (bb.x - a.x) * t,
          y = a.y + (bb.y - a.y) * t;
        ctx.strokeStyle = 'rgba(18,14,10,0.82)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x, y + 4);
        ctx.quadraticCurveTo(x + 4, y + th * 0.5, x + 2, y + th * 0.94);
        ctx.stroke();
      }
    }
  };
  face(L, B, true);
  face(B, R, false);
}

export function drawFloor(scene: Phaser.Scene, b: Biome) {
  const { c, ctx } = mkCanvas(MAP_W, MAP_H);
  const r = rngf(b.id === 'erebus' ? 11 : b.id === 'oceanus' ? 12 : 13);
  ctx.save();
  ctx.setTransform(K, K / 2, -K, K / 2, OX, OY);
  ctx.beginPath();
  ctx.rect(0, 0, WORLD, WORLD);
  ctx.clip();
  if (b.floor === 'planks') floorPlanks(ctx, r);
  else if (b.floor === 'stone') floorStone(ctx, r);
  else floorGrass(ctx, r);

  // Oclusión ambiental profunda en los 4 bordes (fuerte junto a los muros N/E y N/W para unir pared+suelo)
  const W = WORLD;
  const wallAo = 165;
  const frontAo = 105;
  const shade = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number, a: number) => {
    ctx.fillStyle = lgrad(ctx, x0, y0, x1, y1, [
      [0, `rgba(2,3,7,${a})`],
      [0.35, `rgba(2,3,7,${a * 0.45})`],
      [1, 'rgba(2,3,7,0)'],
    ]);
    ctx.fillRect(rx, ry, rw, rh);
  };
  shade(0, 0, wallAo, 0, 0, 0, wallAo, W, 0.82);
  shade(0, 0, 0, wallAo, 0, 0, W, wallAo, 0.82);
  shade(W, 0, W - frontAo, 0, W - frontAo, 0, frontAo, W, 0.62);
  shade(0, W, 0, W - frontAo, 0, W - frontAo, W, frontAo, 0.62);

  // Moldura/zócalo biselado en el encuentro exacto del suelo con las dos paredes traseras
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, W);
  ctx.lineTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.stroke();

  ctx.restore();
  deckEdges(ctx, b);
  reg(scene, 'floor_' + b.id, c);
}

// ═════════════ Paredes ═════════════
function archPath(ctx: CanvasRenderingContext2D, x: number, y0: number, w: number, h: number, archH: number) {
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y0 + h);
  ctx.bezierCurveTo(x, y0 + h + archH, x + w, y0 + h + archH, x + w, y0 + h);
  ctx.lineTo(x + w, y0);
  ctx.closePath();
}

function wallHull(ctx: CanvasRenderingContext2D, side: 'E' | 'W') {
  const r = rngf(side === 'E' ? 21 : 33);
  const U = WORLD,
    V = WALL_H;
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, V, [
    [0, '#060e0e'],
    [0.5, '#102226'],
    [1, '#1d363a'],
  ]);
  ctx.fillRect(0, 0, U, V);
  if (side === 'E') {
    for (let row = 0; row < 5; row++) {
      let x = -r() * 60;
      while (x < U) {
        const w = 90 + r() * 90;
        ctx.fillStyle = `rgba(${34 + r() * 28},${66 + r() * 38},${68 + r() * 28},0.25)`;
        ctx.fillRect(x, row * 46, w, 46);
        ctx.strokeStyle = 'rgba(2,5,7,0.88)';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(x, row * 46, w, 46);
        x += w;
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = 28 + i * 165,
        w = 122;
      archPath(ctx, x - 7, 18, w + 14, 138, 54);
      fillStroke(ctx, '#091417', INK, 3.4);
      archPath(ctx, x, 24, w, 134, 48);
      fillStroke(
        ctx,
        lgrad(ctx, 0, 24, 0, 200, [
          [0, '#020608'],
          [1, '#0c2024'],
        ]),
        INK,
        3.2,
      );
      const cx = x + w / 2,
        cy = 98;
      ctx.strokeStyle = 'rgba(130,190,180,0.38)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let a = 0; a < 5.2; a += 0.15) {
        const rr = 3 + a * 3.6;
        a === 0 ? ctx.moveTo(cx + Math.cos(a * 1.9) * rr, cy + Math.sin(a * 1.9) * rr) : ctx.lineTo(cx + Math.cos(a * 1.9) * rr, cy + Math.sin(a * 1.9) * rr);
      }
      ctx.stroke();
    }
    [590, 700].forEach((cx, i) => {
      const cy = 104,
        R = 56;
      ell(ctx, cx, cy, R, R);
      fillStroke(
        ctx,
        rgrad(ctx, cx - 14, cy + 14, 4, R, [
          [0, '#364645'],
          [0.5, '#151e20'],
          [1, '#080d10'],
        ]),
        INK,
        4,
      );
      ell(ctx, cx, cy, R - 7, R - 7);
      ctx.strokeStyle = 'rgba(132,188,176,0.48)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      poly(ctx, [
        [cx - 14, cy - 24],
        [cx + 20, cy - 4 + i * 2],
        [cx - 10, cy + 26],
      ]);
      fillStroke(ctx, '#04070a', '#354846', 2);
    });
  } else {
    let x = 0;
    while (x < U) {
      const w = 52 + r() * 24;
      ctx.fillStyle = `rgb(${22 + r() * 14},${32 + r() * 16},${33 + r() * 10})`;
      ctx.fillRect(x, 0, w, V);
      ctx.fillStyle = lgrad(ctx, x, 0, x + w, 0, [
        [0, 'rgba(128,215,205,0.16)'],
        [0.2, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,0.42)'],
      ]);
      ctx.fillRect(x, 0, w, V);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.strokeRect(x, 0, w, V);
      x += w;
    }
    [58, 172].forEach((v) => {
      ctx.fillStyle = lgrad(ctx, 0, v - 9, 0, v + 9, [
        [0, '#8d763a'],
        [0.5, '#423718'],
        [1, '#1c180a'],
      ]);
      ctx.fillRect(0, v - 9, U, 18);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.strokeRect(0, v - 9, U, 18);
      for (let rx = 20; rx < U; rx += 44) {
        ell(ctx, rx, v, 3.6, 3.6);
        fillStroke(ctx, '#d4b862', INK, 1.4);
      }
    });
    [150, 420, 760].forEach((cx) => {
      const cy = 114;
      ell(ctx, cx, cy, 40, 40);
      fillStroke(
        ctx,
        lgrad(ctx, cx - 32, cy + 32, cx + 32, cy - 32, [
          [0, '#967f3e'],
          [1, '#28200d'],
        ]),
        INK,
        4.2,
      );
      ell(ctx, cx, cy, 29, 29);
      fillStroke(
        ctx,
        rgrad(ctx, cx - 6, cy + 6, 2, 29, [
          [0, 'rgba(85,185,160,0.92)'],
          [0.58, 'rgba(18,74,76,0.96)'],
          [1, '#04100d'],
        ]),
        INK,
        3.2,
      );
      // Reflejo curvo del vidrio del ojo de buey
      ctx.beginPath();
      ctx.arc(cx, cy, 21, 0.6, 1.6);
      rimStroke(ctx, '#c8fff2', 2.4, 0.45);
    });
  }
  painterlyGrain(ctx, 0, 0, U, V, side === 'E' ? 401 : 402, 0.06, 180, '#8ce0d2', '#020507');

  // Friso dorado con meandro griego
  ctx.fillStyle = '#060f12';
  ctx.fillRect(0, 190, U, 40);
  ctx.fillStyle = lgrad(ctx, 0, 186, 0, 195, [
    [0, '#e8cb70'],
    [1, '#6e5418'],
  ]);
  ctx.fillRect(0, 187, U, 6);
  for (let x = 0; x < U; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, 197);
    ctx.lineTo(x, 221);
    ctx.lineTo(x + 24, 221);
    ctx.lineTo(x + 24, 205);
    ctx.lineTo(x + 10, 205);
    ctx.lineTo(x + 10, 213);
    ctx.strokeStyle = '#9e8740';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  // Zócalo grueso de cubierta en la base
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, 28, [
    [0, '#020507'],
    [0.7, '#182c30'],
    [1, '#2a4648'],
  ]);
  ctx.fillRect(0, 0, U, 26);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.strokeRect(0, 0, U, 26);
  for (let i = 0; i < 16; i++) {
    const x = r() * U,
      len = 16 + r() * 54,
      w = 4 + r() * 5;
    ctx.fillStyle = 'rgba(72,155,105,0.52)';
    ctx.beginPath();
    ctx.moveTo(x - w, 187);
    ctx.lineTo(x - w * 0.5, 187 - len);
    ctx.arc(x, 187 - len, w * 0.55, Math.PI, 0, true);
    ctx.lineTo(x + w, 187);
    ctx.closePath();
    ctx.fill();
  }
}

function wallForest(ctx: CanvasRenderingContext2D, side: 'E' | 'W') {
  const r = rngf(side === 'E' ? 41 : 43);
  const U = WORLD,
    V = WALL_H;
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, V, [
    [0, '#070712'],
    [0.6, '#100f24'],
    [1, '#181634'],
  ]);
  ctx.fillRect(0, 0, U, V);
  // Niebla luminosa filtrándose entre árboles
  for (let i = 0; i < 24; i++) {
    const x = r() * U,
      y = 75 + r() * 155,
      rad = 65 + r() * 130;
    ctx.fillStyle = rgrad(ctx, x, y, 0, rad, [
      [0, 'rgba(96,84,158,0.19)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Troncos profundos
  for (let i = 0; i < 30; i++) {
    const x = r() * U,
      w = 14 + r() * 24;
    ctx.fillStyle = `rgba(${12 + r() * 10},${10 + r() * 8},${24 + r() * 14},1)`;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, 34);
    ctx.lineTo(x - w / 3, V);
    ctx.lineTo(x + w / 3, V);
    ctx.lineTo(x + w / 2, 34);
    ctx.fill();
  }
  // Troncos monumentales con corteza tallada, filo lunar y raíces agarrando el zócalo
  for (let i = 0; i < 9; i++) {
    const x = 50 + i * 112 + (r() - 0.5) * 38,
      w = 40 + r() * 18;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.92, 36);
    ctx.quadraticCurveTo(x - w * 0.56, 62, x - w / 2, 122);
    ctx.lineTo(x - w / 2, V);
    ctx.lineTo(x + w / 2, V);
    ctx.lineTo(x + w / 2, 122);
    ctx.quadraticCurveTo(x + w * 0.56, 62, x + w * 0.92, 36);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, x - w, 0, x + w, 0, [
        [0, '#443858'],
        [0.35, '#211b2e'],
        [1, '#090810'],
      ]),
      INK,
      3.5,
    );
    // Filo de luz lunar en el borde izquierdo del tronco
    ctx.beginPath();
    ctx.moveTo(x - w * 0.48, 120);
    ctx.lineTo(x - w * 0.48, V);
    rimStroke(ctx, '#b8b0e8', 1.8, 0.32);

    ctx.strokeStyle = 'rgba(0,0,0,0.52)';
    ctx.lineWidth = 1.8;
    for (let k = 0; k < 6; k++) {
      const gx = x - w / 2 + 6 + r() * (w - 12);
      ctx.beginPath();
      ctx.moveTo(gx, 56 + r() * 55);
      ctx.quadraticCurveTo(gx + 5, 145, gx - 2, V);
      ctx.stroke();
    }
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + (s * w) / 2, 62);
      ctx.quadraticCurveTo(x + s * w * 0.92, 32, x + s * w * 1.45, 6);
      ctx.lineTo(x + s * w * 1.22, 0);
      ctx.lineTo(x + (s * w) / 2, 32);
      ctx.closePath();
      fillStroke(ctx, '#1b1626', INK, 2.8);
    }
    if (r() < 0.48) {
      const my = 44 + r() * 40;
      for (let k = 0; k < 3; k++) {
        const mx = x - w / 2 + 2;
        ell(ctx, mx, my + k * 8, 5.5, 2.6);
        fillStroke(ctx, '#c0aee2', INK, 1.4);
      }
    }
  }
  // Zócalo arquitectónico de sillares biselados al pie (une pared y suelo)
  ctx.fillStyle = '#141424';
  ctx.fillRect(0, 0, U, 44);
  let x = 0;
  while (x < U) {
    const w = 44 + r() * 52;
    ctx.fillStyle = `rgb(${38 + r() * 16},${38 + r() * 14},${64 + r() * 20})`;
    ctx.fillRect(x + 1.5, 2, w - 3, 38);
    ctx.fillStyle = lgrad(ctx, 0, 2, 0, 40, [
      [0, 'rgba(0,0,0,0.45)'],
      [0.8, 'rgba(185,175,235,0.14)'],
      [1, 'rgba(215,208,255,0.28)'],
    ]);
    ctx.fillRect(x + 1.5, 2, w - 3, 38);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(x + 1.5, 2, w - 3, 38);
    x += w;
  }
  // Cornisa superior del murete
  ctx.fillStyle = '#3c3a56';
  ctx.fillRect(0, 38, U, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(0, 38, U, 8);
  // Musgo y hiedra colgando sobre la cornisa
  ctx.fillStyle = 'rgba(54,88,58,0.52)';
  for (let i = 0; i < 48; i++) ctx.fillRect(r() * U, 2 + r() * 12, 14 + r() * 32, 4.5);
  ctx.strokeStyle = '#243628';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 65; i++) {
    const gx = r() * U;
    ctx.beginPath();
    ctx.moveTo(gx, 44);
    ctx.quadraticCurveTo(gx + 5, 58, gx - 2, 66 + r() * 34);
    ctx.stroke();
  }
}

function wallFence(ctx: CanvasRenderingContext2D, side: 'E' | 'W') {
  const r = rngf(side === 'E' ? 51 : 53);
  const U = WORLD,
    V = WALL_H;
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, V, [
    [0, '#363842'],
    [0.45, '#24262f'],
    [1, '#14151d'],
  ]);
  ctx.fillRect(0, 0, U, V);
  for (let i = 0; i < 3; i++) {
    const y = 72 + i * 36;
    ctx.fillStyle = `rgb(${38 - i * 7},${48 - i * 7},${40 - i * 5})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= U; x += 25) ctx.lineTo(x, y + Math.sin(x * 0.01 + i * 2) * 14 + Math.sin(x * 0.027 + i) * 6);
    ctx.lineTo(U, 0);
    ctx.fill();
  }
  for (let i = 0; i < 28; i++) {
    const x = r() * U,
      y = 70 + r() * 50,
      h = 10 + r() * 18;
    ctx.fillStyle = `rgba(${84 + r() * 30},${84 + r() * 28},${94 + r() * 28},0.92)`;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.35, y);
    ctx.lineTo(x - h * 0.35, y + h * 0.7);
    ctx.arc(x, y + h * 0.7, h * 0.35, Math.PI, 0);
    ctx.lineTo(x + h * 0.35, y);
    ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const x = 60 + r() * (U - 120),
      h = 90 + r() * 90;
    ctx.strokeStyle = '#0d0c10';
    ctx.lineCap = 'round';
    const branch = (x0: number, y0: number, a: number, l: number, w: number, d: number) => {
      if (d === 0 || l < 6) return;
      const x1 = x0 + Math.cos(a) * l,
        y1 = y0 + Math.sin(a) * l;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      branch(x1, y1, a + 0.35 + r() * 0.3, l * 0.68, w * 0.65, d - 1);
      branch(x1, y1, a - 0.35 - r() * 0.3, l * 0.68, w * 0.65, d - 1);
    };
    branch(x, 70, Math.PI / 2, h * 0.45, 9, 5);
  }
  for (let i = 0; i < 14; i++) {
    const x = r() * U,
      y = 72 + r() * 42;
    ctx.fillStyle = 'rgba(218,214,230,0.24)';
    ell(ctx, x, y + 10, 5, 11);
    ctx.fill();
  }
  ctx.fillStyle = lgrad(ctx, 0, 42, 0, 100, [
    [0, 'rgba(155,154,170,0.48)'],
    [1, 'rgba(155,154,170,0)'],
  ]);
  ctx.fillRect(0, 42, U, 58);

  // Murete de piedra seca + reja de hierro forjado oxidado
  const fence = (x0: number, x1: number, h: number) => {
    for (let row = 0; row * 14 < h; row++) {
      let x = x0 - r() * 30;
      while (x < x1) {
        const w = 24 + r() * 34;
        const xa = Math.max(x0, x),
          xb = Math.min(x1, x + w);
        if (xb > xa) {
          ctx.fillStyle = `rgb(${82 + r() * 24},${78 + r() * 20},${70 + r() * 18})`;
          ctx.fillRect(xa, row * 14, xb - xa, 13);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          ctx.strokeRect(xa, row * 14, xb - xa, 13);
        }
        x += w;
      }
    }
    // Barrotes de hierro forjado encima del murete
    if (h > 42) {
      ctx.strokeStyle = '#09090d';
      ctx.lineWidth = 3.2;
      for (let gx = x0 + 14; gx < x1 - 10; gx += 22) {
        const rh = 34 + (r() < 0.2 ? -10 : 0);
        ctx.beginPath();
        ctx.moveTo(gx, h);
        ctx.lineTo(gx, h + rh);
        ctx.stroke();
        // Punta de lanza
        poly(ctx, [
          [gx - 3.5, h + rh],
          [gx, h + rh + 9],
          [gx + 3.5, h + rh],
        ]);
        ctx.fillStyle = '#181820';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(x0, h + 18);
      ctx.lineTo(x1, h + 18);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(58,82,52,0.52)';
    for (let i = 0; i < (x1 - x0) / 20; i++) ctx.fillRect(x0 + r() * (x1 - x0), r() * h, 10 + r() * 20, 3.2);
  };
  let x = 0;
  while (x < U) {
    const w = 124 + r() * 160;
    const h = r() < 0.25 ? 24 + r() * 16 : 52 + r() * 8;
    fence(x, Math.min(U, x + w), h);
    x += w + (r() < 0.3 ? 30 + r() * 40 : 0);
  }
  ctx.strokeStyle = '#16110d';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 95; i++) {
    const gx = r() * U,
      gy = 40 + r() * 22;
    for (let k = 0; k < 3; k++) {
      const a = r() * Math.PI,
        l = 14 + r() * 26;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + Math.cos(a + 0.5) * l * 0.5, gy + Math.sin(a + 0.5) * l * 0.5, gx + Math.cos(a) * l, gy + Math.sin(a) * l);
      ctx.stroke();
    }
  }
}

export function drawWalls(scene: Phaser.Scene, b: Biome) {
  const w = Math.ceil(WORLD * K),
    h = Math.ceil((WORLD * K) / 2 + WALL_H);
  (['E', 'W'] as const).forEach((side) => {
    const { c, ctx } = mkCanvas(w, h);
    ctx.save();
    if (side === 'E') ctx.setTransform(K, K / 2, 0, -1, 0, WALL_H);
    else ctx.setTransform(-K, K / 2, 0, -1, w, WALL_H);
    if (b.wall === 'hull') wallHull(ctx, side);
    else if (b.wall === 'forest') wallForest(ctx, side);
    else wallFence(ctx, side);
    // Sombra pesada en la unión pared-suelo y atenuación sutil en la cima
    ctx.fillStyle = lgrad(ctx, 0, 0, 0, 74, [
      [0, 'rgba(2,3,7,0.72)'],
      [0.45, 'rgba(2,3,7,0.24)'],
      [1, 'rgba(2,3,7,0)'],
    ]);
    ctx.fillRect(0, 0, WORLD, 74);
    ctx.restore();
    reg(scene, `wall${side}_${b.id}`, c);
  });
}

// ═════════════ Puertas ═════════════
function door(scene: Phaser.Scene, b: Biome, side: 'E' | 'W', part: 'frame' | 'veil' | 'lock') {
  const { c, ctx } = mkCanvas(DOOR_W, DOOR_H);
  if (side === 'E') ctx.setTransform(K, K / 2, 0, -1, 0, DOOR_V);
  else ctx.setTransform(-K, K / 2, 0, -1, DOOR_W, DOOR_V);
  const inner = () => archPath(ctx, 22, 0, 132, 168, 52);
  const d = b.door;
  if (part === 'frame') {
    // Arco exterior monumental con doble arquivolta gótica y basas escalonadas
    archPath(ctx, 0, 0, 176, 174, 66);
    fillStroke(
      ctx,
      lgrad(ctx, 0, 0, 176, 0, [
        [0, d.frame[0]],
        [0.44, d.frame[1]],
        [1, d.frame[2]],
      ]),
      INK,
      5.2,
    );
    // Grano de piedra, dovelas biseladas, grietas y relieve interior de arquivolta
    ctx.save();
    archPath(ctx, 0, 0, 176, 174, 66);
    ctx.clip();
    painterlyGrain(ctx, 0, 0, 176, 244, side === 'E' ? 501 : 502, 0.1, 130, b.rimHex, '#030407');
    inkHatch(ctx, 118, 0, 58, 224, 8, -0.5, 0.24, 1.3);
    // Dovelas radiales en la arquivolta con filo de luz y mortero hundido
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const ax = 8 + t * 160;
      const ay = 160 + Math.sin(t * Math.PI) * 56;
      const bx = ax * 0.84 + 88 * 0.16;
      const by = ay - 22;
      ctx.strokeStyle = 'rgba(0,0,0,0.72)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(ax, ay + 12);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.strokeStyle = hexToRgba(b.rimHex, 0.22);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ax - 1.5, ay + 10);
      ctx.lineTo(bx - 1.5, by);
      ctx.stroke();
    }
    // Moldura hundida de segunda arquivolta
    archPath(ctx, 11, 0, 154, 170, 58);
    ctx.strokeStyle = 'rgba(0,0,0,0.62)';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    archPath(ctx, 13, 0, 150, 169, 56);
    ctx.strokeStyle = hexToRgba(b.rimHex, 0.24);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Grietas talladas por el tiempo en la piedra
    ctx.strokeStyle = 'rgba(2,2,6,0.68)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(30, 198);
    ctx.lineTo(38, 184);
    ctx.lineTo(34, 172);
    ctx.moveTo(148, 134);
    ctx.lineTo(158, 122);
    ctx.lineTo(152, 108);
    ctx.stroke();
    ctx.restore();

    // Pilastras cinceladas con casetones, runas doradas y basas/capiteles
    for (const [x, lit] of [
      [3, true],
      [158, false],
    ] as [number, boolean][]) {
      ctx.fillStyle = lit ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.44)';
      ctx.fillRect(x, 12, 15, 148);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 12, 15, 148);
      for (let v = 22; v < 146; v += 24) {
        ctx.strokeStyle = lit ? hexToRgba(b.rimHex, 0.28) : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x + 2.5, v, 10, 16);
        // Runa geométrica incisa en el centro del casetón
        ctx.strokeStyle = hexToRgba(b.magicHex, lit ? 0.36 : 0.2);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x + 7.5, v + 3);
        ctx.lineTo(x + 10.5, v + 8);
        ctx.lineTo(x + 7.5, v + 13);
        ctx.lineTo(x + 4.5, v + 8);
        ctx.closePath();
        ctx.stroke();
      }
      // Basa y capitel escalonados
      for (const py0 of [0, 158]) {
        ctx.fillStyle = lit ? d.frame[0] : d.frame[1];
        ctx.fillRect(x - 3, py0, 21, 10);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.strokeRect(x - 3, py0, 21, 10);
      }
    }

    // Profundidad interior del arco (vano oscuro con bisel pétreo)
    inner();
    fillStroke(
      ctx,
      lgrad(ctx, 0, 0, 0, 215, [
        [0, '#010204'],
        [0.62, '#060710'],
        [1, '#121024'],
      ]),
      INK,
      4.8,
    );
    // Jamba interior iluminada para volumen 3D
    ctx.strokeStyle = hexToRgba(b.rimHex, 0.34);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(22, 4);
    ctx.lineTo(22, 168);
    ctx.bezierCurveTo(22, 208, 88, 222, 122, 211);
    ctx.stroke();

    // Clave monumental esculpida: medallón de piedra + calavera coronada con volutas
    const cx = 88,
      cy = 230;
    poly(ctx, [
      [cx - 28, cy - 22],
      [cx - 32, cy + 12],
      [cx, cy + 28],
      [cx + 32, cy + 12],
      [cx + 28, cy - 22],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 30, cy - 22, cx + 30, cy + 28, [
        [0, d.frame[0]],
        [0.55, d.frame[1]],
        [1, d.frame[2]],
      ]),
      INK,
      3.4,
    );
    // Volutas de bronce/piedra flanqueando la clave
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 22, cy - 2);
      ctx.bezierCurveTo(cx + s * 56, cy + 14, cx + s * 64, cy - 28, cx + s * 42, cy - 22);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.2;
      ctx.stroke();
      ctx.strokeStyle = s < 0 ? d.frame[0] : d.frame[1];
      ctx.lineWidth = 4.4;
      ctx.stroke();
      ctx.strokeStyle = hexToRgba('#e8c776', 0.55);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    // Cráneo esculpido con pómulos, sutura craneal y cuencas con ascua
    ell(ctx, cx, cy + 2, 19.5, 17.5);
    fillStroke(
      ctx,
      rgrad(ctx, cx - 5, cy + 7, 2, 22, [
        [0, '#ffffff'],
        [0.58, d.skull],
        [1, '#646072'],
      ]),
      INK,
      3.4,
    );
    // Pequeños cuernos/laurel sobre la frente del cráneo
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 11, cy + 15);
      ctx.quadraticCurveTo(cx + s * 22, cy + 22, cx + s * 19, cy + 31);
      ctx.quadraticCurveTo(cx + s * 13, cy + 24, cx + s * 7, cy + 18);
      ctx.closePath();
      fillStroke(ctx, '#c9a658', INK, 1.8);
    }
    for (const ex of [cx - 7.5, cx + 7.5]) {
      ell(ctx, ex, cy + 2.5, 5.2, 6.2);
      ctx.fillStyle = INK;
      ctx.fill();
      ell(ctx, ex, cy + 2.5, 2.0, 2.2);
      ctx.fillStyle = hexToRgba(b.magicHex, 0.85);
      ctx.fill();
    }
    poly(ctx, [
      [cx - 2.4, cy - 4],
      [cx + 2.4, cy - 4],
      [cx, cy - 10],
    ]);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.fillStyle = d.skull;
    ctx.fillRect(cx - 10, cy - 18, 20, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.strokeRect(cx - 10, cy - 18, 20, 8);
    for (let i = -8; i <= 8; i += 4) {
      ctx.beginPath();
      ctx.moveTo(cx + i, cy - 18);
      ctx.lineTo(cx + i, cy - 10);
      ctx.stroke();
    }
  } else if (part === 'veil') {
    ctx.save();
    inner();
    ctx.clip();
    ctx.fillStyle = lgrad(ctx, 0, 0, 0, 220, [
      [0, d.veil + '0.32)'],
      [0.48, d.veil + '0.62)'],
      [1, d.veil + '0.92)'],
    ]);
    ctx.fillRect(0, 0, 176, 236);
    // Núcleo radiante interior
    ctx.fillStyle = rgrad(ctx, 88, 108, 8, 96, [
      [0, 'rgba(255,255,255,0.42)'],
      [0.55, hexToRgba(b.magicHex, 0.24)],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.fillRect(0, 0, 176, 236);
    // Cortinas de energía arremolinada y glifos flotantes
    for (let i = 0; i < 15; i++) {
      const x = 22 + i * 9.5;
      ctx.strokeStyle = `rgba(255,255,255,${0.12 + (i % 3) * 0.11})`;
      ctx.lineWidth = 1.8 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let v = 0; v <= 224; v += 10) ctx.lineTo(x + Math.sin(v * 0.068 + i * 0.9) * 6.5, v);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    ctx.save();
    inner();
    ctx.clip();
    ctx.fillStyle = 'rgba(6,3,10,0.88)';
    ctx.fillRect(0, 0, 176, 236);
    // Cadenas forjadas pesadas en aspa con brillo metálico y sombra
    for (const dir of [1, -1]) {
      const x0 = dir > 0 ? 20 : 156,
        x1 = dir > 0 ? 156 : 20;
      for (let i = 0; i <= 15; i++) {
        const t = i / 15;
        const x = x0 + (x1 - x0) * t,
          v = 8 + 166 * t;
        ctx.save();
        ctx.translate(x, v);
        ctx.rotate(dir > 0 ? 0.88 : -0.88);
        ell(ctx, 0, 0, i % 2 ? 4.8 : 8.6, i % 2 ? 8.6 : 4.8);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6.2;
        ctx.stroke();
        ctx.strokeStyle = i % 2 ? '#5a6a76' : '#a4b4be';
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,248,230,0.45)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    // Sello monumental octogonal de hierro forjado, bronce y gema carmesí
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const rx = 88 + Math.cos(a) * 33;
      const ry = 92 + Math.sin(a) * 33;
      i === 0 ? ctx.moveTo(rx, ry) : ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 56, 60, 120, 124, [
        [0, '#463846'],
        [0.5, '#1f1620'],
        [1, '#0b070c'],
      ]),
      INK,
      3.6,
    );
    // Aro rúnico de bronce carmesí
    ell(ctx, 88, 92, 26, 26);
    fillStroke(
      ctx,
      rgrad(ctx, 82, 98, 2, 26, [
        [0, '#6a243a'],
        [0.62, '#2d121d'],
        [1, '#12070d'],
      ]),
      '#d87492',
      3.8,
    );
    ell(ctx, 88, 92, 19.5, 19.5);
    ctx.strokeStyle = 'rgba(246,204,132,0.52)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // 8 remaches perimetrales dorados
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ell(ctx, 88 + Math.cos(a) * 28.5, 92 + Math.sin(a) * 28.5, 2.0, 2.0);
      fillStroke(ctx, '#e6c16c', INK, 0.9);
    }
    // Sigilo rúnico central del Inframundo (tridente/cerradura sellada)
    ctx.strokeStyle = '#ffd4e0';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(88, 77);
    ctx.lineTo(88, 106);
    ctx.moveTo(76, 92);
    ctx.lineTo(100, 92);
    ctx.moveTo(80, 84);
    ctx.lineTo(88, 77);
    ctx.lineTo(96, 84);
    ctx.stroke();
    ell(ctx, 88, 92, 4.4, 4.4);
    fillStroke(ctx, '#ff98b6', INK, 1.3);
  }
  reg(scene, `door${part[0].toUpperCase() + part.slice(1)}${side}_${b.id}`, c);
  ORIGINS[`door${side}`] = [side === 'E' ? (88 * K) / DOOR_W : (DOOR_W - 88 * K) / DOOR_W, (DOOR_V + (K / 2) * 88) / DOOR_H];
}

export function drawDoors(scene: Phaser.Scene, b: Biome) {
  (['E', 'W'] as const).forEach((s) => {
    door(scene, b, s, 'frame');
    door(scene, b, s, 'veil');
    door(scene, b, s, 'lock');
  });
}

// ═════════════ Capas de parallax de primer plano (siluetas orgánicas limpias) ═════════════
export function drawForeground(scene: Phaser.Scene, b: Biome) {
  const W = 2600,
    H = 360;
  const { c, ctx } = mkCanvas(W, H, 1.25);
  const r = rngf(b.id === 'erebus' ? 61 : b.id === 'oceanus' ? 62 : 63);
  ctx.fillStyle = '#020306';
  ctx.fillRect(0, H - 22, W, 22);

  if (b.id === 'oceanus') {
    // Siluetas suaves de frondas marinas en el borde inferior
    for (let i = 0; i < 42; i++) {
      const x = r() * W;
      const h = 42 + r() * 96;
      const lean = (r() - 0.5) * 44;
      ctx.fillStyle = '#020407';
      ctx.beginPath();
      ctx.moveTo(x - 6, H + 4);
      ctx.quadraticCurveTo(x + lean * 0.4 - 9, H - h * 0.55, x + lean, H - h);
      ctx.quadraticCurveTo(x + lean * 0.4 + 9, H - h * 0.52, x + 6, H + 4);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Siluetas bajas de maleza, helechos y copas oscuras en el borde inferior
    for (let i = 0; i < 56; i++) {
      const x = r() * W;
      const rx = 28 + r() * 64;
      const ry = 18 + r() * 42;
      ctx.fillStyle = '#020306';
      ell(ctx, x, H - 10 - r() * 18, rx, ry, (r() - 0.5) * 0.4);
      ctx.fill();
    }
    for (let i = 0; i < 65; i++) {
      const x = r() * W;
      const bh = 28 + r() * 58;
      const lean = (r() - 0.5) * 26;
      ctx.fillStyle = '#020306';
      ctx.beginPath();
      ctx.moveTo(x - 4, H);
      ctx.quadraticCurveTo(x + lean * 0.4, H - bh * 0.6, x + lean, H - bh);
      ctx.quadraticCurveTo(x + lean * 0.55 + 4, H - bh * 0.45, x + 4, H);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.fillStyle = lgrad(ctx, 0, H - 90, 0, H, [
    [0, 'rgba(2,3,6,0)'],
    [1, 'rgba(2,3,6,0.92)'],
  ]);
  ctx.fillRect(0, H - 90, W, 90);
  reg(scene, `fg_${b.id}`, c);
}

export function drawCanopy(scene: Phaser.Scene, b: Biome) {
  const W = 2600,
    H = 240;
  const { c, ctx } = mkCanvas(W, H, 1.25);
  const r = rngf(b.id === 'erebus' ? 71 : b.id === 'oceanus' ? 72 : 73);
  ctx.fillStyle = '#020306';
  ctx.fillRect(0, 0, W, 16);

  // Siluetas suaves de dosel superior (sin ramas rectas sueltas en el vacío)
  if (b.id !== 'oceanus') {
    for (let i = 0; i < 48; i++) {
      const x = (i / 48) * W + (r() - 0.5) * 40;
      const rx = 38 + r() * 68;
      const ry = 18 + r() * 34;
      ctx.fillStyle = '#020306';
      ell(ctx, x, 6 + r() * 18, rx, ry, (r() - 0.5) * 0.35);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 24; i++) {
      const x = (i / 24) * W + (r() - 0.5) * 60;
      const rx = 50 + r() * 75;
      const ry = 16 + r() * 28;
      ctx.fillStyle = '#020407';
      ell(ctx, x, 4 + r() * 14, rx, ry);
      ctx.fill();
    }
  }
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, 74, [
    [0, 'rgba(2,3,6,0.88)'],
    [1, 'rgba(2,3,6,0)'],
  ]);
  ctx.fillRect(0, 0, W, 74);
  reg(scene, `canopy_${b.id}`, c);
}

// ═════════════ Atrezo (objetos y obstáculos pictóricos integrados al plano 2:1) ═════════════
export function drawProps(scene: Phaser.Scene) {
  const S = 2;

  // ── Pilar con tentáculo (Océano) ──
  {
    const w = 160,
      h = 380;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 74,
      base = 342,
      top = 56,
      R = 37;
    isoShadow(ctx, cx, base + 4, 62, 26, 0.95, 0.68);
    // Pedestal escalonado
    ell(ctx, cx, base - 4, 54, 24);
    fillStroke(ctx, '#0a1418', INK, 3.4);
    ctx.beginPath();
    ctx.moveTo(cx - 54, base - 22);
    ctx.lineTo(cx - 54, base - 4);
    ctx.ellipse(cx, base - 4, 54, 24, 0, Math.PI, 0, true);
    ctx.lineTo(cx + 54, base - 22);
    ctx.ellipse(cx, base - 22, 54, 24, 0, 0, Math.PI, false);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 54, 0, cx + 54, 0, [
        [0, '#46686c'],
        [0.28, '#1a2e34'],
        [0.72, '#0b151a'],
        [1, '#04080b'],
      ]),
      INK,
      3.4,
    );
    ell(ctx, cx, base - 22, 54, 24);
    fillStroke(ctx, '#2c464c', INK, 3);

    // Fuste estriado con grano y humedad
    const colTop = top,
      colBot = base - 22;
    ctx.beginPath();
    ctx.moveTo(cx - R, colTop);
    ctx.lineTo(cx - R, colBot);
    ctx.ellipse(cx, colBot, R, R / 2.2, 0, Math.PI, 0, true);
    ctx.lineTo(cx + R, colTop);
    ctx.ellipse(cx, colTop, R, R / 2.2, 0, 0, Math.PI, false);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - R, 0, cx + R, 0, [
        [0, '#3e6268'],
        [0.2, '#1a2f36'],
        [0.65, '#0b151a'],
        [1, '#04070a'],
      ]),
      INK,
      3.8,
    );
    ctx.save();
    ctx.clip();
    // Estrías clásicas
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 2;
    for (const dx of [-24, -12, 0, 12, 24]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, colTop + 8);
      ctx.lineTo(cx + dx, colBot);
      ctx.stroke();
    }
    painterlyGrain(ctx, cx - R, colTop, R * 2, colBot - colTop, 701, 0.08, 90, '#90dcd4', '#030608');
    // Tentáculo musculoso con ventosas y brillo húmedo
    const pitch = 64;
    for (let k = -1; k < 6; k++) {
      ctx.beginPath();
      for (let t = -Math.PI / 2; t <= Math.PI / 2 + 0.001; t += 0.1) {
        const x = cx + Math.sin(t) * (R + 4);
        const y = colTop + 20 + k * pitch + (t + Math.PI / 2) * (pitch / (2 * Math.PI)) * 1.1 + Math.cos(t) * 8;
        t === -Math.PI / 2 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineWidth = 25 - k * 0.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 18 - k * 0.6;
      ctx.strokeStyle = lgrad(ctx, cx - R, 0, cx + R, 0, [
        [0, '#c8344c'],
        [0.28, '#7d182b'],
        [0.72, '#3a0b16'],
        [1, '#19050b'],
      ]);
      ctx.stroke();
      // Brillo húmedo especular sobre el lomo superior del tentáculo
      ctx.beginPath();
      for (let t = -Math.PI / 2 + 0.15; t <= 0.45; t += 0.1) {
        const x = cx + Math.sin(t) * (R + 3);
        const y = colTop + 15 + k * pitch + (t + Math.PI / 2) * (pitch / (2 * Math.PI)) * 1.1 + Math.cos(t) * 8;
        t === -Math.PI / 2 + 0.15 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      rimStroke(ctx, '#ff9aaa', 2.0, 0.55);
      // Ventosas sobre el lomo inferior del tentáculo
      for (let t = -0.9; t <= 0.9; t += 0.45) {
        const sx = cx + Math.sin(t) * (R - 2);
        const sy = colTop + 26 + k * pitch + (t + Math.PI / 2) * (pitch / (2 * Math.PI)) * 1.1 + Math.cos(t) * 8;
        ell(ctx, sx, sy, 4.6, 3.3, 0.25);
        fillStroke(ctx, '#d47c88', INK, 1.3);
        ell(ctx, sx, sy, 2.0, 1.4, 0.25);
        ctx.fillStyle = '#4e121e';
        ctx.fill();
      }
    }
    ctx.restore();
    // Filo de luz húmeda en el borde izquierdo de la columna
    ctx.beginPath();
    ctx.moveTo(cx - R + 2, colTop + 12);
    ctx.lineTo(cx - R + 2, colBot - 8);
    rimStroke(ctx, '#9ae6dc', 2.2, 0.52);

    // Percebes y corales bioluminiscentes incrustados en el pedestal
    for (const [bx, by, br, col] of [
      [cx - 38, base - 14, 5.2, '#b8b29c'],
      [cx - 30, base - 9, 4.0, '#d2cbb2'],
      [cx + 34, base - 16, 4.8, '#8d8876'],
      [cx - 22, base - 20, 3.6, '#58e2cc'],
      [cx + 24, base - 11, 3.4, '#58e2cc'],
    ] as [number, number, number, string][]) {
      ell(ctx, bx, by, br, br * 0.72);
      fillStroke(ctx, col, INK, 1.5);
    }

    // Capitel moldurado escalonado y grieta superior
    ell(ctx, cx, colTop + 8, R + 7, (R + 7) / 2.2);
    fillStroke(ctx, '#263e46', INK, 3.2);
    ell(ctx, cx, colTop, R + 9, (R + 9) / 2.2);
    fillStroke(
      ctx,
      lgrad(ctx, cx - R - 8, colTop - 16, cx + R + 8, colTop + 16, [
        [0, '#5a828c'],
        [0.5, '#34525c'],
        [1, '#14242a'],
      ]),
      INK,
      3.6,
    );
    ell(ctx, cx, colTop, R - 8, (R - 8) / 2.2);
    fillStroke(ctx, '#081216', INK, 2.2);
    reg(scene, 'pillar', c);
    ORIGINS.pillar = [cx / w, (base - 6) / h];
  }

  // ── Barril zunchado con algas (Océano) ──
  {
    const w = 94,
      h = 98;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 42;
    isoShadow(ctx, cx, 86, 30, 10, 0.8, 0.66);
    ctx.beginPath();
    ctx.moveTo(cx - 25, 22);
    ctx.bezierCurveTo(cx - 34, 40, cx - 34, 68, cx - 25, 82);
    ctx.ellipse(cx, 82, 25, 8.5, 0, Math.PI, 0, true);
    ctx.bezierCurveTo(cx + 34, 68, cx + 34, 40, cx + 25, 22);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 32, 0, cx + 32, 0, [
        [0, '#9c563f'],
        [0.35, '#623026'],
        [0.75, '#321414'],
        [1, '#18090b'],
      ]),
      INK,
      3.4,
    );
    ctx.save();
    ctx.clip();
    painterlyGrain(ctx, cx - 34, 20, 68, 68, 702, 0.08, 60, '#dfa078', '#0a0405');
    ctx.strokeStyle = 'rgba(0,0,0,0.52)';
    ctx.lineWidth = 1.7;
    for (let x = -22; x <= 22; x += 9) {
      ctx.beginPath();
      ctx.moveTo(cx + x, 16);
      ctx.lineTo(cx + x * 1.15, 88);
      ctx.stroke();
    }
    for (const y of [35, 67]) {
      ctx.fillStyle = lgrad(ctx, cx - 36, 0, cx + 36, 0, [
        [0, '#5a6d72'],
        [0.35, '#2b383d'],
        [1, '#101619'],
      ]);
      ctx.fillRect(cx - 36, y - 4.5, 72, 9);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(cx - 36, y - 4.5, 72, 9);
      for (const rx of [-20, -4, 14]) {
        ell(ctx, cx + rx, y, 1.8, 1.8);
        ctx.fillStyle = '#9db4ba';
        ctx.fill();
      }
    }
    ctx.restore();
    ell(ctx, cx, 22, 25, 8.5);
    fillStroke(ctx, '#562624', INK, 3.2);
    ell(ctx, cx, 22, 20, 6);
    fillStroke(ctx, '#140709', INK, 2.2);
    ctx.fillStyle = '#4e9162';
    [
      [-18, 24, 22],
      [-5, 22, 36],
      [10, 24, 28],
    ].forEach(([dx, y0, len]) => {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 4, y0);
      ctx.lineTo(cx + dx - 3, y0 + len);
      ctx.arc(cx + dx, y0 + len, 3.4, Math.PI, 0, true);
      ctx.lineTo(cx + dx + 4, y0);
      ctx.closePath();
      fillStroke(ctx, '#4f9466', INK, 1.6);
    });
    reg(scene, 'barrel', c);
    ORIGINS.barrel = [cx / w, 86 / h];
  }

  // ── Caja reforzada con herrajes ──
  {
    const w = 108,
      h = 104;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 48;
    isoShadow(ctx, cx, 88, 38, 12, 0.85, 0.66);
    // Cara izquierda iluminada
    poly(ctx, [
      [cx - 36, 40],
      [cx, 58],
      [cx, 90],
      [cx - 36, 72],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 36, 40, cx, 90, [
        [0, '#3a4950'],
        [1, '#1a2328'],
      ]),
      INK,
      3.4,
    );
    // Cara derecha sombreada
    poly(ctx, [
      [cx, 58],
      [cx + 36, 40],
      [cx + 36, 72],
      [cx, 90],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx, 58, cx + 36, 72, [
        [0, '#182126'],
        [1, '#090d11'],
      ]),
      INK,
      3.4,
    );
    // Tapa superior
    poly(ctx, [
      [cx, 22],
      [cx + 36, 40],
      [cx, 58],
      [cx - 36, 40],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 36, 22, cx + 36, 58, [
        [0, '#556770'],
        [1, '#263137'],
      ]),
      INK,
      3.4,
    );
    // Tablas y refuerzos diagonales
    ctx.strokeStyle = 'rgba(0,0,0,0.58)';
    ctx.lineWidth = 1.8;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 36, 40 + i * 8);
      ctx.lineTo(cx, 58 + i * 8);
      ctx.moveTo(cx + 36, 40 + i * 8);
      ctx.lineTo(cx, 58 + i * 8);
      ctx.stroke();
    }
    // Esquinas de bronce envejecido
    ctx.strokeStyle = '#b49246';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 35, 48);
    ctx.lineTo(cx - 35, 40);
    ctx.lineTo(cx - 26, 44.5);
    ctx.moveTo(cx - 8, 54);
    ctx.lineTo(cx, 58);
    ctx.lineTo(cx, 68);
    ctx.stroke();
    // Cerradura
    ctx.fillStyle = '#c4a04e';
    ctx.fillRect(cx - 3, 60, 6, 10);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - 3, 60, 6, 10);
    reg(scene, 'crate', c);
    ORIGINS.crate = [cx / w, 90 / h];
  }

  // ── Saco de lona ──
  {
    const w = 84,
      h = 74;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 38;
    isoShadow(ctx, cx, 64, 28, 9, 0.72, 0.62);
    ctx.beginPath();
    ctx.moveTo(cx - 12, 12);
    ctx.bezierCurveTo(cx - 35, 30, cx - 34, 62, cx - 16, 64);
    ctx.lineTo(cx + 16, 64);
    ctx.bezierCurveTo(cx + 34, 62, cx + 35, 30, cx + 12, 12);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 32, 10, cx + 32, 64, [
        [0, '#6a6758'],
        [0.45, '#3a3830'],
        [1, '#14130f'],
      ]),
      INK,
      3.4,
    );
    ctx.save();
    ctx.clip();
    painterlyGrain(ctx, cx - 34, 10, 68, 56, 703, 0.08, 45, '#c8c0a8', '#080705');
    ctx.restore();
    // Pliegues de tela y cuerda
    ctx.strokeStyle = '#c29c56';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(cx - 13, 15);
    ctx.quadraticCurveTo(cx, 22, cx + 13, 15);
    ctx.stroke();
    ell(ctx, cx, 42, 8.2, 8.2);
    fillStroke(ctx, '#d4d0b8', INK, 1.5);
    ell(ctx, cx - 3, 41, 2.2, 2.6);
    ell(ctx, cx + 3, 41, 2.2, 2.6);
    ctx.fillStyle = INK;
    ctx.fill();
    reg(scene, 'bag', c);
    ORIGINS.bag = [cx / w, 64 / h];
  }

  // ── Montón de oro con reflejos especulares ──
  {
    const w = 190,
      h = 106;
    const { c, ctx } = mkCanvas(w, h, S);
    const r = rngf(5);
    const cx = 88;
    isoShadow(ctx, cx, 88, 78, 16, 0.65, 0.64);
    const mound = () => {
      ctx.beginPath();
      ctx.moveTo(10, 86);
      ctx.bezierCurveTo(16, 48, 54, 16, cx, 12);
      ctx.bezierCurveTo(cx + 36, 16, cx + 72, 48, cx + 78, 86);
      ctx.closePath();
    };
    mound();
    fillStroke(ctx, '#5a3f0e', INK, 3.4);
    ctx.save();
    mound();
    ctx.clip();
    const cols = ['#f2ce58', '#d6a224', '#fae082', '#a87518', '#e2b238'];
    for (let i = 0; i < 290; i++) {
      const x = 10 + r() * 156;
      const y = 14 + Math.pow(r(), 0.7) * 74;
      ell(ctx, x, y, 7.6, 3.8, (r() - 0.5) * 0.6);
      ctx.fillStyle = cols[Math.floor(r() * cols.length)];
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,18,0,0.9)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // Destellos puntuales sobre las monedas superiores
    for (let i = 0; i < 16; i++) {
      const x = 36 + r() * 100;
      const y = 20 + r() * 44;
      ell(ctx, x, y, 2.2, 1.2);
      ctx.fillStyle = 'rgba(255,252,224,0.85)';
      ctx.fill();
    }
    ctx.fillStyle = lgrad(ctx, 0, 14, 0, 92, [
      [0, 'rgba(255,244,168,0.12)'],
      [0.55, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,0.58)'],
    ]);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    mound();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    reg(scene, 'gold', c);
    ORIGINS.gold = [cx / w, 86 / h];
  }

  // ── Timón de bronce envejecido ──
  {
    const w = 166,
      h = 176;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 78,
      cy = 72;
    isoShadow(ctx, cx, 158, 38, 10, 0.85, 0.65);
    poly(ctx, [
      [cx - 10, cy],
      [cx + 10, cy],
      [cx + 15, 158],
      [cx - 15, 158],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 15, 0, cx + 15, 0, [
        [0, '#443a26'],
        [0.5, '#241e14'],
        [1, '#100d09'],
      ]),
      INK,
      3.4,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const x1 = cx + Math.cos(a) * 63,
        y1 = cy + Math.sin(a) * 63;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11.5;
      ctx.stroke();
      ctx.strokeStyle = '#c49a34';
      ctx.lineWidth = 6.2;
      ctx.stroke();
      ell(ctx, x1, y1, 6.2, 6.2);
      fillStroke(ctx, '#e2bc58', INK, 2.6);
    }
    ell(ctx, cx, cy, 45, 45);
    ctx.lineWidth = 16;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 9.5;
    ctx.strokeStyle = lgrad(ctx, cx - 44, cy - 44, cx + 44, cy + 44, [
      [0, '#f4da8a'],
      [0.5, '#b88c2c'],
      [1, '#5e420e'],
    ]);
    ctx.stroke();
    ell(ctx, cx, cy, 14, 14);
    fillStroke(ctx, '#dfc066', INK, 3.2);
    reg(scene, 'wheel', c);
    ORIGINS.wheel = [cx / w, 158 / h];
  }

  // ── Farol gótico de calavera ──
  {
    const w = 68,
      h = 118;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 34;
    // Cadena forjada de eslabones
    for (let y = 2; y < 28; y += 7) {
      ell(ctx, cx, y + 3, 3.2, 4.6);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.6;
      ctx.stroke();
      ctx.strokeStyle = '#7e8f96';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    // Capucha gótica de hierro
    poly(ctx, [
      [cx, 22],
      [cx + 18, 36],
      [cx - 18, 36],
    ]);
    fillStroke(ctx, '#28363c', INK, 3);
    // Jaula de cristal luminoso
    poly(ctx, [
      [cx - 14, 36],
      [cx + 14, 36],
      [cx + 17, 48],
      [cx + 13, 82],
      [cx - 13, 82],
      [cx - 17, 48],
    ]);
    fillStroke(
      ctx,
      rgrad(ctx, cx, 58, 2, 32, [
        [0, 'rgba(255,248,215,0.96)'],
        [0.45, 'rgba(218,175,112,0.86)'],
        [0.82, 'rgba(85,115,96,0.88)'],
        [1, 'rgba(18,34,32,0.94)'],
      ]),
      INK,
      3.6,
    );
    drawFlame(ctx, cx, 78, 16, 30, '#e87e30', '#ffc458', '#fffce0');
    // Capucha gótica con aguja de bronce verdoso
    ctx.beginPath();
    ctx.moveTo(cx, 15);
    ctx.lineTo(cx, 24);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = '#6da69a';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Barrotes verticales y celosía gótica en rombos
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    for (const x of [cx - 12, cx, cx + 12]) {
      ctx.beginPath();
      ctx.moveTo(x, 36);
      ctx.lineTo(x * 0.96 + cx * 0.04, 82);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(18,24,28,0.65)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 12, 46);
    ctx.lineTo(cx, 58);
    ctx.lineTo(cx + 12, 46);
    ctx.moveTo(cx - 12, 68);
    ctx.lineTo(cx, 58);
    ctx.lineTo(cx + 12, 68);
    ctx.stroke();
    // Base y calavera colgante
    ctx.fillStyle = '#202e34';
    ctx.fillRect(cx - 15, 82, 30, 7);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(cx - 15, 82, 30, 7);
    ell(ctx, cx, 100, 10.5, 9.5);
    fillStroke(
      ctx,
      rgrad(ctx, cx - 3, 97, 1, 12, [
        [0, '#f4f0e4'],
        [1, '#9ca8a4'],
      ]),
      INK,
      2.8,
    );
    for (const ex of [cx - 4, cx + 4]) {
      ell(ctx, ex, 100, 2.7, 3.3);
      ctx.fillStyle = INK;
      ctx.fill();
    }
    reg(scene, 'lantern', c);
    ORIGINS.lantern = [0.5, 0];
  }

  // ── Árbol monumental de Erebo (copa pictórica de hojas orgánicas + corteza retorcida) ──
  {
    const w = 276,
      h = 430;
    const { c, ctx } = mkCanvas(w, h, S);
    const r = rngf(7);
    const cx = 132,
      base = 392;
    isoShadow(ctx, cx, base + 6, 82, 30, 0.95, 0.7);

    // Raíces nudosas que abrazan el suelo isométrico
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.28;
      const rx = cx + Math.cos(a) * 66,
        ry = base - 2 + Math.sin(a) * 22;
      ctx.beginPath();
      ctx.moveTo(cx - 12, base - 48);
      ctx.quadraticCurveTo(cx + Math.cos(a) * 34, base - 12, rx, ry);
      ctx.lineTo(rx + 7, ry + 3);
      ctx.quadraticCurveTo(cx + Math.cos(a) * 36, base - 2, cx + 12, base - 42);
      ctx.closePath();
      fillStroke(
        ctx,
        lgrad(ctx, cx - 50, base - 40, cx + 50, base + 10, [
          [0, '#3e3352'],
          [0.5, '#20192c'],
          [1, '#0c0912'],
        ]),
        INK,
        3,
      );
    }

    // Tronco retorcido con corteza profunda y filo lunar izquierdo
    ctx.beginPath();
    ctx.moveTo(cx - 38, base - 16);
    ctx.bezierCurveTo(cx - 26, base - 125, cx - 32, base - 230, cx - 16, 152);
    ctx.lineTo(cx + 18, 152);
    ctx.bezierCurveTo(cx + 34, base - 230, cx + 28, base - 125, cx + 38, base - 16);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 38, 0, cx + 38, 0, [
        [0, '#4a3d62'],
        [0.32, '#272038'],
        [0.72, '#141020'],
        [1, '#08060e'],
      ]),
      INK,
      3.8,
    );
    ctx.save();
    ctx.clip();
    painterlyGrain(ctx, cx - 40, 150, 80, base - 160, 710, 0.08, 80, '#b5a8e0', '#05040a');
    inkHatch(ctx, cx + 6, 160, 32, base - 180, 6, -0.55, 0.34, 1.2);
    ctx.strokeStyle = 'rgba(4,4,9,0.68)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const gx = cx - 26 + r() * 48;
      ctx.beginPath();
      ctx.moveTo(gx, base - 26);
      ctx.bezierCurveTo(gx + 7, base - 120, gx - 7, base - 210, gx + 3, 160);
      ctx.stroke();
    }
    ctx.restore();
    // Corteza profunda con grietas esculpidas, nudo hueco y vetas de savia arcana
    ctx.beginPath();
    ctx.moveTo(cx - 32, base - 26);
    ctx.bezierCurveTo(cx - 22, base - 125, cx - 28, base - 225, cx - 14, 162);
    rimStroke(ctx, '#d4c8ff', 2.2, 0.52);

    // Hueco nudoso tallado en el corazón del tronco con tenue brillo violeta
    ell(ctx, cx - 4, base - 118, 9.5, 16, 0.08);
    fillStroke(ctx, '#090710', INK, 2.4);
    ell(ctx, cx - 4, base - 118, 4.2, 7.5, 0.08);
    ctx.fillStyle = 'rgba(154,132,248,0.34)';
    ctx.fill();

    // Veta rúnica de savia bioluminiscente serpenteando por la corteza
    ctx.strokeStyle = 'rgba(164,148,255,0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 12, base - 44);
    ctx.bezierCurveTo(cx - 16, base - 90, cx + 6, base - 140, cx - 4, base - 200);
    ctx.stroke();

    // Pequeños helechos oscuros y musgo junto a las raíces
    for (const [fx, fy, fr] of [
      [cx - 46, base - 4, 10],
      [cx + 42, base - 6, 9],
      [cx - 18, base + 4, 8],
    ]) {
      ell(ctx, fx, fy, fr, fr * 0.45, -0.15);
      fillStroke(ctx, '#284a3c', INK, 1.5);
    }

    // Hongos bioluminiscentes pegados al tronco con halo suave
    for (const [hx, hy, hr] of [
      [cx - 24, base - 95, 8.5],
      [cx - 20, base - 83, 6.2],
      [cx + 18, base - 150, 7.4],
    ]) {
      ell(ctx, hx, hy, hr * 1.4, hr * 0.8);
      ctx.fillStyle = 'rgba(176,154,255,0.22)';
      ctx.fill();
      ell(ctx, hx, hy, hr, hr * 0.48);
      fillStroke(ctx, '#b8a8f4', INK, 1.8);
    }

    // Ramas principales nudosas
    for (const [sx, y, a] of [
      [-1, 200, 2.58],
      [1, 182, 0.52],
      [-1, 146, 2.28],
      [1, 136, 0.82],
    ] as [number, number, number][]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * 10, y + 12);
      ctx.quadraticCurveTo(cx + sx * 54, y - 10, cx + Math.cos(a) * 98, y - 42 + Math.sin(a) * -18);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = '#2d243c';
      ctx.lineWidth = 8.5;
      ctx.stroke();
    }

    // Copa pictórica de follaje orgánico en capas (reemplaza los círculos planos)
    const leafPal = {
      deep: '#141026',
      mid: '#261e44',
      light: '#453870',
      rim: '#b6a8ec',
    };
    const backClusters: [number, number, number, number, number][] = [
      [cx - 64, 142, 62, 46, 721],
      [cx + 68, 138, 64, 48, 722],
      [cx, 158, 72, 48, 723],
    ];
    for (const [bx, by, rx, ry, sd] of backClusters) {
      drawLeafCluster(ctx, bx, by, rx, ry, { ...leafPal, mid: '#1e1836', light: '#342a56' }, sd, 30);
    }
    const frontClusters: [number, number, number, number, number][] = [
      [cx - 42, 90, 58, 46, 724],
      [cx + 42, 88, 60, 46, 725],
      [cx, 108, 78, 56, 726],
      [cx - 6, 56, 54, 40, 727],
    ];
    for (const [bx, by, rx, ry, sd] of frontClusters) {
      drawLeafCluster(ctx, bx, by, rx, ry, leafPal, sd, 38);
    }
    // Motas de floración lila atrapadas en la copa
    for (let i = 0; i < 24; i++) {
      const bx = cx - 95 + r() * 190,
        by = 36 + r() * 135;
      if (Math.hypot(bx - cx, (by - 106) * 1.3) > 105) continue;
      ell(ctx, bx, by, 3.4, 2.2, r() * 3);
      ctx.fillStyle = r() < 0.5 ? 'rgba(220,164,242,0.68)' : 'rgba(170,192,255,0.58)';
      ctx.fill();
    }
    reg(scene, 'tree', c);
    ORIGINS.tree = [cx / w, base / h];
  }

  // ── Sarcófago de piedra tallada (Erebo) ──
  {
    const w = 148,
      h = 104;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 66;
    isoShadow(ctx, cx, 86, 56, 16, 0.85, 0.68);
    // Cara izquierda iluminada
    poly(ctx, [
      [cx - 52, 46],
      [cx, 72],
      [cx, 90],
      [cx - 52, 64],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 52, 46, cx, 90, [
        [0, '#3e3c5c'],
        [1, '#1d1c30'],
      ]),
      INK,
      3.4,
    );
    // Cara derecha sombreada
    poly(ctx, [
      [cx, 72],
      [cx + 52, 46],
      [cx + 52, 64],
      [cx, 90],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx, 72, cx + 52, 64, [
        [0, '#1e1d30'],
        [1, '#0d0c18'],
      ]),
      INK,
      3.4,
    );
    // Tapa biselada
    poly(ctx, [
      [cx, 20],
      [cx + 52, 46],
      [cx, 72],
      [cx - 52, 46],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 52, 20, cx + 52, 72, [
        [0, '#5a587a'],
        [0.55, '#3b3a54'],
        [1, '#222134'],
      ]),
      INK,
      3.4,
    );
    ctx.save();
    ctx.clip();
    painterlyGrain(ctx, cx - 52, 20, 104, 54, 730, 0.08, 60, '#cfc8f0', '#070710');
    ctx.restore();
    // Arcos góticos esculpidos en las caras laterales del sarcófago
    for (let i = 0; i < 3; i++) {
      const t0 = 0.16 + i * 0.28;
      const lx = cx - 52 + 52 * t0;
      const ly = 54 + 26 * t0;
      ctx.strokeStyle = 'rgba(8,8,16,0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(lx + 6, ly + 4, 5.2, Math.PI, 0);
      ctx.lineTo(lx + 11.2, ly + 13);
      ctx.moveTo(lx + 0.8, ly + 4);
      ctx.lineTo(lx + 0.8, ly + 10);
      ctx.stroke();

      const rx = cx + 52 * t0;
      const ry = 76 - 26 * t0;
      ctx.beginPath();
      ctx.arc(rx + 6, ry - 4, 4.8, Math.PI, 0);
      ctx.stroke();
    }
    // Broches de bronce en las esquinas de la tapa
    for (const [bx, by] of [
      [cx - 46, 46],
      [cx, 69],
      [cx + 46, 46],
    ]) {
      ell(ctx, bx, by, 3.6, 2.4);
      fillStroke(ctx, '#cfa85a', INK, 1.3);
    }
    // Moldura interior y figura yacente con espada ceremonial
    poly(ctx, [
      [cx, 28],
      [cx + 39, 46],
      [cx, 63],
      [cx - 39, 46],
    ]);
    ctx.strokeStyle = 'rgba(5,5,12,0.78)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ell(ctx, cx - 14, 41, 6.8, 5.4);
    fillStroke(ctx, '#727096', INK, 1.9);
    poly(ctx, [
      [cx - 7, 43],
      [cx + 25, 52],
      [cx + 18, 59],
      [cx - 9, 50],
    ]);
    fillStroke(ctx, '#686688', INK, 1.9);
    // Espada en relieve dorado sobre la efigie
    ctx.strokeStyle = '#dfbe74';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 4, 45);
    ctx.lineTo(cx + 20, 54);
    ctx.moveTo(cx + 1, 43);
    ctx.lineTo(cx - 2, 50);
    ctx.stroke();
    // Filo de luz superior-izquierdo, grietas en mármol, hoja de oro y musgo
    ctx.beginPath();
    ctx.moveTo(cx - 50, 46);
    ctx.lineTo(cx, 22);
    rimStroke(ctx, '#d4ceff', 2.0, 0.55);
    ctx.strokeStyle = 'rgba(232,198,122,0.58)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 34, 46);
    ctx.lineTo(cx, 30);
    ctx.lineTo(cx + 34, 46);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(10,10,18,0.68)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + 14, 34);
    ctx.lineTo(cx + 22, 42);
    ctx.lineTo(cx + 18, 52);
    ctx.stroke();
    ell(ctx, cx - 32, 66, 9, 4.2, 0.35);
    ctx.fillStyle = 'rgba(56,92,64,0.72)';
    ctx.fill();
    ell(ctx, cx - 22, 71, 6.5, 3.0, 0.25);
    ctx.fillStyle = 'rgba(72,116,78,0.66)';
    ctx.fill();
    reg(scene, 'casket', c);
    ORIGINS.casket = [cx / w, 82 / h];
  }

  // ── Setas bioluminiscentes (Erebo) ──
  {
    const w = 72,
      h = 52;
    const { c, ctx } = mkCanvas(w, h, S);
    isoShadow(ctx, 36, 44, 24, 7, 0.45, 0.5);
    // Halo sutil sobre el suelo
    ctx.fillStyle = rgrad(ctx, 36, 36, 2, 30, [
      [0, 'rgba(170,136,245,0.28)'],
      [1, 'rgba(170,136,245,0)'],
    ]);
    ctx.fillRect(4, 10, 64, 42);
    const caps: [number, number, number, string, string][] = [
      [20, 30, 11, '#9c7cc4', '#503b72'],
      [38, 34, 14, '#7d68b0', '#3d3062'],
      [54, 28, 9, '#b89ad8', '#5c4882'],
    ];
    for (const [x, y, rr, colHi, colLo] of caps) {
      ctx.beginPath();
      ctx.moveTo(x - rr * 0.28, y);
      ctx.quadraticCurveTo(x - rr * 0.36, y + 7, x - rr * 0.3, y + 14);
      ctx.lineTo(x + rr * 0.3, y + 14);
      ctx.quadraticCurveTo(x + rr * 0.34, y + 7, x + rr * 0.28, y);
      ctx.closePath();
      fillStroke(ctx, '#d4cbb8', INK, 2.2);
      ctx.beginPath();
      ctx.ellipse(x, y, rr, rr * 0.72, 0, Math.PI, 0);
      ctx.closePath();
      fillStroke(
        ctx,
        lgrad(ctx, x - rr, y - rr, x + rr, y, [
          [0, colHi],
          [1, colLo],
        ]),
        INK,
        2.5,
      );
      ctx.fillStyle = 'rgba(240,234,255,0.7)';
      ell(ctx, x - rr * 0.32, y - rr * 0.36, rr * 0.2, rr * 0.14);
      ctx.fill();
      ell(ctx, x + rr * 0.18, y - rr * 0.22, rr * 0.12, rr * 0.1);
      ctx.fill();
    }
    reg(scene, 'shrooms', c);
    ORIGINS.shrooms = [0.5, 44 / h];
  }

  // ── Lápidas erosionadas (Campos de Lamento) ──
  for (const v of [0, 1]) {
    const w = 92,
      h = 108;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 40;
    isoShadow(ctx, cx, 94, 28, 9, 0.9, 0.65);
    ctx.save();
    ctx.translate(cx, 0);
    ctx.rotate(v ? -0.11 : 0.05);
    ctx.translate(-cx, 0);
    // Espesor lateral sombreado para dar volumen 3D isométrico
    if (v === 0) {
      ctx.beginPath();
      ctx.moveTo(cx - 17, 94);
      ctx.lineTo(cx - 17, 38);
      ctx.arc(cx + 5, 38, 22, Math.PI, 0);
      ctx.lineTo(cx + 27, 94);
      ctx.closePath();
      fillStroke(ctx, '#262420', INK, 3);
      ctx.beginPath();
      ctx.moveTo(cx - 22, 94);
      ctx.lineTo(cx - 22, 38);
      ctx.arc(cx, 38, 22, Math.PI, 0);
      ctx.lineTo(cx + 22, 94);
      ctx.closePath();
    } else {
      poly(ctx, [
        [cx - 16, 94],
        [cx - 16, 32],
        [cx - 26, 32],
        [cx - 26, 20],
        [cx - 8, 20],
        [cx - 8, 8],
        [cx + 8, 8],
        [cx + 8, 20],
        [cx + 26, 20],
        [cx + 26, 32],
        [cx + 16, 32],
        [cx + 16, 94],
      ]);
    }
    fillStroke(
      ctx,
      lgrad(ctx, cx - 24, 10, cx + 24, 94, [
        [0, '#9a958a'],
        [0.45, '#68645b'],
        [1, '#32302a'],
      ]),
      INK,
      3.4,
    );
    ctx.save();
    ctx.clip();
    painterlyGrain(ctx, cx - 26, 8, 52, 86, 740 + v, 0.09, 50, '#dcd6c8', '#141210');
    ctx.restore();
    ctx.strokeStyle = 'rgba(8,8,10,0.55)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 10, 46 + i * 10);
      ctx.lineTo(cx + 10, 46 + i * 10);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx + 4, 22);
    ctx.lineTo(cx + 12, 42);
    ctx.lineTo(cx + 8, 58);
    ctx.stroke();
    ctx.fillStyle = 'rgba(64,92,56,0.68)';
    ctx.fillRect(cx - 20, 80, 14, 11);
    ctx.fillRect(cx + 6, 86, 16, 8);
    ctx.restore();
    reg(scene, 'grave' + v, c);
    ORIGINS['grave' + v] = [cx / w, 94 / h];
  }

  // ── Espino siniestro (obstáculo, Campos) ──
  {
    const w = 152,
      h = 108;
    const { c, ctx } = mkCanvas(w, h, S);
    const r = rngf(9);
    const cx = 70;
    isoShadow(ctx, cx, 92, 58, 17, 0.72, 0.68);
    ell(ctx, cx, 62, 55, 31);
    fillStroke(
      ctx,
      rgrad(ctx, cx - 14, 48, 6, 56, [
        [0, '#2c2219'],
        [0.65, '#18120d'],
        [1, '#090706'],
      ]),
      INK,
      3.4,
    );
    ctx.lineCap = 'round';
    for (let i = 0; i < 78; i++) {
      const a = r() * Math.PI * 2,
        l = 20 + r() * 42;
      const x0 = cx + (r() - 0.5) * 72,
        y0 = 52 + (r() - 0.5) * 36;
      ctx.strokeStyle = r() < 0.45 ? '#463526' : '#241a12';
      ctx.lineWidth = 2.2 + r() * 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + Math.cos(a + 0.5) * l * 0.5, y0 + Math.sin(a + 0.5) * l * 0.5, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l * 0.6);
      ctx.stroke();
      ctx.strokeStyle = '#9e8c76';
      ctx.lineWidth = 1.5;
      const tx = x0 + Math.cos(a) * l * 0.5,
        ty = y0 + Math.sin(a) * l * 0.3;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + Math.cos(a + 1.5) * 5.5, ty + Math.sin(a + 1.5) * 5.5);
      ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      ell(ctx, cx + (r() - 0.5) * 82, 52 + (r() - 0.5) * 40, 2.8, 2.8);
      fillStroke(ctx, '#88202c', INK, 1.2);
    }
    reg(scene, 'thorn', c);
    ORIGINS.thorn = [cx / w, 88 / h];
  }

  // ── Árbol muerto retorcido (Campos — ramas orgánicas ahusadas y corteza nudosa) ──
  {
    const w = 236,
      h = 348;
    const { c, ctx } = mkCanvas(w, h, S);
    const r = rngf(17);
    const cx = 112,
      base = 320;
    isoShadow(ctx, cx, base + 4, 52, 18, 1.0, 0.68);

    // Dibuja una rama orgánica curvada y ahusada (polígono suave, nunca palitos con punta redonda)
    const drawGnarledLimb = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      cx1: number,
      cy1: number,
      w0: number,
      w1: number,
      colA: string,
      colB: string,
    ) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      ctx.beginPath();
      ctx.moveTo(x0 + nx * w0 * 0.5, y0 + ny * w0 * 0.5);
      ctx.quadraticCurveTo(cx1 + nx * (w0 + w1) * 0.28, cy1 + ny * (w0 + w1) * 0.28, x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
      ctx.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
      ctx.quadraticCurveTo(cx1 - nx * (w0 + w1) * 0.28, cy1 - ny * (w0 + w1) * 0.28, x0 - nx * w0 * 0.5, y0 - ny * w0 * 0.5);
      ctx.closePath();
      fillStroke(
        ctx,
        lgrad(ctx, x0 - w0, y0, x1 + w0, y1, [
          [0, colA],
          [1, colB],
        ]),
        INK,
        2.6,
      );
      // Filo de luz cenicienta en el borde izquierdo de la rama
      if (w0 >= 7) {
        ctx.beginPath();
        ctx.moveTo(x0 + nx * w0 * 0.34, y0 + ny * w0 * 0.34);
        ctx.quadraticCurveTo(cx1 + nx * (w0 + w1) * 0.18, cy1 + ny * (w0 + w1) * 0.18, x1, y1);
        rimStroke(ctx, '#cec4b4', 1.2, 0.38);
      }
    };

    // Raíces retorcidas abrazando la tierra
    for (const [rx, ry, crx, cry] of [
      [cx - 48, base + 2, cx - 22, base - 16],
      [cx + 46, base + 1, cx + 22, base - 16],
      [cx - 24, base + 10, cx - 10, base - 12],
      [cx + 22, base + 9, cx + 10, base - 10],
    ]) {
      drawGnarledLimb(cx, base - 32, rx, ry, crx, cry, 16, 3.5, '#4c4036', '#181410');
    }

    // Ramas principales y secundarias retorcidas con puntas afiladas
    const limbs: [number, number, number, number, number, number, number, number][] = [
      // Tronco principal curvado
      [cx, base - 12, cx - 6, 152, cx - 16, 232, 34, 15],
      // Brazo izquierdo mayor
      [cx - 6, 198, cx - 78, 108, cx - 52, 166, 17, 4],
      [cx - 44, 150, cx - 98, 134, cx - 74, 148, 9.5, 2],
      [cx - 56, 132, cx - 66, 62, cx - 74, 96, 8.5, 1.8],
      // Brazo derecho mayor
      [cx + 2, 184, cx + 82, 104, cx + 48, 156, 16, 3.6],
      [cx + 46, 142, cx + 102, 132, cx + 76, 142, 8.8, 1.8],
      [cx + 58, 124, cx + 72, 58, cx + 52, 88, 7.6, 1.8],
      // Copa central nudosa
      [cx - 6, 156, cx - 18, 44, cx + 14, 98, 14, 2.4],
      [cx - 2, 104, cx + 30, 34, cx + 18, 72, 8.6, 1.8],
      [cx - 8, 92, cx - 44, 38, cx - 28, 66, 7.4, 1.6],
    ];
    for (const [x0, y0, x1, y1, mx0, my0, w0, w1] of limbs) {
      drawGnarledLimb(x0, y0, x1, y1, mx0, my0, w0, w1, '#584a3e', '#1c1713');
    }
    // Grietas de corteza y nudo hueco oscuro en el tronco
    ctx.strokeStyle = 'rgba(8,6,5,0.68)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const gx = cx - 12 + r() * 20;
      ctx.beginPath();
      ctx.moveTo(gx, base - 26);
      ctx.quadraticCurveTo(gx - 5, base - 82, gx + 2, 170);
      ctx.stroke();
    }
    ell(ctx, cx - 5, base - 88, 6.5, 10.5, -0.1);
    fillStroke(ctx, '#0c0908', INK, 1.8);
    // Hojas secas solitarias colgando de un par de ramas
    for (const [lx, ly] of [
      [cx - 72, 114],
      [cx + 76, 110],
      [cx + 26, 44],
    ]) {
      ell(ctx, lx, ly, 4.2, 2.2, 0.5);
      fillStroke(ctx, '#6b5344', INK, 1.1);
    }
    reg(scene, 'deadtree', c);
    ORIGINS.deadtree = [cx / w, base / h];
  }

  // ── Urna funeraria griega ──
  {
    const w = 74,
      h = 84;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 34;
    isoShadow(ctx, cx, 75, 21, 7.5, 0.72, 0.62);
    ctx.beginPath();
    ctx.moveTo(cx - 10, 14);
    ctx.bezierCurveTo(cx - 30, 24, cx - 26, 58, cx - 12, 73);
    ctx.lineTo(cx + 12, 73);
    ctx.bezierCurveTo(cx + 26, 58, cx + 30, 24, cx + 10, 14);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 26, 0, cx + 26, 0, [
        [0, '#c48a54'],
        [0.45, '#82522e'],
        [1, '#321c10'],
      ]),
      INK,
      3.2,
    );
    ell(ctx, cx, 14, 13, 5);
    fillStroke(ctx, '#5c3a22', INK, 2.6);
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 21, 38);
    ctx.quadraticCurveTo(cx, 44, cx + 21, 38);
    ctx.stroke();
    ctx.strokeStyle = '#ebd094';
    ctx.lineWidth = 1.7;
    for (let x = -14; x <= 14; x += 7) {
      ctx.beginPath();
      ctx.moveTo(cx + x, 46);
      ctx.lineTo(cx + x, 54);
      ctx.lineTo(cx + x + 4, 54);
      ctx.stroke();
    }
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + s * 22, 30, 8, s > 0 ? -1.2 : 1.9, s > 0 ? 1.2 : 4.3);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.4;
      ctx.stroke();
      ctx.strokeStyle = '#9a683c';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    reg(scene, 'urnprop', c);
    ORIGINS.urnprop = [cx / w, 74 / h];
  }

  // ── Columna rota con escombros en base ──
  {
    const w = 104,
      h = 158;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 46;
    isoShadow(ctx, cx, 144, 38, 13, 0.9, 0.68);
    ell(ctx, cx, 134, 35, 13.5);
    fillStroke(ctx, '#262426', INK, 3.2);
    ctx.beginPath();
    ctx.moveTo(cx - 23, 134);
    ctx.lineTo(cx - 23, 40);
    ctx.lineTo(cx - 10, 26);
    ctx.lineTo(cx + 4, 44);
    ctx.lineTo(cx + 15, 22);
    ctx.lineTo(cx + 23, 50);
    ctx.lineTo(cx + 23, 134);
    ctx.ellipse(cx, 134, 23, 9.5, 0, 0, Math.PI);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 23, 0, cx + 23, 0, [
        [0, '#9c9588'],
        [0.42, '#625e56'],
        [1, '#262422'],
      ]),
      INK,
      3.4,
    );
    ctx.save();
    ctx.clip();
    painterlyGrain(ctx, cx - 24, 22, 48, 114, 750, 0.08, 55, '#e6dfd2', '#100e0d');
    ctx.restore();
    // Estrías clásicas con filo iluminado y hiedra trepadora
    for (let x = -14; x <= 14; x += 7) {
      ctx.strokeStyle = 'rgba(0,0,0,0.52)';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(cx + x, 48);
      ctx.lineTo(cx + x, 130);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244,238,224,0.22)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx + x - 1.5, 50);
      ctx.lineTo(cx + x - 1.5, 128);
      ctx.stroke();
    }
    // Enredadera y musgo abrazando la base de la columna rota
    ctx.strokeStyle = '#385c38';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 22, 132);
    ctx.bezierCurveTo(cx - 12, 114, cx + 6, 108, cx + 16, 86);
    ctx.stroke();
    for (const [vx, vy] of [
      [cx - 16, 122],
      [cx - 6, 113],
      [cx + 5, 104],
      [cx + 13, 92],
    ]) {
      ell(ctx, vx, vy, 4.5, 2.6, -0.4);
      fillStroke(ctx, '#4d7a48', INK, 1.1);
    }
    // Pequeños fragmentos de mármol caídos junto a la base
    for (const [rx, ry, rw, rh] of [
      [cx - 32, 140, 8.5, 5.2],
      [cx + 26, 139, 9.5, 5.4],
      [cx + 16, 146, 6.5, 4.2],
      [cx - 12, 147, 5.5, 3.6],
    ]) {
      ell(ctx, rx, ry, rw, rh, 0.2);
      fillStroke(ctx, '#7e776c', INK, 1.8);
    }
    reg(scene, 'column', c);
    ORIGINS.column = [cx / w, 140 / h];
  }

  // ── Brasero ritual de hierro y basalto con fuego vivo ──
  {
    const w = 104,
      h = 122;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 48;
    isoShadow(ctx, cx, 108, 32, 11, 0.85, 0.68);
    // Halo cálido de fuego contenido dentro del lienzo del brasero
    ctx.fillStyle = rgrad(ctx, cx, 44, 4, 40, [
      [0, 'rgba(255,172,72,0.38)'],
      [0.5, 'rgba(235,98,32,0.14)'],
      [1, 'rgba(235,98,32,0)'],
    ]);
    ctx.fillRect(0, 0, w, 92);
    // Base y columna de hierro forjado
    ell(ctx, cx, 104, 22, 8);
    fillStroke(ctx, '#242530', INK, 3);
    poly(ctx, [
      [cx - 15, 104],
      [cx + 15, 104],
      [cx + 8, 66],
      [cx - 8, 66],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 15, 66, cx + 15, 104, [
        [0, '#505264'],
        [0.45, '#2b2c38'],
        [1, '#121218'],
      ]),
      INK,
      3.2,
    );
    // Cuenco esculpido con borde iluminado por las brasas
    ctx.beginPath();
    ctx.moveTo(cx - 32, 46);
    ctx.quadraticCurveTo(cx - 28, 72, cx, 72);
    ctx.quadraticCurveTo(cx + 28, 72, cx + 32, 46);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 32, 46, cx + 32, 72, [
        [0, '#78686c'],
        [0.35, '#424250'],
        [0.75, '#22222c'],
        [1, '#101016'],
      ]),
      INK,
      3.4,
    );
    // Garras de bronce esculpidas en la base del brasero
    for (const [fx, fy] of [
      [cx - 19, 105],
      [cx, 109],
      [cx + 19, 105],
    ]) {
      ell(ctx, fx, fy, 4.6, 3.0);
      fillStroke(ctx, '#7e6a50', INK, 1.8);
    }
    // Banda de remaches y runas de latón
    ctx.strokeStyle = '#c89b4e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 27, 56);
    ctx.quadraticCurveTo(cx, 62, cx + 27, 56);
    ctx.stroke();
    for (const rx of [-18, -9, 0, 9, 18]) {
      const ry = 57.2 + (1 - Math.abs(rx) / 26) * 2.2;
      ell(ctx, cx + rx, ry, 1.8, 1.8);
      fillStroke(ctx, '#f4d382', INK, 0.75);
    }

    ell(ctx, cx, 46, 32, 9.5);
    fillStroke(ctx, '#1b1112', INK, 3.2);
    // Lecho de brasas incandescentes con carbones agrietados
    ell(ctx, cx, 46, 24, 6.8);
    ctx.fillStyle = rgrad(ctx, cx, 46, 2, 24, [
      [0, '#ffc454'],
      [0.55, '#c4421a'],
      [1, '#4a1410'],
    ]);
    ctx.fill();
    for (const [bx, by, br] of [
      [cx - 11, 46.5, 4.5],
      [cx + 9, 47, 4.8],
      [cx - 1, 48.2, 5.2],
    ]) {
      ell(ctx, bx, by, br, br * 0.55);
      fillStroke(ctx, '#381512', INK, 1.1);
    }
    // Llama pictórica multicapa
    drawFlame(ctx, cx, 46, 30, 38, '#dc5a1e', '#ffa438', '#fff5cc');
    // Chispas ascendentes
    for (const [sx, sy, sr] of [
      [cx - 12, 18, 1.8],
      [cx + 10, 12, 1.5],
      [cx - 3, 6, 1.4],
      [cx + 5, 22, 1.3],
    ]) {
      ell(ctx, sx, sy, sr, sr);
      ctx.fillStyle = '#ffe89a';
      ctx.fill();
    }
    reg(scene, 'brazier', c);
    ORIGINS.brazier = [cx / w, 106 / h];
  }

  // ── Mota de polvo ambiental (núcleo suave + halo difuso para paralaje en cámaras) ──
  {
    const { c, ctx } = mkCanvas(28, 28);
    ctx.fillStyle = rgrad(ctx, 14, 14, 0, 14, [
      [0, 'rgba(255,255,255,0.95)'],
      [0.24, 'rgba(255,255,255,0.58)'],
      [0.58, 'rgba(255,255,255,0.16)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(0, 0, 28, 28);
    reg(scene, 'dust_mote', c);
  }
}
