// ───────────────────────────────────────────────────────────────
//  HADES.NET · Máquina de estados de transición de sala (Fundido a negro)
//  Garantiza un fundido suave a negro puro (#000000), un tramo sólido
//  de al menos dos fotogramas mientras se genera la nueva cámara
//  procedural (ocultando cualquier tirón o pop-in), y una revelación
//  suave al entrar a la nueva estancia.
// ───────────────────────────────────────────────────────────────

export type FadePhase = 'idle' | 'fadeOut' | 'holdBlack' | 'postBuildHold' | 'fadeIn';

export interface RoomTransitionConfig {
  fadeOutSec: number;
  preBuildHoldSec: number;
  postBuildHoldSec: number;
  fadeInSec: number;
}

export const DEFAULT_TRANSITION_CFG: RoomTransitionConfig = {
  fadeOutSec: 0.36,
  preBuildHoldSec: 0.08,
  postBuildHoldSec: 0.12,
  fadeInSec: 0.52,
};

export interface RoomTransitionState {
  phase: FadePhase;
  elapsed: number;
  /** Opacidad actual del telón negro (0 = transparente, 1 = negro sólido) */
  alpha: number;
  /** Fotogramas renderizados ya completamente en negro antes de construir */
  blackFrames: number;
  /** Verdadero una vez ejecutada la generación de la sala en esta transición */
  built: boolean;
  cfg: RoomTransitionConfig;
}

export interface RoomTransitionStepResult {
  /** Verdadero en el fotograma exacto en que se debe generar la nueva cámara */
  shouldBuild: boolean;
  /** Verdadero cuando la transición termina por completo y devuelve control */
  finished: boolean;
  /** Opacidad del telón negro (0..1) */
  alpha: number;
  /** Verdadero mientras el juego debe bloquear controles de puerta/movimiento */
  blocking: boolean;
}

function easeInOutSine(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function createRoomTransition(
  cfg: RoomTransitionConfig = DEFAULT_TRANSITION_CFG,
): RoomTransitionState {
  return {
    phase: 'idle',
    elapsed: 0,
    alpha: 0,
    blackFrames: 0,
    built: false,
    cfg: { ...cfg },
  };
}

/** Inicia un fundido completo a negro seguido de construcción y revelación. */
export function startRoomFadeOut(state: RoomTransitionState): boolean {
  if (state.phase !== 'idle') return false;
  state.phase = 'fadeOut';
  state.elapsed = 0;
  state.alpha = 0;
  state.blackFrames = 0;
  state.built = false;
  return true;
}

/** Inicia directamente una revelación desde negro sólido (entrada inicial o reinicio). */
export function startRoomFadeIn(state: RoomTransitionState): void {
  state.phase = 'fadeIn';
  state.elapsed = 0;
  state.alpha = 1;
  state.blackFrames = 2;
  state.built = true;
}

/**
 * Avanza la transición un paso de tiempo `dt` (segundos).
 * Garantiza que `shouldBuild` solo se active cuando `alpha === 1` y se haya
 * pintado al menos 1 fotograma completamente negro para ocultar la generación procedural.
 */
export function stepRoomTransition(
  state: RoomTransitionState,
  dt: number,
): RoomTransitionStepResult {
  const safeDt = Math.max(0, Math.min(dt, 0.05));
  let shouldBuild = false;
  let finished = false;

  if (state.phase === 'idle') {
    state.alpha = 0;
    return { shouldBuild: false, finished: false, alpha: 0, blocking: false };
  }

  state.elapsed += safeDt;

  if (state.phase === 'fadeOut') {
    const p = state.cfg.fadeOutSec > 0 ? state.elapsed / state.cfg.fadeOutSec : 1;
    state.alpha = easeInOutSine(p);
    if (p >= 1) {
      state.alpha = 1;
      state.phase = 'holdBlack';
      state.elapsed = 0;
      state.blackFrames = 0;
    }
  } else if (state.phase === 'holdBlack') {
    state.alpha = 1;
    state.blackFrames += 1;
    // Esperar a haber mostrado negro sólido (al menos 2 frames y duración mínima)
    if (!state.built && state.blackFrames >= 2 && state.elapsed >= state.cfg.preBuildHoldSec) {
      state.built = true;
      shouldBuild = true;
      state.phase = 'postBuildHold';
      state.elapsed = 0;
    }
  } else if (state.phase === 'postBuildHold') {
    state.alpha = 1;
    if (state.elapsed >= state.cfg.postBuildHoldSec) {
      state.phase = 'fadeIn';
      state.elapsed = 0;
    }
  } else if (state.phase === 'fadeIn') {
    const p = state.cfg.fadeInSec > 0 ? state.elapsed / state.cfg.fadeInSec : 1;
    state.alpha = 1 - easeOutCubic(p);
    if (p >= 1) {
      state.alpha = 0;
      state.phase = 'idle';
      state.elapsed = 0;
      finished = true;
    }
  }

  // Bloquea entrada durante fadeOut, holdBlack, postBuildHold y la primera mitad de fadeIn
  const blocking =
    state.phase === 'fadeOut' ||
    state.phase === 'holdBlack' ||
    state.phase === 'postBuildHold' ||
    (state.phase === 'fadeIn' && state.alpha > 0.45);

  return { shouldBuild, finished, alpha: state.alpha, blocking };
}
