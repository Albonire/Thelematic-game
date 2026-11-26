// ───────────────────────────────────────────────────────────────
//  HADES.NET · Sistema puro de botín, restos de enemigos caídos,
//  alijos interactuables y detección de cursor (hover) en pantalla.
// ───────────────────────────────────────────────────────────────
import type { BiomeId } from './art_env';
import type { RewardKey, RunState } from './state';

export type LootRarity = 'common' | 'rare' | 'epic' | 'divine';

export type LootIconKey =
  | 'soul'
  | 'ether'
  | 'nectar'
  | 'ward'
  | 'chalice'
  | 'relic'
  | 'heart'
  | 'magick'
  | 'boon'
  | 'amphora';

export type HoverTargetKind = 'corpse' | 'cache' | 'orb' | 'pot';

export interface LootItem {
  uid: string;
  itemId: string;
  name: string;
  rarity: LootRarity;
  icon: LootIconKey;
  effectLabel: string;
  description: string;
  qty: number;
  effect: {
    hp?: number;
    maxHp?: number;
    mag?: number;
    maxMag?: number;
    dmgPct?: number;
    ttlSec?: number;
    critPct?: number;
    armorShredPct?: number;
    openBoon?: RewardKey;
    breakPot?: boolean;
  };
}

export interface HoverTargetSnapshot {
  id: string;
  kind: HoverTargetKind;
  title: string;
  subtitle: string;
  statusLabel: string;
  accentHex: string;
  icon: LootIconKey;
  looted: boolean;
  canQuickLoot: boolean;
  actionHint: string;
  items: LootItem[];
}

export interface HoverCandidate {
  id: string;
  kind: HoverTargetKind;
  screenX: number;
  screenY: number;
  radius: number;
  looted: boolean;
}

export const RARITY_META: Record<LootRarity, { label: string; color: string; border: string }> = {
  common: { label: 'Común', color: '#b4c6c4', border: '#6b7e82' },
  rare: { label: 'Rara', color: '#58c8ff', border: '#3896cc' },
  epic: { label: 'Épica', color: '#cf8aff', border: '#9c58d8' },
  divine: { label: 'Divina', color: '#f5df9e', border: '#e2c176' },
};

const ENEMY_TITLES: Record<string, string> = {
  shade: 'Sombra Errante',
  wailer: 'Plañidera del Velo',
  spear: 'Lancero de Hueso',
  archer: 'Arquero Espectral',
  urn: 'Urna de Ceniza Viva',
  brute: 'Coloso de la Brecha',
  shellback: 'Quelonio Abisal',
  lamia: 'Lamia del Asfódelo',
  captain: 'Capitán Abisal',
  phantom: 'Espectro del Umbral',
};

const BIOME_NAMES: Record<BiomeId, string> = {
  erebus: 'Erebo',
  oceanus: 'Océano',
  fields: 'Campos de Lamento',
};

const REWARD_INFO: Record<
  RewardKey,
  { title: string; subtitle: string; effectLabel: string; desc: string; icon: LootIconKey; accent: string }
