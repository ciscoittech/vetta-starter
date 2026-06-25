export interface JobRecord {
    title: string;
    company: string;
    location: string;
    url: string;
    source: string;
    posted_date: string;
    description: string;
    salary_min: number | null;
    salary_max: number | null;
    remote: boolean;
    match_score: number;
}
/**
 * Normalize a raw search result into a standard JobRecord.
 * Extracts salary ranges from description text and detects remote indicators.
 */
export declare function normalizeJob(raw: {
    title?: string;
    url?: string;
    content?: string;
    engines?: string[];
    publishedDate?: string;
}): JobRecord;
