import React, { useState, useEffect, useCallback } from "react";
import JobList from "./JobList";
import "./App.css";

const API = process.env.REACT_APP_API_URL || "http://localhost:4000";

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [tags, setTags] = useState([]);
  const [selTags, setSelTags] = useState([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const LIMIT = 20;

  const fetchTags = useCallback(async () => {
    try {
      const r = await fetch(`${API}/api/tags`);
      const d = await r.json();
      setTags(d);
    } catch (_) {}
  }, []);

  const fetchJobs = useCallback(async (pg, tgs, query) => {
    setLoading(true);
    setErr(null);
    try {
      const params = new URLSearchParams({ page: pg, limit: LIMIT });
      if (query.trim()) params.set("q", query.trim());
      tgs.forEach((t) => params.append("tag", t));
      const r = await fetch(`${API}/api/jobs?${params}`);
      if (!r.ok) throw new Error("fetch failed");
      const d = await r.json();
      setJobs(d.jobs);
      setTotal(d.total);
    } catch (e) {
      setErr("Could not load jobs. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTags();
  }, [fetchTags]);

  useEffect(() => {
    fetchJobs(page, selTags, q);
  }, [page, selTags, fetchJobs]); // q search triggers via button

  const onTagClick = (tag) => {
    setPage(1);
    setSelTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const onSearch = () => {
    setPage(1);
    fetchJobs(1, selTags, q);
  };

  const onClear = () => {
    setSelTags([]);
    setQ("");
    setPage(1);
    fetchJobs(1, [], "");
  };

  const pages = Math.ceil(total / LIMIT);

  return (
    <div className="app">
      <header className="hdr">
        <div className="hdr-inner">
          <div className="hdr-brand">
            <span className="brand-dot" />
            <h1>freshjobs</h1>
            <span className="brand-sub">entry-level tech roles</span>
          </div>
          <div className="hdr-search">
            <input
              className="search-inp"
              type="text"
              placeholder="title or company..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSearch()}
            />
            <button className="btn-search" onClick={onSearch}>
              search
            </button>
          </div>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-hd">
            <span>filter by skill</span>
            {(selTags.length > 0 || q) && (
              <button className="btn-clear" onClick={onClear}>
                clear
              </button>
            )}
          </div>
          <div className="tag-grid">
            {tags.map(({ tag, cnt }) => (
              <button
                key={tag}
                className={`tag-btn ${selTags.includes(tag) ? "active" : ""}`}
                onClick={() => onTagClick(tag)}
              >
                <span className="tag-name">{tag}</span>
                <span className="tag-cnt">{cnt}</span>
              </button>
            ))}
          </div>
        </aside>

        <main className="main">
          <div className="main-hd">
            <span className="results-ct">
              {loading ? "loading..." : `${total} results`}
            </span>
            {selTags.length > 0 && (
              <div className="active-tags">
                {selTags.map((t) => (
                  <span key={t} className="active-tag" onClick={() => onTagClick(t)}>
                    {t} x
                  </span>
                ))}
              </div>
            )}
          </div>

          {err && <div className="err-msg">{err}</div>}

          <JobList jobs={jobs} loading={loading} />

          {pages > 1 && (
            <div className="pagination">
              <button
                className="pg-btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                prev
              </button>
              <span className="pg-info">
                {page} / {pages}
              </span>
              <button
                className="pg-btn"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
              >
                next
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
