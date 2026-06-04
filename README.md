# freshjobs

Aggregated tech job board for freshers. Scrapes entry-level listings from public job sites, deduplicates them, tags by skill, and surfaces them through a filtered UI.

## Structure

```
freshjobs/
  backend/
    db.js        postgres pool + schema init
    scraper.js   selenium + cheerio scraper, tag engine, idempotent writes
    server.js    express REST API
  frontend/
    src/
      App.js     entry point, state, search, pagination
      JobList.js job cards + skeleton loading
      App.css    dark industrial design system
    public/
      index.html html template
  vercel.json    deployment config
  .env.example   environment variable reference
```

## Setup

### Prerequisites
- Node.js >= 18
- PostgreSQL (local or Neon / Supabase for prod)
- Chrome + matching chromedriver on PATH (for scraper)

### Install
```bash
npm run install:all
```

### Environment
Copy `.env.example`, split into `backend/.env` and `frontend/.env`:
```
DATABASE_URL=postgresql://...
SCRAPE_KEY=yourkey
REACT_APP_API_URL=http://localhost:4000
```

### Run locally
```bash
# terminal 1
npm run dev:api

# terminal 2
npm run dev:ui
```

### Seed data
```bash
npm run scrape
```
Launches headless Chrome, scrapes configured targets, writes new rows (ON CONFLICT DO NOTHING).

## API

| Method | Path        | Params                              | Description             |
|--------|-------------|-------------------------------------|-------------------------|
| GET    | /api/jobs   | tag, q, page, limit                 | paginated job listing   |
| GET    | /api/tags   | -                                   | top 30 tags with counts |
| POST   | /api/scrape | header x-scrape-key                 | trigger scrape manually |
| GET    | /health     | -                                   | health check            |

Tag filter example: `GET /api/jobs?tag=react&tag=node&page=1&limit=20`

## Deployment (Vercel)

1. Push repo to GitHub
2. Import project in Vercel
3. Set environment variables in Vercel dashboard:
   - `DATABASE_URL`
   - `SCRAPE_KEY`
   - `FRONTEND_URL` (your Vercel domain)
4. Set React env in frontend build settings: `REACT_APP_API_URL=https://yourdomain.vercel.app`
5. Deploy

Note: Selenium scraping requires a serverful environment. For Vercel (serverless), run the scraper as a scheduled job on a separate VPS or use a cron service hitting `POST /api/scrape`.

## Adding scrape targets

Edit the `TARGETS` array in `backend/scraper.js`:
```js
{
  url: "https://example-jobs.com/fresher",
  wait: ".job-card",          // CSS selector to wait on
  sel: {
    card:  ".job-card",
    title: "h2.title",
    comp:  ".company",
    link:  "a.apply",
    desc:  ".description",
  },
}
```

## Skill tag dictionary

Edit the `SKILLS` array in `backend/scraper.js` to add/remove recognized technologies. Tags are matched via word-boundary regex against the job title + description text.
