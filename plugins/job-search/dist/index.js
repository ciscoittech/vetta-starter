import { Type } from "typebox";
import { defineToolPlugin } from "openclaw/plugin-sdk/tool-plugin";
import { normalizeJob } from "./job-schema.js";
import Database from "better-sqlite3";
import { mkdirSync } from "fs";
import { resolve, dirname } from "path";
const DEFAULT_SEARXNG_URL = "http://localhost:8888";
const DB_PATH = resolve(process.cwd(), "data", "jobs.db");
let db = null;
function getDb() {
    if (!db) {
        mkdirSync(dirname(DB_PATH), { recursive: true });
        db = new Database(DB_PATH);
        db.pragma("journal_mode = WAL");
        db.exec(`
      CREATE TABLE IF NOT EXISTS jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        company TEXT NOT NULL,
        location TEXT,
        url TEXT UNIQUE,
        source TEXT,
        posted_date TEXT,
        description TEXT,
        salary_min REAL,
        salary_max REAL,
        remote INTEGER DEFAULT 0,
        match_score REAL DEFAULT 0,
        expired INTEGER DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_jobs_url ON jobs(url);
      CREATE INDEX IF NOT EXISTS idx_jobs_expired ON jobs(expired);
    `);
    }
    return db;
}
function insertJob(job) {
    try {
        getDb().prepare(`
      INSERT OR IGNORE INTO jobs (title, company, location, url, source, posted_date, description, salary_min, salary_max, remote, match_score)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(job.title, job.company, job.location, job.url, job.source, job.posted_date, job.description, job.salary_min, job.salary_max, job.remote ? 1 : 0, job.match_score);
        return true;
    }
    catch {
        return false;
    }
}
async function searchSearxng(baseUrl, query, maxResults) {
    const searchQuery = `${query} site:indeed.com OR site:linkedin.com/jobs`;
    const params = new URLSearchParams({
        q: searchQuery,
        format: "json",
        categories: "general",
        engines: "google,duckduckgo,bing",
    });
    const resp = await fetch(`${baseUrl}/search?${params}`);
    if (!resp.ok)
        return [];
    const data = await resp.json();
    const results = data.results || [];
    return results
        .slice(0, maxResults)
        .map((r) => normalizeJob(r));
}
export default defineToolPlugin({
    id: "job-search",
    name: "Job Search",
    description: "Search for job listings via SearXNG and manage TTL expiration.",
    tools: (tool) => [
        tool({
            name: "search_jobs",
            description: "Search for job listings using SearXNG. Returns normalized job records " +
                "with title, company, location, salary range, and remote status. " +
                "Results are stored locally for deduplication.",
            parameters: Type.Object({
                query: Type.String({
                    description: "Job search query (e.g., 'senior engineer python')",
                }),
                location: Type.Optional(Type.String({
                    description: "Location filter (e.g., 'San Francisco' or 'remote')",
                })),
                remote_only: Type.Optional(Type.Boolean({
                    description: "Only return remote positions",
                })),
                max_results: Type.Optional(Type.Number({
                    description: "Maximum results to return (default 25)",
                })),
            }),
            execute: async ({ query, location, remote_only, max_results }) => {
                const searxngUrl = process.env.SEARXNG_URL || DEFAULT_SEARXNG_URL;
                const limit = max_results || 25;
                let searchQuery = query;
                if (location)
                    searchQuery += ` ${location}`;
                if (remote_only)
                    searchQuery += " remote";
                const jobs = await searchSearxng(searxngUrl, searchQuery, limit);
                // Filter remote-only if requested
                const filtered = remote_only
                    ? jobs.filter((j) => j.remote)
                    : jobs;
                // Store in local DB for deduplication
                let newCount = 0;
                for (const job of filtered) {
                    if (insertJob(job))
                        newCount++;
                }
                return {
                    total_found: filtered.length,
                    new_jobs: newCount,
                    records: filtered,
                };
            },
        }),
        tool({
            name: "expire_stale_jobs",
            description: "Mark jobs older than the TTL as expired. Returns count of newly expired jobs.",
            parameters: Type.Object({
                ttl_days: Type.Optional(Type.Number({
                    description: "Days before a job is considered stale (default 60)",
                })),
            }),
            execute: async ({ ttl_days }) => {
                const days = ttl_days || 60;
                const cutoff = new Date();
                cutoff.setDate(cutoff.getDate() - days);
                const cutoffStr = cutoff.toISOString().split("T")[0];
                const result = getDb().prepare("UPDATE jobs SET expired = 1 WHERE expired = 0 AND posted_date < ?").run(cutoffStr);
                return {
                    expired_count: result.changes,
                    ttl_days: days,
                    cutoff_date: cutoffStr,
                };
            },
        }),
    ],
});
