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
export declare function checkBannedPhrases(text: string): {
    found: string[];
    feedback: string[];
};
export declare function checkSentenceVariance(text: string): {
    score: number;
    variance: number;
    feedback: string[];
};
export declare function checkPassiveVoice(text: string): {
    score: number;
    percentage: number;
    feedback: string[];
};
export declare function checkDashFrequency(text: string): {
    score: number;
    frequency: number;
    feedback: string[];
};
export declare function checkFillerWords(text: string): {
    score: number;
    count: number;
    feedback: string[];
};
export declare function checkParagraphVariance(text: string): {
    score: number;
    variance: number;
    feedback: string[];
};
export declare function runAllChecks(text: string, minScore: number): CheckResult;
