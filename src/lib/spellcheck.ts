/**
 * Suggests the ingredient word someone is spelling.
 * Every rule here is pure: no React and no browser, so it can be tested alone.
 * Ingredient names from the bar are the only words it offers, so a drink word
 * always wins over a common word.
 */

export type SpellSuggestion = {
  /** The word or phrase to put in place of the typed one. */
  text: string;
  /** Where the typed word starts and ends in the sentence. */
  start: number;
  end: number;
};

type Word = { text: string; start: number; end: number };

/** Lowercase with no accents, so "Crème" matches "creme". */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function wordsOf(text: string): Word[] {
  const words: Word[] = [];
  for (const match of text.matchAll(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'-]*/g)) {
    words.push({ text: match[0], start: match.index ?? 0, end: (match.index ?? 0) + match[0].length });
  }
  return words;
}

/** Levenshtein distance, two rows at a time. */
function distance(a: string, b: string): number {
  if (a === b) return 0;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let row = 1; row <= a.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= b.length; column += 1) {
      const cost = a[row - 1] === b[column - 1] ? 0 : 1;
      current[column] = Math.min(
        current[column - 1]! + 1,
        previous[column]! + 1,
        previous[column - 1]! + cost,
      );
    }
    previous = current;
  }
  return previous[b.length]!;
}

type Candidate = { text: string; words: number };

/** Every bar name, as a whole phrase and as single words, lowercased. */
function candidatesOf(labels: readonly string[]): Candidate[] {
  const seen = new Set<string>();
  const out: Candidate[] = [];
  const add = (raw: string) => {
    const text = fold(raw).replace(/\s+/g, " ").trim();
    if (text.length < 3 || seen.has(text)) return;
    seen.add(text);
    out.push({ text, words: text.split(" ").length });
  };
  for (const label of labels) {
    // "Crème de cacao (dark)" is read as "creme de cacao".
    add(label.replace(/\([^)]*\)/g, " "));
    for (const word of fold(label).split(/[^a-z0-9]+/)) if (word.length >= 3) add(word);
  }
  return out;
}

const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** Ranks a prefix guess above a near miss, a longer phrase above a shorter one. */
function rank(a: { fuzzy: boolean; words: number; extra: number; text: string }, b: typeof a): number {
  if (a.fuzzy !== b.fuzzy) return a.fuzzy ? 1 : -1;
  if (a.words !== b.words) return b.words - a.words;
  if (a.extra !== b.extra) return a.extra - b.extra;
  if (a.text.length !== b.text.length) return a.text.length - b.text.length;
  return a.text.localeCompare(b.text);
}

/**
 * Reads the word at the caret and offers the bar name it is spelling.
 * The caret may sit inside a word, at its end, or just after its space.
 * Returns an empty list when the word is already right, too short, or unknown.
 */
export function suggestFor(
  text: string,
  caret: number,
  labels: readonly string[],
  limit = 2,
): SpellSuggestion[] {
  if (!text || caret <= 0) return [];
  const at = Math.max(0, Math.min(caret, text.length));
  const words = wordsOf(text);

  // The word under the caret, or the word it just left.
  let index = words.findIndex((word) => at >= word.start && at <= word.end);
  if (index < 0) {
    // No word under the caret: use the word it just left, if only spaces sit between.
    for (let back = words.length - 1; back >= 0; back -= 1) {
      const word = words[back]!;
      if (word.end <= at && text.slice(word.end, at).trim() === "") {
        index = back;
        break;
      }
    }
  }
  if (index < 0) return [];

  const found: { text: string; start: number; end: number; fuzzy: boolean; words: number; extra: number }[] = [];
  const candidates = candidatesOf(labels);

  for (const candidate of candidates) {
    const count = candidate.words;
    if (count > 3 || index + 1 < count) continue;
    const first = words[index - count + 1]!;
    const last = words[index]!;
    // Only what is typed before the caret counts, so a half word still matches.
    const typed = fold(text.slice(first.start, Math.min(at, last.end)))
      .replace(/\s+/g, " ")
      .trim();
    if (typed.length < 2 || typed === candidate.text) continue;

    const prefix = candidate.text.startsWith(typed);
    // A near miss needs a word long enough for the guess to be safe.
    const near =
      !prefix &&
      typed.length >= 4 &&
      typed.split(" ").length === count &&
      distance(typed, candidate.text) <= (typed.length <= 5 ? 1 : 2);
    if (!prefix && !near) continue;

    found.push({
      text: candidate.text,
      start: first.start,
      end: last.end,
      fuzzy: !prefix,
      words: count,
      extra: candidate.text.length - typed.length,
    });
  }

  found.sort(rank);
  return found.slice(0, limit).map((entry) => ({
    // Keep the shape of what was typed: a leading capital stays a capital.
    text: /^[A-Z]/.test(text.slice(entry.start, entry.end)) ? capitalise(entry.text) : entry.text,
    start: entry.start,
    end: entry.end,
  }));
}
