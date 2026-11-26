// ───────────────────────────────────────────────────────────────
//  Arte procedural de personajes, enemigos, efectos e iconos
//  Fantasía oscura pictórica con bordes de tinta fuertes, luz clave
//  arriba-izquierda, rim lighting y sombras isométricas integradas.
// ───────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import { VIEW_W, VIEW_H } from './config';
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
  drawFlame,
} from './artutil';
import {
  drawBackground,
  drawDoors,
  drawProps,
  drawForeground,
  drawCanopy,
  drawAtmosphere,
  BIOMES,
  ORIGINS,
} from './art_env';

const S = 2;
type Ctx = CanvasRenderingContext2D;

// ═════════════ MELINOË ═════════════
function drawMelinoe(scene: Phaser.Scene) {
  const HAIR_TOP = '#322b49';
  const HAIR_MID = '#1d182d';
  const HAIR_DEEP = '#0d0b17';

  // Cabeza (frontal)
  {
    const { c, ctx } = mkCanvas(48, 58, S);

    // Volumen posterior de la melena con degradado iluminado desde arriba-izquierda
    ell(ctx, 24, 30, 22, 25);
    fillStroke(
      ctx,
      lgrad(ctx, 4, 6, 44, 54, [
        [0, HAIR_TOP],
        [0.52, HAIR_MID],
        [1, HAIR_DEEP],
      ]),
      INK,
      2.6,
    );

    // Mechones laterales esculpidos
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(24 + s * 19, 28);
      ctx.bezierCurveTo(24 + s * 25, 42, 24 + s * 21, 52, 24 + s * 16.5, 56);
      ctx.bezierCurveTo(24 + s * 13, 48, 24 + s * 13.5, 39, 24 + s * 14, 31);
      ctx.closePath();
      fillStroke(
        ctx,
        lgrad(ctx, 24 + s * 12, 28, 24 + s * 24, 56, [
          [0, s < 0 ? HAIR_TOP : HAIR_MID],
          [1, HAIR_DEEP],
        ]),
        INK,
        2.2,
      );
    }

    // Cuello con sombra proyectada de la barbilla
    ctx.beginPath();
    ctx.rect(20, 44, 8, 11);
    fillStroke(
      ctx,
      lgrad(ctx, 20, 44, 28, 55, [
        [0, '#cfa07d'],
        [0.45, '#b68362'],
        [1, '#8c5d43'],
      ]),
      INK,
      1.6,
    );

    // Rostro pictórico con luz cálida izquierda y sombra fría derecha
    ell(ctx, 24, 32, 14, 16);
    fillStroke(
      ctx,
      lgrad(ctx, 10, 18, 38, 48, [
        [0, '#fff0dc'],
        [0.45, '#f6cca9'],
        [0.82, '#d59e7b'],
        [1, '#a97358'],
      ]),
      INK,
      2.3,
    );

    // Sombra suave bajo el flequillo
    ctx.save();
    ell(ctx, 24, 32, 13.2, 15.2);
    ctx.clip();
    ctx.fillStyle = 'rgba(42,24,48,0.22)';
    ctx.fillRect(10, 16, 28, 12);
    // Rubor delicado
    ell(ctx, 15.5, 38.2, 3.6, 2.2);
    ctx.fillStyle = 'rgba(220,96,96,0.28)';
    ctx.fill();
    ell(ctx, 32.5, 38.2, 3.6, 2.2);
    ctx.fill();
    ctx.restore();

    // Flequillo y corona de cabello
    ctx.beginPath();
    ctx.moveTo(4, 33);
    ctx.bezierCurveTo(1, 8, 20, -1, 30, 2);
    ctx.bezierCurveTo(43, 5, 47, 20, 44, 34);
    ctx.bezierCurveTo(42, 27, 39, 22, 35, 20);
    ctx.bezierCurveTo(31, 27, 22, 23, 17, 17);
    ctx.bezierCurveTo(14, 25, 10, 29, 4, 33);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 6, 2, 42, 34, [
        [0, '#443a63'],
        [0.45, HAIR_MID],
        [1, HAIR_DEEP],
      ]),
      INK,
      2.6,
    );

    // Filo de luz lunar en la coronilla
    ctx.beginPath();
    ctx.moveTo(10, 11);
    ctx.bezierCurveTo(17, 4, 27, 3, 35, 7);
    rimStroke(ctx, '#b8b6f0', 1.6, 0.55);

    // Mechón plateado fantasmal (icónico de Melinoë)
    ctx.beginPath();
    ctx.moveTo(8, 12);
    ctx.bezierCurveTo(16, 17, 15, 29, 7, 45);
    ctx.bezierCurveTo(8, 33, 5.5, 22, 8, 12);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 6, 12, 14, 44, [
        [0, '#ffffff'],
        [0.6, '#d9e5f0'],
        [1, '#98adc0'],
      ]),
      INK,
      1.5,
    );

    // Pasador de luna creciente en oro bruñido con hojas de laurel
    ctx.beginPath();
    ctx.arc(36, 12, 5.4, -1.1, 2.35);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = '#f2d37c';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Hojas de laurel dorado entrelazadas
    for (const [lx, ly, ang] of [
      [30.5, 8.2, -0.6],
      [33.8, 5.6, -0.2],
      [39.8, 16.5, 0.8],
    ]) {
      ell(ctx, lx, ly, 2.8, 1.2, ang);
      fillStroke(ctx, '#f6dc8d', INK, 0.85);
    }
    ell(ctx, 35.5, 12.2, 1.8, 1.8);
    fillStroke(ctx, '#73f5be', INK, 0.8);
    // Finas hebras luminosas en el flequillo
    ctx.strokeStyle = 'rgba(202,196,246,0.34)';
    ctx.lineWidth = 0.9;
    for (const [x0, y0, x1, y1] of [
      [14, 7, 19, 17],
      [21, 5, 25, 16],
      [28, 6, 31, 15],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5 - 1.5, (y0 + y1) * 0.5, x1, y1);
      ctx.stroke();
    }

    // Ojos con heterocromía: derecho ámbar mortal, izquierdo esmeralda bruja
    const drawEye = (x: number, irisTop: string, irisBot: string, glowCol: string) => {
      // Halo suave en la esclerótica
      ell(ctx, x, 33.6, 3.8, 4.1);
      ctx.fillStyle = '#0e0b16';
      ctx.fill();
      ell(ctx, x, 33.6, 3.2, 3.6);
      ctx.fillStyle = lgrad(ctx, x, 30, x, 37, [
        [0, irisTop],
        [1, irisBot],
      ]);
      ctx.fill();
      // Pupila
      ell(ctx, x, 34, 1.45, 2.2);
      ctx.fillStyle = INK;
      ctx.fill();
      // Brillo especular
      ell(ctx, x - 1.0, 32.3, 0.95, 0.95);
      ctx.fillStyle = glowCol;
      ctx.fill();
      // Pestaña superior fuerte
      ctx.beginPath();
      ctx.arc(x, 33.2, 4.1, Math.PI * 1.06, Math.PI * 1.96);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.stroke();
    };
    drawEye(18, '#fff2bc', '#d4a348', '#ffffff');
    drawEye(30, '#a8ffd8', '#2eb884', '#e8fff6');

    // Cejas expresivas
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(14.5, 27.6);
    ctx.quadraticCurveTo(18, 26.2, 21.5, 28.0);
    ctx.moveTo(26.5, 28.0);
    ctx.quadraticCurveTo(30, 26.2, 33.5, 27.6);
    ctx.stroke();

    // Pendientes lunares dorados asomando entre los mechones
    for (const s of [-1, 1]) {
      ell(ctx, 24 + s * 13.6, 37.5, 1.8, 2.4);
      fillStroke(ctx, '#f2d37c', INK, 0.8);
    }

    // Nariz, sombra labial y expresión serena decidida
    ctx.strokeStyle = '#7d4a3c';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(24, 37.4);
    ctx.lineTo(24.7, 39.8);
    ctx.stroke();
    ctx.strokeStyle = '#9e4c46';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(21.6, 43.4);
    ctx.quadraticCurveTo(24, 44.8, 26.4, 43.4);
    ctx.stroke();

    reg(scene, 'mel_head_front', c);
  }

  // Cabeza (espalda)
  {
    const { c, ctx } = mkCanvas(48, 58, S);
    ctx.fillStyle = '#bd8d6c';
    ctx.fillRect(20, 46, 8, 10);
    ell(ctx, 24, 30, 22, 26);
    fillStroke(
      ctx,
      lgrad(ctx, 4, 4, 44, 56, [
        [0, '#3a3256'],
        [0.48, HAIR_MID],
        [1, HAIR_DEEP],
      ]),
      INK,
      2.6,
    );
    // Líneas de mechones en la nuca
    ctx.strokeStyle = 'rgba(6,5,12,0.55)';
    ctx.lineWidth = 1.4;
    for (const dx of [-10, -4, 4, 10]) {
      ctx.beginPath();
      ctx.moveTo(24 + dx * 0.6, 14);
      ctx.quadraticCurveTo(24 + dx * 1.1, 32, 24 + dx * 0.85, 52);
      ctx.stroke();
    }
    // Moño alto con alfiler lunar de oro
    ell(ctx, 24, 6.5, 8.5, 7.2);
    fillStroke(
      ctx,
      rgrad(ctx, 21, 4, 1, 9, [
        [0, '#453b66'],
        [1, HAIR_DEEP],
      ]),
      INK,
      2.5,
    );
    ctx.beginPath();
    ctx.moveTo(13, 11);
    ctx.lineTo(35, 11);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#e5c26c';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Remates del pasador
    ell(ctx, 13, 11, 2.2, 2.2);
    fillStroke(ctx, '#f7df96', INK, 1);
    ell(ctx, 35, 11, 2.2, 2.2);
    fillStroke(ctx, '#73f5be', INK, 1);
    // Mechón plateado posterior
    ctx.beginPath();
    ctx.moveTo(24, 14);
    ctx.bezierCurveTo(30, 26, 18, 40, 24, 56);
    ctx.bezierCurveTo(19.5, 44, 28, 30, 24, 14);
    ctx.closePath();
    fillStroke(ctx, '#e2ebf4', INK, 1.5);
    reg(scene, 'mel_head_back', c);
  }

  // Torso (quitón plisado + arnés de bruja + broche lunar)
  {
    const { c, ctx } = mkCanvas(38, 40, S);
    ctx.beginPath();
    ctx.moveTo(4, 8);
    ctx.bezierCurveTo(9, 1, 14, 0, 19, 3);
    ctx.bezierCurveTo(24, 0, 29, 1, 34, 8);
    ctx.lineTo(31, 40);
    ctx.lineTo(7, 40);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 4, 0, 34, 40, [
        [0, '#f8f4ea'],
        [0.52, '#d5dadf'],
        [1, '#7e8b9c'],
      ]),
      INK,
      2.6,
    );

    // Pliegues sutiles de la tela
    ctx.strokeStyle = 'rgba(35,44,60,0.35)';
    ctx.lineWidth = 1.2;
    for (const [x0, x1] of [
      [11, 13],
      [27, 25],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x0, 9);
      ctx.lineTo(x1, 31);
      ctx.stroke();
    }

    // Escote con tono de piel sombreado
    poly(ctx, [
      [13.5, 2],
      [24.5, 2],
      [19, 13],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, 14, 2, 24, 13, [
        [0, '#f3caa6'],
        [1, '#c79370'],
      ]),
      INK,
      1.5,
    );

    // Arneses cruzados en verde petróleo bruñido
    poly(ctx, [
      [7.5, 6],
      [14, 3],
      [30.5, 34],
      [24, 38],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, 8, 4, 30, 36, [
        [0, '#2a8b88'],
        [1, '#124246'],
      ]),
      INK,
      1.9,
    );
    poly(ctx, [
      [30.5, 6],
      [24, 3],
      [7.5, 34],
      [14, 38],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, 30, 4, 8, 36, [
        [0, '#36a49d'],
        [1, '#164f54'],
      ]),
      INK,
      1.9,
    );

    // Broche dorado central con gema esmeralda
    ell(ctx, 19, 20.5, 4.6, 4.6);
    fillStroke(
      ctx,
      rgrad(ctx, 17.5, 19, 1, 5, [
        [0, '#fff2b0'],
        [0.6, '#d9a845'],
        [1, '#7a5216'],
      ]),
      INK,
      1.9,
    );
    ell(ctx, 19, 20.5, 1.9, 1.9);
    fillStroke(ctx, '#6ff7c2', INK, 0.9);

    // Faja azafrán-carmesí con ribete dorado
    ctx.beginPath();
    ctx.moveTo(6, 30.5);
    ctx.lineTo(32, 30.5);
    ctx.lineTo(31, 40);
    ctx.lineTo(7, 40);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 6, 30, 32, 40, [
        [0, '#f58932'],
        [0.55, '#cf5417'],
        [1, '#7b280b'],
      ]),
      INK,
      2.2,
    );
    ctx.strokeStyle = '#f2ce74';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(7.5, 33);
    ctx.lineTo(30.5, 33);
    ctx.moveTo(7.8, 37.6);
    ctx.lineTo(30.2, 37.6);
    ctx.stroke();
    // Pespunte griego dorado en la faja y remaches del arnés
    ctx.strokeStyle = 'rgba(255,232,162,0.8)';
    ctx.lineWidth = 0.9;
    for (let gx = 10; gx <= 26; gx += 4) {
      ctx.beginPath();
      ctx.moveTo(gx, 34.4);
      ctx.lineTo(gx + 2, 34.4);
      ctx.lineTo(gx + 2, 36.2);
      ctx.stroke();
    }
    for (const [rx, ry] of [
      [11.5, 9.5],
      [26.5, 9.5],
      [12.5, 27.5],
      [25.5, 27.5],
    ]) {
      ell(ctx, rx, ry, 1.15, 1.15);
      fillStroke(ctx, '#f8df92', INK, 0.6);
    }
    // Hombreras / broches de bronce cincelados sujetando el quitón
    for (const s of [-1, 1]) {
      ell(ctx, 19 + s * 11.2, 5.8, 4.4, 2.6, s * 0.25);
      fillStroke(
        ctx,
        lgrad(ctx, 19 + s * 14, 3, 19 + s * 8, 9, [
          [0, '#fff2b6'],
          [0.55, '#cf9d3e'],
          [1, '#684410'],
        ]),
        INK,
        1.4,
      );
    }

    reg(scene, 'mel_torso', c);
  }

  // Falda plisada con enagua oscura interior y bordado griego
  {
    const { c, ctx } = mkCanvas(60, 36, S);
    // Subfalda oscura verde-obsidiana asomando bajo el vuelo
    ctx.beginPath();
    ctx.moveTo(14, 6);
    ctx.lineTo(46, 6);
    ctx.lineTo(54, 33);
    ctx.quadraticCurveTo(30, 36, 6, 33);
    ctx.closePath();
    fillStroke(ctx, '#162830', INK, 2.2);
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(44, 0);
    ctx.bezierCurveTo(50, 12, 56, 20, 58, 28);
    ctx.quadraticCurveTo(52, 34, 46, 29);
    ctx.quadraticCurveTo(40, 34, 34, 29);
    ctx.quadraticCurveTo(30, 34, 26, 29);
    ctx.quadraticCurveTo(20, 34, 14, 29);
    ctx.quadraticCurveTo(8, 34, 2, 28);
    ctx.bezierCurveTo(4, 20, 10, 12, 16, 0);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 6, 0, 54, 34, [
        [0, '#ffc06b'],
        [0.42, '#ea7b24'],
        [0.8, '#b54612'],
        [1, '#6d2308'],
      ]),
      INK,
      2.8,
    );
    // Sombras de pliegues + reflejos cálidos
    for (const x of [14, 23, 33, 44]) {
      ctx.beginPath();
      ctx.moveTo(x * 0.5 + 15, 2);
      ctx.quadraticCurveTo(x, 16, x + (x - 30) * 0.12, 28.5);
      ctx.strokeStyle = 'rgba(56,16,4,0.62)';
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x * 0.5 + 13.5, 3);
      ctx.quadraticCurveTo(x - 2, 15, x - 2 + (x - 30) * 0.1, 26);
      rimStroke(ctx, '#ffd898', 1.1, 0.45);
    }
    // Ribete dorado inferior con greca geométrica helénica
    ctx.strokeStyle = 'rgba(244,210,124,0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(7, 25.5);
    ctx.quadraticCurveTo(30, 29.5, 53, 25.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,234,168,0.68)';
    ctx.lineWidth = 1.0;
    for (let gx = 11; gx <= 47; gx += 6) {
      const gy = 24.4 + Math.sin(((gx - 7) / 46) * Math.PI) * 2.2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 3, gy);
      ctx.lineTo(gx + 3, gy - 2.4);
      ctx.lineTo(gx + 1.2, gy - 2.4);
      ctx.stroke();
    }
    reg(scene, 'mel_skirt', c);
  }

  // Pierna con greba oscura y bota azafrán con hebilla
  {
    const { c, ctx } = mkCanvas(18, 44, S);
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(15, 0);
    ctx.lineTo(14, 28);
    ctx.lineTo(4, 28);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 3, 0, 15, 0, [
        [0, '#465472'],
        [0.5, '#252d42'],
        [1, '#101420'],
      ]),
      INK,
      2.4,
    );
    ctx.beginPath();
    ctx.moveTo(3, 26);
    ctx.lineTo(15, 26);
    ctx.lineTo(16, 38);
    ctx.quadraticCurveTo(19, 43, 13, 43);
    ctx.lineTo(2, 43);
    ctx.quadraticCurveTo(0, 38, 3, 26);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 0, 26, 18, 43, [
        [0, '#ffa858'],
        [0.55, '#d5611d'],
        [1, '#7a2d0a'],
      ]),
      INK,
      2.4,
    );
    // Rodillera de bronce y cordones cruzados en la greba
    ell(ctx, 9, 13.5, 5.2, 3.6);
    fillStroke(
      ctx,
      lgrad(ctx, 4, 10, 14, 17, [
        [0, '#f3d482'],
        [0.6, '#b07e2d'],
        [1, '#583b11'],
      ]),
      INK,
      1.3,
    );
    ctx.strokeStyle = 'rgba(232,196,106,0.75)';
    ctx.lineWidth = 1.1;
    for (const ly of [18, 22]) {
      ctx.beginPath();
      ctx.moveTo(5, ly);
      ctx.lineTo(13, ly + 2.4);
      ctx.moveTo(13, ly);
      ctx.lineTo(5, ly + 2.4);
      ctx.stroke();
    }
    // Cinta y hebilla dorada de la bota
    ctx.fillStyle = '#e8c46a';
    ctx.fillRect(3.5, 27.5, 11, 2.2);
    ell(ctx, 9, 28.6, 1.7, 1.7);
    fillStroke(ctx, '#fff0b2', INK, 0.7);
    ctx.fillStyle = INK;
    ctx.fillRect(1, 40.5, 16, 3.5);
    reg(scene, 'mel_leg', c);
  }

  // Brazo derecho (mortal con brazalete turquesa y oro)
  {
    const { c, ctx } = mkCanvas(16, 38, S);
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(13, 0);
    ctx.lineTo(12, 13);
    ctx.lineTo(4, 13);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 3, 0, 13, 13, [
        [0, '#f8f5ee'],
        [1, '#9ea9b5'],
      ]),
      INK,
      2.2,
    );
    ctx.beginPath();
    ctx.moveTo(4, 12);
    ctx.lineTo(12, 12);
    ctx.lineTo(11, 27);
    ctx.lineTo(5, 27);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 4, 12, 12, 27, [
        [0, '#f8d2b0'],
        [1, '#c38e6c'],
      ]),
      INK,
      2.2,
    );
    ctx.fillStyle = '#1f7b7a';
    ctx.fillRect(3.5, 23.5, 9, 5.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(3.5, 23.5, 9, 5.5);
    ctx.fillStyle = '#eed078';
    ctx.fillRect(4.2, 24.4, 7.6, 1.4);
    ell(ctx, 8, 32, 4.4, 4.6);
    fillStroke(ctx, '#f2c49e', INK, 2.2);
    reg(scene, 'mel_arm', c);
  }

  // Brazo izquierdo (espectral esmeralda con huesos luminosos y vendajes)
  {
    const { c, ctx } = mkCanvas(16, 38, S);
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(13, 0);
    ctx.lineTo(12, 13);
    ctx.lineTo(4, 13);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 3, 0, 13, 13, [
        [0, '#eef3f2'],
        [1, '#8c9da4'],
      ]),
      INK,
      2.2,
    );
    ctx.beginPath();
    ctx.moveTo(4, 12);
    ctx.lineTo(12, 12);
    ctx.lineTo(11, 28);
    ctx.lineTo(5, 28);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 4, 12, 12, 28, [
        [0, '#6ff7c6'],
        [0.5, '#2b8a78'],
        [1, '#123e3c'],
      ]),
      INK,
      2.2,
    );
    // Hueso espectral interior sutil
    ctx.strokeStyle = 'rgba(218,255,240,0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(8, 14);
    ctx.lineTo(8, 26);
    ctx.stroke();
    // Vendajes rituales con sombra de tinta
    for (let y = 14; y < 27; y += 4.2) {
      ctx.beginPath();
      ctx.moveTo(4.2, y);
      ctx.lineTo(11.8, y + 2.2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = '#dfd8c4';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ell(ctx, 8, 32, 4.4, 4.7);
    fillStroke(
      ctx,
      rgrad(ctx, 7, 31, 0.5, 5, [
        [0, '#a8ffe0'],
        [0.65, '#3da88e'],
        [1, '#184a45'],
      ]),
      INK,
      2.2,
    );
    reg(scene, 'mel_arm_l', c);
  }

  // Bastón de la bruja (deslumbrante media luna de bronce y cristal esmeralda)
  {
    const { c, ctx } = mkCanvas(34, 150, S);
    // Vara tallada con vetas y bronce
    ctx.beginPath();
    ctx.rect(14.5, 26, 5, 120);
    fillStroke(
      ctx,
      lgrad(ctx, 14, 0, 20, 0, [
        [0, '#967149'],
        [0.45, '#593d24'],
        [1, '#23160d'],
      ]),
      INK,
      2.4,
    );
    // Virola y anillos de bronce con remaches
    for (const y of [32, 60, 104, 138]) {
      ctx.beginPath();
      ctx.rect(13.2, y, 7.6, 5);
      fillStroke(
        ctx,
        lgrad(ctx, 13, y, 21, y, [
          [0, '#f5d986'],
          [0.55, '#b88b3a'],
          [1, '#583d14'],
        ]),
        INK,
        1.5,
      );
    }

    // Media luna forjada
    ctx.beginPath();
    ctx.arc(17, 16, 14.5, 0.5 * Math.PI + 0.42, 2.5 * Math.PI - 0.42);
    ctx.arc(21.2, 16, 11.2, 2.5 * Math.PI - 0.78, 0.5 * Math.PI + 0.78, true);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 3, 2, 30, 30, [
        [0, '#fff8d4'],
        [0.42, '#f0c85c'],
        [0.82, '#b37e26'],
        [1, '#5f3b0d'],
      ]),
      INK,
      2.5,
    );
    // Filo especular interior
    ctx.beginPath();
    ctx.arc(17, 16, 12.6, 0.65 * Math.PI, 1.95 * Math.PI);
    rimStroke(ctx, '#fffbe6', 1.3, 0.75);

    // Runas plateadas grabadas en la vara y cintas rituales colgantes
    ctx.strokeStyle = 'rgba(154,255,212,0.68)';
    ctx.lineWidth = 1.05;
    for (const ry of [44, 52, 74, 84, 94, 118, 128]) {
      ctx.beginPath();
      ctx.moveTo(15.6, ry);
      ctx.lineTo(18.4, ry - 2.4);
      ctx.lineTo(18.4, ry + 2.4);
      ctx.stroke();
    }
    // Cintas de seda ritual bajo la media luna
    for (const [dx, len, col] of [
      [-4.2, 22, '#2d8e84'],
      [4.2, 18, '#c85020'],
    ] as [number, number, string][]) {
      ctx.beginPath();
      ctx.moveTo(17 + dx * 0.4, 34);
      ctx.quadraticCurveTo(17 + dx * 1.9, 34 + len * 0.55, 17 + dx * 1.1, 34 + len);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Cristal mágico facetado en el corazón de la luna con destello estelar
    ell(ctx, 18.5, 16, 5.2, 5.2);
    ctx.fillStyle = rgrad(ctx, 18.5, 16, 1, 7.5, [
      [0, 'rgba(154,255,212,0.52)'],
      [1, 'rgba(40,158,116,0)'],
    ]);
    ctx.fill();
    ell(ctx, 18.5, 16, 4.6, 4.6);
    fillStroke(
      ctx,
      rgrad(ctx, 17, 14.5, 0.5, 5.2, [
        [0, '#ffffff'],
        [0.45, '#9affd4'],
        [1, '#289e74'],
      ]),
      INK,
      1.7,
    );
    // Faceta estelar interior
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(18.5, 12.8);
    ctx.lineTo(18.5, 19.2);
    ctx.moveTo(15.3, 16);
    ctx.lineTo(21.7, 16);
    ctx.stroke();
    reg(scene, 'mel_staff', c);
  }

  // Coleta con degradado nocturno a plata
  {
    const { c, ctx } = mkCanvas(26, 60, S);
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.bezierCurveTo(24, 14, 20, 40, 14, 58);
    ctx.bezierCurveTo(6, 42, 0, 22, 12, 0);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 2, 0, 20, 60, [
        [0, '#2c2542'],
        [0.52, '#1d182d'],
        [0.78, '#7a87a2'],
        [1, '#eef4fa'],
      ]),
      INK,
      2.5,
    );
    ctx.beginPath();
    ctx.moveTo(11, 5);
    ctx.bezierCurveTo(7, 22, 9, 36, 13, 52);
    rimStroke(ctx, '#c7d2f2', 1.2, 0.48);
    reg(scene, 'mel_tail', c);
  }
}

