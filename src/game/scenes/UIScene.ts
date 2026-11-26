// ───────────────────────────────────────────────────────────────
//  UIScene · HUD responsivo (escritorio + tablet + smartphone),
//  telón de fundido a negro entre salas, diálogos, bendiciones y fin
// ───────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import { GODS } from '../art_chars';
import { input, net, pose, sfx } from '../services';
import { bus } from '../bus';
import { run, RARITY } from '../state';
import { DIALOGUES, SPEAKER_META, dialogueState, BARKS } from '../dialogue';
import type { BarkKey } from '../dialogue';
import { computeResponsiveLayout } from '../responsive';
import type { ResponsiveLayout } from '../responsive';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pts = (arr: [number, number][]) => arr.map(([x, y]) => ({ x, y }));
const FONT_T = 'Cinzel, Georgia, serif';
const FONT_N = 'Rajdhani, Arial, sans-serif';

export class UIScene extends Phaser.Scene {
  private vw = 1600;
  private vh = 900;
  private touchControlsOn = false;
  private layout: ResponsiveLayout = computeResponsiveLayout(1600, 900, false);

  private g!: Phaser.GameObjects.Graphics;
  private vignette!: Phaser.GameObjects.Image;
  private hurt!: Phaser.GameObjects.Rectangle;
  private fadeCurtain!: Phaser.GameObjects.Rectangle;
  private tRoom!: Phaser.GameObjects.Text;
  private tRegion!: Phaser.GameObjects.Text;
  private tBoon!: Phaser.GameObjects.Text;
  private tEst!: Phaser.GameObjects.Text;
  private tHp!: Phaser.GameObjects.Text;
  private tMag!: Phaser.GameObjects.Text;
  private tNet!: Phaser.GameObjects.Text;
  private tPose!: Phaser.GameObjects.Text;
  private tBoss!: Phaser.GameObjects.Text;
  private slotKeys: Phaser.GameObjects.Text[] = [];
  private banner!: Phaser.GameObjects.Container;
  private bTitle!: Phaser.GameObjects.Text;
  private bSub!: Phaser.GameObjects.Text;
  private bLine!: Phaser.GameObjects.Rectangle;
  private boonIcons: Phaser.GameObjects.Container[] = [];
  private boonCount = -1;
  private hpTrail = 100;
  private modal: Phaser.GameObjects.Container | null = null;
  private modalAt = 0;
  private sel = 0;
  private cards: { c: Phaser.GameObjects.Container; bg: Phaser.GameObjects.Rectangle }[] = [];
  private endC: Phaser.GameObjects.Container | null = null;
  private endMode = '';
  private endAt = 0;
  private unsub: (() => void)[] = [];
  private onResizeCb?: (gameSize: Phaser.Structs.Size) => void;

  // ── diálogo estilo Hades II ──
  private dlgC: Phaser.GameObjects.Container | null = null;
  private dlgG!: Phaser.GameObjects.Graphics;
  private dlgPortrait: Phaser.GameObjects.Image | null = null;
  private dlgName: Phaser.GameObjects.Text | null = null;
  private dlgNameMaxW = 320;
  private dlgText: Phaser.GameObjects.Text | null = null;
  private dlgHint: Phaser.GameObjects.Text | null = null;
  private dlgShown = 0;
  private dlgFull = '';
  private dlgTick = 0;
  private dlgStartedAt = 0;

  // ── avisos cortos no bloqueantes ──
  private barkC: Phaser.GameObjects.Container | null = null;
  private barkQueue: { text: string; color: string }[] = [];
  private barkUntil = 0;

  constructor() {
    super('UI');
  }

  /** Wrapper de texto de Phaser con actualización controlada para evitar re-rasterizados */
  private txt(x: number, y: number, s: string, size = 18, color = '#e8f4f0', font = FONT_N, weight = '600') {
    const t = this.add.text(x, y, s, {
      fontFamily: font,
      fontStyle: weight,
      fontSize: size + 'px',
      color,
      stroke: '#04070a',
      strokeThickness: Math.max(2, size / 8),
    });
    const st = t.setText.bind(t);
    const sc = t.setColor.bind(t);
    t.setText = (v: any) => (t.text !== String(v) ? st(v) : t);
    t.setColor = (c: any) => (t.style.color !== c ? sc(c) : t);
    return t;
  }

  create() {
    this.touchControlsOn = document.body.dataset.touch === 'on';
    this.vw = Math.max(320, this.scale.width || window.innerWidth || 1600);
    this.vh = Math.max(300, this.scale.height || window.innerHeight || 900);
    this.layout = computeResponsiveLayout(this.vw, this.vh, this.touchControlsOn);

    this.g = this.add.graphics().setDepth(10);
    this.vignette = this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(0).setDisplaySize(this.vw, this.vh);
    this.hurt = this.add.rectangle(0, 0, this.vw, this.vh, 0x8a101b, 1).setOrigin(0).setDepth(1).setAlpha(0);
    // Telón negro puro (#000000) para transiciones de cámara (encima de todo el HUD, diálogos y modales)
    this.fadeCurtain = this.add.rectangle(0, 0, this.vw, this.vh, 0x000000, 1).setOrigin(0).setDepth(500).setAlpha(0);

    // ── arriba-izquierda: emblema de sala + región + bendiciones ──
    this.tRoom = this.txt(98, 28, '', 19, '#e2c176', FONT_T, '700').setDepth(20);
    this.tRegion = this.txt(98, 52, '', 13, '#8fa3a0', FONT_N, '700').setDepth(20);
    this.tBoon = this.txt(98, 74, '', 13, '#c9b78a', FONT_N, '700').setDepth(20);

    // ── centro-superior: consejo contextual / contador ESTABLISHED ──
    this.tEst = this.txt(this.vw / 2, 128, '', 15, '#73cfa8', FONT_N, '700').setOrigin(0.5).setDepth(20);

    // ── barras de Magia y Salud ──
    this.tHp = this.txt(234, this.vh - 13, '', 15, '#ffffff', FONT_N, '700').setOrigin(0.5).setDepth(21);
    this.tMag = this.txt(234, this.vh - 47, '', 15, '#ffffff', FONT_N, '700').setOrigin(0.5).setDepth(21);

    // ── barra de jefe ──
    this.tBoss = this.txt(this.vw / 2, 34, '', 22, '#f0d2dc', FONT_T, '700').setOrigin(0.5).setDepth(21);

    // ── abajo-derecha: estado de red local ──
    this.tNet = this.txt(this.vw - 44, this.vh - 16, '', 13, '#8fa3a0', FONT_N, '600').setOrigin(1, 1).setDepth(21);

    // ── estado de postura / cámara ──
    this.tPose = this.txt(this.vw / 2, 164, '', 18, '#e2c176', FONT_N, '700').setOrigin(0.5).setDepth(21);

    // ── raíl izquierdo: ranuras de habilidad (solo escritorio) ──
    const keys = ['J', 'K', 'L', 'ESP'];
    this.slotKeys = [];
    for (let i = 0; i < 4; i++) {
      this.slotKeys.push(this.txt(78, 140 + i * 76 + 61, keys[i], 12, '#c9b78a', FONT_N, '700').setOrigin(0.5, 0).setDepth(22));
    }

    // Banner central para cambios de sala o anuncios
    this.bTitle = this.txt(0, 0, '', 46, '#f5df9e', FONT_T, '800').setOrigin(0.5);
    this.bSub = this.txt(0, 48, '', 20, '#dce7e4', FONT_N, '600').setOrigin(0.5);
    this.bLine = this.add.rectangle(0, 26, 420, 1.5, 0xe2c176, 0.6);
    this.banner = this.add.container(this.vw / 2, 240, [this.bLine, this.bTitle, this.bSub]).setDepth(40).setAlpha(0);

    this.applyLayout();

    if (this.onResizeCb) this.scale.off('resize', this.onResizeCb);
    this.onResizeCb = (gameSize: Phaser.Structs.Size) => {
      this.vw = Math.max(320, gameSize.width);
      this.vh = Math.max(300, gameSize.height);
      this.applyLayout();
    };
    this.scale.on('resize', this.onResizeCb);

    this.unsub.forEach((u) => u());
    this.unsub = [
      bus.on('banner', (t: string, s: string, c: string) => this.showBanner(t, s, c)),
      bus.on('dialogue', (id: string) => this.startDialogue(id)),
      bus.on('bark', (text: string, color?: string) => this.queueBark(text, color ?? '#e2c176')),
      bus.on('barkKey', (key: BarkKey) => {
        const b = BARKS[key];
        if (b) this.queueBark(b.text, b.color);
      }),
      bus.on('roomFade', (alpha: number) => {
        if (this.fadeCurtain) this.fadeCurtain.setAlpha(clamp(alpha, 0, 1));
      }),
      bus.on('touchMode', (enabled: boolean) => {
        this.touchControlsOn = !!enabled;
        this.applyLayout();
      }),
    ];
    this.input.on('pointerdown', () => {
      if (dialogueState.active && dialogueState.modal) this.advanceDialogue();
    });
    this.events.once('shutdown', () => {
      if (this.onResizeCb) {
        this.scale.off('resize', this.onResizeCb);
        this.onResizeCb = undefined;
      }
      this.unsub.forEach((u) => u());
      this.unsub = [];
    });
  }