> = {
  zeus: {
    title: 'Ofrenda de Zeus',
    subtitle: 'Bendición del Olimpo · Rayo',
    effectLabel: 'Elige 1 de 3 bendiciones',
    desc: 'Invoca descargas en cadena sobre objetivos marcados con SYN.',
    icon: 'boon',
    accent: '#ffe94a',
  },
  poseidon: {
    title: 'Ofrenda de Poseidón',
    subtitle: 'Bendición del Olimpo · Marea',
    effectLabel: 'Elige 1 de 3 bendiciones',
    desc: 'Potencia el empuje y acelera la recarga del Blink espectral.',
    icon: 'boon',
    accent: '#4fc3ff',
  },
  demeter: {
    title: 'Ofrenda de Deméter',
    subtitle: 'Bendición del Olimpo · Escarcha',
    effectLabel: 'Elige 1 de 3 bendiciones',
    desc: 'Congela paquetes enemigos y amplía el Círculo de Hécate.',
    icon: 'boon',
    accent: '#a8ecff',
  },
  aphrodite: {
    title: 'Ofrenda de Afrodita',
    subtitle: 'Bendición del Olimpo · Debilidad',
    effectLabel: 'Elige 1 de 3 bendiciones',
    desc: 'Debilita el ataque rival y fortalece la vitalidad de Melinoë.',
    icon: 'boon',
    accent: '#ff7fa8',
  },
  hestia: {
    title: 'Ofrenda de Hestia',
    subtitle: 'Bendición del Olimpo · Brasa',
    effectLabel: 'Elige 1 de 3 bendiciones',
    desc: 'Incendia enemigos con daño continuo y caldea los pulsos ACK.',
    icon: 'boon',
    accent: '#ff8a30',
  },
  hermes: {
    title: 'Ofrenda de Hermes',
    subtitle: 'Bendición del Olimpo · Latencia',
    effectLabel: 'Elige 1 de 3 bendiciones',
    desc: 'Extiende la ventana TTL del handshake y eleva la agilidad.',
    icon: 'boon',
    accent: '#ffd24a',
  },
  artemis: {
    title: 'Ofrenda de Artemisa',
    subtitle: 'Bendición del Olimpo · Crítico',
    effectLabel: 'Elige 1 de 3 bendiciones',
    desc: 'Aumenta críticos letales y perfora el Firewall enemigo.',
    icon: 'boon',
    accent: '#6dff9a',
  },
  heart: {
    title: 'Corazón de Centauro',
    subtitle: 'Reliquia Vital · Permanencia',
    effectLabel: '+25 Salud máxima',
    desc: 'Eleva tu salud máxima y restaura vitalidad al instante.',
    icon: 'heart',
    accent: '#ff5c6a',
  },
  magick: {
    title: 'Cristal de Magia Lunar',
    subtitle: 'Reliquia Arcana · Canalización',
    effectLabel: '+20 Magia máx. · +1/s regen.',
    desc: 'Expande el depósito arcano y acelera la recuperación.',
    icon: 'magick',
    accent: '#8f9bff',
  },
  heal: {
    title: 'Fuente del Olvido',
    subtitle: 'Cáliz Restaurador · Alivio',
    effectLabel: 'Restaura 40% de Salud',
    desc: 'Aguas pálidas que cierran heridas antes del próximo descenso.',
    icon: 'chalice',
    accent: '#7fd6ff',
  },
  boss: {
    title: 'Sello del Guardián',
    subtitle: 'Trofeo Abisal',
    effectLabel: 'Desbloquea paso',
    desc: 'Remanente del guardián de la región.',
    icon: 'relic',
    accent: '#d98aa6',
  },
};

let uidSeq = 1;
const nextUid = (prefix: string) => `${prefix}_${uidSeq++}`;

/** Genera botín temático de fantasía oscura para un enemigo derrotado. */
export function createEnemyCorpseLoot(
  kind: string,
  variant: string,
  biomeId: BiomeId,
  wasEstablished: boolean,
  rng: () => number = Math.random,
): { title: string; subtitle: string; statusLabel: string; accentHex: string; items: LootItem[] } {
  const key = kind === 'boss' ? variant || 'captain' : kind;
  const title = ENEMY_TITLES[key] ?? 'Espectro Caído';
  const isHeavy = kind === 'boss' || kind === 'brute' || kind === 'shellback';
  const subtitle = `Enemigo Caído · ${BIOME_NAMES[biomeId]}`;
  const statusLabel = wasEstablished ? 'ESTABLISHED · Botín potenciado' : 'Derrotado';
  const accentHex = wasEstablished ? '#58ff9b' : isHeavy ? '#e2c176' : '#8cb8c4';

  const items: LootItem[] = [];

  // 1. Esencia / recurso principal garantizado
  if (isHeavy || rng() < 0.52) {
    const hpGain = isHeavy ? 14 : wasEstablished ? 10 : 7;
    items.push({
      uid: nextUid('soul'),
      itemId: 'soul_ichor',
      name: biomeId === 'oceanus' ? 'Perla de Icor Abisal' : 'Esencia de Sombra',
      rarity: isHeavy ? 'epic' : wasEstablished ? 'rare' : 'common',
      icon: 'soul',
      effectLabel: `+${hpGain} Salud`,
      description: 'Restos condensados de ánima que restauran tu vigor.',
      qty: 1,
      effect: { hp: hpGain },
    });
  } else {
    const magGain = wasEstablished ? 24 : 16;
    items.push({
      uid: nextUid('eth'),
      itemId: 'lunar_ether',
      name: 'Éter Lunar Destilado',
      rarity: wasEstablished ? 'rare' : 'common',
      icon: 'ether',
      effectLabel: `+${magGain} Magia`,
      description: 'Recarga energía arcana para conjuros ACK y Omega.',
      qty: 1,
      effect: { mag: magGain },
    });
  }

  // 2. Reliquia adicional para enemigos pesados o derrotas ESTABLISHED
  if (isHeavy || wasEstablished || rng() < 0.35) {
    const roll = rng();
    if (roll < 0.36) {
      const dmg = isHeavy ? 6 : 4;
      items.push({
        uid: nextUid('nec'),
        itemId: 'ashen_nectar',
        name: 'Fragmento de Néctar Oscuro',
        rarity: isHeavy ? 'epic' : 'rare',
        icon: 'nectar',
        effectLabel: `+${dmg}% Daño`,
        description: 'Aumenta de forma permanente tu poder en este descenso.',
        qty: 1,
        effect: { dmgPct: dmg / 100 },
      });
    } else if (roll < 0.7) {
      const shred = isHeavy ? 14 : 8;
      items.push({
        uid: nextUid('wrd'),
        itemId: 'firewall_shard',
        name: 'Esquirla de Firewall',
        rarity: isHeavy ? 'epic' : 'rare',
        icon: 'ward',
        effectLabel: `+${shred}% Perforación`,
        description: 'Quiebra con mayor rapidez las barreras de enemigos blindados.',
        qty: 1,
        effect: { armorShredPct: shred / 100 },
      });
    } else {
      const ttl = isHeavy ? 0.8 : 0.4;
      items.push({
        uid: nextUid('rel'),
        itemId: 'chronos_sigil',
        name: 'Sello de Latencia',
        rarity: 'rare',
        icon: 'relic',
        effectLabel: `+${ttl.toFixed(1)}s TTL · +3% Crítico`,
        description: 'Amplía la ventana del protocolo SYN-ACK antes del reinicio.',
        qty: 1,
        effect: { ttlSec: ttl, critPct: 0.03 },
      });
    }
  }

  return { title, subtitle, statusLabel, accentHex, items };
}