// ═════════════ ENEMIGOS Y ELEMENTOS DEL MUNDO ═════════════
function drawShade(scene: Phaser.Scene) {
  const { c, ctx } = mkCanvas(70, 96, S);
  const cx = 35;

  // Velo espectral desgarrado con gradiente abisal
  ctx.beginPath();
  ctx.moveTo(16, 30);
  ctx.bezierCurveTo(7, 52, 22, 64, 14, 90);
  ctx.bezierCurveTo(23, 82, 28, 94, 33, 83);
  ctx.bezierCurveTo(38, 94, 45, 80, 53, 90);
  ctx.bezierCurveTo(45, 64, 63, 52, 54, 30);
  ctx.bezierCurveTo(53, 7, 17, 7, 16, 30);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, 14, 8, 56, 92, [
      [0, 'rgba(176,245,235,0.98)'],
      [0.38, 'rgba(72,165,172,0.94)'],
      [0.76, 'rgba(24,78,94,0.82)'],
      [1, 'rgba(8,26,38,0.45)'],
    ]),
    INK,
    3.1,
  );

  // Trama de tinta y núcleo fantasmal interior
  ctx.save();
  ctx.clip();
  inkHatch(ctx, 32, 34, 28, 58, 6.5, -0.55, 0.25, 1.1);
  // Núcleo etéreo del alma en el pecho
  ctx.fillStyle = rgrad(ctx, cx - 2, 46, 2, 20, [
    [0, 'rgba(216,255,248,0.58)'],
    [0.55, 'rgba(84,218,210,0.22)'],
    [1, 'rgba(10,30,40,0)'],
  ]);
  ctx.fillRect(10, 26, 50, 42);
  ctx.restore();

  // Cadenas espectrales, costillas fantasmales y broche de hierro en el sudario
  ctx.strokeStyle = 'rgba(182,255,246,0.34)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(cx, 44 + i * 6.5, 9 - i * 1.4, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(182,226,232,0.58)';
  ctx.lineWidth = 1.7;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(19, 44);
  ctx.quadraticCurveTo(cx, 54, 51, 44);
  ctx.stroke();
  ctx.setLineDash([]);
  // Grillete metálico al cuello
  ell(ctx, cx, 38, 6.2, 2.5);
  fillStroke(ctx, '#4f6270', INK, 1.3);
  ctx.beginPath();
  ctx.moveTo(19, 28);
  ctx.bezierCurveTo(18, 13, 30, 10, 40, 12);
  rimStroke(ctx, '#e2fffb', 1.8, 0.78);

  // Brazos espectrales con garras
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 14, 40);
    ctx.quadraticCurveTo(cx + s * 25, 52, cx + s * 22, 66);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.5;
    ctx.stroke();
    ctx.strokeStyle = s < 0 ? 'rgba(148,236,232,0.96)' : 'rgba(82,168,176,0.92)';
    ctx.lineWidth = 3.8;
    ctx.stroke();
    // Garras pálidas
    for (const k of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 22, 65);
      ctx.lineTo(cx + s * (24 + k * 2.5), 72);
      ctx.strokeStyle = '#d4fff8';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // Cuencas profundas y pupilas ardientes
  for (const x of [cx - 7.5, cx + 7.5]) {
    ell(ctx, x, 27, 4.6, 6.0);
    ctx.fillStyle = '#030d12';
    ctx.fill();
    ell(ctx, x + 0.3, 26.2, 2.0, 2.6);
    ctx.fillStyle = '#9cfef2';
    ctx.fill();
    ell(ctx, x - 0.3, 25.3, 0.9, 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  reg(scene, 'shade', c);
}

function drawSkeleton(scene: Phaser.Scene, key: string, archer: boolean) {
  const { c, ctx } = mkCanvas(64, 104, S);
  const cx = 32;
  const boneLight = '#eef8fa';
  const boneMid = '#bfd5dc';
  const line = (x0: number, y0: number, x1: number, y1: number, w = 4.2) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + 3.2;
    ctx.stroke();
    ctx.strokeStyle = lgrad(ctx, x0, y0, x1, y1, [
      [0, boneLight],
      [1, boneMid],
    ]);
    ctx.lineWidth = w;
    ctx.stroke();
  };

  // Piernas y articulaciones
  line(cx - 6, 62, cx - 9, 82);
  line(cx - 9, 82, cx - 8, 98);
  line(cx + 6, 62, cx + 10, 80);
  line(cx + 10, 80, cx + 12, 98);
  for (const [jx, jy] of [
    [cx - 9, 82],
    [cx + 10, 80],
  ]) {
    ell(ctx, jx, jy, 3.2, 3.2);
    fillStroke(ctx, boneLight, INK, 1.5);
  }

  // Faldón raído con pliegues y borde dorado
  poly(ctx, [
    [cx - 12, 56],
    [cx + 12, 56],
    [cx + 15, 77],
    [cx + 8, 71],
    [cx + 3, 80],
    [cx - 2, 71],
    [cx - 7, 79],
    [cx - 15, 73],
  ]);
  fillStroke(
    ctx,
    lgrad(ctx, cx - 14, 56, cx + 14, 80, [
      [0, archer ? '#566d66' : '#f2953d'],
      [0.55, archer ? '#32443e' : '#bc4f19'],
      [1, archer ? '#182420' : '#69240b'],
    ]),
    INK,
    2.5,
  );
  ctx.fillStyle = '#c8a258';
  ctx.fillRect(cx - 11.5, 56, 23, 3.6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(cx - 11.5, 56, 23, 3.6);

  // Columna y caja torácica sombreada
  line(cx, 30, cx, 57, 3.8);
  for (let i = 0; i < 4; i++) {
    ell(ctx, cx, 35.5 + i * 5.6, 12.2 - i * 1.4, 3.6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = i < 2 ? boneLight : boneMid;
    ctx.lineWidth = 2.1;
    ctx.stroke();
  }

  // Brazos
  line(cx - 11, 32, cx - 20, 46);
  line(cx - 20, 46, cx - 14, 58);
  line(cx + 11, 32, cx + 20, 44);
  line(cx + 20, 44, cx + 18, 56);

  // Carcaj con flechas de cristal (arquero) u hombrera con remaches de bronce (lancero)
  if (archer) {
    // Carcaj asomando tras el hombro derecho
    ctx.save();
    ctx.translate(cx + 12, 34);
    ctx.rotate(0.32);
    ctx.fillStyle = '#483022';
    ctx.fillRect(-4, -10, 8, 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-4, -10, 8, 22);
    for (const fx of [-2.2, 0.6, 2.8]) {
      ctx.strokeStyle = '#ff9af2';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(fx, -10);
      ctx.lineTo(fx, -17);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    ell(ctx, cx - 13, 32, 8.2, 5.6, -0.35);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 21, 26, cx - 5, 38, [
        [0, '#f0b868'],
        [0.55, '#965a22'],
        [1, '#3d210b'],
      ]),
      INK,
      2.2,
    );
    // Remaches dorados en la hombrera
    for (const [rx, ry] of [
      [cx - 17, 31],
      [cx - 12, 29.5],
      [cx - 8, 32.5],
    ]) {
      ell(ctx, rx, ry, 1.1, 1.1);
      ctx.fillStyle = '#fff0b8';
      ctx.fill();
    }
  }

  // Cráneo esculpido con pómulos y mandíbula
  ell(ctx, cx, 16.5, 12.5, 12.4);
  fillStroke(
    ctx,
    rgrad(ctx, cx - 4.5, 11.5, 2, 18, [
      [0, '#ffffff'],
      [0.58, '#d4e6ec'],
      [1, '#84a2ae'],
    ]),
    INK,
    2.9,
  );
  // Mandíbula inferior y dientes
  ctx.beginPath();
  ctx.roundRect(cx - 6.5, 23.5, 13, 5.8, 2.5);
  fillStroke(ctx, '#c3d9e0', INK, 1.9);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  for (const dx of [-3, 0, 3]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, 24.5);
    ctx.lineTo(cx + dx, 28.5);
    ctx.stroke();
  }
  // Cavidad nasal
  poly(ctx, [
    [cx, 19.2],
    [cx - 2, 22.8],
    [cx + 2, 22.8],
  ]);
  ctx.fillStyle = INK;
  ctx.fill();

  // Cuencas con llamas espectrales cian
  for (const x of [cx - 5.2, cx + 5.2]) {
    ell(ctx, x, 17, 3.8, 4.2);
    ctx.fillStyle = '#030c10';
    ctx.fill();
    ell(ctx, x, 17.2, 1.7, 2.0);
    ctx.fillStyle = '#6ffcff';
    ctx.fill();
    ell(ctx, x - 0.5, 16.5, 0.7, 0.7);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  // Capucha (arquero) o cinta guerrera carmesí (lancero)
  if (archer) {
    ctx.beginPath();
    ctx.moveTo(cx - 16, 22);
    ctx.quadraticCurveTo(cx - 17, -2, cx, -2);
    ctx.quadraticCurveTo(cx + 17, -2, cx + 16, 22);
    ctx.quadraticCurveTo(cx + 10, 8, cx, 7);
    ctx.quadraticCurveTo(cx - 10, 8, cx - 16, 22);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 16, 0, cx + 16, 22, [
        [0, '#5a4468'],
        [0.55, '#34243e'],
        [1, '#191022'],
      ]),
      INK,
      2.6,
    );
    ctx.beginPath();
    ctx.moveTo(cx - 12, 12);
    ctx.quadraticCurveTo(cx, 5, cx + 12, 12);
    rimStroke(ctx, '#d4b472', 1.3, 0.7);
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 13.5, 10.5);
    ctx.quadraticCurveTo(cx, 2.5, cx + 13.5, 10.5);
    ctx.lineTo(cx + 12.5, 16);
    ctx.quadraticCurveTo(cx, 8.5, cx - 12.5, 16);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 13, 4, cx + 13, 16, [
        [0, '#ef584c'],
        [0.6, '#b82a2c'],
        [1, '#681118'],
      ]),
      INK,
      2.1,
    );
  }

  reg(scene, key, c);

  if (archer) {
    // Arco recurvo rúnico
    const bw = mkCanvas(60, 120, S);
    const g = bw.ctx;
    g.beginPath();
    g.moveTo(30, 4);
    g.bezierCurveTo(56, 28, 56, 92, 30, 116);
    g.strokeStyle = INK;
    g.lineWidth = 10;
    g.stroke();
    g.strokeStyle = lgrad(g, 28, 4, 52, 116, [
      [0, '#ff8ef4'],
      [0.45, '#be28b4'],
      [1, '#680c68'],
    ]);
    g.lineWidth = 5.5;
    g.stroke();
    // Empuñadura de bronce
    g.fillStyle = '#d4a652';
    g.fillRect(46, 52, 6, 16);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.strokeRect(46, 52, 6, 16);
    // Cuerda luminosa
    g.beginPath();
    g.moveTo(30, 6);
    g.lineTo(30, 114);
    g.strokeStyle = '#f8efff';
    g.lineWidth = 1.7;
    g.stroke();
    reg(scene, 'bow_wpn', bw.c);

    // Flecha con emplumado y punta de cristal magenta
    const ar = mkCanvas(90, 16, S);
    const a = ar.ctx;
    // Plumas
    poly(a, [
      [2, 3],
      [16, 6],
      [16, 10],
      [2, 13],
      [6, 8],
    ]);
    fillStroke(a, '#c8d6e0', INK, 1.4);
    // Astil
    a.fillStyle = '#75502e';
    a.fillRect(8, 6, 62, 4);
    a.strokeStyle = INK;
    a.lineWidth = 1.6;
    a.strokeRect(8, 6, 62, 4);
    // Punta de cristal
    poly(a, [
      [66, 2.5],
      [87, 8],
      [66, 13.5],
      [71, 8],
    ]);
    fillStroke(
      a,
      lgrad(a, 66, 3, 87, 13, [
        [0, '#ffd4fc'],
        [0.5, '#f04fe0'],
        [1, '#981494'],
      ]),
      INK,
      1.9,
    );
    reg(scene, 'arrow', ar.c);
  } else {
    // Lanza forjada con hoja rúnica
    const sp = mkCanvas(170, 28, S);
    const g = sp.ctx;
    g.beginPath();
    g.rect(2, 10.5, 126, 7);
    fillStroke(
      g,
      lgrad(g, 0, 10, 0, 18, [
        [0, '#ba8c56'],
        [0.5, '#714a26'],
        [1, '#341e0d'],
      ]),
      INK,
      2.4,
    );
    // Anillo de bronce en el cuello
    g.beginPath();
    g.rect(116, 8.5, 10, 11);
    fillStroke(g, '#d9b15e', INK, 1.8);
    // Hoja de energía cristalina
    poly(g, [
      [123, 14],
      [131, 3.5],
      [167, 14],
      [131, 24.5],
    ]);
    fillStroke(
      g,
      lgrad(g, 123, 4, 167, 24, [
        [0, '#8d108c'],
        [0.5, '#f04fe0'],
        [0.85, '#ffd8fb'],
        [1, '#ffffff'],
      ]),
      INK,
      2.7,
    );
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(130, 14);
    g.lineTo(161, 14);
    g.stroke();
    reg(scene, 'spear_wpn', sp.c);
  }
}

