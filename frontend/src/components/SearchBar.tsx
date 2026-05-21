import { useState, type FormEvent } from "react";

type Props = {
  onSearch: (query: string) => void;
  loading: boolean;
};

export default function SearchBar({ onSearch, loading }: Props) {
  const [value, setValue] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const q = value.trim();
    if (q) onSearch(q);
  }

  return (
    <form onSubmit={handleSubmit} className="search-bar">
      <input
        type="text"
        placeholder="Search for an artist, track or album..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={loading}
        autoFocus
      />
      <button type="submit" disabled={loading || !value.trim()}>
        {loading ? "Searching…" : "Search"}
      </button>
    </form>
  );
}