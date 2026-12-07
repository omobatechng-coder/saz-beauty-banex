"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import type { Brand } from "@/lib/types";

export function BrandsDirectoryClient({ brands }: { brands: Brand[] }) {
  const [search, setSearch] = useState("");
  const [letter, setLetter] = useState("ALL");

  const letters = useMemo(() => {
    const set = new Set<string>();
    brands.forEach((b) => {
      const ch = b.name.charAt(0).toUpperCase();
      set.add(/[A-Z]/.test(ch) ? ch : "#");
    });
    return ["ALL", ...Array.from(set).sort()];
  }, [brands]);

  const filtered = useMemo(() => {
    return brands.filter((b) => {
      const matchSearch =
        !search.trim() ||
        b.name.toLowerCase().includes(search.trim().toLowerCase()) ||
        (b.categories || []).some((c) =>
          c.toLowerCase().includes(search.trim().toLowerCase())
        );
      if (!matchSearch) return false;
      if (letter === "ALL") return true;
      const first = b.name.charAt(0).toUpperCase();
      return letter === "#" ? !/[A-Z]/.test(first) : first === letter;
    });
  }, [brands, search, letter]);

  return (
    <div className="container section-tight">
      <div
        className="glass-panel"
        style={{
          padding: "20px 24px",
          marginBottom: "28px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" }}>
          <div className="search-input-wrap" style={{ maxWidth: "360px", width: "100%" }}>
            <Search size={15} color="#7A6E70" />
            <input
              type="search"
              className="search-input"
              placeholder="Filter brands by name or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearch("")}
                aria-label="Clear brand search"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <span style={{ fontSize: "13.5px", color: "var(--text-secondary)" }}>
            Showing <strong>{filtered.length}</strong> verified {filtered.length === 1 ? "brand" : "brands"}
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {letters.map((l) => (
            <button
              key={l}
              type="button"
              className={`subcat-pill ${letter === l ? "active" : ""}`}
              style={{ padding: "5px 12px", fontSize: "12px" }}
              onClick={() => setLetter(l)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel" style={{ padding: "48px 24px", textAlign: "center" }}>
          <h2 style={{ fontSize: "26px", marginBottom: "8px" }}>No matching brands</h2>
          <p style={{ color: "var(--text-secondary)" }}>
            Try another search term or reset the alphabetical filter.
          </p>
        </div>
      ) : (
        <div className="brands-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))" }}>
          {filtered.map((brand) => (
            <Link key={brand.slug} href={`/brand/${brand.slug}`} className="brand-card">
              <span className="brand-card-name">{brand.name}</span>
              <span className="brand-card-meta">
                {brand.product_count} verified {brand.product_count === 1 ? "product" : "products"}
              </span>
              {brand.categories && brand.categories.length > 0 && (
                <span
                  style={{
                    fontSize: "11px",
                    color: "var(--accent-rose-deep)",
                    marginTop: "8px",
                  }}
                >
                  {brand.categories.slice(0, 3).join(" • ")}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
