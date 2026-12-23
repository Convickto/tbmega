export const REPORT_WIDTH = 900;
export const REPORT_PADDING = 44;
export const REPORT_HEADER_HEIGHT = 236;
export const REPORT_SUMMARY_HEIGHT = 312;
export const REPORT_LIST_HEADER_HEIGHT = 64;
export const REPORT_ROW_HEIGHT = 82;
export const REPORT_FOOTER_HEIGHT = 96;
export const REPORT_MAX_CANVAS_HEIGHT = 12000;

export interface ReportLayout {
  width: number;
  height: number;
  headerY: number;
  headerHeight: number;
  summaryY: number;
  summaryHeight: number;
  listHeaderY: number;
  listStartY: number;
  rowHeight: number;
  footerY: number;
  footerHeight: number;
  rowCount: number;
  renderEmptyState: boolean;
}

export function computeReportLayout(participantCount: number): ReportLayout {
  const safeCount = Math.max(0, Math.floor(participantCount));
  const renderEmptyState = safeCount === 0;
  const effectiveRows = renderEmptyState ? 1 : safeCount;

  const headerY = 0;
  const summaryY = REPORT_HEADER_HEIGHT;
  const listHeaderY = summaryY + REPORT_SUMMARY_HEIGHT;
  const listStartY = listHeaderY + REPORT_LIST_HEADER_HEIGHT;
  const rowsBlockHeight = effectiveRows * REPORT_ROW_HEIGHT;
  const footerY = listStartY + rowsBlockHeight + 16;
  const height = footerY + REPORT_FOOTER_HEIGHT;

  return {
    width: REPORT_WIDTH,
    height,
    headerY,
    headerHeight: REPORT_HEADER_HEIGHT,
    summaryY,
    summaryHeight: REPORT_SUMMARY_HEIGHT,
    listHeaderY,
    listStartY,
    rowHeight: REPORT_ROW_HEIGHT,
    footerY,
    footerHeight: REPORT_FOOTER_HEIGHT,
    rowCount: safeCount,
    renderEmptyState,
  };
}

export function buildReportFilename(
  title: string,
  extension: 'png' | 'pdf' | 'csv',
  date: Date = new Date()
): string {
  const slug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'bolao-mega-da-virada';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${slug}-${year}-${month}-${day}.${extension}`;
}

export function formatReportTimestamp(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} às ${hours}:${minutes}`;
}

export interface PdfPageSlice {
  sourceY: number;
  sourceHeight: number;
  imageHeightMm: number;
  pageHeightMm: number;
}

/**
 * Splits a tall mobile-first report into safe PDF pages.
 * Keeps pools up to ~160 people on ONE seamless vertical mobile page
 * (108mm wide × dynamic height) so WhatsApp/phone viewers scroll naturally.
 * When slicing gigantic lists, ensures pageHeightMm >= pageWidthMm so
 * jsPDF never swaps portrait dimensions and clips content horizontally.
 */
export function computePdfPages(
  canvasWidth: number,
  canvasHeight: number,
  pageWidthMm = 108,
  maxPageHeightMm = 1800
): PdfPageSlice[] {
  const totalHeightMm = (canvasHeight / canvasWidth) * pageWidthMm;
  if (totalHeightMm <= maxPageHeightMm) {
    return [
      {
        sourceY: 0,
        sourceHeight: canvasHeight,
        imageHeightMm: totalHeightMm,
        pageHeightMm: Math.max(pageWidthMm, totalHeightMm),
      },
    ];
  }

  const maxSlicePx = Math.floor((maxPageHeightMm / pageWidthMm) * canvasWidth);
  const slices: PdfPageSlice[] = [];
  let cursorY = 0;

  while (cursorY < canvasHeight) {
    const remaining = canvasHeight - cursorY;
    const sourceHeight = Math.min(maxSlicePx, remaining);
    const imageHeightMm = (sourceHeight / canvasWidth) * pageWidthMm;
    slices.push({
      sourceY: cursorY,
      sourceHeight,
      imageHeightMm,
      pageHeightMm: Math.max(pageWidthMm, imageHeightMm),
    });
    cursorY += sourceHeight;
  }

  return slices;
}

export function truncateLabel(text: string, maxChars: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}
