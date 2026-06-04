const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
});

const schema = `
  CREATE TABLE IF NOT EXISTS jobs (
    id          VARCHAR PRIMARY KEY,
    title       VARCHAR NOT NULL,
    comp        VARCHAR NOT NULL,
    url         VARCHAR NOT NULL,
    tags        TEXT[]  DEFAULT '{}',
    created_at  TIMESTAMP DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS idx_jobs_tags ON jobs USING GIN (tags);
  CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs (created_at DESC);
`;

async function initDb() {
  const c = await pool.connect();
  try {
    await c.query(schema);
    console.log("db ready");
  } finally {
    c.release();
  }
}

module.exports = { pool, initDb };
