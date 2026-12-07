import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: "620px", textAlign: "center" }}>
        <div className="glass-panel" style={{ padding: "54px 32px" }}>
          <span className="eyebrow">404 • Page Not Found</span>
          <h1 className="section-title" style={{ marginBottom: "12px" }}>
            We Couldn&apos;t Find That Page
          </h1>
          <p style={{ color: "var(--text-secondary)", marginBottom: "28px" }}>
            The beauty product, brand or page you are looking for may have moved. Explore our verified catalogue below.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
            <Link href="/shop" className="btn btn-primary">
              Browse Full Catalogue
            </Link>
            <Link href="/" className="btn btn-outline">
              Return Home
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
