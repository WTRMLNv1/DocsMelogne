const tokenPattern = /--[\p{L}\p{N}_-]+|[\p{L}\p{N}]+(?:[_-][\p{L}\p{N}]+)*/gu;

export function tokenizeSearchText(value) {
  return value.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(tokenPattern) || [];
}

function editDistance(left, right, limit) {
  if (Math.abs(left.length - right.length) > limit) return limit + 1;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i++) {
    const current = [i];
    let rowMinimum = i;
    for (let j = 1; j <= right.length; j++) {
      const value = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
      current[j] = value;
      rowMinimum = Math.min(rowMinimum, value);
    }
    if (rowMinimum > limit) return limit + 1;
    previous = current;
  }
  return previous[right.length];
}

export function buildSynonyms(synonyms = {}) {
  const result = new Map();
  Object.entries(synonyms).forEach(([key, values]) => {
    const aliases = Array.isArray(values) ? values : [];
    const variants = [key, ...aliases].map((value) => tokenizeSearchText(String(value))).filter((parts) => parts.length);
    [...tokenizeSearchText(key), ...aliases.flatMap((value) => tokenizeSearchText(String(value)))].forEach((token) => result.set(token, variants));
  });
  return result;
}

const fieldWeights = [['heading', 5], ['page', 4], ['keywords', 4], ['text', 1], ['code', 0.5]];

function findTokenScore(query, words, isLast) {
  let best = 0;
  for (const word of words) {
    if (word === query) best = Math.max(best, 1000);
    else if (isLast && word.startsWith(query)) best = Math.max(best, 650 - Math.min(100, word.length - query.length));
    else if (query.length >= 4) {
      const maximum = query.length >= 8 ? 2 : 1;
      if (editDistance(query, word, maximum) <= maximum) best = Math.max(best, 50);
    }
  }
  return best;
}

export function recordScore(query, record, synonymMap = new Map()) {
  const queryTokens = Array.isArray(query) ? query : tokenizeSearchText(query);
  let total = 0;
  let fuzzy = false;
  for (let index = 0; index < queryTokens.length; index++) {
    const queryToken = queryTokens[index];
    const variants = synonymMap.get(queryToken) || [[queryToken]];
    let best = 0;
    let bestWasFuzzy = false;
    for (const variant of variants) {
      for (const [field, weight] of fieldWeights) {
        const words = record['_' + field] || new Set(tokenizeSearchText(field === 'keywords' ? (record.keywords || []).join(' ') : record[field] || ''));
        let groupScore = 0;
        let groupFuzzy = false;
        for (const term of variant) {
          const termScore = findTokenScore(term, words, index === queryTokens.length - 1);
          if (!termScore) { groupScore = 0; break; }
          groupScore += termScore;
          if (termScore === 50) groupFuzzy = true;
        }
        if (groupScore && groupScore * weight > best) {
          best = groupScore * weight;
          bestWasFuzzy = groupFuzzy;
        }
      }
    }
    if (!best) return { score: 0, fuzzy: false };
    total += best;
    fuzzy ||= bestWasFuzzy;
  }
  return { score: total * Math.max(0, Number(record.boost) || 1), fuzzy };
}

export function matchedWords(query, record, synonymMap = new Map()) {
  const queryTokens = Array.isArray(query) ? query : tokenizeSearchText(query);
  const result = new Set();
  queryTokens.forEach((queryToken, index) => {
    const variants = synonymMap.get(queryToken) || [[queryToken]];
    variants.forEach((variant) => variant.forEach((term) => {
      fieldWeights.forEach(([field]) => {
        const words = record['_' + field] || new Set(tokenizeSearchText(field === 'keywords' ? (record.keywords || []).join(' ') : record[field] || ''));
        for (const word of words) {
          if (findTokenScore(term, new Set([word]), index === queryTokens.length - 1)) result.add(word);
        }
      });
    }));
  });
  return [...result];
}

export function rankSearchRecords(query, records, synonyms = {}) {
  const synonymMap = synonyms instanceof Map ? synonyms : buildSynonyms(synonyms);
  return records.map((record) => ({ record, ...recordScore(query, record, synonymMap) }))
    .filter((match) => match.score > 0)
    .sort((a, b) => {
      if (a.fuzzy !== b.fuzzy) return a.fuzzy ? 1 : -1;
      const delta = Math.abs(a.score - b.score);
      if (delta <= Math.max(a.score, b.score) * 0.05 && !a.record.heading !== !b.record.heading) return a.record.heading ? 1 : -1;
      return b.score - a.score || String(a.record.url).localeCompare(String(b.record.url));
    });
}
