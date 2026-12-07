<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/bootstrap.php';
require_once dirname(__DIR__) . '/includes/icons.php';

$isLocked = file_exists(SAZ_INSTALL_LOCK);
$csrf = csrf_token();
$detectedUrl = current_origin();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Installation Wizard | SAZ BEAUTY BANEX</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/style.css?v=20261207" />
  <style>
    .wizard-wrap { max-width: 780px; margin: 40px auto 64px; padding: 0 20px; }
    .wizard-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 24px; }
    .wizard-step-pill { padding: 10px 12px; border-radius: 12px; border: 1px solid var(--border-subtle); background: rgba(255,255,255,0.75); font-size: 12px; color: var(--text-muted); text-align: center; }
    .wizard-step-pill.active { border-color: var(--rose-deep); background: var(--bg-blush); color: var(--text-charcoal); font-weight: 600; }
    .wizard-step-pill.done { border-color: rgba(30,126,79,0.35); background: rgba(232,246,238,0.85); color: #1B6B42; font-weight: 600; }
    .check-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--border-subtle); font-size: 13.5px; }
    .status-pass { color: #1B6B42; font-weight: 600; }
    .status-fail { color: #A62639; font-weight: 600; }
    @media (max-width: 640px) { .wizard-steps { grid-template-columns: repeat(2, 1fr); } }
  </style>
</head>
<body>
  <div class="wizard-wrap">
    <div style="text-align:center; margin-bottom:26px;">
      <?= render_brand_logo() ?>
      <p style="font-size:13px; color:var(--text-secondary); margin:10px 0 0;">
        Standard cPanel PHP &amp; MySQL Installation Wizard
      </p>
    </div>

    <?php if ($isLocked): ?>
      <div class="glass-panel" style="padding:36px; text-align:center;">
        <span class="badge badge-confirmed" style="margin-bottom:14px;">Installation Locked &amp; Secured</span>
        <h1 style="font-family:var(--font-serif); font-size:2rem; font-weight:500; margin:0 0 12px;">
          SAZ BEAUTY BANEX Is Already Installed
        </h1>
        <p style="color:var(--text-secondary); font-size:14.5px; line-height:1.7; max-width:540px; margin:0 auto 24px;">
          For security, this browser installer is permanently disabled by <code>installation/installed.lock</code>. As an extra best practice on cPanel, you may also delete the <code>/installation/</code> folder using File Manager.
        </p>
        <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
          <a href="/" class="btn btn-primary">Open Storefront</a>
          <a href="/admin/" class="btn btn-outline">Open Admin Dashboard</a>
        </div>
      </div>
    <?php else: ?>
      <div class="wizard-steps">
        <div class="wizard-step-pill active" id="pill-1">1. Server Check</div>
        <div class="wizard-step-pill" id="pill-2">2. MySQL Database</div>
        <div class="wizard-step-pill" id="pill-3">3. Import 5,007 Products</div>
        <div class="wizard-step-pill" id="pill-4">4. Admin &amp; Launch</div>
      </div>

      <div id="wizard-alert" class="glass-panel is-hidden" style="padding:14px 18px; margin-bottom:18px; border-color:rgba(166,38,57,0.4); color:#8B2635; font-size:13.5px;"></div>

      <!-- STEP 1 -->
      <section class="glass-panel" id="step-1" style="padding:30px;">
        <span class="eyebrow">Step 1 of 4</span>
        <h1 style="font-family:var(--font-serif); font-size:1.95rem; font-weight:500; margin:6px 0 8px;">Server &amp; PHP Compatibility Check</h1>
        <p style="font-size:13.5px; color:var(--text-secondary); margin:0 0 20px;">
          Verifying PHP 8.2+, required MySQL PDO/image extensions, writable cPanel folders, and seed package files.
        </p>
        <div id="env-check-results" style="margin-bottom:22px;">Running system checks...</div>
        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn btn-outline btn-sm" id="btn-recheck">Re-Check</button>
          <button type="button" class="btn btn-primary" id="btn-to-step-2" disabled>Continue to Database &rarr;</button>
        </div>
      </section>

      <!-- STEP 2 -->
      <section class="glass-panel is-hidden" id="step-2" style="padding:30px;">
        <span class="eyebrow">Step 2 of 4</span>
        <h2 style="font-family:var(--font-serif); font-size:1.95rem; font-weight:500; margin:6px 0 8px;">MySQL / MariaDB Credentials</h2>
        <p style="font-size:13.5px; color:var(--text-secondary); margin:0 0 20px;">
          Enter the database details created inside cPanel &rarr; MySQL Databases (ensure the user is assigned with ALL PRIVILEGES).
        </p>

        <div class="form-grid">
          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="db_host">Database Host</label>
              <input id="db_host" type="text" class="form-input" value="localhost" />
            </div>
            <div class="form-field">
              <label class="form-label" for="db_port">Port</label>
              <input id="db_port" type="number" class="form-input" value="3306" />
            </div>
          </div>
          <div class="form-field">
            <label class="form-label" for="db_name">Database Name *</label>
            <input id="db_name" type="text" class="form-input" placeholder="e.g., cpaneluser_sazbeauty" />
          </div>
          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="db_user">Database Username *</label>
              <input id="db_user" type="text" class="form-input" placeholder="e.g., cpaneluser_sazadmin" />
            </div>
            <div class="form-field">
              <label class="form-label" for="db_pass">Database Password</label>
              <input id="db_pass" type="password" class="form-input" autocomplete="new-password" />
            </div>
          </div>
        </div>

        <div id="db-test-msg" class="is-hidden" style="margin-top:16px; padding:12px 16px; border-radius:10px; background:rgba(232,246,238,0.85); color:#1B6B42; font-size:13.5px;"></div>

        <div style="display:flex; justify-content:space-between; margin-top:24px; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" id="btn-back-1">&larr; Back</button>
          <div style="display:flex; gap:10px;">
            <button type="button" class="btn btn-rose" id="btn-test-db">Test Connection</button>
            <button type="button" class="btn btn-primary" id="btn-to-step-3" disabled>Continue to Import &rarr;</button>
          </div>
        </div>
      </section>

      <!-- STEP 3 -->
      <section class="glass-panel is-hidden" id="step-3" style="padding:30px;">
        <span class="eyebrow">Step 3 of 4</span>
        <h2 style="font-family:var(--font-serif); font-size:1.95rem; font-weight:500; margin:6px 0 8px;">Create Tables &amp; Import 5,007 Products</h2>
        <p style="font-size:13.5px; color:var(--text-secondary); margin:0 0 20px;">
          This automatically builds all 16 MySQL tables, indexes, 73 cosmetics-first categories, 339 brands, 5 curated bundles, Nigerian market intelligence, and imports all 5,007 verified beauty products in timeout-safe batches.
        </p>

        <div class="progress-bar-track" style="margin-bottom:10px;">
          <div class="progress-bar-fill" id="import-progress-bar" style="width:0%;"></div>
        </div>
        <div id="import-progress-text" style="font-size:13px; color:var(--text-secondary); margin-bottom:20px;">Ready to initialize database and begin batched import.</div>

        <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" id="btn-back-2">&larr; Back</button>
          <div style="display:flex; gap:10px;">
            <button type="button" class="btn btn-rose" id="btn-start-import">Create Tables &amp; Import Catalogue</button>
            <button type="button" class="btn btn-primary" id="btn-to-step-4" disabled>Continue to Admin Setup &rarr;</button>
          </div>
        </div>
      </section>

      <!-- STEP 4 -->
      <section class="glass-panel is-hidden" id="step-4" style="padding:30px;">
        <span class="eyebrow">Step 4 of 4</span>
        <h2 style="font-family:var(--font-serif); font-size:1.95rem; font-weight:500; margin:6px 0 8px;">Create First Admin Account &amp; Store Details</h2>
        <p style="font-size:13.5px; color:var(--text-secondary); margin:0 0 20px;">
          No default password exists. Create your private administrator credentials (stored with strong PHP <code>password_hash()</code>).
        </p>

        <div class="form-grid">
          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="admin_username">Admin Username *</label>
              <input id="admin_username" type="text" class="form-input" placeholder="e.g., sazadmin" />
            </div>
            <div class="form-field">
              <label class="form-label" for="admin_email">Admin Email *</label>
              <input id="admin_email" type="email" class="form-input" placeholder="admin@sazbeautycosmetic.com.ng" />
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="admin_password">Admin Password (min 8 chars) *</label>
              <input id="admin_password" type="password" class="form-input" autocomplete="new-password" />
            </div>
            <div class="form-field">
              <label class="form-label" for="admin_password_confirm">Confirm Password *</label>
              <input id="admin_password_confirm" type="password" class="form-input" autocomplete="new-password" />
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="whatsapp_number">Official WhatsApp Number *</label>
              <input id="whatsapp_number" type="text" class="form-input" value="+2349066062929" />
            </div>
            <div class="form-field">
              <label class="form-label" for="site_url">Production Site URL *</label>
              <input id="site_url" type="url" class="form-input" value="<?= e($detectedUrl) ?>" />
            </div>
          </div>
          <div class="form-field">
            <label class="form-label" for="store_address">Store Address</label>
            <input id="store_address" type="text" class="form-input" value="Banex Plaza, Wuse 2, Abuja, Nigeria" />
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-top:24px;">
          <button type="button" class="btn btn-outline" id="btn-back-3">&larr; Back</button>
          <button type="button" class="btn btn-whatsapp btn-lg" id="btn-finalize">Complete Installation &amp; Lock Wizard</button>
        </div>
      </section>

      <!-- COMPLETE -->
      <section class="glass-panel is-hidden" id="step-done" style="padding:36px; text-align:center;">
        <span class="badge badge-confirmed" style="margin-bottom:14px;">Installation Complete</span>
        <h2 style="font-family:var(--font-serif); font-size:2.1rem; font-weight:500; margin:0 0 10px;">
          SAZ BEAUTY BANEX Is Ready!
        </h2>
        <p id="done-summary" style="color:var(--text-secondary); font-size:14.5px; line-height:1.7; max-width:540px; margin:0 auto 22px;"></p>
        <p style="font-size:12.5px; color:var(--text-muted); margin:0 0 24px;">
          <code>config/config.php</code> has been saved securely and <code>installation/installed.lock</code> now prevents re-installation. You may also delete the <code>/installation/</code> folder in cPanel File Manager.
        </p>
        <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
          <a href="/" class="btn btn-primary btn-lg">Open Live Storefront</a>
          <a href="/admin/" class="btn btn-outline btn-lg">Sign In to Admin Dashboard</a>
        </div>
      </section>
    <?php endif; ?>

    <p style="text-align:center; font-size:12px; color:var(--text-muted); margin-top:28px;">
      SAZ BEAUTY BANEX &bull; Designed by @omobatechng
    </p>
  </div>

<?php if (!$isLocked): ?>
<script>
(function () {
  const CSRF = <?= json_encode($csrf) ?>;
  const alertBox = document.getElementById("wizard-alert");

  function showError(msg) {
    alertBox.textContent = msg;
    alertBox.classList.remove("is-hidden");
  }
  function clearError() {
    alertBox.classList.add("is-hidden");
  }
  function showStep(n) {
    clearError();
    [1, 2, 3, 4].forEach((i) => {
      const sec = document.getElementById("step-" + i);
      const pill = document.getElementById("pill-" + i);
      if (sec) sec.classList.toggle("is-hidden", i !== n);
      if (pill) {
        pill.classList.toggle("active", i === n);
        pill.classList.toggle("done", i < n);
      }
    });
  }

  async function postApi(payload) {
    payload.csrf_token = CSRF;
    const res = await fetch("/installation/api.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Request failed.");
    }
    return data;
  }

  async function runEnvCheck() {
    const out = document.getElementById("env-check-results");
    out.textContent = "Checking server environment...";
    try {
      const data = await postApi({ action: "check_env" });
      let html = '<div class="check-row"><span>PHP Version (&ge; 8.2.0) — Found ' + data.php_version + '</span><span class="' + (data.php_ok ? "status-pass" : "status-fail") + '">' + (data.php_ok ? "PASS" : "FAIL") + "</span></div>";
      data.extensions.forEach((ex) => {
        html += '<div class="check-row"><span>PHP Extension: ' + ex.name + '</span><span class="' + (ex.ok ? "status-pass" : "status-fail") + '">' + (ex.ok ? "Loaded" : "Missing") + "</span></div>";
      });
      data.directories.forEach((d) => {
        html += '<div class="check-row"><span>Writable Folder: ' + d.name + '</span><span class="' + (d.ok ? "status-pass" : "status-fail") + '">' + (d.ok ? "Writable" : "Not Writable") + "</span></div>";
      });
      html += '<div class="check-row"><span>Catalogue Seed Package (schema.sql &amp; seed_data.json)</span><span class="' + (data.seed_files_ok ? "status-pass" : "status-fail") + '">' + (data.seed_files_ok ? "Ready" : "Missing") + "</span></div>";
      out.innerHTML = html;
      document.getElementById("btn-to-step-2").disabled = !data.ready;
    } catch (err) {
      showError(err.message);
    }
  }

  document.getElementById("btn-recheck").addEventListener("click", runEnvCheck);
  document.getElementById("btn-to-step-2").addEventListener("click", () => showStep(2));
  document.getElementById("btn-back-1").addEventListener("click", () => showStep(1));
  document.getElementById("btn-back-2").addEventListener("click", () => showStep(2));
  document.getElementById("btn-back-3").addEventListener("click", () => showStep(3));

  document.getElementById("btn-test-db").addEventListener("click", async () => {
    clearError();
    const btn = document.getElementById("btn-test-db");
    const msg = document.getElementById("db-test-msg");
    btn.disabled = true;
    msg.classList.add("is-hidden");
    try {
      const data = await postApi({
        action: "test_db",
        db_host: document.getElementById("db_host").value.trim(),
        db_port: Number(document.getElementById("db_port").value || 3306),
        db_name: document.getElementById("db_name").value.trim(),
        db_user: document.getElementById("db_user").value.trim(),
        db_pass: document.getElementById("db_pass").value,
      });
      msg.textContent = data.message;
      msg.classList.remove("is-hidden");
      document.getElementById("btn-to-step-3").disabled = false;
    } catch (err) {
      showError(err.message);
      document.getElementById("btn-to-step-3").disabled = true;
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById("btn-to-step-3").addEventListener("click", () => showStep(3));

  document.getElementById("btn-start-import").addEventListener("click", async () => {
    clearError();
    const btn = document.getElementById("btn-start-import");
    const bar = document.getElementById("import-progress-bar");
    const txt = document.getElementById("import-progress-text");
    btn.disabled = true;
    try {
      txt.textContent = "Creating 16 MySQL tables and importing 73 categories, 339 brands, bundles and Nigerian market trends...";
      bar.style.width = "6%";
      const init = await postApi({ action: "init_schema" });
      const total = Number(init.total_products || 0);
      let offset = 0;
      const batchSize = 250;

      while (offset < total) {
        txt.textContent = "Importing verified beauty catalogue: " + offset.toLocaleString() + " / " + total.toLocaleString() + " products...";
        const batch = await postApi({ action: "import_batch", offset, limit: batchSize });
        offset = Number(batch.imported || total);
        const pct = Math.min(100, Math.round((offset / Math.max(1, total)) * 100));
        bar.style.width = pct + "%";
        if (batch.done) break;
      }

      bar.style.width = "100%";
      txt.textContent = "Success! Imported " + total.toLocaleString() + " products across " + init.brands + " brands and " + init.categories + " categories.";
      document.getElementById("btn-to-step-4").disabled = false;
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
    }
  });

  document.getElementById("btn-to-step-4").addEventListener("click", () => showStep(4));

  document.getElementById("btn-finalize").addEventListener("click", async () => {
    clearError();
    const btn = document.getElementById("btn-finalize");
    btn.disabled = true;
    try {
      const data = await postApi({
        action: "finalize",
        admin_username: document.getElementById("admin_username").value.trim(),
        admin_email: document.getElementById("admin_email").value.trim(),
        admin_password: document.getElementById("admin_password").value,
        admin_password_confirm: document.getElementById("admin_password_confirm").value,
        whatsapp_number: document.getElementById("whatsapp_number").value.trim(),
        site_url: document.getElementById("site_url").value.trim(),
        store_address: document.getElementById("store_address").value.trim(),
      });
      document.getElementById("step-4").classList.add("is-hidden");
      document.getElementById("pill-4").classList.add("done");
      document.getElementById("step-done").classList.remove("is-hidden");
      document.getElementById("done-summary").textContent =
        "Your MySQL catalogue is live with " + Number(data.products_count).toLocaleString() +
        " verified products across " + Number(data.brands_count).toLocaleString() +
        " beauty brands. Sign in at /admin/ using username \"" + data.admin_username +
        "\" (or email " + data.admin_email + ") and the password you just created.";
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
    }
  });

  runEnvCheck();
})();
</script>
<?php endif; ?>
</body>
</html>
