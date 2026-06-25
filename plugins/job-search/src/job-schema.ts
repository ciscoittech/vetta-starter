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
export function normalizeJob(raw: {
  title?: string;
  url?: string;
  content?: string;
  engines?: string[];
  publishedDate?: string;
}): JobRecord {
  const title = raw.title || "";
  const content = raw.content || "";
  const url = raw.url || "";

  // Extract company from title patterns like "Role at Company" or "Role - Company"
  let company = "Unknown";
  const atMatch = title.match(/\bat\s+(.+?)(?:\s*[-|]|$)/i);
  const dashMatch = title.match(/^.+?\s*[-|]\s*(.+?)(?:\s*[-|]|$)/);
  if (atMatch) company = atMatch[1].trim();
  else if (dashMatch) company = dashMatch[1].trim();

  // Extract location from content
  let location = "Not specified";
  const locMatch = content.match(/(?:Location|Based in|Office):\s*([^.\n]+)/i);
  if (locMatch) location = locMatch[1].trim();

  // Detect remote
  const remotePattern = /\b(remote|work from home|wfh|fully remote|hybrid)\b/i;
  const remote = remotePattern.test(title) || remotePattern.test(content);
  if (remote && location === "Not specified") location = "Remote";

  // Extract salary range
  let salary_min: number | null = null;
  let salary_max: number | null = null;
  const salaryMatch = content.match(/\$\s*([\d,]+)\s*(?:k|K)?\s*[-–to]+\s*\$?\s*([\d,]+)\s*(?:k|K)?/);
  if (salaryMatch) {
    salary_min = parseSalary(salaryMatch[1]);
    salary_max = parseSalary(salaryMatch[2]);
  }

  return {
    title: title.split(/\s*[-|]\s*/)[0].trim() || title,
    company,
    location,
    url,
    source: (raw.engines || []).join(", ") || "searxng",
    posted_date: raw.publishedDate || new Date().toISOString().split("T")[0],
    description: content.substring(0, 500),
    salary_min,
    salary_max,
    remote,
    match_score: 0,
  };
}

function parseSalary(s: string): number {
  const num = parseInt(s.replace(/,/g, ""), 10);
  // If under 1000, assume it's in thousands (e.g., "150k")
  return num < 1000 ? num * 1000 : num;
}
