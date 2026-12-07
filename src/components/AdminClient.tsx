"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Image as ImageIcon,
  Lock,
  LogOut,
  PackageCheck,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import type {
  Brand,
  Bundle,
  Category,
  DiscoveryCandidate,
  MarketTrend,
  PaginatedProducts,
  Product,
  SiteSettings,
  StockStatus,
} from "@/lib/types";
import { formatStockStatusLabel } from "@/lib/types";

interface AdminStatsPayload {
  stats: {
    totalProducts: number;
    verifiedImages: number;
    flaggedImages: number;
    awaitingInfoVerification: number;
    confirmedAvailable: number;
    confirmationRequired: number;
    restockingNeeded: number;
    discontinued: number;
    totalBrands: number;
    totalCategories: number;
    totalBundles: number;
    totalConsultations: number;
    totalContacts: number;
    pendingDiscoveries: number;
    byCategory: { slug: string; name: string; count: number }[];
    topBrands: { slug: string; name: string; count: number }[];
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

interface IntelligencePayload {
  marketTrends: MarketTrend[];
  discoveryCandidates: DiscoveryCandidate[];
  demandReport: {
    trendingMarketProducts: Product[];
    increasingCustomerDemand: Product[];
    recentlyAdded: Product[];
    needingStockConfirmation: Product[];
    decliningInterest: Product[];
    risingCategories: {
      slug: string;
      name: string;
      product_count: number;
      avg_interest: number;
      total_enquiries: number;
    }[];
    growingBrands: {
      slug: string;
      name: string;
      product_count: number;
      avg_interest: number;
      total_enquiries: number;
    }[];
  };
  customerAnalytics: {
    totalSearches: number;
    whatsappEnquiriesTotal: number;
    listAdditionsTotal: number;
    topSearches: { term: string; searches: number; avg_results: number; last_searched: string }[];
    failedSearches: { term: string; searches: number; last_searched: string }[];
    mostViewedProducts: Product[];
    mostRequestedProducts: Product[];
    popularCategories: { slug: string; views: number }[];
    popularBrands: { slug: string; views: number }[];
  };
  duplicateAlerts: {
    dupSkus: { sku: string; count: number; names: string }[];
    dupNames: { brand_name: string; norm_name: string; count: number; ids: string }[];
    totalAlerts: number;
  };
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
  info_verified: 1,
  short_description: "",
  description: "",
  ingredients: "",
  usage_instructions: "",
  skin_type: "",
  skin_concern: "",
  stock_status: "confirmation_required" as StockStatus,
  supplier_name: "",
  supplier_contact: "",
  restock_flag: 0,
  source_name: "Admin Verified Entry",
  source_url: "",
  is_featured: 0,
  is_new_arrival: 0,
};

type AdminTab =
  | "products"
  | "stock"
  | "intelligence"
  | "analytics"
  | "import"
  | "taxonomy"
  | "settings"
  | "inquiries";

export function AdminClient({
  initialAuthenticated,
  adminConfigured = true,
}: {
  initialAuthenticated: boolean;
  adminConfigured?: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<AdminTab>("products");
  const [adminData, setAdminData] = useState<AdminStatsPayload | null>(null);
  const [intelData, setIntelData] = useState<IntelligencePayload | null>(null);
  const [productsData, setProductsData] = useState<PaginatedProducts | null>(null);

  const [prodSearch, setProdSearch] = useState("");
  const [prodImageFilter, setProdImageFilter] = useState<"all" | "verified" | "flagged">("all");
  const [prodInfoFilter, setProdInfoFilter] = useState<"all" | "verified" | "unverified">("all");
  const [prodStockFilter, setProdStockFilter] = useState<string>("all");
  const [prodPage, setProdPage] = useState(1);

  const [editingForm, setEditingForm] = useState<typeof EMPTY_PRODUCT_FORM | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);
  const [announcementsText, setAnnouncementsText] = useState("");

  // Stock Sync
  const [stockSyncCsv, setStockSyncCsv] = useState("");
  const [supplierDrafts, setSupplierDrafts] = useState<Record<number, string>>({});

  // Bulk import state
  const [csvText, setCsvText] = useState("");
  const [importResult, setImportResult] = useState<{
    imported: number;
    skipped: number;
    flaggedForImage: number;
    errors: string[];
  } | null>(null);

  // Market Trend & Discovery Candidate forms
  const [newTrendKw, setNewTrendKw] = useState("");
  const [newTrendCat, setNewTrendCat] = useState("skincare");
  const [newTrendScore, setNewTrendScore] = useState(85);
  const [newTrendSource, setNewTrendSource] = useState("Google Search Nigeria");

  const [candForm, setCandForm] = useState({
    name: "",
    brand_name: "",
    category_slug: "skincare",
    product_type: "",
    size_volume: "",
    main_image: "",
    description: "",
    source_name: "Nigerian Retail Research",
    source_url: "",
    search_interest_score: 85,
  });

  // Taxonomy quick-add state
  const [newCatName, setNewCatName] = useState("");
  const [newCatParent, setNewCatParent] = useState("");
  const [newBrandName, setNewBrandName] = useState("");

  const flash = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(""), 4500);
  };

