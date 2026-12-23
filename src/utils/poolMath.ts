import type {
  FilterMode,
  Participant,
  PoolConfig,
  PoolSummary,
  SortMode,
} from '../types/pool';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats a numeric amount into Brazilian Real currency string (e.g. "R$ 25,00").
 */
export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return brlFormatter.format(safe).replace(/\u00a0/g, ' ');
}

/**
 * Formats a numeric quota value for editable input (e.g. "25,00").
 */
export function formatQuotaInput(value: number): string {
  const safe = Number.isFinite(value) && value >= 0 ? value : 0;
  return safe.toFixed(2).replace('.', ',');
}

/**
 * Parses flexible Brazilian or international currency inputs into a positive number.
 * Accepts "25", "25,5", "25,50", "25.50", "R$ 25,00", "1.250,75".
 * Returns null if invalid or <= 0.
 */
export function parseBRLInput(raw: string): number | null {
  const cleaned = raw
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '')
    .trim();

  if (!cleaned) {
    return null;
  }

  let normalized = cleaned;
  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    const lastComma = cleaned.lastIndexOf(',');
    const lastDot = cleaned.lastIndexOf('.');
    if (lastComma > lastDot) {
      // Brazilian format: 1.250,50
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // US format: 1,250.50
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Only comma: 25,50
    normalized = cleaned.replace(',', '.');
  } else if (hasDot) {
    // Disambiguate thousands dot (e.g. 1.000) vs decimal dot (e.g. 25.50)
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      normalized = cleaned.replace(/\./g, '');
    } else if (parts[1].length === 3 && Number(parts[0]) >= 1) {
      normalized = cleaned.replace('.', '');
    }
  }

  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return null;
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  return Math.round(parsed * 100) / 100;
}

/**
 * Normalizes a string for accent-insensitive and case-insensitive comparisons.
 */
export function normalizeText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Calculates total counts, shares, collected/pending amounts, and completion ratio.
 */
export function calculatePoolSummary(
  participants: Participant[],
  quotaValue: number
): PoolSummary {
  const safeQuota = Number.isFinite(quotaValue) && quotaValue > 0 ? quotaValue : 0;

  let paidCount = 0;
  let pendingCount = 0;
  let paidShares = 0;
  let pendingShares = 0;

  for (const person of participants) {
    const shares = Math.max(1, Math.floor(person.shares || 1));
    if (person.status === 'paid') {
      paidCount += 1;
      paidShares += shares;
    } else {
      pendingCount += 1;
      pendingShares += shares;
    }
  }

  const totalShares = paidShares + pendingShares;
  const totalAmount = Math.round(totalShares * safeQuota * 100) / 100;
  const paidAmount = Math.round(paidShares * safeQuota * 100) / 100;
  const pendingAmount = Math.round(pendingShares * safeQuota * 100) / 100;
  const progressPercent =
    totalShares > 0 ? Math.round((paidShares / totalShares) * 100) : 0;

  return {
    participantCount: participants.length,
    paidCount,
    pendingCount,
    totalShares,
    paidShares,
    pendingShares,
    totalAmount,
    paidAmount,
    pendingAmount,
    progressPercent,
    allPaid: participants.length > 0 && pendingCount === 0,
  };
}

/**
 * Filters participants by payment status and accent-insensitive name search,
 * then applies the requested sort order.
 */
export function filterAndSortParticipants(
  participants: Participant[],
  filter: FilterMode,
  searchQuery: string,
  sortMode: SortMode
): Participant[] {
  const normalizedQuery = normalizeText(searchQuery);

  const filtered = participants.filter((person) => {
    if (filter === 'paid' && person.status !== 'paid') return false;
    if (filter === 'pending' && person.status !== 'pending') return false;
    if (normalizedQuery && !normalizeText(person.name).includes(normalizedQuery)) {
      return false;
    }
    return true;
  });

  if (sortMode === 'order') {
    return filtered;
  }

  const sorted = [...filtered];
  if (sortMode === 'name') {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
  } else if (sortMode === 'pending-first') {
    sorted.sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'pending' ? -1 : 1;
      }
      return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
    });
  }

  return sorted;
}

/**
 * Checks whether a participant with the same normalized name already exists.
 */
