// ───────────────────────────────────────────────────────────────
//  HADES.NET · Motor de diseño responsivo (Escritorio, Tablet y Smartphone)
//  Calcula zoom táctico de cámara, disposición del HUD (barras,
//  astrolabio, jefe, diálogos, bendiciones) y zonas táctiles para
//  cualquier tamaño u orientación de pantalla.
// ───────────────────────────────────────────────────────────────

export type ViewportMode = 'desktop' | 'tablet' | 'mobile-portrait' | 'mobile-landscape';

export interface ResponsiveLayout {
  width: number;
  height: number;
  mode: ViewportMode;
  isCompact: boolean;
  isPortrait: boolean;
  /** Zoom de la cámara del mundo para preservar visibilidad táctica en pantallas pequeñas */
  cameraZoom: number;
  /** Factor de escala para elementos del HUD de Phaser */
  hudScale: number;
  /** Mostrar el raíl lateral de teclas (J/K/L/ESP) — se oculta cuando hay controles táctiles */
  showDesktopSkillRail: boolean;
  /** Ubicación de barras de Salud y Magia: abajo-izquierda en escritorio, arriba-izquierda en móvil */
  barsPosition: 'bottom-left' | 'top-left';
  /** Disposición de las cartas de ofrenda/bendición */
  boonLayout: 'row' | 'column';
  /** Disposición del diálogo modal */
  dialogueLayout: 'side' | 'stacked';
  /** Factor de densidad de polvo ambiental para mantener 60 FPS en smartphones */
  dustDensity: number;
}

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

/** Detecta si el entorno es predominantemente táctil o compacto. */
export function detectTouchEnvironment(
  width: number,
  height: number,
  coarsePointer: boolean,
  maxTouchPoints: number,
  forceTouchParam = false,
): boolean {
  if (forceTouchParam) return true;
  if (coarsePointer || maxTouchPoints > 0) return true;
  return Math.min(width, height) <= 520 || width <= 760;
}

/**
 * Calcula todos los parámetros de cámara y HUD a partir de las dimensiones CSS reales.
 * Mantiene la estética clásica 16:9 en escritorio (1440×900 / 1600×900) y se adapta
 * de forma fluida a smartphones verticales (390×844) y horizontales (844×390).
 */
export function computeResponsiveLayout(
  rawW: number,
  rawH: number,
  touchControlsActive = false,
): ResponsiveLayout {
  const width = Math.max(320, Math.round(rawW));
  const height = Math.max(300, Math.round(rawH));
  const isPortrait = height > width * 1.05;
  const minSide = Math.min(width, height);

  let mode: ViewportMode = 'desktop';
  if (width < 640 && isPortrait) {
    mode = 'mobile-portrait';
  } else if (minSide <= 500 && !isPortrait) {
    mode = 'mobile-landscape';
  } else if (width < 1024 || minSide < 640) {
    mode = 'tablet';
  }

  const isCompact = mode === 'mobile-portrait' || mode === 'mobile-landscape';

  // Zoom táctico: asegura que Melinoë y los telégrafos enemigos tengan margen visible alrededor
  // En escritorio 1600x900 => zoom ~1.0; en 1440x900 => ~0.95; en 390x844 => ~0.56; en 844x390 => ~0.58
  let cameraZoom: number;
  if (mode === 'mobile-portrait') {
    cameraZoom = clamp(width / 700, 0.50, 0.68);
  } else if (mode === 'mobile-landscape') {
    cameraZoom = clamp(height / 660, 0.52, 0.72);
  } else if (mode === 'tablet') {
    cameraZoom = clamp(Math.min(width / 1280, height / 760), 0.68, 0.92);
  } else {
    cameraZoom = clamp(Math.min(width / 1540, height / 880), 0.86, 1.12);
  }

  const hudScale =
    mode === 'mobile-portrait'
      ? clamp(width / 460, 0.72, 0.88)
      : mode === 'mobile-landscape'
        ? clamp(height / 470, 0.70, 0.86)
        : mode === 'tablet'
          ? 0.9
          : 1;

  // En móvil (o cuando hay botones táctiles activos), las barras pasan arriba-izquierda para liberar la zona de pulgares
  const barsPosition: 'bottom-left' | 'top-left' =
    isCompact || touchControlsActive ? 'top-left' : 'bottom-left';

  const showDesktopSkillRail = !isCompact && !touchControlsActive && width >= 900;
  const boonLayout: 'row' | 'column' = width < 720 ? 'column' : 'row';
  const dialogueLayout: 'side' | 'stacked' = width < 760 ? 'stacked' : 'side';
  const dustDensity = isCompact ? 0.68 : mode === 'tablet' ? 0.85 : 1;

  return {
    width,
    height,
    mode,
    isCompact,
    isPortrait,
    cameraZoom,
    hudScale,
    showDesktopSkillRail,
    barsPosition,
    boonLayout,
    dialogueLayout,
    dustDensity,
  };
}

/**
 * Calcula un desplazamiento analógico normalizado de joystick virtual con zona muerta.
 */
export function computeJoystickVector(
  dx: number,
  dy: number,
  maxRadius: number,
  deadzone = 0.14,
): { mx: number; my: number; knobX: number; knobY: number; magnitude: number; sprint: boolean } {
  const r = Math.max(1, maxRadius);
  const dist = Math.hypot(dx, dy);
  if (dist < 0.0001) {
    return { mx: 0, my: 0, knobX: 0, knobY: 0, magnitude: 0, sprint: false };
  }
  const clampedDist = Math.min(dist, r);
  const nx = dx / dist;
  const ny = dy / dist;
  const norm = clampedDist / r;
  const knobX = nx * clampedDist;
  const knobY = ny * clampedDist;

  if (norm < deadzone) {
    return { mx: 0, my: 0, knobX, knobY, magnitude: 0, sprint: false };
  }
  const scaled = clamp((norm - deadzone) / (1 - deadzone), 0, 1);
  return {
    mx: nx * scaled,
    my: ny * scaled,
    knobX,
    knobY,
    magnitude: scaled,
    sprint: norm >= 0.92,
  };
}
