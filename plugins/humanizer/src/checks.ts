export interface CheckResult {
  score: number;
  pass: boolean;
  verdict: "pass" | "fail" | "borderline";
  feedback: string[];
  details: {
    banned_phrases_found: string[];
    sentence_variance: number;
    passive_voice_pct: number;
    dash_frequency: number;
    filler_count: number;
    paragraph_variance: number;
  };
}

const BANNED_PHRASES = [
  "I am excited to",
  "leverage my skills",
  "utilize my experience",
  "dynamic team",
  "proven track record",
  "passionate about",
  "I believe I would be a great fit",
  "in conclusion",
  "hit the ground running",
  "I am writing to express",
  "unique combination of skills",
];

const FILLER_WORDS = [
  "Additionally",
  "Moreover",
  "Furthermore",
  "It's important to note",
];

/**
 * Check for banned phrases. Any match is an instant flag.
 */
export function checkBannedPhrases(text: string): {
  found: string[];
  feedback: string[];
} {
  const lower = text.toLowerCase();
  const found = BANNED_PHRASES.filter((p) => lower.includes(p.toLowerCase()));
  const feedback = found.map((p) => `Banned phrase found: "${p}"`);
  return { found, feedback };
}

/**
 * Sentence length variance (0-25 points).
 * Higher variance = more natural writing.
 */
export function checkSentenceVariance(text: string): {
  score: number;
  variance: number;
  feedback: string[];
} {
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (sentences.length < 2) return { score: 15, variance: 0, feedback: [] };

  const lengths = sentences.map((s) => s.split(/\s+/).length);
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = Math.sqrt(
    lengths.reduce((sum, l) => sum + Math.pow(l - mean, 2), 0) / lengths.length
  );

  let score: number;
  const feedback: string[] = [];

  if (variance >= 8) {
    score = 25;
  } else if (variance >= 5) {
    score = 20;
  } else if (variance >= 3) {
    score = 15;
  } else if (variance >= 1.5) {
    score = 10;
    feedback.push("Sentence lengths are too uniform. Mix short and long sentences.");
  } else {
    score = 5;
    feedback.push("All sentences are nearly the same length. Vary them significantly.");
  }

  return { score, variance: Math.round(variance * 10) / 10, feedback };
}

/**
 * Passive voice percentage (0-25 points).
 * Threshold: max 20% passive.
 */
export function checkPassiveVoice(text: string): {
  score: number;
  percentage: number;
  feedback: string[];
} {
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (sentences.length === 0) return { score: 25, percentage: 0, feedback: [] };

  // Simple passive voice detection: "was/were/been/being + past participle"
  const passivePattern = /\b(was|were|been|being|is|are|am)\s+\w+(ed|en|t)\b/gi;
  let passiveCount = 0;

  for (const sentence of sentences) {
    if (passivePattern.test(sentence)) passiveCount++;
    passivePattern.lastIndex = 0;
  }

  const percentage = Math.round((passiveCount / sentences.length) * 100);
  const feedback: string[] = [];
  let score: number;

  if (percentage <= 10) {
    score = 25;
  } else if (percentage <= 20) {
    score = 20;
  } else if (percentage <= 30) {
    score = 15;
    feedback.push(`${percentage}% passive voice detected. Rewrite passive sentences to active.`);
  } else if (percentage <= 40) {
    score = 10;
    feedback.push(`${percentage}% passive voice. Too much. Use active voice: "I built X" not "X was built by me."`);
  } else {
    score = 5;
    feedback.push(`${percentage}% passive voice. Rewrite most sentences to start with "I" + action verb.`);
  }

  return { score, percentage, feedback };
}

/**
 * Long dash frequency (0-15 points).
 * Threshold: max 1 per 200 words.
 */
export function checkDashFrequency(text: string): {
  score: number;
  frequency: number;
  feedback: string[];
} {
  const wordCount = text.split(/\s+/).length;
  const dashes = (text.match(/[—–]/g) || []).length;
  const frequency = wordCount > 0 ? dashes / (wordCount / 200) : 0;

  const feedback: string[] = [];
  let score: number;

  if (frequency <= 0.5) {
    score = 15;
  } else if (frequency <= 1) {
    score = 12;
  } else if (frequency <= 1.5) {
    score = 8;
    feedback.push("Too many em dashes. Use one per 200 words max.");
  } else {
    score = 4;
    feedback.push(`${dashes} em dashes in ${wordCount} words. AI tell. Remove most of them.`);
  }

  return { score, frequency: Math.round(frequency * 10) / 10, feedback };
}

