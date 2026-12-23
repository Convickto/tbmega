import { jsPDF } from 'jspdf';
import type { Participant, PoolConfig } from '../types/pool';
import { calculatePoolSummary, formatBRL } from './poolMath';
import {
  buildReportFilename,
  computePdfPages,
  computeReportLayout,
  formatReportTimestamp,
  REPORT_MAX_CANVAS_HEIGHT,
  REPORT_PADDING,
  truncateLabel,
} from './reportLayout';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCheckIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy + 0.5);
  ctx.lineTo(cx - 2, cy + 6);
  ctx.lineTo(cx + 8, cy - 5.5);
  ctx.stroke();
  ctx.restore();
}

function drawClockIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 4.5);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + 3.8, cy + 2);
  ctx.stroke();
  ctx.restore();
}

function getPreferredScale(logicalHeight: number): number {
  const maxByHeight = REPORT_MAX_CANVAS_HEIGHT / logicalHeight;
  return Math.max(1, Math.min(2, maxByHeight));
}

function fitTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let len = text.length;
  while (len > 2) {
    const candidate = `${text.slice(0, len - 1).trimEnd()}…`;
    if (ctx.measureText(candidate).width <= maxWidth) return candidate;
    len -= 1;
  }
  return text.slice(0, 1);
}

/**
 * Renders a crisp, high-legibility mobile-first vertical report canvas
 * containing the Mega da Virada header, people count, total collected,
 * progress bar, and the full participant checklist with payment status.
 */
