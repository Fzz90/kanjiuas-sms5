import { toHiragana } from 'wanakana';
import bank from '../data/bank.json' with { type: 'json' };
import { ALL_TM, selectPracticeEntries } from './practice-selection.js';
import { assetUrl } from './assets.js';

export const meetings = bank.meetings;
export { ALL_TM };
export const allMeetings = {
  id: ALL_TM,
  kanji: Array.from(new Set(meetings.reduce((list, meeting) => list.concat(meeting.kanji), []))),
};
export const meetingOptions = [allMeetings, ...meetings];
export const meetingLabel = tm => (tm === ALL_TM ? 'Semua TM' : `TM ${tm}`);
export const entries = bank.entries;
// Explicit CJK Unified Ideographs + Extension A + Compatibility ranges (safe on legacy Chrome < 64 & Safari < 11.1 without \p{} escapes).
export const isKanji = char => /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF々]/.test(char);
export const normalizeReading = value => {
  const normalized = typeof value.normalize === 'function' ? value.normalize('NFKC') : value;
  return toHiragana(normalized.trim(), { passRomaji: true }).replace(/[\s\u301C\uFF5E~]/g, '');
};
export const checkReading = (value, item) => item.acceptedReadings.some(reading => normalizeReading(value) === normalizeReading(reading));

export function meetingEntries(tm, mode, root = null) {
  return selectPracticeEntries({ meetings, entries }, tm, mode, root);
}

export function shuffle(items) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

const cache = new Map();
export function loadCharacter(character) {
  if (!cache.has(character)) {
    const hex = character.codePointAt(0).toString(16);
    const padded = hex.length >= 5 ? hex : '00000'.slice(hex.length) + hex;
    const promise = fetch(assetUrl(`strokes/${padded}.json`))
      .then(response => {
        if (!response.ok) throw new Error('Asset stroke gagal dimuat');
        return response.json();
      })
      .then(asset => {
        const reference = asset.paths.map(d => {
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', d);
          const length = path.getTotalLength();
          return Array.from({ length: 48 }, (_, i) => {
            const p = path.getPointAtLength(length * i / 47);
            return { x: p.x / 109, y: p.y / 109 };
          });
        });
        return { ...asset, reference };
      })
      .catch(error => { cache.delete(character); throw error; });
    cache.set(character, promise);
  }
  return cache.get(character);
}
