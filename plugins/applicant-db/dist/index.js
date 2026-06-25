import { Type } from "typebox";
import { defineToolPlugin } from "openclaw/plugin-sdk/tool-plugin";
import { ApplicationDatabase } from "./database.js";
import { resolve } from "path";
const DB_PATH = process.env.DATABASE_PATH || resolve(process.cwd(), "data", "applications.db");
let db = null;
function getDb() {
    if (!db)
        db = new ApplicationDatabase(DB_PATH);
    return db;
}
export default defineToolPlugin({
    id: "applicant-db",
    name: "Applicant Database",
    description: "Track job applications with status updates and outcome analysis.",
    tools: (tool) => [
        tool({
            name: "add_application",
            description: "Track a new job application. Returns the application ID, status, and date.",
            parameters: Type.Object({
                company: Type.String({ description: "Company name" }),
                role: Type.String({ description: "Job title/role applied for" }),
                url: Type.String({ description: "URL of the job listing" }),
                resume_version: Type.String({ description: "Which resume version was used (e.g., 'v2-infra')" }),
                cover_letter_score: Type.Number({ description: "Humanization score of the cover letter" }),
                research_notes: Type.String({ description: "Company research bullets used in the application" }),
                source: Type.String({ description: "Where the job was found (e.g., 'linkedin', 'indeed', 'referral')" }),
            }),
            execute: async (params) => {
                return getDb().addApplication({
                    company: params.company,
                    role: params.role,
                    url: params.url,
                    resumeVersion: params.resume_version,
                    coverLetterScore: params.cover_letter_score,
                    researchNotes: params.research_notes,
                    source: params.source,
                });
            },
        }),
        tool({
            name: "update_status",
            description: "Update the status of a tracked application. " +
                "Valid statuses: applied, callback, interview, offer, rejected, ghosted.",
            parameters: Type.Object({
                id: Type.Number({ description: "Application ID" }),
                status: Type.String({
                    description: "New status: applied, callback, interview, offer, rejected, ghosted",
                }),
                notes: Type.Optional(Type.String({ description: "Additional notes about this status change" })),
            }),
            execute: async ({ id, status, notes }) => {
                const result = getDb().updateStatus(id, status, notes);
                if (!result)
                    return { error: `Application ${id} not found` };
                return result;
            },
        }),
        tool({
            name: "get_applications",
            description: "Get tracked applications, optionally filtered by status. Sorted by date, newest first.",
            parameters: Type.Object({
                status: Type.Optional(Type.String({
                    description: "Filter by status (applied, callback, interview, offer, rejected, ghosted)",
                })),
                limit: Type.Optional(Type.Number({ description: "Max results to return (default 20)" })),
            }),
            execute: async ({ status, limit }) => {
                const apps = getDb().getApplications(status, limit);
                return { count: apps.length, applications: apps };
            },
        }),
        tool({
            name: "get_feedback_analysis",
            description: "Analyze application outcomes: callback rates by resume version, " +
                "cover letter score correlation, source performance, and time-to-response. " +
                "Needs at least 10 applications for meaningful results.",
            parameters: Type.Object({}),
            execute: async () => {
                return getDb().getFeedbackAnalysis();
            },
        }),
    ],
});
