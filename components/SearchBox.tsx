"use client";

import { type FormEvent } from "react";

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  loading: boolean;
  status: string | null;
  error: boolean;
}

export default function SearchBox({
  value,
  onChange,
  onSubmit,
  loading,
  status,
  error,
}: SearchBoxProps) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!loading && value.trim()) onSubmit();
  }

  return (
    <div className="overlay">
      <form className="search-card" onSubmit={handleSubmit}>
        <div className="search-row">
          <input
            type="text"
            placeholder='e.g. "recycling points with electric waste container"'
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label="Search query"
          />
          <button type="submit" disabled={loading || !value.trim()}>
            {loading ? "Searching…" : "Search"}
          </button>
        </div>
        {status && <div className={`status${error ? " error" : ""}`}>{status}</div>}
        <div className="hint">Searches the area currently shown on the map.</div>
      </form>
    </div>
  );
}