/**
 * Filler word count (0-15 points).
 */
export function checkFillerWords(text: string): {
  score: number;
  count: number;
  feedback: string[];
} {
  let count = 0;
  for (const filler of FILLER_WORDS) {
    const regex = new RegExp(`\\b${filler}\\b`, "gi");
    const matches = text.match(regex);
    if (matches) count += matches.length;
  }

  const feedback: string[] = [];
  let score: number;

  if (count === 0) {
    score = 15;
  } else if (count <= 1) {
    score = 12;
  } else if (count <= 2) {
    score = 8;
    feedback.push(`Found ${count} filler words (Additionally, Moreover, etc.). Cut them.`);
  } else {
    score = 4;
    feedback.push(`${count} filler words detected. These are AI tells. Remove all of them.`);
  }

  return { score, count, feedback };
}

/**
 * Paragraph length variance (0-20 points).
 */
export function checkParagraphVariance(text: string): {
  score: number;
  variance: number;
  feedback: string[];
} {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  if (paragraphs.length < 2) return { score: 15, variance: 0, feedback: [] };

  const lengths = paragraphs.map((p) => p.split(/\s+/).length);
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = Math.sqrt(
    lengths.reduce((sum, l) => sum + Math.pow(l - mean, 2), 0) / lengths.length
  );

  const feedback: string[] = [];
  let score: number;

  if (variance >= 15) {
    score = 20;
  } else if (variance >= 10) {
    score = 16;
  } else if (variance >= 5) {
    score = 12;
  } else if (variance >= 2) {
    score = 8;
    feedback.push("Paragraphs are too similar in length. Vary them.");
  } else {
    score = 4;
    feedback.push("All paragraphs are nearly identical length. AI tell.");
  }

  return { score, variance: Math.round(variance * 10) / 10, feedback };
}

/**
 * Run all checks and produce a combined result.
 */
export function runAllChecks(text: string, minScore: number): CheckResult {
  const banned = checkBannedPhrases(text);
  const sentenceVar = checkSentenceVariance(text);
  const passive = checkPassiveVoice(text);
  const dashes = checkDashFrequency(text);
  const fillers = checkFillerWords(text);
  const paraVar = checkParagraphVariance(text);

  // Banned phrases = instant fail
  if (banned.found.length > 0) {
    return {
      score: 0,
      pass: false,
      verdict: "fail",
      feedback: [
        ...banned.feedback,
        "Banned phrases cause an automatic zero. Remove them and resubmit.",
      ],
      details: {
        banned_phrases_found: banned.found,
        sentence_variance: sentenceVar.variance,
        passive_voice_pct: passive.percentage,
        dash_frequency: dashes.frequency,
        filler_count: fillers.count,
        paragraph_variance: paraVar.variance,
      },
    };
  }

  const score =
    sentenceVar.score + passive.score + dashes.score + fillers.score + paraVar.score;

  const feedback = [
    ...sentenceVar.feedback,
    ...passive.feedback,
    ...dashes.feedback,
    ...fillers.feedback,
    ...paraVar.feedback,
  ];

  let verdict: "pass" | "fail" | "borderline";
  if (score >= minScore) {
    verdict = "pass";
  } else if (score >= minScore - 10) {
    verdict = "borderline";
  } else {
    verdict = "fail";
  }

  if (feedback.length === 0 && verdict === "pass") {
    feedback.push("Clean. No AI tells detected.");
  }

  return {
    score,
    pass: verdict === "pass",
    verdict,
    feedback,
    details: {
      banned_phrases_found: [],
      sentence_variance: sentenceVar.variance,
      passive_voice_pct: passive.percentage,
      dash_frequency: dashes.frequency,
      filler_count: fillers.count,
      paragraph_variance: paraVar.variance,
    },
  };
}
