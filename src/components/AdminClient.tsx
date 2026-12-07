"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Edit3,
  Image as ImageIcon,
  Lock,
  LogOut,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { Brand, Bundle, Category, PaginatedProducts, Product, SiteSettings } from "@/lib/types";

interface AdminStatsPayload {
  stats: {
    totalProducts: number;
    verifiedImages: number;
    flaggedImages: number;
    totalBrands: number;
    totalCategories: number;
    totalBundles: number;
    totalConsultations: number;
    totalContacts: number;
  };
  categories: Category[];
  brands: Brand[];
  bundles: Bundle[];
  settings: SiteSettings;
  consultations: Array<{
    id: number;
    name: string;
    phone: string;
    email: string;
    skin_type: string;
    concerns: string;
    sensitivity: string;
    current_routine: string;
    goals: string;
    created_at: string;
  }>;
  contacts: Array<{
    id: number;
    name: string;
    phone: string;
    email: string;
    subject: string;
    message: string;
    created_at: string;
  }>;
}

const EMPTY_PRODUCT_FORM = {
  id: 0,
  name: "",
  brand_name: "",
  category_slug: "skincare",
  subcategory_slug: "",
  product_type: "",
  sku: "",
  size_volume: "",
  main_image: "",
  gallery_text: "",
  image_verified: 1,
  short_description: "",
  description: "",
  ingredients: "",
  usage_instructions: "",
  skin_type: "",
  skin_concern: "",
  availability_status: "Available on Enquiry",
  is_featured: 0,
  is_new_arrival: 0,
};