function drawBrute(scene: Phaser.Scene, key: string, captain: boolean) {
  const W = 140,
    H = 160;
  const { c, ctx } = mkCanvas(W, H, S);
  const cx = 70;
  const skin = captain
    ? (['#b4d4d4', '#669298', '#2c4f57'] as const)
    : (['#90e2b5', '#4e9c78', '#225240'] as const);

  // Piernas y botas pesadas
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 8, 104);
    ctx.lineTo(cx + s * 31, 104);
    ctx.lineTo(cx + s * 29, 148);
    ctx.lineTo(cx + s * 9, 148);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx, 104, cx + s * 31, 148, [
        [0, captain ? '#243554' : '#35787e'],
        [1, captain ? '#0d1424' : '#133138'],
      ]),
      INK,
      3.3,
    );
    // Bota con puntera metálica
    ctx.fillStyle = '#18141a';
    ctx.fillRect(cx + (s < 0 ? -30 : 8), 137, 22, 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(cx + (s < 0 ? -30 : 8), 137, 22, 12);
  }

  // Torso colosal con musculatura pictórica
  ctx.beginPath();
  ctx.moveTo(cx - 48, 52);
  ctx.bezierCurveTo(cx - 56, 76, cx - 37, 98, cx - 32, 112);
  ctx.lineTo(cx + 32, 112);
  ctx.bezierCurveTo(cx + 37, 98, cx + 56, 76, cx + 48, 52);
  ctx.bezierCurveTo(cx + 30, 36, cx - 30, 36, cx - 48, 52);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx - 50, 38, cx + 50, 114, [
      [0, skin[0]],
      [0.48, skin[1]],
      [1, skin[2]],
    ]),
    INK,
    3.8,
  );

  // Sombreado anatómico (pectorales, costillas, cicatrices)
  ctx.save();
  ctx.clip();
  inkHatch(ctx, cx + 10, 56, 44, 58, 7, -0.6, 0.24, 1.3);
  ctx.strokeStyle = 'rgba(10,18,22,0.52)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 28, 72);
  ctx.quadraticCurveTo(cx - 12, 79, cx - 2, 71);
  ctx.moveTo(cx + 28, 72);
  ctx.quadraticCurveTo(cx + 12, 79, cx + 2, 71);
  ctx.moveTo(cx, 72);
  ctx.lineTo(cx, 102);
  ctx.stroke();
  // Cicatriz de combate
  ctx.strokeStyle = 'rgba(215,150,150,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 22, 60);
  ctx.lineTo(cx - 6, 86);
  ctx.stroke();
  ctx.restore();

  // Filo de luz superior en los hombros
  ctx.beginPath();
  ctx.moveTo(cx - 46, 52);
  ctx.bezierCurveTo(cx - 32, 40, cx - 8, 39, cx + 12, 41);
  rimStroke(ctx, '#d4fff0', 1.8, 0.5);

  if (captain) {
    // Casaca naval desgarrada del Capitán Abisal
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 48, 52);
      ctx.bezierCurveTo(cx + s * 55, 76, cx + s * 37, 98, cx + s * 33, 116);
      ctx.lineTo(cx + s * 7, 116);
      ctx.lineTo(cx + s * 11, 49);
      ctx.closePath();
      fillStroke(
        ctx,
        lgrad(ctx, cx, 49, cx + s * 52, 116, [
          [0, s < 0 ? '#2b3e6a' : '#213054'],
          [1, '#0d1428'],
        ]),
        INK,
        3.1,
      );
      // Ribete dorado y botones
      ctx.strokeStyle = '#d9b55c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + s * 12, 52);
      ctx.lineTo(cx + s * 9, 113);
      ctx.stroke();
      for (const by of [64, 78, 92]) {
        ell(ctx, cx + s * 16, by, 2.5, 2.5);
        fillStroke(ctx, '#f2d37c', INK, 1);
      }
      // Charreteras doradas en los hombros
      ell(ctx, cx + s * 41, 51, 12, 6, s * 0.25);
      fillStroke(
        ctx,
        lgrad(ctx, cx + s * 30, 46, cx + s * 52, 56, [
          [0, '#ffe394'],
          [1, '#9e6f20'],
        ]),
        INK,
        2.3,
      );
    }
  } else {
    // Hombreras y brazales de hierro remachado en el Bruto
    for (const s of [-1, 1]) {
      ell(ctx, cx + s * 42, 52, 13, 8.5, s * 0.35);
      fillStroke(
        ctx,
        lgrad(ctx, cx + s * 32, 44, cx + s * 52, 60, [
          [0, '#788492'],
          [0.55, '#3b424e'],
          [1, '#141820'],
        ]),
        INK,
        2.6,
      );
      ell(ctx, cx + s * 43, 50, 2.0, 2.0);
      fillStroke(ctx, '#d4b878', INK, 0.8);
      ctx.beginPath();
      ctx.roundRect(cx + s * 41 - 7, 82, 14, 15, 3);
      fillStroke(ctx, '#49525e', INK, 2.2);
      ctx.fillStyle = '#c8aa68';
      ctx.fillRect(cx + s * 41 - 5, 85, 10, 2.2);
    }
  }

  // Cinturón pesado con hebilla de bronce
  ctx.fillStyle = '#382217';
  ctx.fillRect(cx - 35, 103, 70, 12);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 35, 103, 70, 12);
  ctx.beginPath();
  ctx.roundRect(cx - 9, 101.5, 18, 15, 2.5);
  fillStroke(
    ctx,
    lgrad(ctx, cx - 9, 101, cx + 9, 116, [
      [0, '#f4d176'],
      [1, '#8c5e1b'],
    ]),
    INK,
    2.2,
  );

  // Cabeza feroz con ceño y ojos encendidos
  const hy = 40;
  ell(ctx, cx, hy, 21.5, 19.5);
  fillStroke(
    ctx,
    rgrad(ctx, cx - 7, hy - 6, 3, 25, [
      [0, skin[0]],
      [0.62, skin[1]],
      [1, skin[2]],
    ]),
    INK,
    3.6,
  );
  // Ceño sombreado
  ctx.fillStyle = 'rgba(8,14,18,0.52)';
  ctx.fillRect(cx - 15, hy - 5, 30, 7);
  // Ojos incandescentes
  for (const s of [-1, 1]) {
    ell(ctx, cx + s * 7.5, hy - 1, 3.4, 2.4);
    ctx.fillStyle = captain ? '#6bffd2' : '#ffe27a';
    ctx.fill();
    ell(ctx, cx + s * 7.5, hy - 1, 1.3, 1.3);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  // Boca o barba trenzada del Capitán
  if (captain) {
    ctx.beginPath();
    ctx.moveTo(cx - 17, hy + 6);
    ctx.quadraticCurveTo(cx - 14, hy + 26, cx - 6, hy + 30);
    ctx.lineTo(cx, hy + 24);
    ctx.lineTo(cx + 6, hy + 30);
    ctx.quadraticCurveTo(cx + 14, hy + 26, cx + 17, hy + 6);
    ctx.quadraticCurveTo(cx, hy + 11, cx - 17, hy + 6);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 16, hy + 6, cx + 16, hy + 30, [
        [0, '#2e3e4a'],
        [1, '#0f161e'],
      ]),
      INK,
      2.6,
    );
    // Anillas doradas en la barba
    ctx.fillStyle = '#e5c166';
    ctx.fillRect(cx - 9, hy + 20, 5, 3);
    ctx.fillRect(cx + 4, hy + 20, 5, 3);
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 9, hy + 9);
    ctx.quadraticCurveTo(cx, hy + 6, cx + 9, hy + 9);
    ctx.stroke();
  }

  if (captain) {
    // Tricornio con ribete de oro y penacho raído
    ctx.beginPath();
    ctx.moveTo(cx - 38, hy - 8);
    ctx.quadraticCurveTo(cx - 29, hy - 32, cx, hy - 36);
    ctx.quadraticCurveTo(cx + 29, hy - 32, cx + 38, hy - 8);
    ctx.quadraticCurveTo(cx, hy - 16, cx - 38, hy - 8);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 34, hy - 36, cx + 34, hy - 6, [
        [0, '#363f56'],
        [0.5, '#191e2c'],
        [1, '#080a12'],
      ]),
      INK,
      3.5,
    );
    // Ribete dorado y calavera en el sombrero
    ctx.beginPath();
    ctx.moveTo(cx - 32, hy - 11);
    ctx.quadraticCurveTo(cx, hy - 18, cx + 32, hy - 11);
    rimStroke(ctx, '#f0cc72', 2.2, 0.85);
    ell(ctx, cx, hy - 22, 4.5, 4.2);
    fillStroke(ctx, '#e8e2d0', INK, 1.4);
  }

  reg(scene, key, c);
}