  private getSlotMetrics() {
    const compactH = this.vh < 680;
    const s = compactH ? 46 : 56;
    const gap = compactH ? 14 : 20;
    const x = 44;
    const y0 = Math.max(118, Math.min(140, Math.round((this.vh - 110 - (s * 4 + gap * 3)) * 0.45)));
    return { x, s, gap, y0 };
  }

  private getBarMetrics() {
    if (this.layout.barsPosition === 'top-left') {
      const compact = this.layout.mode === 'mobile-landscape';
      const w = clamp(Math.round(this.vw * (this.layout.isPortrait ? 0.46 : 0.28)), 132, 200);
      const h = compact ? 16 : 18;
      const x = 36;
      const yMag = compact ? 52 : 58;
      const yHp = yMag + h + 6;
      return { x, w, h, yMag, yHp, iconR: compact ? 8.5 : 10, compact: true };
    }
    const w = clamp(Math.round(this.vw * 0.24), 220, 320);
    const h = 25;
    const x = 86;
    const yHp = this.vh - 38;
    const yMag = yHp - 33;
    return { x, w, h, yMag, yHp, iconR: 15.5, compact: false };
  }

  private applyLayout() {
    this.layout = computeResponsiveLayout(this.vw, this.vh, this.touchControlsOn);
    const L = this.layout;

    this.vignette?.setDisplaySize(this.vw, this.vh);
    this.hurt?.setSize(this.vw, this.vh);
    this.fadeCurtain?.setSize(this.vw, this.vh);

    // Top-left room & region text
    if (L.isCompact) {
      this.tRoom.setPosition(54, 14).setFontSize('13px');
      this.tRegion.setPosition(54, 31).setFontSize('10px');
      this.tBoon.setPosition(54, 44).setFontSize('10px').setVisible(false);
    } else {
      this.tRoom.setPosition(98, 28).setFontSize('19px');
      this.tRegion.setPosition(98, 52).setFontSize('13px');
      this.tBoon.setPosition(98, 74).setFontSize('13px').setVisible(true);
    }

    // Bars text placement
    const bm = this.getBarMetrics();
    this.tMag
      .setPosition(bm.x + (bm.w - (bm.compact ? 8 : 12)) * 0.5, bm.yMag + bm.h * 0.5)
      .setFontSize(bm.compact ? '11px' : '15px');
    this.tHp
      .setPosition(bm.x + (bm.w - (bm.compact ? 8 : 12)) * 0.5, bm.yHp + bm.h * 0.5)
      .setFontSize(bm.compact ? '11px' : '15px');

    // Contextual tip / Established counter
    const tipY = L.isCompact ? (L.isPortrait ? 114 : 18) : 124;
    this.tEst.setPosition(this.vw / 2, tipY).setFontSize(L.isCompact ? '12px' : '15px');

    // Boss name
    const bossNameY = L.isCompact ? (L.isPortrait ? 136 : 44) : 34;
    this.tBoss.setPosition(this.vw / 2, bossNameY).setFontSize(L.isCompact ? '14px' : '22px');

    // Net & pose text
    this.tNet.setPosition(this.vw - 16, L.isCompact ? 66 : this.vh - 16).setFontSize(L.isCompact ? '11px' : '13px');
    this.tPose.setPosition(this.vw / 2, L.isCompact ? 156 : 164).setFontSize(L.isCompact ? '13px' : '18px');

    // Desktop skill rail labels
    const sm = this.getSlotMetrics();
    this.slotKeys.forEach((txt, i) => {
      txt.setVisible(L.showDesktopSkillRail);
      txt.setPosition(sm.x + sm.s / 2, sm.y0 + i * (sm.s + sm.gap) + sm.s + 4);
    });

    // Room banner scaling (ajusta dinámicamente el ancho real del título para evitar cortes en 390px)
    const bannerNaturalW = Math.max(480, this.bTitle?.width ?? 480);
    const bannerScale = L.isCompact
      ? clamp((this.vw - 32) / bannerNaturalW, 0.36, 0.84)
      : clamp(Math.min(this.vw / 1360, (this.vw - 80) / bannerNaturalW), 0.72, 1);
    const bannerY = L.isCompact ? Math.round(this.vh * (L.isPortrait ? 0.28 : 0.25)) : Math.min(240, Math.round(this.vh * 0.26));
    this.banner.setPosition(this.vw / 2, bannerY).setScale(bannerScale);

    // Reposition boon badges on resize
    this.boonCount = -1;

    // Rebuild open modals if viewport orientation changed
    if (this.modal && run.mode === 'choose') {
      this.modal.destroy();
      this.modal = null;
      this.cards = [];
      this.openModal();
    }
    if (this.endC && (run.mode === 'dead' || run.mode === 'won')) {
      this.endC.destroy();
      this.endC = null;
      this.endMode = '';
      this.openEnd();
    }
    if (this.dlgC && dialogueState.active && dialogueState.modal) {
      const savedIdx = dialogueState.lineIndex;
      const savedShown = this.dlgShown;
      this.buildDialogueContainer(dialogueState.scriptId, savedIdx);
      this.dlgShown = savedShown;
      this.dlgText?.setText(this.dlgFull.slice(0, Math.floor(this.dlgShown)));
    }
  }

  private showBanner(t: string, s: string, c: string) {
    this.bTitle.setText(t).setColor('#f5df9e');
    this.bSub.setText(s).setColor(c);
    const bannerNaturalW = Math.max(480, this.bTitle.width || 480);
    const bannerScale = this.layout.isCompact
      ? clamp((this.vw - 32) / bannerNaturalW, 0.36, 0.84)
      : clamp(Math.min(this.vw / 1360, (this.vw - 80) / bannerNaturalW), 0.72, 1);
    this.tweens.killTweensOf(this.banner);
    const baseY = this.layout.isCompact
      ? Math.round(this.vh * (this.layout.isPortrait ? 0.28 : 0.25))
      : Math.min(240, Math.round(this.vh * 0.26));
    this.banner.setScale(bannerScale).setAlpha(0).setY(baseY - 14);
    this.tweens.add({ targets: this.banner, alpha: 1, y: baseY, duration: 320, ease: 'Cubic.out' });
    this.tweens.add({ targets: this.banner, alpha: 0, delay: 2050, duration: 520 });
  }