  const loadAdminOverview = useCallback(async () => {
    const [statsRes, intelRes] = await Promise.all([
      fetch("/api/admin/stats"),
      fetch("/api/admin/intelligence"),
    ]);
    if (statsRes.status === 401 || intelRes.status === 401) {
      setAuthenticated(false);
      return;
    }
    if (statsRes.ok) {
      const json = (await statsRes.json()) as AdminStatsPayload;
      setAdminData(json);
      setSettingsDraft(json.settings);
      setAnnouncementsText((json.settings.announcements || []).join("\n"));
    }
    if (intelRes.ok) {
      setIntelData((await intelRes.json()) as IntelligencePayload);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    const sp = new URLSearchParams({
      page: String(prodPage),
      pageSize: "20",
      sort: "newest",
      track: "0",
    });
    if (prodSearch.trim()) sp.set("q", prodSearch.trim());
    if (prodImageFilter !== "all") sp.set("imageStatus", prodImageFilter);
    if (prodInfoFilter !== "all") sp.set("infoStatus", prodInfoFilter);
    if (prodStockFilter !== "all") sp.set("stockStatus", prodStockFilter);
    const res = await fetch(`/api/products?${sp.toString()}`);
    if (res.ok) {
      setProductsData((await res.json()) as PaginatedProducts);
    }
  }, [prodImageFilter, prodInfoFilter, prodPage, prodSearch, prodStockFilter]);

  useEffect(() => {
    if (authenticated) {
      loadAdminOverview();
      loadProducts();
    }
  }, [authenticated, loadAdminOverview, loadProducts]);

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
      info_verified: editingForm.info_verified,
      short_description: editingForm.short_description,
      description: editingForm.description,
      ingredients: editingForm.ingredients,
      usage_instructions: editingForm.usage_instructions,
      skin_type: editingForm.skin_type,
      skin_concern: editingForm.skin_concern,
      stock_status: editingForm.stock_status,
      supplier_name: editingForm.supplier_name,
      supplier_contact: editingForm.supplier_contact,
      restock_flag: editingForm.restock_flag,
      source_name: editingForm.source_name,
      source_url: editingForm.source_url,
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

  const handleQuickStockUpdate = async (
    product: Product,
    nextStatus: StockStatus,
    restockFlag = 0
  ) => {
    const supplierName =
      supplierDrafts[product.id] !== undefined ? supplierDrafts[product.id] : product.supplier_name;
    const res = await fetch("/api/admin/stock-sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: product.id,
        stock_status: nextStatus,
        supplier_name: supplierName,
        restock_flag: restockFlag,
      }),
    });
    if (res.ok) {
      flash(`Updated "${product.name}" → ${formatStockStatusLabel(nextStatus)}`);
      loadProducts();
      loadAdminOverview();
    }
  };

  const handleBulkStockSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockSyncCsv.trim()) return;
    const res = await fetch("/api/admin/stock-sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv: stockSyncCsv }),
    });
    const d = await res.json();
    if (res.ok) {
      flash(`Supplier stock sync complete: ${d.updated} products updated, ${d.notFound} SKU(s) not matched.`);
      setStockSyncCsv("");
      loadProducts();
      loadAdminOverview();
    } else {
      flash(d.error || "Stock sync failed.");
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

  const handleCandidateAction = async (id: number, action: "approve_candidate" | "reject_candidate") => {
    const res = await fetch("/api/admin/intelligence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, id }),
    });
    const d = await res.json();
    if (res.ok) {
      flash(
        action === "approve_candidate"
          ? "Approved & added to catalogue (Stock status set to Confirmation Required)."
          : "Candidate dismissed."
      );
      loadAdminOverview();
      loadProducts();
    } else {
      flash(d.error || "Action failed.");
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
      info_verified: p.info_verified,
      short_description: p.short_description,
      description: p.description,
      ingredients: p.ingredients,
      usage_instructions: p.usage_instructions,
      skin_type: p.skin_type,
      skin_concern: p.skin_concern,
      stock_status: p.stock_status,
      supplier_name: p.supplier_name || "",
      supplier_contact: p.supplier_contact || "",
      restock_flag: p.restock_flag || 0,
      source_name: p.source_name || "",
      source_url: p.source_url || "",
      is_featured: p.is_featured,
      is_new_arrival: p.is_new_arrival,
    });
    setTab("products");
  };

  if (!authenticated) {
    return (
      <div className="container section" style={{ maxWidth: "480px" }}>
        <form onSubmit={handleLogin} className="glass-panel" style={{ padding: "36px" }}>
          <div style={{ textAlign: "center", marginBottom: "22px" }}>
            <Lock size={30} color="#9C5F6A" style={{ margin: "0 auto 10px" }} />
            <span className="eyebrow">Protected Access</span>
            <h1 style={{ fontSize: "32px" }}>Catalogue Admin Sign In</h1>
            <p style={{ fontSize: "13.5px", color: "var(--text-secondary)", marginTop: "6px" }}>
              Manage Saz Beauty Banex catalogue, Nigerian market intelligence, stock verification and WhatsApp settings.
            </p>
          </div>

          {!adminConfigured ? (
            <div
              style={{
                padding: "16px",
                borderRadius: "12px",
                background: "var(--bg-blush)",
                border: "1px solid var(--border-rose)",
                fontSize: "13.5px",
                lineHeight: 1.65,
              }}
            >
              <strong>Administrator Setup Required</strong>
              <p style={{ margin: "8px 0 0", color: "var(--text-secondary)" }}>
                For security, no default administrator password is active. Configure{" "}
                <code>ADMIN_USERNAME</code>, <code>ADMIN_PASSWORD</code> (min 8 characters), and{" "}
                <code>ADMIN_SESSION_SECRET</code> (min 16 random characters) in your hosting environment variables or <code>.env</code> file, then restart the application.
              </p>
            </div>
          ) : (
            <>
              <div className="form-field" style={{ marginBottom: "14px" }}>
                <label className="form-label" htmlFor="admin-user">Username</label>
                <input
                  id="admin-user"
                  className="form-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin username"
                  autoComplete="username"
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
                  autoComplete="current-password"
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
            </>
          )}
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
          <span className="eyebrow">SAZ BEAUTY BANEX • INTELLIGENCE &amp; CATALOGUE CMS</span>
          <h1 className="section-title" style={{ fontSize: "34px" }}>
            Catalogue, Stock &amp; Market Intelligence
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

      {/* Executive KPI Strip */}
      {adminData && (
        <div className="stats-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))" }}>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.totalProducts.toLocaleString()}</div>
            <div className="stat-label">Total Catalogue SKUs</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: "#1B6B42" }}>
              {adminData.stats.confirmedAvailable.toLocaleString()}
            </div>
            <div className="stat-label">Confirmed Available Stock</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.confirmationRequired.toLocaleString()}</div>
            <div className="stat-label">Awaiting Stock Confirmation</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.totalBrands}</div>
            <div className="stat-label">Verified Brands</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.flaggedImages + adminData.stats.awaitingInfoVerification}</div>
            <div className="stat-label">Awaiting Photo / Info Review</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{intelData?.duplicateAlerts.totalAlerts ?? 0}</div>
            <div className="stat-label">Duplicate Alerts</div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab ${tab === "products" ? "active" : ""}`}
          onClick={() => setTab("products")}
        >
          Product Catalogue
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "stock" ? "active" : ""}`}
          onClick={() => setTab("stock")}
        >
          <PackageCheck size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: "5px" }} />
          Stock Management
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "intelligence" ? "active" : ""}`}
          onClick={() => setTab("intelligence")}
        >
          <TrendingUp size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: "5px" }} />
          Market Intelligence &amp; Discovery ({adminData?.stats.pendingDiscoveries || 0})
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "analytics" ? "active" : ""}`}
          onClick={() => setTab("analytics")}
        >
          <BarChart3 size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: "5px" }} />
          Customer Interest &amp; Demand
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "import" ? "active" : ""}`}
          onClick={() => setTab("import")}
        >
          Bulk Import / Export
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "taxonomy" ? "active" : ""}`}
          onClick={() => setTab("taxonomy")}
        >
          Categories &amp; Brands
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "settings" ? "active" : ""}`}
          onClick={() => setTab("settings")}
        >
          WhatsApp &amp; Banners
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

      {/* =====================================================================
          TAB 1: PRODUCT CATALOGUE (Overview + Duplicate Alerts + CRUD)
         ===================================================================== */}
      {tab === "products" && (
        <div>
          {adminData && !editingForm && (
            <div className="form-grid" style={{ marginBottom: "22px" }}>
              <div className="glass-panel" style={{ padding: "20px" }}>
                <h2 style={{ fontSize: "22px", marginBottom: "10px" }}>Products by Department</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13.5px" }}>
                  {adminData.stats.byCategory.map((c) => (
                    <div
                      key={c.slug}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "5px 0",
                        borderBottom: "1px solid var(--border-hairline)",
                      }}
                    >
                      <span>{c.name}</span>
                      <strong>{c.count.toLocaleString()}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-panel" style={{ padding: "20px" }}>
                <h2 style={{ fontSize: "22px", marginBottom: "10px" }}>
                  Top Brands &amp; Data Integrity
                </h2>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "14px" }}>
                  {adminData.stats.topBrands.slice(0, 10).map((b) => (
                    <span key={b.slug} className="badge badge-neutral" style={{ textTransform: "none" }}>
                      {b.name} ({b.count})
                    </span>
                  ))}
                </div>
                {intelData && intelData.duplicateAlerts.totalAlerts > 0 ? (
                  <div
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "var(--bg-blush)",
                      border: "1px solid var(--border-rose)",
                      fontSize: "12.5px",
                    }}
                  >
                    <AlertTriangle size={14} style={{ display: "inline", marginRight: "6px" }} color="#9C5F6A" />
                    <strong>{intelData.duplicateAlerts.totalAlerts} potential duplicate alerts</strong> detected across SKUs/titles.
                  </div>
                ) : (
                  <div style={{ fontSize: "13px", color: "#1B6B42", fontWeight: 600 }}>
                    <CheckCircle2 size={14} style={{ display: "inline", marginRight: "5px" }} />
                    Zero duplicate SKU or brand-name alerts across all {adminData.stats.totalProducts.toLocaleString()} products.
                  </div>
                )}
              </div>
            </div>
          )}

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
                  <label className="form-label">Department *</label>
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
                    placeholder="e.g. Sunscreen, Serum, Body Lotion, Perfume"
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
                    placeholder="e.g. 50 ml, 236 ml, 400 ml"
                    value={editingForm.size_volume}
                    onChange={(e) => setEditingForm({ ...editingForm, size_volume: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Stock Verification Status</label>
                  <select
                    className="form-select"
                    value={editingForm.stock_status}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, stock_status: e.target.value as StockStatus })
                    }
                  >
                    <option value="confirmation_required">Listed — Stock Confirmation Required</option>
                    <option value="confirmed_available">Confirmed Available (Verified Inventory)</option>
                    <option value="restocking_needed">Restocking Flagged</option>
                    <option value="discontinued">Discontinued</option>
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Supplier / Distributor Name</label>
                  <input
                    className="form-input"
                    placeholder="Authorised distributor or supplier"
                    value={editingForm.supplier_name}
                    onChange={(e) => setEditingForm({ ...editingForm, supplier_name: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Information Source Name</label>
                  <input
                    className="form-input"
                    placeholder="Official brand site / authorised catalogue"
                    value={editingForm.source_name}
                    onChange={(e) => setEditingForm({ ...editingForm, source_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: "14px" }}>
                <label className="form-label">
                  Original Product Photograph URL (Leave blank to flag for image completion — never use AI/stock photos)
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
                <label className="form-label">Full Product Description (Zero Prices)</label>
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
                  New Arrival
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <input
                    type="checkbox"
                    checked={editingForm.image_verified === 1}
                    onChange={(e) => setEditingForm({ ...editingForm, image_verified: e.target.checked ? 1 : 0 })}
                  />
                  Original Photo Verified
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <input
                    type="checkbox"
                    checked={editingForm.info_verified === 1}
                    onChange={(e) => setEditingForm({ ...editingForm, info_verified: e.target.checked ? 1 : 0 })}
                  />
                  Product Info Verified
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
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                  <div className="search-input-wrap" style={{ width: "260px" }}>
                    <Search size={15} color="#7A6E70" />
                    <input
                      type="search"
                      className="search-input"
                      placeholder="Search name, brand, SKU..."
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
                    <option value="all">All Photo Status</option>
                    <option value="verified">Verified Photos</option>
                    <option value="flagged">Awaiting Photo</option>
                  </select>
                  <select
                    className="select-control"
                    style={{ width: "auto" }}
                    value={prodInfoFilter}
                    onChange={(e) => {
                      setProdInfoFilter(e.target.value as "all" | "verified" | "unverified");
                      setProdPage(1);
                    }}
                  >
                    <option value="all">All Info Status</option>
                    <option value="verified">Verified Info</option>
                    <option value="unverified">Awaiting Info Review</option>
                  </select>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setEditingForm({ ...EMPTY_PRODUCT_FORM })}
                >
                  <Plus size={14} /> Add Verified Product
                </button>
              </div>

              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Photo</th>
                      <th>Product</th>
                      <th>Brand</th>
                      <th>Department</th>
                      <th>Stock Status</th>
                      <th>Source</th>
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
                                width: "42px",
                                height: "42px",
                                objectFit: "contain",
                                borderRadius: "6px",
                                border: "1px solid var(--border-hairline)",
                                padding: "2px",
                              }}
                            />
                          ) : (
                            <span className="badge badge-rose">
                              <ImageIcon size={11} style={{ marginRight: "4px" }} /> Pending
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
                        <td>{p.category_name}</td>
                        <td>
                          <span
                            className={`badge ${
                              p.stock_status === "confirmed_available"
                                ? "badge-champagne"
                                : p.stock_status === "restocking_needed"
                                  ? "badge-rose"
                                  : "badge-neutral"
                            }`}
                          >
                            {p.availability_status}
                          </span>
                        </td>
                        <td style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                          {p.source_name || "—"}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ padding: "5px 9px" }}
                              onClick={() => openEdit(p)}
                            >
                              <Edit3 size={12} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-soft btn-sm"
                              style={{ padding: "5px 9px" }}
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                            >
                              <Trash2 size={12} />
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
                    Page {productsData.page} of {productsData.totalPages} ({productsData.total.toLocaleString()} items)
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

      {/* =====================================================================
          TAB 2: STOCK & AVAILABILITY MANAGEMENT
         ===================================================================== */}
      {tab === "stock" && adminData && (
        <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
          <div className="glass-panel" style={{ padding: "22px" }}>
            <h2 style={{ fontSize: "26px", marginBottom: "6px" }}>
              Stock Verification &amp; Availability Console
            </h2>
            <p style={{ margin: "0 0 16px", fontSize: "13.5px", color: "var(--text-secondary)" }}>
              Catalogue items are strictly separated between <strong>Listed (Confirmation Required)</strong> and <strong>Confirmed Available</strong>. Never assume Google search popularity equals physical store stock — confirm availability here with supplier details.
            </p>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "16px" }}>
              {[
                { key: "all", label: `All (${adminData.stats.totalProducts})` },
                { key: "confirmed_available", label: `Confirmed Available (${adminData.stats.confirmedAvailable})` },
                { key: "confirmation_required", label: `Confirmation Required (${adminData.stats.confirmationRequired})` },
                { key: "restocking_needed", label: `Restocking Flagged (${adminData.stats.restockingNeeded})` },
                { key: "discontinued", label: `Discontinued (${adminData.stats.discontinued})` },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`subcat-pill ${prodStockFilter === f.key ? "active" : ""}`}
                  onClick={() => {
                    setProdStockFilter(f.key);
                    setProdPage(1);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="search-input-wrap" style={{ maxWidth: "340px", marginBottom: "16px" }}>
              <Search size={14} color="#7A6E70" />
              <input
                type="search"
                className="search-input"
                placeholder="Find product to confirm stock..."
                value={prodSearch}
                onChange={(e) => {
                  setProdSearch(e.target.value);
                  setProdPage(1);
                }}
              />
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Status</th>
                    <th>Supplier</th>
                    <th>Last Verified</th>
                    <th>Quick Verification Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(productsData?.items || []).map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.name}</div>
                        <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                          {p.brand_name} • SKU: {p.sku}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            p.stock_status === "confirmed_available"
                              ? "badge-champagne"
                              : p.stock_status === "restocking_needed"
                                ? "badge-rose"
                                : "badge-neutral"
                          }`}
                        >
                          {p.availability_status}
                        </span>
                      </td>
                      <td>
                        <input
                          className="form-input"
                          style={{ padding: "6px 8px", fontSize: "12.5px", minWidth: "150px" }}
                          placeholder="Supplier / Distributor"
                          value={
                            supplierDrafts[p.id] !== undefined
                              ? supplierDrafts[p.id]
                              : p.supplier_name || ""
                          }
                          onChange={(e) =>
                            setSupplierDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                        />
                      </td>
                      <td style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        {p.last_stock_verified_at
                          ? p.last_stock_verified_at.slice(0, 10)
                          : "Unverified"}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="btn btn-whatsapp btn-sm"
                            style={{ padding: "5px 10px", fontSize: "10.5px" }}
                            onClick={() => handleQuickStockUpdate(p, "confirmed_available", 0)}
                          >
                            <Check size={12} /> Confirm Stock
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: "5px 9px", fontSize: "10.5px" }}
                            onClick={() => handleQuickStockUpdate(p, "restocking_needed", 1)}
                          >
                            Restock Flag
                          </button>
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            style={{ padding: "5px 9px", fontSize: "10.5px" }}
                            onClick={() => handleQuickStockUpdate(p, "discontinued", 0)}
                          >
                            Discontinued
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Supplier Stock Feed Sync */}
          <form onSubmit={handleBulkStockSync} className="glass-panel" style={{ padding: "24px" }}>
            <h3 style={{ fontSize: "24px", marginBottom: "6px" }}>
              Automated / Batch Supplier Stock Feed Sync
            </h3>
            <p style={{ margin: "0 0 12px", fontSize: "13.5px", color: "var(--text-secondary)" }}>
              Paste a verified supplier availability CSV (<code>sku,stock_status,supplier_name,supplier_contact,restock_flag</code>) to update stock statuses and stamp verification timestamps in bulk.
            </p>
            <textarea
              rows={4}
              className="form-textarea"
              style={{ fontFamily: "monospace", fontSize: "12.5px", marginBottom: "12px" }}
              placeholder={`sku,stock_status,supplier_name,supplier_contact,restock_flag\nEAN-3337875795456,confirmed_available,Banex Authorised Distributor,+234...,0`}
              value={stockSyncCsv}
              onChange={(e) => setStockSyncCsv(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Run Supplier Stock Sync
            </button>
          </form>
        </div>
      )}

      {/* =====================================================================
          TAB 3: NIGERIAN MARKET INTELLIGENCE & 10-STEP DISCOVERY WORKFLOW
         ===================================================================== */}
      {tab === "intelligence" && intelData && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* 1. Trending Nigerian Beauty Searches */}
          <div className="glass-panel" style={{ padding: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
              <div>
                <span className="eyebrow">Google Search &amp; Nigerian Market Research</span>
                <h2 style={{ fontSize: "28px" }}>Trending Nigerian Beauty Searches</h2>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <input
                  className="form-input"
                  style={{ width: "220px" }}
                  placeholder="Log new Nigerian search trend..."
                  value={newTrendKw}
                  onChange={(e) => setNewTrendKw(e.target.value)}
                />
                <select
                  className="form-select"
                  style={{ width: "auto" }}
                  value={newTrendCat}
                  onChange={(e) => setNewTrendCat(e.target.value)}
                >
                  <option value="skincare">Skincare</option>
                  <option value="body-care">Body Care</option>
                  <option value="hair-care">Hair Care</option>
                  <option value="fragrances-personal-care">Fragrances</option>
                  <option value="makeup">Makeup</option>
                </select>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={async () => {
                    if (!newTrendKw.trim()) return;
                    const res = await fetch("/api/admin/intelligence", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "add_trend",
                        keyword: newTrendKw,
                        category_slug: newTrendCat,
                        search_interest: newTrendScore,
                        source: newTrendSource,
                      }),
                    });
                    if (res.ok) {
                      setNewTrendKw("");
                      flash("Nigerian search trend logged.");
                      loadAdminOverview();
                    }
                  }}
                >
                  <Plus size={14} /> Log Trend
                </button>
              </div>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nigerian Search Demand Topic</th>
                    <th>Department</th>
                    <th>Interest Score</th>
                    <th>Direction</th>
                    <th>Research Notes &amp; Source</th>
                  </tr>
                </thead>
                <tbody>
                  {intelData.marketTrends.map((t) => (
                    <tr key={t.id}>
                      <td><strong>{t.keyword}</strong></td>
                      <td>{t.category_slug}</td>
                      <td><strong>{t.search_interest}/100</strong></td>
                      <td>
                        <span className={`badge ${t.trend_direction === "rising" || t.trend_direction === "new" ? "badge-rose" : "badge-neutral"}`}>
                          {t.trend_direction}
                        </span>
                      </td>
                      <td style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>
                        <div>{t.notes}</div>
                        <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px" }}>
                          Source: {t.source}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Catalogue Expansion Discovery Queue (Recommended Missing Products) */}
          <div className="glass-panel" style={{ padding: "24px" }}>
            <span className="eyebrow">10-Step Catalogue Expansion Workflow</span>
            <h2 style={{ fontSize: "28px", marginBottom: "8px" }}>
              Products Recommended for Catalogue Inclusion
            </h2>
            <p style={{ margin: "0 0 18px", fontSize: "13.5px", color: "var(--text-secondary)" }}>
              Researched Nigerian-market products verified for demand and checked for duplicates. Approving adds the item strictly as <strong>Stock Confirmation Required</strong> (never confirmed stock until physically verified).
            </p>

            <div className="data-table-wrap" style={{ marginBottom: "22px" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Recommended Product</th>
                    <th>Department</th>
                    <th>Market Signal</th>
                    <th>Source &amp; Duplicate Check</th>
                    <th>Workflow Action</th>
                  </tr>
                </thead>
                <tbody>
                  {intelData.discoveryCandidates.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.brand_name} — {c.name}</strong>
                        <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "3px" }}>
                          {c.size_volume ? `${c.size_volume} • ` : ""}{c.description.slice(0, 110)}...
                        </div>
                      </td>
                      <td>{c.category_slug}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>Search: {c.search_interest_score}/100</div>
                        <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                          Trend: {c.trend_direction} • Retail: {c.retail_visibility_score}
                        </div>
                      </td>
                      <td style={{ fontSize: "12px" }}>
                        <div>{c.source_name}</div>
                        {c.duplicate_of_product_id ? (
                          <span className="badge badge-champagne" style={{ marginTop: "4px" }}>
                            Already in Catalogue (#{c.duplicate_of_product_id})
                          </span>
                        ) : (
                          <span className="badge badge-rose" style={{ marginTop: "4px" }}>
                            Missing from Catalogue
                          </span>
                        )}
                      </td>
                      <td>
                        {c.status === "pending_review" ? (
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              className="btn btn-whatsapp btn-sm"
                              style={{ padding: "6px 10px", fontSize: "11px" }}
                              onClick={() => handleCandidateAction(c.id, "approve_candidate")}
                            >
                              <Sparkles size={12} /> Approve to Catalogue
                            </button>
                            <button
                              type="button"
                              className="btn btn-soft btn-sm"
                              style={{ padding: "6px 9px", fontSize: "11px" }}
                              onClick={() => handleCandidateAction(c.id, "reject_candidate")}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ) : (
                          <span className="badge badge-neutral">{c.status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Submit New Discovery Candidate */}
            <h3 style={{ fontSize: "22px", marginBottom: "12px" }}>
              Queue New Researched Product Discovery
            </h3>
            <div className="form-grid" style={{ marginBottom: "12px" }}>
              <input
                className="form-input"
                placeholder="Exact product name *"
                value={candForm.name}
                onChange={(e) => setCandForm({ ...candForm, name: e.target.value })}
              />
              <input
                className="form-input"
                placeholder="Verified brand name *"
                value={candForm.brand_name}
                onChange={(e) => setCandForm({ ...candForm, brand_name: e.target.value })}
              />
              <select
                className="form-select"
                value={candForm.category_slug}
                onChange={(e) => setCandForm({ ...candForm, category_slug: e.target.value })}
              >
                <option value="skincare">Skincare</option>
                <option value="body-care">Body Care</option>
                <option value="hair-care">Hair Care</option>
                <option value="fragrances-personal-care">Fragrances &amp; Personal Care</option>
                <option value="beauty-accessories">Beauty Accessories</option>
                <option value="makeup">Makeup (Secondary)</option>
              </select>
              <input
                className="form-input"
                placeholder="Official product image URL (leave blank to flag)"
                value={candForm.main_image}
                onChange={(e) => setCandForm({ ...candForm, main_image: e.target.value })}
              />
              <input
                className="form-input"
                placeholder="Source name (e.g. Official Brand / Nigerian Distributor)"
                value={candForm.source_name}
                onChange={(e) => setCandForm({ ...candForm, source_name: e.target.value })}
              />
              <input
                className="form-input"
                placeholder="Source URL"
                value={candForm.source_url}
                onChange={(e) => setCandForm({ ...candForm, source_url: e.target.value })}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={async () => {
                if (!candForm.name.trim() || !candForm.brand_name.trim()) return;
                const res = await fetch("/api/admin/intelligence", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "add_candidate", ...candForm }),
                });
                if (res.ok) {
                  setCandForm({ ...candForm, name: "", brand_name: "", main_image: "", source_url: "" });
                  flash("Product queued in Discovery Workflow with automatic duplicate check.");
                  loadAdminOverview();
                }
              }}
            >
              Add to Discovery Queue
            </button>
          </div>

          {/* 3. Growing Categories & Brands */}
          <div className="form-grid">
            <div className="glass-panel" style={{ padding: "22px" }}>
              <h3 style={{ fontSize: "23px", marginBottom: "12px" }}>Category Demand Overview</h3>
              {intelData.demandReport.risingCategories.map((c) => (
                <div
                  key={c.slug}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "8px 0",
                    borderBottom: "1px solid var(--border-hairline)",
                    fontSize: "13.5px",
                  }}
                >
                  <span>
                    <strong>{c.name}</strong> ({c.product_count} SKUs)
                  </span>
                  <span>
                    Interest: <strong>{c.avg_interest}</strong> • Enquiries: <strong>{c.total_enquiries}</strong>
                  </span>
                </div>
              ))}
            </div>

            <div className="glass-panel" style={{ padding: "22px" }}>
              <h3 style={{ fontSize: "23px", marginBottom: "12px" }}>High-Interest Brands in Nigeria</h3>
              <div style={{ maxHeight: "260px", overflowY: "auto" }}>
                {intelData.demandReport.growingBrands.map((b) => (
                  <div
                    key={b.slug}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "7px 0",
                      borderBottom: "1px solid var(--border-hairline)",
                      fontSize: "13px",
                    }}
                  >
                    <span>
                      <strong>{b.name}</strong> ({b.product_count})
                    </span>
                    <span style={{ color: "var(--accent-rose-deep)", fontWeight: 600 }}>
                      Score {b.avg_interest}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: CUSTOMER INTEREST ANALYTICS & PRODUCT DEMAND RANKING
         ===================================================================== */}
      {tab === "analytics" && intelData && (
        <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
          <div className="stats-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
            <div className="stat-card">
              <div className="stat-value">{intelData.customerAnalytics.totalSearches}</div>
              <div className="stat-label">Anonymous Searches Recorded</div>
            </div>
            <div className="stat-card">
              <div className="stat-value" style={{ color: "#9C5F6A" }}>
                {intelData.customerAnalytics.failedSearches.length}
              </div>
              <div className="stat-label">Zero-Result Gap Terms</div>
            </div>
            <div className="stat-card">
              <div className="stat-value" style={{ color: "#1B6B42" }}>
                {intelData.customerAnalytics.whatsappEnquiriesTotal}
              </div>
              <div className="stat-label">WhatsApp Enquiry Clicks</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{intelData.customerAnalytics.listAdditionsTotal}</div>
              <div className="stat-label">Enquiry List Additions</div>
            </div>
          </div>

          {/* Failed Searches (Catalogue Gaps) + Most Searched */}
          <div className="form-grid">
            <div className="glass-panel" style={{ padding: "22px" }}>
              <span className="eyebrow">Catalogue Gaps</span>
              <h2 style={{ fontSize: "24px", marginBottom: "8px" }}>
                Failed Searches (0 Results)
              </h2>
              <p style={{ fontSize: "13px", color: "var(--text-secondary)", margin: "0 0 14px" }}>
                Products and brands visitors searched for that are missing from Saz Beauty Banex.
              </p>
              {intelData.customerAnalytics.failedSearches.length === 0 ? (
                <p style={{ fontSize: "13.5px", color: "var(--text-muted)" }}>
                  No zero-result searches recorded yet. As visitors search the storefront, missing items appear here automatically.
                </p>
              ) : (
                intelData.customerAnalytics.failedSearches.map((s) => (
                  <div
                    key={s.term}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      borderBottom: "1px solid var(--border-hairline)",
                      fontSize: "13.5px",
                    }}
                  >
                    <strong>&ldquo;{s.term}&rdquo;</strong>
                    <span className="badge badge-rose">{s.searches} searches</span>
                  </div>
                ))
              )}
            </div>

            <div className="glass-panel" style={{ padding: "22px" }}>
              <span className="eyebrow">Measured Internal Search Demand</span>
              <h2 style={{ fontSize: "24px", marginBottom: "8px" }}>Most Searched Terms</h2>
              {intelData.customerAnalytics.topSearches.length === 0 ? (
                <p style={{ fontSize: "13.5px", color: "var(--text-muted)" }}>
                  Anonymous site searches will populate here automatically.
                </p>
              ) : (
                intelData.customerAnalytics.topSearches.map((s) => (
                  <div
                    key={s.term}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      borderBottom: "1px solid var(--border-hairline)",
                      fontSize: "13.5px",
                    }}
                  >
                    <span>
                      <strong>{s.term}</strong>{" "}
                      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        (~{s.avg_results} results)
                      </span>
                    </span>
                    <strong>{s.searches}×</strong>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Product Demand Ranking: Measured Customer Demand vs Market Popularity */}
          <div className="form-grid">
            <div className="glass-panel" style={{ padding: "22px" }}>
              <span className="eyebrow">Measured Customer Demand</span>
              <h2 style={{ fontSize: "24px", marginBottom: "12px" }}>
                Most Requested &amp; Viewed Products
              </h2>
              {intelData.demandReport.increasingCustomerDemand.length === 0 ? (
                <p style={{ fontSize: "13.5px", color: "var(--text-muted)" }}>
                  Live product views, enquiry list additions and WhatsApp enquiries will rank here.
                </p>
              ) : (
                intelData.demandReport.increasingCustomerDemand.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "8px 0",
                      borderBottom: "1px solid var(--border-hairline)",
                      fontSize: "13px",
                    }}
                  >
                    <div>
                      <strong>{p.brand_name}</strong> — {p.name}
                    </div>
                    <div style={{ whiteSpace: "nowrap", fontSize: "12px", color: "var(--text-muted)" }}>
                      {p.enquiry_count} WA • {p.add_to_list_count} List • {p.view_count} Views
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="glass-panel" style={{ padding: "22px" }}>
              <span className="eyebrow">Actionable Stock Priority</span>
              <h2 style={{ fontSize: "24px", marginBottom: "12px" }}>
                High-Demand Products Needing Stock Confirmation
              </h2>
              {intelData.demandReport.needingStockConfirmation.slice(0, 10).map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    padding: "8px 0",
                    borderBottom: "1px solid var(--border-hairline)",
                    fontSize: "13px",
                  }}
                >
                  <div>
                    <strong>{p.brand_name}</strong> — {p.name}
                    <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                      Market Score: {p.search_interest_score} • Enquiries: {p.enquiry_count}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-whatsapp btn-sm"
                    style={{ padding: "5px 9px", fontSize: "10.5px" }}
                    onClick={() => handleQuickStockUpdate(p, "confirmed_available", 0)}
                  >
                    Confirm Stock
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: BULK IMPORT & EXPORT (10,000+ SKU SCALE)
         ===================================================================== */}
      {tab === "import" && (
        <div className="glass-panel" style={{ padding: "28px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
            <div>
              <h2 style={{ fontSize: "28px" }}>Bulk Catalogue Import &amp; Export (10,000+ Ready)</h2>
              <p style={{ margin: "4px 0 0", color: "var(--text-secondary)", fontSize: "14px" }}>
                Upload verified CSV or JSON supplier catalogues. Duplicate SKUs/titles are skipped automatically, missing photos are flagged for completion, and unverified rows default safely to <strong>Stock Confirmation Required</strong>.
              </p>
            </div>
            <a href="/api/admin/import" className="btn btn-outline btn-sm">
              <Download size={14} /> Export Full Catalogue CSV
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
                    `sku,name,brand_name,category_slug,subcategory_slug,product_type,size_volume,main_image,stock_status,source_name,short_description,description\nSB-DEMO-01,"Hydrating Facial Cleanser","CeraVe",skincare,facial-cleansers,Facial Cleanser,236 ml,"",confirmation_required,"Official Brand Catalogue","Gentle non-foaming cleanser with ceramides and hyaluronic acid.","CeraVe Hydrating Facial Cleanser cleanses and refreshes the skin without stripping moisture."`
                  )
                }
              >
                Load CSV Template Example
              </button>
            </div>

            <textarea
              rows={9}
              className="form-textarea"
              placeholder="Paste CSV or JSON array..."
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

      {/* TAB 6: TAXONOMY */}
      {tab === "taxonomy" && adminData && (
        <div className="form-grid">
          <div className="glass-panel" style={{ padding: "24px" }}>
            <h2 style={{ fontSize: "26px", marginBottom: "12px" }}>Add Category / Subcategory</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "18px" }}>
              <input
                className="form-input"
                placeholder="Category name"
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
            <div style={{ maxHeight: "280px", overflowY: "auto", fontSize: "13px" }}>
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
                placeholder="Brand name"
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
            <div style={{ maxHeight: "280px", overflowY: "auto", fontSize: "13px" }}>
              {adminData.brands.slice(0, 60).map((b) => (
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

      {/* TAB 7: STORE SETTINGS, WHATSAPP & BANNERS */}
      {tab === "settings" && settingsDraft && (
        <form onSubmit={handleSaveSettings} className="glass-panel" style={{ padding: "28px" }}>
          <h2 style={{ fontSize: "28px", marginBottom: "18px" }}>
            Store Contact, WhatsApp &amp; Homepage Banners
          </h2>

          <div className="form-grid" style={{ marginBottom: "16px" }}>
            <div className="form-field">
              <label className="form-label">Official WhatsApp Number</label>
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

      {/* TAB 8: CONSULTATIONS & MESSAGES */}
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