function drawAnchor(scene: Phaser.Scene) {
  const { c, ctx } = mkCanvas(150, 160, S);
  const cx = 75;
  // Argolla superior forjada
  ctx.beginPath();
  ctx.arc(cx, 14, 10.5, 0, Math.PI * 2);
  ctx.lineWidth = 10.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 6.2;
  ctx.strokeStyle = '#ef66e4';
  ctx.stroke();

  // Cepo transversal
  ctx.beginPath();
  ctx.roundRect(cx - 28, 34, 56, 10, 3);
  fillStroke(
    ctx,
    lgrad(ctx, cx - 28, 34, cx + 28, 44, [
      [0, '#ffb0f4'],
      [0.5, '#c635ba'],
      [1, '#581158'],
    ]),
    INK,
    3,
  );

  // Caña central
  ctx.beginPath();
  ctx.rect(cx - 6.5, 22, 13, 114);
  fillStroke(
    ctx,
    lgrad(ctx, cx - 7, 0, cx + 7, 0, [
      [0, '#ffb4f4'],
      [0.45, '#d845cc'],
      [1, '#681268'],
    ]),
    INK,
    3.6,
  );

  // Brazos y uñas del ancla
  ctx.beginPath();
  ctx.moveTo(cx - 6, 118);
  ctx.bezierCurveTo(cx - 6, 150, cx - 52, 150, cx - 60, 110);
  ctx.lineTo(cx - 70, 118);
  ctx.lineTo(cx - 56, 97);
  ctx.lineTo(cx - 44, 112);
  ctx.bezierCurveTo(cx - 40, 126, cx - 20, 128, cx - 6, 106);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx - 68, 98, cx - 6, 148, [
      [0, '#ffa4f2'],
      [0.55, '#d845cc'],
      [1, '#6d166c'],
    ]),
    INK,
    3.4,
  );

  ctx.beginPath();
  ctx.moveTo(cx + 6, 118);
  ctx.bezierCurveTo(cx + 6, 150, cx + 52, 150, cx + 60, 110);
  ctx.lineTo(cx + 70, 118);
  ctx.lineTo(cx + 56, 97);
  ctx.lineTo(cx + 44, 112);
  ctx.bezierCurveTo(cx + 40, 126, cx + 20, 128, cx + 6, 106);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx + 6, 98, cx + 68, 148, [
      [0, '#c83cbc'],
      [0.6, '#8b1e88'],
      [1, '#470b48'],
    ]),
    INK,
    3.4,
  );

  // Runas grabadas en la caña
  ctx.strokeStyle = '#fff0ff';
  ctx.lineWidth = 1.6;
  for (const ry of [58, 76, 94]) {
    ctx.beginPath();
    ctx.moveTo(cx - 3, ry);
    ctx.lineTo(cx + 3, ry - 5);
    ctx.lineTo(cx + 3, ry + 5);
    ctx.stroke();
  }

  reg(scene, 'anchor', c);
}