  // ───────────────────────── Actualización por fotograma ─────────────────────────
  update(_t: number, dt: number) {
    const g = this.g;
    g.clear();
    const now = performance.now();

    // Destello de dolor al recibir daño
    this.hurt.setAlpha(
      run.hurtFlash * 0.25 + (run.hp / run.maxHp < 0.25 && run.mode === 'play' ? 0.04 + 0.03 * Math.sin(now / 200) : 0),
    );

    this.drawBars(g, dt);
    if (this.layout.showDesktopSkillRail) this.drawSlots(g);
    this.drawTop();
    this.drawBoons();
    this.drawBoss(g);
    this.updateDialogue(dt);
    this.updateBarks();

    // Retícula discreta para el ratón (oculta en táctil y durante diálogos modales)
    const gs = this.scene.get('Game') as any;
    const paused = this.scene.isPaused('Game');
    const dlgModal = dialogueState.active && dialogueState.modal;
    const ptr = this.input.activePointer;
    const mouseOn =
      !this.touchControlsOn &&
      !ptr.wasTouch &&
      !!gs &&
      run.mode === 'play' &&
      !paused &&
      !dlgModal &&
      this.time.now - (gs.mouseT ?? -99999) < 6000;
    this.input.setDefaultCursor(mouseOn ? 'none' : 'default');
    if (mouseOn) {
      g.lineStyle(1.5, 0xe2c176, 0.85);
      g.strokeCircle(ptr.x, ptr.y, 11);
      g.lineStyle(1.5, 0xdce7e4, 0.7);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        g.lineBetween(ptr.x + dx * 6, ptr.y + dy * 6, ptr.x + dx * 16, ptr.y + dy * 16);
      }
    }

    // Modales de interacción
    if (run.mode === 'choose') {
      if (!this.modal) this.openModal();
      if (!paused) this.updateModal();
    } else if (this.modal) {
      this.modal.destroy();
      this.modal = null;
      this.cards = [];
    }

