const STOPWORDS = new Set([
  'yang', 'dan', 'atau', 'di', 'ke', 'dari', 'untuk', 'dengan', 'pada', 'dalam',
  'sebagai', 'secara', 'seseorang', 'sesuatu', 'hal', 'tidak', 'tak', 'kurang',
  'sangat', 'lebih', 'paling', 'ada', 'satu', 'dua', 'dll',
]);

const PREFIXES = [
  'meng', 'meny', 'peng', 'peny',
  'mem', 'men', 'pem', 'pen', 'ber', 'per', 'ter',
  'me', 'pe', 'ke', 'di', 'se',
];

const SUFFIXES = ['kan', 'nya', 'an', 'i'];

export function formatMeaningLabel(entry, maxGlosses = 3) {
  const limit = Math.max(1, maxGlosses);
  const rawList = Array.isArray(entry?.meanings) ? entry.meanings : [];
  const seenExact = new Set();
  const deduped = [];

  for (const item of rawList) {
    const clean = String(item || '').trim().replace(/\s+/g, ' ');
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seenExact.has(key)) continue;
    seenExact.add(key);
    deduped.push(clean);
  }

  if (deduped.length > limit) {
    const seenCore = new Set();
    const compact = [];
    for (const item of deduped) {
      const core = item.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase() || item.toLowerCase();
      if (seenCore.has(core)) continue;
      seenCore.add(core);
      compact.push(item);
    }
    if (compact.length) return compact.slice(0, limit).join('; ');
  }

  if (deduped.length) return deduped.slice(0, limit).join('; ');
  return String(entry?.englishMeaning || entry?.word || '').trim();
}

export function stemIndonesian(token) {
  let word = String(token || '').toLowerCase().trim();
  if (!word) return '';

  for (const prefix of PREFIXES) {
    if (word.startsWith(prefix) && word.length - prefix.length >= 3) {
      word = word.slice(prefix.length);
      break;
    }
  }

  for (const suffix of SUFFIXES) {
    if (word.endsWith(suffix) && word.length - suffix.length >= 4) {
      word = word.slice(0, -suffix.length);
      break;
    }
  }

  return word;
}

export function extractMeaningTokens(text) {
  // Explicit Latin + Latin Extended letter class (safe on legacy Chrome < 64 & Safari < 11.1 without \p{} escapes).
  const rawTokens = String(text || '').toLowerCase().split(/[^a-z\u00C0-\u024F]+/).filter(Boolean);
  const tokens = new Set();

  for (const raw of rawTokens) {
    if (raw.length < 2 || STOPWORDS.has(raw)) continue;
    tokens.add(raw);
    const stemmed = stemIndonesian(raw);
    if (stemmed && stemmed.length >= 2 && !STOPWORDS.has(stemmed)) {
      tokens.add(stemmed);
    }
  }

  return [...tokens];
}

export function hasMeaningCollision(aEntry, bEntry) {
  if (!aEntry || !bEntry) return false;
  if (aEntry.word === bEntry.word) return true;

  const labelA = formatMeaningLabel(aEntry).trim().toLowerCase();
  const labelB = formatMeaningLabel(bEntry).trim().toLowerCase();
  if (labelA && labelA === labelB) return true;

  const tokensA = new Set(extractMeaningTokens((aEntry.meanings || []).join(' ')));
  if (!tokensA.size) return false;

  const tokensB = extractMeaningTokens((bEntry.meanings || []).join(' '));
  return tokensB.some(token => tokensA.has(token));
}

function shuffleWith(items, randomFn = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function buildMeaningQuestion(targetEntry, allEntries, randomFn = Math.random) {
  const pool = Array.isArray(allEntries) ? allEntries : [];
  const targetTms = new Set(targetEntry?.tms || []);
  const shuffledPool = shuffleWith(pool, randomFn);
  const selected = [];
  const selectedWords = new Set([targetEntry?.word]);
  const selectedLabels = new Set([formatMeaningLabel(targetEntry).trim().toLowerCase()]);

  const canPickStrict = candidate => (
    candidate
    && !selected.includes(candidate)
    && !hasMeaningCollision(candidate, targetEntry)
    && selected.every(chosen => !hasMeaningCollision(candidate, chosen))
  );

  // Tier 1: same-TM collision-free distractors.
  for (const candidate of shuffledPool) {
    if (selected.length === 3) break;
    if ((candidate.tms || []).some(tm => targetTms.has(tm)) && canPickStrict(candidate)) {
      selected.push(candidate);
      selectedWords.add(candidate.word);
      selectedLabels.add(formatMeaningLabel(candidate).trim().toLowerCase());
    }
  }

  // Tier 2: any-TM collision-free distractors across the full bank.
  for (const candidate of shuffledPool) {
    if (selected.length === 3) break;
    if (canPickStrict(candidate)) {
      selected.push(candidate);
      selectedWords.add(candidate.word);
      selectedLabels.add(formatMeaningLabel(candidate).trim().toLowerCase());
    }
  }

  // Tier 3: distinct word and distinct normalized label fallback for tiny pools.
  for (const candidate of shuffledPool) {
    if (selected.length === 3) break;
    if (!candidate || selected.includes(candidate) || selectedWords.has(candidate.word)) continue;
    const label = formatMeaningLabel(candidate).trim().toLowerCase();
    if (!label || selectedLabels.has(label)) continue;
    selected.push(candidate);
    selectedWords.add(candidate.word);
    selectedLabels.add(label);
  }

  const rawOptions = [
    { id: targetEntry.id ?? targetEntry.word, label: formatMeaningLabel(targetEntry), isCorrect: true },
    ...selected.map(entry => ({
      id: entry.id ?? entry.word,
      label: formatMeaningLabel(entry),
      isCorrect: false,
    })),
  ];

  const options = shuffleWith(rawOptions, randomFn);
  const correctIndex = options.findIndex(option => option.isCorrect);

  return { entry: targetEntry, options, correctIndex };
}