function drawUrn(scene: Phaser.Scene) {
  const { c, ctx } = mkCanvas(64, 90, S);
  const cx = 32;
  ctx.beginPath();
  ctx.moveTo(cx - 10, 26);
  ctx.bezierCurveTo(cx - 32, 36, cx - 28, 74, cx - 12, 84);
  ctx.lineTo(cx + 12, 84);
  ctx.bezierCurveTo(cx + 28, 74, cx + 32, 36, cx + 10, 26);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx - 28, 28, cx + 28, 82, [
      [0, '#788b98'],
      [0.45, '#3b4854'],
      [1, '#121820'],
    ]),
    INK,
    3.1,
  );

  // Grietas con brillo espectral interior y banda griega
  ctx.save();
  ctx.clip();
  painterlyGrain(ctx, 4, 26, 56, 60, 441, 0.14, 30, '#a6bcc8', '#05080c');
  ctx.strokeStyle = 'rgba(205,174,112,0.52)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(6, 48);
  ctx.lineTo(58, 48);
  ctx.moveTo(6, 54);
  ctx.lineTo(58, 54);
  ctx.stroke();
  // Grieta brillante por la que escapa el fuego de alma
  ctx.beginPath();
  ctx.moveTo(cx - 6, 30);
  ctx.lineTo(cx - 11, 46);
  ctx.lineTo(cx - 3, 58);
  ctx.lineTo(cx - 8, 72);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.strokeStyle = '#8efce2';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Boca de la urna
  ell(ctx, cx, 26, 14.5, 5.2);
  fillStroke(ctx, '#1e252e', INK, 2.5);
  ell(ctx, cx, 26, 10, 3.2);
  ctx.fillStyle = '#3dc8a6';
  ctx.fill();

  // Llama espectral multicapa
  drawFlame(ctx, cx, 27, 20, 27, '#229e88', '#7cfce0', '#eafffb');
  reg(scene, 'urn', c);
}

function drawBreakPot(scene: Phaser.Scene) {
  const { c, ctx } = mkCanvas(54, 60, S);
  const cx = 25;
  isoShadow(ctx, cx, 50, 16, 6, 0.72, 0.56);
  // Asas laterales
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + s * 13, 24, 5.5, s < 0 ? 1.1 : -1.9, s < 0 ? 5.1 : 2.1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.strokeStyle = s < 0 ? '#9c6640' : '#4a2915';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 8, 12);
  ctx.bezierCurveTo(cx - 22, 20, cx - 20, 42, cx - 10, 50);
  ctx.lineTo(cx + 10, 50);
  ctx.bezierCurveTo(cx + 20, 42, cx + 22, 20, cx + 8, 12);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx - 19, 14, cx + 19, 50, [
      [0, '#aa7148'],
      [0.42, '#6d4124'],
      [1, '#261309'],
    ]),
    INK,
    2.6,
  );
  ctx.save();
  ctx.clip();
  painterlyGrain(ctx, cx - 20, 12, 40, 40, 291, 0.14, 24, '#dca678', '#140904');
  ctx.restore();
  // Cuello y boca con reflejo cerámico
  ell(ctx, cx, 12, 10.5, 4);
  fillStroke(ctx, '#3a2112', INK, 2.1);
  ell(ctx, cx, 12, 7.2, 2.2);
  ctx.fillStyle = '#120804';
  ctx.fill();
  // Filo especular cálido izquierdo en la terracota
  ctx.beginPath();
  ctx.moveTo(cx - 11, 18);
  ctx.quadraticCurveTo(cx - 16, 30, cx - 12, 44);
  rimStroke(ctx, '#f2c496', 1.5, 0.58);
  // Banda ornamental de oro envejecido con greca y sello rúnico
  ctx.strokeStyle = '#e2bb72';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 15.5, 25.5);
  ctx.lineTo(cx + 15.5, 25.5);
  ctx.moveTo(cx - 15.2, 32.5);
  ctx.lineTo(cx + 15.2, 32.5);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(246,216,144,0.85)';
  ctx.lineWidth = 1.0;
  for (let gx = -12; gx <= 9; gx += 6) {
    ctx.beginPath();
    ctx.moveTo(cx + gx, 30.8);
    ctx.lineTo(cx + gx, 27.3);
    ctx.lineTo(cx + gx + 3.4, 27.3);
    ctx.lineTo(cx + gx + 3.4, 29.4);
    ctx.stroke();
  }
  // Sello de cera arcana luminoso en el centro del ánfora
  ell(ctx, cx, 39.2, 4.2, 4.2);
  fillStroke(ctx, '#c84b36', INK, 1.3);
  ell(ctx, cx, 39.2, 1.9, 1.9);
  ctx.fillStyle = '#ffe59c';
  ctx.fill();
  reg(scene, 'breakpot', c);
  ORIGINS.breakpot = [25 / 54, 50 / 60];
}

function drawPhantom(scene: Phaser.Scene) {
  const W = 160,
    H = 200;
  const { c, ctx } = mkCanvas(W, H, S);
  const cx = 80;

  // Manto abisal exterior con jirones y profundidad
  ctx.beginPath();
  ctx.moveTo(cx - 56, 70);
  ctx.bezierCurveTo(cx - 72, 112, cx - 42, 150, cx - 58, 196);
  ctx.quadraticCurveTo(cx - 40, 176, cx - 30, 192);
  ctx.quadraticCurveTo(cx - 16, 170, cx - 4, 195);
  ctx.quadraticCurveTo(cx + 10, 172, cx + 24, 192);
  ctx.quadraticCurveTo(cx + 38, 170, cx + 56, 196);
  ctx.bezierCurveTo(cx + 42, 150, cx + 72, 112, cx + 56, 70);
  ctx.bezierCurveTo(cx + 42, 40, cx - 42, 40, cx - 56, 70);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx - 56, 40, cx + 56, 196, [
      [0, '#4d446c'],
      [0.42, '#241e3b'],
      [0.78, '#120f22'],
      [1, 'rgba(10,8,20,0.42)'],
    ]),
    INK,
    3.8,
  );

  // Sombreado pictórico, pliegues y trama de tinta
  ctx.save();
  ctx.clip();
  inkHatch(ctx, cx + 8, 66, 56, 126, 7, -0.58, 0.28, 1.4);
  // Pliegues interiores de la túnica
  ctx.strokeStyle = 'rgba(6,4,14,0.65)';
  ctx.lineWidth = 3;
  for (const dx of [-28, -10, 10, 28]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 0.65, 76);
    ctx.quadraticCurveTo(cx + dx * 1.15, 130, cx + dx * 0.9, 186);
    ctx.stroke();
  }
  // Cadenas plateadas cruzadas sobre el pecho
  ctx.strokeStyle = '#9ea6bc';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(cx - 34, 82);
  ctx.quadraticCurveTo(cx, 108, cx + 34, 82);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Manto de hombros con ribete espectral violeta
  ctx.beginPath();
  ctx.moveTo(cx - 52, 74);
  ctx.quadraticCurveTo(cx, 94, cx + 52, 74);
  ctx.lineTo(cx + 44, 52);
  ctx.quadraticCurveTo(cx, 40, cx - 44, 52);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx - 50, 44, cx + 50, 88, [
      [0, '#5a4e7c'],
      [0.55, '#2b2442'],
      [1, '#120e20'],
    ]),
    INK,
    3.2,
  );
  ctx.beginPath();
  ctx.moveTo(cx - 48, 73);
  ctx.quadraticCurveTo(cx, 91, cx + 48, 73);
  rimStroke(ctx, '#c7a4ff', 2.0, 0.72);
  // Broche de calavera plateada sujetando el manto del Fantasma
  ell(ctx, cx, 78, 7.2, 6.2);
  fillStroke(ctx, '#dcd4ee', INK, 2.0);
  ell(ctx, cx - 2.4, 78, 1.6, 2.0);
  ell(ctx, cx + 2.4, 78, 1.6, 2.0);
  ctx.fillStyle = INK;
  ctx.fill();

  // Capucha monumental
  ctx.beginPath();
  ctx.moveTo(cx - 42, 82);
  ctx.bezierCurveTo(cx - 50, 40, cx - 30, 5, cx, 3);
  ctx.bezierCurveTo(cx + 30, 5, cx + 50, 40, cx + 42, 82);
  ctx.quadraticCurveTo(cx, 70, cx - 42, 82);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx - 44, 4, cx + 44, 82, [
      [0, '#625686'],
      [0.45, '#30294a'],
      [1, '#110e1c'],
    ]),
    INK,
    3.8,
  );
  // Filo lunar en la capucha
  ctx.beginPath();
  ctx.moveTo(cx - 34, 54);
  ctx.bezierCurveTo(cx - 36, 22, cx - 18, 9, cx + 4, 7);
  rimStroke(ctx, '#d4c4ff', 2.0, 0.65);

  // Vacío abisal del rostro y ojos incandescentes
  ctx.beginPath();
  ctx.moveTo(cx - 25, 71);
  ctx.bezierCurveTo(cx - 29, 36, cx - 14, 23, cx, 23);
  ctx.bezierCurveTo(cx + 14, 23, cx + 29, 36, cx + 25, 71);
  ctx.quadraticCurveTo(cx, 60, cx - 25, 71);
  ctx.closePath();
  fillStroke(ctx, '#040308', INK, 2.6);

  for (const x of [cx - 9.5, cx + 9.5]) {
    // Halo violeta
    ell(ctx, x, 48, 8.5, 6);
    ctx.fillStyle = rgrad(ctx, x, 48, 1, 8.5, [
      [0, 'rgba(218,186,255,0.65)'],
      [1, 'rgba(130,80,220,0)'],
    ]);
    ctx.fill();
    // Ojo afilado
    ell(ctx, x, 48, 4.6, 3.0);
    ctx.fillStyle = '#efe2ff';
    ctx.fill();
    ell(ctx, x, 48, 2.1, 1.5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  reg(scene, 'phantom', c);

  // Guadaña espectral grabada
  const sc = mkCanvas(200, 110, S);
  const g = sc.ctx;
  g.beginPath();
  g.rect(0, 95, 152, 8);
  fillStroke(
    g,
    lgrad(g, 0, 95, 0, 103, [
      [0, '#72607c'],
      [0.5, '#3b2f46'],
      [1, '#17111e'],
    ]),
    INK,
    2.6,
  );
  // Vendajes y collar metálico
  for (const bx of [36, 86, 134]) {
    g.fillStyle = '#b9a8c8';
    g.fillRect(bx, 94, 7, 10);
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.strokeRect(bx, 94, 7, 10);
  }
  // Hoja creciente con filo de plata lunar
  g.beginPath();
  g.moveTo(138, 100);
  g.bezierCurveTo(148, 56, 188, 28, 198, 4);
  g.bezierCurveTo(188, 42, 168, 58, 159, 100);
  g.closePath();
  fillStroke(
    g,
    lgrad(g, 138, 4, 198, 100, [
      [0, '#f4f0ff'],
      [0.45, '#b0a6cc'],
      [1, '#4e4666'],
    ]),
    INK,
    2.9,
  );
  // Filo cortante resplandeciente y runas lunares grabadas en la hoja
  g.beginPath();
  g.moveTo(144, 96);
  g.bezierCurveTo(153, 58, 188, 32, 196, 8);
  rimStroke(g, '#ffffff', 1.9, 0.88);
  g.strokeStyle = 'rgba(218,180,255,0.78)';
  g.lineWidth = 1.3;
  for (const [rx, ry] of [
    [156, 76],
    [166, 56],
    [178, 38],
  ]) {
    g.beginPath();
    g.moveTo(rx - 3, ry);
    g.lineTo(rx + 2, ry - 4);
    g.lineTo(rx + 4, ry + 2);
    g.stroke();
  }
  reg(scene, 'scythe', sc.c);
}

// ═════════════ VARIANTES DE ENEMIGOS ═════════════
function drawWailer(scene: Phaser.Scene) {
  const { c, ctx } = mkCanvas(86, 114, S);
  const cx = 43;

  // Sudario deshilachado con profundidad pictórica
  ctx.beginPath();
  ctx.moveTo(cx - 27, 43);
  ctx.bezierCurveTo(cx - 42, 68, cx - 24, 79, cx - 34, 108);
  ctx.quadraticCurveTo(cx - 20, 98, cx - 12, 112);
  ctx.quadraticCurveTo(cx, 96, cx + 8, 112);
  ctx.quadraticCurveTo(cx + 17, 98, cx + 32, 108);
  ctx.bezierCurveTo(cx + 22, 79, cx + 42, 68, cx + 27, 43);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx - 34, 28, cx + 34, 112, [
      [0, '#a28aa8'],
      [0.45, '#544262'],
      [0.82, '#281e34'],
      [1, 'rgba(18,12,26,0.35)'],
    ]),
    INK,
    3.1,
  );

  ctx.save();
  ctx.clip();
  inkHatch(ctx, cx + 4, 48, 32, 64, 6.5, -0.58, 0.28, 1.1);
  ctx.restore();

  // Brazos alargados con garras
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 20, 54);
    ctx.bezierCurveTo(cx + s * 44, 58, cx + s * 44, 77, cx + s * 35, 91);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9.2;
    ctx.stroke();
    ctx.strokeStyle = s < 0 ? '#917a9b' : '#655270';
    ctx.lineWidth = 4.6;
    ctx.stroke();
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 35, 90);
      ctx.lineTo(cx + s * (39.5 + k * 3), 101);
      ctx.strokeStyle = '#ece6f4';
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }
  }

  // Máscara trágica de porcelana agrietada
  ell(ctx, cx, 39, 21.5, 25.5);
  fillStroke(
    ctx,
    rgrad(ctx, cx - 6, 30, 2, 29, [
      [0, '#fbf6ee'],
      [0.6, '#d6ccd6'],
      [1, '#7c7286'],
    ]),
    INK,
    3.1,
  );
  // Grieta en la porcelana
  ctx.strokeStyle = 'rgba(20,14,26,0.72)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx + 9, 18);
  ctx.lineTo(cx + 5, 27);
  ctx.lineTo(cx + 10, 32);
  ctx.stroke();
  // Cuencas y lágrimas oscuras
  for (const x of [cx - 8, cx + 8]) {
    ell(ctx, x, 35, 3.8, 4.8);
    ctx.fillStyle = '#180e1c';
    ctx.fill();
    ell(ctx, x, 35.5, 1.3, 1.6);
    ctx.fillStyle = '#e0b8ff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(42,24,48,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x + (x < cx ? -1 : 1), 49);
    ctx.stroke();
  }
  ell(ctx, cx, 52.5, 6.8, 8.2);
  fillStroke(ctx, '#180e1c', INK, 1.8);

  // Corona rota forjada en oro envejecido
  ctx.beginPath();
  ctx.moveTo(cx - 18, 23);
  ctx.lineTo(cx - 10, 11);
  ctx.lineTo(cx - 3, 20);
  ctx.lineTo(cx + 5, 8);
  ctx.lineTo(cx + 17, 24);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#e2c27a';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  reg(scene, 'wailer', c);
}

