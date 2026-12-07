"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Product Availability Enquiry");
  const [message, setMessage] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !message.trim()) {
      setError("Please fill in your name and message.");
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setError("Please provide either a phone/WhatsApp number or an email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          subject,
          message,
          website_hp: websiteHp,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Unable to send your message.");
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="glass-panel" style={{ padding: "36px", textAlign: "center" }}>
        <CheckCircle2 size={40} color="#1E7E4F" style={{ margin: "0 auto 12px" }} />
        <h2 style={{ fontSize: "28px", marginBottom: "8px" }}>Message Received</h2>
        <p style={{ color: "var(--text-secondary)", marginBottom: "20px" }}>
          Thank you for reaching out to Saz Beauty Banex. Our team will respond shortly.
        </p>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            setSent(false);
            setMessage("");
          }}
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="glass-panel" style={{ padding: "32px" }}>
      <span className="eyebrow">Direct Message</span>
      <h2 style={{ fontSize: "30px", marginBottom: "18px" }}>Send Us a Note</h2>

      <input
        type="text"
        name="website_hp"
        value={websiteHp}
        onChange={(e) => setWebsiteHp(e.target.value)}
        style={{ display: "none" }}
        tabIndex={-1}
        autoComplete="off"
      />

      <div className="form-grid" style={{ marginBottom: "16px" }}>
        <div className="form-field">
          <label className="form-label" htmlFor="contact-name">Full Name *</label>
          <input
            id="contact-name"
            className="form-input"
            required
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="contact-phone">WhatsApp / Phone Number</label>
          <input
            id="contact-phone"
            className="form-input"
            placeholder="+234 ..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      <div className="form-grid" style={{ marginBottom: "16px" }}>
        <div className="form-field">
          <label className="form-label" htmlFor="contact-email">Email Address</label>
          <input
            id="contact-email"
            type="email"
            className="form-input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="contact-subject">Subject</label>
          <select
            id="contact-subject"
            className="form-select"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option>Product Availability Enquiry</option>
            <option>Shade Matching / Skincare Advice</option>
            <option>Bulk / Bridal / Gift Order</option>
            <option>Store Visit &amp; Pickup</option>
            <option>General Enquiry</option>
          </select>
        </div>
      </div>

      <div className="form-field" style={{ marginBottom: "18px" }}>
        <label className="form-label" htmlFor="contact-message">Message *</label>
        <textarea
          id="contact-message"
          rows={5}
          className="form-textarea"
          required
          placeholder="Tell us the products, brands or questions you have in mind..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      {error && (
        <div style={{ color: "#9C2F3F", fontSize: "13.5px", fontWeight: 600, marginBottom: "14px" }}>
          {error}
        </div>
      )}

      <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
        <Send size={15} />
        {submitting ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
