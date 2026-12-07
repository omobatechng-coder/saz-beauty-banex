"use client";

import React, { useState } from "react";
import { CheckCircle2, MessageCircle, Sparkles } from "lucide-react";
import { useEnquiry } from "./EnquiryProvider";
import { buildConsultationWhatsAppUrl } from "@/lib/whatsapp";

const SKIN_TYPES = ["Oily", "Dry", "Combination", "Normal", "Acne-Prone", "Not Sure"];
const CONCERNS = [
  "Acne & Blemishes",
  "Hyperpigmentation / Dark Spots",
  "Dryness & Dehydration",
  "Excess Oil & Large Pores",
  "Dullness & Uneven Tone",
  "Sensitivity & Barrier Repair",
  "Sun Protection (No White Cast)",
  "Fine Lines & Firmness",
];
const SENSITIVITIES = ["Not Sensitive", "Mildly Sensitive", "Very Sensitive / Reactive"];

export function ConsultationClient() {
  const { settings } = useEnquiry();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [skinType, setSkinType] = useState("Combination");
  const [concerns, setConcerns] = useState<string[]>(["Hyperpigmentation / Dark Spots"]);
  const [sensitivity, setSensitivity] = useState("Not Sensitive");
  const [currentRoutine, setCurrentRoutine] = useState("");
  const [goals, setGoals] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const toggleConcern = (c: string) => {
    setConcerns((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const waUrl = buildConsultationWhatsAppUrl({
    phone: settings.whatsapp_number,
    name: name.trim() || "Beauty Client",
    skinType,
    concerns,
    sensitivity,
    currentRoutine,
    goals,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !phone.trim()) {
      setError("Please enter your name and WhatsApp / phone number.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          skin_type: skinType,
          concerns,
          sensitivity,
          current_routine: currentRoutine,
          goals,
          website_hp: websiteHp,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Could not submit consultation.");
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="glass-panel" style={{ padding: "40px 32px", textAlign: "center" }}>
        <CheckCircle2 size={42} color="#1E7E4F" style={{ margin: "0 auto 14px" }} />
        <h2 style={{ fontSize: "32px", marginBottom: "10px" }}>
          Your Skincare Profile Has Been Saved
        </h2>
        <p style={{ color: "var(--text-secondary)", maxWidth: "520px", margin: "0 auto 24px" }}>
          Thank you, <strong>{name}</strong>. For the fastest personalised product recommendations from our Banex specialists, tap below to send your skincare profile straight to our WhatsApp desk.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-lg"
          >
            <MessageCircle size={17} />
            Send Profile to WhatsApp Specialist
          </a>
          <button
            type="button"
            className="btn btn-outline btn-lg"
            onClick={() => setSubmitted(false)}
          >
            Submit Another Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="glass-panel" style={{ padding: "32px" }}>
      <div style={{ marginBottom: "22px" }}>
        <span className="eyebrow">Step-by-Step Skin Assessment</span>
        <h2 style={{ fontSize: "30px" }}>Tell Us About Your Skin</h2>
        <p style={{ margin: "6px 0 0", color: "var(--text-secondary)", fontSize: "14px" }}>
          Complimentary, pressure-free product guidance tailored to your skin type and goals.
        </p>
      </div>

      {/* Honeypot */}
      <input
        type="text"
        name="website_hp"
        value={websiteHp}
        onChange={(e) => setWebsiteHp(e.target.value)}
        style={{ display: "none" }}
        tabIndex={-1}
        autoComplete="off"
      />

      <div className="form-grid" style={{ marginBottom: "18px" }}>
        <div className="form-field">
          <label className="form-label" htmlFor="consult-name">Full Name *</label>
          <input
            id="consult-name"
            className="form-input"
            required
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="consult-phone">WhatsApp / Phone Number *</label>
          <input
            id="consult-phone"
            className="form-input"
            required
            placeholder="+234 ..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      <div className="form-field" style={{ marginBottom: "20px" }}>
        <label className="form-label" htmlFor="consult-email">Email Address (Optional)</label>
        <input
          id="consult-email"
          type="email"
          className="form-input"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="form-field" style={{ marginBottom: "20px" }}>
        <span className="form-label">1. What best describes your skin type?</span>
        <div className="pill-check-grid" style={{ marginTop: "6px" }}>
          {SKIN_TYPES.map((st) => (
            <button
              key={st}
              type="button"
              className={`pill-check-btn ${skinType === st ? "active" : ""}`}
              onClick={() => setSkinType(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="form-field" style={{ marginBottom: "20px" }}>
        <span className="form-label">2. Primary skin concerns (select all that apply)</span>
        <div className="pill-check-grid" style={{ marginTop: "6px" }}>
          {CONCERNS.map((c) => (
            <button
              key={c}
              type="button"
              className={`pill-check-btn ${concerns.includes(c) ? "active" : ""}`}
              onClick={() => toggleConcern(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="form-field" style={{ marginBottom: "20px" }}>
        <span className="form-label">3. Skin sensitivity level</span>
        <div className="pill-check-grid" style={{ marginTop: "6px" }}>
          {SENSITIVITIES.map((s) => (
            <button
              key={s}
              type="button"
              className={`pill-check-btn ${sensitivity === s ? "active" : ""}`}
              onClick={() => setSensitivity(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="form-field" style={{ marginBottom: "18px" }}>
        <label className="form-label" htmlFor="consult-routine">
          4. Products you currently use (optional)
        </label>
        <textarea
          id="consult-routine"
          rows={3}
          className="form-textarea"
          placeholder="E.g. CeraVe Foaming Cleanser, Vitamin C serum..."
          value={currentRoutine}
          onChange={(e) => setCurrentRoutine(e.target.value)}
        />
      </div>

      <div className="form-field" style={{ marginBottom: "22px" }}>
        <label className="form-label" htmlFor="consult-goals">
          5. What results are you hoping to achieve?
        </label>
        <textarea
          id="consult-goals"
          rows={3}
          className="form-textarea"
          placeholder="E.g. Clearer texture, even glow, lightweight daily sunscreen without white cast..."
          value={goals}
          onChange={(e) => setGoals(e.target.value)}
        />
      </div>

      {error && (
        <div style={{ color: "#9C2F3F", fontSize: "13.5px", marginBottom: "14px", fontWeight: 600 }}>
          {error}
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
        <button type="submit" className="btn btn-rose btn-lg" disabled={submitting}>
          <Sparkles size={15} />
          {submitting ? "Submitting..." : "Save & Get Consultation"}
        </button>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-whatsapp btn-lg"
        >
          <MessageCircle size={16} />
          Send Directly on WhatsApp
        </a>
      </div>
    </form>
  );
}