function drawShellback(scene: Phaser.Scene) {
  const { c, ctx } = mkCanvas(130, 102, S);
  const cx = 65;

  // Patas robustas con garras de marfil
  for (const x of [27, 47, 83, 103]) {
    ctx.beginPath();
    ctx.moveTo(x - 7.5, 70);
    ctx.lineTo(x + 7.5, 70);
    ctx.lineTo(x + 10.5, 92);
    ctx.lineTo(x - 9.5, 92);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, x - 9, 70, x + 10, 92, [
        [0, '#5a8882'],
        [1, '#1e3a3c'],
      ]),
      INK,
      2.6,
    );
    ctx.fillStyle = '#e0cca0';
    ctx.fillRect(x - 9, 88, 19, 5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x - 9, 88, 19, 5);
  }

  // Caparazón abisal con placas esculpidas y brillo húmedo
  ell(ctx, cx, 56, 54, 35);
  fillStroke(
    ctx,
    lgrad(ctx, 14, 18, 114, 92, [
      [0, '#6a9b92'],
      [0.42, '#2d5758'],
      [0.8, '#132c32'],
      [1, '#08151a'],
    ]),
    INK,
    3.8,
  );
  // Domo interior y crestas
  ell(ctx, cx, 53, 38, 25);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#b6c08a';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(5,9,12,0.82)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 12, 53 + Math.sin(a) * 9);
    ctx.lineTo(cx + Math.cos(a) * 36, 53 + Math.sin(a) * 24);
    ctx.stroke();
  }
  // Percebes, espinas dorsales y vetas bioluminiscentes en el caparazón
  for (const [bx, by, br] of [
    [34, 42, 4.2],
    [41, 37, 3.2],
    [52, 32, 3.6],
  ]) {
    ell(ctx, bx, by, br, br * 0.75);
    fillStroke(ctx, '#c8bfa4', INK, 1.3);
  }
  // Vetas turquesa bioluminiscentes en las suturas del domo
  ctx.strokeStyle = 'rgba(116,250,224,0.48)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 14, 53 + Math.sin(a) * 10);
    ctx.lineTo(cx + Math.cos(a) * 32, 53 + Math.sin(a) * 21);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(cx - 18, 38, 18, 8, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(182,244,232,0.22)';
  ctx.fill();

  // Cabeza reptiliana feroz
  ell(ctx, 112, 61, 19, 15.5);
  fillStroke(
    ctx,
    lgrad(ctx, 94, 46, 130, 76, [
      [0, '#89b8aa'],
      [0.55, '#4c7a72'],
      [1, '#1e3c3a'],
    ]),
    INK,
    3.1,
  );
  for (const x of [107, 119]) {
    ell(ctx, x, 57.5, 3.6, 3.8);
    ctx.fillStyle = '#ffe57a';
    ctx.fill();
    ell(ctx, x, 57.5, 1.3, 2.3);
    ctx.fillStyle = INK;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(118, 69);
  ctx.lineTo(129, 71.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  reg(scene, 'shellback', c);
}

function drawLamia(scene: Phaser.Scene) {
  const { c, ctx } = mkCanvas(104, 140, S);
  const cx = 52;

  // Cola de serpiente iridiscente con escamas
  ctx.beginPath();
  ctx.moveTo(cx - 11, 73);
  ctx.bezierCurveTo(cx - 35, 90, cx - 33, 119, cx - 9, 126);
  ctx.bezierCurveTo(cx + 26, 136, cx + 42, 112, cx + 24, 98);
  ctx.bezierCurveTo(cx + 8, 85, cx - 7, 110, cx + 6, 114);
  ctx.bezierCurveTo(cx + 16, 118, cx + 20, 111, cx + 9, 104);
  ctx.bezierCurveTo(cx - 1, 97, cx + 1, 88, cx + 12, 80);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, 20, 70, 82, 135, [
      [0, '#7ea06f'],
      [0.45, '#3b5941'],
      [1, '#15241e'],
    ]),
    INK,
    3.3,
  );
  ctx.strokeStyle = 'rgba(210,224,136,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(cx + 1, 94 + i * 4.2, 14.5 - i * 0.85, 0.25, 2.85);
    ctx.stroke();
  }

  // Corsé aterciopelado con filigrana dorada
  ctx.beginPath();
  ctx.moveTo(cx - 20, 42);
  ctx.quadraticCurveTo(cx, 28, cx + 20, 42);
  ctx.lineTo(cx + 15, 82);
  ctx.lineTo(cx - 15, 82);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, 30, 34, 74, 82, [
      [0, '#8a6086'],
      [0.55, '#4f3354'],
      [1, '#221429'],
    ]),
    INK,
    3.1,
  );
  // Cinturón de oro martillado con gema
  ctx.fillStyle = '#e2c172';
  ctx.fillRect(cx - 17, 65, 34, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(cx - 17, 65, 34, 6);
  ell(ctx, cx, 68, 3.2, 3.2);
  fillStroke(ctx, '#b8f06c', INK, 1);

  // Brazos canalizando magia con brazaletes
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 16, 48);
    ctx.quadraticCurveTo(cx + s * 34, 60, cx + s * 31, 76);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.4;
    ctx.stroke();
    ctx.strokeStyle = s < 0 ? '#e3b892' : '#bc8f6e';
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ell(ctx, cx + s * 30, 72, 3.2, 2.2);
    fillStroke(ctx, '#e2c172', INK, 1);
  }

  // Cabeza, cabellera oscura y ojos de víbora
  ell(ctx, cx, 28, 17, 20);
  fillStroke(
    ctx,
    lgrad(ctx, cx - 16, 12, cx + 16, 46, [
      [0, '#ebc29e'],
      [1, '#b58462'],
    ]),
    INK,
    2.9,
  );
  ctx.beginPath();
  ctx.moveTo(cx - 19, 28);
  ctx.quadraticCurveTo(cx - 8, 0, cx + 14, 9);
  ctx.quadraticCurveTo(cx + 24, 21, cx + 16, 39);
  ctx.quadraticCurveTo(cx + 7, 18, cx - 18, 30);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, cx - 18, 2, cx + 22, 38, [
      [0, '#4d3b32'],
      [1, '#1a1210'],
    ]),
    INK,
    2.5,
  );
  // Diadema ofídica de oro sobre la frente de la Lamia
  ctx.beginPath();
  ctx.moveTo(cx - 12, 18);
  ctx.quadraticCurveTo(cx, 11, cx + 12, 18);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.strokeStyle = '#f0cf72';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ell(ctx, cx, 14.2, 2.5, 2.5);
  fillStroke(ctx, '#a6ff68', INK, 0.8);
  for (const x of [cx - 6, cx + 6]) {
    ell(ctx, x, 28, 3.9, 2.8);
    ctx.fillStyle = '#e5ff78';
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(x - 0.85, 26.2, 1.7, 3.6);
  }

  reg(scene, 'lamia', c);
}

