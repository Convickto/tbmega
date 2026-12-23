import type { Participant, PoolState } from '../types/pool';

const STORAGE_KEY = 'bolao-mega-virada-v2';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `p_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

const INITIAL_PAID_NAMES = [
  'Juliano',
  'Álvaro',
  'Vágner',
  'Cleiton',
  'Jailza',
  'Alessandro',
  'Daniel',
  'Pimenta',
  'Wilson',
  'Silvana',
  'Tamiris',
  'Neli',
  'William',
  'Mirela',
  'Girlane',
  'Juninho',
  'Sheila',
  'Eleniza',
  'Josy',
  'Kátia',
  'Sandra',
  'Edivalte',
  'Ricardo',
  'Deny',
  'Rayssa',
  'Ana Paula',
  'Robson',
  'Jussimara',
  'Vanessa',
  'Alexandre',
  'Lucinéia',
  'Michel',
  'Erick',
  'Sérgio',
  'Carol',
  'Edilaine',
  'Larson',
  'Elisângela',
  'Bianca',
  'Davi',
  'Daniel Ávila',
];

export function getSeedPoolState(): PoolState {
  const baseTime = 1766400000000;
  const participants: Participant[] = INITIAL_PAID_NAMES.map((name, index) => ({
    id: `seed-${index + 1}`,
    name,
    shares: 1,
    status: 'paid',
    createdAt: baseTime + index + 1,
  }));

  return {
    config: {
      title: 'Bolão Mega da Virada da Empresa',
      drawYear: '2026',
      quotaValue: 20,
    },
    participants,
  };
}

function isValidParticipant(item: unknown): item is Participant {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Partial<Participant>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    typeof candidate.shares === 'number' &&
    Number.isFinite(candidate.shares) &&
    candidate.shares >= 1 &&
    (candidate.status === 'paid' || candidate.status === 'pending') &&
    typeof candidate.createdAt === 'number'
  );
}

const LEGACY_STORAGE_KEY = 'bolao-mega-virada-v1';

export function loadPoolState(): PoolState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = getSeedPoolState();
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw) as Partial<PoolState>;
        const legacyConfig = legacyParsed.config;
        if (
          legacyConfig &&
          typeof legacyConfig.title === 'string' &&
          legacyConfig.title.trim().length >= 2 &&
          typeof legacyConfig.quotaValue === 'number' &&
          Number.isFinite(legacyConfig.quotaValue) &&
          legacyConfig.quotaValue > 0
        ) {
          seed.config = {
            title: legacyConfig.title.trim(),
            drawYear:
              typeof legacyConfig.drawYear === 'string' && legacyConfig.drawYear.trim()
                ? legacyConfig.drawYear.trim()
                : seed.config.drawYear,
            quotaValue: Math.round(legacyConfig.quotaValue * 100) / 100,
          };
        }
      }
      return seed;
    }

    const parsed = JSON.parse(raw) as Partial<PoolState>;
    const config = parsed.config;
    const participants = Array.isArray(parsed.participants)
      ? parsed.participants.filter(isValidParticipant)
      : [];

    if (
      !config ||
      typeof config.title !== 'string' ||
      typeof config.quotaValue !== 'number' ||
      !Number.isFinite(config.quotaValue) ||
      config.quotaValue <= 0
    ) {
      return getSeedPoolState();
    }

    return {
      config: {
        title: config.title.trim() || 'Bolão Mega da Virada',
        drawYear: typeof config.drawYear === 'string' && config.drawYear.trim() ? config.drawYear.trim() : '2026',
        quotaValue: Math.round(config.quotaValue * 100) / 100,
      },
      participants,
    };
  } catch {
    return getSeedPoolState();
  }
}

export function savePoolState(state: PoolState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}
