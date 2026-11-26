import { useEffect, useRef, useState } from 'react';
import { bus } from '../game/bus';
import { RARITY_META } from '../game/loot';
import type { HoverTargetSnapshot, LootIconKey, LootItem } from '../game/loot';
import { run } from '../game/state';

function LootGlyph({ icon, color }: { icon: LootIconKey; color: string }) {
  switch (icon) {
    case 'soul':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <path
            d="M12 2.5C15.5 6.4 17.5 9.6 17.5 13.4C17.5 16.9 15.1 19.6 12 21.5C8.9 19.6 6.5 16.9 6.5 13.4C6.5 9.6 8.5 6.4 12 2.5Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="1.6"
          />
          <path d="M12 7.2C13.7 9.4 14.5 11.4 14.5 13.4C14.5 15.1 13.4 16.5 12 17.5C10.6 16.5 9.5 15.1 9.5 13.4C9.5 11.4 10.3 9.4 12 7.2Z" fill={color} />
        </svg>
      );
    case 'ether':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <path d="M9.5 3.5H14.5M10.5 3.5V7.4L6.8 14.2C6 15.8 7.1 18.5 9 19.5H15C16.9 18.5 18 15.8 17.2 14.2L13.5 7.4V3.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 14.5H15.5L14.6 17.6H9.4L8.5 14.5Z" fill={color} fillOpacity="0.65" />
          <circle cx="12" cy="12" r="1.1" fill="#ffffff" />
        </svg>
      );
    case 'nectar':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <path d="M9 3.5H15L14 6.5H10L9 3.5Z" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9.5 6.5C6.5 8.5 6 14 8.5 18.5C9.5 20.1 14.5 20.1 15.5 18.5C18 14 17.5 8.5 14.5 6.5H9.5Z" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.6" />
          <path d="M6.8 9.2C4.8 9.6 4.5 12.6 6.5 13.5M17.2 9.2C19.2 9.6 19.5 12.6 17.5 13.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M9.4 13H14.6" stroke={color} strokeWidth="1.3" strokeOpacity="0.85" />
        </svg>
      );
    case 'ward':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <path d="M12 2.8L19 5.8V11.8C19 16.4 15.9 19.6 12 21.2C8.1 19.6 5 16.4 5 11.8V5.8L12 2.8Z" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 6.5V17.2M8.4 10.6L12 13.5L15.6 10.6" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'chalice':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <path d="M6.5 4.5H17.5V9.2C17.5 12.4 15.1 14.8 12 14.8C8.9 14.8 6.5 12.4 6.5 9.2V4.5Z" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.6" />
          <path d="M12 14.8V19.5M8.2 19.5H15.8" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M8.5 7.5H15.5" stroke={color} strokeWidth="1.3" strokeOpacity="0.7" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <path d="M12 20.2C12 20.2 4.5 15.4 4.5 9.6C4.5 6.8 6.6 4.8 9.1 4.8C10.5 4.8 11.4 5.5 12 6.5C12.6 5.5 13.5 4.8 14.9 4.8C17.4 4.8 19.5 6.8 19.5 9.6C19.5 15.4 12 20.2 12 20.2Z" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.6" />
        </svg>
      );
    case 'magick':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <path d="M12 2.6L18.4 11.6L12 21.4L5.6 11.6L12 2.6Z" fill={color} fillOpacity="0.24" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 2.6V21.4M5.6 11.6H18.4" stroke={color} strokeWidth="1.1" strokeOpacity="0.65" />
        </svg>
      );
    case 'boon':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7.8" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.5" />
          <path d="M12 5.4L13.7 10.3L18.6 12L13.7 13.7L12 18.6L10.3 13.7L5.4 12L10.3 10.3L12 5.4Z" fill={color} />
        </svg>
      );
    case 'amphora':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <path d="M9.2 4H14.8L13.8 7.2C16.2 8.8 16.8 13.2 15.2 17.2L14 20H10L8.8 17.2C7.2 13.2 7.8 8.8 10.2 7.2L9.2 4Z" fill={color} fillOpacity="0.24" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M8.5 11.8H15.5M8.8 14.6H15.2" stroke={color} strokeWidth="1.2" strokeOpacity="0.75" />
        </svg>
      );
    case 'relic':
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" aria-hidden="true">
          <path d="M12 3.2L15.2 6.8L19.8 7.6L17.4 12L19.8 16.4L15.2 17.2L12 20.8L8.8 17.2L4.2 16.4L6.6 12L4.2 7.6L8.8 6.8L12 3.2Z" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.6" fill={color} />
        </svg>
      );
  }
}

