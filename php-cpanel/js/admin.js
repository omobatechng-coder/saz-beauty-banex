/* ============================================================
   SAZ BEAUTY BANEX — Pure Vanilla JS Admin Dashboard Controller
   ============================================================ */
(function () {
  "use strict";

  const CFG = window.SAZ_ADMIN || {};
  const CSRF = CFG.csrfToken || "";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(msg) {
    const el = document.getElementById("admin-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("is-hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("is-hidden"), 3200);
  }

  async function apiGet(action, params) {
    const qs = new URLSearchParams(Object.assign({ action }, params || {}));
    const res = await fetch("/admin/api.php?" + qs.toString(), { cache: "no-store" });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || "API error");
    return data;
  }

  async function apiPost(action, payload) {
    const body = Object.assign({ action, csrf_token: CSRF }, payload || {});
    const res = await fetch("/admin/api.php", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": CSRF },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  async function apiUpload(action, formData) {
    formData.append("action", action);
    formData.append("csrf_token", CSRF);
    const res = await fetch("/admin/api.php", {
      method: "POST",
      headers: { "X-CSRF-Token": CSRF },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || "Upload failed");
    return data;
  }

  /* -------------------- Login Screen -------------------- */
  const loginForm = document.getElementById("admin-login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      const errEl = document.getElementById("login-error");
      errEl.classList.add("is-hidden");
      try {
        await apiPost("login", {
          username: loginForm.username.value.trim(),
          password: loginForm.password.value,
        });
        window.location.reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove("is-hidden");
      }
    });
    return;
  }

  /* -------------------- Logged-In Dashboard State -------------------- */
  let state = {
    categories: [],
    brands: [],
    settings: {},
    prodPage: 1,
  };

  async function loadOverview() {
    const data = await apiGet("overview");
    state.categories = data.categories || [];
    state.brands = data.brands || [];
    state.settings = data.settings || {};

    const s = data.stats || {};
    document.getElementById("kpi-products").textContent = Number(s.totalProducts || 0).toLocaleString();
    document.getElementById("kpi-confirmed").textContent = Number(s.confirmedAvailable || 0).toLocaleString();
    document.getElementById("kpi-unverified").textContent = Number(s.confirmationRequired || 0).toLocaleString();
    document.getElementById("kpi-brands").textContent = Number(s.totalBrands || 0).toLocaleString();
    document.getElementById("kpi-enquiries").textContent = String((data.newConsultations || 0) + (data.newContacts || 0));

    populateCategorySelects();
    populateBrandsTable();
    populateCategoriesTable();
    populateSettingsForm();
  }

  function populateCategorySelects() {
    const tops = state.categories.filter((c) => !c.parent_id);
    const prodCat = document.getElementById("adm-prod-cat");
    const pmCat = document.getElementById("pm-cat-select");
    const parentSel = document.getElementById("cat-parent-select");
    const dl = document.getElementById("brands-datalist");

    if (prodCat) {
      prodCat.innerHTML =
        '<option value="">All Departments</option>' +
        tops.map((c) => '<option value="' + esc(c.slug) + '">' + esc(c.name) + "</option>").join("");
    }
    if (pmCat) {
      pmCat.innerHTML = state.categories
        .map((c) => '<option value="' + esc(c.slug) + '">' + (c.parent_id ? "↳ " : "") + esc(c.name) + "</option>")
        .join("");
    }
    if (parentSel) {
      parentSel.innerHTML =
        '<option value="">Top-Level Department</option>' +
        tops.map((c) => '<option value="' + c.id + '">' + esc(c.name) + "</option>").join("");
    }
    if (dl) {
      dl.innerHTML = state.brands.map((b) => '<option value="' + esc(b.name) + '"></option>').join("");
    }
  }

  /* -------------------- Products Tab -------------------- */
  async function loadProducts(page) {
    state.prodPage = page || 1;
    const res = await apiGet("products", {
      q: document.getElementById("adm-prod-q").value.trim(),
      category: document.getElementById("adm-prod-cat").value,
      stockStatus: document.getElementById("adm-prod-stock").value,
      page: state.prodPage,
      pageSize: 20,
    });
    const d = res.data;
    const tbody = document.getElementById("adm-products-tbody");
    tbody.innerHTML = (d.items || [])
      .map((p) => {
        const badgeCls =
          p.stock_status === "confirmed_available"
            ? "badge-confirmed"
            : p.stock_status === "restocking_needed"
            ? "badge-champagne"
            : "badge-neutral";
        return (
          "<tr>" +
          '<td><div style="display:flex; align-items:center; gap:10px;"><img class="admin-thumb" src="' + esc(p.main_image || "/assets/placeholder-product.svg") + '" onerror="this.src=\'/assets/placeholder-product.svg\'" /><div><strong style="display:block;">' + esc(p.name) + '</strong><span style="font-size:11.5px; color:var(--text-muted);">' + esc(p.sku || p.slug) + "</span></div></div></td>" +
          "<td>" + esc(p.brand_name) + "</td>" +
          "<td>" + esc(p.category_name) + "</td>" +
          '<td><span class="badge ' + badgeCls + '">' + esc(p.availability_status) + "</span></td>" +
          "<td>" + (Number(p.is_visible) ? "Visible" : "Hidden") + (Number(p.is_featured) ? " • Featured" : "") + "</td>" +
          '<td style="white-space:nowrap;"><button type="button" class="btn btn-outline btn-sm" data-edit-prod="' + p.id + '">Edit</button> <button type="button" class="btn btn-ghost btn-sm" data-del-prod="' + p.id + '">Delete</button></td>' +
          "</tr>"
        );
      })
      .join("");

    const pager = document.getElementById("adm-products-pager");
    pager.innerHTML =
      "<span>Showing page " + d.page + " of " + d.totalPages + " (" + Number(d.total).toLocaleString() + " products)</span>" +
      '<div style="display:flex; gap:8px;">' +
      (d.page > 1 ? '<button type="button" class="btn btn-outline btn-sm" id="adm-pg-prev">&larr; Prev</button>' : "") +
      (d.page < d.totalPages ? '<button type="button" class="btn btn-outline btn-sm" id="adm-pg-next">Next &rarr;</button>' : "") +
      "</div>";
    const prev = document.getElementById("adm-pg-prev");
    const next = document.getElementById("adm-pg-next");
    if (prev) prev.addEventListener("click", () => loadProducts(d.page - 1));
    if (next) next.addEventListener("click", () => loadProducts(d.page + 1));
  }

  /* -------------------- Product Modal -------------------- */
  const prodModal = document.getElementById("product-modal-backdrop");
  const prodForm = document.getElementById("product-modal-form");

  function openProdModal(prod) {
    prodForm.reset();
    document.getElementById("product-modal-title").textContent = prod ? "Edit Product #" + prod.id : "Add New Product";
    prodForm.id.value = prod ? prod.id : 0;
    prodForm.name.value = prod ? prod.name : "";
    prodForm.brand_name.value = prod ? prod.brand_name : "";
    prodForm.category_slug.value = prod ? prod.category_slug : "skincare";
    prodForm.product_type.value = prod ? prod.product_type || "" : "";
    prodForm.size_volume.value = prod ? prod.size_volume || "" : "";
    prodForm.stock_status.value = prod ? prod.stock_status || "confirmation_required" : "confirmation_required";
    prodForm.main_image.value = prod ? prod.main_image || "" : "";
    prodForm.short_description.value = prod ? prod.short_description || "" : "";
    prodForm.description.value = prod ? prod.description || "" : "";
    prodForm.ingredients.value = prod ? prod.ingredients || "" : "";
    prodForm.supplier_name.value = prod ? prod.supplier_name || "" : "";
    prodForm.is_visible.checked = prod ? Boolean(Number(prod.is_visible)) : true;
    prodForm.is_featured.checked = prod ? Boolean(Number(prod.is_featured)) : false;
    prodForm.is_new_arrival.checked = prod ? Boolean(Number(prod.is_new_arrival)) : false;
    prodModal.classList.remove("is-hidden");
  }

  document.getElementById("btn-add-product").addEventListener("click", () => openProdModal(null));
  document.getElementById("btn-close-prod-modal").addEventListener("click", () => prodModal.classList.add("is-hidden"));
  document.getElementById("btn-cancel-prod-modal").addEventListener("click", () => prodModal.classList.add("is-hidden"));

  document.getElementById("btn-pm-upload").addEventListener("click", async () => {
    const fileInput = document.getElementById("pm-image-file");
    if (!fileInput.files || !fileInput.files[0]) return toast("Select an image file first");
    const fd = new FormData();
    fd.append("image", fileInput.files[0]);
    fd.append("folder", "products");
    try {
      const res = await apiUpload("upload_image", fd);
      prodForm.main_image.value = res.url;
      toast("Product photo uploaded: " + res.url);
    } catch (err) {
      toast(err.message);
    }
  });

  prodForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    try {
      await apiPost("product_save", {
        id: Number(prodForm.id.value || 0),
        name: prodForm.name.value.trim(),
        brand_name: prodForm.brand_name.value.trim(),
        category_slug: prodForm.category_slug.value,
        product_type: prodForm.product_type.value.trim(),
        size_volume: prodForm.size_volume.value.trim(),
        stock_status: prodForm.stock_status.value,
        main_image: prodForm.main_image.value.trim(),
        short_description: prodForm.short_description.value.trim(),
        description: prodForm.description.value.trim(),
        ingredients: prodForm.ingredients.value.trim(),
        supplier_name: prodForm.supplier_name.value.trim(),
        is_visible: prodForm.is_visible.checked ? 1 : 0,
        is_featured: prodForm.is_featured.checked ? 1 : 0,
        is_new_arrival: prodForm.is_new_arrival.checked ? 1 : 0,
      });
      prodModal.classList.add("is-hidden");
      toast("Product saved to MySQL catalogue");
      await loadOverview();
      await loadProducts(state.prodPage);
    } catch (err) {
      toast(err.message);
    }
  });

  document.getElementById("btn-prod-search").addEventListener("click", () => loadProducts(1));

  document.getElementById("btn-check-dupes").addEventListener("click", async () => {
    const panel = document.getElementById("dupes-panel");
    panel.classList.toggle("is-hidden");
    if (panel.classList.contains("is-hidden")) return;
    const res = await apiGet("duplicates");
    const list = res.duplicates || [];
    panel.innerHTML =
      list.length === 0
        ? "<strong>Zero duplicate product alerts detected across the catalogue.</strong>"
        : "<strong>Possible Duplicate Entries (" + list.length + "):</strong> " + list.map((d) => esc(d.name) + " (" + d.cnt + ")").join(", ");
  });

  /* -------------------- Stock Tab -------------------- */
  async function loadStockTab() {
    const res = await apiGet("products", {
      q: document.getElementById("adm-stock-q").value.trim(),
      stockStatus: document.getElementById("adm-stock-filter").value,
      page: 1,
      pageSize: 30,
    });
    const tbody = document.getElementById("adm-stock-tbody");
    tbody.innerHTML = (res.data.items || [])
      .map((p) => {
        return (
          "<tr>" +
          "<td><strong>" + esc(p.name) + '</strong><div style="font-size:11.5px; color:var(--text-muted);">' + esc(p.brand_name) + " • " + esc(p.category_name) + "</div></td>" +
          "<td>" + esc(p.availability_status) + "</td>" +
          '<td><input type="text" class="form-input" style="padding:6px 10px; font-size:12px;" value="' + esc(p.supplier_name || "") + '" id="sup-' + p.id + '" placeholder="Supplier name" /></td>' +
          '<td style="font-size:12px; color:var(--text-muted);">' + esc(p.last_stock_verified_at || "Not yet verified") + "</td>" +
          '<td style="white-space:nowrap;">' +
          '<select class="form-select" style="width:auto; display:inline-block; padding:6px 8px; font-size:12px;" id="st-' + p.id + '">' +
          '<option value="confirmed_available"' + (p.stock_status === "confirmed_available" ? " selected" : "") + ">Confirmed Available</option>" +
          '<option value="confirmation_required"' + (p.stock_status === "confirmation_required" ? " selected" : "") + ">Confirm via WhatsApp</option>" +
          '<option value="restocking_needed"' + (p.stock_status === "restocking_needed" ? " selected" : "") + ">Restocking Needed</option>" +
          '<option value="discontinued"' + (p.stock_status === "discontinued" ? " selected" : "") + ">Discontinued</option>" +
          "</select> " +
          '<button type="button" class="btn btn-primary btn-sm" data-save-stock="' + p.id + '">Save</button>' +
          "</td>" +
          "</tr>"
        );
      })
      .join("");
  }
  document.getElementById("btn-stock-search").addEventListener("click", loadStockTab);

  /* -------------------- Brands & Categories Tab -------------------- */
  function populateBrandsTable() {
    const tb = document.getElementById("adm-brands-tbody");
    tb.innerHTML = state.brands
      .slice(0, 120)
      .map(
        (b) =>
          "<tr><td><strong>" + esc(b.name) + "</strong>" + (Number(b.is_featured) ? ' <span class="badge badge-champagne">Featured</span>' : "") + "</td>" +
          "<td>" + b.product_count + "</td>" +
          '<td><button type="button" class="btn btn-outline btn-sm" data-edit-brand="' + b.id + '">Edit</button></td></tr>'
      )
      .join("");
  }

  function populateCategoriesTable() {
    const tb = document.getElementById("adm-cats-tbody");
    tb.innerHTML = state.categories
      .map(
        (c) =>
          "<tr><td>" + (c.parent_id ? "&nbsp;&nbsp;↳ " : "<strong>") + esc(c.name) + (c.parent_id ? "" : "</strong>") + "</td>" +
          "<td>" + c.sort_order + "</td>" +
          "<td>" + c.product_count + "</td>" +
          '<td><button type="button" class="btn btn-outline btn-sm" data-edit-cat="' + c.id + '">Edit</button></td></tr>'
      )
      .join("");
  }

  const brandForm = document.getElementById("brand-form");
  document.getElementById("btn-reset-brand").addEventListener("click", () => {
    brandForm.reset();
    brandForm.id.value = 0;
  });
  document.getElementById("btn-upload-brand-logo").addEventListener("click", async () => {
    const f = document.getElementById("brand-logo-file");
    if (!f.files || !f.files[0]) return toast("Choose a logo file first");
    const fd = new FormData();
    fd.append("image", f.files[0]);
    fd.append("folder", "brands");
    const res = await apiUpload("upload_image", fd);
    brandForm.logo_url.value = res.url;
    toast("Brand logo uploaded");
  });
  brandForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    try {
      await apiPost("brand_save", {
        id: Number(brandForm.id.value || 0),
        name: brandForm.name.value.trim(),
        logo_url: brandForm.logo_url.value.trim(),
        description: brandForm.description.value.trim(),
        is_featured: brandForm.is_featured.checked ? 1 : 0,
      });
      toast("Brand saved");
      brandForm.reset();
      brandForm.id.value = 0;
      await loadOverview();
    } catch (err) {
      toast(err.message);
    }
  });

  const catForm = document.getElementById("category-form");
  document.getElementById("btn-reset-cat").addEventListener("click", () => {
    catForm.reset();
    catForm.id.value = 0;
  });
  catForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    try {
      await apiPost("category_save", {
        id: Number(catForm.id.value || 0),
        name: catForm.name.value.trim(),
        parent_id: catForm.parent_id.value ? Number(catForm.parent_id.value) : null,
        sort_order: Number(catForm.sort_order.value || 0),
        image_url: catForm.image_url.value.trim(),
        description: catForm.description.value.trim(),
      });
      toast("Category saved");
      catForm.reset();
      catForm.id.value = 0;
      await loadOverview();
    } catch (err) {
      toast(err.message);
    }
  });

  /* -------------------- Market Intelligence Tab -------------------- */
  async function loadIntelligence() {
    const res = await apiGet("intelligence");
    document.getElementById("adm-trends-tbody").innerHTML = (res.trends || [])
      .map(
        (t) =>
          "<tr><td><strong>" + esc(t.keyword) + "</strong></td><td>" + esc(t.category_slug) + "</td><td>" + t.search_interest + "/100</td><td>" + esc(t.trend_direction) + "</td></tr>"
      )
      .join("");

    document.getElementById("adm-candidates-tbody").innerHTML = (res.candidates || [])
      .map((c) => {
        const actions =
          c.status === "pending_review"
            ? '<button type="button" class="btn btn-whatsapp btn-sm" data-disc-act="approve" data-disc-id="' + c.id + '">Approve</button> <button type="button" class="btn btn-ghost btn-sm" data-disc-act="reject" data-disc-id="' + c.id + '">Reject</button>'
            : '<span class="badge badge-neutral">' + esc(c.status) + "</span>";
        return (
          "<tr>" +
          "<td><strong>" + esc(c.brand_name) + " — " + esc(c.name) + '</strong><div style="font-size:11.5px; color:var(--text-muted);">' + esc(c.category_slug) + " • " + esc(c.size_volume || "") + "</div></td>" +
          "<td>" + esc(c.source_name || "Market Research") + "</td>" +
          "<td>" + c.search_interest_score + " (" + esc(c.trend_direction) + ")</td>" +
          "<td>" + esc(c.status) + "</td>" +
          "<td>" + actions + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  document.getElementById("discovery-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    try {
      await apiPost("discovery_add", {
        name: f.name.value.trim(),
        brand_name: f.brand_name.value.trim(),
        category_slug: f.category_slug.value,
        size_volume: f.size_volume.value.trim(),
        source_name: f.source_name.value.trim(),
        description: f.description.value.trim(),
      });
      f.reset();
      toast("Candidate added to Discovery Queue");
      await loadIntelligence();
    } catch (err) {
      toast(err.message);
    }
  });

  /* -------------------- Analytics Tab -------------------- */
  async function loadAnalytics() {
    const res = await apiGet("analytics");
    const a = res.analytics || {};
    document.getElementById("an-top-searches").innerHTML =
      (a.topSearches || []).length === 0
        ? '<tr><td colspan="3" style="color:var(--text-muted);">No customer searches recorded yet.</td></tr>'
        : a.topSearches.map((r) => "<tr><td>" + esc(r.term) + "</td><td>" + r.searches + "</td><td>" + Math.round(r.avg_results || 0) + "</td></tr>").join("");

    document.getElementById("an-zero-searches").innerHTML =
      (a.failedSearches || []).length === 0
        ? '<tr><td colspan="2" style="color:var(--text-muted);">No zero-result search gaps yet.</td></tr>'
        : a.failedSearches.map((r) => "<tr><td><strong>" + esc(r.term) + "</strong></td><td>" + r.searches + "</td></tr>").join("");

    const topProds = (a.mostRequestedProducts && a.mostRequestedProducts.length > 0)
      ? a.mostRequestedProducts
      : (a.mostViewedProducts || []);
    document.getElementById("an-top-products").innerHTML =
      topProds.map((p) => "<tr><td>" + esc(p.brand_name) + " — " + esc(p.name) + "</td><td>" + p.view_count + "</td><td>" + p.add_to_list_count + "</td><td>" + p.enquiry_count + "</td></tr>").join("") ||
      '<tr><td colspan="4" style="color:var(--text-muted);">No product activity yet.</td></tr>';

    const facets = []
      .concat((a.popularCategories || []).map((c) => ({ label: "Dept: " + c.slug, count: c.views })))
      .concat((a.popularBrands || []).map((b) => ({ label: "Brand: " + b.slug, count: b.views })));
    document.getElementById("an-top-facets").innerHTML =
      facets.map((f) => "<tr><td>" + esc(f.label) + "</td><td>" + f.count + "</td></tr>").join("") ||
      '<tr><td colspan="2" style="color:var(--text-muted);">No department/brand visits recorded yet.</td></tr>';
  }

  /* -------------------- Enquiries Tab -------------------- */
  async function loadEnquiries() {
    const res = await apiGet("enquiries");
    document.getElementById("adm-consults-tbody").innerHTML =
      (res.consultations || []).map((c) => {
        const waDigits = String(c.phone || "").replace(/[^\d]/g, "");
        return (
          "<tr>" +
          "<td><strong>" + esc(c.name) + '</strong><div style="font-size:12px;">' + esc(c.phone) + "</div><div style=\"font-size:11.5px; color:var(--text-muted);\">" + esc(c.created_at) + "</div></td>" +
          "<td><strong>" + esc(c.skin_type) + '</strong><div style="font-size:11.5px; color:var(--text-secondary);">' + esc((c.concerns || []).join(", ")) + "</div></td>" +
          '<td style="max-width:260px; font-size:12.5px;">' + esc(c.goals || c.current_routine || "—") + "</td>" +
          '<td><select class="form-select" style="width:auto; padding:5px 8px; font-size:12px;" data-enq-status="consultation" data-enq-id="' + c.id + '">' +
          ["new", "reviewed", "responded", "archived"].map((s) => '<option value="' + s + '"' + (c.status === s ? " selected" : "") + ">" + s + "</option>").join("") +
          "</select>" +
          (waDigits ? ' <a href="https://wa.me/' + waDigits + '" target="_blank" class="btn btn-whatsapp btn-sm" style="margin-top:4px;">WhatsApp</a>' : "") +
          "</td></tr>"
        );
      }).join("") || '<tr><td colspan="4" style="color:var(--text-muted);">No consultation requests submitted yet.</td></tr>';

    document.getElementById("adm-contacts-tbody").innerHTML =
      (res.contacts || []).map((m) => {
        return (
          "<tr>" +
          "<td><strong>" + esc(m.name) + '</strong><div style="font-size:12px;">' + esc(m.email) + " • " + esc(m.phone) + "</div></td>" +
          "<td><strong>" + esc(m.subject) + '</strong><div style="font-size:12.5px; color:var(--text-secondary);">' + esc(m.message) + "</div></td>" +
          '<td><select class="form-select" style="width:auto; padding:5px 8px; font-size:12px;" data-enq-status="contact" data-enq-id="' + m.id + '">' +
          ["new", "reviewed", "responded", "archived"].map((s) => '<option value="' + s + '"' + (m.status === s ? " selected" : "") + ">" + s + "</option>").join("") +
          "</select></td></tr>"
        );
      }).join("") || '<tr><td colspan="3" style="color:var(--text-muted);">No contact messages submitted yet.</td></tr>';
  }

  /* -------------------- CSV Forms -------------------- */
  ["csv-products-form", "csv-stock-form"].forEach((id) => {
    const f = document.getElementById(id);
    if (!f) return;
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(f);
      fd.append("mode", id === "csv-stock-form" ? "stock" : "products");
      try {
        const res = await apiUpload("bulk_csv_import", fd);
        toast("CSV complete: " + res.processed + " processed, " + res.skipped + " skipped");
        f.reset();
        await loadOverview();
      } catch (err) {
        toast(err.message);
      }
    });
  });

  /* -------------------- Settings & SMTP -------------------- */
  const setForm = document.getElementById("settings-form");
  function populateSettingsForm() {
    const s = state.settings || {};
    Object.keys(s).forEach((k) => {
      if (k === "announcements") {
        if (setForm.announcements_text) {
          setForm.announcements_text.value = Array.isArray(s.announcements) ? s.announcements.join("\n") : "";
        }
        return;
      }
      if (setForm[k]) setForm[k].value = s[k] ?? "";
    });
  }

  setForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const payload = {};
    ["business_name", "site_url", "whatsapp_number", "phone_number", "store_address", "opening_hours", "hero_headline", "hero_subheadline", "hero_image", "smtp_enabled", "notification_email", "smtp_host", "smtp_port", "smtp_encryption", "smtp_username", "smtp_password", "smtp_from_email", "smtp_from_name"].forEach((k) => {
      if (setForm[k]) payload[k] = setForm[k].value;
    });
    payload.announcements = setForm.announcements_text.value
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    try {
      await apiPost("settings_save", payload);
      toast("Store & SMTP settings saved");
      await loadOverview();
    } catch (err) {
      toast(err.message);
    }
  });

  document.getElementById("btn-test-smtp").addEventListener("click", async () => {
    const to = setForm.notification_email.value.trim();
    if (!to) return toast("Enter Notification Recipient Email first");
    try {
      const res = await apiPost("smtp_test", { to });
      toast(res.message || "Test email sent!");
    } catch (err) {
      toast("SMTP Error: " + err.message);
    }
  });

  document.getElementById("password-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    try {
      await apiPost("change_password", {
        current_password: f.current_password.value,
        new_password: f.new_password.value,
      });
      f.reset();
      toast("Admin password updated securely");
    } catch (err) {
      toast(err.message);
    }
  });

  /* -------------------- Delegated Events & Tabs -------------------- */
  function activateAdminTab(t) {
    document.querySelectorAll("[data-admin-tab]").forEach((b) =>
      b.classList.toggle("active", b.getAttribute("data-admin-tab") === t)
    );
    ["products", "stock", "taxonomy", "intelligence", "analytics", "enquiries", "csv", "settings"].forEach((name) => {
      const sec = document.getElementById("tab-" + name);
      if (sec) sec.classList.toggle("is-hidden", name !== t);
    });
    if (t === "stock") loadStockTab().catch((e) => toast(e.message));
    if (t === "intelligence") loadIntelligence().catch((e) => toast(e.message));
    if (t === "analytics") loadAnalytics().catch((e) => toast(e.message));
    if (t === "enquiries") loadEnquiries().catch((e) => toast(e.message));
  }

  document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
    btn.addEventListener("click", () => activateAdminTab(btn.getAttribute("data-admin-tab")));
  });

  document.addEventListener("click", async (ev) => {
    const editProd = ev.target.closest("[data-edit-prod]");
    if (editProd) {
      const res = await apiGet("product_get", { id: editProd.getAttribute("data-edit-prod") });
      openProdModal(res.product);
      return;
    }

    const delProd = ev.target.closest("[data-del-prod]");
    if (delProd) {
      if (!confirm("Delete this product permanently?")) return;
      await apiPost("product_delete", { id: Number(delProd.getAttribute("data-del-prod")) });
      toast("Product deleted");
      await loadOverview();
      await loadProducts(state.prodPage);
      return;
    }

    const saveStock = ev.target.closest("[data-save-stock]");
    if (saveStock) {
      const id = Number(saveStock.getAttribute("data-save-stock"));
      const st = document.getElementById("st-" + id).value;
      const sup = document.getElementById("sup-" + id).value.trim();
      await apiPost("stock_update", { id, stock_status: st, supplier_name: sup });
      toast("Stock verification saved & logged");
      await loadOverview();
      await loadStockTab();
      return;
    }

    const editBrand = ev.target.closest("[data-edit-brand]");
    if (editBrand) {
      const b = state.brands.find((x) => Number(x.id) === Number(editBrand.getAttribute("data-edit-brand")));
      if (b) {
        brandForm.id.value = b.id;
        brandForm.name.value = b.name;
        brandForm.logo_url.value = b.logo_url || "";
        brandForm.description.value = b.description || "";
        brandForm.is_featured.checked = Boolean(Number(b.is_featured));
      }
      return;
    }

    const editCat = ev.target.closest("[data-edit-cat]");
    if (editCat) {
      const c = state.categories.find((x) => Number(x.id) === Number(editCat.getAttribute("data-edit-cat")));
      if (c) {
        catForm.id.value = c.id;
        catForm.name.value = c.name;
        catForm.parent_id.value = c.parent_id || "";
        catForm.sort_order.value = c.sort_order || 0;
        catForm.image_url.value = c.image_url || "";
        catForm.description.value = c.description || "";
      }
      return;
    }

    const discAct = ev.target.closest("[data-disc-act]");
    if (discAct) {
      const id = Number(discAct.getAttribute("data-disc-id"));
      const decision = discAct.getAttribute("data-disc-act");
      await apiPost("discovery_review", { id, decision });
      toast(decision === "approve" ? "Candidate approved to catalogue as Confirmation Required" : "Candidate rejected");
      await loadOverview();
      await loadIntelligence();
    }
  });

  document.addEventListener("change", async (ev) => {
    const sel = ev.target.closest("[data-enq-status]");
    if (!sel) return;
    await apiPost("enquiry_status", {
      kind: sel.getAttribute("data-enq-status"),
      id: Number(sel.getAttribute("data-enq-id")),
      status: sel.value,
    });
    toast("Enquiry status updated to " + sel.value);
    await loadOverview();
  });

  /* -------------------- Initial Boot -------------------- */
  loadOverview()
    .then(() => Promise.allSettled([
      loadProducts(1),
      loadAnalytics(),
      loadEnquiries(),
      loadIntelligence(),
    ]))
    .catch((e) => toast(e.message));
})();