export function findDuplicateName(
  participants: Participant[],
  candidateName: string,
  excludeId?: string
): Participant | undefined {
  const normalizedCandidate = normalizeText(candidateName);
  if (!normalizedCandidate) return undefined;

  return participants.find(
    (person) =>
      person.id !== excludeId && normalizeText(person.name) === normalizedCandidate
  );
}

/**
 * Parses pasted WhatsApp/list text into clean participant names.
 * Strips leading numbering ("1.", "2)", "3 -"), bullets ("- ", "• "), checkboxes ("[x] "),
 * and trailing punctuation or duplicate blank lines.
 */
export function parseBulkNames(rawText: string): string[] {
  const lines = rawText.split(/\r?\n/);
  const result: string[] = [];

  for (const rawLine of lines) {
    const cleaned = rawLine
      .trim()
      .replace(/^(\[[ xX✓✔]?\]\s*)/, '')
      .replace(/^([•*–—\-]+|\d+[.)\-–—:])\s*/, '')
      .replace(/^[✅☑️⏳❌💰]+\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length >= 2) {
      result.push(cleaned);
    }
  }

  return result;
}

/**
 * Builds a clean, ready-to-share WhatsApp summary for the company group.
 */
export function buildWhatsAppSummary(
  config: PoolConfig,
  participants: Participant[]
): string {
  const summary = calculatePoolSummary(participants, config.quotaValue);
  const paidList = participants.filter((p) => p.status === 'paid');
  const pendingList = participants.filter((p) => p.status === 'pending');

  const formatEntry = (person: Participant) => {
    const shareNote = person.shares > 1 ? ` (${person.shares} cotas)` : '';
    return `- ${person.name}${shareNote}: ${formatBRL(person.shares * config.quotaValue)}`;
  };

  const lines: string[] = [
    `*${config.title}*`,
    `Valor da cota: ${formatBRL(config.quotaValue)}`,
    `Arrecadado: ${formatBRL(summary.paidAmount)} (${summary.paidCount} de ${summary.participantCount} pagaram)`,
    `Falta receber: ${formatBRL(summary.pendingAmount)}`,
    `Previsão total: ${formatBRL(summary.totalAmount)} (${summary.totalShares} ${summary.totalShares === 1 ? 'cota' : 'cotas'})`,
  ];

  if (paidList.length > 0) {
    lines.push('', `*PAGOS (${paidList.length}):*`, ...paidList.map(formatEntry));
  }

  if (pendingList.length > 0) {
    lines.push('', `*PENDENTES (${pendingList.length}):*`, ...pendingList.map(formatEntry));
  }

  if (summary.allPaid) {
    lines.push('', 'Tudo pago! Bolão 100% fechado. Boa sorte a todos!');
  }

  return lines.join('\n');
}

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Builds Excel-friendly CSV content (UTF-8 BOM + semicolon delimiter for pt-BR Excel).
 */
export function buildCsvContent(
  config: PoolConfig,
  participants: Participant[]
): string {
  const summary = calculatePoolSummary(participants, config.quotaValue);
  const rows: string[][] = [
    ['Participante', 'Cotas', 'Valor da Cota (R$)', 'Valor Total (R$)', 'Status'],
    ...participants.map((person) => [
      person.name,
      String(person.shares),
      config.quotaValue.toFixed(2).replace('.', ','),
      (person.shares * config.quotaValue).toFixed(2).replace('.', ','),
      person.status === 'paid' ? 'PAGO' : 'PENDENTE',
    ]),
    [],
    [
      'TOTAL ARRECADADO (PAGO)',
      String(summary.paidShares),
      '',
      summary.paidAmount.toFixed(2).replace('.', ','),
      `${summary.paidCount} pagantes`,
    ],
    [
      'FALTA RECEBER (PENDENTE)',
      String(summary.pendingShares),
      '',
      summary.pendingAmount.toFixed(2).replace('.', ','),
      `${summary.pendingCount} pendentes`,
    ],
    [
      'PREVISÃO TOTAL DO BOLÃO',
      String(summary.totalShares),
      '',
      summary.totalAmount.toFixed(2).replace('.', ','),
      `${summary.participantCount} participantes`,
    ],
  ];

  const csvBody = rows
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(';'))
    .join('\r\n');

  return `\uFEFF${csvBody}`;
}
