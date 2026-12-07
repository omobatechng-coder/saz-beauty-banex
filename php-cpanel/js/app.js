/* ============================================================
   SAZ BEAUTY BANEX — Pure Vanilla JavaScript Storefront Engine
   Zero frameworks, zero build step, standard cPanel ready.
   ============================================================ */
(function () {
  "use strict";

  const STORAGE_KEY = "saz_beauty_enquiry_list_v1";
  const CFG = window.SAZ_CONFIG || {
    whatsappDigits: "2349066062929",
    whatsappDisplay: "+234 906 606 2929",
    businessName: "SAZ BEAUTY BANEX",
    siteUrl: window.location.origin,
    csrfToken: "",
  };

  /* -------------------- Utilities -------------------- */
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    const el = document.getElementById("saz-toast");
    if (!el) return;
    el.textContent = message;
    el.classList.remove("is-hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.classList.add("is-hidden");
    }, 3200);
  }

  function trackEvent(payload) {
    try {
      const body = JSON.stringify(payload);
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: "application/json" });
        navigator.sendBeacon("/api/track.php", blob);
      } else {
        fetch("/api/track.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch (_) {}
  }

  function buildWhatsAppUrl(message) {
    return (
      "https://wa.me/" +
      (CFG.whatsappDigits || "2349066062929") +
      "?text=" +
      encodeURIComponent(message)
    );
  }

  function buildMultiProductMessage(items, customerNote) {
    const origin = window.location.origin || CFG.siteUrl;
    const lines = [
      "Hello Saz Beauty Banex, I would like to enquire about the following beauty products:",
      "",
    ];
    items.forEach((item, idx) => {
      const shadePart = item.shade ? " (" + item.shade + ")" : "";
      const qtyPart = item.quantity > 1 ? " × " + item.quantity : "";
      lines.push(
        idx + 1 + ". " + item.brandName + " — " + item.name + shadePart + qtyPart
      );
      lines.push("   Link: " + origin + "/product/" + item.slug);
    });
    if (customerNote && customerNote.trim()) {
      lines.push("");
      lines.push("Additional Note: " + customerNote.trim());
    }
    lines.push("");
    lines.push("Please confirm availability and advise on the next steps.");
    return lines.join("\n");
  }

  /* -------------------- Enquiry List Store -------------------- */
  function loadList() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveList(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (_) {}
  }

  let enquiryItems = loadList();

  function getTotalCount() {
    return enquiryItems.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
  }

  function addEnquiryItem(item, silent) {
    const key = String(item.productId) + "::" + (item.shade || "");
    const existing = enquiryItems.find(
      (x) => String(x.productId) + "::" + (x.shade || "") === key
    );
    if (existing) {
      existing.quantity = (Number(existing.quantity) || 1) + 1;
    } else {
      enquiryItems.push({
        productId: Number(item.productId),
        slug: String(item.slug || ""),
        name: String(item.name || ""),
        brandName: String(item.brandName || ""),
        image: String(item.image || "/assets/placeholder-product.svg"),
        shade: String(item.shade || ""),
        sizeVolume: String(item.sizeVolume || ""),
        quantity: 1,
      });
    }
    saveList(enquiryItems);
    syncEnquiryUI(true);
    trackEvent({
      type: "add_to_list",
      productId: Number(item.productId),
      categorySlug: item.categorySlug || "",
      brandSlug: item.brandSlug || "",
    });
    if (!silent) {
      showToast('Added "' + item.name + '" to your Enquiry List');
    }
  }

  function updateQuantity(index, delta) {
    if (!enquiryItems[index]) return;
    const next = (Number(enquiryItems[index].quantity) || 1) + delta;
    if (next <= 0) {
      enquiryItems.splice(index, 1);
    } else {
      enquiryItems[index].quantity = Math.min(next, 50);
    }
    saveList(enquiryItems);
    syncEnquiryUI(false);
  }

  function removeEnquiryItem(index) {
    enquiryItems.splice(index, 1);
    saveList(enquiryItems);
    syncEnquiryUI(false);
  }

  function clearEnquiryList() {
    enquiryItems = [];
    saveList(enquiryItems);
    syncEnquiryUI(false);
    showToast("Enquiry List cleared");
  }

  function syncEnquiryUI(bumpBadge) {
    const count = getTotalCount();
    const badge = document.getElementById("header-enquiry-count");
    const headerBtn = document.getElementById("header-enquiry-btn");
    if (badge) {
      badge.textContent = String(count);
      badge.classList.toggle("is-hidden", count === 0);
    }
    if (bumpBadge && headerBtn) {
      headerBtn.classList.remove("bump");
      void headerBtn.offsetWidth;
      headerBtn.classList.add("bump");
    }
    renderEnquiryDrawer();
    renderEnquiryListPage();
  }

  function renderEnquiryDrawer() {
    const body = document.getElementById("enquiry-drawer-body");
    const footer = document.getElementById("enquiry-drawer-footer");
    if (!body || !footer) return;

    if (enquiryItems.length === 0) {
      body.innerHTML =
        '<div style="text-align:center; padding:42px 16px;">' +
        '<p style="font-family:var(--font-serif); font-size:1.45rem; margin:0 0 8px;">Your Enquiry List is empty</p>' +
        '<p style="font-size:13.5px; color:var(--text-secondary); margin:0 0 20px;">Add skincare, body care, hair care, fragrances or makeup items to confirm stock together in one WhatsApp message.</p>' +
        '<a href="/shop" class="btn btn-primary btn-sm">Explore Catalogue</a>' +
        "</div>";
      footer.innerHTML = "";
      return;
    }

    body.innerHTML = enquiryItems
      .map((item, idx) => {
        return (
          '<div class="enquiry-item">' +
          '<a href="/product/' + escHtml(item.slug) + '">' +
          '<img src="' + escHtml(item.image || "/assets/placeholder-product.svg") + '" alt="' + escHtml(item.name) + '" onerror="this.onerror=null;this.src=\'/assets/placeholder-product.svg\';" />' +
          "</a>" +
          '<div style="flex:1; min-width:0;">' +
          '<div style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.12em; color:var(--rose-deep); font-weight:600;">' + escHtml(item.brandName) + "</div>" +
          '<a href="/product/' + escHtml(item.slug) + '" style="font-family:var(--font-serif); font-size:1rem; font-weight:600; display:block; line-height:1.25; margin:2px 0 4px;">' + escHtml(item.name) + "</a>" +
          (item.shade ? '<div style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">Shade: ' + escHtml(item.shade) + "</div>" : "") +
          '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:6px;">' +
          '<div style="display:inline-flex; align-items:center; border:1px solid var(--border-rose); border-radius:999px; overflow:hidden;">' +
          '<button type="button" data-eq-dec="' + idx + '" style="border:none; background:transparent; padding:3px 9px; cursor:pointer;" aria-label="Decrease quantity">−</button>' +
          '<span style="font-size:12px; font-weight:600; padding:0 6px;">' + Number(item.quantity || 1) + "</span>" +
          '<button type="button" data-eq-inc="' + idx + '" style="border:none; background:transparent; padding:3px 9px; cursor:pointer;" aria-label="Increase quantity">+</button>' +
          "</div>" +
          '<button type="button" data-eq-remove="' + idx + '" style="border:none; background:transparent; color:var(--text-muted); font-size:12px; cursor:pointer; text-decoration:underline;">Remove</button>' +
          "</div>" +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    const waHref = buildWhatsAppUrl(buildMultiProductMessage(enquiryItems, ""));
    footer.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; font-size:13px; color:var(--text-secondary);">' +
      "<span>Total selected items</span>" +
      '<strong style="color:var(--text-charcoal);">' + getTotalCount() + "</strong>" +
      "</div>" +
      '<div style="display:flex; flex-direction:column; gap:8px;">' +
      '<a href="' + escHtml(waHref) + '" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp" style="width:100%;" data-track-bulk-wa>Send Complete List via WhatsApp</a>' +
      '<div style="display:flex; gap:8px;">' +
      '<a href="/enquiry-list" class="btn btn-outline btn-sm" style="flex:1;">Full List Page</a>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-eq-clear>Clear</button>' +
      "</div>" +
      "</div>";
  }

  function renderEnquiryListPage() {
    const root = document.getElementById("enquiry-list-page-root");
    if (!root) return;

    if (enquiryItems.length === 0) {
      root.innerHTML =
        '<div class="glass-panel" style="padding:48px 32px; text-align:center;">' +
        '<h2 style="font-family:var(--font-serif); font-size:2rem; font-weight:500; margin:0 0 10px;">Your Beauty Enquiry List is Currently Empty</h2>' +
        '<p style="color:var(--text-secondary); max-width:540px; margin:0 auto 24px;">Browse our verified skincare, body care, hair care, fragrance and makeup catalogue and add items you want to check stock for. You can submit them all in one WhatsApp message.</p>' +
        '<div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">' +
        '<a href="/category/skincare" class="btn btn-primary">Explore Skincare</a>' +
        '<a href="/shop" class="btn btn-outline">Shop All Products</a>' +
        "</div>" +
        "</div>";
      return;
    }

    const noteEl = document.getElementById("enquiry-page-note");
    const noteVal = noteEl ? noteEl.value : "";
    const waHref = buildWhatsAppUrl(buildMultiProductMessage(enquiryItems, noteVal));

    root.innerHTML =
      '<div class="catalogue-layout" style="grid-template-columns: 1fr 340px;">' +
      '<div style="display:flex; flex-direction:column; gap:12px;">' +
      enquiryItems
        .map((item, idx) => {
          return (
            '<div class="glass-panel" style="padding:16px; display:flex; gap:16px; align-items:center;">' +
            '<a href="/product/' + escHtml(item.slug) + '" style="width:76px; height:76px; flex-shrink:0; background:#fff; border-radius:10px; border:1px solid var(--border-subtle); display:flex; align-items:center; justify-content:center; padding:6px;">' +
            '<img src="' + escHtml(item.image || "/assets/placeholder-product.svg") + '" alt="' + escHtml(item.name) + '" style="max-width:100%; max-height:100%; object-fit:contain;" onerror="this.onerror=null;this.src=\'/assets/placeholder-product.svg\';" />' +
            "</a>" +
            '<div style="flex:1; min-width:0;">' +
            '<div style="font-size:11px; text-transform:uppercase; letter-spacing:0.12em; color:var(--rose-deep); font-weight:600;">' + escHtml(item.brandName) + "</div>" +
            '<a href="/product/' + escHtml(item.slug) + '" style="font-family:var(--font-serif); font-size:1.25rem; font-weight:600; display:block; margin:2px 0;">' + escHtml(item.name) + "</a>" +
            (item.shade ? '<div style="font-size:12.5px; color:var(--text-muted);">Selected Shade: ' + escHtml(item.shade) + "</div>" : "") +
            "</div>" +
            '<div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">' +
            '<div style="display:inline-flex; align-items:center; border:1px solid var(--border-rose); border-radius:999px; background:#fff;">' +
            '<button type="button" data-eq-dec="' + idx + '" style="border:none; background:transparent; padding:6px 12px; cursor:pointer;">−</button>' +
            '<span style="font-size:13px; font-weight:600; padding:0 8px;">' + Number(item.quantity || 1) + "</span>" +
            '<button type="button" data-eq-inc="' + idx + '" style="border:none; background:transparent; padding:6px 12px; cursor:pointer;">+</button>' +
            "</div>" +
            '<button type="button" data-eq-remove="' + idx + '" class="btn btn-ghost btn-sm">Remove</button>' +
            "</div>" +
            "</div>"
          );
        })
        .join("") +
      "</div>" +
      '<aside class="glass-panel" style="padding:24px; height:fit-content;">' +
      '<span class="eyebrow">Direct Concierge</span>' +
      '<h2 style="font-family:var(--font-serif); font-size:1.75rem; font-weight:500; margin:6px 0 12px;">Enquiry Summary</h2>' +
      '<p style="font-size:13.5px; color:var(--text-secondary); margin:0 0 16px;">No prices or checkout required. Send this list to Saz Beauty Banex on WhatsApp (' + escHtml(CFG.whatsappDisplay) + ") to confirm real-time stock and pricing.</p>" +
      '<div style="display:flex; justify-content:space-between; padding:10px 0; border-top:1px solid var(--border-subtle); border-bottom:1px solid var(--border-subtle); margin-bottom:14px; font-size:13.5px;">' +
      "<span>Selected Products</span><strong>" + getTotalCount() + "</strong>" +
      "</div>" +
      '<div class="form-field" style="margin-bottom:16px;">' +
      '<label class="form-label" for="enquiry-page-note">Optional Note (Skin Type / Delivery City)</label>' +
      '<textarea id="enquiry-page-note" class="form-textarea" style="min-height:80px;" placeholder="e.g., Delivery to Maitama, Abuja — please confirm latest batch">' + escHtml(noteVal) + "</textarea>" +
      "</div>" +
      '<a id="enquiry-page-wa-btn" href="' + escHtml(waHref) + '" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-lg" style="width:100%; margin-bottom:10px;" data-track-bulk-wa>Send List on WhatsApp</a>' +
      '<button type="button" class="btn btn-outline btn-sm" style="width:100%;" data-eq-clear>Clear Enquiry List</button>' +
      "</aside>" +
      "</div>";

    const updatedNote = document.getElementById("enquiry-page-note");
    const waBtn = document.getElementById("enquiry-page-wa-btn");
    if (updatedNote && waBtn) {
      updatedNote.addEventListener("input", function () {
        waBtn.href = buildWhatsAppUrl(buildMultiProductMessage(enquiryItems, updatedNote.value));
      });
    }
  }

  /* -------------------- Drawer & Mobile Menu -------------------- */
  function setEnquiryDrawerOpen(open) {
    const bd = document.getElementById("enquiry-drawer-backdrop");
    const panel = document.getElementById("enquiry-drawer-panel");
    if (!bd || !panel) return;
    bd.classList.toggle("is-hidden", !open);
    panel.classList.toggle("is-hidden", !open);
    document.body.style.overflow = open ? "hidden" : "";
  }

  function setMobileMenuOpen(open) {
    const bd = document.getElementById("mobile-nav-backdrop");
    const drawer = document.getElementById("mobile-nav-drawer");
    if (!bd || !drawer) return;
    bd.classList.toggle("is-hidden", !open);
    drawer.classList.toggle("is-hidden", !open);
    document.body.style.overflow = open ? "hidden" : "";
  }

  /* -------------------- Live Search Suggestions -------------------- */
  function attachLiveSearch(inputId, panelId, clearBtnId) {
    const input = document.getElementById(inputId);
    const panel = document.getElementById(panelId);
    const clearBtn = clearBtnId ? document.getElementById(clearBtnId) : null;
    if (!input || !panel) return;

    let timer = null;
    let ctrl = null;

    function hidePanel() {
      panel.classList.add("is-hidden");
    }

    function renderSuggestions(q, data) {
      const products = data.products || [];
      const brands = data.brands || [];
      const categories = data.categories || [];
      if (products.length === 0 && brands.length === 0 && categories.length === 0) {
        panel.innerHTML =
          '<div style="padding:16px; text-align:center; font-size:13px; color:var(--text-secondary);">' +
          'No instant matches for "<strong>' + escHtml(q) + '</strong>". ' +
          '<a href="/shop?q=' + encodeURIComponent(q) + '" style="color:var(--rose-deep); font-weight:600;">Search full catalogue &rarr;</a>' +
          "</div>";
        panel.classList.remove("is-hidden");
        return;
      }

      let html = "";
      if (categories.length > 0) {
        html += '<div class="suggestion-group-title">Categories</div>';
        categories.forEach((c) => {
          html +=
            '<a href="/category/' + escHtml(c.slug) + '" class="suggestion-product">' +
            '<span style="font-size:13.5px; font-weight:500;">' + escHtml(c.name) + "</span>" +
            '<span style="margin-left:auto; font-size:11.5px; color:var(--text-muted);">' + Number(c.product_count) + " products</span>" +
            "</a>";
        });
      }
      if (brands.length > 0) {
        html += '<div class="suggestion-group-title">Brands</div>';
        brands.forEach((b) => {
          html +=
            '<a href="/brand/' + escHtml(b.slug) + '" class="suggestion-product">' +
            '<span style="font-size:13.5px; font-weight:500;">' + escHtml(b.name) + "</span>" +
            '<span style="margin-left:auto; font-size:11.5px; color:var(--text-muted);">' + Number(b.product_count) + " items</span>" +
            "</a>";
        });
      }
      if (products.length > 0) {
        html += '<div class="suggestion-group-title">Products</div>';
        products.forEach((p) => {
          html +=
            '<a href="/product/' + escHtml(p.slug) + '" class="suggestion-product">' +
            '<img class="suggestion-thumb" src="' + escHtml(p.main_image || "/assets/placeholder-product.svg") + '" alt="" onerror="this.onerror=null;this.src=\'/assets/placeholder-product.svg\';" />' +
            '<div style="min-width:0;">' +
            '<div style="font-size:11px; text-transform:uppercase; letter-spacing:0.1em; color:var(--accent-rose-deep); font-weight:600;">' + escHtml(p.brand_name) + "</div>" +
            '<div style="font-size:13px; color:var(--text-charcoal); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + escHtml(p.name) + "</div>" +
            "</div>" +
            "</a>";
        });
      }
      html +=
        '<a href="/shop?q=' + encodeURIComponent(q) + '" class="suggestion-product" style="justify-content:center; font-size:12.5px; font-weight:600; color:var(--accent-rose-deep); border-top:1px solid var(--border-hairline); margin-top:6px;">View all search results for "' + escHtml(q) + '" &rarr;</a>';
      panel.innerHTML = html;
      panel.classList.remove("is-hidden");
    }

    let lastQuery = "";
    function triggerSearch() {
      const q = input.value.trim();
      if (clearBtn) clearBtn.classList.toggle("is-hidden", q.length === 0);
      clearTimeout(timer);
      if (q.length < 2) {
        lastQuery = "";
        hidePanel();
        return;
      }
      if (q === lastQuery && !panel.classList.contains("is-hidden")) return;
      timer = setTimeout(async () => {
        if (ctrl) ctrl.abort();
        ctrl = new AbortController();
        lastQuery = q;
        try {
          const res = await fetch("/api/search-suggestions.php?q=" + encodeURIComponent(q), {
            signal: ctrl.signal,
            cache: "no-store",
          });
          if (res.ok) {
            const data = await res.json();
            renderSuggestions(q, data);
          }
        } catch (_) {}
      }, 120);
    }

    input.addEventListener("input", triggerSearch);
    input.addEventListener("keyup", triggerSearch);
    input.addEventListener("focus", function () {
      if (input.value.trim().length >= 2) triggerSearch();
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        input.value = "";
        lastQuery = "";
        clearBtn.classList.add("is-hidden");
        hidePanel();
        input.focus();
      });
    }

    document.addEventListener("mousedown", function (ev) {
      const wrap = input.closest(".header-search, .mobile-search-bar");
      if (wrap && !wrap.contains(ev.target)) {
        hidePanel();
      }
    });
  }

  /* -------------------- Product Detail Page Interactions -------------------- */
  function initProductDetail() {
    const pdp = document.getElementById("pdp-root");
    if (!pdp) return;

    const pid = Number(pdp.getAttribute("data-product-id") || 0);
    const catSlug = pdp.getAttribute("data-category-slug") || "";
    const brandSlug = pdp.getAttribute("data-brand-slug") || "";
    if (pid > 0) {
      trackEvent({ type: "view", productId: pid, categorySlug: catSlug, brandSlug: brandSlug });
    }

    const mainImg = document.getElementById("pdp-main-img");
    const thumbs = pdp.querySelectorAll("[data-pdp-thumb]");
    thumbs.forEach((btn) => {
      btn.addEventListener("click", function () {
        const src = btn.getAttribute("data-pdp-thumb");
        if (mainImg && src) mainImg.src = src;
        thumbs.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    // Zoom modal
    const zoomBtn = document.getElementById("pdp-zoom-trigger");
    const zoomModal = document.getElementById("pdp-zoom-modal");
    const zoomImg = document.getElementById("pdp-zoom-img");
    if (zoomBtn && zoomModal && zoomImg && mainImg) {
      zoomBtn.addEventListener("click", function () {
        zoomImg.src = mainImg.src;
        zoomModal.classList.remove("is-hidden");
      });
      zoomModal.addEventListener("click", function () {
        zoomModal.classList.add("is-hidden");
      });
    }

    // Shade swatch selector
    const shadeBtns = pdp.querySelectorAll("[data-shade-name]");
    const shadeLabel = document.getElementById("pdp-selected-shade");
    const pdpWaBtn = document.getElementById("pdp-wa-btn");
    const pdpAddBtn = document.getElementById("pdp-add-btn");

    shadeBtns.forEach((btn) => {
      btn.addEventListener("click", function () {
        const shadeName = btn.getAttribute("data-shade-name") || "";
        shadeBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        if (shadeLabel) shadeLabel.textContent = shadeName;

        if (pdpWaBtn) {
          const pName = pdp.getAttribute("data-product-name") || "";
          const bName = pdp.getAttribute("data-brand-name") || "";
          const sizeVol = pdp.getAttribute("data-size-volume") || "";
          const lines = [
            "Hello Saz Beauty Banex, I am interested in this product:",
            "",
            "Product: " + pName,
            "Brand: " + bName,
            "Preferred Shade / Variation: " + shadeName,
          ];
          if (sizeVol) lines.push("Size / Volume: " + sizeVol);
          lines.push("Product Link: " + window.location.href);
          lines.push("");
          lines.push("Please confirm availability and provide further details.");
          pdpWaBtn.href = buildWhatsAppUrl(lines.join("\n"));
        }
        if (pdpAddBtn) {
          try {
            const payload = JSON.parse(pdpAddBtn.getAttribute("data-add-enquiry") || "{}");
            payload.shade = shadeName;
            pdpAddBtn.setAttribute("data-add-enquiry", JSON.stringify(payload));
          } catch (_) {}
        }
      });
    });
  }

  /* -------------------- AJAX Forms (Consultation & Contact) -------------------- */
  function initAjaxForms() {
    const consultForm = document.getElementById("consultation-form");
    if (consultForm) {
      consultForm.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        const statusBox = document.getElementById("consultation-status");
        const submitBtn = consultForm.querySelector('button[type="submit"]');
        const concerns = Array.from(
          consultForm.querySelectorAll('input[name="concerns[]"]:checked')
        ).map((el) => el.value);

        const payload = {
          csrf_token: CFG.csrfToken,
          customer_name: (consultForm.querySelector('[name="customer_name"]')?.value || "").trim(),
          phone: (consultForm.querySelector('[name="phone"]')?.value || "").trim(),
          email: (consultForm.querySelector('[name="email"]')?.value || "").trim(),
          skin_type: consultForm.querySelector('[name="skin_type"]')?.value || "",
          concerns,
          current_routine: (consultForm.querySelector('[name="current_routine"]')?.value || "").trim(),
          goals: (consultForm.querySelector('[name="goals"]')?.value || "").trim(),
          preferred_contact: consultForm.querySelector('[name="preferred_contact"]')?.value || "WhatsApp",
          website_hp: consultForm.querySelector('[name="website_hp"]')?.value || "",
        };

        if (submitBtn) submitBtn.disabled = true;
        if (statusBox) {
          statusBox.classList.remove("is-hidden");
          statusBox.innerHTML = '<div class="glass-panel" style="padding:14px 18px;">Submitting your consultation request...</div>';
        }

        try {
          const res = await fetch("/api/consultation.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            throw new Error(data.error || "Unable to submit consultation request.");
          }
          const waSummary =
            "Hello Saz Beauty Banex, I just submitted a Free Skincare Consultation request.\n\n" +
            "Name: " + payload.customer_name + "\n" +
            "Skin Type: " + payload.skin_type + "\n" +
            (concerns.length ? "Primary Concerns: " + concerns.join(", ") + "\n" : "") +
            (payload.goals ? "Beauty Goals: " + payload.goals + "\n" : "") +
            "\nPlease advise on a personalised skincare routine.";

          if (statusBox) {
            statusBox.innerHTML =
              '<div class="glass-panel" style="padding:20px; border-color:rgba(30,126,79,0.35); background:rgba(232,246,238,0.85);">' +
              '<strong style="color:#1B6B42; display:block; margin-bottom:6px;">Consultation Request Received!</strong>' +
              '<p style="font-size:13.5px; margin:0 0 14px; color:var(--text-secondary);">Thank you, ' + escHtml(payload.customer_name) + ". Our skincare specialists have saved your consultation profile. For an immediate reply, continue directly on WhatsApp:</p>" +
              '<a href="' + escHtml(buildWhatsAppUrl(waSummary)) + '" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">Continue Consultation on WhatsApp</a>' +
              "</div>";
          }
          consultForm.reset();
        } catch (err) {
          if (statusBox) {
            statusBox.innerHTML =
              '<div class="glass-panel" style="padding:14px 18px; border-color:rgba(156,95,106,0.5); color:#8B2635;">' +
              escHtml(err.message || "Submission failed. Please try again.") +
              "</div>";
          }
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }

    const contactForm = document.getElementById("contact-form");
    if (contactForm) {
      contactForm.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        const statusBox = document.getElementById("contact-status");
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const payload = {
          csrf_token: CFG.csrfToken,
          name: (contactForm.querySelector('[name="name"]')?.value || "").trim(),
          email: (contactForm.querySelector('[name="email"]')?.value || "").trim(),
          phone: (contactForm.querySelector('[name="phone"]')?.value || "").trim(),
          subject: (contactForm.querySelector('[name="subject"]')?.value || "").trim(),
          message: (contactForm.querySelector('[name="message"]')?.value || "").trim(),
          website_hp: contactForm.querySelector('[name="website_hp"]')?.value || "",
        };

        if (submitBtn) submitBtn.disabled = true;
        if (statusBox) {
          statusBox.classList.remove("is-hidden");
          statusBox.innerHTML = '<div class="glass-panel" style="padding:14px 18px;">Sending your message...</div>';
        }
        try {
          const res = await fetch("/api/contact.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            throw new Error(data.error || "Unable to send your message.");
          }
          if (statusBox) {
            statusBox.innerHTML =
              '<div class="glass-panel" style="padding:18px; border-color:rgba(30,126,79,0.35); background:rgba(232,246,238,0.85); color:#1B6B42;">' +
              "<strong>Message Received!</strong> Thank you for contacting Saz Beauty Banex. Our team will respond shortly." +
              "</div>";
          }
          contactForm.reset();
        } catch (err) {
          if (statusBox) {
            statusBox.innerHTML =
              '<div class="glass-panel" style="padding:14px 18px; border-color:rgba(156,95,106,0.5); color:#8B2635;">' +
              escHtml(err.message || "Unable to send message.") +
              "</div>";
          }
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }
  }

  /* -------------------- Global Delegated Clicks -------------------- */
  document.addEventListener("click", function (ev) {
    const target = ev.target.closest("[data-add-enquiry], [data-add-bundle], [data-open-enquiry-drawer], [data-close-enquiry-drawer], [data-open-mobile-menu], [data-close-mobile-menu], [data-toggle-mobile-search], [data-toggle-mobile-filters], [data-eq-inc], [data-eq-dec], [data-eq-remove], [data-eq-clear], [data-track-wa], [data-track-bulk-wa]");
    if (!target) return;

    if (target.hasAttribute("data-add-enquiry")) {
      try {
        const item = JSON.parse(target.getAttribute("data-add-enquiry") || "{}");
        if (item.productId) addEnquiryItem(item, false);
      } catch (_) {}
      return;
    }

    if (target.hasAttribute("data-add-bundle")) {
      try {
        const items = JSON.parse(target.getAttribute("data-add-bundle") || "[]");
        if (Array.isArray(items) && items.length > 0) {
          items.forEach((it) => addEnquiryItem(it, true));
          showToast("Added " + items.length + " bundle products to your Enquiry List");
          setEnquiryDrawerOpen(true);
        }
      } catch (_) {}
      return;
    }

    if (target.hasAttribute("data-open-enquiry-drawer")) {
      setEnquiryDrawerOpen(true);
      return;
    }

    if (target.hasAttribute("data-close-enquiry-drawer")) {
      setEnquiryDrawerOpen(false);
      return;
    }

    if (target.hasAttribute("data-open-mobile-menu")) {
      setMobileMenuOpen(true);
      return;
    }

    if (target.hasAttribute("data-close-mobile-menu")) {
      setMobileMenuOpen(false);
      return;
    }

    if (target.hasAttribute("data-toggle-mobile-search")) {
      const bar = document.getElementById("mobile-search-bar");
      if (bar) {
        bar.classList.toggle("is-hidden");
        if (!bar.classList.contains("is-hidden")) {
          const inp = document.getElementById("mobile-search-input");
          if (inp) inp.focus();
        }
      }
      return;
    }

    if (target.hasAttribute("data-toggle-mobile-filters")) {
      const panel = document.getElementById("filter-sidebar-panel");
      if (panel) panel.classList.toggle("mobile-open");
      return;
    }

    if (target.hasAttribute("data-eq-inc")) {
      updateQuantity(Number(target.getAttribute("data-eq-inc")), 1);
      return;
    }

    if (target.hasAttribute("data-eq-dec")) {
      updateQuantity(Number(target.getAttribute("data-eq-dec")), -1);
      return;
    }

    if (target.hasAttribute("data-eq-remove")) {
      removeEnquiryItem(Number(target.getAttribute("data-eq-remove")));
      return;
    }

    if (target.hasAttribute("data-eq-clear")) {
      clearEnquiryList();
      return;
    }

    if (target.hasAttribute("data-track-wa")) {
      trackEvent({
        type: "whatsapp_enquiry",
        productId: Number(target.getAttribute("data-track-wa")) || null,
        categorySlug: target.getAttribute("data-cat-slug") || "",
        brandSlug: target.getAttribute("data-brand-slug") || "",
      });
      return;
    }

    if (target.hasAttribute("data-track-bulk-wa")) {
      enquiryItems.forEach((it) => {
        trackEvent({ type: "whatsapp_enquiry", productId: it.productId });
      });
    }
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      setEnquiryDrawerOpen(false);
      setMobileMenuOpen(false);
      const zm = document.getElementById("pdp-zoom-modal");
      if (zm) zm.classList.add("is-hidden");
    }
  });

  /* -------------------- Brands Directory Client Filter -------------------- */
  function initBrandsSearch() {
    const searchInput = document.getElementById("brands-filter-input");
    const letterBtns = document.querySelectorAll("[data-brand-letter]");
    const cards = document.querySelectorAll("[data-brand-card]");
    if (!searchInput && letterBtns.length === 0) return;

    let activeLetter = "ALL";
    function applyFilter() {
      const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      cards.forEach((card) => {
        const name = (card.getAttribute("data-brand-name") || "").toLowerCase();
        const first = (card.getAttribute("data-brand-letter-val") || "").toUpperCase();
        const matchQ = !q || name.includes(q);
        const matchL = activeLetter === "ALL" || first === activeLetter;
        card.classList.toggle("is-hidden", !(matchQ && matchL));
      });
    }

    if (searchInput) searchInput.addEventListener("input", applyFilter);
    letterBtns.forEach((btn) => {
      btn.addEventListener("click", function () {
        activeLetter = btn.getAttribute("data-brand-letter") || "ALL";
        letterBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        applyFilter();
      });
    });
  }

  /* -------------------- Boot -------------------- */
  function bootApp() {
    syncEnquiryUI(false);
    attachLiveSearch("desktop-search-input", "desktop-search-suggestions", "desktop-search-clear");
    attachLiveSearch("mobile-search-input", "mobile-search-suggestions", null);
    initProductDetail();
    initAjaxForms();
    initBrandsSearch();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootApp);
  } else {
    bootApp();
  }
})();