export async function renderReportCanvas(
  config: PoolConfig,
  participants: Participant[]
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts if font readiness check fails
    }
  }

  const summary = calculatePoolSummary(participants, config.quotaValue);
  const layout = computeReportLayout(participants.length);
  const scale = getPreferredScale(layout.height);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(layout.width * scale);
  canvas.height = Math.round(layout.height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível criar a imagem no navegador.');
  }

  ctx.scale(scale, scale);

  const W = layout.width;
  const PAD = REPORT_PADDING;
  const CONTENT_W = W - PAD * 2;
  const displayFont = '"Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';
  const bodyFont = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';

  // Background canvas
  ctx.fillStyle = '#f4f7f5';
  ctx.fillRect(0, 0, W, layout.height);

  // Header band (deep Mega da Virada emerald with tasteful golden spheres)
  const headerGrad = ctx.createLinearGradient(0, 0, W, layout.headerHeight);
  headerGrad.addColorStop(0, '#033b2b');
  headerGrad.addColorStop(0.65, '#044f39');
  headerGrad.addColorStop(1, '#06664a');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, layout.headerHeight);

  // Subtle decorative golden Virada spheres on right side (zero text overlap)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, layout.headerHeight);
  ctx.clip();
  const spheres = [
    { x: W - 46, y: 54, r: 44, alpha: 0.24 },
    { x: W - 122, y: 158, r: 28, alpha: 0.18 },
    { x: W - 36, y: 184, r: 18, alpha: 0.2 },
    { x: W - 166, y: 58, r: 12, alpha: 0.28 },
    { x: W - 102, y: 98, r: 8, alpha: 0.25 },
  ];
  for (const s of spheres) {
    const g = ctx.createRadialGradient(s.x - s.r * 0.3, s.y - s.r * 0.3, 2, s.x, s.y, s.r);
    g.addColorStop(0, `rgba(253, 224, 71, ${s.alpha + 0.12})`);
    g.addColorStop(1, `rgba(217, 119, 6, ${s.alpha * 0.35})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Golden accent hairline under header
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, layout.headerHeight - 5, W, 5);

  // Header metadata kicker
  ctx.textBaseline = 'top';
  ctx.font = `600 20px ${bodyFont}`;
  ctx.fillStyle = '#f5d87e';
  ctx.fillText(`Sorteio de 31 de dezembro  ·  Edição ${config.drawYear}`, PAD, 42);

  // Pool title (auto-shrinks gracefully before truncating)
  let titleSize = 42;
  const titleMaxW = CONTENT_W - 24;
  ctx.font = `700 ${titleSize}px ${displayFont}`;
  while (titleSize > 30 && ctx.measureText(config.title).width > titleMaxW) {
    titleSize -= 2;
    ctx.font = `700 ${titleSize}px ${displayFont}`;
  }
  ctx.fillStyle = '#ffffff';
  const safeTitle = fitTextToWidth(ctx, config.title, titleMaxW);
  ctx.fillText(safeTitle, PAD, 84 + Math.round((42 - titleSize) * 0.4));

  // Subtitle with quota value and timestamp
  ctx.font = `500 21px ${bodyFont}`;
  ctx.fillStyle = '#d1fae5';
  ctx.fillText(
    `Valor da cota: ${formatBRL(config.quotaValue)}  ·  Atualizado em ${formatReportTimestamp()}`,
    PAD,
    158
  );

  // Summary block
  const sumTop = layout.summaryY + 32;
  const cardGap = 20;
  const cardW = (CONTENT_W - cardGap) / 2;
  const cardH = 104;

  // Card 1: Total arrecadado (Pago)
  drawRoundedRect(ctx, PAD, sumTop, cardW, cardH, 16);
  ctx.fillStyle = '#ecfdf5';
  ctx.fill();
  ctx.strokeStyle = '#a7d7c5';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = `700 18px ${bodyFont}`;
  ctx.fillStyle = '#065f46';
  ctx.fillText('Total arrecadado (Pago)', PAD + 22, sumTop + 18);

  ctx.font = `700 36px ${displayFont}`;
  ctx.fillStyle = '#064e3b';
  ctx.fillText(formatBRL(summary.paidAmount), PAD + 22, sumTop + 46);

  // Card 2: Falta receber (Pendente)
  const card2X = PAD + cardW + cardGap;
  drawRoundedRect(ctx, card2X, sumTop, cardW, cardH, 16);
  ctx.fillStyle = '#fffbeb';
  ctx.fill();
  ctx.strokeStyle = '#f0cf88';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = `700 18px ${bodyFont}`;
  ctx.fillStyle = '#92400e';
  ctx.fillText('Falta receber (Pendente)', card2X + 22, sumTop + 18);

  ctx.font = `700 36px ${displayFont}`;
  ctx.fillStyle = '#78350f';
  ctx.fillText(formatBRL(summary.pendingAmount), card2X + 22, sumTop + 46);

  // Row 2 of summary: People count + Progress bar
  const row2Y = sumTop + cardH + 18;
  const row2H = 132;
  drawRoundedRect(ctx, PAD, row2Y, CONTENT_W, row2H, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cfd9d2';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Left stats
  ctx.font = `700 22px ${bodyFont}`;
  ctx.fillStyle = '#0d2419';
  const peopleLabel = `${summary.participantCount} ${
    summary.participantCount === 1 ? 'participante' : 'participantes'
  }  ·  ${summary.totalShares} ${summary.totalShares === 1 ? 'cota' : 'cotas'}`;
  ctx.fillText(peopleLabel, PAD + 24, row2Y + 22);

  ctx.font = `600 19px ${bodyFont}`;
  ctx.fillStyle = '#3e594c';
  ctx.fillText(
    `${summary.paidCount} ${summary.paidCount === 1 ? 'pago' : 'pagos'}  ·  ${summary.pendingCount} ${
      summary.pendingCount === 1 ? 'pendente' : 'pendentes'
    }  ·  Previsão total: ${formatBRL(summary.totalAmount)}`,
    PAD + 24,
    row2Y + 56
  );

  // Progress bar
  const barX = PAD + 24;
  const barY = row2Y + 95;
  const barW = CONTENT_W - 122;
  const barH = 14;
  drawRoundedRect(ctx, barX, barY, barW, barH, 7);
  ctx.fillStyle = '#e3eae5';
  ctx.fill();

  if (summary.progressPercent > 0) {
    drawRoundedRect(
      ctx,
      barX,
      barY,
      Math.max(14, (barW * summary.progressPercent) / 100),
      barH,
      7
    );
    ctx.fillStyle = '#059669';
    ctx.fill();
  }

  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = `700 22px ${displayFont}`;
  ctx.fillStyle = '#065f46';
  ctx.fillText(`${summary.progressPercent}%`, PAD + CONTENT_W - 24, barY + barH / 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // List header container
  const listHeaderY = layout.listHeaderY;
  const listTotalHeight = layout.footerY - listHeaderY - 16;

  // Clip everything inside the rounded list card so alternating row fills never square off corners
  ctx.save();
  drawRoundedRect(ctx, PAD, listHeaderY, CONTENT_W, listTotalHeight, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();

  // Header strip inside list container
  ctx.fillStyle = '#edf3ef';
  ctx.fillRect(PAD, listHeaderY, CONTENT_W, layout.listStartY - listHeaderY);

  ctx.fillStyle = '#d4ddd7';
  ctx.fillRect(PAD, layout.listStartY - 1, CONTENT_W, 1.5);

  ctx.font = `700 18px ${bodyFont}`;
  ctx.fillStyle = '#244234';
  ctx.fillText('#', PAD + 22, listHeaderY + 22);
  ctx.fillText('Participante', PAD + 74, listHeaderY + 22);
  ctx.textAlign = 'right';
  ctx.fillText('Valor', PAD + CONTENT_W - 216, listHeaderY + 22);
  ctx.textAlign = 'center';
  ctx.fillText('Status', PAD + CONTENT_W - 106, listHeaderY + 22);
  ctx.textAlign = 'left';

  // Participant rows
  if (layout.renderEmptyState) {
    ctx.textAlign = 'center';
    ctx.font = `600 22px ${bodyFont}`;
    ctx.fillStyle = '#557063';
    ctx.fillText(
      'Nenhum participante cadastrado ainda.',
      W / 2,
      layout.listStartY + 28
    );
    ctx.textAlign = 'left';
  } else {
    participants.forEach((person, index) => {
      const rowY = layout.listStartY + index * layout.rowHeight;
      const isPaid = person.status === 'paid';
      const amount = person.shares * config.quotaValue;

      if (index % 2 === 1) {
        ctx.fillStyle = isPaid ? '#f6fcf9' : '#fbfcfb';
        ctx.fillRect(PAD, rowY, CONTENT_W, layout.rowHeight);
      } else if (isPaid) {
        ctx.fillStyle = '#f9fdfb';
        ctx.fillRect(PAD, rowY, CONTENT_W, layout.rowHeight);
      }

      if (index < participants.length - 1) {
        ctx.fillStyle = '#e3ebe6';
        ctx.fillRect(PAD + 18, rowY + layout.rowHeight - 1, CONTENT_W - 36, 1);
      }

      // Row number
      ctx.font = `600 20px ${bodyFont}`;
      ctx.fillStyle = '#597367';
      ctx.fillText(String(index + 1), PAD + 22, rowY + 30);

      // Participant name + shares note
      ctx.font = `700 24px ${bodyFont}`;
      ctx.fillStyle = '#0d2419';
      const nameMaxW = CONTENT_W - 375;
      const displayName = fitTextToWidth(ctx, truncateLabel(person.name, 42), nameMaxW);
      if (person.shares > 1) {
        ctx.fillText(displayName, PAD + 74, rowY + 18);
        ctx.font = `500 17px ${bodyFont}`;
        ctx.fillStyle = '#4c675a';
        ctx.fillText(`${person.shares} cotas × ${formatBRL(config.quotaValue)}`, PAD + 74, rowY + 48);
      } else {
        ctx.fillText(displayName, PAD + 74, rowY + 28);
      }

      // Amount
      ctx.textAlign = 'right';
      ctx.font = `700 22px ${bodyFont}`;
      ctx.fillStyle = '#0d2419';
      ctx.fillText(formatBRL(amount), PAD + CONTENT_W - 216, rowY + 29);
      ctx.textAlign = 'left';

      // Status badge (paired icon + text — colorblind accessible)
      const badgeW = 166;
      const badgeH = 44;
      const badgeX = PAD + CONTENT_W - 189;
      const badgeY = rowY + (layout.rowHeight - badgeH) / 2;
      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 10);

      if (isPaid) {
        ctx.fillStyle = '#047857';
        ctx.fill();
        drawCheckIcon(ctx, badgeX + 34, badgeY + badgeH / 2, '#ffffff');
        ctx.font = `700 19px ${bodyFont}`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText('PAGO', badgeX + 54, badgeY + 13);
      } else {
        ctx.fillStyle = '#fffbeb';
        ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;
        ctx.stroke();
        drawClockIcon(ctx, badgeX + 26, badgeY + badgeH / 2, '#92400e');
        ctx.font = `700 18px ${bodyFont}`;
        ctx.fillStyle = '#92400e';
        ctx.fillText('PENDENTE', badgeX + 44, badgeY + 13);
      }
    });
  }

  ctx.restore();

  // Stroke rounded list container border cleanly on top
  drawRoundedRect(ctx, PAD, listHeaderY, CONTENT_W, listTotalHeight, 16);
  ctx.strokeStyle = '#cfd9d2';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Footer
  ctx.textAlign = 'center';
  if (summary.allPaid) {
    ctx.font = `700 21px ${bodyFont}`;
    ctx.fillStyle = '#065f46';
    ctx.fillText(
      `Tudo pago! Bolão 100% fechado (${formatBRL(summary.paidAmount)}). Boa sorte!`,
      W / 2,
      layout.footerY + 18
    );
  } else {
    ctx.font = `600 19px ${bodyFont}`;
    ctx.fillStyle = '#476355';
    ctx.fillText(
      `Resumo do Bolão · ${summary.paidCount} de ${summary.participantCount} já pagaram`,
      W / 2,
      layout.footerY + 18
    );
  }
  ctx.font = `500 17px ${bodyFont}`;
  ctx.fillStyle = '#6c8478';
  ctx.fillText(
    `Gerado em ${formatReportTimestamp()}`,
    W / 2,
    layout.footerY + 48
  );
  ctx.textAlign = 'left';

  return canvas;
}

export async function generateReportDataUrl(
  config: PoolConfig,
  participants: Participant[]
): Promise<string> {
  const canvas = await renderReportCanvas(config, participants);
  return canvas.toDataURL('image/png');
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates a mobile-first vertical PDF (108mm wide, tall seamless ratio)
 * as a File object ready for download or native Web Share API attachment.
 */
export async function generateReportPdfFile(
  config: PoolConfig,
  participants: Participant[]
): Promise<File> {
  const canvas = await renderReportCanvas(config, participants);
  const pageWidthMm = 108;
  const slices = computePdfPages(canvas.width, canvas.height, pageWidthMm, 1800);

  const firstSlice = slices[0];
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pageWidthMm, firstSlice.pageHeightMm],
    compress: true,
  });

  slices.forEach((slice, index) => {
    if (index > 0) {
      pdf.addPage([pageWidthMm, slice.pageHeightMm], 'portrait');
    }

    if (slices.length === 1) {
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 0, 0, pageWidthMm, slice.imageHeightMm, undefined, 'FAST');
    } else {
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = slice.sourceHeight;
      const sliceCtx = sliceCanvas.getContext('2d');
      if (sliceCtx) {
        sliceCtx.fillStyle = '#f4f7f5';
        sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        sliceCtx.drawImage(
          canvas,
          0,
          slice.sourceY,
          canvas.width,
          slice.sourceHeight,
          0,
          0,
          canvas.width,
          slice.sourceHeight
        );
        const sliceData = sliceCanvas.toDataURL('image/png');
        pdf.addImage(sliceData, 'PNG', 0, 0, pageWidthMm, slice.imageHeightMm, undefined, 'FAST');
      }
    }
  });

  const filename = buildReportFilename(config.title, 'pdf');
  const blob = pdf.output('blob');
  return new File([blob], filename, { type: 'application/pdf' });
}

/**
 * Generates and downloads the mobile-first vertical PDF.
 */
export async function downloadReportPdf(
  config: PoolConfig,
  participants: Participant[]
): Promise<File> {
  const file = await generateReportPdfFile(config, participants);
  triggerBlobDownload(file, file.name);
  return file;
}

export type SharePdfResult =
  | { status: 'shared'; file: File }
  | { status: 'cancelled'; file: File }
  | { status: 'fallback'; file: File };

/**
 * Shares the generated PDF directly via the user's native share sheet
 * (WhatsApp, Telegram, E-mail, Drive, etc.) when supported by the browser.
 * Falls back cleanly by downloading the PDF so the user can attach it manually.
 */
export async function shareReportPdf(
  config: PoolConfig,
  participants: Participant[],
  shareText: string
): Promise<SharePdfResult> {
  const file = await generateReportPdfFile(config, participants);

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: config.title,
        text: shareText,
        files: [file],
      });
      return { status: 'shared', file };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { status: 'cancelled', file };
      }
      // Permission denied or iframe restriction — fall through to fallback modal + download
    }
  }

  triggerBlobDownload(file, file.name);
  return { status: 'fallback', file };
}
