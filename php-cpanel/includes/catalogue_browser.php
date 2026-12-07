<?php
declare(strict_types=1);

/**
 * Reusable server-rendered catalogue browser with faceted sidebar filters,
 * live sorting, active filter chips, and accessible pagination.
 *
 * Expected array $browserOpts:
 *   baseAction (string e.g. '/shop', '/category/skincare', '/brand/cerave')
 *   lockedCategory (string optional)
 *   lockedBrand (string optional)
 *   result (array from query_products)
 *   categoriesTree (array)
 *   settings (array)
 */
function render_catalogue_browser(array $browserOpts): void {
    $baseAction = (string)($browserOpts['baseAction'] ?? '/shop');
    $lockedCategory = (string)($browserOpts['lockedCategory'] ?? '');
    $lockedBrand = (string)($browserOpts['lockedBrand'] ?? '');
    $result = $browserOpts['result'];
    $categoriesTree = $browserOpts['categoriesTree'] ?? [];
    $settings = $browserOpts['settings'] ?? [];

    $q = trim((string)($_GET['q'] ?? ''));
    $category = $lockedCategory !== '' ? $lockedCategory : trim((string)($_GET['category'] ?? ''));
    $brand = $lockedBrand !== '' ? $lockedBrand : trim((string)($_GET['brand'] ?? ''));
    $productType = trim((string)($_GET['productType'] ?? ''));
    $skinType = trim((string)($_GET['skinType'] ?? ''));
    $stockStatus = trim((string)($_GET['stockStatus'] ?? ''));
    $sort = trim((string)($_GET['sort'] ?? 'featured'));
    $page = max(1, (int)($result['page'] ?? 1));
    $totalPages = max(1, (int)($result['totalPages'] ?? 1));
    $total = (int)($result['total'] ?? 0);
    $items = $result['items'] ?? [];
    $facets = $result['facets'] ?? ['brands' => [], 'productTypes' => [], 'skinTypes' => []];

    $buildUrl = static function (array $overrides = []) use ($baseAction, $lockedCategory, $lockedBrand): string {
        $params = [
            'q' => trim((string)($_GET['q'] ?? '')),
            'category' => $lockedCategory !== '' ? '' : trim((string)($_GET['category'] ?? '')),
            'brand' => $lockedBrand !== '' ? '' : trim((string)($_GET['brand'] ?? '')),
            'productType' => trim((string)($_GET['productType'] ?? '')),
            'skinType' => trim((string)($_GET['skinType'] ?? '')),
            'stockStatus' => trim((string)($_GET['stockStatus'] ?? '')),
            'sort' => trim((string)($_GET['sort'] ?? '')),
            'page' => '',
        ];
        foreach ($overrides as $k => $v) {
            $params[$k] = (string)$v;
        }
        $filtered = array_filter($params, static fn($v) => $v !== '' && $v !== 'featured');
        if (isset($filtered['page']) && $filtered['page'] === '1') {
            unset($filtered['page']);
        }
        $qs = http_build_query($filtered);
        return $qs !== '' ? ($baseAction . '?' . $qs) : $baseAction;
    };

    $hasActiveFilters = ($q !== '') || ($lockedCategory === '' && $category !== '') || ($lockedBrand === '' && $brand !== '') || ($productType !== '') || ($skinType !== '') || ($stockStatus !== '');
    ?>
    <div class="catalogue-layout">
      <!-- Sidebar Filter Column -->
      <aside class="filter-sidebar" id="filter-sidebar-panel" aria-label="Filter products">
        <form action="<?= e($baseAction) ?>" method="get">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px;">
            <strong style="font-size:12px; letter-spacing:0.14em; text-transform:uppercase; color:var(--rose-deep);">Filter Catalogue</strong>
            <?php if ($hasActiveFilters): ?>
              <a href="<?= e($baseAction) ?>" style="font-size:12px; color:var(--rose-deep); text-decoration:underline;">Reset All</a>
            <?php endif; ?>
          </div>

          <div class="filter-group">
            <label class="filter-group-title" for="filter-q">Keyword Search</label>
            <input
              id="filter-q"
              type="search"
              name="q"
              value="<?= e($q) ?>"
              class="form-input"
              placeholder="Serum, SPF, CeraVe..."
            />
          </div>

          <?php if ($lockedCategory === ''): ?>
          <div class="filter-group">
            <label class="filter-group-title" for="filter-cat">Department / Category</label>
            <select id="filter-cat" name="category" class="form-select">
              <option value="">All Departments</option>
              <?php foreach ($categoriesTree as $c): ?>
                <option value="<?= e($c['slug']) ?>" <?= $category === $c['slug'] ? 'selected' : '' ?>>
                  <?= e($c['name']) ?> (<?= (int)$c['product_count'] ?>)
                </option>
                <?php foreach (($c['subcategories'] ?? []) as $sub): ?>
                  <option value="<?= e($sub['slug']) ?>" <?= $category === $sub['slug'] ? 'selected' : '' ?>>
                    &nbsp;&nbsp;↳ <?= e($sub['name']) ?> (<?= (int)$sub['product_count'] ?>)
                  </option>
                <?php endforeach; ?>
              <?php endforeach; ?>
            </select>
          </div>
          <?php endif; ?>

          <?php if ($lockedBrand === '' && !empty($facets['brands'])): ?>
          <div class="filter-group">
            <label class="filter-group-title" for="filter-brand">Brand</label>
            <select id="filter-brand" name="brand" class="form-select">
              <option value="">All Brands (<?= count($facets['brands']) ?>)</option>
              <?php foreach ($facets['brands'] as $b): ?>
                <option value="<?= e($b['slug']) ?>" <?= $brand === $b['slug'] ? 'selected' : '' ?>>
                  <?= e($b['name']) ?> (<?= (int)$b['count'] ?>)
                </option>
              <?php endforeach; ?>
            </select>
          </div>
          <?php endif; ?>

          <?php if (!empty($facets['productTypes'])): ?>
          <div class="filter-group">
            <label class="filter-group-title" for="filter-type">Product Type</label>
            <select id="filter-type" name="productType" class="form-select">
              <option value="">All Product Types</option>
              <?php foreach ($facets['productTypes'] as $pt):
                $ptVal = is_array($pt) ? (string)($pt['name'] ?? $pt['value'] ?? '') : (string)$pt;
                $ptCnt = is_array($pt) ? (int)($pt['count'] ?? 0) : 0;
                if ($ptVal === '') continue;
              ?>
                <option value="<?= e($ptVal) ?>" <?= $productType === $ptVal ? 'selected' : '' ?>>
                  <?= e($ptVal) ?><?= $ptCnt > 0 ? ' (' . $ptCnt . ')' : '' ?>
                </option>
              <?php endforeach; ?>
            </select>
          </div>
          <?php endif; ?>

          <?php if (!empty($facets['skinTypes'])): ?>
          <div class="filter-group">
            <label class="filter-group-title" for="filter-skin">Skin / Hair Suitability</label>
            <select id="filter-skin" name="skinType" class="form-select">
              <option value="">All Skin &amp; Hair Types</option>
              <?php foreach ($facets['skinTypes'] as $st):
                $stVal = is_array($st) ? (string)($st['name'] ?? $st['value'] ?? '') : (string)$st;
                if ($stVal === '') continue;
              ?>
                <option value="<?= e($stVal) ?>" <?= $skinType === $stVal ? 'selected' : '' ?>>
                  <?= e($stVal) ?>
                </option>
              <?php endforeach; ?>
            </select>
          </div>
          <?php endif; ?>

          <div class="filter-group">
            <label class="filter-group-title" for="filter-stock">Stock Verification</label>
            <select id="filter-stock" name="stockStatus" class="form-select">
              <option value="">All Listed Products</option>
              <option value="confirmed_available" <?= $stockStatus === 'confirmed_available' ? 'selected' : '' ?>>Confirmed Available</option>
              <option value="confirmation_required" <?= $stockStatus === 'confirmation_required' ? 'selected' : '' ?>>Confirm via WhatsApp</option>
              <option value="restocking_needed" <?= $stockStatus === 'restocking_needed' ? 'selected' : '' ?>>Restocking Soon</option>
            </select>
          </div>

          <input type="hidden" name="sort" value="<?= e($sort) ?>" />

          <button type="submit" class="btn btn-primary" style="width:100%;">Apply Filters</button>
        </form>
      </aside>

      <!-- Main Results Column -->
      <div>
        <div class="catalogue-toolbar">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm mobile-only" data-toggle-mobile-filters>
              <?= svg_icon('sliders', 14) ?>
              Filters
            </button>
            <span style="font-size:13.5px; color:var(--text-secondary);">
              Showing <strong style="color:var(--text-charcoal);"><?= number_format(count($items)) ?></strong> of <strong style="color:var(--text-charcoal);"><?= number_format($total) ?></strong> verified products
            </span>
          </div>

          <form action="<?= e($baseAction) ?>" method="get" style="display:flex; align-items:center; gap:8px;">
            <?php if ($q !== ''): ?><input type="hidden" name="q" value="<?= e($q) ?>" /><?php endif; ?>
            <?php if ($lockedCategory === '' && $category !== ''): ?><input type="hidden" name="category" value="<?= e($category) ?>" /><?php endif; ?>
            <?php if ($lockedBrand === '' && $brand !== ''): ?><input type="hidden" name="brand" value="<?= e($brand) ?>" /><?php endif; ?>
            <?php if ($productType !== ''): ?><input type="hidden" name="productType" value="<?= e($productType) ?>" /><?php endif; ?>
            <?php if ($skinType !== ''): ?><input type="hidden" name="skinType" value="<?= e($skinType) ?>" /><?php endif; ?>
            <?php if ($stockStatus !== ''): ?><input type="hidden" name="stockStatus" value="<?= e($stockStatus) ?>" /><?php endif; ?>

            <label for="catalogue-sort-select" style="font-size:12.5px; color:var(--text-muted);">Sort:</label>
            <select id="catalogue-sort-select" name="sort" class="form-select" style="width:auto; min-width:175px; padding:8px 12px;" onchange="this.form.submit()">
              <option value="featured" <?= $sort === 'featured' ? 'selected' : '' ?>>Cosmetics Featured</option>
              <option value="trending" <?= $sort === 'trending' ? 'selected' : '' ?>>Nigerian Market Demand</option>
              <option value="newest" <?= $sort === 'newest' ? 'selected' : '' ?>>Newest Additions</option>
              <option value="az" <?= $sort === 'az' ? 'selected' : '' ?>>Name (A–Z)</option>
              <option value="brand" <?= $sort === 'brand' ? 'selected' : '' ?>>Brand (A–Z)</option>
            </select>
          </form>
        </div>

        <?php if ($hasActiveFilters): ?>
        <div class="active-filters">
          <?php if ($q !== ''): ?>
            <a class="active-filter-chip" href="<?= e($buildUrl(['q' => ''])) ?>">Search: "<?= e($q) ?>" &times;</a>
          <?php endif; ?>
          <?php if ($lockedCategory === '' && $category !== ''): ?>
            <a class="active-filter-chip" href="<?= e($buildUrl(['category' => ''])) ?>">Category: <?= e($category) ?> &times;</a>
          <?php endif; ?>
          <?php if ($lockedBrand === '' && $brand !== ''): ?>
            <a class="active-filter-chip" href="<?= e($buildUrl(['brand' => ''])) ?>">Brand: <?= e($brand) ?> &times;</a>
          <?php endif; ?>
          <?php if ($productType !== ''): ?>
            <a class="active-filter-chip" href="<?= e($buildUrl(['productType' => ''])) ?>">Type: <?= e($productType) ?> &times;</a>
          <?php endif; ?>
          <?php if ($skinType !== ''): ?>
            <a class="active-filter-chip" href="<?= e($buildUrl(['skinType' => ''])) ?>">Suitability: <?= e($skinType) ?> &times;</a>
          <?php endif; ?>
          <?php if ($stockStatus !== ''): ?>
            <a class="active-filter-chip" href="<?= e($buildUrl(['stockStatus' => ''])) ?>">Stock: <?= e(format_stock_label($stockStatus)) ?> &times;</a>
          <?php endif; ?>
        </div>
        <?php endif; ?>

        <?php if (empty($items)): ?>
        <div class="glass-panel" style="padding:48px 28px; text-align:center;">
          <h3 style="font-family:var(--font-serif); font-size:1.8rem; font-weight:500; margin:0 0 8px;">No exact catalogue matches found</h3>
          <p style="color:var(--text-secondary); max-width:500px; margin:0 auto 20px;">
            Try clearing a filter or ask our Banex Plaza specialists directly on WhatsApp — we track Nigerian beauty requests and can help confirm availability or source authentic items.
          </p>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <a href="<?= e($baseAction) ?>" class="btn btn-outline">Reset Filters</a>
            <a
              href="<?= e(wa_url($settings['whatsapp_number'] ?? SAZ_DEFAULT_WHATSAPP, 'Hello Saz Beauty Banex, I searched your catalogue for "' . ($q ?: 'a beauty product') . '" and would like to ask if you have it or can source it.')) ?>"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-whatsapp"
            >
              <?= svg_icon('message-circle', 15) ?>
              Request via WhatsApp
            </a>
          </div>
        </div>
        <?php else: ?>
        <div class="products-grid" style="grid-template-columns: repeat(auto-fill, minmax(235px, 1fr));">
          <?php foreach ($items as $prod): ?>
            <?= render_product_card($prod, $settings) ?>
          <?php endforeach; ?>
        </div>

        <?php if ($totalPages > 1): ?>
        <nav class="pagination" aria-label="Catalogue pagination">
          <?php if ($page > 1): ?>
            <a class="page-btn" href="<?= e($buildUrl(['page' => $page - 1])) ?>">&larr; Prev</a>
          <?php endif; ?>

          <?php
            $startP = max(1, $page - 2);
            $endP = min($totalPages, $page + 2);
            if ($startP > 1) {
                echo '<a class="page-btn" href="' . e($buildUrl(['page' => 1])) . '">1</a>';
                if ($startP > 2) echo '<span style="padding:0 4px; color:var(--text-muted);">…</span>';
            }
            for ($i = $startP; $i <= $endP; $i++) {
                $cls = $i === $page ? 'page-btn active' : 'page-btn';
                echo '<a class="' . $cls . '" href="' . e($buildUrl(['page' => $i])) . '">' . $i . '</a>';
            }
            if ($endP < $totalPages) {
                if ($endP < $totalPages - 1) echo '<span style="padding:0 4px; color:var(--text-muted);">…</span>';
                echo '<a class="page-btn" href="' . e($buildUrl(['page' => $totalPages])) . '">' . $totalPages . '</a>';
            }
          ?>

          <?php if ($page < $totalPages): ?>
            <a class="page-btn" href="<?= e($buildUrl(['page' => $page + 1])) ?>">Next &rarr;</a>
          <?php endif; ?>
        </nav>
        <?php endif; ?>
        <?php endif; ?>
      </div>
    </div>
    <?php
}
