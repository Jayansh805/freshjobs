require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { pool, initDb } = require("./db");
const { scrape } = require("./scraper");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));
app.use(express.json());

// GET /api/jobs?tag=react&tag=node&q=engineer&page=1&limit=20
app.get("/api/jobs", async (req, res) => {
  const { q, page = 1, limit = 20 } = req.query;
  const tags = req.query.tag
    ? Array.isArray(req.query.tag)
      ? req.query.tag
      : [req.query.tag]
    : [];

  const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);
  const params = [];
  const conds = [];
  let idx = 1;

  if (tags.length > 0) {
    conds.push(`tags && $${idx}::text[]`);
    params.push(tags);
    idx++;
  }

  if (q && q.trim()) {
    conds.push(`(title ILIKE $${idx} OR comp ILIKE $${idx})`);
    params.push(`%${q.trim()}%`);
    idx++;
  }

  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";

  try {
    const countRes = await pool.query(
      `SELECT COUNT(*) FROM jobs ${where}`,
      params
    );
    const total = parseInt(countRes.rows[0].count);

    const dataRes = await pool.query(
      `SELECT id, title, comp, url, tags, created_at
       FROM jobs ${where}
       ORDER BY created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, parseInt(limit), offset]
    );

    res.json({ total, page: parseInt(page), jobs: dataRes.rows });
  } catch (err) {
    console.error("query err", err.message);
    res.status(500).json({ err: "db error" });
  }
});

// GET /api/tags - returns all unique tags with counts
app.get("/api/tags", async (req, res) => {
  try {
    const r = await pool.query(`
      SELECT tag, COUNT(*) as cnt
      FROM jobs, unnest(tags) AS tag
      GROUP BY tag
      ORDER BY cnt DESC
      LIMIT 30
    `);
    res.json(r.rows);
  } catch (err) {
    console.error("tags err", err.message);
    res.status(500).json({ err: "db error" });
  }
});

// POST /api/scrape - trigger scrape manually (protect in prod)
app.post("/api/scrape", async (req, res) => {
  const key = req.headers["x-scrape-key"];
  if (process.env.SCRAPE_KEY && key !== process.env.SCRAPE_KEY) {
    return res.status(401).json({ err: "unauthorized" });
  }
  try {
    res.json({ status: "started" });
    const n = await scrape();
    console.log("scrape done, saved", n);
  } catch (err) {
    console.error("scrape err", err.message);
  }
});

app.get("/health", (_, res) => res.json({ ok: true }));

initDb()
  .then(() => {
    app.listen(PORT, () => console.log("server up on", PORT));
  })
  .catch((err) => {
    console.error("init err", err.message);
    process.exit(1);
  });

module.exports = app;
