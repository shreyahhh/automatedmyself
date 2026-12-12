const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "have", "will", "been", "were",
  "into", "onto", "upon", "also", "was", "are", "you", "our", "who", "when", "what", "how", "why",
  "a", "an", "of", "to", "in", "on", "at", "as", "is", "it", "by", "or", "be", "its", "their", "they",
  "do", "does", "did", "would", "could", "should", "can", "tell", "me", "us", "about", "are", "am",
]);

/** Crude suffix-stripping, not a real stemmer — just enough to match "work"/"working" and
 * "role"/"roles" without pulling in a stemming dependency for a handful of short questions. */
function normalize(word: string): string {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function significantWords(text: string): Set<string> {
  const words = text.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) ?? [];
  return new Set(words.filter((w) => w.length >= 3 && !STOPWORDS.has(w)).map(normalize));
}

export interface AnswerBankEntry {
  question: string;
  answer: string;
  approved: boolean;
}

export interface QuestionMatch {
  question: string;
  answer: string;
  score: number; // 0–1, Jaccard similarity of significant words
}

const MIN_SCORE = 0.5;
// A ratio alone isn't enough for very short questions: "Tell me about yourself." reduces to the
// single significant word {yourself}, and any other question sharing just that one word would hit
// a 0.5+ ratio against a small-enough union. Requiring at least 2 shared words keeps a single
// coincidental overlap from counting as a confident match.
const MIN_OVERLAP = 2;

/**
 * Finds the best Answer Bank match for `question` by word-overlap similarity, not just an exact
 * string match — "Why do you want to work here?" and "Why are you interested in working at our
 * company?" share enough distinctive words to match even though the text differs. Deterministic,
 * no LLM call, same style of heuristic as lib/kit/provenance.ts's resume-bullet matching. Only
 * considers approved entries with a non-empty answer, and requires both a minimum overlap count
 * and at least half the words to overlap (Jaccard similarity) — loose enough to catch real
 * paraphrases, strict enough to avoid matching two unrelated short questions that happen to share
 * a word or two.
 */
export function findBestMatchingAnswer(question: string, bank: AnswerBankEntry[]): QuestionMatch | null {
  const qWords = significantWords(question);
  if (qWords.size === 0) return null;

  let best: QuestionMatch | null = null;
  for (const entry of bank) {
    if (!entry.approved || entry.answer.trim() === "") continue;
    const entryWords = significantWords(entry.question);
    if (entryWords.size === 0) continue;

    const overlap = [...qWords].filter((w) => entryWords.has(w)).length;
    const union = new Set([...qWords, ...entryWords]).size;
    const score = overlap / union;

    if (overlap >= MIN_OVERLAP && score >= MIN_SCORE && (!best || score > best.score)) {
      best = { question: entry.question, answer: entry.answer, score };
    }
  }
  return best;
}
