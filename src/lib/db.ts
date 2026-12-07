import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import type {
  Brand,
  Bundle,
  Category,
  PaginatedProducts,
  Product,
  ProductFilterFacets,
  ProductShade,
  SiteSettings,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "saz-beauty.db");
const SEED_PATH = path.join(DATA_DIR, "seed-catalogue.json");

export function slugify(input: string): string {
  return (input || "")
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

const DEFAULT_SETTINGS: SiteSettings = {
  business_name: "SAZ BEAUTY BANEX",
  whatsapp_number: "+2349066062929",
  phone_number: "+2349066062929",
  store_address: "Banex Plaza, Wuse 2, Abuja, Nigeria",
  email: "",
  instagram_url: "",
  tiktok_url: "",
  facebook_url: "",
  opening_hours: "Monday – Saturday: 9:00 AM – 6:30 PM",
  map_embed_url: "",
  hero_headline: "YOUR BEAUTY. YOUR EXPRESSION.",
  hero_subheadline:
    "Explore a curated collection of authentic makeup, skincare, body care and hair essentials from iconic brands you trust — enquire directly on WhatsApp.",
  hero_image: "/images/editorial/hero-campaign.jpg",
  announcements: [
    "WELCOME TO SAZ BEAUTY BANEX — AUTHENTIC COSMETICS, MAKEUP & SKINCARE",
    "FREE PERSONALISED SKINCARE CONSULTATION — MESSAGE OUR SPECIALISTS ON WHATSAPP",
    "BUILD YOUR MULTI-PRODUCT ENQUIRY LIST & SEND ONE CONSOLIDATED WHATSAPP MESSAGE",
    "100% VERIFIED ORIGINAL BEAUTY PRODUCTS FROM TRUSTED INTERNATIONAL BRANDS",
  ],
};

interface CategorySeed {
  slug: string;
  name: string;
  parent?: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_featured: number;
}

const CATEGORY_SEEDS: CategorySeed[] = [
  // Primary Categories
  {
    slug: "makeup",
    name: "Makeup",
    description:
      "Authentic complexion, eye, brow and lip essentials curated for every skin tone and occasion.",
    image_url: "/images/editorial/cat-makeup.jpg",
    sort_order: 1,
    is_featured: 1,
  },
  {
    slug: "skincare",
    name: "Skincare",
    description:
      "Dermatologist-trusted cleansers, serums, moisturisers, sunscreens and targeted treatments.",
    image_url: "/images/editorial/cat-skincare.jpg",
    sort_order: 2,
    is_featured: 1,
  },
  {
    slug: "body-care",
    name: "Body Care",
    description:
      "Nourishing body lotions, botanical oils, gentle washes, scrubs and daily skin-softening rituals.",
    image_url: "/images/editorial/cat-bodycare.jpg",
    sort_order: 3,
    is_featured: 1,
  },
  {
    slug: "hair-care",
    name: "Hair Care",
    description:
      "Restorative shampoos, conditioners, scalp treatments, curl care and nourishing hair oils.",
    image_url: "/images/editorial/cat-haircare.jpg",
    sort_order: 4,
    is_featured: 1,
  },
  {
    slug: "beauty-accessories",
    name: "Beauty Accessories",
    description:
      "Precision makeup brushes, blending sponges, nail essentials and refined daily beauty tools.",
    image_url: "/images/editorial/cat-accessories.jpg",
    sort_order: 5,
    is_featured: 1,
  },

  // Makeup Subcategories
  { slug: "foundation", name: "Foundation", parent: "makeup", description: "Liquid, cream and powder foundations across inclusive undertones.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 11, is_featured: 1 },
  { slug: "concealers", name: "Concealers", parent: "makeup", description: "Brightening and full-coverage concealers for seamless complexion perfection.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 12, is_featured: 0 },
  { slug: "primers", name: "Primers", parent: "makeup", description: "Smoothing, mattifying and hydrating complexion primers.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 13, is_featured: 0 },
  { slug: "setting-powders", name: "Setting Powders", parent: "makeup", description: "Finely milled loose and pressed powders for long-wear polish.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 14, is_featured: 0 },
  { slug: "blush", name: "Blush", parent: "makeup", description: "Powder, cream and liquid blushes for natural radiance.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 15, is_featured: 0 },
  { slug: "bronzers", name: "Bronzers", parent: "makeup", description: "Sun-kissed bronzers for warm, sculpted dimension.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 16, is_featured: 0 },
  { slug: "highlighters", name: "Highlighters", parent: "makeup", description: "Luminous highlighters and subtle skin illuminators.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 17, is_featured: 0 },
  { slug: "contour-products", name: "Contour Products", parent: "makeup", description: "Sculpting contour sticks, palettes and powders.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 18, is_featured: 0 },
  { slug: "eyeshadow", name: "Eyeshadow", parent: "makeup", description: "Richly pigmented eyeshadow singles and curated palettes.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 19, is_featured: 1 },
  { slug: "eyeliners", name: "Eyeliners", parent: "makeup", description: "Precision liquid, gel and kohl eyeliners.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 20, is_featured: 0 },
  { slug: "mascara", name: "Mascara", parent: "makeup", description: "Volumising, lengthening and waterproof mascaras.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 21, is_featured: 0 },
  { slug: "eyebrow-products", name: "Eyebrow Products", parent: "makeup", description: "Brow pencils, gels, pomades and defining powders.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 22, is_featured: 0 },
  { slug: "lipsticks", name: "Lipsticks", parent: "makeup", description: "Velvet mattes, satin creams and bold statement lipsticks.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 23, is_featured: 1 },
  { slug: "lip-gloss", name: "Lip Gloss", parent: "makeup", description: "High-shine, non-sticky lip glosses and nourishing lip oils.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 24, is_featured: 0 },
  { slug: "lip-liners", name: "Lip Liners", parent: "makeup", description: "Creamy lip pencils for crisp definition and lasting colour.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 25, is_featured: 0 },
  { slug: "face-makeup", name: "Face Makeup", parent: "makeup", description: "Everyday complexion essentials.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 26, is_featured: 0 },

  // Skincare Subcategories
  { slug: "facial-cleansers", name: "Facial Cleansers", parent: "skincare", description: "Foaming gels, hydrating washes and micellar cleansers.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 31, is_featured: 1 },
  { slug: "toners", name: "Toners", parent: "skincare", description: "Balancing, soothing and hydrating facial toners and essences.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 32, is_featured: 0 },
  { slug: "serums", name: "Serums", parent: "skincare", description: "Targeted niacinamide, hyaluronic, vitamin C and botanical serums.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 33, is_featured: 1 },
  { slug: "moisturisers", name: "Moisturisers", parent: "skincare", description: "Barrier-supporting face creams, gel-creams and hydrating lotions.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 34, is_featured: 1 },
  { slug: "sunscreens", name: "Sunscreens", parent: "skincare", description: "Broad-spectrum daily UV protection fluids and creams.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 35, is_featured: 1 },
  { slug: "exfoliators", name: "Exfoliators", parent: "skincare", description: "Gentle chemical and physical exfoliators for refined skin texture.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 36, is_featured: 0 },
  { slug: "face-masks", name: "Face Masks", parent: "skincare", description: "Purifying clay, hydrating sheet and overnight treatment masks.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 37, is_featured: 0 },
  { slug: "acne-care", name: "Acne Care", parent: "skincare", description: "Blemish-clearing treatments formulated for breakout-prone skin.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 38, is_featured: 0 },
  { slug: "eye-creams", name: "Eye Creams", parent: "skincare", description: "Brightening and depuffing care for the delicate eye contour.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 39, is_featured: 0 },
  { slug: "facial-oils", name: "Facial Oils", parent: "skincare", description: "Nutrient-rich botanical facial oils for lasting radiance.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 40, is_featured: 0 },
  { slug: "skin-treatments", name: "Skin Treatments", parent: "skincare", description: "Specialised dermatological treatments and restorative balms.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 41, is_featured: 0 },

  // Body Care Subcategories
  { slug: "body-lotions", name: "Body Lotions", parent: "body-care", description: "Deeply hydrating lotions, creams and body milks.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 51, is_featured: 0 },
  { slug: "body-oils", name: "Body Oils", parent: "body-care", description: "Silky botanical body oils for supple, glowing skin.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 52, is_featured: 0 },
  { slug: "body-wash", name: "Body Wash", parent: "body-care", description: "Gentle shower gels, nourishing washes and cleansing bars.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 53, is_featured: 0 },
  { slug: "body-scrubs", name: "Body Scrubs", parent: "body-care", description: "Exfoliating polishes for smooth, renewed skin.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 54, is_featured: 0 },
  { slug: "hand-creams", name: "Hand Creams", parent: "body-care", description: "Restorative hand and cuticle creams.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 55, is_featured: 0 },
  { slug: "body-treatments", name: "Body Treatments", parent: "body-care", description: "Targeted daily body care and soothing jellies.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 56, is_featured: 0 },

  // Hair Care Subcategories
  { slug: "shampoos", name: "Shampoos", parent: "hair-care", description: "Clarifying, moisturising and scalp-balancing shampoos.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 61, is_featured: 0 },
  { slug: "conditioners", name: "Conditioners", parent: "hair-care", description: "Detangling and deeply nourishing daily conditioners.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 62, is_featured: 0 },
  { slug: "hair-oils", name: "Hair Oils", parent: "hair-care", description: "Protective and shine-enhancing hair elixirs.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 63, is_featured: 0 },
  { slug: "hair-treatments", name: "Hair Treatments", parent: "hair-care", description: "Leave-in repair, scalp relief and strengthening care.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 64, is_featured: 0 },
  { slug: "hair-masks", name: "Hair Masks", parent: "hair-care", description: "Intensive conditioning masques for dry and textured hair.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 65, is_featured: 0 },
  { slug: "styling-products", name: "Styling Products", parent: "hair-care", description: "Curl definers, gels, creams and finishing stylers.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 66, is_featured: 0 },

  // Beauty Accessories Subcategories
  { slug: "makeup-brushes", name: "Makeup Brushes", parent: "beauty-accessories", description: "Face, eye and precision artistry brushes.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 71, is_featured: 0 },
  { slug: "makeup-sponges", name: "Makeup Sponges", parent: "beauty-accessories", description: "Seamless complexion blending sponges.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 72, is_featured: 0 },
  { slug: "nail-care", name: "Nail Care & Polish", parent: "beauty-accessories", description: "Salon-quality nail polishes and care essentials.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 73, is_featured: 0 },
  { slug: "beauty-tools", name: "Beauty Tools", parent: "beauty-accessories", description: "Curated beauty tools and everyday accessories.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 74, is_featured: 0 },
];

declare global {
  var __sazDb: Database.Database | undefined;
}

function initSchema(db: Database.Database) {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      description TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      is_featured INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL UNIQUE,
      logo_url TEXT DEFAULT '',
      description TEXT DEFAULT '',
      is_featured INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      sku TEXT DEFAULT '',
      name TEXT NOT NULL,
      brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE RESTRICT,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      subcategory_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      product_type TEXT DEFAULT '',
      short_description TEXT DEFAULT '',
      description TEXT DEFAULT '',
      size_volume TEXT DEFAULT '',
      main_image TEXT DEFAULT '',
      gallery_images TEXT DEFAULT '[]',
      image_verified INTEGER DEFAULT 1,
      shades TEXT DEFAULT '[]',
      ingredients TEXT DEFAULT '',
      usage_instructions TEXT DEFAULT '',
      skin_type TEXT DEFAULT '',
      skin_concern TEXT DEFAULT '',
      availability_status TEXT DEFAULT 'Available on Enquiry',
      is_featured INTEGER DEFAULT 0,
      is_new_arrival INTEGER DEFAULT 0,
      tags TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);
    CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_subcat ON products(subcategory_id);
    CREATE INDEX IF NOT EXISTS idx_products_type ON products(product_type);
    CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured);
    CREATE INDEX IF NOT EXISTS idx_products_new ON products(is_new_arrival);
    CREATE INDEX IF NOT EXISTS idx_products_avail ON products(availability_status);

    CREATE VIRTUAL TABLE IF NOT EXISTS products_fts USING fts5(
      product_id UNINDEXED,
      name,
      brand_name,
      category_name,
      product_type,
      short_description,
      description,
      tags,
      sku
    );

    CREATE TABLE IF NOT EXISTS bundles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT DEFAULT '',
      description TEXT DEFAULT '',
      category_tag TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      product_ids TEXT DEFAULT '[]',
      is_featured INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS consultation_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      skin_type TEXT NOT NULL,
      concerns TEXT DEFAULT '[]',
      sensitivity TEXT DEFAULT '',
      current_routine TEXT DEFAULT '',
      goals TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      subject TEXT DEFAULT '',
      message TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}

function rebuildFtsIndex(db: Database.Database) {
  db.exec(`DELETE FROM products_fts;`);
  db.exec(`
    INSERT INTO products_fts (product_id, name, brand_name, category_name, product_type, short_description, description, tags, sku)
    SELECT p.id, p.name, b.name, c.name || ' ' || COALESCE(sc.name, ''), p.product_type, p.short_description, p.description, p.tags, p.sku
    FROM products p
    JOIN brands b ON b.id = p.brand_id
    JOIN categories c ON c.id = p.category_id
    LEFT JOIN categories sc ON sc.id = p.subcategory_id;
  `);
}

export function syncProductFts(db: Database.Database, productId: number) {
  db.prepare(`DELETE FROM products_fts WHERE product_id = ?`).run(productId);
  db.prepare(`
    INSERT INTO products_fts (product_id, name, brand_name, category_name, product_type, short_description, description, tags, sku)
    SELECT p.id, p.name, b.name, c.name || ' ' || COALESCE(sc.name, ''), p.product_type, p.short_description, p.description, p.tags, p.sku
    FROM products p
    JOIN brands b ON b.id = p.brand_id
    JOIN categories c ON c.id = p.category_id
    LEFT JOIN categories sc ON sc.id = p.subcategory_id
    WHERE p.id = ?
  `).run(productId);
}

function seedDefaultsIfNeeded(db: Database.Database) {
  // 1. Seed Settings
  const settingsCount = (db.prepare(`SELECT COUNT(*) as c FROM site_settings`).get() as { c: number }).c;
  if (settingsCount === 0) {
    const insertSetting = db.prepare(`INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)`);
    const tx = db.transaction(() => {
      for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
        insertSetting.run(k, typeof v === "string" ? v : JSON.stringify(v));
      }
    });
    tx();
  }

  // 2. Seed Categories
  const catCount = (db.prepare(`SELECT COUNT(*) as c FROM categories`).get() as { c: number }).c;
  if (catCount === 0) {
    const insertCat = db.prepare(`
      INSERT OR IGNORE INTO categories (slug, name, parent_id, description, image_url, sort_order, is_featured)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const getCatId = db.prepare(`SELECT id FROM categories WHERE slug = ?`);

    const tx = db.transaction(() => {
      for (const cat of CATEGORY_SEEDS.filter((c) => !c.parent)) {
        insertCat.run(cat.slug, cat.name, null, cat.description, cat.image_url, cat.sort_order, cat.is_featured);
      }
      for (const cat of CATEGORY_SEEDS.filter((c) => c.parent)) {
        const parentRow = getCatId.get(cat.parent!) as { id: number } | undefined;
        insertCat.run(
          cat.slug,
          cat.name,
          parentRow?.id ?? null,
          cat.description,
          cat.image_url,
          cat.sort_order,
          cat.is_featured
        );
      }
    });
    tx();
  }

  // 3. Seed Verified Products from data/seed-catalogue.json
  const prodCount = (db.prepare(`SELECT COUNT(*) as c FROM products`).get() as { c: number }).c;
  if (prodCount === 0 && fs.existsSync(SEED_PATH)) {
    const raw = JSON.parse(fs.readFileSync(SEED_PATH, "utf8")) as {
      products: Array<{
        slug: string;
        sku: string;
        name: string;
        brand: string;
        category: string;
        subcategory?: string;
        product_type: string;
        short_description: string;
        description: string;
        size_volume?: string;
        main_image: string;
        gallery_images?: string[];
        image_verified?: number;
        shades?: ProductShade[];
        ingredients?: string;
        usage_instructions?: string;
        skin_type?: string;
        skin_concern?: string;
        availability_status?: string;
        is_featured?: number;
        is_new_arrival?: number;
        tags?: string[];
      }>;
    };

    const insertBrand = db.prepare(
      `INSERT OR IGNORE INTO brands (slug, name, logo_url, description, is_featured) VALUES (?, ?, '', '', ?)`
    );
    const getBrand = db.prepare(`SELECT id FROM brands WHERE name = ?`);
    const getCat = db.prepare(`SELECT id FROM categories WHERE slug = ?`);

    const featuredBrands = new Set([
      "Maybelline New York",
      "L'Oréal Paris",
      "NYX Professional Makeup",
      "Clinique",
      "Dior",
      "Fenty Beauty",
      "CeraVe",
      "The Ordinary",
      "La Roche-Posay",
      "Neutrogena",
      "Cetaphil",
      "Garnier",
      "Nivea",
      "Dove",
      "Vaseline",
      "Palmer's",
      "SheaMoisture",
      "Cantu",
      "e.l.f. Cosmetics",
      "Milani",
      "Revlon",
      "Benefit Cosmetics",
      "IMAN Cosmetics",
      "COSRX",
    ]);

    const insertProduct = db.prepare(`
      INSERT OR IGNORE INTO products (
        slug, sku, name, brand_id, category_id, subcategory_id, product_type,
        short_description, description, size_volume, main_image, gallery_images,
        image_verified, shades, ingredients, usage_instructions, skin_type,
        skin_concern, availability_status, is_featured, is_new_arrival, tags
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `);

    const tx = db.transaction(() => {
      for (const item of raw.products || []) {
        const bSlug = slugify(item.brand);
        insertBrand.run(bSlug, item.brand, featuredBrands.has(item.brand) ? 1 : 0);
        const brandRow = getBrand.get(item.brand) as { id: number } | undefined;
        const catRow = getCat.get(item.category) as { id: number } | undefined;
        const subRow = item.subcategory
          ? (getCat.get(item.subcategory) as { id: number } | undefined)
          : undefined;

        if (!brandRow || !catRow) continue;

        insertProduct.run(
          item.slug,
          item.sku || "",
          item.name,
          brandRow.id,
          catRow.id,
          subRow?.id ?? null,
          item.product_type || "",
          item.short_description || "",
          item.description || "",
          item.size_volume || "",
          item.main_image || "",
          JSON.stringify(item.gallery_images || []),
          item.image_verified ?? 1,
          JSON.stringify(item.shades || []),
          item.ingredients || "",
          item.usage_instructions || "",
          item.skin_type || "",
          item.skin_concern || "",
          item.availability_status || "Available on Enquiry",
          item.is_featured ?? 0,
          item.is_new_arrival ?? 0,
          JSON.stringify(item.tags || [])
        );
      }
    });
    tx();
    rebuildFtsIndex(db);
  }

  // 4. Seed Verified Curated Bundles built strictly from real existing products in DB
  const bundleCount = (db.prepare(`SELECT COUNT(*) as c FROM bundles`).get() as { c: number }).c;
  const totalProductsNow = (db.prepare(`SELECT COUNT(*) as c FROM products`).get() as { c: number }).c;
  if (bundleCount === 0 && totalProductsNow > 0) {
    const pickIds = (whereSql: string, limit: number): number[] => {
      const rows = db
        .prepare(`SELECT p.id FROM products p JOIN categories c ON c.id = p.category_id LEFT JOIN categories sc ON sc.id = p.subcategory_id WHERE p.image_verified = 1 AND ${whereSql} ORDER BY p.is_featured DESC, p.id ASC LIMIT ?`)
        .all(limit) as { id: number }[];
      return rows.map((r) => r.id);
    };

    const skincareRoutineIds = [
      ...pickIds(`sc.slug = 'facial-cleansers'`, 1),
      ...pickIds(`sc.slug = 'serums'`, 1),
      ...pickIds(`sc.slug = 'moisturisers'`, 1),
      ...pickIds(`sc.slug = 'sunscreens'`, 1),
    ];
    const makeupEditIds = [
      ...pickIds(`sc.slug = 'foundation'`, 1),
      ...pickIds(`sc.slug = 'blush'`, 1),
      ...pickIds(`sc.slug = 'mascara'`, 1),
      ...pickIds(`sc.slug = 'lipsticks'`, 1),
    ];
    const lipWardrobeIds = [
      ...pickIds(`sc.slug = 'lip-liners'`, 1),
      ...pickIds(`sc.slug = 'lipsticks'`, 2),
      ...pickIds(`sc.slug = 'lip-gloss'`, 1),
    ];
    const bodyRitualIds = [
      ...pickIds(`sc.slug = 'body-wash'`, 1),
      ...pickIds(`sc.slug = 'body-lotions'`, 1),
      ...pickIds(`sc.slug = 'body-oils'`, 1),
    ];
    const hairRevivalIds = [
      ...pickIds(`sc.slug = 'shampoos'`, 1),
      ...pickIds(`sc.slug = 'conditioners'`, 1),
      ...pickIds(`sc.slug IN ('hair-masks', 'styling-products', 'hair-treatments')`, 1),
    ];

    const bundleDefs = [
      {
        slug: "daily-glass-skin-routine",
        name: "Daily Barrier & Glow Skincare Routine",
        tagline: "Cleanse • Treat • Hydrate • Protect",
        description:
          "A balanced four-step daily skincare edit pairing a gentle cleanser, targeted serum, barrier-supporting moisturiser and daily UV protection from verified dermatological brands.",
        category_tag: "Skincare Routine",
        image_url: "/images/editorial/cat-skincare.jpg",
        ids: skincareRoutineIds.length >= 2 ? skincareRoutineIds : pickIds(`c.slug = 'skincare'`, 3),
        sort_order: 1,
      },
      {
        slug: "signature-soft-glam-edit",
        name: "Signature Soft-Glam Makeup Edit",
        tagline: "Luminous Complexion & Defined Finish",
        description:
          "Our curated everyday-to-evening makeup combination featuring complexion coverage, sculpted blush, defining mascara and a statement lip shade.",
        category_tag: "Makeup Essentials",
        image_url: "/images/editorial/cat-makeup.jpg",
        ids: makeupEditIds.length >= 2 ? makeupEditIds : pickIds(`c.slug = 'makeup'`, 4),
        sort_order: 2,
      },
      {
        slug: "velvet-lip-combination",
        name: "The Velvet Lip Combination",
        tagline: "Line • Sculpt • Gloss",
        description:
          "An editorial lip pairing combining a precision lip liner with richly pigmented colour and shine for effortless day-to-night wear.",
        category_tag: "Lip Combination",
        image_url: "/images/editorial/cat-accessories.jpg",
        ids: lipWardrobeIds.length >= 2 ? lipWardrobeIds : pickIds(`sc.slug = 'lipsticks'`, 3),
        sort_order: 3,
      },
      {
        slug: "nourishing-body-care-ritual",
        name: "Velvet Skin Body Care Ritual",
        tagline: "Cleanse • Moisture-Lock • Glow",
        description:
          "A deeply hydrating body care combination designed to cleanse gently and lock in lasting softness with layered lotion and body oil.",
        category_tag: "Body Care Combination",
        image_url: "/images/editorial/cat-bodycare.jpg",
        ids: bodyRitualIds.length >= 2 ? bodyRitualIds : pickIds(`c.slug = 'body-care'`, 3),
        sort_order: 4,
      },
      {
        slug: "crown-moisture-hair-kit",
        name: "Crown Moisture & Repair Hair Kit",
        tagline: "Wash • Condition • Restore",
        description:
          "A restorative hair care combination pairing gentle cleansing with intensive conditioning and nourishment for soft, manageable hair.",
        category_tag: "Hair Care Kit",
        image_url: "/images/editorial/cat-haircare.jpg",
        ids: hairRevivalIds.length >= 2 ? hairRevivalIds : pickIds(`c.slug = 'hair-care'`, 3),
        sort_order: 5,
      },
    ];

    const insertBundle = db.prepare(`
      INSERT OR IGNORE INTO bundles (slug, name, tagline, description, category_tag, image_url, product_ids, is_featured, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    const tx = db.transaction(() => {
      for (const b of bundleDefs) {
        const uniqueIds = Array.from(new Set(b.ids));
        if (uniqueIds.length > 0) {
          insertBundle.run(
            b.slug,
            b.name,
            b.tagline,
            b.description,
            b.category_tag,
            b.image_url,
            JSON.stringify(uniqueIds),
            b.sort_order
          );
        }
      }
    });
    tx();
  }
}

export function getDb(): Database.Database {
  if (globalThis.__sazDb) {
    return globalThis.__sazDb;
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new Database(DB_PATH);
  initSchema(db);
  seedDefaultsIfNeeded(db);
  globalThis.__sazDb = db;
  return db;
}

function safeJsonParse<T>(val: string | null | undefined, fallback: T): T {
  if (!val) return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

interface ProductRow {
  id: number;
  slug: string;
  sku: string;
  name: string;
  brand_id: number;
  brand_name: string;
  brand_slug: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  subcategory_id: number | null;
  subcategory_name: string | null;
  subcategory_slug: string | null;
  product_type: string;
  short_description: string;
  description: string;
  size_volume: string;
  main_image: string;
  gallery_images: string;
  image_verified: number;
  shades: string;
  ingredients: string;
  usage_instructions: string;
  skin_type: string;
  skin_concern: string;
  availability_status: string;
  is_featured: number;
  is_new_arrival: number;
  tags: string;
  created_at: string;
  updated_at: string;
}

function hydrateProduct(row: ProductRow): Product {
  return {
    ...row,
    gallery_images: safeJsonParse<string[]>(row.gallery_images, []),
    shades: safeJsonParse<ProductShade[]>(row.shades, []),
    tags: safeJsonParse<string[]>(row.tags, []),
  };
}

const PRODUCT_SELECT = `
  SELECT
    p.*,
    b.name AS brand_name,
    b.slug AS brand_slug,
    c.name AS category_name,
    c.slug AS category_slug,
    sc.name AS subcategory_name,
    sc.slug AS subcategory_slug
  FROM products p
  JOIN brands b ON b.id = p.brand_id
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN categories sc ON sc.id = p.subcategory_id
`;

export function getSiteSettings(): SiteSettings {
  const db = getDb();
  const rows = db.prepare(`SELECT key, value FROM site_settings`).all() as {
    key: string;
    value: string;
  }[];
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    business_name: map.get("business_name") ?? DEFAULT_SETTINGS.business_name,
    whatsapp_number: map.get("whatsapp_number") ?? DEFAULT_SETTINGS.whatsapp_number,
    phone_number: map.get("phone_number") ?? DEFAULT_SETTINGS.phone_number,
    store_address: map.get("store_address") ?? DEFAULT_SETTINGS.store_address,
    email: map.get("email") ?? DEFAULT_SETTINGS.email,
    instagram_url: map.get("instagram_url") ?? DEFAULT_SETTINGS.instagram_url,
    tiktok_url: map.get("tiktok_url") ?? DEFAULT_SETTINGS.tiktok_url,
    facebook_url: map.get("facebook_url") ?? DEFAULT_SETTINGS.facebook_url,
    opening_hours: map.get("opening_hours") ?? DEFAULT_SETTINGS.opening_hours,
    map_embed_url: map.get("map_embed_url") ?? DEFAULT_SETTINGS.map_embed_url,
    hero_headline: map.get("hero_headline") ?? DEFAULT_SETTINGS.hero_headline,
    hero_subheadline: map.get("hero_subheadline") ?? DEFAULT_SETTINGS.hero_subheadline,
    hero_image: map.get("hero_image") ?? DEFAULT_SETTINGS.hero_image,
    announcements: safeJsonParse<string[]>(
      map.get("announcements"),
      DEFAULT_SETTINGS.announcements
    ),
  };
}

export function updateSiteSettings(partial: Partial<SiteSettings>): SiteSettings {
  const db = getDb();
  const upsert = db.prepare(`
    INSERT INTO site_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);
  const tx = db.transaction(() => {
    for (const [k, v] of Object.entries(partial)) {
      if (v === undefined) continue;
      upsert.run(k, typeof v === "string" ? v : JSON.stringify(v));
    }
  });
  tx();
  return getSiteSettings();
}

export function getCategoriesTree(onlyNonEmpty = true): Category[] {
  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT
        c.*,
        pc.slug AS parent_slug,
        pc.name AS parent_name,
        (
          SELECT COUNT(*)
          FROM products p
          WHERE p.category_id = c.id OR p.subcategory_id = c.id
        ) AS product_count
      FROM categories c
      LEFT JOIN categories pc ON pc.id = c.parent_id
      ORDER BY c.sort_order ASC, c.name ASC
    `
    )
    .all() as Category[];

  const parents = rows.filter((r) => r.parent_id === null);
  const byParent = new Map<number, Category[]>();
  for (const r of rows) {
    if (r.parent_id !== null) {
      if (onlyNonEmpty && (!r.product_count || r.product_count === 0)) continue;
      const list = byParent.get(r.parent_id) || [];
      list.push(r);
      byParent.set(r.parent_id, list);
    }
  }

  return parents
    .filter((p) => !onlyNonEmpty || (p.product_count && p.product_count > 0))
    .map((p) => ({
      ...p,
      subcategories: byParent.get(p.id) || [],
    }));
}

export function getAllCategoriesFlat(): Category[] {
  const db = getDb();
  return db
    .prepare(
      `
      SELECT
        c.*,
        pc.slug AS parent_slug,
        pc.name AS parent_name,
        (
          SELECT COUNT(*)
          FROM products p
          WHERE p.category_id = c.id OR p.subcategory_id = c.id
        ) AS product_count
      FROM categories c
      LEFT JOIN categories pc ON pc.id = c.parent_id
      ORDER BY c.parent_id IS NOT NULL, c.sort_order ASC, c.name ASC
    `
    )
    .all() as Category[];
}

export function getCategoryBySlug(slug: string): Category | null {
  const db = getDb();
  const row = db
    .prepare(
      `
      SELECT
        c.*,
        pc.slug AS parent_slug,
        pc.name AS parent_name,
        (
          SELECT COUNT(*)
          FROM products p
          WHERE p.category_id = c.id OR p.subcategory_id = c.id
        ) AS product_count
      FROM categories c
      LEFT JOIN categories pc ON pc.id = c.parent_id
      WHERE c.slug = ?
    `
    )
    .get(slug) as Category | undefined;
  if (!row) return null;

  const subs = db
    .prepare(
      `
      SELECT
        c.*,
        (SELECT COUNT(*) FROM products p WHERE p.subcategory_id = c.id) AS product_count
      FROM categories c
      WHERE c.parent_id = ?
      GROUP BY c.id
      HAVING product_count > 0
      ORDER BY c.sort_order ASC, c.name ASC
    `
    )
    .all(row.id) as Category[];

  return { ...row, subcategories: subs };
}

export function getBrandsWithCounts(onlyNonEmpty = true): Brand[] {
  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT
        b.*,
        COUNT(p.id) AS product_count,
        GROUP_CONCAT(DISTINCT c.name) AS cat_names
      FROM brands b
      LEFT JOIN products p ON p.brand_id = b.id
      LEFT JOIN categories c ON c.id = p.category_id
      GROUP BY b.id
      ${onlyNonEmpty ? "HAVING product_count > 0" : ""}
      ORDER BY b.is_featured DESC, product_count DESC, b.name ASC
    `
    )
    .all() as Array<Brand & { cat_names?: string | null }>;

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    logo_url: r.logo_url,
    description: r.description,
    is_featured: r.is_featured,
    product_count: r.product_count,
    categories: r.cat_names ? r.cat_names.split(",").filter(Boolean) : [],
  }));
}

export function getBrandBySlug(slug: string): Brand | null {
  const db = getDb();
  const row = db
    .prepare(
      `
      SELECT
        b.*,
        COUNT(p.id) AS product_count,
        GROUP_CONCAT(DISTINCT c.name) AS cat_names
      FROM brands b
      LEFT JOIN products p ON p.brand_id = b.id
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE b.slug = ?
      GROUP BY b.id
    `
    )
    .get(slug) as (Brand & { cat_names?: string | null }) | undefined;
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    logo_url: row.logo_url,
    description: row.description,
    is_featured: row.is_featured,
    product_count: row.product_count,
    categories: row.cat_names ? row.cat_names.split(",").filter(Boolean) : [],
  };
}

export interface ProductQueryInput {
  q?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  productType?: string;
  skinType?: string;
  skinConcern?: string;
  availability?: string;
  hasShades?: boolean;
  featured?: boolean;
  newArrivals?: boolean;
  imageStatus?: "all" | "verified" | "flagged";
  sort?: "featured" | "newest" | "name_asc" | "name_desc" | "brand_asc";
  page?: number;
  pageSize?: number;
}

function buildFtsQuery(raw: string): string {
  const tokens = raw
    .trim()
    .replace(/[^a-zA-Z0-9\s'-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return "";
  return tokens.map((t) => `"${t.replace(/"/g, "")}"*`).join(" AND ");
}

export function queryProducts(input: ProductQueryInput = {}): PaginatedProducts {
  const db = getDb();
  const page = Math.max(1, Number(input.page) || 1);
  const pageSize = Math.min(60, Math.max(1, Number(input.pageSize) || 24));
  const offset = (page - 1) * pageSize;

  const where: string[] = [];
  const params: (string | number)[] = [];

  if (input.q && input.q.trim().length > 0) {
    const fts = buildFtsQuery(input.q);
    if (fts) {
      where.push(`p.id IN (SELECT product_id FROM products_fts WHERE products_fts MATCH ?)`);
      params.push(fts);
    } else {
      where.push(`(p.name LIKE ? OR b.name LIKE ? OR p.product_type LIKE ? OR p.sku LIKE ?)`);
      const like = `%${input.q.trim()}%`;
      params.push(like, like, like, like);
    }
  }

  if (input.category) {
    where.push(`(c.slug = ? OR sc.slug = ?)`);
    params.push(input.category, input.category);
  }
  if (input.subcategory) {
    where.push(`sc.slug = ?`);
    params.push(input.subcategory);
  }
  if (input.brand) {
    where.push(`b.slug = ?`);
    params.push(input.brand);
  }
  if (input.productType) {
    where.push(`LOWER(p.product_type) = LOWER(?)`);
    params.push(input.productType);
  }
  if (input.skinType) {
    where.push(`LOWER(p.skin_type) LIKE LOWER(?)`);
    params.push(`%${input.skinType}%`);
  }
  if (input.skinConcern) {
    where.push(`LOWER(p.skin_concern) LIKE LOWER(?)`);
    params.push(`%${input.skinConcern}%`);
  }
  if (input.availability) {
    where.push(`p.availability_status = ?`);
    params.push(input.availability);
  }
  if (input.hasShades) {
    where.push(`p.shades != '[]' AND LENGTH(p.shades) > 4`);
  }
  if (input.featured) {
    where.push(`p.is_featured = 1`);
  }
  if (input.newArrivals) {
    where.push(`p.is_new_arrival = 1`);
  }
  if (input.imageStatus === "verified") {
    where.push(`p.image_verified = 1 AND p.main_image != ''`);
  } else if (input.imageStatus === "flagged") {
    where.push(`(p.image_verified = 0 OR p.main_image = '')`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  let orderSql = `ORDER BY p.is_featured DESC, p.is_new_arrival DESC, p.id DESC`;
  switch (input.sort) {
    case "newest":
      orderSql = `ORDER BY p.is_new_arrival DESC, p.created_at DESC, p.id DESC`;
      break;
    case "name_asc":
      orderSql = `ORDER BY p.name COLLATE NOCASE ASC`;
      break;
    case "name_desc":
      orderSql = `ORDER BY p.name COLLATE NOCASE DESC`;
      break;
    case "brand_asc":
      orderSql = `ORDER BY b.name COLLATE NOCASE ASC, p.name COLLATE NOCASE ASC`;
      break;
  }

  const countRow = db
    .prepare(
      `
      SELECT COUNT(*) as total
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories sc ON sc.id = p.subcategory_id
      ${whereSql}
    `
    )
    .get(...params) as { total: number };

  const rows = db
    .prepare(
      `
      ${PRODUCT_SELECT}
      ${whereSql}
      ${orderSql}
      LIMIT ? OFFSET ?
    `
    )
    .all(...params, pageSize, offset) as ProductRow[];

  // Build facets scoped to category/brand/search context
  const facetWhere: string[] = [];
  const facetParams: (string | number)[] = [];
  if (input.category) {
    facetWhere.push(`(c.slug = ? OR sc.slug = ?)`);
    facetParams.push(input.category, input.category);
  }
  if (input.brand) {
    facetWhere.push(`b.slug = ?`);
    facetParams.push(input.brand);
  }
  const facetWhereSql = facetWhere.length > 0 ? `WHERE ${facetWhere.join(" AND ")}` : "";

  const brandFacets = db
    .prepare(
      `
      SELECT b.slug, b.name, COUNT(p.id) as count
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories sc ON sc.id = p.subcategory_id
      ${input.category ? "WHERE (c.slug = ? OR sc.slug = ?)" : ""}
      GROUP BY b.id
      HAVING count > 0
      ORDER BY count DESC, b.name ASC
    `
    )
    .all(...(input.category ? [input.category, input.category] : [])) as {
    slug: string;
    name: string;
    count: number;
  }[];

  const categoryFacets = db
    .prepare(
      `
      SELECT c.slug, c.name, COUNT(p.id) as count
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      JOIN categories c ON c.id = p.category_id
      ${input.brand ? "WHERE b.slug = ?" : ""}
      GROUP BY c.id
      HAVING count > 0
      ORDER BY c.sort_order ASC, c.name ASC
    `
    )
    .all(...(input.brand ? [input.brand] : [])) as {
    slug: string;
    name: string;
    count: number;
  }[];

  const subFacets = db
    .prepare(
      `
      SELECT sc.slug, sc.name, COUNT(p.id) as count
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      JOIN categories c ON c.id = p.category_id
      JOIN categories sc ON sc.id = p.subcategory_id
      ${facetWhereSql}
      GROUP BY sc.id
      HAVING count > 0
      ORDER BY count DESC, sc.name ASC
    `
    )
    .all(...facetParams) as { slug: string; name: string; count: number }[];

  const typeFacets = db
    .prepare(
      `
      SELECT p.product_type as name, COUNT(p.id) as count
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories sc ON sc.id = p.subcategory_id
      ${facetWhereSql ? `${facetWhereSql} AND p.product_type != ''` : `WHERE p.product_type != ''`}
      GROUP BY p.product_type
      HAVING count > 0
      ORDER BY count DESC, p.product_type ASC
    `
    )
    .all(...facetParams) as { name: string; count: number }[];

  const skinTypeRows = db
    .prepare(`SELECT DISTINCT skin_type FROM products WHERE skin_type != ''`)
    .all() as { skin_type: string }[];
  const skinTypes = Array.from(
    new Set(
      skinTypeRows
        .flatMap((r) => r.skin_type.split(",").map((s) => s.trim()))
        .filter(Boolean)
    )
  ).sort();

  const skinConcernRows = db
    .prepare(`SELECT DISTINCT skin_concern FROM products WHERE skin_concern != ''`)
    .all() as { skin_concern: string }[];
  const skinConcerns = Array.from(
    new Set(
      skinConcernRows
        .flatMap((r) => r.skin_concern.split(",").map((s) => s.trim()))
        .filter(Boolean)
    )
  ).sort();

  const availRows = db
    .prepare(`SELECT DISTINCT availability_status FROM products WHERE availability_status != ''`)
    .all() as { availability_status: string }[];

  const facets: ProductFilterFacets = {
    brands: brandFacets,
    categories: categoryFacets,
    subcategories: subFacets,
    productTypes: typeFacets,
    skinTypes,
    skinConcerns,
    availabilityStatuses: availRows.map((r) => r.availability_status),
  };

  return {
    items: rows.map(hydrateProduct),
    total: countRow.total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(countRow.total / pageSize)),
    facets,
  };
}

export function getSearchSuggestions(query: string) {
  const db = getDb();
  const q = query.trim();
  if (q.length < 2) {
    return { products: [], brands: [], categories: [] };
  }

  const fts = buildFtsQuery(q);
  const like = `%${q}%`;

  const products = (
    fts
      ? db
          .prepare(
            `
            ${PRODUCT_SELECT}
            WHERE p.id IN (SELECT product_id FROM products_fts WHERE products_fts MATCH ?)
            ORDER BY p.is_featured DESC, p.name ASC
            LIMIT 6
          `
          )
          .all(fts)
      : db
          .prepare(
            `
            ${PRODUCT_SELECT}
            WHERE p.name LIKE ? OR b.name LIKE ? OR p.product_type LIKE ?
            ORDER BY p.is_featured DESC, p.name ASC
            LIMIT 6
          `
          )
          .all(like, like, like)
  ) as ProductRow[];

  const brands = db
    .prepare(
      `
      SELECT b.slug, b.name, COUNT(p.id) as product_count
      FROM brands b
      JOIN products p ON p.brand_id = b.id
      WHERE b.name LIKE ?
      GROUP BY b.id
      HAVING product_count > 0
      ORDER BY product_count DESC
      LIMIT 4
    `
    )
    .all(like) as { slug: string; name: string; product_count: number }[];

  const categories = db
    .prepare(
      `
      SELECT c.slug, c.name,
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id OR p.subcategory_id = c.id) as product_count
      FROM categories c
      WHERE c.name LIKE ?
      GROUP BY c.id
      HAVING product_count > 0
      ORDER BY product_count DESC
      LIMIT 4
    `
    )
    .all(like) as { slug: string; name: string; product_count: number }[];

  return {
    products: products.map(hydrateProduct),
    brands,
    categories,
  };
}

export function getProductBySlug(slug: string): Product | null {
  const db = getDb();
  const row = db
    .prepare(`${PRODUCT_SELECT} WHERE p.slug = ?`)
    .get(slug) as ProductRow | undefined;
  return row ? hydrateProduct(row) : null;
}

export function getProductById(id: number): Product | null {
  const db = getDb();
  const row = db
    .prepare(`${PRODUCT_SELECT} WHERE p.id = ?`)
    .get(id) as ProductRow | undefined;
  return row ? hydrateProduct(row) : null;
}

export function getRelatedProducts(product: Product, limit = 8): Product[] {
  const db = getDb();
  const rows = db
    .prepare(
      `
      ${PRODUCT_SELECT}
      WHERE p.id != ?
        AND (p.subcategory_id = ? OR p.category_id = ?)
      ORDER BY
        (CASE WHEN p.subcategory_id = ? THEN 2 ELSE 1 END) DESC,
        p.is_featured DESC,
        p.id DESC
      LIMIT ?
    `
    )
    .all(
      product.id,
      product.subcategory_id ?? -1,
      product.category_id,
      product.subcategory_id ?? -1,
      limit
    ) as ProductRow[];
  return rows.map(hydrateProduct);
}

export function getMoreFromBrand(product: Product, limit = 4): Product[] {
  const db = getDb();
  const rows = db
    .prepare(
      `
      ${PRODUCT_SELECT}
      WHERE p.brand_id = ? AND p.id != ?
      ORDER BY p.is_featured DESC, p.id DESC
      LIMIT ?
    `
    )
    .all(product.brand_id, product.id, limit) as ProductRow[];
  return rows.map(hydrateProduct);
}

export function getBundlesWithProducts(): Bundle[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM bundles ORDER BY sort_order ASC, id ASC`)
    .all() as Array<{
    id: number;
    slug: string;
    name: string;
    tagline: string;
    description: string;
    category_tag: string;
    image_url: string;
    product_ids: string;
    is_featured: number;
    sort_order: number;
  }>;

  return rows.map((row) => {
    const ids = safeJsonParse<number[]>(row.product_ids, []);
    let products: Product[] = [];
    if (ids.length > 0) {
      const placeholders = ids.map(() => "?").join(",");
      const pRows = db
        .prepare(`${PRODUCT_SELECT} WHERE p.id IN (${placeholders})`)
        .all(...ids) as ProductRow[];
      const map = new Map(pRows.map((p) => [p.id, hydrateProduct(p)]));
      products = ids.map((id) => map.get(id)).filter((p): p is Product => Boolean(p));
    }
    return {
      ...row,
      product_ids: ids,
      products,
    };
  });
}

export function getCatalogueStats() {
  const db = getDb();
  const totalProducts = (db.prepare(`SELECT COUNT(*) as c FROM products`).get() as { c: number }).c;
  const verifiedImages = (
    db
      .prepare(`SELECT COUNT(*) as c FROM products WHERE image_verified = 1 AND main_image != ''`)
      .get() as { c: number }
  ).c;
  const flaggedImages = totalProducts - verifiedImages;
  const totalBrands = (
    db.prepare(`SELECT COUNT(DISTINCT brand_id) as c FROM products`).get() as { c: number }
  ).c;
  const totalCategories = (
    db.prepare(`SELECT COUNT(*) as c FROM categories`).get() as { c: number }
  ).c;
  const totalBundles = (db.prepare(`SELECT COUNT(*) as c FROM bundles`).get() as { c: number }).c;
  const totalConsultations = (
    db.prepare(`SELECT COUNT(*) as c FROM consultation_requests`).get() as { c: number }
  ).c;
  const totalContacts = (
    db.prepare(`SELECT COUNT(*) as c FROM contact_messages`).get() as { c: number }
  ).c;

  return {
    totalProducts,
    verifiedImages,
    flaggedImages,
    totalBrands,
    totalCategories,
    totalBundles,
    totalConsultations,
    totalContacts,
  };
}

// ---------- ADMIN CRUD & BULK IMPORT ----------

export interface ProductUpsertInput {
  name: string;
  slug?: string;
  sku?: string;
  brand_name: string;
  category_slug: string;
  subcategory_slug?: string | null;
  product_type?: string;
  short_description?: string;
  description?: string;
  size_volume?: string;
  main_image?: string;
  gallery_images?: string[];
  image_verified?: number;
  shades?: ProductShade[];
  ingredients?: string;
  usage_instructions?: string;
  skin_type?: string;
  skin_concern?: string;
  availability_status?: string;
  is_featured?: number;
  is_new_arrival?: number;
  tags?: string[];
}

function ensureBrandId(db: Database.Database, brandName: string): number {
  const clean = brandName.trim();
  const existing = db
    .prepare(`SELECT id FROM brands WHERE LOWER(name) = LOWER(?)`)
    .get(clean) as { id: number } | undefined;
  if (existing) return existing.id;

  const baseSlug = slugify(clean) || "brand";
  let slug = baseSlug;
  let i = 2;
  while (db.prepare(`SELECT id FROM brands WHERE slug = ?`).get(slug)) {
    slug = `${baseSlug}-${i++}`;
  }
  const info = db
    .prepare(`INSERT INTO brands (slug, name, logo_url, description, is_featured) VALUES (?, ?, '', '', 0)`)
    .run(slug, clean);
  return Number(info.lastInsertRowid);
}

function resolveCategoryId(db: Database.Database, slugOrName: string): number {
  const clean = slugOrName.trim();
  const bySlug = db
    .prepare(`SELECT id FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?)`)
    .get(clean, clean) as { id: number } | undefined;
  if (bySlug) return bySlug.id;
  // fallback to skincare/makeup first category
  const first = db
    .prepare(`SELECT id FROM categories WHERE parent_id IS NULL ORDER BY sort_order ASC LIMIT 1`)
    .get() as { id: number };
  return first.id;
}

export function createProduct(input: ProductUpsertInput): Product {
  const db = getDb();
  const brandId = ensureBrandId(db, input.brand_name);
  const categoryId = resolveCategoryId(db, input.category_slug);
  let subcategoryId: number | null = null;
  if (input.subcategory_slug) {
    const sc = db
      .prepare(`SELECT id FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?)`)
      .get(input.subcategory_slug, input.subcategory_slug) as { id: number } | undefined;
    subcategoryId = sc?.id ?? null;
  }

  const baseSlug = slugify(input.slug || `${input.brand_name}-${input.name}`) || `product-${Date.now()}`;
  let slug = baseSlug;
  let n = 2;
  while (db.prepare(`SELECT id FROM products WHERE slug = ?`).get(slug)) {
    slug = `${baseSlug}-${n++}`;
  }

  const mainImage = (input.main_image || "").trim();
  const imageVerified = mainImage ? (input.image_verified ?? 1) : 0;

  const info = db
    .prepare(
      `
      INSERT INTO products (
        slug, sku, name, brand_id, category_id, subcategory_id, product_type,
        short_description, description, size_volume, main_image, gallery_images,
        image_verified, shades, ingredients, usage_instructions, skin_type,
        skin_concern, availability_status, is_featured, is_new_arrival, tags
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
    )
    .run(
      slug,
      (input.sku || "").trim(),
      input.name.trim(),
      brandId,
      categoryId,
      subcategoryId,
      (input.product_type || "").trim(),
      (input.short_description || "").trim(),
      (input.description || "").trim(),
      (input.size_volume || "").trim(),
      mainImage,
      JSON.stringify(input.gallery_images || []),
      imageVerified,
      JSON.stringify(input.shades || []),
      (input.ingredients || "").trim(),
      (input.usage_instructions || "").trim(),
      (input.skin_type || "").trim(),
      (input.skin_concern || "").trim(),
      input.availability_status || "Available on Enquiry",
      input.is_featured ? 1 : 0,
      input.is_new_arrival ? 1 : 0,
      JSON.stringify(input.tags || [])
    );

  const id = Number(info.lastInsertRowid);
  syncProductFts(db, id);
  return getProductById(id)!;
}

export function updateProduct(id: number, input: Partial<ProductUpsertInput>): Product | null {
  const db = getDb();
  const current = getProductById(id);
  if (!current) return null;

  const brandId = input.brand_name ? ensureBrandId(db, input.brand_name) : current.brand_id;
  const categoryId = input.category_slug ? resolveCategoryId(db, input.category_slug) : current.category_id;
  let subcategoryId = current.subcategory_id;
  if (input.subcategory_slug !== undefined) {
    if (!input.subcategory_slug) {
      subcategoryId = null;
    } else {
      const sc = db
        .prepare(`SELECT id FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?)`)
        .get(input.subcategory_slug, input.subcategory_slug) as { id: number } | undefined;
      subcategoryId = sc?.id ?? null;
    }
  }

  const mainImage = input.main_image !== undefined ? input.main_image.trim() : current.main_image;
  const imageVerified =
    mainImage === ""
      ? 0
      : input.image_verified !== undefined
        ? input.image_verified
        : current.image_verified;

  db.prepare(
    `
    UPDATE products SET
      sku = ?,
      name = ?,
      brand_id = ?,
      category_id = ?,
      subcategory_id = ?,
      product_type = ?,
      short_description = ?,
      description = ?,
      size_volume = ?,
      main_image = ?,
      gallery_images = ?,
      image_verified = ?,
      shades = ?,
      ingredients = ?,
      usage_instructions = ?,
      skin_type = ?,
      skin_concern = ?,
      availability_status = ?,
      is_featured = ?,
      is_new_arrival = ?,
      tags = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `
  ).run(
    input.sku !== undefined ? input.sku.trim() : current.sku,
    input.name !== undefined ? input.name.trim() : current.name,
    brandId,
    categoryId,
    subcategoryId,
    input.product_type !== undefined ? input.product_type.trim() : current.product_type,
    input.short_description !== undefined ? input.short_description.trim() : current.short_description,
    input.description !== undefined ? input.description.trim() : current.description,
    input.size_volume !== undefined ? input.size_volume.trim() : current.size_volume,
    mainImage,
    JSON.stringify(input.gallery_images !== undefined ? input.gallery_images : current.gallery_images),
    imageVerified,
    JSON.stringify(input.shades !== undefined ? input.shades : current.shades),
    input.ingredients !== undefined ? input.ingredients.trim() : current.ingredients,
    input.usage_instructions !== undefined ? input.usage_instructions.trim() : current.usage_instructions,
    input.skin_type !== undefined ? input.skin_type.trim() : current.skin_type,
    input.skin_concern !== undefined ? input.skin_concern.trim() : current.skin_concern,
    input.availability_status !== undefined ? input.availability_status : current.availability_status,
    input.is_featured !== undefined ? (input.is_featured ? 1 : 0) : current.is_featured,
    input.is_new_arrival !== undefined ? (input.is_new_arrival ? 1 : 0) : current.is_new_arrival,
    JSON.stringify(input.tags !== undefined ? input.tags : current.tags),
    id
  );

  syncProductFts(db, id);
  return getProductById(id);
}

export function deleteProduct(id: number): boolean {
  const db = getDb();
  const res = db.prepare(`DELETE FROM products WHERE id = ?`).run(id);
  db.prepare(`DELETE FROM products_fts WHERE product_id = ?`).run(id);
  return res.changes > 0;
}

export function bulkImportProducts(rows: ProductUpsertInput[]): {
  imported: number;
  skipped: number;
  flaggedForImage: number;
  errors: string[];
} {
  const db = getDb();
  let imported = 0;
  let skipped = 0;
  let flaggedForImage = 0;
  const errors: string[] = [];

  const checkDup = db.prepare(
    `SELECT id FROM products WHERE (sku != '' AND sku = ?) OR (LOWER(name) = LOWER(?) AND brand_id = ?)`
  );

  const tx = db.transaction(() => {
    rows.forEach((row, idx) => {
      try {
        if (!row.name?.trim() || !row.brand_name?.trim()) {
          skipped++;
          errors.push(`Row ${idx + 1}: Missing required product name or brand.`);
          return;
        }
        const brandId = ensureBrandId(db, row.brand_name);
        const dup = checkDup.get((row.sku || "").trim(), row.name.trim(), brandId);
        if (dup) {
          skipped++;
          return;
        }
        const hasImg = Boolean(row.main_image && row.main_image.trim().startsWith("http"));
        if (!hasImg) flaggedForImage++;
        createProduct({
          ...row,
          image_verified: hasImg ? 1 : 0,
        });
        imported++;
      } catch (e) {
        skipped++;
        errors.push(`Row ${idx + 1}: ${e instanceof Error ? e.message : "Invalid row"}`);
      }
    });
  });

  tx();
  return { imported, skipped, flaggedForImage, errors: errors.slice(0, 25) };
}

export function saveConsultation(data: {
  name: string;
  phone: string;
  email?: string;
  skin_type: string;
  concerns: string[];
  sensitivity: string;
  current_routine: string;
  goals: string;
}) {
  const db = getDb();
  const info = db
    .prepare(
      `
      INSERT INTO consultation_requests (name, phone, email, skin_type, concerns, sensitivity, current_routine, goals)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `
    )
    .run(
      data.name.trim(),
      data.phone.trim(),
      (data.email || "").trim(),
      data.skin_type.trim(),
      JSON.stringify(data.concerns || []),
      data.sensitivity.trim(),
      data.current_routine.trim(),
      data.goals.trim()
    );
  return Number(info.lastInsertRowid);
}

export function listConsultations() {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM consultation_requests ORDER BY created_at DESC LIMIT 100`)
    .all();
}

export function saveContactMessage(data: {
  name: string;
  phone?: string;
  email?: string;
  subject?: string;
  message: string;
}) {
  const db = getDb();
  const info = db
    .prepare(
      `
      INSERT INTO contact_messages (name, phone, email, subject, message)
      VALUES (?, ?, ?, ?, ?)
    `
    )
    .run(
      data.name.trim(),
      (data.phone || "").trim(),
      (data.email || "").trim(),
      (data.subject || "").trim(),
      data.message.trim()
    );
  return Number(info.lastInsertRowid);
}

export function listContactMessages() {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 100`)
    .all();
}

export function getAllSitemapEntities() {
  const db = getDb();
  const products = db
    .prepare(`SELECT slug, updated_at FROM products ORDER BY id ASC`)
    .all() as { slug: string; updated_at: string }[];
  const categories = db
    .prepare(
      `SELECT c.slug FROM categories c WHERE EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id OR p.subcategory_id = c.id)`
    )
    .all() as { slug: string }[];
  const brands = db
    .prepare(
      `SELECT b.slug FROM brands b WHERE EXISTS (SELECT 1 FROM products p WHERE p.brand_id = b.id)`
    )
    .all() as { slug: string }[];
  return { products, categories, brands };
}