export function AdminClient({ initialAuthenticated }: { initialAuthenticated: boolean }) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<"products" | "import" | "taxonomy" | "settings" | "inquiries">(
    "products"
  );
  const [adminData, setAdminData] = useState<AdminStatsPayload | null>(null);
  const [productsData, setProductsData] = useState<PaginatedProducts | null>(null);
  const [prodSearch, setProdSearch] = useState("");
  const [prodImageFilter, setProdImageFilter] = useState<"all" | "verified" | "flagged">("all");
  const [prodPage, setProdPage] = useState(1);

  const [editingForm, setEditingForm] = useState<typeof EMPTY_PRODUCT_FORM | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);
  const [announcementsText, setAnnouncementsText] = useState("");

  // Bulk import state
  const [csvText, setCsvText] = useState("");
  const [importResult, setImportResult] = useState<{
    imported: number;
    skipped: number;
    flaggedForImage: number;
    errors: string[];
  } | null>(null);

  // Taxonomy quick-add state
  const [newCatName, setNewCatName] = useState("");
  const [newCatParent, setNewCatParent] = useState("");
  const [newBrandName, setNewBrandName] = useState("");

  const loadAdminOverview = useCallback(async () => {
    const res = await fetch("/api/admin/stats");
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    if (res.ok) {
      const json = (await res.json()) as AdminStatsPayload;
      setAdminData(json);
      setSettingsDraft(json.settings);
      setAnnouncementsText((json.settings.announcements || []).join("\n"));
    }
  }, []);

  const loadProducts = useCallback(async () => {
    const sp = new URLSearchParams({
      page: String(prodPage),
      pageSize: "20",
      sort: "newest",
    });
    if (prodSearch.trim()) sp.set("q", prodSearch.trim());
    if (prodImageFilter !== "all") sp.set("imageStatus", prodImageFilter);
    const res = await fetch(`/api/products?${sp.toString()}`);
    if (res.ok) {
      setProductsData((await res.json()) as PaginatedProducts);
    }
  }, [prodImageFilter, prodPage, prodSearch]);

  useEffect(() => {
    if (authenticated) {
      loadAdminOverview();
      loadProducts();
    }
  }, [authenticated, loadAdminOverview, loadProducts]);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(""), 4000);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const d = await res.json();
      setAuthError(d.error || "Login failed");
      return;
    }
    setAuthenticated(true);
    setPassword("");
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
  };

  const handleUploadImage = async (file: File, onUploaded: (url: string) => void) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    if (res.ok) {
      const d = await res.json();
      onUploaded(d.url);
      flash("Image uploaded successfully.");
    } else {
      const d = await res.json();
      flash(d.error || "Image upload failed.");
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;
    const payload = {
      name: editingForm.name,
      brand_name: editingForm.brand_name,
      category_slug: editingForm.category_slug,
      subcategory_slug: editingForm.subcategory_slug || null,
      product_type: editingForm.product_type,
      sku: editingForm.sku,
      size_volume: editingForm.size_volume,
      main_image: editingForm.main_image,
      gallery_images: editingForm.gallery_text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      image_verified: editingForm.main_image.trim() ? editingForm.image_verified : 0,
      short_description: editingForm.short_description,
      description: editingForm.description,
      ingredients: editingForm.ingredients,
      usage_instructions: editingForm.usage_instructions,
      skin_type: editingForm.skin_type,
      skin_concern: editingForm.skin_concern,
      availability_status: editingForm.availability_status,
      is_featured: editingForm.is_featured,
      is_new_arrival: editingForm.is_new_arrival,
    };

    const isUpdate = editingForm.id > 0;
    const res = await fetch(isUpdate ? `/api/products/${editingForm.id}` : "/api/products", {
      method: isUpdate ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      flash(isUpdate ? "Product updated." : "New product added to catalogue.");
      setEditingForm(null);
      loadProducts();
      loadAdminOverview();
    } else {
      const d = await res.json();
      flash(d.error || "Failed to save product.");
    }
  };

  const handleDeleteProduct = async (id: number, name: string) => {
    if (!window.confirm(`Delete "${name}" from the catalogue?`)) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      flash("Product deleted.");
      loadProducts();
      loadAdminOverview();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    const announcements = announcementsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...settingsDraft, announcements }),
    });
    if (res.ok) {
      flash("Store settings & banners updated live.");
      loadAdminOverview();
    } else {
      flash("Could not save settings.");
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;
    setImportResult(null);
    const isJson = csvText.trim().startsWith("[") || csvText.trim().startsWith("{");
    const res = await fetch("/api/admin/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: isJson ? csvText : JSON.stringify({ csv: csvText }),
    });
    const d = await res.json();
    if (res.ok) {
      setImportResult(d);
      loadProducts();
      loadAdminOverview();
    } else {
      flash(d.error || "Import failed.");
    }
  };

  const openEdit = (p: Product) => {
    setEditingForm({
      id: p.id,
      name: p.name,
      brand_name: p.brand_name,
      category_slug: p.category_slug,
      subcategory_slug: p.subcategory_slug || "",
      product_type: p.product_type,
      sku: p.sku,
      size_volume: p.size_volume,
      main_image: p.main_image,
      gallery_text: (p.gallery_images || []).join("\n"),
      image_verified: p.image_verified,
      short_description: p.short_description,
      description: p.description,
      ingredients: p.ingredients,
      usage_instructions: p.usage_instructions,
      skin_type: p.skin_type,
      skin_concern: p.skin_concern,
      availability_status: p.availability_status,
      is_featured: p.is_featured,
      is_new_arrival: p.is_new_arrival,
    });
  };

  if (!authenticated) {
    return (
      <div className="container section" style={{ maxWidth: "460px" }}>
        <form onSubmit={handleLogin} className="glass-panel" style={{ padding: "36px" }}>
          <div style={{ textAlign: "center", marginBottom: "22px" }}>
            <Lock size={30} color="#9C5F6A" style={{ margin: "0 auto 10px" }} />
            <span className="eyebrow">Protected Access</span>
            <h1 style={{ fontSize: "32px" }}>Catalogue Admin Sign In</h1>
            <p style={{ fontSize: "13.5px", color: "var(--text-secondary)", marginTop: "6px" }}>
              Manage Saz Beauty Banex products, bulk CSV imports, brands, categories and WhatsApp settings.
            </p>
          </div>

          <div className="form-field" style={{ marginBottom: "14px" }}>
            <label className="form-label" htmlFor="admin-user">Username</label>
            <input
              id="admin-user"
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-field" style={{ marginBottom: "18px" }}>
            <label className="form-label" htmlFor="admin-pass">Password</label>
            <input
              id="admin-pass"
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              required
            />
          </div>
          {authError && (
            <div style={{ color: "#9C2F3F", fontSize: "13px", fontWeight: 600, marginBottom: "12px" }}>
              {authError}
            </div>
          )}
          <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
            Sign In to Admin CMS
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="container admin-shell">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "14px",
          marginBottom: "24px",
        }}
      >
        <div>
          <span className="eyebrow">SAZ BEAUTY BANEX CMS</span>
          <h1 className="section-title" style={{ fontSize: "36px" }}>
            Catalogue &amp; Store Administration
          </h1>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
          <LogOut size={14} /> Sign Out
        </button>
      </div>

      {statusMsg && (
        <div
          className="glass-panel"
          style={{
            padding: "12px 18px",
            marginBottom: "18px",
            borderColor: "#1E7E4F",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "14px",
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={16} color="#1E7E4F" />
          {statusMsg}
        </div>
      )}

      {/* Dashboard Metrics */}
      {adminData && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.totalProducts.toLocaleString()}</div>
            <div className="stat-label">Total Catalogue Products</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.verifiedImages.toLocaleString()}</div>
            <div className="stat-label">Verified Original Photos</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.flaggedImages}</div>
            <div className="stat-label">Flagged for Image Completion</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.totalBrands}</div>
            <div className="stat-label">Active Verified Brands</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab ${tab === "products" ? "active" : ""}`}
          onClick={() => setTab("products")}
        >
          Products Manager
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "import" ? "active" : ""}`}
          onClick={() => setTab("import")}
        >
          Bulk CSV / JSON Import &amp; Export
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "taxonomy" ? "active" : ""}`}
          onClick={() => setTab("taxonomy")}
        >
          Categories, Brands &amp; Bundles
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "settings" ? "active" : ""}`}
          onClick={() => setTab("settings")}
        >
          WhatsApp, Store Info &amp; Banners
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "inquiries" ? "active" : ""}`}
          onClick={() => setTab("inquiries")}
        >
          Consultations &amp; Messages (
          {(adminData?.stats.totalConsultations || 0) + (adminData?.stats.totalContacts || 0)})
        </button>
      </div>

      {/* TAB 1: PRODUCTS MANAGER */}
      {tab === "products" && (
        <div>
          {editingForm ? (
            <form onSubmit={handleSaveProduct} className="glass-panel" style={{ padding: "28px", marginBottom: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
                <h2 style={{ fontSize: "28px" }}>
                  {editingForm.id ? "Edit Product" : "Add Verified Product"}
                </h2>
                <button type="button" className="btn btn-soft btn-sm" onClick={() => setEditingForm(null)}>
                  Cancel
                </button>
              </div>

              <div className="form-grid" style={{ marginBottom: "14px" }}>
                <div className="form-field">
                  <label className="form-label">Product Name *</label>
                  <input
                    className="form-input"
                    required
                    value={editingForm.name}
                    onChange={(e) => setEditingForm({ ...editingForm, name: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Brand Name *</label>
                  <input
                    className="form-input"
                    required
                    value={editingForm.brand_name}
                    onChange={(e) => setEditingForm({ ...editingForm, brand_name: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={editingForm.category_slug}
                    onChange={(e) => setEditingForm({ ...editingForm, category_slug: e.target.value })}
                  >
                    {(adminData?.categories || [])
                      .filter((c) => c.parent_id === null)
                      .map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Subcategory</label>
                  <select
                    className="form-select"
                    value={editingForm.subcategory_slug}
                    onChange={(e) => setEditingForm({ ...editingForm, subcategory_slug: e.target.value })}
                  >
                    <option value="">None</option>
                    {(adminData?.categories || [])
                      .filter((c) => c.parent_id !== null)
                      .map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.parent_name} → {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Product Type</label>
                  <input
                    className="form-input"
                    placeholder="e.g. Serum, Foundation, Cleanser"
                    value={editingForm.product_type}
                    onChange={(e) => setEditingForm({ ...editingForm, product_type: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">SKU / Barcode</label>
                  <input
                    className="form-input"
                    value={editingForm.sku}
                    onChange={(e) => setEditingForm({ ...editingForm, sku: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Size / Volume</label>
                  <input
                    className="form-input"
                    placeholder="e.g. 30 ml, 236 ml"
                    value={editingForm.size_volume}
                    onChange={(e) => setEditingForm({ ...editingForm, size_volume: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Availability Status</label>
                  <select
                    className="form-select"
                    value={editingForm.availability_status}
                    onChange={(e) => setEditingForm({ ...editingForm, availability_status: e.target.value })}
                  >
                    <option>Available on Enquiry</option>
                    <option>In Store — Banex Plaza</option>
                    <option>Limited Stock</option>
                    <option>Pre-Order Only</option>
                  </select>
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: "14px" }}>
                <label className="form-label">
                  Original Product Photograph URL (Leave blank to flag for image completion — never use stock photos)
                </label>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <input
                    className="form-input"
                    style={{ flex: 1 }}
                    placeholder="https://... or /uploads/..."
                    value={editingForm.main_image}
                    onChange={(e) => setEditingForm({ ...editingForm, main_image: e.target.value })}
                  />
                  <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                    <Upload size={14} /> Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleUploadImage(file, (url) =>
                            setEditingForm((prev) => (prev ? { ...prev, main_image: url, image_verified: 1 } : prev))
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: "14px" }}>
                <label className="form-label">Short Description</label>
                <input
                  className="form-input"
                  value={editingForm.short_description}
                  onChange={(e) => setEditingForm({ ...editingForm, short_description: e.target.value })}
                />
              </div>

              <div className="form-field" style={{ marginBottom: "14px" }}>
                <label className="form-label">Full Product Description (No Prices)</label>
                <textarea
                  rows={3}
                  className="form-textarea"
                  value={editingForm.description}
                  onChange={(e) => setEditingForm({ ...editingForm, description: e.target.value })}
                />
              </div>

              <div className="form-grid" style={{ marginBottom: "14px" }}>
                <div className="form-field">
                  <label className="form-label">Verified Ingredients</label>
                  <textarea
                    rows={2}
                    className="form-textarea"
                    value={editingForm.ingredients}
                    onChange={(e) => setEditingForm({ ...editingForm, ingredients: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Usage Instructions</label>
                  <textarea
                    rows={2}
                    className="form-textarea"
                    value={editingForm.usage_instructions}
                    onChange={(e) => setEditingForm({ ...editingForm, usage_instructions: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", marginBottom: "20px", fontSize: "14px" }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <input
                    type="checkbox"
                    checked={editingForm.is_featured === 1}
                    onChange={(e) => setEditingForm({ ...editingForm, is_featured: e.target.checked ? 1 : 0 })}
                  />
                  Featured on Homepage
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <input
                    type="checkbox"
                    checked={editingForm.is_new_arrival === 1}
                    onChange={(e) => setEditingForm({ ...editingForm, is_new_arrival: e.target.checked ? 1 : 0 })}
                  />
                  Mark as New Arrival
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <input
                    type="checkbox"
                    checked={editingForm.image_verified === 1}
                    onChange={(e) => setEditingForm({ ...editingForm, image_verified: e.target.checked ? 1 : 0 })}
                  />
                  Original Photograph Verified
                </label>
              </div>

              <button type="submit" className="btn btn-primary">
                Save Product
              </button>
            </form>
          ) : (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  flexWrap: "wrap",
                  marginBottom: "16px",
                }}
              >
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                  <div className="search-input-wrap" style={{ width: "280px" }}>
                    <Search size={15} color="#7A6E70" />
                    <input
                      type="search"
                      className="search-input"
                      placeholder="Search by name, brand, SKU..."
                      value={prodSearch}
                      onChange={(e) => {
                        setProdSearch(e.target.value);
                        setProdPage(1);
                      }}
                    />
                  </div>
                  <select
                    className="select-control"
                    style={{ width: "auto" }}
                    value={prodImageFilter}
                    onChange={(e) => {
                      setProdImageFilter(e.target.value as "all" | "verified" | "flagged");
                      setProdPage(1);
                    }}
                  >
                    <option value="all">All Photo Statuses</option>
                    <option value="verified">Verified Original Photos</option>
                    <option value="flagged">Flagged for Image Completion</option>
                  </select>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setEditingForm({ ...EMPTY_PRODUCT_FORM })}
                >
                  <Plus size={14} /> Add New Product
                </button>
              </div>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Photo</th>
                      <th>Product</th>
                      <th>Brand</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(productsData?.items || []).map((p) => (
                      <tr key={p.id}>
                        <td>
                          {p.main_image ? (
                            <img
                              src={p.main_image}
                              alt={p.name}
                              style={{
                                width: "44px",
                                height: "44px",
                                objectFit: "contain",
                                borderRadius: "6px",
                                border: "1px solid var(--border-hairline)",
                                padding: "2px",
                              }}
                            />
                          ) : (
                            <span className="badge badge-rose">
                              <ImageIcon size={12} style={{ marginRight: "4px" }} /> Pending
                            </span>
                          )}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                            SKU: {p.sku || "—"} {p.size_volume ? `• ${p.size_volume}` : ""}
                          </div>
                        </td>
                        <td>{p.brand_name}</td>
                        <td>
                          {p.category_name}
                          {p.subcategory_name ? ` / ${p.subcategory_name}` : ""}
                        </td>
                        <td>
                          {p.is_featured === 1 && <span className="badge badge-champagne">Featured</span>}{" "}
                          {p.is_new_arrival === 1 && <span className="badge badge-rose">New</span>}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ padding: "6px 10px" }}
                              onClick={() => openEdit(p)}
                            >
                              <Edit3 size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-soft btn-sm"
                              style={{ padding: "6px 10px" }}
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {productsData && productsData.totalPages > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="page-btn"
                    disabled={prodPage <= 1}
                    onClick={() => setProdPage((p) => p - 1)}
                  >
                    Prev
                  </button>
                  <span style={{ fontSize: "13px", padding: "0 10px" }}>
                    Page {productsData.page} of {productsData.totalPages} ({productsData.total} items)
                  </span>
                  <button
                    type="button"
                    className="page-btn"
                    disabled={prodPage >= productsData.totalPages}
                    onClick={() => setProdPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: BULK IMPORT & EXPORT (3,000+ Catalogue Scale) */}
      {tab === "import" && (
        <div className="glass-panel" style={{ padding: "28px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
            <div>
              <h2 style={{ fontSize: "28px" }}>Bulk Catalogue Import &amp; Export</h2>
              <p style={{ margin: "4px 0 0", color: "var(--text-secondary)", fontSize: "14px" }}>
                Upload verified CSV or JSON supplier sheets to expand effortlessly beyond 3,000+ products. Duplicate SKUs/names are skipped automatically, and rows without genuine photo URLs are flagged for image completion.
              </p>
            </div>
            <a href="/api/admin/import" className="btn btn-outline btn-sm">
              <Download size={14} /> Export Current Catalogue CSV
            </a>
          </div>

          <form onSubmit={handleBulkImport}>
            <div style={{ marginBottom: "12px", display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              <label className="btn btn-soft btn-sm" style={{ cursor: "pointer" }}>
                <Upload size={14} /> Load .CSV or .JSON File
                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    f.text().then(setCsvText);
                  }}
                />
              </label>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setCsvText(
                    `sku,name,brand_name,category_slug,subcategory_slug,product_type,size_volume,main_image,short_description,description\nSB-DEMO-01,"Hydrating Facial Cleanser","CeraVe",skincare,facial-cleansers,Facial Cleanser,236 ml,"","Gentle non-foaming cleanser with ceramides and hyaluronic acid.","CeraVe Hydrating Facial Cleanser cleanses and refreshes the skin without stripping moisture."`
                  )
                }
              >
                Load CSV Template Example
              </button>
            </div>

            <textarea
              rows={9}
              className="form-textarea"
              placeholder="Paste CSV (headers: sku,name,brand_name,category_slug,subcategory_slug,product_type,size_volume,main_image,short_description,description) or JSON array..."
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              style={{ fontFamily: "monospace", fontSize: "12.5px", marginBottom: "14px" }}
            />

            <button type="submit" className="btn btn-primary">
              Run Verified Bulk Import
            </button>
          </form>

          {importResult && (
            <div className="pdp-info-box" style={{ marginTop: "18px" }}>
              <strong>Import Complete:</strong> {importResult.imported} imported •{" "}
              {importResult.skipped} duplicates/skipped • {importResult.flaggedForImage} flagged for original photo completion.
              {importResult.errors.length > 0 && (
                <ul style={{ marginTop: "8px", fontSize: "12.5px", color: "#9C2F3F" }}>
                  {importResult.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TAXONOMY */}
      {tab === "taxonomy" && adminData && (
        <div className="form-grid">
          <div className="glass-panel" style={{ padding: "24px" }}>
            <h2 style={{ fontSize: "26px", marginBottom: "12px" }}>Add Category / Subcategory</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "18px" }}>
              <input
                className="form-input"
                placeholder="Category name (e.g. Fragrances)"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
              />
              <select
                className="form-select"
                value={newCatParent}
                onChange={(e) => setNewCatParent(e.target.value)}
              >
                <option value="">Top-Level Category</option>
                {adminData.categories
                  .filter((c) => c.parent_id === null)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      Subcategory of {c.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={async () => {
                  if (!newCatName.trim()) return;
                  const res = await fetch("/api/admin/taxonomy", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      type: "category",
                      name: newCatName,
                      parent_id: newCatParent || null,
                    }),
                  });
                  if (res.ok) {
                    setNewCatName("");
                    flash("Category created.");
                    loadAdminOverview();
                  }
                }}
              >
                Create Category
              </button>
            </div>
            <div style={{ maxHeight: "260px", overflowY: "auto", fontSize: "13px" }}>
              {adminData.categories.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 0",
                    borderBottom: "1px solid var(--border-hairline)",
                  }}
                >
                  <span>
                    {c.parent_name ? `${c.parent_name} → ` : ""}
                    <strong>{c.name}</strong>
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>{c.product_count} products</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel" style={{ padding: "24px" }}>
            <h2 style={{ fontSize: "26px", marginBottom: "12px" }}>Add Brand</h2>
            <div style={{ display: "flex", gap: "10px", marginBottom: "18px" }}>
              <input
                className="form-input"
                placeholder="Brand name (e.g. MAC Cosmetics)"
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={async () => {
                  if (!newBrandName.trim()) return;
                  const res = await fetch("/api/admin/taxonomy", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ type: "brand", name: newBrandName }),
                  });
                  if (res.ok) {
                    setNewBrandName("");
                    flash("Brand created.");
                    loadAdminOverview();
                  }
                }}
              >
                Add
              </button>
            </div>
            <div style={{ maxHeight: "260px", overflowY: "auto", fontSize: "13px" }}>
              {adminData.brands.map((b) => (
                <div
                  key={b.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 0",
                    borderBottom: "1px solid var(--border-hairline)",
                  }}
                >
                  <strong>{b.name}</strong>
                  <span style={{ color: "var(--text-muted)" }}>{b.product_count} products</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STORE SETTINGS, WHATSAPP & BANNERS */}
      {tab === "settings" && settingsDraft && (
        <form onSubmit={handleSaveSettings} className="glass-panel" style={{ padding: "28px" }}>
          <h2 style={{ fontSize: "28px", marginBottom: "18px" }}>
            Store Contact, WhatsApp &amp; Homepage Banners
          </h2>

          <div className="form-grid" style={{ marginBottom: "16px" }}>
            <div className="form-field">
              <label className="form-label">Official WhatsApp Number (Used across entire site)</label>
              <input
                className="form-input"
                value={settingsDraft.whatsapp_number}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsapp_number: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Telephone Number</label>
              <input
                className="form-input"
                value={settingsDraft.phone_number}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, phone_number: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Store Address</label>
              <input
                className="form-input"
                value={settingsDraft.store_address}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, store_address: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Opening Hours</label>
              <input
                className="form-input"
                value={settingsDraft.opening_hours}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, opening_hours: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Contact Email (Optional)</label>
              <input
                className="form-input"
                value={settingsDraft.email}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Instagram URL</label>
              <input
                className="form-input"
                value={settingsDraft.instagram_url}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, instagram_url: e.target.value })}
              />
            </div>
          </div>

          <div className="form-field" style={{ marginBottom: "14px" }}>
            <label className="form-label">Homepage Hero Headline</label>
            <input
              className="form-input"
              value={settingsDraft.hero_headline}
              onChange={(e) => setSettingsDraft({ ...settingsDraft, hero_headline: e.target.value })}
            />
          </div>

          <div className="form-field" style={{ marginBottom: "14px" }}>
            <label className="form-label">Homepage Hero Subheadline</label>
            <textarea
              rows={2}
              className="form-textarea"
              value={settingsDraft.hero_subheadline}
              onChange={(e) => setSettingsDraft({ ...settingsDraft, hero_subheadline: e.target.value })}
            />
          </div>

          <div className="form-field" style={{ marginBottom: "14px" }}>
            <label className="form-label">Hero Campaign Banner Image</label>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <input
                className="form-input"
                style={{ flex: 1 }}
                value={settingsDraft.hero_image}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, hero_image: e.target.value })}
              />
              <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                <Upload size={14} /> Upload Banner
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      handleUploadImage(f, (url) =>
                        setSettingsDraft((prev) => (prev ? { ...prev, hero_image: url } : prev))
                      );
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div className="form-field" style={{ marginBottom: "20px" }}>
            <label className="form-label">Rotating Announcement Bar Messages (one per line)</label>
            <textarea
              rows={4}
              className="form-textarea"
              value={announcementsText}
              onChange={(e) => setAnnouncementsText(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary">
            Save Store Settings
          </button>
        </form>
      )}

      {/* TAB 5: CUSTOMER CONSULTATIONS & MESSAGES */}
      {tab === "inquiries" && adminData && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div className="glass-panel" style={{ padding: "24px" }}>
            <h2 style={{ fontSize: "26px", marginBottom: "14px" }}>
              Free Skincare Consultations ({adminData.consultations.length})
            </h2>
            {adminData.consultations.length === 0 ? (
              <p style={{ color: "var(--text-muted)" }}>No consultations submitted yet.</p>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Skin Type</th>
                      <th>Concerns</th>
                      <th>Goals</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminData.consultations.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.name}</strong>
                          <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{c.phone}</div>
                        </td>
                        <td>{c.skin_type}</td>
                        <td>{c.concerns}</td>
                        <td>{c.goals || "—"}</td>
                        <td>{c.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="glass-panel" style={{ padding: "24px" }}>
            <h2 style={{ fontSize: "26px", marginBottom: "14px" }}>
              Contact Messages ({adminData.contacts.length})
            </h2>
            {adminData.contacts.length === 0 ? (
              <p style={{ color: "var(--text-muted)" }}>No contact messages yet.</p>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Subject</th>
                      <th>Message</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminData.contacts.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <strong>{m.name}</strong>
                          <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                            {m.phone || m.email}
                          </div>
                        </td>
                        <td>{m.subject}</td>
                        <td>{m.message}</td>
                        <td>{m.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