function drawFamiliar(scene: Phaser.Scene) {
  const { c, ctx } = mkCanvas(54, 60, S);
  const cx = 27;

  // Cola curvada felina con borde lunar
  ctx.beginPath();
  ctx.moveTo(39, 44);
  ctx.bezierCurveTo(58, 42, 54, 18, 43, 24);
  ctx.bezierCurveTo(38, 27, 43, 34, 47, 30);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9.2;
  ctx.stroke();
  ctx.strokeStyle = '#211d2c';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Cuerpo y pelaje oscuro
  ell(ctx, cx, 40, 15.5, 17);
  fillStroke(
    ctx,
    lgrad(ctx, 10, 26, 44, 56, [
      [0, '#3e384e'],
      [0.55, '#1e1b29'],
      [1, '#0b0a11'],
    ]),
    INK,
    2.6,
  );
  // Pechera clara + collar rúnico de oro
  ctx.fillStyle = '#9c9286';
  ctx.beginPath();
  ctx.ellipse(cx, 45, 5.2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2c176';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 10, 34);
  ctx.quadraticCurveTo(cx, 38, cx + 10, 34);
  ctx.stroke();
  ell(ctx, cx, 38, 2.4, 2.4);
  fillStroke(ctx, '#f8e094', INK, 1);

  for (const x of [20, 32]) {
    ctx.fillStyle = '#17151d';
    ctx.fillRect(x - 3, 51, 6, 7);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x - 3, 51, 6, 7);
  }

  // Cabeza y orejas puntiagudas
  ctx.beginPath();
  ctx.moveTo(13, 30);
  ctx.lineTo(14.5, 8.5);
  ctx.lineTo(23, 17);
  ctx.quadraticCurveTo(27, 13, 31, 17);
  ctx.lineTo(40.5, 8);
  ctx.lineTo(42, 31);
  ctx.quadraticCurveTo(27, 40, 13, 30);
  ctx.closePath();
  fillStroke(
    ctx,
    lgrad(ctx, 13, 10, 42, 36, [
      [0, '#3c364c'],
      [0.55, '#221e2e'],
      [1, '#0f0d16'],
    ]),
    INK,
    2.8,
  );
  ctx.fillStyle = '#be7b88';
  poly(ctx, [
    [16, 13.5],
    [18, 24],
    [22, 18],
  ]);
  ctx.fill();
  poly(ctx, [
    [35, 18],
    [39, 13],
    [38, 25],
  ]);
  ctx.fill();

  // Ojos ámbar luminosos con brillo
  for (const x of [21, 34]) {
    ell(ctx, x, 27, 3.6, 3.2);
    ctx.fillStyle = '#f2d078';
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(x - 0.85, 25.4, 1.7, 3.2);
    ell(ctx, x - 1, 26, 0.85, 0.85);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  // Bigotes delicados
  ctx.strokeStyle = 'rgba(218,210,196,0.58)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(14, 30);
  ctx.lineTo(7, 29);
  ctx.moveTo(14, 32);
  ctx.lineTo(8, 33.5);
  ctx.moveTo(40, 30);
  ctx.lineTo(47, 29);
  ctx.moveTo(40, 32);
  ctx.lineTo(46, 33.5);
  ctx.stroke();
  reg(scene, 'familiar', c);
}

// ═════════════ EFECTOS ═════════════
function drawFx(scene: Phaser.Scene) {
  {
    const { c, ctx } = mkCanvas(128, 128);
    ctx.fillStyle = rgrad(ctx, 64, 64, 0, 64, [
      [0, 'rgba(255,255,255,0.92)'],
      [0.24, 'rgba(255,255,255,0.44)'],
      [0.58, 'rgba(255,255,255,0.1)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(0, 0, 128, 128);
    reg(scene, 'glow', c);
  }

  {
    const { c, ctx } = mkCanvas(48, 48);
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.quadraticCurveTo(26, 22, 48, 24);
    ctx.quadraticCurveTo(26, 26, 24, 48);
    ctx.quadraticCurveTo(22, 26, 0, 24);
    ctx.quadraticCurveTo(22, 22, 24, 0);
    ctx.fillStyle = '#fff';
    ctx.fill();
    reg(scene, 'spark', c);
  }

  // Corte creciente pictórico con filo ardiente y estela de tinta
  {
    const { c, ctx } = mkCanvas(200, 240, S);
    const cy = 120,
      cx0 = 30,
      R = 150;
    // Estela principal luminosa
    ctx.beginPath();
    ctx.arc(cx0, cy, R, -0.94, 0.94);
    ctx.quadraticCurveTo(cx0 + 126, cy, cx0 + R * Math.cos(-0.94), cy + R * Math.sin(-0.94));
    ctx.closePath();
    ctx.fillStyle = lgrad(ctx, cx0, 0, cx0 + R, 0, [
      [0, 'rgba(255,255,255,0)'],
      [0.42, 'rgba(160,248,240,0.42)'],
      [0.82, 'rgba(235,255,252,0.92)'],
      [1, 'rgba(255,255,255,1)'],
    ]);
    ctx.fill();
    // Filo cortante exterior
    ctx.beginPath();
    ctx.arc(cx0, cy, R - 2, -0.9, 0.9);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 4.2;
    ctx.stroke();
    // Trazos de pincel seco interiores
    ctx.beginPath();
    ctx.arc(cx0 - 8, cy, R - 14, -0.75, 0.75);
    ctx.strokeStyle = 'rgba(210,255,248,0.55)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    reg(scene, 'slash', c);
  }

  // Proyectil rúnico creciente
  {
    const { c, ctx } = mkCanvas(130, 60, S);
    // Halo de estela trasera
    ctx.fillStyle = lgrad(ctx, 18, 30, 108, 30, [
      [0, 'rgba(255,232,140,0)'],
      [0.65, 'rgba(255,232,140,0.28)'],
      [1, 'rgba(255,255,255,0.55)'],
    ]);
    ctx.beginPath();
    ctx.ellipse(70, 30, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Creciente brillante
    ctx.beginPath();
    ctx.arc(92, 30, 22, 0.5 * Math.PI + 0.1, 2.5 * Math.PI - 0.1);
    ctx.arc(80, 30, 17, 2.5 * Math.PI - 0.6, 0.5 * Math.PI + 0.6, true);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, 70, 8, 114, 52, [
        [0, '#ffffff'],
        [0.55, '#fff0b2'],
        [1, '#f2b838'],
      ]),
      '#fff8d0',
      2.2,
    );
    reg(scene, 'bolt', c);
  }

  // Sombra bicapa isométrica 2:1 (contacto AO + sombra proyectada direccional)
  {
    const { c, ctx } = mkCanvas(120, 62);
    isoShadow(ctx, 48, 28, 34, 17, 0.72, 0.72);
    reg(scene, 'shadow', c);
  }

  ['0', '1'].forEach((d) => {
    const { c, ctx } = mkCanvas(24, 30, S);
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d8fff6';
    ctx.fillText(d, 12, 16);
    reg(scene, 'bit' + d, c);
  });

  {
    const { c, ctx } = mkCanvas(128, 128);
    ctx.fillStyle = rgrad(ctx, 64, 64, 0, 60, [
      [0, 'rgba(255,255,255,0.96)'],
      [0.2, 'rgba(255,255,255,0.86)'],
      [0.42, 'rgba(255,255,255,0.24)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(0, 0, 128, 128);
    reg(scene, 'orb', c);
  }

  {
    const { c, ctx } = mkCanvas(VIEW_W, VIEW_H);
    ctx.fillStyle = rgrad(ctx, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.36, VIEW_W * 0.62, [
      [0, 'rgba(2,5,8,0)'],
      [0.68, 'rgba(2,5,8,0.32)'],
      [1, 'rgba(1,2,4,0.82)'],
    ]);
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    reg(scene, 'vignette', c);
  }
}

// ═════════════ ICONOS DE DIOSES / RECOMPENSAS ═════════════
export const GODS: Record<string, { name: string; color: string; hex: number }> = {
  zeus: { name: 'Zeus', color: '#ffe94a', hex: 0xffe94a },
  poseidon: { name: 'Poseidón', color: '#4fc3ff', hex: 0x4fc3ff },
  demeter: { name: 'Deméter', color: '#a8ecff', hex: 0xa8ecff },
  aphrodite: { name: 'Afrodita', color: '#ff7fa8', hex: 0xff7fa8 },
  hestia: { name: 'Hestia', color: '#ff8a30', hex: 0xff8a30 },
  hermes: { name: 'Hermes', color: '#ffd24a', hex: 0xffd24a },
  artemis: { name: 'Artemisa', color: '#6dff9a', hex: 0x6dff9a },
  heart: { name: 'Corazón de Centauro', color: '#ff5c6a', hex: 0xff5c6a },
  magick: { name: 'Cristal de Magia', color: '#8f9bff', hex: 0x8f9bff },
  boss: { name: 'Guardián', color: '#d98aa6', hex: 0xd98aa6 },
  heal: { name: 'Fuente del Olvido', color: '#7fd6ff', hex: 0x7fd6ff },
};

function strokeBoth(ctx: Ctx, col: string, w: number, fn: () => void) {
  fn();
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 3.2;
  ctx.stroke();
  fn();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.stroke();
}

function drawIcons(scene: Phaser.Scene) {
  const glyphs: Record<string, (ctx: Ctx, col: string) => void> = {
    zeus: (ctx) => {
      poly(ctx, [
        [37, 7],
        [17, 35],
        [29, 35],
        [22, 58],
        [48, 26],
        [35, 26],
        [44, 7],
      ]);
      fillStroke(
        ctx,
        lgrad(ctx, 18, 8, 46, 56, [
          [0, '#ffffff'],
          [0.5, '#fff198'],
          [1, '#e6ae22'],
        ]),
        INK,
        2.7,
      );
    },
    poseidon: (ctx, col) => {
      strokeBoth(ctx, col, 3.6, () => {
        ctx.beginPath();
        ctx.moveTo(32, 56);
        ctx.lineTo(32, 14);
      });
      strokeBoth(ctx, col, 3.6, () => {
        ctx.beginPath();
        ctx.moveTo(19, 14);
        ctx.lineTo(19, 28);
        ctx.quadraticCurveTo(19, 40, 32, 40);
        ctx.quadraticCurveTo(45, 40, 45, 28);
        ctx.lineTo(45, 14);
      });
    },
    demeter: (ctx, col) => {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        strokeBoth(ctx, col, 3, () => {
          ctx.beginPath();
          ctx.moveTo(32 + Math.cos(a) * 20, 32 + Math.sin(a) * 20);
          ctx.lineTo(32 - Math.cos(a) * 20, 32 - Math.sin(a) * 20);
        });
      }
    },
    aphrodite: (ctx) => {
      ctx.beginPath();
      ctx.moveTo(32, 54);
      ctx.bezierCurveTo(6, 36, 10, 10, 26, 14);
      ctx.bezierCurveTo(30, 15, 32, 19, 32, 22);
      ctx.bezierCurveTo(32, 19, 34, 15, 38, 14);
      ctx.bezierCurveTo(54, 10, 58, 36, 32, 54);
      fillStroke(
        ctx,
        lgrad(ctx, 10, 10, 54, 54, [
          [0, '#ffd4e8'],
          [0.5, '#ff7ab2'],
          [1, '#c42468'],
        ]),
        INK,
        2.8,
      );
    },
    hestia: (ctx) => {
      ctx.beginPath();
      ctx.moveTo(32, 6);
      ctx.bezierCurveTo(36, 22, 54, 26, 50, 42);
      ctx.bezierCurveTo(48, 54, 38, 58, 32, 58);
      ctx.bezierCurveTo(24, 58, 14, 54, 14, 42);
      ctx.bezierCurveTo(14, 32, 22, 30, 24, 20);
      ctx.bezierCurveTo(28, 24, 28, 28, 30, 30);
      ctx.bezierCurveTo(30, 20, 30, 12, 32, 6);
      fillStroke(
        ctx,
        lgrad(ctx, 0, 6, 0, 58, [
          [0, '#fff098'],
          [0.5, '#ff982e'],
          [1, '#c6280c'],
        ]),
        INK,
        2.8,
      );
    },
    hermes: (ctx) => {
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(20, 46);
        ctx.rotate(-0.25 - i * 0.32);
        ell(ctx, 18, 0, 20 - i * 1.5, 5.4);
        fillStroke(ctx, i % 2 ? '#ffe998' : '#ffffff', INK, 2.2);
        ctx.restore();
      }
    },
    artemis: (ctx, col) => {
      strokeBoth(ctx, col, 3.4, () => {
        ctx.beginPath();
        ctx.arc(42, 32, 22, 1.58, 4.7);
      });
      strokeBoth(ctx, '#ffffff', 2.2, () => {
        ctx.beginPath();
        ctx.moveTo(8, 32);
        ctx.lineTo(50, 32);
      });
    },
    heart: (ctx) => {
      ctx.beginPath();
      ctx.moveTo(32, 54);
      ctx.bezierCurveTo(4, 34, 10, 8, 26, 14);
      ctx.bezierCurveTo(30, 16, 32, 19, 32, 22);
      ctx.bezierCurveTo(32, 19, 34, 16, 38, 14);
      ctx.bezierCurveTo(54, 8, 60, 34, 32, 54);
      fillStroke(
        ctx,
        lgrad(ctx, 8, 8, 56, 56, [
          [0, '#ff9ca6'],
          [0.5, '#e23446'],
          [1, '#8c0e1e'],
        ]),
        INK,
        3,
      );
    },
    magick: (ctx) => {
      poly(ctx, [
        [32, 6],
        [50, 26],
        [32, 58],
        [14, 26],
      ]);
      fillStroke(
        ctx,
        lgrad(ctx, 14, 6, 50, 58, [
          [0, '#e6eaff'],
          [0.5, '#7e88f6'],
          [1, '#323aa8'],
        ]),
        INK,
        3,
      );
    },
    heal: (ctx) => {
      ctx.beginPath();
      ctx.moveTo(14, 18);
      ctx.quadraticCurveTo(16, 44, 32, 44);
      ctx.quadraticCurveTo(48, 44, 50, 18);
      ctx.closePath();
      fillStroke(ctx, '#3a6a86', INK, 2.6);
      ell(ctx, 32, 18, 18, 6);
      fillStroke(ctx, '#ccf0ff', INK, 2.2);
    },
    boss: (ctx) => {
      ell(ctx, 32, 28, 15, 14);
      fillStroke(ctx, '#f4f0dc', INK, 2.6);
      ell(ctx, 26, 29, 4, 5);
      ctx.fillStyle = INK;
      ctx.fill();
      ell(ctx, 38, 29, 4, 5);
      ctx.fill();
    },
  };

  for (const key of Object.keys(glyphs)) {
    const col = GODS[key].color;
    const { c, ctx } = mkCanvas(64, 64, S);
    // Aro exterior de hierro forjado y tinta
    ell(ctx, 32, 32, 30, 30);
    fillStroke(ctx, '#090c12', INK, 2.6);
    // Medallón esmaltado con brillo radial
    ell(ctx, 32, 32, 27, 27);
    fillStroke(
      ctx,
      rgrad(ctx, 26, 22, 2, 29, [
        [0, hexToRgba(col, 0.34)],
        [0.45, '#192128'],
        [1, '#05080c'],
      ]),
      col,
      2.2,
    );
    // Aro de filigrana interior
    ell(ctx, 32, 32, 23.5, 23.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(32, 32, 23, 0, Math.PI * 2);
    ctx.clip();
    glyphs[key](ctx, col);
    ctx.restore();
    reg(scene, 'ico_' + key, c);
  }
}

// ═════════════ BOTÍN INTERACTUABLE Y RESTOS DE ENEMIGOS CAÍDOS ═════════════
function drawLootAndCorpses(scene: Phaser.Scene) {
  // ── 1. Relicario de cámara cerrado (obsidiana, oro bruñido y cerradura arcana) ──
  {
    const w = 96,
      h = 84;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 48;
    isoShadow(ctx, cx, 68, 34, 12, 0.85, 0.7);

    // Resplandor sutil del sello dorado
    ctx.fillStyle = rgrad(ctx, cx, 42, 4, 38, [
      [0, 'rgba(246,214,126,0.28)'],
      [0.6, 'rgba(110,245,190,0.12)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.fillRect(6, 4, 84, 72);

    // Patas de garra de bronce
    for (const [fx, fy] of [
      [cx - 26, 61],
      [cx, 72],
      [cx + 26, 61],
    ]) {
      ell(ctx, fx, fy, 4.8, 3.2);
      fillStroke(ctx, '#c89b44', INK, 1.8);
    }

    // Cara frontal-izquierda de obsidiana tallada
    poly(ctx, [
      [cx - 28, 38],
      [cx, 52],
      [cx, 70],
      [cx - 28, 56],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 28, 38, cx, 70, [
        [0, '#363b52'],
        [0.5, '#1c1f2e'],
        [1, '#0d0f18'],
      ]),
      INK,
      2.8,
    );

    // Cara frontal-derecha en sombra profunda
    poly(ctx, [
      [cx, 52],
      [cx + 28, 38],
      [cx + 28, 56],
      [cx, 70],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx, 52, cx + 28, 56, [
        [0, '#1d2030'],
        [1, '#090b12'],
      ]),
      INK,
      2.8,
    );

    // Tapa abovedada con bisel dorado
    ctx.beginPath();
    ctx.moveTo(cx - 29, 37);
    ctx.quadraticCurveTo(cx - 14, 15, cx, 18);
    ctx.quadraticCurveTo(cx + 18, 22, cx + 29, 37);
    ctx.lineTo(cx, 52);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 28, 16, cx + 28, 52, [
        [0, '#5a5f80'],
        [0.42, '#2d3146'],
        [0.82, '#171926'],
        [1, '#0c0d16'],
      ]),
      INK,
      3.0,
    );

    // Flejes de oro bruñido sobre la tapa y los flancos
    const drawBand = (pts: [number, number][]) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.2;
      ctx.stroke();
      ctx.strokeStyle = '#e6c16c';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 1.0;
      ctx.stroke();
    };
    drawBand([
      [cx - 18, 27],
      [cx - 8, 46],
      [cx - 8, 65],
    ]);
    drawBand([
      [cx + 12, 26],
      [cx + 18, 43],
      [cx + 18, 61],
    ]);

    // Ribete dorado superior en la junta
    ctx.beginPath();
    ctx.moveTo(cx - 28, 38);
    ctx.lineTo(cx, 52);
    ctx.lineTo(cx + 28, 38);
    ctx.strokeStyle = '#f0cf7d';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Escudo de cerradura dorado + gema esmeralda incandescente
    poly(ctx, [
      [cx, 44],
      [cx + 6.5, 50],
      [cx, 59],
      [cx - 6.5, 50],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 6, 44, cx + 6, 59, [
        [0, '#fff2b8'],
        [0.55, '#d6a442'],
        [1, '#7a5216'],
      ]),
      INK,
      1.8,
    );
    ell(ctx, cx, 51, 2.7, 3.3);
    fillStroke(ctx, '#7effcf', INK, 0.9);
    ell(ctx, cx - 0.8, 49.8, 1.0, 1.0);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Filo especular lunar en la bóveda izquierda
    ctx.beginPath();
    ctx.moveTo(cx - 23, 33);
    ctx.quadraticCurveTo(cx - 11, 19, cx + 1, 20.5);
    rimStroke(ctx, '#d9e0ff', 1.6, 0.65);

    reg(scene, 'loot_reliquary', c);
    ORIGINS.loot_reliquary = [cx / w, 68 / h];
  }

  // ── 2. Relicario abierto y saqueado ──
  {
    const w = 96,
      h = 84;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 48;
    isoShadow(ctx, cx, 68, 34, 12, 0.85, 0.62);

    // Tapa abierta inclinada hacia atrás
    poly(ctx, [
      [cx - 28, 38],
      [cx - 22, 14],
      [cx + 6, 6],
      [cx + 28, 38],
      [cx, 32],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 24, 8, cx + 24, 38, [
        [0, '#3e4258'],
        [1, '#121420'],
      ]),
      INK,
      2.6,
    );
    // Interior de terciopelo oscuro vacío
    poly(ctx, [
      [cx, 28],
      [cx + 26, 39],
      [cx, 51],
      [cx - 26, 39],
    ]);
    fillStroke(ctx, '#1b0d14', INK, 2.2);

    // Base frontal-izquierda y derecha
    poly(ctx, [
      [cx - 28, 38],
      [cx, 52],
      [cx, 70],
      [cx - 28, 56],
    ]);
    fillStroke(ctx, '#1d202e', INK, 2.8);
    poly(ctx, [
      [cx, 52],
      [cx + 28, 38],
      [cx + 28, 56],
      [cx, 70],
    ]);
    fillStroke(ctx, '#0d0f18', INK, 2.8);

    // Ribetes envejecidos apagados
    ctx.strokeStyle = '#9c8248';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(cx - 28, 38);
    ctx.lineTo(cx, 52);
    ctx.lineTo(cx + 28, 38);
    ctx.stroke();

    reg(scene, 'loot_reliquary_open', c);
    ORIGINS.loot_reliquary_open = [cx / w, 68 / h];
  }

  // ── 3. Restos de Sombra / Espectro caído (manto rasgado, máscara rota y brasa) ──
  {
    const w = 96,
      h = 64;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 48,
      cy = 38;
    isoShadow(ctx, cx, cy + 4, 34, 13, 0.5, 0.65);

    // Sudario espectral colapsado en el suelo
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 2);
    ctx.bezierCurveTo(cx - 24, cy - 16, cx + 16, cy - 15, cx + 32, cy - 2);
    ctx.bezierCurveTo(cx + 38, cy + 10, cx + 12, cy + 17, cx - 10, cy + 14);
    ctx.bezierCurveTo(cx - 26, cy + 15, cx - 40, cy + 9, cx - 34, cy + 2);
    ctx.closePath();
    fillStroke(
      ctx,
      lgrad(ctx, cx - 34, cy - 14, cx + 34, cy + 14, [
        [0, '#4f6d78'],
        [0.45, '#253946'],
        [1, '#0c151e'],
      ]),
      INK,
      2.6,
    );
    // Pliegues del tejido y cadena rota
    ctx.strokeStyle = 'rgba(130,224,220,0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy);
    ctx.quadraticCurveTo(cx - 6, cy - 7, cx + 18, cy + 2);
    ctx.stroke();
    ctx.strokeStyle = '#9eaab4';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 7);
    ctx.quadraticCurveTo(cx - 8, cy + 13, cx + 12, cy + 9);
    ctx.stroke();
    ctx.setLineDash([]);

    // Máscara de porcelana agrietada
    ell(ctx, cx + 8, cy - 4, 9.5, 6.8, 0.25);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 1, cy - 10, cx + 18, cy + 3, [
        [0, '#f4efe6'],
        [0.65, '#c6beca'],
        [1, '#70687a'],
      ]),
      INK,
      2.0,
    );
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy - 9);
    ctx.lineTo(cx + 9, cy - 3);
    ctx.lineTo(cx + 12, cy + 1);
    ctx.stroke();
    ell(ctx, cx + 4.5, cy - 4.5, 1.8, 1.4);
    ctx.fillStyle = INK;
    ctx.fill();

    // Brasa de alma persistente
    ell(ctx, cx - 8, cy - 4, 4.5, 3.2);
    ctx.fillStyle = rgrad(ctx, cx - 8, cy - 4, 0.5, 6, [
      [0, '#e8fff9'],
      [0.5, '#6bf5d6'],
      [1, 'rgba(60,210,180,0)'],
    ]);
    ctx.fill();

    reg(scene, 'corpse_shade', c);
    ORIGINS.corpse_shade = [0.5, 0.66];
  }

  // ── 4. Restos de Esqueleto / Guerrero caído (cráneo, costillas y hombrera de bronce) ──
  {
    const w = 98,
      h = 66;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 49,
      cy = 40;
    isoShadow(ctx, cx, cy + 4, 34, 13, 0.5, 0.65);

    // Paño desgarrado carmesí bajo los huesos
    poly(ctx, [
      [cx - 32, cy + 2],
      [cx - 6, cy - 11],
      [cx + 26, cy - 5],
      [cx + 30, cy + 10],
      [cx - 14, cy + 14],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 30, cy - 10, cx + 30, cy + 12, [
        [0, '#9e382e'],
        [0.6, '#5c1c1c'],
        [1, '#260a0e'],
      ]),
      INK,
      2.3,
    );

    // Huesos largos y costillas dispersas
    const bone = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#dce8ec';
      ctx.lineWidth = 3.0;
      ctx.stroke();
    };
    bone(cx - 24, cy + 5, cx - 4, cy - 3);
    bone(cx - 12, cy + 9, cx + 10, cy + 4);
    bone(cx + 4, cy - 7, cx + 22, cy + 3);

    // Hombrera de bronce deslustrada
    ell(ctx, cx - 14, cy - 4, 10, 6.2, -0.3);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 24, cy - 10, cx - 4, cy + 2, [
        [0, '#e2b262'],
        [0.6, '#8f5b22'],
        [1, '#3b210a'],
      ]),
      INK,
      2.0,
    );

    // Cráneo agrietado con chispa cian tenue
    ell(ctx, cx + 12, cy - 6, 9.8, 8.2, 0.18);
    fillStroke(
      ctx,
      rgrad(ctx, cx + 9, cy - 9, 1.5, 11, [
        [0, '#ffffff'],
        [0.6, '#d2e2e8'],
        [1, '#7c96a2'],
      ]),
      INK,
      2.4,
    );
    ell(ctx, cx + 8.5, cy - 6, 2.3, 2.6);
    ctx.fillStyle = INK;
    ctx.fill();
    ell(ctx, cx + 8.5, cy - 6, 1.1, 1.2);
    ctx.fillStyle = '#75f8ff';
    ctx.fill();
    ell(ctx, cx + 15.5, cy - 5, 2.1, 2.3);
    ctx.fillStyle = INK;
    ctx.fill();

    reg(scene, 'corpse_skel', c);
    ORIGINS.corpse_skel = [0.5, 0.66];
  }

  // ── 5. Restos Pesados / Guardián caído (placas de coraza, esquirlas y núcleo de brasa) ──
  {
    const w = 116,
      h = 74;
    const { c, ctx } = mkCanvas(w, h, S);
    const cx = 58,
      cy = 44;
    isoShadow(ctx, cx, cy + 5, 44, 16, 0.55, 0.72);

    // Placa principal de coraza abisal partida
    poly(ctx, [
      [cx - 38, cy + 2],
      [cx - 18, cy - 16],
      [cx + 16, cy - 14],
      [cx + 38, cy + 2],
      [cx + 14, cy + 16],
      [cx - 22, cy + 14],
    ]);
    fillStroke(
      ctx,
      lgrad(ctx, cx - 36, cy - 16, cx + 36, cy + 16, [
        [0, '#5a7882'],
        [0.45, '#2b3e48'],
        [1, '#0e161c'],
      ]),
      INK,
      3.0,
    );
    // Ribete dorado y remaches
    ctx.strokeStyle = '#dfb864';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 1);
    ctx.lineTo(cx - 13, cy - 11);
    ctx.lineTo(cx + 12, cy - 10);
    ctx.stroke();
    for (const [rx, ry] of [
      [cx - 22, cy + 6],
      [cx + 22, cy + 4],
      [cx - 4, cy + 10],
    ]) {
      ell(ctx, rx, ry, 2.0, 2.0);
      fillStroke(ctx, '#f2d686', INK, 0.8);
    }
    // Fractura central con incandescencia arcana
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 10);
    ctx.lineTo(cx + 3, cy - 1);
    ctx.lineTo(cx - 4, cy + 9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = '#7effc4';
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Casco / coraza secundaria a la derecha
    ell(ctx, cx + 22, cy - 6, 11, 7.5, -0.2);
    fillStroke(
      ctx,
      lgrad(ctx, cx + 11, cy - 14, cx + 33, cy + 2, [
        [0, '#809ba2'],
        [0.6, '#364a54'],
        [1, '#121c22'],
      ]),
      INK,
      2.4,
    );

    reg(scene, 'corpse_heavy', c);
    ORIGINS.corpse_heavy = [0.5, 0.66];
  }
}

export function buildAllTextures(scene: Phaser.Scene) {
  drawAtmosphere(scene);
  for (const b of Object.values(BIOMES)) {
    drawBackground(scene, b);
    drawDoors(scene, b);
    drawForeground(scene, b);
    drawCanopy(scene, b);
  }
  drawProps(scene);
  drawBreakPot(scene);
  drawLootAndCorpses(scene);
  drawMelinoe(scene);
  drawShade(scene);
  drawWailer(scene);
  drawSkeleton(scene, 'spear_body', false);
  drawSkeleton(scene, 'archer_body', true);
  drawBrute(scene, 'brute', false);
  drawBrute(scene, 'captain', true);
  drawShellback(scene);
  drawLamia(scene);
  drawFamiliar(scene);
  drawAnchor(scene);
  drawUrn(scene);
  drawPhantom(scene);
  drawFx(scene);
  drawIcons(scene);
}

void rngf;
