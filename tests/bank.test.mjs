import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ALL_TM, selectPracticeEntries } from '../src/lib/practice-selection.js';
import {
  meetings,
  allMeetings,
  meetingOptions,
  meetingLabel,
  entries,
  isKanji,
  normalizeReading,
  checkReading,
  meetingEntries,
} from '../src/lib/bank.js';

const root = new URL('../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const source = read('src/data/source-vocabulary.json');
const bank = read('src/data/bank.json');
const manifest = read('public/strokes/manifest.json');

const EXPECTED_TMS = [9, 10, 12, 13, 14];
const EXPECTED_KANJI = [
  '島陸港橋交申神様信調査相',
  '談案内君達星雪降直危険拾',
  '実数現保世組指美向第各加命',
  '可面期団愛府再位改求協得省件',
  '在報優局解示参価打税支基告算',
];
const EXPECTED_SOURCE_COUNTS = [117, 102, 135, 140, 165];
const PII_PATTERNS = [
  'ppt_notes',
  'files_inspected',
  'student',
  'mahasiswa',
  'nim',
];

test('bank enforces exact 5 meetings (9, 10, 12, 13, 14), 65 kanji, 659 occurrences, 646 entries, and zero TM 11 or PII', () => {
  assert.equal(source.length, 65);
  assert.equal(source.reduce((sum, group) => sum + group.w.length, 0), 659);
  assert.equal(bank.sourceCount, 659);
  assert.equal(bank.entries.length, 646);
  assert.equal(entries.length, 646);

  assert.deepEqual(bank.meetings.map(m => m.id), EXPECTED_TMS);
  assert.deepEqual(meetings.map(m => m.id), EXPECTED_TMS);
  assert.deepEqual(bank.meetings.map(m => m.kanji.join('')), EXPECTED_KANJI);
  assert.deepEqual(bank.meetings.map(m => m.sourceCount), EXPECTED_SOURCE_COUNTS);
  assert.equal(allMeetings.id, ALL_TM);
  assert.equal(allMeetings.kanji.length, 65);
  assert.equal(meetingOptions.length, 6);
  assert.equal(meetingLabel(ALL_TM), 'Semua TM');
  for (const tm of EXPECTED_TMS) assert.equal(meetingLabel(tm), `TM ${tm}`);

  // TM 11 and #500-#512 must never appear
  assert.ok(!bank.meetings.some(m => m.id === 11));
  assert.ok(!source.some(g => g.tm === 11));
  assert.ok(!bank.entries.some(e => e.tms.includes(11)));
  for (const num of Array.from({ length: 13 }, (_, i) => `#${500 + i}`)) {
    assert.ok(!JSON.stringify(bank).includes(num), `Unexpected TM 11 marker ${num} in bank.json`);
    assert.ok(!JSON.stringify(source).includes(num), `Unexpected TM 11 marker ${num} in source-vocabulary.json`);
  }

  // Zero PII fields or metadata
  const rawSourceText = readFileSync(new URL('src/data/source-vocabulary.json', root), 'utf8').toLowerCase();
  const rawBankText = readFileSync(new URL('src/data/bank.json', root), 'utf8').toLowerCase();
  for (const marker of PII_PATTERNS) {
    assert.ok(!rawSourceText.includes(`"${marker}"`), `Unexpected PII key ${marker} in source-vocabulary.json`);
    assert.ok(!rawBankText.includes(`"${marker}"`), `Unexpected PII key ${marker} in bank.json`);
  }

  // Every entry comes from source-vocabulary.json, has unique 16-hex ID, non-empty Indonesian & English meanings, and valid furigana
  assert.equal(new Set(bank.entries.map(e => e.id)).size, 646);
  const sourcePairs = new Set(source.flatMap(g => g.w.map(item => `${item.word}\0${item.reading}`)));
  for (const item of bank.entries) {
    assert.match(item.id, /^[0-9a-f]{16}$/);
    assert.ok(sourcePairs.has(`${item.word}\0${item.reading}`), `Foreign entry: ${item.word}`);
    assert.ok(Array.isArray(item.meanings) && item.meanings.length >= 1, `${item.word}: missing Indonesian meanings`);
    assert.ok(item.meanings.every(m => typeof m === 'string' && m.trim().length > 0), `${item.word}: empty meaning string`);
    assert.ok(typeof item.englishMeaning === 'string' && item.englishMeaning.trim().length > 0, `${item.word}: missing English meaning`);
    assert.ok(Array.isArray(item.furigana) && item.furigana.length >= 1, `${item.word}: missing furigana`);
    assert.equal(item.furigana.map(seg => seg.text).join(''), item.word, `${item.word}: furigana round-trip failed`);
    for (const seg of item.furigana) {
      assert.ok(typeof seg.text === 'string' && seg.text.length > 0);
      if ([...seg.text].some(isKanji)) {
        assert.ok(typeof seg.reading === 'string' && seg.reading.length > 0, `${item.word}: missing segment reading for ${seg.text}`);
      }
    }
  }

  // Every source occurrence maps to its exact TM and root and includes non-empty English meanings
  for (const group of source) {
    for (const item of group.w) {
      assert.ok(Array.isArray(item.meanings_en) && item.meanings_en.length >= 1, `${item.word}: missing source meanings_en`);
      assert.ok(item.meanings_en.every(m => typeof m === 'string' && m.trim().length > 0), `${item.word}: empty source meanings_en`);
      const found = bank.entries.find(e => e.word === item.word && e.reading === item.reading);
      assert.ok(found, `Missing entry ${item.word} (${item.reading})`);
      assert.ok(found.tms.includes(group.tm), `${item.word}: missing TM ${group.tm}`);
      assert.ok(found.roots.includes(group.k), `${item.word}: missing root ${group.k}`);
    }
  }
});

test('normalizeReading and checkReading handle spaces, wave dashes, tilde, katakana, NFKC, and multi-reading entries', () => {
  assert.equal(normalizeReading('  はん とう  '), 'はんとう');
  assert.equal(normalizeReading('〜むけ'), 'むけ');
  assert.equal(normalizeReading('～むけ'), 'むけ');
  assert.equal(normalizeReading('~むけ'), 'むけ');
  assert.equal(normalizeReading('ムケ'), 'むけ');
  assert.equal(normalizeReading('muke'), 'muke');

  const muke = entries.find(e => e.word === '〜向け');
  assert.ok(muke);
  assert.equal(checkReading('むけ', muke), true);
  assert.equal(checkReading('ムケ', muke), true);
  assert.equal(checkReading('〜むけ', muke), true);
  assert.equal(checkReading('～むけ', muke), true);
  assert.equal(checkReading('~むけ', muke), true);

  const aiso = entries.find(e => e.word === '愛想');
  assert.ok(aiso);
  assert.equal(checkReading('あいそ', aiso), true);
  assert.equal(checkReading('あいそう', aiso), true);
  assert.equal(checkReading('あいそー', aiso), false);

  const eru = entries.find(e => e.word === '得る');
  assert.ok(eru);
  assert.equal(checkReading('える', eru), true);
  assert.equal(checkReading('うる', eru), true);
  assert.equal(checkReading('とる', eru), false);
});

test('selectPracticeEntries covers reading, writing, and meaning across single TM, single kanji, and ALL_TM', () => {
  for (const mode of ['reading', 'writing', 'meaning']) {
    for (const group of source) {
      const selected = selectPracticeEntries(bank, group.tm, mode, group.k);
      const expectedKeys = new Set(group.w.map(w => `${w.word}\0${w.reading}`));
      assert.equal(selected.length, expectedKeys.size, `${mode} TM ${group.tm} ${group.k}`);
      assert.deepEqual(new Set(selected.map(e => `${e.word}\0${e.reading}`)), expectedKeys);
      assert.deepEqual(
        meetingEntries(group.tm, mode, group.k).map(e => e.id),
        selected.map(e => e.id),
      );
    }

    for (const meeting of bank.meetings) {
      const all = selectPracticeEntries(bank, meeting.id, mode);
      const union = new Set(meeting.kanji.flatMap(k => selectPracticeEntries(bank, meeting.id, mode, k).map(e => e.id)));
      assert.deepEqual(new Set(all.map(e => e.id)), union, `${mode}: all-kanji union for TM ${meeting.id}`);
    }

    const combined = selectPracticeEntries(bank, ALL_TM, mode);
    assert.equal(combined.length, 646, `${mode}: ALL_TM returns 646 unique entries`);
    assert.equal(new Set(combined.map(e => e.id)).size, 646);
    assert.deepEqual(new Set(combined.flatMap(e => e.tms)), new Set(EXPECTED_TMS));
  }

  // Reject unknown TM, TM 11, foreign root, and non-root substring matches
  assert.deepEqual(selectPracticeEntries(bank, 11, 'reading'), []);
  assert.deepEqual(selectPracticeEntries(bank, 99, 'meaning'), []);
  assert.deepEqual(selectPracticeEntries(bank, 9, 'writing', '星'), []);
  assert.deepEqual(selectPracticeEntries(bank, ALL_TM, 'meaning', '漢'), []);

  // Verify group membership uses entry.roots, never substring matching in entry.word
  const nonRootExamples = bank.meetings.flatMap(m =>
    m.kanji.flatMap(k =>
      bank.entries
        .filter(e => e.tms.includes(m.id) && e.word.includes(k) && !e.roots.includes(k))
        .map(e => ({ tm: m.id, k, entry: e }))
    )
  );
  assert.ok(nonRootExamples.length > 0, 'Expected at least one word containing a TM kanji outside its roots');
  for (const { tm, k, entry } of nonRootExamples.slice(0, 10)) {
    assert.ok(!selectPracticeEntries(bank, tm, 'writing', k).some(e => e.id === entry.id));
  }
});

test('all 437 writing characters have valid stroke JSONs, manifest entries, license, and 6 SFX MP3s exist', () => {
  const chars = new Set(bank.entries.flatMap(item => [...item.word].filter(isKanji)));
  assert.equal(chars.size, 437);
  assert.equal(Object.keys(manifest.characters).length, 437);
  assert.equal(manifest.license, 'CC BY-SA 3.0');
  assert.ok(existsSync(new URL('public/KANJIVG-LICENSE.txt', root)));

  for (const character of chars) {
    const filename = `public/strokes/${character.codePointAt(0).toString(16).padStart(5, '0')}.json`;
    assert.ok(existsSync(new URL(filename, root)), `Missing stroke asset for ${character}`);
    const asset = read(filename);
    assert.equal(asset.character, character);
    assert.deepEqual(asset.viewBox, [0, 0, 109, 109]);
    assert.equal(asset.paths.length, manifest.characters[character]);
    assert.ok(asset.paths.length > 0);
    assert.ok(asset.paths.every(path => typeof path === 'string' && path.startsWith('M')));
  }

  for (const sfx of ['right.mp3', 'wrong.mp3', 'reveal.mp3', 'replay.mp3', 'skip.mp3', 'finish.mp3']) {
    assert.ok(existsSync(new URL(`public/sfx/${sfx}`, root)), `Missing SFX file ${sfx}`);
  }
});
