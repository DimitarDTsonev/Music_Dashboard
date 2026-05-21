import { useEffect, useState } from "react";
import type { SearchHistoryItem } from "../types";
import { getSearchHistory } from "../services/api";
import { ChevronDown } from "./Icons";

type Props = {
  onSelectSearch: (query: string) => void;
};

export default function SearchHistory({ onSelectSearch }: Props) {
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await getSearchHistory();
      setHistory(data.slice(0, 10));
    } catch (error) {
      console.error("Failed to load search history:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || history.length === 0) return null;

  return (
    <div className="search-history">
      <button
        className="search-history-toggle"
        onClick={() => setExpanded(!expanded)}
      >
        <span>Recent Searches</span>
        <ChevronDown />
      </button>

      {expanded && (
        <div className="search-history-list">
          {history.map((item) => (
            <button
              key={item.id}
              className="search-history-item"
              onClick={() => {
                onSelectSearch(item.query);
                setExpanded(false);
              }}
            >
              <span className="search-query">{item.query}</span>
              <span className="search-count">{item.resultCount} results</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
