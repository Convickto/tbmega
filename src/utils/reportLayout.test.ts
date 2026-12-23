import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReportFilename,
  computePdfPages,
  computeReportLayout,
  formatReportTimestamp,
  truncateLabel,
} from './reportLayout';

test('computeReportLayout scales height dynamically for participant count', () => {
  const empty = computeReportLayout(0);
  const one = computeReportLayout(1);
  const ten = computeReportLayout(10);

  assert.equal(empty.renderEmptyState, true);
  assert.equal(one.renderEmptyState, false);
  assert.equal(empty.height, one.height);
  assert.equal(ten.height - one.height, 9 * one.rowHeight);
  assert.ok(ten.width === 900);
});

test('buildReportFilename normalizes Portuguese accents and appends ISO date', () => {
  const date = new Date(2026, 11, 22, 14, 5);
  assert.equal(
    buildReportFilename('Bolão Mega da Virada da Empresa!', 'png', date),
    'bolao-mega-da-virada-da-empresa-2026-12-22.png'
  );
  assert.equal(
    buildReportFilename('   ', 'pdf', date),
    'bolao-mega-da-virada-2026-12-22.pdf'
  );
});

test('formatReportTimestamp formats dd/mm/yyyy às hh:mm', () => {
  const date = new Date(2026, 11, 31, 9, 7);
  assert.equal(formatReportTimestamp(date), '31/12/2026 às 09:07');
});

test('computePdfPages keeps typical and 41-person lists single-page and keeps trailing pages unclipped', () => {
  const normal = computePdfPages(900, 1800, 108, 1800);
  assert.equal(normal.length, 1);
  assert.equal(normal[0].sourceY, 0);
  assert.equal(normal[0].sourceHeight, 1800);
  assert.equal(Math.round(normal[0].imageHeightMm), 216);

  const fortyOne = computePdfPages(1800, 8204, 108, 1800);
  assert.equal(fortyOne.length, 1);
  assert.equal(Math.round(fortyOne[0].pageHeightMm), 492);

  const huge = computePdfPages(900, 8000, 108, 420);
  assert.ok(huge.length >= 3);
  const summed = huge.reduce((acc, s) => acc + s.sourceHeight, 0);
  assert.equal(summed, 8000);
  assert.ok(huge.every((s) => s.pageHeightMm >= 108));
});

test('truncateLabel truncates long names safely with ellipsis', () => {
  assert.equal(truncateLabel('Ana Paula', 20), 'Ana Paula');
  assert.equal(truncateLabel('Alexandre de Albuquerque Silveira', 18), 'Alexandre de Albu…');
});
