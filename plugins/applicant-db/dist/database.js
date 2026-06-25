import Database from "better-sqlite3";
import { mkdirSync } from "fs";
import { dirname } from "path";
export class ApplicationDatabase {
    db;
    constructor(dbPath) {
        mkdirSync(dirname(dbPath), { recursive: true });
        this.db = new Database(dbPath);
        this.db.pragma("journal_mode = WAL");
        this.migrate();
    }
    migrate() {
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company TEXT NOT NULL,
        role TEXT NOT NULL,
        url TEXT NOT NULL,
        resume_version TEXT NOT NULL,
        cover_letter_score REAL NOT NULL,
        research_notes TEXT,
        source TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'applied',
        notes TEXT,
        applied_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_apps_status ON applications(status);
      CREATE INDEX IF NOT EXISTS idx_apps_company ON applications(company);
    `);
    }
    addApplication(input) {
        const stmt = this.db.prepare(`
      INSERT INTO applications (company, role, url, resume_version, cover_letter_score, research_notes, source)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
        const result = stmt.run(input.company, input.role, input.url, input.resumeVersion, input.coverLetterScore, input.researchNotes, input.source);
        const id = result.lastInsertRowid;
        return { id, status: "applied", applied_at: new Date().toISOString() };
    }
    updateStatus(id, status, notes) {
        const existing = this.db.prepare("SELECT id FROM applications WHERE id = ?").get(id);
        if (!existing)
            return null;
        this.db.prepare("UPDATE applications SET status = ?, notes = COALESCE(?, notes), updated_at = datetime('now') WHERE id = ?").run(status, notes || null, id);
        return { id, status, updated_at: new Date().toISOString() };
    }
    getApplications(status, limit) {
        let sql = "SELECT * FROM applications WHERE 1=1";
        const params = [];
        if (status) {
            sql += " AND status = ?";
            params.push(status);
        }
        sql += " ORDER BY applied_at DESC LIMIT ?";
        params.push(limit || 20);
        return this.db.prepare(sql).all(...params).map((r) => this.rowToApp(r));
    }
    getFeedbackAnalysis() {
        const apps = this.getApplications(undefined, 100);
        if (apps.length < 10) {
            return {
                total: apps.length,
                callback_rate_by_resume: {},
                callback_rate_by_score_range: {},
                source_performance: {},
                avg_days_to_response: null,
                summary: `Only ${apps.length} applications tracked. Need at least 10 for meaningful analysis.`,
            };
        }
        const callbackStatuses = new Set(["callback", "interview", "offer"]);
        // By resume version
        const byResume = {};
        for (const app of apps) {
            if (!byResume[app.resumeVersion])
                byResume[app.resumeVersion] = { total: 0, callbacks: 0 };
            byResume[app.resumeVersion].total++;
            if (callbackStatuses.has(app.status))
                byResume[app.resumeVersion].callbacks++;
        }
        // By cover letter score range
        const byScore = {};
        for (const app of apps) {
            const range = app.coverLetterScore >= 75 ? "75-100"
                : app.coverLetterScore >= 60 ? "60-74"
                    : "below-60";
            if (!byScore[range])
                byScore[range] = { total: 0, callbacks: 0 };
            byScore[range].total++;
            if (callbackStatuses.has(app.status))
                byScore[range].callbacks++;
        }
        // By source
        const bySource = {};
        for (const app of apps) {
            if (!bySource[app.source])
                bySource[app.source] = { total: 0, callbacks: 0 };
            bySource[app.source].total++;
            if (callbackStatuses.has(app.status))
                bySource[app.source].callbacks++;
        }
        // Avg days to response for callbacks
        let totalDays = 0;
        let responseCount = 0;
        for (const app of apps) {
            if (callbackStatuses.has(app.status) && app.appliedAt && app.updatedAt) {
                const applied = new Date(app.appliedAt).getTime();
                const updated = new Date(app.updatedAt).getTime();
                if (updated > applied) {
                    totalDays += (updated - applied) / (1000 * 60 * 60 * 24);
                    responseCount++;
                }
            }
        }
        const addRate = (obj) => {
            const result = {};
            for (const [key, val] of Object.entries(obj)) {
                result[key] = { ...val, rate: Math.round((val.callbacks / val.total) * 100) };
            }
            return result;
        };
        const totalCallbacks = apps.filter((a) => callbackStatuses.has(a.status)).length;
        const overallRate = Math.round((totalCallbacks / apps.length) * 100);
        return {
            total: apps.length,
            callback_rate_by_resume: addRate(byResume),
            callback_rate_by_score_range: addRate(byScore),
            source_performance: addRate(bySource),
            avg_days_to_response: responseCount > 0 ? Math.round(totalDays / responseCount) : null,
            summary: `${apps.length} applications, ${overallRate}% callback rate (${totalCallbacks}/${apps.length}).`,
        };
    }
    rowToApp(row) {
        return {
            id: row.id,
            company: row.company,
            role: row.role,
            url: row.url,
            resumeVersion: row.resume_version,
            coverLetterScore: row.cover_letter_score,
            researchNotes: row.research_notes,
            source: row.source,
            status: row.status,
            notes: row.notes,
            appliedAt: row.applied_at,
            updatedAt: row.updated_at,
        };
    }
}
