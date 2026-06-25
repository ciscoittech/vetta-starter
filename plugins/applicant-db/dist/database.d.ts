export interface ApplicationInput {
    company: string;
    role: string;
    url: string;
    resumeVersion: string;
    coverLetterScore: number;
    researchNotes: string;
    source: string;
}
export interface Application extends ApplicationInput {
    id: number;
    status: string;
    appliedAt: string;
    updatedAt: string;
    notes: string | null;
}
export declare class ApplicationDatabase {
    private db;
    constructor(dbPath: string);
    private migrate;
    addApplication(input: ApplicationInput): {
        id: number;
        status: string;
        applied_at: string;
    };
    updateStatus(id: number, status: string, notes?: string): {
        id: number;
        status: string;
        updated_at: string;
    } | null;
    getApplications(status?: string, limit?: number): Application[];
    getFeedbackAnalysis(): {
        total: number;
        callback_rate_by_resume: Record<string, {
            total: number;
            callbacks: number;
            rate: number;
        }>;
        callback_rate_by_score_range: Record<string, {
            total: number;
            callbacks: number;
            rate: number;
        }>;
        source_performance: Record<string, {
            total: number;
            callbacks: number;
            rate: number;
        }>;
        avg_days_to_response: number | null;
        summary: string;
    };
    private rowToApp;
}