function CornerOrnament({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 18 18"
      className={`pointer-events-none absolute h-4 w-4 text-[#d6b36a] ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <path d="M1 16V4.5L4.5 1H16" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4.2 11.5V5.2L5.2 4.2H11.5" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.65" />
      <circle cx="4.5" cy="4.5" r="1.2" fill="currentColor" />
    </svg>
  );
}

export default function LootOverlay({ touchMode = false }: { touchMode?: boolean }) {
  const [target, setTarget] = useState<HoverTargetSnapshot | null>(null);
  const [visible, setVisible] = useState(false);
  const [focusedItem, setFocusedItem] = useState<LootItem | null>(null);
  const [satchelCount, setSatchelCount] = useState(() =>
    run.satchel.reduce((sum, entry) => sum + entry.count, 0),
  );
  const [dmgBonusPct, setDmgBonusPct] = useState(() => Math.round((run.mods.dmg - 1) * 100));
  const hideTimer = useRef<number | null>(null);

  useEffect(() => {
    const syncSatchel = () => {
      setSatchelCount(run.satchel.reduce((sum, entry) => sum + entry.count, 0));
      setDmgBonusPct(Math.round((run.mods.dmg - 1) * 100));
    };
    const offHover = bus.on('hoverTarget', (snap: HoverTargetSnapshot | null) => {
      if (hideTimer.current !== null) {
        window.clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
      if (snap) {
        setTarget(snap);
        setVisible(true);
        setFocusedItem((prev) => {
          if (prev && snap.items.some((it) => it.uid === prev.uid)) return prev;
          return snap.items[0] ?? null;
        });
      } else {
        setVisible(false);
        hideTimer.current = window.setTimeout(() => {
          setTarget(null);
          setFocusedItem(null);
          hideTimer.current = null;
        }, 170);
      }
    });
    const offSatchel = bus.on('satchelUpdate', syncSatchel);
    const offStart = bus.on('start', syncSatchel);
    const offRestart = bus.on('restartRun', syncSatchel);
    syncSatchel();

    return () => {
      offHover();
      offSatchel();
      offStart();
      offRestart();
      if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    };
  }, []);

  if (!target) return null;

  const activeDesc = focusedItem?.description ?? (target.looted ? 'No quedan restos aprovechables en este lugar.' : '');
  const hasItems = target.items.length > 0 && !target.looted;
  const actionLabel = touchMode
    ? target.kind === 'pot'
      ? 'Romper'
      : target.kind === 'orb'
        ? 'Reclamar'
        : 'Recoger'
    : target.kind === 'pot'
      ? 'Romper [E]'
      : target.kind === 'orb'
        ? 'Reclamar [E]'
        : 'Recoger [E]';

  return (
    <aside
      aria-label="Inspección de botín"
      data-loot-overlay={visible ? 'open' : 'closing'}
      data-loot-target={target.id}
      data-loot-kind={target.kind}
      onMouseEnter={() => bus.emit('overlayHover', true)}
      onMouseLeave={() => bus.emit('overlayHover', false)}
      className={`fixed z-30 transition-[opacity,transform] duration-150 ease-out ${
        touchMode
          ? 'left-[max(10px,env(safe-area-inset-left))] bottom-[calc(154px+env(safe-area-inset-bottom))] w-[min(324px,calc(100vw-20px))]'
          : 'left-4 bottom-[108px] w-[348px] max-w-[calc(100vw-2rem)]'
      } ${
        visible
          ? 'pointer-events-auto opacity-100 translate-y-0'
          : 'pointer-events-none opacity-0 translate-y-2'
      }`}
    >
      <div className="relative max-h-[48dvh] overflow-y-auto scroll-thin border border-[#c9a65d]/55 bg-gradient-to-b from-[#111420]/[0.97] via-[#0a0c14]/[0.98] to-[#06080d]/[0.98] shadow-[0_18px_42px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(244,218,154,0.16)]">
        {/* Filigrana dorada en las cuatro esquinas */}
        <CornerOrnament className="left-1 top-1" />
        <CornerOrnament className="right-1 top-1 -scale-x-100" />
        <CornerOrnament className="left-1 bottom-1 -scale-y-100" />
        <CornerOrnament className="right-1 bottom-1 -scale-x-100 -scale-y-100" />

        {/* Línea superior de acento según bioma/tipo de objetivo */}
        <div
          className="h-[2px] w-full opacity-80"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${target.accentHex} 28%, #f3d997 50%, ${target.accentHex} 72%, transparent 100%)`,
          }}
        />

        {/* Cabecera del relicario */}
        <div className="flex items-start gap-2.5 px-3.5 pt-2.5 pb-2 border-b border-[#c9a65d]/22">
          <div
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border border-[#c9a65d]/45 bg-[#07090f]"
            style={{ boxShadow: `inset 0 0 12px ${target.accentHex}2a` }}
          >
            <LootGlyph icon={target.icon} color={target.accentHex} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="truncate font-title text-[14px] sm:text-[15px] font-bold tracking-[0.08em] text-[#f4e5c0]">
                {target.title}
              </h2>
              <span
                className="shrink-0 font-ui text-[11px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: target.looted ? '#859695' : target.accentHex }}
              >
                {target.looted ? 'Saqueado' : `${target.items.length} ${target.items.length === 1 ? 'objeto' : 'objetos'}`}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium tracking-[0.06em] text-[#9bb0ad]">
              <span>{target.subtitle}</span>
              <span className="text-[#5c6f72]">·</span>
              <span className={target.looted ? 'text-[#7b8b8e]' : 'text-[#d8c493]'}>{target.statusLabel}</span>
            </div>
          </div>

          {touchMode && (
            <button
              type="button"
              aria-label="Cerrar inspección de botín"
              onClick={(e) => {
                e.stopPropagation();
                bus.emit('dismissLoot');
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center border border-white/15 bg-[#0a0d15] text-sm font-bold text-[#a4b8b4] active:scale-95 hover:border-gold/60 hover:text-gold cursor-pointer"
            >
              ×
            </button>
          )}
        </div>

        {/* Ranuras de inventario / botín */}
        <div className="px-3 py-2">
          {hasItems ? (
            <div className="space-y-1.5">
              {target.items.map((item) => {
                const rarity = RARITY_META[item.rarity];
                const isFocused = focusedItem?.uid === item.uid;
                return (
                  <button
                    key={item.uid}
                    type="button"
                    data-loot-slot={item.itemId}
                    onMouseEnter={() => setFocusedItem(item)}
                    onFocus={() => setFocusedItem(item)}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      bus.emit('claimLoot', target.id, item.uid);
                    }}
                    className={`group flex min-h-[44px] w-full items-center gap-2.5 border px-2.5 py-2 text-left transition-colors duration-150 cursor-pointer ${
                      isFocused
                        ? 'border-[#d6b36a]/70 bg-[#171926]'
                        : 'border-[#c9a65d]/24 bg-[#0c0f17] hover:border-[#d6b36a]/65 hover:bg-[#141723]'
                    }`}
                  >
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center border bg-[#06080d]"
                      style={{
                        borderColor: `${rarity.border}99`,
                        boxShadow: `inset 0 0 10px ${rarity.color}22`,
                      }}
                    >
                      <LootGlyph icon={item.icon} color={rarity.color} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate font-ui text-[13px] font-bold tracking-[0.03em] text-[#eef2ec] group-hover:text-[#fff3d2]">
                          {item.name}
                        </span>
                        <span
                          className="shrink-0 font-ui text-[10px] font-semibold uppercase tracking-[0.11em]"
                          style={{ color: rarity.color }}
                        >
                          {rarity.label}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] leading-tight">
                        <span className="font-semibold tabular-nums text-[#7ee8bd]">{item.effectLabel}</span>
                        <span className="text-[10px] uppercase tracking-[0.08em] text-[#8fa3a0] group-hover:text-[#e6cb88]">
                          Recoger
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="border border-white/10 bg-[#080a10] px-3 py-3 text-center">
              <div className="font-title text-xs font-semibold tracking-[0.12em] text-[#8d9d9c] uppercase">
                Restos vacíos · Botín recogido
              </div>
            </div>
          )}

          {/* Descripción breve del objeto enfocado */}
          {activeDesc && (
            <p className="mt-2 px-0.5 text-[11px] leading-snug text-[#9cb0ad]">
              {activeDesc}
            </p>
          )}
        </div>

        {/* Pie de acción y estado compacto de la bolsa */}
        <div className="flex items-center justify-between gap-3 border-t border-[#c9a65d]/22 bg-[#07090f] px-3.5 py-2">
          <div className="min-w-0 text-[11px] text-[#8fa3a0] tabular-nums">
            {satchelCount > 0 ? (
              <span>
                Bolsa: <strong className="font-semibold text-[#e6cb88]">{satchelCount}</strong>
                {dmgBonusPct > 0 && <span className="text-[#7ee8bd]"> · +{dmgBonusPct}% Daño</span>}
              </span>
            ) : (
              <span className="truncate">{touchMode ? 'Toca un objeto para recogerlo' : target.actionHint}</span>
            )}
          </div>

          {hasItems && target.canQuickLoot && (
            <button
              type="button"
              data-loot-claim-all="true"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                bus.emit('claimLoot', target.id);
              }}
              className="min-h-[38px] shrink-0 border border-[#d6b36a]/75 bg-gradient-to-b from-[#2f2516] to-[#17120a] px-3 py-1 font-title text-[11px] font-bold tracking-[0.12em] text-[#f6e2ad] uppercase transition-colors hover:border-[#f6e2ad] hover:text-white active:scale-[0.98] cursor-pointer"
            >
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
