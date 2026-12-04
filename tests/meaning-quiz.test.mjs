import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  formatMeaningLabel,
  extractMeaningTokens,
  stemIndonesian,
  hasMeaningCollision,
  buildMeaningQuestion,
} from '../src/lib/meaning-quiz.js';

const root = new URL('../', import.meta.url);
const bank = JSON.parse(readFileSync(new URL('src/data/bank.json', root), 'utf8'));

test('formatMeaningLabel formats concise Indonesian labels and respects maxGlosses', () => {
  assert.equal(
    formatMeaningLabel({ meanings: ['mendaftar', 'mengajukan', 'meminta', 'melamar'] }),
    'mendaftar; mengajukan; meminta',
  );
  assert.equal(
    formatMeaningLabel({ meanings: ['mendaftar', 'Mendaftar', 'mengajukan', 'meminta'] }),
    'mendaftar; mengajukan; meminta',
  );
  assert.equal(
    formatMeaningLabel({ meanings: ['satu', 'dua', 'tiga'] }, 2),
    'satu; dua',
  );
  assert.equal(formatMeaningLabel({ meanings: ['semenanjung'] }), 'semenanjung');
});

test('stemIndonesian strips longest prefixes (meng/meny/mem/men/peng/peny/pem/pen) before me/pe and suffixes safely', () => {
  // Longest-prefix-first prevents leaving stray nasal fragments (ng/ny/m/n)
  assert.equal(stemIndonesian('mengirim'), 'irim');
  assert.equal(stemIndonesian('pengirim'), 'irim');
  assert.equal(stemIndonesian('menyapa'), 'apa');
  assert.equal(stemIndonesian('penyakit'), 'akit');
  assert.equal(stemIndonesian('membaca'), 'baca');
  assert.equal(stemIndonesian('pembaca'), 'baca');
  assert.equal(stemIndonesian('mendaftar'), 'daftar');
  assert.equal(stemIndonesian('pendaftar'), 'daftar');
  assert.equal(stemIndonesian('melawan'), 'lawan');
  assert.equal(stemIndonesian('pelajar'), 'lajar');
  assert.equal(stemIndonesian('berjalan'), 'jalan');
  assert.equal(stemIndonesian('terbuka'), 'buka');

  // Suffixes stripped only when base length >= 4
  assert.equal(stemIndonesian('makanan'), 'makan');
  assert.equal(stemIndonesian('tulisan'), 'tulis');
  assert.equal(stemIndonesian('bukunya'), 'buku');
  assert.equal(stemIndonesian('laporkan'), 'lapor');
  assert.equal(stemIndonesian('hadiri'), 'hadir');
  assert.equal(stemIndonesian('akan'), 'akan');
  assert.equal(stemIndonesian('sini'), 'sini');
});

test('extractMeaningTokens normalizes, filters stopwords, and tokenizes parenthetical glosses', () => {
  const tokens = extractMeaningTokens('efek Urashima (dilatasi waktu) dan hal lainnya');
  assert.ok(tokens.includes('efek'));
  assert.ok(tokens.includes('urashima'));
  assert.ok(tokens.includes('dilatasi'));
  assert.ok(tokens.includes('waktu'));
  assert.ok(!tokens.includes('dan'));
  assert.ok(!tokens.includes('hal'));
});

test('hasMeaningCollision detects identical words, identical labels, and overlapping Indonesian roots', () => {
  const kami = bank.entries.find(e => e.word === '神');
  const kamisama = bank.entries.find(e => e.word === '神様');
  const nokyo = bank.entries.find(e => e.word === '農協');
  const nokyoFull = bank.entries.find(e => e.word === '農業協同組合');
  const keisan = bank.entries.find(e => e.word === '計算');
  const sanshutsu = bank.entries.find(e => e.word === '算出');
  const island = bank.entries.find(e => e.word === '半島');

  assert.equal(hasMeaningCollision(kami, kami), true);
  assert.equal(hasMeaningCollision(kami, kamisama), true);
  assert.equal(hasMeaningCollision(nokyo, nokyoFull), true);
  assert.equal(hasMeaningCollision(keisan, sanshutsu), true);
  assert.equal(hasMeaningCollision({ word: 'A', meanings: ['Pajak Penghasilan'] }, { word: 'B', meanings: ['pajak penghasilan'] }), true);
  assert.equal(hasMeaningCollision(kami, island), false);
});

test('buildMeaningQuestion generates 4 unique collision-free options across all 646 entries', () => {
  const entryById = new Map(bank.entries.map(e => [e.id, e]));

  for (const target of bank.entries) {
    const question = buildMeaningQuestion(target, bank.entries);
    assert.equal(question.entry.id, target.id);
    assert.equal(question.options.length, 4, `${target.word}: expected 4 options`);
    assert.ok(question.correctIndex >= 0 && question.correctIndex < 4, `${target.word}: invalid correctIndex`);

    const correctOptions = question.options.filter(o => o.isCorrect);
    assert.equal(correctOptions.length, 1, `${target.word}: expected exactly 1 correct option`);
    assert.equal(question.options[question.correctIndex].isCorrect, true, `${target.word}: correctIndex mismatch`);

    const labels = question.options.map(o => o.label.trim().toLowerCase());
    assert.equal(new Set(labels).size, 4, `${target.word}: duplicate option labels: ${labels.join(' | ')}`);
    const ids = question.options.map(o => o.id);
    assert.equal(new Set(ids).size, 4, `${target.word}: duplicate option IDs`);

    const distractors = question.options
      .filter(o => !o.isCorrect)
      .map(o => entryById.get(o.id));
    assert.ok(distractors.every(Boolean), `${target.word}: distractor id must exist in bank`);

    // Zero target-to-distractor collisions
    for (const d of distractors) {
      assert.equal(
        hasMeaningCollision(target, d),
        false,
        `${target.word} (${formatMeaningLabel(target)}) collided with distractor ${d.word} (${formatMeaningLabel(d)})`,
      );
    }

    // Zero distractor-to-distractor collisions
    for (let i = 0; i < distractors.length; i++) {
      for (let j = i + 1; j < distractors.length; j++) {
        assert.equal(
          hasMeaningCollision(distractors[i], distractors[j]),
          false,
          `${target.word}: distractors ${distractors[i].word} and ${distractors[j].word} collided`,
        );
      }
    }
  }
});

test('buildMeaningQuestion handles synthetic small and colliding pools gracefully without crashing', () => {
  const smallPool = [
    { id: '1', word: '計算', tms: [14], meanings: ['perhitungan', 'menghitung'] },
    { id: '2', word: '算出', tms: [14], meanings: ['penghitungan', 'kalkulasi'] },
    { id: '3', word: '予算', tms: [14], meanings: ['anggaran belanja'] },
    { id: '4', word: '加算', tms: [12], meanings: ['penjumlahan', 'penghitungan tambah'] },
  ];
  const question = buildMeaningQuestion(smallPool[0], smallPool, () => 0);
  assert.equal(question.options.length, 4);
  assert.equal(question.options.filter(o => o.isCorrect).length, 1);
  assert.equal(question.options[question.correctIndex].isCorrect, true);
  assert.equal(new Set(question.options.map(o => o.label.toLowerCase())).size, 4);
});
