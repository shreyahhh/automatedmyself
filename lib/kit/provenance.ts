const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "have", "will", "been", "were",
  "into", "onto", "upon", "also", "was", "are", "you", "our", "who", "when", "what", "how", "why",
  "a", "an", "of", "to", "in", "on", "at", "as", "is", "it", "by", "or", "be", "its", "their", "they",
  "using", "used", "across", "them", "than", "then", "over", "such", "both", "each", "i've", "i'm",
]);

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9][a-z0-9+./#-]*/g) ?? [];
}

function significantWords(text: string): Set<string> {
  return new Set(words(text).filter((w) => w.length >= 4 && !STOPWORDS.has(w)));
}

function hasVerbatimPhrase(bulletWords: string[], contentLower: string, phraseLen = 4): boolean {
  for (let i = 0; i + phraseLen <= bulletWords.length; i++) {
    const phrase = bulletWords.slice(i, i + phraseLen).join(" ");
    if (phrase.length >= 12 && contentLower.includes(phrase)) return true;
  }
  return false;
}

/** Resume bullets — markdown list items (`- ...`), with any bold markers stripped. */
export function extractResumeBullets(resumeText: string): string[] {
  return resumeText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("-"))
    .map((l) => l.replace(/^-+\s*/, "").replace(/\*\*/g, "").trim())
    .filter((l) => l.length > 0);
}

/**
 * Resume bullets a piece of generated content appears to actually reference — a reused 4+ word
 * phrase, or 3+ shared distinctive words. Heuristic and deterministic (no LLM call), meant as a
 * quick sanity check that the generator didn't invent a project or claim that isn't in the resume.
 */
export function findReferencedBullets(resumeText: string, generatedText: string): string[] {
  const bullets = extractResumeBullets(resumeText);
  if (bullets.length === 0) return [];

  const contentLower = generatedText.toLowerCase();
  const contentSignificant = significantWords(generatedText);

  return bullets.filter((bullet) => {
    if (hasVerbatimPhrase(words(bullet), contentLower)) return true;
    const overlap = [...significantWords(bullet)].filter((w) => contentSignificant.has(w));
    return overlap.length >= 3;
  });
}
