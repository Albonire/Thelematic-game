import { useCallback, useEffect, useRef, useState } from 'react';
import { createGame } from './game/createGame';
import { bus } from './game/bus';
import { detectTouchEnvironment } from './game/responsive';
import { flags, sfx, pose } from './game/services';
import Drawer from './ui/Drawer';
import type { Tab, TouchPref } from './ui/Drawer';
import CamWindow from './ui/CamWindow';
import LootOverlay from './ui/LootOverlay';
import TouchControls from './ui/TouchControls';

const titleBg = `${import.meta.env.BASE_URL}images/title-bg.jpg`;
const TOUCH_PREF_KEY = 'hades_touch_pref';

function readInitialTouchPref(): TouchPref {
  try {
    const raw = window.localStorage.getItem(TOUCH_PREF_KEY);
    if (raw === 'auto' || raw === 'on' || raw === 'off') return raw;
  } catch {
    // Ignore storage read errors in sandboxed iframes
  }
  return 'auto';
}

function readViewportFlags() {
  if (typeof window === 'undefined') {
    return { autoTouch: false, compact: false };
  }
  const params = new URLSearchParams(window.location.search);
  const forceTouch = params.get('touch') === '1';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const maxTouchPoints = navigator.maxTouchPoints ?? 0;
  const autoTouch = detectTouchEnvironment(
    window.innerWidth,
    window.innerHeight,
    coarse,
    maxTouchPoints,
    forceTouch,
  );
  const compact = window.innerWidth < 768 || window.innerHeight <= 500;
  return { autoTouch, compact };
}

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(flags.ready);
  const [started, setStarted] = useState(false);
  const [title, setTitle] = useState(true);
  const [drawer, setDrawer] = useState<Tab | null>(null);
  const [muted, setMuted] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [touchPref, setTouchPrefState] = useState<TouchPref>(readInitialTouchPref);
  const [vpFlags, setVpFlags] = useState(readViewportFlags);

  const touchEnabled = touchPref === 'on' ? true : touchPref === 'off' ? false : vpFlags.autoTouch;
  const useCompactChrome = touchEnabled || vpFlags.compact;

  const startedRef = useRef(false);
  const drawerRef = useRef<Tab | null>(null);
  const touchEnabledRef = useRef(touchEnabled);
  const utilBarRef = useRef<HTMLDivElement>(null);
  startedRef.current = started;
  drawerRef.current = drawer;
  touchEnabledRef.current = touchEnabled;

  const setTouchPref = useCallback((pref: TouchPref) => {
    setTouchPrefState(pref);
    try {
      window.localStorage.setItem(TOUCH_PREF_KEY, pref);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  useEffect(() => {
    const syncViewport = () => setVpFlags(readViewportFlags());
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  useEffect(() => {
    document.body.dataset.touch = touchEnabled ? 'on' : 'off';
    bus.emit('touchMode', touchEnabled);
  }, [touchEnabled]);

  useEffect(() => {
    flags.ready = false;
    setReady(false);
    const off = bus.on('ready', () => {
      setReady(true);
      bus.emit('touchMode', touchEnabledRef.current);
    });
    const offFade = bus.on('roomFade', (alpha: number) => {
      if (utilBarRef.current) {
        const a = Math.max(0, Math.min(1, 1 - alpha * 1.4));
        utilBarRef.current.style.opacity = `${a}`;
        utilBarRef.current.style.pointerEvents = alpha > 0.2 ? 'none' : 'auto';
      }
    });
    const game = createGame(host.current!);
    const id = setInterval(() => setCamOn(pose.enabled), 250);
    return () => {
      off();
      offFade();
      clearInterval(id);
      flags.ready = false;
      game.destroy(true);
    };
  }, []);

  const openDrawer = useCallback((t: Tab) => {
    setDrawer(t);
    if (startedRef.current) bus.emit('pause', true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawer(null);
    if (startedRef.current) bus.emit('pause', false);
  }, []);

  const start = useCallback(() => {
    if (!flags.ready) return;
    sfx.init();
    bus.emit('touchMode', touchEnabledRef.current);
    bus.emit('start');
    setStarted(true);
    setTitle(false);
    document.body.dataset.state = 'playing';
  }, []);

  useEffect(() => {
    document.body.dataset.state = title ? 'title' : drawer ? 'paused' : 'playing';
  }, [title, drawer]);

  useEffect(() => {
    if (!ready || !title) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      start();
    }
  }, [ready, title, start]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      if (!startedRef.current && !drawerRef.current && !typing && (e.code === 'Enter' || e.code === 'Space')) {
        if (flags.ready) {
          e.preventDefault();
          start();
        }
        return;
      }
      if (e.code === 'Escape' || (e.code === 'KeyP' && !typing)) {
        if (!startedRef.current && !drawerRef.current) return;
        if (drawerRef.current) closeDrawer();
        else openDrawer('rules');
      } else if (e.code === 'KeyC' && !typing && pose.enabled) {
        pose.startCalibration();
      } else if (e.code === 'KeyM' && !typing) {
        setMuted((m) => {
          sfx.setMuted(!m);
          return !m;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    const off = bus.on('togglePause', () => {
      if (!startedRef.current) return;
      if (drawerRef.current) closeDrawer();
      else openDrawer('rules');
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      off();
    };
  }, [openDrawer, closeDrawer, start]);

  return (
    <div className="fixed inset-0 h-dvh w-screen overflow-hidden bg-[#030608] font-ui select-none">
      <div ref={host} className="absolute inset-0 h-full w-full" />

      {/* ───── Pantalla de inicio sobria, atmosférica y responsiva ───── */}
      {title && (
        <div className="scroll-thin absolute inset-0 z-40 flex flex-col justify-between overflow-y-auto px-5 py-5 sm:p-8 md:p-14 pt-[max(20px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))]">
          {/* Fondo ilustrado con veladuras oscuras */}
          <img
            src={titleBg}
            alt=""
            className="fixed inset-0 h-full w-full object-cover -z-10 opacity-70 filter brightness-[0.85] contrast-[1.1]"
          />
          <div className="fixed inset-0 bg-gradient-to-r from-[#030608]/95 via-[#030608]/78 to-[#030608]/25 -z-10" />
          <div className="fixed inset-0 bg-gradient-to-t from-[#030608] via-transparent to-[#030608]/45 -z-10" />

          {/* Encabezado superior */}
          <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs tracking-[0.16em] text-[#a4b8b4]">
            <span className="font-semibold uppercase text-gold">FLA-23 · GameJam de Telemática</span>
            <span className="hidden sm:inline">Phaser 3 / MediaPipe / WebSocket</span>
          </div>

          {/* Cuerpo principal */}
          <div className="max-w-xl my-auto py-4 sm:py-6 space-y-4 sm:space-y-5">
            <div>
              <h1 className="font-title text-5xl sm:text-6xl md:text-8xl font-black leading-none tracking-wider text-gold-bright drop-shadow-md">
                HADES <span className="text-[#8997a3] font-light text-4xl sm:text-5xl md:text-7xl">II</span>
              </h1>
              <div className="font-title text-sm sm:text-lg md:text-xl font-bold tracking-[0.16em] text-[#c9b78a] mt-1.5">
                PROTOCOLO DEL INFRAMUNDO
              </div>
            </div>

            <p className="max-w-md text-sm sm:text-base md:text-lg text-[#b8ccc8] leading-relaxed font-medium">
              Tres regiones. Un protocolo. Conecta cada enemigo antes de que expire su TTL.
            </p>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-title text-xs sm:text-sm tracking-wide">
              <span className="text-syn font-bold">SYN</span>
              <span className="text-[#697c78]">Ataque</span>
              <span className="text-[#6d756f]">→</span>
              <span className="text-synack font-bold">SYN-ACK</span>
              <span className="text-[#697c78]">Especial</span>
              <span className="text-[#6d756f]">→</span>
              <span className="text-ack font-bold">ACK</span>
              <span className="text-[#697c78]">Conjuro</span>
            </div>

            {/* Fila compacta de botones principales */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <button
                data-start="true"
                disabled={!ready}
                onClick={(e) => {
                  e.currentTarget.blur();
                  start();
                }}
                className="min-h-[48px] w-full sm:w-auto px-7 sm:px-8 py-3 bg-gradient-to-b from-[#2e2617] to-[#141008] border border-gold text-gold-bright font-title font-bold text-base sm:text-lg tracking-[0.14em] rounded transition hover:border-gold-bright hover:bg-[#2e2617] active:scale-[0.98] disabled:opacity-40 cursor-pointer shadow-lg shadow-black/60"
              >
                {ready ? 'COMENZAR DESCENSO' : 'CARGANDO RECURSOS…'}
              </button>

              <button
                onClick={() => openDrawer('rules')}
                className="min-h-[44px] flex-1 sm:flex-initial px-4 py-2.5 bg-[#0a0f12]/85 border border-white/15 text-[#cfe2de] hover:border-gold/60 hover:text-gold font-title text-xs tracking-wider rounded transition cursor-pointer"
              >
                CÓMO JUGAR
              </button>

              <button
                onClick={() => openDrawer('body')}
                className="min-h-[44px] px-3 py-2.5 text-[#8fa3a0] hover:text-gold text-xs font-semibold transition cursor-pointer"
              >
                Cámara o red
              </button>
            </div>
          </div>

          {/* Pie de controles adaptado al dispositivo */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-[#7e9390] pt-3 border-t border-white/10 font-medium">
            {touchEnabled ? (
              <>
                <span>Joystick virtual para moverte</span>
                <span>SYN / SYN-ACK / ACK / BLINK en pantalla</span>
                <span>Toca el diálogo para avanzar</span>
              </>
            ) : (
              <>
                <span>WASD para moverte</span>
                <span>J / K / L para el protocolo</span>
                <span>Espacio para Blink</span>
                <span>Esc para el menú</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* ───── Inventario reactivo de botín y restos caídos ───── */}
      {started && !drawer && <LootOverlay touchMode={touchEnabled} />}

      {/* ───── Controles táctiles virtuales para smartphone / tablet ───── */}
      <TouchControls active={started && !drawer && touchEnabled} />

      {/* ───── Barra flotante mínima in-game (arriba-derecha en móvil, abajo-derecha en escritorio) ───── */}
      {started && !drawer && (
        <div
          ref={utilBarRef}
          data-utility-bar={useCompactChrome ? 'mobile' : 'desktop'}
          className={`pointer-events-auto fixed z-30 flex items-center gap-2 font-ui text-xs font-semibold ${
            useCompactChrome
              ? 'top-[max(10px,env(safe-area-inset-top))] right-[max(10px,env(safe-area-inset-right))]'
              : 'bottom-3 right-4'
          }`}
        >
          <button
            type="button"
            aria-label={muted ? 'Activar audio' : 'Silenciar audio'}
            className={`rounded border border-white/15 bg-[#070b0e]/[0.88] text-[#a4b8b4] hover:text-[#dce7e4] hover:border-white/30 transition cursor-pointer ${
              useCompactChrome ? 'min-h-[44px] min-w-[44px] px-2.5 flex items-center justify-center' : 'px-2.5 py-1'
            }`}
            onClick={() => {
              setMuted(!muted);
              sfx.setMuted(!muted);
            }}
          >
            {useCompactChrome ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M11 5L6 9H3V15H6L11 19V5Z" />
                {muted ? (
                  <path d="M16 9L21 15M21 9L16 15" strokeLinecap="round" />
                ) : (
                  <>
                    <path d="M15.5 8.5C17 10 17 14 15.5 15.5" strokeLinecap="round" />
                    <path d="M18.5 6C21.2 9 21.2 15 18.5 18" strokeLinecap="round" />
                  </>
                )}
              </svg>
            ) : muted ? (
              'Audio desactivado'
            ) : (
              'Audio activo'
            )}
          </button>
          <button
            type="button"
            data-open-menu="true"
            className={`rounded border border-gold/45 bg-[#16120b]/[0.92] text-gold hover:border-gold transition cursor-pointer font-bold ${
              useCompactChrome ? 'min-h-[44px] px-3.5 font-title tracking-wider' : 'px-3 py-1'
            }`}
            onClick={() => openDrawer('rules')}
          >
            {useCompactChrome ? 'MENÚ' : 'Menú (Esc)'}
          </button>
        </div>
      )}

      {camOn && <CamWindow />}

      {drawer && (
        <Drawer
          tab={drawer}
          setTab={(t) => setDrawer(t)}
          onClose={closeDrawer}
          touchPref={touchPref}
          setTouchPref={setTouchPref}
        />
      )}
    </div>
  );
}
