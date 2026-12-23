import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvContent,
  buildWhatsAppSummary,
  calculatePoolSummary,
  filterAndSortParticipants,
  findDuplicateName,
  formatBRL,
  formatQuotaInput,
  parseBRLInput,
  parseBulkNames,
} from './poolMath';
import type { Participant, PoolConfig } from '../types/pool';

const sampleParticipants: Participant[] = [
  { id: '1', name: 'Ana Paula', shares: 1, status: 'paid', createdAt: 1 },
  { id: '2', name: 'João Silva', shares: 2, status: 'pending', createdAt: 2 },
  { id: '3', name: 'Carla Dias', shares: 1, status: 'paid', createdAt: 3 },
];

test('parseBRLInput handles flexible Brazilian and international formats', () => {
  assert.equal(parseBRLInput('25'), 25);
  assert.equal(parseBRLInput('25,5'), 25.5);
  assert.equal(parseBRLInput('25,50'), 25.5);
  assert.equal(parseBRLInput('25.50'), 25.5);
  assert.equal(parseBRLInput('R$ 20,00'), 20);
  assert.equal(parseBRLInput('1.250,75'), 1250.75);
  assert.equal(parseBRLInput('1,250.75'), 1250.75);
  assert.equal(parseBRLInput('1.000'), 1000);
  assert.equal(parseBRLInput(''), null);
  assert.equal(parseBRLInput('0'), null);
  assert.equal(parseBRLInput('-15'), null);
  assert.equal(parseBRLInput('abc'), null);
});

test('formatBRL and formatQuotaInput produce clean pt-BR strings', () => {
  assert.equal(formatBRL(25), 'R$ 25,00');
  assert.equal(formatBRL(1250.5), 'R$ 1.250,50');
  assert.equal(formatQuotaInput(25.5), '25,50');
});

test('calculatePoolSummary computes shares, amounts, and progress accurately', () => {
  const summary = calculatePoolSummary(sampleParticipants, 20);
  assert.equal(summary.participantCount, 3);
  assert.equal(summary.paidCount, 2);
  assert.equal(summary.pendingCount, 1);
  assert.equal(summary.totalShares, 4);
  assert.equal(summary.paidShares, 2);
  assert.equal(summary.pendingShares, 2);
  assert.equal(summary.paidAmount, 40);
  assert.equal(summary.pendingAmount, 40);
  assert.equal(summary.totalAmount, 80);
  assert.equal(summary.progressPercent, 50);
  assert.equal(summary.allPaid, false);

  const emptySummary = calculatePoolSummary([], 20);
  assert.equal(emptySummary.allPaid, false);
  assert.equal(emptySummary.progressPercent, 0);
  assert.equal(emptySummary.totalAmount, 0);

  const allPaidSummary = calculatePoolSummary(
    sampleParticipants.map((p) => ({ ...p, status: 'paid' as const })),
    15.5
  );
  assert.equal(allPaidSummary.allPaid, true);
  assert.equal(allPaidSummary.paidAmount, 62);
  assert.equal(allPaidSummary.progressPercent, 100);
});

test('filterAndSortParticipants supports accent-insensitive search and sorting', () => {
  const bySearch = filterAndSortParticipants(sampleParticipants, 'all', 'joao', 'order');
  assert.deepEqual(bySearch.map((p) => p.id), ['2']);

  const pendingOnly = filterAndSortParticipants(sampleParticipants, 'pending', '', 'order');
  assert.deepEqual(pendingOnly.map((p) => p.id), ['2']);

  const paidOnly = filterAndSortParticipants(sampleParticipants, 'paid', '', 'order');
  assert.deepEqual(paidOnly.map((p) => p.id), ['1', '3']);

  const pendingFirst = filterAndSortParticipants(sampleParticipants, 'all', '', 'pending-first');
  assert.equal(pendingFirst[0].id, '2');

  const alphabetical = filterAndSortParticipants(sampleParticipants, 'all', '', 'name');
  assert.deepEqual(alphabetical.map((p) => p.name), ['Ana Paula', 'Carla Dias', 'João Silva']);
});

test('findDuplicateName catches case and accent insensitive duplicates', () => {
  assert.ok(findDuplicateName(sampleParticipants, 'joao silva'));
  assert.ok(findDuplicateName(sampleParticipants, '  ANA   PAULA '));
  assert.equal(findDuplicateName(sampleParticipants, 'João Silva', '2'), undefined);
  assert.equal(findDuplicateName(sampleParticipants, 'Maria Souza'), undefined);
});

test('parseBulkNames cleans numbered, bulleted, and WhatsApp pasted lines', () => {
  const input = `
    1. Maria Souza
    2) Pedro Henrique
    - Lucas Lima
    • Fernanda Rocha
    [x] Beatriz Alves
    ✅ Gabriel Costa

    a
  `;
  assert.deepEqual(parseBulkNames(input), [
    'Maria Souza',
    'Pedro Henrique',
    'Lucas Lima',
    'Fernanda Rocha',
    'Beatriz Alves',
    'Gabriel Costa',
  ]);
});

test('buildWhatsAppSummary and buildCsvContent include accurate totals', () => {
  const config: PoolConfig = {
    title: 'Bolão Mega da Virada 2026',
    drawYear: '2026',
    quotaValue: 25,
  };

  const whatsapp = buildWhatsAppSummary(config, sampleParticipants);
  assert.match(whatsapp, /Bolão Mega da Virada 2026/);
  assert.match(whatsapp, /Arrecadado: R\$ 50,00/);
  assert.match(whatsapp, /Falta receber: R\$ 50,00/);
  assert.match(whatsapp, /João Silva \(2 cotas\): R\$ 50,00/);

  const csv = buildCsvContent(config, sampleParticipants);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv, /"Ana Paula";"1";"25,00";"25,00";"PAGO"/);
  assert.match(csv, /"João Silva";"2";"25,00";"50,00";"PENDENTE"/);
  assert.match(csv, /"TOTAL ARRECADADO \(PAGO\)";"2";"";"50,00";"2 pagantes"/);
});