/** Genera un alijo reliquia interactuable para las alcobas de cada cámara. */
export function createChamberCacheLoot(
  biomeId: BiomeId,
  roomIdx: number,
  rng: () => number = Math.random,
): { title: string; subtitle: string; statusLabel: string; accentHex: string; items: LootItem[] } {
  const names: Record<BiomeId, string> = {
    erebus: 'Relicario del Erebo',
    oceanus: 'Cofre Sumergido',
    fields: 'Urna del Asfódelo',
  };
  const title = names[biomeId];
  const subtitle = `Alijo de Cámara · ${BIOME_NAMES[biomeId]}`;
  const statusLabel = 'Sellado · Listo para recoger';
  const accentHex = '#e2c176';

  const items: LootItem[] = [
    {
      uid: nextUid('cache_mag'),
      itemId: 'lunar_ether',
      name: 'Vial de Éter Lunar',
      rarity: 'rare',
      icon: 'ether',
      effectLabel: '+26 Magia',
      description: 'Destilado plateado que colma tu reserva de magia.',
      qty: 1,
      effect: { mag: 26 },
    },
  ];

  if (roomIdx >= 2 || rng() < 0.65) {
    items.push({
      uid: nextUid('cache_relic'),
      itemId: biomeId === 'oceanus' ? 'abyssal_nectar' : 'cinder_charm',
      name: biomeId === 'oceanus' ? 'Ámbar del Leviatán' : biomeId === 'fields' ? 'Ceniza Dorada' : 'Talismán de Hécate',
      rarity: roomIdx >= 4 ? 'epic' : 'rare',
      icon: 'nectar',
      effectLabel: '+5% Daño · +8 Salud',
      description: 'Reliquia menor olvidada en los márgenes de la cámara.',
      qty: 1,
      effect: { dmgPct: 0.05, hp: 8 },
    });
  } else {
    items.push({
      uid: nextUid('cache_hp'),
      itemId: 'blood_chalice',
      name: 'Cáliz de Resina Oscura',
      rarity: 'common',
      icon: 'chalice',
      effectLabel: '+12 Salud',
      description: 'Bálsamo tibio que restaña heridas recientes.',
      qty: 1,
      effect: { hp: 12 },
    });
  }

  return { title, subtitle, statusLabel, accentHex, items };
}

/** Construye la vista de inspección de un orbe divino o recompensa de sala. */
export function createOrbInspectTarget(reward: RewardKey, biomeId: BiomeId): HoverTargetSnapshot {
  const info = REWARD_INFO[reward] ?? REWARD_INFO.zeus;
  return {
    id: `orb_${reward}`,
    kind: 'orb',
    title: info.title,
    subtitle: `${info.subtitle} · ${BIOME_NAMES[biomeId]}`,
    statusLabel: 'Ofrenda Activa',
    accentHex: info.accent,
    icon: info.icon,
    looted: false,
    canQuickLoot: true,
    actionHint: 'Clic o [E] para reclamar ofrenda',
    items: [
      {
        uid: `orb_item_${reward}`,
        itemId: `orb_${reward}`,
        name: info.title,
        rarity: 'divine',
        icon: info.icon,
        effectLabel: info.effectLabel,
        description: info.desc,
        qty: 1,
        effect: { openBoon: reward },
      },
    ],
  };
}