    if (run.mode === 'dead' || run.mode === 'won') {
      if (this.endMode !== run.mode) this.openEnd();
      if (!paused) this.updateEnd();
    } else if (this.endC) {
      this.endC.destroy();
      this.endC = null;
      this.endMode = '';
    }
  }

  /** Marco de hierro forjado y bronce envejecido con remaches */
  private frame(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, col: number, alpha = 0.94) {
    g.fillStyle(0x020406, 0.72);
    g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle(0x070a0f, alpha);
    g.fillRect(x, y, w, h);
    g.lineStyle(1.8, col, 0.85);
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    g.lineStyle(1, 0xe2c176, 0.16);
    g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle(0xe2c176, 0.78);
    for (const [rx, ry] of [
      [x + 3.5, y + 3.5],
      [x + w - 3.5, y + 3.5],
      [x + 3.5, y + h - 3.5],
      [x + w - 3.5, y + h - 3.5],
    ]) {
      g.fillCircle(rx, ry, 1.8);
    }
  }

  /** Barra de recurso forjada con bisel metálico y profundidad líquida */
  private statBar(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    edge: number,
    frac: number,
    trailFrac: number,
    fill: number,
    hi: number,
    bevel = 13,
  ) {
    g.fillStyle(0x020306, 0.88);
    g.fillPoints(
      pts([
        [x - 2, y - 2],
        [x + w - bevel + 2, y - 2],
        [x + w + 3, y + h + 2],
        [x - 2, y + h + 2],
      ]),
      true,
    );
    g.fillStyle(0x06080d, 0.96);
    g.fillPoints(
      pts([
        [x, y],
        [x + w - bevel, y],
        [x + w, y + h],
        [x, y + h],
      ]),
      true,
    );
    if (trailFrac > frac + 0.005) {
      const tw = Math.max(5, (w - bevel) * trailFrac);
      g.fillStyle(0xe0d6c2, 0.55);
      g.fillPoints(
        pts([
          [x + 1, y + 1],
          [x + tw, y + 1],
          [x + tw + bevel * 0.8, y + h - 1],
          [x + 1, y + h - 1],
        ]),
        true,
      );
    }
    if (frac > 0.004) {
      const fw = Math.max(5, (w - bevel) * frac);
      g.fillStyle(fill, 1);
      g.fillPoints(
        pts([
          [x + 1, y + 1],
          [x + fw, y + 1],
          [x + fw + bevel * 0.8, y + h - 1],
          [x + 1, y + h - 1],
        ]),
        true,
      );
      g.fillStyle(0x05060a, 0.34);
      g.fillRect(x + 1, y + h - Math.max(4, h * 0.26), fw + bevel * 0.45, Math.max(3, h * 0.24));
      g.fillStyle(hi, 0.48);
      g.fillRect(x + 2, y + 2, Math.max(2, fw - 2), Math.max(2.5, h * 0.16));
      g.fillStyle(0xffffff, 0.25);
      g.fillRect(x + 2, y + 2, Math.max(2, fw - 2), 1.3);
    }
    g.lineStyle(1, 0x05060a, 0.42);
    for (let k = 1; k <= 3; k++) {
      const tx = x + ((w - bevel) * k) / 4;
      g.lineBetween(tx, y + 2, tx + 3, y + h - 2);
    }
    g.lineStyle(1.8, edge, 0.95);
    g.strokePoints(
      pts([
        [x + 0.5, y + 0.5],
        [x + w - bevel + 0.5, y + 0.5],
        [x + w - 0.5, y + h - 0.5],
        [x + 0.5, y + h - 0.5],
      ]),
      true,
    );
    g.lineStyle(1, 0xe2c176, 0.48);
    g.lineBetween(x + 2, y + 1, x + w - bevel - 1, y + 1);
  }

  private drawBars(g: Phaser.GameObjects.Graphics, dt: number) {
    const bm = this.getBarMetrics();
    const { x, w, h, yMag, yHp, iconR, compact } = bm;
    const bevel = compact ? 8 : 13;
    const iconX = x - (compact ? 14 : 22);
    const cyMag = yMag + h * 0.5;
    const cyHp = yHp + h * 0.5;
    this.hpTrail += (run.hp - this.hpTrail) * Math.min(1, dt / 350);

    // Magia (arriba, turquesa arcano)
    this.statBar(g, x, yMag, w, h, 0x3b7f92, clamp(run.mag / run.maxMag, 0, 1), 0, 0x37829c, 0xa8e8f8, bevel);
    this.tMag.setText(`${Math.floor(run.mag)} / ${run.maxMag}`);
    g.fillStyle(0x05070b, 0.96);
    g.fillCircle(iconX, cyMag, iconR);
    g.lineStyle(compact ? 1.6 : 2.2, 0xc8a45c, 0.85);
    g.strokeCircle(iconX, cyMag, iconR);
    g.lineStyle(1.3, 0x7fd8e8, 0.95);
    g.strokeCircle(iconX, cyMag, iconR * 0.74);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
      g.lineBetween(iconX, cyMag, iconX + Math.cos(a) * iconR * 0.62, cyMag + Math.sin(a) * iconR * 0.62);
    }

    // Salud (abajo, carmesí profundo)
    this.statBar(
      g,
      x,
      yHp,
      w,
      h,
      0x8a2c38,
      clamp(run.hp / run.maxHp, 0, 1),
      clamp(this.hpTrail / run.maxHp, 0, 1),
      0xb42739,
      0xff929e,
      bevel,
    );
    this.tHp.setText(`${Math.ceil(run.hp)} / ${run.maxHp}`);
    g.fillStyle(0x05070b, 0.96);
    g.fillCircle(iconX, cyHp, iconR);
    g.lineStyle(compact ? 1.6 : 2.2, 0xc8a45c, 0.85);
    g.strokeCircle(iconX, cyHp, iconR);
    const hs = iconR / 16;
    const heartPts = pts([
      [iconX, cyHp + 9 * hs],
      [iconX - 10 * hs, cyHp - 1 * hs],
      [iconX - 7 * hs, cyHp - 10 * hs],
      [iconX, cyHp - 6 * hs],
      [iconX + 7 * hs, cyHp - 10 * hs],
      [iconX + 10 * hs, cyHp - 1 * hs],
    ]);
    g.fillStyle(0xdc3142, 1);
    g.fillPoints(heartPts, true);
    g.lineStyle(1.2, 0x05060a, 1);
    g.strokePoints(heartPts, true);

    // Desafío a la Muerte: rombos dorados engastados junto a la barra de salud
    const dStep = compact ? 14 : 22;
    const dSize = compact ? 0.68 : 1;
    for (let i = 0; i < run.defiance; i++) {
      const cx = x + w + (compact ? 14 : 26) + i * dStep;
      const cy = cyHp;
      g.fillStyle(0x05060a, 0.9);
      g.fillPoints(
        pts([
          [cx, cy - 11 * dSize],
          [cx + 9.5 * dSize, cy],
          [cx, cy + 11 * dSize],
          [cx - 9.5 * dSize, cy],
        ]),
        true,
      );
      g.fillStyle(0xe6c372, 1);
      g.fillPoints(
        pts([
          [cx, cy - 8.5 * dSize],
          [cx + 7.2 * dSize, cy],
          [cx, cy + 8.5 * dSize],
          [cx - 7.2 * dSize, cy],
        ]),
        true,
      );
      g.fillStyle(0xfff4c8, 0.7);
      g.fillPoints(
        pts([
          [cx, cy - 6 * dSize],
          [cx + 3 * dSize, cy - 1 * dSize],
          [cx, cy + 1 * dSize],
          [cx - 3 * dSize, cy - 1 * dSize],
        ]),
        true,
      );
    }
  }

  private drawSlots(g: Phaser.GameObjects.Graphics) {
    const cols = [0x4fc3ff, 0xffd24a, 0x58ff9b, 0x3be0c8];
    const cds = [run.cdAtk, run.cdSpc, run.cdCast, 0];
    const sm = this.getSlotMetrics();

    for (let i = 0; i < 4; i++) {
      const x0 = sm.x;
      const y = sm.y0 + i * (sm.s + sm.gap);
      const s = sm.s;
      const cx = x0 + s / 2;
      const cy = y + s / 2;
      const ready = i === 0 ? true : i === 1 ? run.mag >= 8 : i === 2 ? run.mag >= 20 : run.blink > 0;
      const a = ready ? 0.96 : 0.3;
      const sc = s / 56;

      const b = 10 * sc;
      const outer = pts([
        [x0 + b - 2, y - 2],
        [x0 + s + 2, y - 2],
        [x0 + s + 2, y + s - b + 2],
        [x0 + s - b + 2, y + s + 2],
        [x0 - 2, y + s + 2],
        [x0 - 2, y + b - 2],
      ]);
      const panel = pts([
        [x0 + b, y],
        [x0 + s, y],
        [x0 + s, y + s - b],
        [x0 + s - b, y + s],
        [x0, y + s],
        [x0, y + b],
      ]);
      g.fillStyle(0x020306, 0.85);
      g.fillPoints(outer, true);
      g.fillStyle(0x070a0f, 0.96);
      g.fillPoints(panel, true);
      if (ready) {
        g.fillStyle(cols[i], 0.09);
        g.fillCircle(cx, cy, s * 0.36);
      }
      g.lineStyle(2, cols[i], ready ? 0.88 : 0.28);
      g.strokePoints(panel, true);
      g.lineStyle(1, 0xe2c176, ready ? 0.26 : 0.08);
      g.strokePoints(
        pts([
          [x0 + b + 3, y + 3],
          [x0 + s - 3, y + 3],
          [x0 + s - 3, y + s - b - 3],
          [x0 + s - b - 3, y + s - 3],
          [x0 + 3, y + s - 3],
          [x0 + 3, y + b + 3],
        ]),
        true,
      );
      g.fillStyle(0xe2c176, ready ? 0.75 : 0.25);
      g.fillCircle(x0 + s - 4, y + 4, 1.8);
      g.fillCircle(x0 + 4, y + s - 4, 1.8);

      g.lineStyle(3 * sc, cols[i], a);
      g.fillStyle(cols[i], a);
      if (i === 0) {
        g.beginPath();
        g.arc(cx - 5 * sc, cy, 18 * sc, -0.92, 0.92, false);
        g.strokePath();
        g.lineStyle(1.4, 0xffffff, a * 0.65);
        g.beginPath();
        g.arc(cx - 5 * sc, cy, 14 * sc, -0.7, 0.7, false);
        g.strokePath();
      } else if (i === 1) {
        g.fillTriangle(cx - 17 * sc, cy, cx + 8 * sc, cy - 9 * sc, cx + 8 * sc, cy + 9 * sc);
        g.fillStyle(0xffffff, a * 0.55);
        g.fillTriangle(cx - 9 * sc, cy, cx + 5 * sc, cy - 3.5 * sc, cx + 5 * sc, cy + 3.5 * sc);
      } else if (i === 2) {
        g.strokeCircle(cx, cy, 17 * sc);
        g.lineStyle(1.5, cols[i], a);
        g.strokeCircle(cx, cy, 9.5 * sc);
        g.fillCircle(cx, cy, 3 * sc);
      } else {
        g.lineStyle(3.5 * sc, cols[i], a);
        for (const dx of [-8 * sc, 6 * sc]) {
          g.beginPath();
          g.moveTo(cx + dx - 6 * sc, cy - 11 * sc);
          g.lineTo(cx + dx + 6 * sc, cy);
          g.lineTo(cx + dx - 6 * sc, cy + 11 * sc);
          g.strokePath();
        }
      }

      if (cds[i] > 0.01) {
        g.fillStyle(0x020306, 0.72);
        g.fillPoints(
          pts([
            [x0 + 2, y + 2],
            [x0 + s - 2, y + 2],
            [x0 + s - 2, y + 2 + (s - 4) * (1 - cds[i])],
            [x0 + 2, y + 2 + (s - 4) * (1 - cds[i])],
          ]),
          true,
        );
      }

      if (i === 3) {
        for (let k = 0; k < run.maxBlink; k++) {
          const px0 = cx - (run.maxBlink - 1) * 9 * sc + k * 18 * sc;
          g.fillStyle(k < run.blink ? 0x3be0c8 : 0x182228, 1);
          g.fillCircle(px0, y + 8 * sc, 3.4 * sc);
          if (k < run.blink) {
            g.lineStyle(1, 0xffffff, 0.55);
            g.strokeCircle(px0, y + 8 * sc, 3.4 * sc);
          }
        }
      }

      const charge = i === 0 ? run.chargeAtk : i === 1 ? run.chargeSpc : i === 2 ? run.chargeCast : 0;
      if (charge > 0.02) {
        g.lineStyle(4, 0xf7e19c, 1);
        g.beginPath();
        g.arc(cx, cy, s * 0.68, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2, false);
        g.strokePath();
      }
    }
  }

  private drawTop() {
    const g = this.g;
    const compact = this.layout.isCompact;
    const ex = compact ? 28 : 60;
    const ey = compact ? 28 : 48;
    const rOuter = compact ? 16 : 24;
    const rInner = compact ? 13.5 : 20.5;
    const ribW = compact ? Math.min(206, this.vw - 178) : 284;
    const ribH = compact ? 15 : 22;

    g.fillStyle(0x05070c, 0.8);
    g.fillPoints(
      pts([
        [ex + 8, ey - ribH],
        [ribW, ey - ribH],
        [ribW - 10, ey + ribH],
        [ex + 8, ey + ribH],
      ]),
      true,
    );
    g.lineStyle(1.1, 0xe2c176, 0.45);
    g.lineBetween(ex + 10, ey - ribH + 0.5, ribW - 1, ey - ribH + 0.5);
    g.lineBetween(ex + 10, ey + ribH - 0.5, ribW - 10, ey + ribH - 0.5);

    // medallón astrolabio forjado
    g.fillStyle(0x020306, 0.92);
    g.fillCircle(ex, ey, rOuter);
    g.fillStyle(0x0a0e16, 0.96);
    g.fillCircle(ex, ey, rInner);
    g.lineStyle(compact ? 1.6 : 2.2, 0xe2c176, 0.92);
    g.strokeCircle(ex, ey, rInner);
    g.lineStyle(1, 0xe2c176, 0.32);
    g.strokeCircle(ex, ey, rInner * 0.7);
    const arm = rInner * 0.52;
    g.lineBetween(ex - arm, ey, ex + arm, ey);
    g.lineBetween(ex, ey - arm, ex, ey + arm);
    const ds = compact ? 3.8 : 5.5;
    g.fillStyle(0xe2c176, 0.92);
    g.fillPoints(
      pts([
        [ex, ey - ds],
        [ex + ds * 0.85, ey],
        [ex, ey + ds],
        [ex - ds * 0.85, ey],
      ]),
      true,
    );

    // pips de progreso orbital alrededor del astrolabio
    const orbit = compact ? 19.5 : 28.5;
    for (let i = 0; i < run.totalRooms; i++) {
      const a = -Math.PI / 2 + (i / run.totalRooms) * Math.PI * 2;
      const on = i < run.room;
      const cur = i === run.room - 1;
      const px0 = ex + Math.cos(a) * orbit;
      const py0 = ey + Math.sin(a) * orbit;
      g.fillStyle(0x030508, 0.9);
      g.fillCircle(px0, py0, cur ? (compact ? 3.2 : 4.4) : compact ? 2.2 : 3.2);
      g.fillStyle(on ? 0xf2d27a : 0x3a424d, 1);
      g.fillCircle(px0, py0, cur ? (compact ? 2.3 : 3.2) : compact ? 1.6 : 2.2);
    }

    this.tRoom.setText(`SALA ${run.room}/${run.totalRooms}`);
    this.tRegion.setText(run.region.toUpperCase());
    this.tBoon.setText(run.taken.length > 0 ? `Bendiciones ${run.taken.length}` : '');

    // consejo contextual / contador de handshakes
    const tutorial = this.touchControlsOn
      ? ['Pulsa SYN para abrir conexión', 'Pulsa SYN-ACK para responder', 'Pulsa ACK para cerrar y detonar', '']
      : ['J o clic: abre SYN', 'K o clic derecho: responde SYN-ACK', 'L o Q: cierra con ACK', ''];
    const tip = tutorial[run.tutorialStep];
    this.tEst.setText(tip || (run.stats.established > 0 ? `ESTABLISHED ×${run.stats.established}` : ''));
    this.tEst.setColor(tip ? '#c9d8d5' : '#73cfa8');

    // red local
    const st = net.stats;
    if (net.connected) {
      const rttText = net.peers > 1 ? `${st.rtt.toFixed(0)} ms` : 'esperando par';
      this.tNet
        .setText(`REDSYNC · ${rttText}`)
        .setColor(net.peers > 1 ? (st.rtt < 50 ? '#73cfa8' : '#e2c176') : '#e2c176')
        .setAlpha(1);
    } else {
      this.tNet.setText('').setAlpha(0);
    }

    // cámara
    if (pose.enabled && pose.status === 'ready' && pose.calibProgress < 1) {
      this.tPose.setText(`CALIBRANDO POSTURA: ${Math.round(pose.calibProgress * 100)}%`);
    } else if (pose.enabled && pose.status === 'loading') {
      this.tPose.setText('Cargando visión MediaPipe…');
    } else {
      this.tPose.setText('');
    }
  }

  private drawBoons() {
    if (this.boonCount === run.taken.length) return;
    this.boonCount = run.taken.length;
    this.boonIcons.forEach((c) => c.destroy());
    this.boonIcons = [];

    const compact = this.layout.isCompact;
    const shown = run.taken.slice(compact ? -5 : -7);
    shown.forEach((b, i, arr) => {
      const ico = this.add.image(0, 0, 'ico_' + b.god).setScale(compact ? 0.25 : 0.36);
      const ring = this.add
        .circle(0, 0, compact ? 14 : 21, 0x05070c, 0.72)
        .setStrokeStyle(1.8, Phaser.Display.Color.HexStringToColor(RARITY[b.rarity].color).color);
      const cx = compact ? this.vw - 26 - i * 32 : this.vw - 56;
      const cy = compact ? 74 : Math.min(this.vh * 0.42, 190) + (i - (arr.length - 1) / 2) * 48;
      const c = this.add.container(cx, cy, [ring, ico]).setDepth(20);
      this.boonIcons.push(c);
    });
  }

  private drawBoss(g: Phaser.GameObjects.Graphics) {
    const b = run.boss;
    if (!b || run.mode !== 'play') {
      this.tBoss.setText('');
      return;
    }
    const compact = this.layout.isCompact;
    const w = compact ? clamp(this.vw - 40, 220, 440) : clamp(this.vw - 380, 360, 680);
    const x = (this.vw - w) / 2;
    const y = compact ? (this.layout.isPortrait ? 152 : 58) : 66;
    const barH = compact ? 14 : 20;

    this.tBoss.setText(b.name.toUpperCase());

    this.frame(g, x, y, w, barH, 0xc44868);
    g.fillStyle(0xe2c176, 0.9);
    g.fillPoints(
      pts([
        [x - 12, y + barH / 2],
        [x - 2, y + 2],
        [x - 2, y + barH - 2],
      ]),
      true,
    );
    g.fillPoints(
      pts([
        [x + w + 12, y + barH / 2],
        [x + w + 2, y + 2],
        [x + w + 2, y + barH - 2],
      ]),
      true,
    );
    const bw = (w - 6) * clamp(b.hp / b.max, 0, 1);
    if (bw > 0) {
      g.fillStyle(0xb82238, 1);
      g.fillRect(x + 3, y + 3, bw, barH - 6);
      g.fillStyle(0x4c0a16, 0.45);
      g.fillRect(x + 3, y + barH - 7, bw, 4);
      g.fillStyle(0xff96a2, 0.45);
      g.fillRect(x + 3, y + 3, bw, 3);
    }

    if (b.maxArmor > 0) {
      const ay = y + barH + 4;
      const ah = compact ? 6 : 9;
      g.fillStyle(0x05080d, 0.94);
      g.fillRect(x, ay, w, ah);
      g.fillStyle(0x4edbff, 1);
      g.fillRect(x + 2, ay + 1.5, (w - 4) * clamp(b.armor / b.maxArmor, 0, 1), ah - 3);
      g.lineStyle(1.2, 0x59e6ff, 0.65);
      g.strokeRect(x + 0.5, ay + 0.5, w - 1, ah - 1);
    }
  }

  // ───────────────────────── Diálogos estilo Hades II ─────────────────────────
  private startDialogue(id: string) {
    const script = DIALOGUES[id];
    if (!script || dialogueState.active) return;
    if (!script.modal) {
      script.lines.forEach((l) => this.queueBark(l.text, SPEAKER_META[l.who].color));
      dialogueState.seen.add(id);
      bus.emit('dialogueEnd', id);
      return;
    }
    dialogueState.active = true;
    dialogueState.modal = true;
    dialogueState.scriptId = id;
    dialogueState.lineIndex = 0;
    this.dlgStartedAt = this.time.now;
    bus.emit('dialogueModal', true);
    sfx.play('select');

    this.buildDialogueContainer(id, 0);
    if (this.dlgC) {
      this.dlgC.setAlpha(0);
      this.tweens.add({ targets: this.dlgC, alpha: 1, duration: 220 });
    }
    this.showDlgLine(0);
  }

  private buildDialogueContainer(id: string, lineIdx: number) {
    const script = DIALOGUES[id];
    if (!script) return;
    this.dlgC?.destroy();
    const dim = this.add.rectangle(0, 0, this.vw, this.vh, 0x010304, 0.68).setOrigin(0);
    this.dlgG = this.add.graphics();

    const meta0 = SPEAKER_META[script.lines[lineIdx]?.who ?? script.lines[0].who];
    const tex0 = this.textures.exists(meta0.portrait) ? meta0.portrait : 'ico_hecate';
    const stacked = this.layout.dialogueLayout === 'stacked';

    if (stacked) {
      // Disposición vertical compacta para smartphones
      const bw = Math.min(540, this.vw - 24);
      const bh = clamp(Math.round(this.vh * 0.27), 166, 224);
      const bx = Math.round((this.vw - bw) / 2);
      const by = Math.round(this.vh - bh - 26);

      const pw = this.vh < 520 ? 78 : 112;
      const ph = this.vh < 520 ? 96 : 144;
      const px0 = bx + 12;
      const py0 = by - ph - 14;

      // Marco de retrato compacto
      this.dlgG.fillStyle(0x05080b, 0.96);
      this.dlgG.fillRect(px0, py0, pw, ph);
      this.dlgG.lineStyle(2, 0xe2c176, 0.9);
      this.dlgG.strokeRect(px0 + 1, py0 + 1, pw - 2, ph - 2);
      this.dlgPortrait = this.add.image(px0 + pw / 2, py0 + ph / 2, tex0);
      this.dlgPortrait.setDisplaySize(pw - 10, ph - 10);

      // Caja de diálogo
      this.dlgG.fillStyle(0x070b0e, 0.97);
      this.dlgG.fillRect(bx, by, bw, bh);
      this.dlgG.lineStyle(2, 0xe2c176, 0.85);
      this.dlgG.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
      this.dlgG.lineStyle(1, 0xffffff, 0.07);
      this.dlgG.strokeRect(bx + 6, by + 6, bw - 12, bh - 12);

      // Placa del hablante junto al retrato (ajustada para no desbordar en 390px)
      const nw = Math.min(276, bw - pw - 20);
      const nh = 36;
      const nx = px0 + pw + 10;
      const ny = by - nh / 2 - 4;
      this.dlgG.fillStyle(0x0b0f14, 1);
      this.dlgG.fillRect(nx, ny, nw, nh);
      this.dlgG.lineStyle(1.8, 0xe2c176, 0.95);
      this.dlgG.strokeRect(nx + 1, ny + 1, nw - 2, nh - 2);

      this.dlgNameMaxW = nw - 16;
      this.dlgName = this.txt(nx + nw / 2, ny + nh / 2, meta0.name, 13, meta0.color, FONT_T, '800').setOrigin(0.5);
      this.dlgName.setScale(Math.min(1, this.dlgNameMaxW / Math.max(1, this.dlgName.width)));
      this.dlgText = this.add
        .text(bx + 18, by + 26, '', {
          fontFamily: FONT_N,
          fontStyle: '600',
          fontSize: this.vh < 520 ? '16px' : '18px',
          color: '#e9e4d6',
          wordWrap: { width: bw - 36 },
          lineSpacing: 4,
        })
        .setOrigin(0, 0);
      this.dlgHint = this.txt(
        bx + bw - 16,
        by + bh - 12,
        this.touchControlsOn ? 'Toca para continuar ▸' : 'E / clic ▸',
        13,
        '#e2c176',
        FONT_N,
        '700',
      ).setOrigin(1, 1);
    } else {
      // Disposición panorámica estilo Hades II (escritorio / tablet / móvil apaisado)
      const sc = clamp(Math.min(this.vw / 1600, this.vh / 900), 0.52, 1);
      const marginX = Math.round(48 * sc);
      const pw = Math.round(320 * sc);
      const ph = Math.round(448 * sc);
      const gap = Math.round(32 * sc);
      const bw = Math.min(Math.round(1096 * sc), this.vw - marginX * 2 - pw - gap);
      const bh = Math.round(238 * sc);
      const totalW = pw + gap + bw;
      const startX = Math.round((this.vw - totalW) / 2);
      const by = Math.round(this.vh - bh - Math.max(24, 52 * sc));
      const px0 = startX;
      const py0 = Math.max(24, by + bh - ph);
      const bx = px0 + pw + gap;

      this.dlgG.fillStyle(0x05080b, 0.96);
      this.dlgG.fillRect(px0, py0, pw, ph);
      this.dlgG.lineStyle(2.5, 0xe2c176, 0.9);
      this.dlgG.strokeRect(px0 + 1, py0 + 1, pw - 2, ph - 2);
      this.dlgG.lineStyle(1, 0xe2c176, 0.35);
      this.dlgG.strokeRect(px0 + 8, py0 + 8, pw - 16, ph - 16);
      this.dlgG.fillStyle(0xe2c176, 0.85);
      for (const [rx, ry] of [
        [px0 + 5, py0 + 5],
        [px0 + pw - 5, py0 + 5],
        [px0 + 5, py0 + ph - 5],
        [px0 + pw - 5, py0 + ph - 5],
      ]) {
        this.dlgG.fillCircle(rx, ry, 3);
      }

      this.dlgPortrait = this.add.image(px0 + pw / 2, py0 + ph / 2, tex0);
      this.dlgPortrait.setDisplaySize(pw - 20, ph - 20);

      this.dlgG.fillStyle(0x070b0e, 0.97);
      this.dlgG.fillRect(bx, by, bw, bh);
      this.dlgG.lineStyle(2.5, 0xe2c176, 0.85);
      this.dlgG.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
      this.dlgG.lineStyle(1, 0xffffff, 0.07);
      this.dlgG.strokeRect(bx + 8, by + 8, bw - 16, bh - 16);

      const nw = Math.min(Math.round(360 * sc), bw - 48);
      const nh = Math.round(48 * sc);
      const nx = bx + Math.round(44 * sc);
      const ny = by - nh / 2;
      this.dlgG.fillStyle(0x0b0f14, 1);
      this.dlgG.fillRect(nx, ny, nw, nh);
      this.dlgG.lineStyle(2, 0xe2c176, 0.95);
      this.dlgG.strokeRect(nx + 1, ny + 1, nw - 2, nh - 2);
      this.dlgG.fillStyle(0xe2c176, 1);
      this.dlgG.fillTriangle(nx + nw / 2, ny - 10, nx + nw / 2 + 6, ny - 2, nx + nw / 2, ny + 5);
      this.dlgG.fillTriangle(nx + nw / 2, ny - 10, nx + nw / 2 - 6, ny - 2, nx + nw / 2, ny + 5);

      this.dlgNameMaxW = nw - 20;
      this.dlgName = this.txt(nx + nw / 2, ny + nh / 2, meta0.name, Math.round(21 * sc), meta0.color, FONT_T, '800').setOrigin(0.5);
      this.dlgName.setScale(Math.min(1, this.dlgNameMaxW / Math.max(1, this.dlgName.width)));
      this.dlgText = this.add
        .text(bx + Math.round(36 * sc), by + Math.round(46 * sc), '', {
          fontFamily: FONT_N,
          fontStyle: '600',
          fontSize: `${Math.max(16, Math.round(24 * sc))}px`,
          color: '#e9e4d6',
          wordWrap: { width: bw - Math.round(92 * sc) },
          lineSpacing: 5,
        })
        .setOrigin(0, 0);
      this.dlgHint = this.txt(
        bx + bw - 24,
        by + bh - 16,
        this.touchControlsOn ? 'Toca para continuar ▸' : 'E / clic ▸',
        Math.max(13, Math.round(15 * sc)),
        '#e2c176',
        FONT_N,
        '700',
      ).setOrigin(1, 1);
    }

    this.dlgHint.setAlpha(0);
    this.dlgC = this.add
      .container(0, 0, [dim, this.dlgG, this.dlgPortrait, this.dlgName, this.dlgText, this.dlgHint])
      .setDepth(65);
  }

  private showDlgLine(i: number) {
    const script = DIALOGUES[dialogueState.scriptId];
    if (!script) return;
    const line = script.lines[i];
    const meta = SPEAKER_META[line.who];
    dialogueState.lineIndex = i;
    if (this.dlgName) {
      this.dlgName.setScale(1).setText(meta.name).setColor(meta.color);
      this.dlgName.setScale(Math.min(1, this.dlgNameMaxW / Math.max(1, this.dlgName.width)));
    }
    const tex = this.textures.exists(meta.portrait) ? meta.portrait : 'ico_hecate';
    if (this.dlgPortrait && this.dlgPortrait.texture.key !== tex) {
      this.tweens.killTweensOf(this.dlgPortrait);
      this.dlgPortrait.setAlpha(0.25);
      this.dlgPortrait.setTexture(tex);
      this.tweens.add({ targets: this.dlgPortrait, alpha: 1, duration: 220 });
    }
    this.dlgFull = line.text;
    this.dlgShown = 0;
    this.dlgText?.setText('');
    this.dlgHint?.setAlpha(0);
  }

  private advanceDialogue() {
    if (!dialogueState.active || !dialogueState.modal) return;
    if (this.time.now - this.dlgStartedAt < 400) return;
    const script = DIALOGUES[dialogueState.scriptId];
    if (!script) return;
    if (this.dlgShown < this.dlgFull.length) {
      this.dlgShown = this.dlgFull.length;
      this.dlgText?.setText(this.dlgFull);
      this.dlgHint?.setAlpha(1);
      return;
    }
    sfx.play('select');
    if (dialogueState.lineIndex + 1 >= script.lines.length) this.endDialogue();
    else this.showDlgLine(dialogueState.lineIndex + 1);
  }

  private endDialogue() {
    const id = dialogueState.scriptId;
    dialogueState.seen.add(id);
    dialogueState.active = false;
    dialogueState.modal = false;
    dialogueState.scriptId = '';
    const c = this.dlgC;
    this.dlgC = null;
    this.dlgPortrait = this.dlgName = this.dlgText = this.dlgHint = null;
    if (c) {
      this.tweens.add({
        targets: c,
        alpha: 0,
        duration: 180,
        onComplete: () => {
          c.destroy();
          if (!dialogueState.active) bus.emit('dialogueModal', false);
        },
      });
    } else {
      bus.emit('dialogueModal', false);
    }
    bus.emit('dialogueEnd', id);
  }

  private updateDialogue(dt: number) {
    if (!dialogueState.active || !dialogueState.modal || !this.dlgText) return;
    if (this.dlgShown < this.dlgFull.length) {
      this.dlgShown = Math.min(this.dlgFull.length, this.dlgShown + (dt / 1000) * 52);
      this.dlgText.setText(this.dlgFull.slice(0, Math.floor(this.dlgShown)));
      this.dlgTick++;
      if (this.dlgTick % 3 === 0) sfx.play('talk');
      if (this.dlgShown >= this.dlgFull.length) this.dlgHint?.setAlpha(1);
    } else {
      this.dlgHint?.setAlpha(0.55 + 0.45 * Math.sin(this.time.now / 240));
    }
    if (input.edge.interact || input.edge.atk || input.edge.blink) this.advanceDialogue();
  }

  // ── avisos cortos ──
  private queueBark(text: string, color: string) {
    if (this.barkQueue.length > 2) this.barkQueue.shift();
    this.barkQueue.push({ text, color });
  }

  private updateBarks() {
    const now = this.time.now;
    if (this.barkC) {
      if (now > this.barkUntil) {
        const c = this.barkC;
        this.barkC = null;
        this.tweens.add({ targets: c, alpha: 0, y: '-=14', duration: 260, onComplete: () => c.destroy() });
      }
      return;
    }
    if (!this.barkQueue.length) return;
    if (dialogueState.active && dialogueState.modal) return;
    if (run.mode !== 'play') return;
    const { text, color } = this.barkQueue.shift()!;
    const compact = this.layout.isCompact;
    const maxW = Math.min(720, this.vw - 32);
    const t = this.add
      .text(8, 0, text, {
        fontFamily: FONT_N,
        fontStyle: '700',
        fontSize: compact ? '14px' : '17px',
        color: '#e9e4d6',
        stroke: '#04070a',
        strokeThickness: 2.5,
        wordWrap: { width: maxW - 56 },
        align: 'center',
      })
      .setOrigin(0.5);
    const w = Math.min(maxW, t.width + 52);
    const h = Math.max(38, t.height + 16);
    const g = this.add.graphics();
    g.fillStyle(0x070b0e, 0.92);
    g.fillRect(-w / 2, -h / 2, w, h);
    g.lineStyle(1.5, 0xe2c176, 0.7);
    g.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(color).color, 1);
    g.fillCircle(-w / 2 + 18, 0, 5);
    const barkY = compact ? Math.round(this.vh * (this.layout.isPortrait ? 0.64 : 0.72)) : Math.min(this.vh - 180, 700);
    this.barkC = this.add.container(this.vw / 2, barkY, [g, t]).setDepth(45).setAlpha(0);
    this.tweens.add({ targets: this.barkC, alpha: 1, duration: 180 });
    this.barkUntil = now + 2600;
  }

  // ───────────────────────── Ofrenda de bendiciones (Modal responsivo) ─────────────────────────
  private openModal() {
    this.sel = 0;
    this.modalAt = this.time.now;
    sfx.play('select');
    const god = GODS[run.choiceGod] ?? GODS.zeus;
    const items: Phaser.GameObjects.GameObject[] = [];
    const stacked = this.layout.boonLayout === 'column';

    items.push(this.add.rectangle(0, 0, this.vw, this.vh, 0x030608, 0.9).setOrigin(0));

    const titleY = stacked ? 54 : Math.max(46, Math.round(this.vh * 0.1));
    items.push(
      this.txt(this.vw / 2, titleY, `OFRENDA DE ${god.name.toUpperCase()}`, stacked ? 22 : 36, god.color, FONT_T, '800').setOrigin(0.5),
    );
    items.push(
      this.txt(
        this.vw / 2,
        titleY + (stacked ? 30 : 42),
        this.touchControlsOn || stacked ? 'Toca una bendición para elegir' : 'Selecciona una bendición  ·  1, 2, 3 o Clic  ·  ◄ ►',
        stacked ? 13 : 15,
        '#8fa3a0',
        FONT_N,
        '600',
      ).setOrigin(0.5),
    );

    this.cards = [];
    const n = run.choices.length;

    if (stacked) {
      // Tarjetas horizontales apiladas verticalmente en smartphone portrait
      const cardW = Math.min(440, this.vw - 28);
      const availH = this.vh - (titleY + 66) - 24;
      const gap = 12;
      const cardH = clamp(Math.floor((availH - gap * (n - 1)) / Math.max(1, n)), 112, 162);
      const startY = titleY + 66 + cardH / 2;

      run.choices.forEach((ch, i) => {
        const gd = GODS[ch.def.god];
        const rar = RARITY[ch.rarity];
        const rarHex = Phaser.Display.Color.HexStringToColor(rar.color).color;
        const cx = this.vw / 2;
        const cy = startY + i * (cardH + gap);

        const bg = this.add.rectangle(0, 0, cardW, cardH, 0x090d13, 0.98).setStrokeStyle(2, rarHex);
        const orn = this.add.graphics();
        orn.lineStyle(1, 0xe2c176, 0.25);
        orn.strokeRect(-cardW / 2 + 6, -cardH / 2 + 6, cardW - 12, cardH - 12);

        const iconX = -cardW / 2 + 48;
        const aura = this.add.image(iconX, 0, 'glow').setTint(gd.hex).setBlendMode(Phaser.BlendModes.ADD).setScale(0.95).setAlpha(0.28);
        const ico = this.add.image(iconX, 0, 'ico_' + ch.def.god).setScale(0.6);

        const textX = -cardW / 2 + 94;
        const textW = cardW - 112;
        const tg = this.txt(textX, -cardH / 2 + 16, `${gd.name.toUpperCase()} · ${rar.name.toUpperCase()}`, 12, rar.color, FONT_T, '700').setOrigin(0, 0);
        const tt = this.txt(textX, -cardH / 2 + 34, ch.def.title, 17, '#f5df9e', FONT_T, '700')
          .setOrigin(0, 0)
          .setWordWrapWidth(textW);
        const td = this.add
          .text(textX, -cardH / 2 + 60, ch.def.desc(rar.v), {
            fontFamily: FONT_N,
            fontStyle: '600',
            fontSize: '14px',
            color: '#c2d6d2',
            wordWrap: { width: textW },
            stroke: '#04070a',
            strokeThickness: 2,
          })
          .setOrigin(0, 0);

        const c = this.add.container(cx, cy, [bg, orn, aura, ico, tg, tt, td]);
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerover', () => (this.sel = i));
        bg.on('pointerdown', () => this.choose(i));
        items.push(c);
        this.cards.push({ c, bg });
      });
    } else {
      // Fila horizontal clásica escalada al viewport actual
      const sc = clamp(Math.min((this.vw - 48) / (320 * 3 + 80), (this.vh - 180) / 500), 0.56, 1);
      const stepX = Math.round(356 * sc);
      const cy = Math.round(this.vh * 0.55);

      run.choices.forEach((ch, i) => {
        const gd = GODS[ch.def.god];
        const rar = RARITY[ch.rarity];
        const cx = this.vw / 2 + (i - (n - 1) / 2) * stepX;

        const rarHex = Phaser.Display.Color.HexStringToColor(rar.color).color;
        const bg = this.add.rectangle(0, 0, 320, 480, 0x090d13, 0.98).setStrokeStyle(2.2, rarHex);
        const orn = this.add.graphics();
        orn.lineStyle(1, 0xe2c176, 0.28);
        orn.strokeRect(-149, -229, 298, 458);
        orn.fillStyle(0xe2c176, 0.85);
        for (const [rx, ry] of [
          [-149, -229],
          [149, -229],
          [-149, 229],
          [149, 229],
        ]) {
          orn.fillCircle(rx, ry, 3.2);
        }
        orn.lineStyle(1.2, rarHex, 0.45);
        orn.lineBetween(-90, -14, 90, -14);
        const aura = this.add.image(0, -130, 'glow').setTint(gd.hex).setBlendMode(Phaser.BlendModes.ADD).setScale(1.45).setAlpha(0.28);
        const ico = this.add.image(0, -130, 'ico_' + ch.def.god).setScale(0.88);
        const tg = this.txt(0, -56, gd.name.toUpperCase(), 16, gd.color, FONT_T, '700').setOrigin(0.5);
        const tr = this.txt(0, -32, rar.name.toUpperCase(), 13, rar.color, FONT_N, '700').setOrigin(0.5);
        const tt = this.txt(0, 12, ch.def.title, 22, '#f5df9e', FONT_T, '700').setOrigin(0.5).setWordWrapWidth(280).setAlign('center');
        const td = this.add
          .text(0, 56, ch.def.desc(rar.v), {
            fontFamily: FONT_N,
            fontStyle: '600',
            fontSize: '18px',
            color: '#c2d6d2',
            align: 'center',
            wordWrap: { width: 270 },
            stroke: '#04070a',
            strokeThickness: 2.5,
          })
          .setOrigin(0.5, 0);
        const tk = this.txt(0, 205, `[ ${i + 1} ]`, 18, '#e2c176', FONT_T, '700').setOrigin(0.5);

        const c = this.add.container(cx, cy, [bg, orn, aura, ico, tg, tr, tt, td, tk]).setScale(sc);
        c.setData('baseScale', sc);
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerover', () => (this.sel = i));
        bg.on('pointerdown', () => this.choose(i));

        items.push(c);
        this.cards.push({ c, bg });
      });
    }

    this.modal = this.add.container(0, 0, items).setDepth(60);
  }

  private choose(i: number) {
    if (this.time.now - this.modalAt < 300) return;
    bus.emit('pickBoon', i);
  }

  private updateModal() {
    const e = input.edge;
    const n = run.choices.length;
    if (e.left || e.up) {
      this.sel = (this.sel + n - 1) % n;
      sfx.play('select');
    }
    if (e.right || e.down) {
      this.sel = (this.sel + 1) % n;
      sfx.play('select');
    }
    if (e.atk || e.interact) this.choose(this.sel);
    ['Digit1', 'Digit2', 'Digit3'].forEach((k, i) => {
      if (input.justKey(k) && i < n) this.choose(i);
    });

    this.cards.forEach((c, i) => {
      const base = (c.c.getData('baseScale') as number) || 1;
      const on = i === this.sel;
      const target = base * (on ? 1.03 : 0.98);
      c.c.setScale(Phaser.Math.Linear(c.c.scaleX, target, 0.25));
      c.bg.setFillStyle(on ? 0x121b22 : 0x090e12, 0.98);
    });
  }

  // ───────────────────────── Pantallas de Fin de Partida ─────────────────────────
  private openEnd() {
    const endDlg = run.mode === 'won' ? 'victory' : run.mode === 'dead' ? 'death' : '';
    if (endDlg && !dialogueState.seen.has(endDlg)) {
      if (!dialogueState.active) this.startDialogue(endDlg);
      return;
    }
    this.endMode = run.mode;
    this.endAt = this.time.now;
    const won = run.mode === 'won';
    const compact = this.layout.isCompact;
    const items: Phaser.GameObjects.GameObject[] = [];

    items.push(this.add.rectangle(0, 0, this.vw, this.vh, 0x030608, 0.92).setOrigin(0));

    const headY = compact ? Math.max(54, Math.round(this.vh * 0.14)) : Math.round(this.vh * 0.19);
    items.push(
      this.txt(this.vw / 2, headY, won ? 'VICTORIA' : 'HAS CAÍDO', compact ? 42 : 70, won ? '#73cfa8' : '#e25868', FONT_T, '800').setOrigin(0.5),
    );
    items.push(
      this.txt(
        this.vw / 2,
        headY + (compact ? 44 : 68),
        won ? 'Has derrotado a los Guardianes del Inframundo' : 'El Inframundo te reclama… por ahora',
        compact ? 15 : 20,
        '#a2b5b1',
        FONT_N,
        '600',
      )
        .setOrigin(0.5)
        .setWordWrapWidth(this.vw - 36)
        .setAlign('center'),
    );

    const s = run.stats;
    const mm = Math.floor(s.time / 60);
    const ss = Math.floor(s.time % 60);

    const rows = [
      ['Salas completadas', `${run.room} / ${run.totalRooms}`],
      ['Enemigos derrotados', `${s.kills}`],
      ['Conexiones ESTABLISHED', `${s.established}`],
      ['Handshakes reseteados (RST)', `${s.rst}`],
      ['Daño recibido', `${Math.round(s.dmgTaken)}`],
      ['Tiempo de carrera', `${mm}:${String(ss).padStart(2, '0')}`],
      ['Bendiciones adquiridas', `${run.taken.length}`],
    ];
    if (net.stats.acked > 0) {
      rows.push(['Latencia media de red', `${net.stats.avg.toFixed(1)} ms`]);
    }

    const halfCol = Math.min(200, Math.round((this.vw - 44) / 2));
    const rowStep = compact ? clamp(Math.floor((this.vh - headY - 160) / rows.length), 24, 34) : 36;
    const rowsY0 = headY + (compact ? 84 : 132);

    rows.forEach((r, i) => {
      items.push(this.txt(this.vw / 2 - halfCol, rowsY0 + i * rowStep, r[0], compact ? 15 : 18, '#889e9a', FONT_N, '600'));
      items.push(this.txt(this.vw / 2 + halfCol, rowsY0 + i * rowStep, r[1], compact ? 15 : 18, '#f5df9e', FONT_N, '700').setOrigin(1, 0));
    });

    const hintY = Math.min(this.vh - 38, rowsY0 + rows.length * rowStep + (compact ? 32 : 56));
    const hint = this.txt(this.vw / 2, hintY, '', compact ? 15 : 20, '#e2c176', FONT_T, '700').setOrigin(0.5);
    hint.setName('hint');
    items.push(hint);

    this.endC = this.add.container(0, 0, items).setDepth(70).setAlpha(0);
    this.tweens.add({ targets: this.endC, alpha: 1, duration: 600 });

    const z = this.add.zone(0, 0, this.vw, this.vh).setOrigin(0).setInteractive();
    z.on('pointerdown', () => this.retry());
    this.endC.add(z);
  }

  private retry() {
    if (this.time.now - this.endAt < 1000) return;
    bus.emit('restartRun');
  }

  private updateEnd() {
    const hint = this.endC?.getByName('hint') as Phaser.GameObjects.Text | undefined;
    if (hint) {
      hint.setText(
        this.time.now - this.endAt > 1000
          ? this.touchControlsOn
            ? 'Toca la pantalla para intentar de nuevo'
            : 'Pulsa Espacio, E o Clic para intentar de nuevo'
          : '',
      );
    }
    if (input.edge.interact || input.edge.atk || input.edge.blink) this.retry();
  }
}
