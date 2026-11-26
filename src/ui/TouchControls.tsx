import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { bus } from '../game/bus';
import { dialogueState } from '../game/dialogue';
import { computeJoystickVector } from '../game/responsive';
import { input } from '../game/services';
import { run } from '../game/state';

type TouchActionKey = 'atk' | 'spc' | 'cast' | 'blink' | 'interact';

interface TouchControlsProps {
  active: boolean;
}

const RING_R = 26;
const RING_C = 2 * Math.PI * RING_R;

export default function TouchControls({ active }: TouchControlsProps) {
  const [combatVisible, setCombatVisible] = useState(true);
  const [nearLoot, setNearLoot] = useState(false);
  const [shortLandscape, setShortLandscape] = useState(
    () => typeof window !== 'undefined' && window.innerHeight <= 440 && window.innerWidth > window.innerHeight,
  );
  const [pressed, setPressed] = useState<Record<TouchActionKey, boolean>>({
    atk: false,
    spc: false,
    cast: false,
    blink: false,
    interact: false,
  });
  const [stickActive, setStickActive] = useState(false);
  const [sprinting, setSprinting] = useState(false);

  const stickBaseRef = useRef<HTMLDivElement>(null);
  const stickKnobRef = useRef<HTMLDivElement>(null);
  const stickPointerId = useRef<number | null>(null);
  const stickOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const btnPointers = useRef<Map<TouchActionKey, number>>(new Map());

  // Direct DOM refs for 60fps cooldown/charge/mana/blink feedback without React re-renders
  const atkChargeRef = useRef<SVGCircleElement>(null);
  const spcChargeRef = useRef<SVGCircleElement>(null);
  const castChargeRef = useRef<SVGCircleElement>(null);
  const atkCdRef = useRef<HTMLDivElement>(null);
  const spcCdRef = useRef<HTMLDivElement>(null);
  const castCdRef = useRef<HTMLDivElement>(null);
  const spcBtnRef = useRef<HTMLButtonElement>(null);
  const castBtnRef = useRef<HTMLButtonElement>(null);
  const blinkBtnRef = useRef<HTMLButtonElement>(null);
  const blinkPip0Ref = useRef<HTMLSpanElement>(null);
  const blinkPip1Ref = useRef<HTMLSpanElement>(null);
  const blinkPip2Ref = useRef<HTMLSpanElement>(null);
  const roomFadingRef = useRef(false);
  const dialogueModalRef = useRef(false);

  useEffect(() => {
    const onResize = () => {
      setShortLandscape(window.innerHeight <= 440 && window.innerWidth > window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  useEffect(() => {
    const offLoot = bus.on('nearLoot', (near: boolean) => setNearLoot(Boolean(near)));
    const offFade = bus.on('roomFade', (alpha: number) => {
      roomFadingRef.current = alpha > 0.35;
    });
    const offDlgModal = bus.on('dialogueModal', (open: boolean) => {
      dialogueModalRef.current = Boolean(open);
      if (open) {
        input.clearTouch();
        setCombatVisible(false);
      }
    });
    const offStart = bus.on('start', () => {
      setNearLoot(false);
      dialogueModalRef.current = false;
    });
    const offRestart = bus.on('restartRun', () => {
      setNearLoot(false);
      dialogueModalRef.current = false;
    });
    return () => {
      offLoot();
      offFade();
      offDlgModal();
      offStart();
      offRestart();
    };
  }, []);

  // Hide touch controls cleanly during modal dialogues, boon selection, end screen, or fade blackout
  useEffect(() => {
    if (!active) {
      input.clearTouch();
      return;
    }
    const checkVisibility = () => {
      const modalOpen = (dialogueState.active && dialogueState.modal) || dialogueModalRef.current;
      const show = run.mode === 'play' && !modalOpen && !roomFadingRef.current;
      setCombatVisible((prev) => {
        if (prev && !show) {
          input.clearTouch();
          stickPointerId.current = null;
          btnPointers.current.clear();
          setStickActive(false);
          setSprinting(false);
          setPressed({ atk: false, spc: false, cast: false, blink: false, interact: false });
          if (stickKnobRef.current) stickKnobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
        }
        return show;
      });
    };
    checkVisibility();
    const id = window.setInterval(checkVisibility, 90);
    return () => {
      window.clearInterval(id);
      input.clearTouch();
    };
  }, [active]);

  // Direct DOM visual telemetry loop (zero React state churn)
  useEffect(() => {
    if (!active || !combatVisible) return;
    let rafId = 0;
    const tick = () => {
      if (atkChargeRef.current) {
        const p = Math.max(0, Math.min(1, run.chargeAtk));
        atkChargeRef.current.style.strokeDashoffset = `${RING_C * (1 - p)}`;
        atkChargeRef.current.style.opacity = p > 0.04 ? '1' : '0';
      }
      if (spcChargeRef.current) {
        const p = Math.max(0, Math.min(1, run.chargeSpc));
        spcChargeRef.current.style.strokeDashoffset = `${RING_C * (1 - p)}`;
        spcChargeRef.current.style.opacity = p > 0.04 ? '1' : '0';
      }
      if (castChargeRef.current) {
        const p = Math.max(0, Math.min(1, run.chargeCast));
        castChargeRef.current.style.strokeDashoffset = `${RING_C * (1 - p)}`;
        castChargeRef.current.style.opacity = p > 0.04 ? '1' : '0';
      }
      if (atkCdRef.current) {
        atkCdRef.current.style.height = `${Math.round(Math.max(0, Math.min(1, run.cdAtk)) * 100)}%`;
      }
      if (spcCdRef.current) {
        spcCdRef.current.style.height = `${Math.round(Math.max(0, Math.min(1, run.cdSpc)) * 100)}%`;
      }
      if (castCdRef.current) {
        castCdRef.current.style.height = `${Math.round(Math.max(0, Math.min(1, run.cdCast)) * 100)}%`;
      }
      if (spcBtnRef.current) {
        spcBtnRef.current.style.opacity = run.mag < 8 ? '0.48' : '1';
      }
      if (castBtnRef.current) {
        castBtnRef.current.style.opacity = run.mag < 20 ? '0.45' : '1';
      }
      if (blinkBtnRef.current) {
        blinkBtnRef.current.style.opacity = run.blink <= 0 ? '0.52' : '1';
      }
      const pips = [blinkPip0Ref.current, blinkPip1Ref.current, blinkPip2Ref.current];
      for (let i = 0; i < pips.length; i++) {
        const el = pips[i];
        if (!el) continue;
        if (i >= run.maxBlink) {
          el.style.display = 'none';
          continue;
        }
        el.style.display = 'block';
        if (i < run.blink) {
          el.style.background = '#3be0c8';
          el.style.boxShadow = '0 0 6px rgba(59,224,200,0.8)';
        } else if (i === run.blink && run.blinkProg > 0.05) {
          el.style.background = 'rgba(59,224,200,0.42)';
          el.style.boxShadow = 'none';
        } else {
          el.style.background = 'rgba(255,255,255,0.16)';
          el.style.boxShadow = 'none';
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, combatVisible]);

  if (!active || !combatVisible) return null;

  const stickSize = shortLandscape ? 106 : 124;
  const maxRadius = shortLandscape ? 36 : 44;

  const updateStickFromPoint = (clientX: number, clientY: number) => {
    const dx = clientX - stickOrigin.current.x;
    const dy = clientY - stickOrigin.current.y;
    const vec = computeJoystickVector(dx, dy, maxRadius, 0.14);
    input.setTouchMove(vec.mx, vec.my, vec.sprint);
    setSprinting(vec.sprint);
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = `translate3d(${vec.knobX.toFixed(1)}px, ${vec.knobY.toFixed(1)}px, 0px)`;
    }
  };

  const resetStick = () => {
    stickPointerId.current = null;
    input.setTouchMove(0, 0, false);
    setStickActive(false);
    setSprinting(false);
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
  };

  const onStickDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    const el = stickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    stickOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    stickPointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    setStickActive(true);
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const onStickMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const onStickUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    resetStick();
  };

  const bindAction = (key: TouchActionKey) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      btnPointers.current.set(key, e.pointerId);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
      input.setTouchButton(key, true);
      setPressed((p) => (p[key] ? p : { ...p, [key]: true }));
    },
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (btnPointers.current.get(key) !== e.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      btnPointers.current.delete(key);
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
      input.setTouchButton(key, false);
      setPressed((p) => (!p[key] ? p : { ...p, [key]: false }));
    },
    onPointerCancel: (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (btnPointers.current.get(key) !== e.pointerId) return;
      btnPointers.current.delete(key);
      input.setTouchButton(key, false);
      setPressed((p) => (!p[key] ? p : { ...p, [key]: false }));
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const primarySize = shortLandscape ? 60 : 68;
  const secondarySize = shortLandscape ? 52 : 58;
  const clusterW = shortLandscape ? 168 : 192;
  const clusterH = shortLandscape ? 150 : 174;

  return (
    <div
      data-touch-controls="true"
      aria-label="Controles táctiles"
      className="pointer-events-none fixed inset-0 z-30 select-none"
    >
      {/* ───── Joystick analógico virtual (inferior izquierda) ───── */}
      <div
        ref={stickBaseRef}
        data-touch-stick="true"
        role="application"
        aria-label="Joystick de movimiento"
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={onStickUp}
        onPointerCancel={onStickUp}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: `${stickSize}px`,
          height: `${stickSize}px`,
          touchAction: 'none',
        }}
        className={`pointer-events-auto fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-[max(14px,env(safe-area-inset-left))] flex items-center justify-center rounded-full border transition-colors duration-100 ${
          sprinting
            ? 'border-[#f5df9e] bg-[radial-gradient(circle,rgba(36,28,16,0.88)_0%,rgba(10,12,18,0.84)_72%)] shadow-[0_0_24px_rgba(245,223,158,0.35),inset_0_0_16px_rgba(245,223,158,0.2)]'
            : stickActive
              ? 'border-[#e2c176]/85 bg-[radial-gradient(circle,rgba(22,26,38,0.86)_0%,rgba(7,9,14,0.82)_75%)] shadow-[0_10px_28px_rgba(0,0,0,0.78),inset_0_0_14px_rgba(226,193,118,0.14)]'
              : 'border-[#c9a65d]/45 bg-[radial-gradient(circle,rgba(16,20,30,0.76)_0%,rgba(6,8,13,0.76)_78%)] shadow-[0_10px_24px_rgba(0,0,0,0.72)]'
        }`}
      >
        {/* Anillo interior grabado y marcas cardinales */}
        <div className="pointer-events-none absolute inset-2.5 rounded-full border border-[#c9a65d]/25" />
        <span className="pointer-events-none absolute top-1.5 h-1.5 w-[2px] bg-[#c9a65d]/55" />
        <span className="pointer-events-none absolute bottom-1.5 h-1.5 w-[2px] bg-[#c9a65d]/55" />
        <span className="pointer-events-none absolute left-1.5 h-[2px] w-1.5 bg-[#c9a65d]/55" />
        <span className="pointer-events-none absolute right-1.5 h-[2px] w-1.5 bg-[#c9a65d]/55" />

        {/* Perilla forjada */}
        <div
          ref={stickKnobRef}
          className={`pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border-2 will-change-transform ${
            sprinting
              ? 'border-[#f5df9e] bg-[radial-gradient(circle_at_35%_30%,#4e3d20,#1c150c_72%)] shadow-[0_0_14px_rgba(245,223,158,0.55)]'
              : 'border-[#d6b36a] bg-[radial-gradient(circle_at_35%_30%,#2c3348,#10141f_74%)] shadow-[0_4px_14px_rgba(0,0,0,0.85)]'
          }`}
        >
          <span className="h-2.5 w-2.5 rotate-45 border border-[#f5df9e]/80 bg-[#e2c176]/30" />
        </div>
      </div>

      {/* ───── Clúster ergonómico de acciones de protocolo (inferior derecha) ───── */}
      <div
        style={{
          width: `${clusterW}px`,
          height: `${clusterH}px`,
        }}
        className="pointer-events-none fixed bottom-[max(14px,env(safe-area-inset-bottom))] right-[max(14px,env(safe-area-inset-right))]"
      >
        {/* Botón contextual BOTÍN (aparece sobre ACK cuando hay cofre/restos/orbe cerca) */}
        {nearLoot && (
          <button
            type="button"
            data-touch-btn="interact"
            aria-label="Recoger botín o interactuar"
            {...bindAction('interact')}
            style={{ touchAction: 'none' }}
            className={`pointer-events-auto absolute -top-12 right-1 flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 font-title text-[11px] font-bold tracking-[0.12em] uppercase shadow-[0_8px_20px_rgba(0,0,0,0.82)] transition-transform ${
              pressed.interact
                ? 'scale-95 border-[#f6e2ad] bg-[#3a2c16] text-white'
                : 'border-[#e2c176]/85 bg-[linear-gradient(180deg,rgba(42,33,19,0.95),rgba(18,14,9,0.96))] text-[#f5df9e]'
            }`}
          >
            <span className="h-2 w-2 rotate-45 bg-[#f5df9e]" />
            <span>Botín</span>
          </button>
        )}

        {/* ACK — Conjuro (arriba-derecha) */}
        <button
          ref={castBtnRef}
          type="button"
          data-touch-btn="cast"
          aria-label="Conjuro ACK (mantener para Omega)"
          {...bindAction('cast')}
          style={{
            width: `${secondarySize}px`,
            height: `${secondarySize}px`,
            touchAction: 'none',
          }}
          className={`pointer-events-auto absolute right-1 top-0 flex flex-col items-center justify-center overflow-hidden rounded-full border-2 shadow-[0_8px_20px_rgba(0,0,0,0.82)] transition-transform ${
            pressed.cast
              ? 'scale-92 border-[#58ff9b] bg-[#103020]'
              : 'border-[#58ff9b]/80 bg-[radial-gradient(circle_at_35%_28%,#142a22,#080f12_78%)]'
          }`}
        >
          <div
            ref={castCdRef}
            style={{ height: '0%' }}
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#020508]/75"
          />
          <svg
            viewBox="0 0 60 60"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              ref={castChargeRef}
              cx="30"
              cy="30"
              r={RING_R}
              fill="none"
              stroke="#f5df9e"
              strokeWidth="3.2"
              strokeDasharray={RING_C}
              strokeDashoffset={RING_C}
              style={{ opacity: 0 }}
            />
          </svg>
          <span className="relative z-10 font-title text-[11px] font-black leading-none tracking-[0.06em] text-[#58ff9b]">
            ACK
          </span>
          <span className="relative z-10 mt-0.5 font-ui text-[9px] font-semibold uppercase tracking-[0.06em] text-[#a5d6bc]">
            Conjuro
          </span>
        </button>

        {/* SYN-ACK — Especial (arriba-izquierda del arco) */}
        <button
          ref={spcBtnRef}
          type="button"
          data-touch-btn="spc"
          aria-label="Especial SYN-ACK (mantener para Omega)"
          {...bindAction('spc')}
          style={{
            width: `${secondarySize}px`,
            height: `${secondarySize}px`,
            touchAction: 'none',
          }}
          className={`pointer-events-auto absolute left-8 top-4 flex flex-col items-center justify-center overflow-hidden rounded-full border-2 shadow-[0_8px_20px_rgba(0,0,0,0.82)] transition-transform ${
            pressed.spc
              ? 'scale-92 border-[#ffd24a] bg-[#33270d]'
              : 'border-[#ffd24a]/80 bg-[radial-gradient(circle_at_35%_28%,#2b2312,#0c0d14_78%)]'
          }`}
        >
          <div
            ref={spcCdRef}
            style={{ height: '0%' }}
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#020508]/75"
          />
          <svg
            viewBox="0 0 60 60"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              ref={spcChargeRef}
              cx="30"
              cy="30"
              r={RING_R}
              fill="none"
              stroke="#fff0b8"
              strokeWidth="3.2"
              strokeDasharray={RING_C}
              strokeDashoffset={RING_C}
              style={{ opacity: 0 }}
            />
          </svg>
          <span className="relative z-10 font-title text-[9px] font-black leading-none tracking-[0.01em] text-[#ffd24a]">
            SYN·ACK
          </span>
          <span className="relative z-10 mt-0.5 font-ui text-[9px] font-semibold uppercase tracking-[0.05em] text-[#dac998]">
            Especial
          </span>
        </button>

        {/* BLINK — Esquiva (abajo-izquierda del arco) */}
        <button
          ref={blinkBtnRef}
          type="button"
          data-touch-btn="blink"
          aria-label="Esquivar Blink"
          {...bindAction('blink')}
          style={{
            width: `${secondarySize}px`,
            height: `${secondarySize}px`,
            touchAction: 'none',
          }}
          className={`pointer-events-auto absolute bottom-1 left-0 flex flex-col items-center justify-center overflow-hidden rounded-full border-2 shadow-[0_8px_20px_rgba(0,0,0,0.82)] transition-transform ${
            pressed.blink
              ? 'scale-92 border-[#3be0c8] bg-[#0e2d2b]'
              : 'border-[#3be0c8]/80 bg-[radial-gradient(circle_at_35%_28%,#12282a,#080d12_78%)]'
          }`}
        >
          <span className="relative z-10 font-title text-[10px] font-black leading-none tracking-[0.06em] text-[#3be0c8]">
            BLINK
          </span>
          <span className="relative z-10 mt-1.5 flex items-center gap-1" aria-hidden="true">
            <span ref={blinkPip0Ref} className="h-1.5 w-3 rounded-full bg-[#3be0c8]" />
            <span ref={blinkPip1Ref} className="h-1.5 w-3 rounded-full bg-[#3be0c8]" />
            <span ref={blinkPip2Ref} className="hidden h-1.5 w-3 rounded-full bg-[#3be0c8]" />
          </span>
        </button>

        {/* SYN — Ataque principal (ancla grande abajo-derecha) */}
        <button
          type="button"
          data-touch-btn="atk"
          aria-label="Ataque principal SYN (mantener para Omega)"
          {...bindAction('atk')}
          style={{
            width: `${primarySize}px`,
            height: `${primarySize}px`,
            touchAction: 'none',
          }}
          className={`pointer-events-auto absolute bottom-0 right-0 flex flex-col items-center justify-center overflow-hidden rounded-full border-2 shadow-[0_10px_24px_rgba(0,0,0,0.86),inset_0_1px_0_rgba(170,230,255,0.28)] transition-transform ${
            pressed.atk
              ? 'scale-92 border-[#8ce0ff] bg-[#112c3f]'
              : 'border-[#4fc3ff]/90 bg-[radial-gradient(circle_at_35%_28%,#183044,#080d15_76%)]'
          }`}
        >
          <div
            ref={atkCdRef}
            style={{ height: '0%' }}
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#020508]/70"
          />
          <svg
            viewBox="0 0 60 60"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              ref={atkChargeRef}
              cx="30"
              cy="30"
              r={RING_R}
              fill="none"
              stroke="#f5df9e"
              strokeWidth="3.2"
              strokeDasharray={RING_C}
              strokeDashoffset={RING_C}
              style={{ opacity: 0 }}
            />
          </svg>
          <span className="relative z-10 font-title text-[14px] font-black leading-none tracking-[0.08em] text-[#4fc3ff]">
            SYN
          </span>
          <span className="relative z-10 mt-0.5 font-ui text-[9px] font-bold uppercase tracking-[0.08em] text-[#b4e3fa]">
            Ataque
          </span>
        </button>
      </div>
    </div>
  );
}