/** Construye la vista de inspección de un ánfora destructible interactuable. */
export function createPotInspectTarget(potId: string, biomeId: BiomeId): HoverTargetSnapshot {
  return {
    id: potId,
    kind: 'pot',
    title: 'Ánfora Funeraria',
    subtitle: `Vasija Sellada · ${BIOME_NAMES[biomeId]}`,
    statusLabel: 'Frágil · Contiene esencia',
    accentHex: '#d9ae66',
    icon: 'amphora',
    looted: false,
    canQuickLoot: true,
    actionHint: 'Ataca o pulsa [E] para romper',
    items: [
      {
        uid: `${potId}_es`,
        itemId: 'pot_essence',
        name: 'Esencia Sellada',
        rarity: 'common',
        icon: 'amphora',
        effectLabel: '+6 Magia o +4 Salud',
        description: 'Rompe la vasija para liberar el residuo arcano interior.',
        qty: 1,
        effect: { breakPot: true },
      },
    ],
  };
}

/** Aplica el efecto de un objeto de botín al estado de carrera y lo registra en la bolsa. */
export function applyLootItem(item: LootItem, state: RunState): string[] {
  const summary: string[] = [];
  const ef = item.effect;
  if (ef.maxHp) {
    state.maxHp += ef.maxHp;
    state.hp = Math.min(state.maxHp, state.hp + ef.maxHp);
    summary.push(`+${ef.maxHp} Salud máx.`);
  }
  if (ef.hp) {
    const before = state.hp;
    state.hp = Math.min(state.maxHp, state.hp + ef.hp);
    const gained = Math.round(state.hp - before);
    summary.push(gained > 0 ? `+${gained} Salud` : `Salud llena`);
  }
  if (ef.maxMag) {
    state.maxMag += ef.maxMag;
    state.mag = Math.min(state.maxMag, state.mag + ef.maxMag);
    summary.push(`+${ef.maxMag} Magia máx.`);
  }
  if (ef.mag) {
    const before = state.mag;
    state.mag = Math.min(state.maxMag, state.mag + ef.mag);
    const gained = Math.round(state.mag - before);
    summary.push(gained > 0 ? `+${gained} Magia` : `Magia llena`);
  }
  if (ef.dmgPct) {
    state.mods.dmg += ef.dmgPct;
    summary.push(`+${Math.round(ef.dmgPct * 100)}% Daño`);
  }
  if (ef.ttlSec) {
    state.mods.ttl += ef.ttlSec;
    summary.push(`+${ef.ttlSec.toFixed(1)}s TTL`);
  }
  if (ef.critPct) {
    state.mods.crit += ef.critPct;
    summary.push(`+${Math.round(ef.critPct * 100)}% Crít.`);
  }
  if (ef.armorShredPct) {
    state.mods.armorShred += ef.armorShredPct;
    summary.push(`+${Math.round(ef.armorShredPct * 100)}% Perf.`);
  }

  // Registrar en bolsa de botín de la partida
  const existing = state.satchel.find((s) => s.itemId === item.itemId);
  if (existing) {
    existing.count += item.qty;
  } else {
    state.satchel.push({
      itemId: item.itemId,
      name: item.name,
      icon: item.icon,
      rarity: item.rarity,
      count: item.qty,
    });
  }

  return summary;
}

const KIND_PRIORITY: Record<HoverTargetKind, number> = {
  orb: 4,
  cache: 3,
  corpse: 2,
  pot: 1,
};

/**
 * Selecciona el objetivo interactuable (botín o enemigo caído) bajo el cursor
 * en espacio pantalla, priorizando contenedores con botín pendiente y cercanía.
 */
export function pickHoveredTarget(
  pointerX: number,
  pointerY: number,
  candidates: HoverCandidate[],
): HoverCandidate | null {
  let best: HoverCandidate | null = null;
  let bestScore = -Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const dist = Math.hypot(pointerX - c.screenX, pointerY - c.screenY);
    if (dist > c.radius) continue;
    const normProx = 1 - dist / Math.max(1, c.radius);
    const unlootedBonus = c.looted ? 0 : 12;
    const score = unlootedBonus + KIND_PRIORITY[c.kind] * 3 + normProx * 4;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}
