# Vetta Starter

Starter files for Chapters 6-9 of [From Prompts to Pipelines](https://github.com/ciscoittech/prompts-to-pipelines-openclaw). A job search and application system built on [OpenClaw](https://openclaw.ai).

The system finds positions matching your profile via SearXNG, generates tailored applications, audits them for AI tells using a static rubric, and tracks outcomes to improve over time. Every cover letter passes through a humanization check before you see it.

## Quick Start

```bash
# 1. Install OpenClaw if you haven't
curl -fsSL https://openclaw.ai/install.sh | bash

# 2. Clone this into your vetta project
git clone https://github.com/ciscoittech/vetta-starter.git vetta
cd vetta

# 3. Link the config so OpenClaw can find it
mkdir -p ~/.openclaw
ln -sf $(pwd)/openclaw.json ~/.openclaw/openclaw.json

# 4. Set your API key
export OPENROUTER_API_KEY=your-key-here

# 5. Install the plugins
openclaw plugins install ./plugins/job-search
openclaw plugins install ./plugins/humanizer
openclaw plugins install ./plugins/applicant-db
cd ~/.openclaw/extensions/job-search && npm install --omit=dev && cd ~/vetta
cd ~/.openclaw/extensions/applicant-db && npm install --omit=dev && npm approve-scripts better-sqlite3 && cd ~/vetta

# 6. Edit your career profile
# Open skills/career-profile/SKILL.md and fill in your experience

# 7. Start the gateway
openclaw config set gateway.mode local
openclaw gateway
```

Then type `find senior engineer jobs in remote` and watch it work.

Plugins are **pre-built** so you don't need TypeScript or a build step. The `openclaw plugins install` command registers each plugin with the runtime; the `npm install` steps pull in runtime dependencies for the two plugins that need them. The humanizer plugin has zero runtime dependencies.

## What's Inside

```
vetta-starter/
├── plugins/
│   ├── job-search/         # Searches SearXNG for job listings
│   │   ├── src/            # Source code (TypeScript)
│   │   └── dist/           # Pre-built (ready to run)
│   ├── humanizer/          # Static rubric checking for AI tells
│   │   ├── src/            # Source code (TypeScript)
│   │   └── dist/           # Pre-built (ready to run)
│   └── applicant-db/       # Tracks applications and analyzes outcomes
│       ├── src/            # Source code (TypeScript)
│       └── dist/           # Pre-built (ready to run)
├── skills/
│   ├── router/             # Three-layer request routing
│   ├── career-profile/     # Your professional profile (edit this)
│   ├── job-scanner/        # Search workflow: find, dedup, score, report
│   ├── application/        # Generate resume highlights + cover letter
│   ├── cover-letter-judge/ # LLM quality review (6 dimensions, 30 points)
│   ├── copy-style/         # Voice rules for application materials
│   └── feedback-analyst/   # Analyze outcomes to improve future applications
├── openclaw.json           # System configuration
└── README.md
```

## Adapting to Your Search

The first thing to do is edit `skills/career-profile/SKILL.md` with your own experience, skills, and preferences. Everything else adapts automatically -- the job scanner scores matches against your profile, the application generator pulls accomplishments from your experience, and the feedback analyst tracks what works for you.

If you're running your own SearXNG instance, export the URL before starting the gateway:

```bash
export SEARXNG_URL=http://localhost:8888
```

## The Framework

This system uses four concepts from the book:

| Concept | Where You See It |
|---------|-----------------|
| **Instruction** | Seven skill files define every workflow step by step |
| **Memory** | SQLite databases persist jobs and applications between sessions |
| **Control** | Humanizer checks every cover letter before you see it; judge scores quality |
| **Flow** | Router directs requests; application workflow chains search, generate, audit, track |

**Read the free chapter:** [Why That Worked (And Why Most AI Doesn't)](https://github.com/ciscoittech/prompts-to-pipelines-openclaw/blob/main/book/chapters/ch02-v4-draft.md)

**Get the full book:** [From Prompts to Pipelines](https://github.com/ciscoittech/prompts-to-pipelines-openclaw)

## For Developers

If you want to modify the plugins:

```bash
# Install dev dependencies (includes TypeScript + OpenClaw SDK)
cd plugins/job-search && npm install && npm run build
cd ../humanizer && npm install && npm run build
cd ../applicant-db && npm install && npm run build
```

Note: building requires ~2GB RAM due to the OpenClaw SDK. Pre-built dist/ files are included for environments with limited resources.

## License

MIT
