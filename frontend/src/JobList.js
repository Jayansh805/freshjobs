import React from "react";

function fmtDate(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const diff = Math.floor((Date.now() - d) / 86400000);
  if (diff === 0) return "today";
  if (diff === 1) return "1d ago";
  if (diff < 30) return `${diff}d ago`;
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

function SkeletonCard() {
  return (
    <div className="card skeleton">
      <div className="sk-line sk-title" />
      <div className="sk-line sk-comp" />
      <div className="sk-tags">
        <div className="sk-tag" />
        <div className="sk-tag" />
        <div className="sk-tag" />
      </div>
    </div>
  );
}

function JobCard({ job }) {
  const { title, comp, url, tags, created_at } = job;
  return (
    <a
      className="card job-card"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <div className="card-top">
        <div className="card-info">
          <h2 className="job-title">{title}</h2>
          <span className="job-comp">{comp}</span>
        </div>
        <span className="job-age">{fmtDate(created_at)}</span>
      </div>
      {tags && tags.length > 0 && (
        <div className="job-tags">
          {tags.slice(0, 6).map((t) => (
            <span key={t} className="job-tag">
              {t}
            </span>
          ))}
          {tags.length > 6 && (
            <span className="job-tag job-tag-more">+{tags.length - 6}</span>
          )}
        </div>
      )}
      <span className="card-arrow">-&gt;</span>
    </a>
  );
}

export default function JobList({ jobs, loading }) {
  if (loading) {
    return (
      <div className="job-list">
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (!jobs || jobs.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">[ ]</div>
        <p>no jobs match your filters</p>
        <p className="empty-hint">try removing some tags or clearing your search</p>
      </div>
    );
  }

  return (
    <div className="job-list">
      {jobs.map((j) => (
        <JobCard key={j.id} job={j} />
      ))}
    </div>
  );
}
