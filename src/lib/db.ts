import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import type {
  Brand,
  Bundle,
  Category,
  DiscoveryCandidate,
  MarketTrend,
  PaginatedProducts,
  Product,
  ProductFilterFacets,
  ProductShade,
  SiteSettings,
  StockStatus,
  TrendDirection,
} from "./types";
import { formatStockStatusLabel } from "./types";

const SEED_PATH = path.join(process.cwd(), "data", "seed-catalogue.json");
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(
      process.env.DATA_DIR
        ? path.resolve(process.env.DATA_DIR)
        : path.join(process.cwd(), "data"),
      "saz-beauty.db"
    );
const DATA_DIR = path.dirname(DB_PATH);

export function slugify(input: string): string {
  return (input || "")
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

// Lightweight in-memory TTL cache for high-traffic read queries (scales smoothly to 10,000+ SKUs)
const queryCache = new Map<string, { exp: number; data: unknown }>();
const CACHE_TTL_MS = 30_000;

function getCached<T>(key: string, loader: () => T): T {
  const hit = queryCache.get(key);
  if (hit && hit.exp > Date.now()) {
    return hit.data as T;
  }
  const data = loader();
  queryCache.set(key, { exp: Date.now() + CACHE_TTL_MS, data });
  return data;
}

export function invalidateQueryCache() {
  queryCache.clear();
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
    "Explore Nigeria's curated destination for authentic skincare, body care, hair care, fragrances, cosmetics and makeup — confirm live stock directly on WhatsApp.",
  hero_image: "/images/editorial/hero-campaign.jpg",
  announcements: [
    "WELCOME TO SAZ BEAUTY BANEX — AUTHENTIC SKINCARE, BODY CARE, COSMETICS & FRAGRANCES",
    "5,000+ VERIFIED BEAUTY PRODUCTS CURATED FOR NIGERIAN SKIN & HAIR NEEDS",
    "FREE PERSONALISED SKINCARE CONSULTATION — MESSAGE OUR SPECIALISTS ON WHATSAPP",
    "BUILD YOUR MULTI-PRODUCT ENQUIRY LIST & CONFIRM AVAILABILITY ON WHATSAPP",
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

// PRIMARY FOCUS: COSMETICS, SKINCARE, BODY CARE, HAIR CARE, FRAGRANCES & ACCESSORIES FIRST; MAKEUP SECONDARY
const CATEGORY_SEEDS: CategorySeed[] = [
  // Primary Categories (Priority Order)
  {
    slug: "skincare",
    name: "Skincare",
    description:
      "Dermatologist-trusted facial cleansers, face washes, serums, moisturisers, sunscreens, acne care and targeted dark-spot treatments for Nigerian skin.",
    image_url: "/images/editorial/cat-skincare.jpg",
    sort_order: 1,
    is_featured: 1,
  },
  {
    slug: "body-care",
    name: "Body Care",
    description:
      "Nourishing body lotions, creams, botanical oils, shower gels, body scrubs, hand and foot care essentials for radiant, healthy skin.",
    image_url: "/images/editorial/cat-bodycare.jpg",
    sort_order: 2,
    is_featured: 1,
  },
  {
    slug: "hair-care",
    name: "Hair Care",
    description:
      "Restorative shampoos, conditioners, hair masks, scalp & growth oils, moisturisers and styling essentials for natural and relaxed hair.",
    image_url: "/images/editorial/cat-haircare.jpg",
    sort_order: 3,
    is_featured: 1,
  },
  {
    slug: "fragrances-personal-care",
    name: "Fragrances & Personal Care",
    description:
      "Authentic perfumes, fine body mists, long-lasting body sprays, deodorants and everyday personal hygiene essentials.",
    image_url: "/images/editorial/cat-fragrances.jpg",
    sort_order: 4,
    is_featured: 1,
  },
  {
    slug: "beauty-accessories",
    name: "Beauty Accessories",
    description:
      "Facial tools, cleansing brushes, beauty sponges, cosmetic bags, mirrors, nail care and precision makeup applicators.",
    image_url: "/images/editorial/cat-accessories.jpg",
    sort_order: 5,
    is_featured: 1,
  },
  // Secondary Category: Makeup
  {
    slug: "makeup",
    name: "Makeup",
    description:
      "Authentic foundations, concealers, powders, lipsticks, brow essentials and eye makeup curated across melanin-rich to fair undertones.",
    image_url: "/images/editorial/cat-makeup.jpg",
    sort_order: 6,
    is_featured: 1,
  },

  // Skincare Subcategories
  { slug: "facial-cleansers", name: "Facial Cleansers", parent: "skincare", description: "Foaming gels, hydrating cleansers, cleansing balms and micellar waters.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 101, is_featured: 1 },
  { slug: "face-washes", name: "Face Washes", parent: "skincare", description: "Daily refreshing and deep-pore facial washes.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 102, is_featured: 0 },
  { slug: "toners", name: "Toners", parent: "skincare", description: "Balancing, soothing and hydrating facial toners and essences.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 103, is_featured: 0 },
  { slug: "serums", name: "Serums", parent: "skincare", description: "Targeted niacinamide, hyaluronic, vitamin C, peptide and botanical serums.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 104, is_featured: 1 },
  { slug: "moisturisers", name: "Moisturisers", parent: "skincare", description: "Barrier-supporting face moisturisers, gel-creams and hydrating lotions.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 105, is_featured: 1 },
  { slug: "sunscreens", name: "Sunscreens", parent: "skincare", description: "Lightweight, broad-spectrum SPF sunscreens formulated for zero white cast.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 106, is_featured: 1 },
  { slug: "face-creams", name: "Face Creams", parent: "skincare", description: "Nourishing day creams, night creams and restorative facial creams.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 107, is_featured: 0 },
  { slug: "acne-care", name: "Acne Treatments", parent: "skincare", description: "Salicylic acid, benzoyl peroxide and blemish-clearing treatments.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 108, is_featured: 1 },
  { slug: "exfoliators", name: "Exfoliators", parent: "skincare", description: "AHA, BHA, glycolic and gentle physical exfoliators for refined texture.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 109, is_featured: 0 },
  { slug: "face-masks", name: "Face Masks", parent: "skincare", description: "Purifying clay, hydrating sheet and overnight treatment masks.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 110, is_featured: 0 },
  { slug: "eye-creams", name: "Eye Creams", parent: "skincare", description: "Brightening and depuffing care for the delicate eye contour.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 111, is_featured: 0 },
  { slug: "skin-brightening", name: "Skin Brightening", parent: "skincare", description: "Vitamin C and radiance-boosting formulas for luminous, even skin.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 112, is_featured: 1 },
  { slug: "dark-spot-treatments", name: "Dark Spot Treatments", parent: "skincare", description: "Targeted discoloration, hyperpigmentation and post-acne mark serums.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 113, is_featured: 1 },
  { slug: "anti-ageing", name: "Anti-Ageing", parent: "skincare", description: "Retinol, collagen and peptide formulas for firmness and renewal.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 114, is_featured: 0 },
  { slug: "facial-oils", name: "Facial Oils", parent: "skincare", description: "Nutrient-rich botanical facial oils for lasting radiance.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 115, is_featured: 0 },
  { slug: "skin-repair", name: "Skin Repair", parent: "skincare", description: "Ceramide, cica and panthenol barrier-repair balms and creams.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 116, is_featured: 0 },
  { slug: "skin-treatments", name: "Skin Treatments", parent: "skincare", description: "Specialised dermatological treatments and restorative care.", image_url: "/images/editorial/cat-skincare.jpg", sort_order: 117, is_featured: 0 },

  // Body Care Subcategories
  { slug: "body-lotions", name: "Body Lotions", parent: "body-care", description: "Deeply hydrating everyday body lotions and body milks.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 201, is_featured: 1 },
  { slug: "body-creams", name: "Body Creams", parent: "body-care", description: "Rich whipped body butters, yogurts and nourishing creams.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 202, is_featured: 0 },
  { slug: "body-oils", name: "Body Oils", parent: "body-care", description: "Silky botanical body oils for supple, glowing skin.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 203, is_featured: 1 },
  { slug: "body-wash", name: "Body Washes", parent: "body-care", description: "Nourishing body washes, bath soaps and soaking salts.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 204, is_featured: 1 },
  { slug: "shower-gels", name: "Shower Gels", parent: "body-care", description: "Aromatic, skin-softening shower gels and creams.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 205, is_featured: 0 },
  { slug: "body-scrubs", name: "Body Scrubs", parent: "body-care", description: "Sugar scrubs and exfoliating polishes for smooth, renewed skin.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 206, is_featured: 1 },
  { slug: "hand-creams", name: "Hand Creams", parent: "body-care", description: "Restorative hand and cuticle creams.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 207, is_featured: 0 },
  { slug: "foot-care", name: "Foot Care", parent: "body-care", description: "Cracked-heel balms, foot creams and soothing treatments.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 208, is_featured: 0 },
  { slug: "body-treatments", name: "Body Treatments", parent: "body-care", description: "Targeted daily body care, stretch-mark and healing jellies.", image_url: "/images/editorial/cat-bodycare.jpg", sort_order: 209, is_featured: 0 },

  // Hair Care Subcategories
  { slug: "shampoos", name: "Shampoos", parent: "hair-care", description: "Clarifying, moisturising and scalp-balancing shampoos.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 301, is_featured: 1 },
  { slug: "conditioners", name: "Conditioners", parent: "hair-care", description: "Detangling and deeply nourishing daily conditioners.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 302, is_featured: 0 },
  { slug: "hair-masks", name: "Hair Masks", parent: "hair-care", description: "Intensive conditioning masques for dry and textured hair.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 303, is_featured: 0 },
  { slug: "hair-oils", name: "Hair Oils", parent: "hair-care", description: "Protective and shine-enhancing hair elixirs.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 304, is_featured: 0 },
  { slug: "hair-treatments", name: "Hair Treatments", parent: "hair-care", description: "Leave-in repair, scalp relief and strengthening care.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 305, is_featured: 1 },
  { slug: "hair-growth", name: "Hair Growth Products", parent: "hair-care", description: "Rosemary, biotin and scalp-stimulating hair growth oils & serums.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 306, is_featured: 1 },
  { slug: "hair-moisturisers", name: "Hair Moisturisers", parent: "hair-care", description: "Leave-in creams, hair milks and butter moisturisers.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 307, is_featured: 0 },
  { slug: "styling-products", name: "Styling Products", parent: "hair-care", description: "Curl definers, gels, edge control and finishing stylers.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 308, is_featured: 0 },
  { slug: "hair-accessories", name: "Hair Accessories", parent: "hair-care", description: "Satin bonnets, detangling brushes, combs and hair tools.", image_url: "/images/editorial/cat-haircare.jpg", sort_order: 309, is_featured: 0 },

  // Fragrances & Personal Care Subcategories
  { slug: "perfumes", name: "Perfumes", parent: "fragrances-personal-care", description: "Authentic Eau de Parfum, Eau de Toilette and concentrated perfume oils.", image_url: "/images/editorial/cat-fragrances.jpg", sort_order: 401, is_featured: 1 },
  { slug: "body-mists", name: "Body Mists", parent: "fragrances-personal-care", description: "Refreshing everyday fine fragrance mists and layering scents.", image_url: "/images/editorial/cat-fragrances.jpg", sort_order: 402, is_featured: 1 },
  { slug: "body-sprays", name: "Body Sprays", parent: "fragrances-personal-care", description: "Long-lasting perfumed deodorant and refreshing body sprays.", image_url: "/images/editorial/cat-fragrances.jpg", sort_order: 403, is_featured: 0 },
  { slug: "deodorants", name: "Deodorants", parent: "fragrances-personal-care", description: "Roll-ons, antiperspirants and aluminium-free daily deodorants.", image_url: "/images/editorial/cat-fragrances.jpg", sort_order: 404, is_featured: 0 },
  { slug: "personal-hygiene", name: "Personal Hygiene", parent: "fragrances-personal-care", description: "Gentle intimate washes and daily freshness essentials.", image_url: "/images/editorial/cat-fragrances.jpg", sort_order: 405, is_featured: 0 },

  // Beauty Accessories Subcategories
  { slug: "facial-tools", name: "Facial Tools", parent: "beauty-accessories", description: "Gua sha stones, facial rollers and sculpting skincare tools.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 501, is_featured: 0 },
  { slug: "cleansing-brushes", name: "Cleansing Brushes", parent: "beauty-accessories", description: "Gentle facial cleansing and exfoliating brushes.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 502, is_featured: 0 },
  { slug: "makeup-sponges", name: "Beauty Sponges", parent: "beauty-accessories", description: "Seamless complexion blending sponges and powder puffs.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 503, is_featured: 0 },
  { slug: "cosmetic-bags", name: "Cosmetic Bags", parent: "beauty-accessories", description: "Travel pouches and structured beauty organisers.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 504, is_featured: 0 },
  { slug: "mirrors", name: "Mirrors", parent: "beauty-accessories", description: "Vanity and compact beauty mirrors.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 505, is_featured: 0 },
  { slug: "makeup-brushes", name: "Makeup Brushes", parent: "beauty-accessories", description: "Face, eye and precision artistry brushes.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 506, is_featured: 0 },
  { slug: "nail-care", name: "Nail Care & Polish", parent: "beauty-accessories", description: "Salon-quality nail polishes and nail care essentials.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 507, is_featured: 0 },
  { slug: "beauty-applicators", name: "Beauty Applicators", parent: "beauty-accessories", description: "Precision applicators, tweezers and daily beauty tools.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 508, is_featured: 0 },
  { slug: "beauty-tools", name: "Beauty Tools", parent: "beauty-accessories", description: "Curated beauty tools and accessories.", image_url: "/images/editorial/cat-accessories.jpg", sort_order: 509, is_featured: 0 },

  // Makeup Subcategories (Secondary)
  { slug: "foundation", name: "Foundation", parent: "makeup", description: "Liquid, cream and powder foundations across inclusive undertones.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 601, is_featured: 0 },
  { slug: "concealers", name: "Concealers", parent: "makeup", description: "Brightening and full-coverage concealers.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 602, is_featured: 0 },
  { slug: "primers", name: "Primers", parent: "makeup", description: "Smoothing, mattifying and hydrating complexion primers.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 603, is_featured: 0 },
  { slug: "setting-powders", name: "Powders", parent: "makeup", description: "Finely milled loose and pressed setting powders.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 604, is_featured: 0 },
  { slug: "blush", name: "Blush", parent: "makeup", description: "Powder, cream and liquid blushes.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 605, is_featured: 0 },
  { slug: "bronzers", name: "Bronzers", parent: "makeup", description: "Sun-kissed bronzers for warm, sculpted dimension.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 606, is_featured: 0 },
  { slug: "highlighters", name: "Highlighters", parent: "makeup", description: "Luminous highlighters and illuminators.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 607, is_featured: 0 },
  { slug: "contour-products", name: "Contour Products", parent: "makeup", description: "Sculpting contour sticks, palettes and powders.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 608, is_featured: 0 },
  { slug: "lipsticks", name: "Lipsticks", parent: "makeup", description: "Velvet mattes, satin creams and statement lipsticks.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 609, is_featured: 0 },
  { slug: "lip-gloss", name: "Lip Gloss", parent: "makeup", description: "High-shine lip glosses and nourishing lip oils.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 610, is_featured: 0 },
  { slug: "lip-liners", name: "Lip Liners", parent: "makeup", description: "Creamy lip pencils for crisp definition.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 611, is_featured: 0 },
  { slug: "eyeshadow", name: "Eyeshadow", parent: "makeup", description: "Richly pigmented eyeshadow singles and palettes.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 612, is_featured: 0 },
  { slug: "eyeliners", name: "Eyeliners", parent: "makeup", description: "Precision liquid, gel and kohl eyeliners.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 613, is_featured: 0 },
  { slug: "mascara", name: "Mascara", parent: "makeup", description: "Volumising, lengthening and waterproof mascaras.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 614, is_featured: 0 },
  { slug: "eyebrow-products", name: "Eyebrow Products", parent: "makeup", description: "Brow pencils, gels and pomades.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 615, is_featured: 0 },
  { slug: "setting-sprays", name: "Setting Sprays", parent: "makeup", description: "Long-wear makeup fixing and setting mists.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 616, is_featured: 0 },
  { slug: "makeup-removers", name: "Makeup Removers", parent: "makeup", description: "Gentle micellar and dual-phase makeup removers.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 617, is_featured: 0 },
  { slug: "face-makeup", name: "Face Makeup", parent: "makeup", description: "Everyday complexion essentials.", image_url: "/images/editorial/cat-makeup.jpg", sort_order: 618, is_featured: 0 },
];

// Grounded Nigerian Beauty Market Search Intelligence (researched via live Google Search)
const NIGERIAN_MARKET_TRENDS: Array<Omit<MarketTrend, "id" | "researched_at">> = [
  {
    keyword: "Best sunscreen without white cast in Nigeria (SPF 50)",
    category_slug: "skincare",
    region: "Nigeria (Abuja, Lagos, PH)",
    search_interest: 96,
    trend_direction: "rising",
    source: "Google Search & Nigerian Retail Benchmarks (BeautyByDaz, Teeka4, Perona)",
    notes: "Strong demand for COSRX Aloe Soothing Sun Cream, Skin1004 Hyalu-Cica, Biore UV Aqua Rich, Anua Heartleaf & Isntree Watery Sun Gel.",
  },
  {
    keyword: "Hyperpigmentation & dark spot serums for melanin-rich skin",
    category_slug: "skincare",
    region: "Nigeria",
    search_interest: 94,
    trend_direction: "rising",
    source: "Google Search & Nigerian Retail Benchmarks (Dang Lifestyle, PureSkinHQ, Girly Essentials)",
    notes: "High buyer intent for Good Molecules Discoloration Correcting Serum, Beauty of Joseon Glow Deep, Tranexamic Acid, Alpha Arbutin & Vitamin C.",
  },
  {
    keyword: "Best face moisturisers for oily & acne-prone skin Nigeria",
    category_slug: "skincare",
    region: "Nigeria",
    search_interest: 91,
    trend_direction: "rising",
    source: "Google Search & Nigerian Pharmacy Catalogues (HealthPlus, Perona Beauty)",
    notes: "CeraVe Oil Control Gel-Cream, Neutrogena Hydro Boost, Simple Water Boost, and La Roche-Posay Effaclar lead repeat searches.",
  },
  {
    keyword: "Affordable skincare routines in Nigeria (Face Facts, Simple, Garnier)",
    category_slug: "skincare",
    region: "Nigeria",
    search_interest: 89,
    trend_direction: "rising",
    source: "Google Search & Nigerian Retail Catalogues (CSi Grocery, Nectar Beauty Hub)",
    notes: "Fastest-growing mass-accessible segment for daily cleansers, ceramide lotions and Vitamin C serums.",
  },
  {
    keyword: "Exfoliating & glowing body lotions / scrubs in Nigeria",
    category_slug: "body-care",
    region: "Nigeria",
    search_interest: 90,
    trend_direction: "rising",
    source: "Google Search & Nigerian Beauty Retailers (Jumia NG, Nectar Beauty Hub, Perfect Trust)",
    notes: "High velocity across Dr Teal's, Tree Hut Shea Sugar Scrubs, Vaseline Gluta-Hya, Medix 5.5, Nivea Radiant & Beauty, and Palmer's Cocoa Butter.",
  },
  {
    keyword: "Arabian perfumes & everyday body mists in Nigeria",
    category_slug: "fragrances-personal-care",
    region: "Nigeria (Abuja & Nationwide)",
    search_interest: 93,
    trend_direction: "rising",
    source: "Google Search & Fragrances.com.ng / Perfect Trust Beauty",
    notes: "Surging demand for Lattafa, Maison Alhambra, Afnan 9PM, Adopt Parfum, Bodycology & Bath & Body Works Fine Fragrance Mists.",
  },
  {
    keyword: "Hair growth oils, rosemary treatments & natural hair moisturisers",
    category_slug: "hair-care",
    region: "Nigeria",
    search_interest: 87,
    trend_direction: "rising",
    source: "Google Search & Nigerian Hair Care Market",
    notes: "Mielle Organics Rosemary Mint, Cantu Shea Butter, SheaMoisture, Cosmo Hair Naturals & ORS scalp treatments remain top searched.",
  },
  {
    keyword: "Acne facial cleansers (PanOxyl, CeraVe SA, Salicylic Acid)",
    category_slug: "skincare",
    region: "Nigeria",
    search_interest: 88,
    trend_direction: "steady",
    source: "Google Search & PureSkinHQ / TOS Nigeria",
    notes: "Consistent year-round demand for PanOxyl 4%/10%, CeraVe Blemish Control, La Roche-Posay Effaclar & The Ordinary Salicylic Acid 2%.",
  },
  {
    keyword: "K-Beauty barrier repair & glass skin launches in Nigeria",
    category_slug: "skincare",
    region: "Nigeria",
    search_interest: 85,
    trend_direction: "new",
    source: "Google Search & Uncover / BeautyByDaz / Nectar Beauty Hub",
    notes: "Rapid uptake of Anua, Skin1004, Mixsoon, Beauty of Joseon Dynasty Cream, COSRX Snail Mucin & Uncover K-Beauty + African botanicals.",
  },
  {
    keyword: "Long-wear matte foundations & setting sprays for humid weather",
    category_slug: "makeup",
    region: "Nigeria",
    search_interest: 76,
    trend_direction: "steady",
    source: "Google Search & Nigerian Cosmetics Retailers",
    notes: "Secondary category demand led by Maybelline Fit Me / SuperStay, NYX Setting Spray, L'Oréal Infallible and inclusive melanin shades.",
  },
];

// Researched Discovery Candidates (Real Nigerian-market products queued for admin verification — NEVER auto-marked as confirmed stock)
const INITIAL_DISCOVERY_CANDIDATES: Array<{
  name: string;
  brand_name: string;
  category_slug: string;
  subcategory_slug: string;
  product_type: string;
  size_volume: string;
  main_image: string;
  description: string;
  ingredients: string;
  source_name: string;
  source_url: string;
  search_interest_score: number;
  trend_direction: TrendDirection;
  retail_visibility_score: number;
}> = [
  {
    name: "Madagascar Centella Hyalu-Cica Water-Fit Sun Serum SPF 50+ PA++++",
    brand_name: "Skin1004",
    category_slug: "skincare",
    subcategory_slug: "sunscreens",
    product_type: "Sunscreen",
    size_volume: "50 ml",
    main_image: "",
    description:
      "Lightweight serum-textured daily SPF 50+ PA++++ sunscreen formulated with Madagascar Centella Asiatica and hyaluronic acid for zero white cast on melanin-rich skin.",
    ingredients: "Centella Asiatica Extract, Sodium Hyaluronate, Niacinamide, Camellia Sinensis Leaf Extract",
    source_name: "Nigerian Skincare Market Research (BeautyByDaz 2026)",
    source_url: "https://beautybydaz.com/blog/skincare/best-sunscreen-in-nigeria-for-all-skin-types/",
    search_interest_score: 96,
    trend_direction: "rising",
    retail_visibility_score: 91,
  },
  {
    name: "UV Aqua Rich Watery Essence SPF 50+ PA++++",
    brand_name: "Bioré",
    category_slug: "skincare",
    subcategory_slug: "sunscreens",
    product_type: "Sunscreen",
    size_volume: "50 g",
    main_image: "",
    description:
      "Ultra-light Japanese watery-gel broad-spectrum SPF 50+ sunscreen widely searched in Nigeria for humid-weather wear without greasiness or chalky residue.",
    ingredients: "Hyaluronic Acid, Royal Jelly Extract, Butylene Glycol",
    source_name: "Nigerian Skincare Market Research (BeautyByDaz 2026)",
    source_url: "https://beautybydaz.com/blog/skincare/best-sunscreen-in-nigeria-for-all-skin-types/",
    search_interest_score: 94,
    trend_direction: "rising",
    retail_visibility_score: 92,
  },
  {
    name: "Discoloration Correcting Serum",
    brand_name: "Good Molecules",
    category_slug: "skincare",
    subcategory_slug: "dark-spot-treatments",
    product_type: "Dark Spot Treatment",
    size_volume: "30 ml",
    main_image: "",
    description:
      "Targeted daily serum combining 3% Cetyl Tranexamate Mesylate and 4% Niacinamide to visibly improve hyperpigmentation, dark spots and uneven skin tone.",
    ingredients: "Cetyl Tranexamate Mesylate (3%), Niacinamide (4%), Glycerin",
    source_name: "Nigerian Beauty Retail Research (Girly Essentials / Nectar)",
    source_url: "https://girlyessentials.com.ng/product-category/skincare/shop-by-skin-concern/dark-spots-hyperpigmentation/",
    search_interest_score: 95,
    trend_direction: "rising",
    retail_visibility_score: 93,
  },
  {
    name: "Neotone Sensitive Intensive Balm",
    brand_name: "Isis Pharma",
    category_slug: "skincare",
    subcategory_slug: "dark-spot-treatments",
    product_type: "Dark Spot Treatment",
    size_volume: "30 ml",
    main_image: "",
    description:
      "Dermatological intensive balm formulated for sensitive skin prone to dark spots and melasma, stocked across leading Nigerian pharmacy chains.",
    ingredients: "DEPI-ACT Complex, Diacetyl Boldine, Niacinamide, Shea Butter",
    source_name: "HealthPlus Pharmacy Nigeria Catalogue Research",
    source_url: "https://healthplusnigeria.com/collections/beauty-skincare",
    search_interest_score: 84,
    trend_direction: "rising",
    retail_visibility_score: 86,
  },
  {
    name: "9PM Rebel Perfumed Deodorant Body Spray",
    brand_name: "Afnan",
    category_slug: "fragrances-personal-care",
    subcategory_slug: "body-sprays",
    product_type: "Body Spray",
    size_volume: "250 ml",
    main_image: "",
    description:
      "Long-lasting perfumed deodorant body spray from Afnan's popular 9PM fragrance line widely requested across Nigerian fragrance boutiques.",
    ingredients: "",
    source_name: "Fragrances.com.ng Market Research",
    source_url: "https://fragrances.com.ng/body-beauty-care-nigeria.html",
    search_interest_score: 92,
    trend_direction: "rising",
    retail_visibility_score: 89,
  },
  {
    name: "Heartleaf Silky Moisture Sun Cream SPF 50+ PA++++",
    brand_name: "Anua",
    category_slug: "skincare",
    subcategory_slug: "sunscreens",
    product_type: "Sunscreen",
    size_volume: "50 ml",
    main_image: "",
    description:
      "Soothing Korean daily sun cream infused with Houttuynia Cordata (Heartleaf) extract for calm, breathable UV protection on acne-prone and sensitive skin.",
    ingredients: "Houttuynia Cordata Extract (30%), Panthenol, Niacinamide",
    source_name: "Nigerian Skincare Market Research (BeautyByDaz 2026)",
    source_url: "https://beautybydaz.com/blog/skincare/best-sunscreen-in-nigeria-for-all-skin-types/",
    search_interest_score: 91,
    trend_direction: "new",
    retail_visibility_score: 84,
  },
];

declare global {
  var __sazDb: Database.Database | undefined;
}

function addColumnIfMissing(db: Database.Database, table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function initSchema(db: Database.Database) {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("synchronous = NORMAL");
  db.pragma("cache_size = -32000"); // 32MB SQLite page cache for 10,000+ SKU speed
  db.pragma("temp_store = MEMORY");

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
      info_verified INTEGER DEFAULT 1,
      shades TEXT DEFAULT '[]',
      ingredients TEXT DEFAULT '',
      usage_instructions TEXT DEFAULT '',
      skin_type TEXT DEFAULT '',
      skin_concern TEXT DEFAULT '',
      availability_status TEXT DEFAULT 'Confirm Stock via WhatsApp',
      stock_status TEXT DEFAULT 'confirmation_required',
      supplier_name TEXT DEFAULT '',
      supplier_contact TEXT DEFAULT '',
      last_stock_verified_at TEXT DEFAULT '',
      restock_flag INTEGER DEFAULT 0,
      source_name TEXT DEFAULT '',
      source_url TEXT DEFAULT '',
      last_info_verified_at TEXT DEFAULT '',
      search_interest_score REAL DEFAULT 55,
      trend_direction TEXT DEFAULT 'steady',
      retail_visibility_score REAL DEFAULT 55,
      view_count INTEGER DEFAULT 0,
      add_to_list_count INTEGER DEFAULT 0,
      enquiry_count INTEGER DEFAULT 0,
      is_featured INTEGER DEFAULT 0,
      is_new_arrival INTEGER DEFAULT 0,
      tags TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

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

    -- Anonymous Customer Search & Engagement Analytics (No PII)
    CREATE TABLE IF NOT EXISTS search_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      query TEXT NOT NULL,
      normalized_query TEXT NOT NULL,
      results_count INTEGER DEFAULT 0,
      category_filter TEXT DEFAULT '',
      brand_filter TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      product_id INTEGER,
      category_slug TEXT DEFAULT '',
      brand_slug TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Nigerian Beauty Market Intelligence & Discovery Workflow
    CREATE TABLE IF NOT EXISTS market_trends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      keyword TEXT NOT NULL UNIQUE,
      category_slug TEXT DEFAULT 'skincare',
      region TEXT DEFAULT 'Nigeria',
      search_interest REAL DEFAULT 75,
      trend_direction TEXT DEFAULT 'rising',
      source TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      researched_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS discovery_candidates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      brand_name TEXT NOT NULL,
      category_slug TEXT DEFAULT 'skincare',
      subcategory_slug TEXT DEFAULT '',
      product_type TEXT DEFAULT '',
      size_volume TEXT DEFAULT '',
      main_image TEXT DEFAULT '',
      description TEXT DEFAULT '',
      ingredients TEXT DEFAULT '',
      source_name TEXT DEFAULT '',
      source_url TEXT DEFAULT '',
      search_interest_score REAL DEFAULT 70,
      trend_direction TEXT DEFAULT 'rising',
      retail_visibility_score REAL DEFAULT 70,
      status TEXT DEFAULT 'pending_review',
      duplicate_of_product_id INTEGER,
      review_notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      reviewed_at TEXT DEFAULT ''
    );
  `);

  // Safe non-destructive migrations if upgrading an existing DB
  addColumnIfMissing(db, "products", "info_verified", "INTEGER DEFAULT 1");
  addColumnIfMissing(db, "products", "stock_status", "TEXT DEFAULT 'confirmation_required'");
  addColumnIfMissing(db, "products", "supplier_name", "TEXT DEFAULT ''");
  addColumnIfMissing(db, "products", "supplier_contact", "TEXT DEFAULT ''");
  addColumnIfMissing(db, "products", "last_stock_verified_at", "TEXT DEFAULT ''");
  addColumnIfMissing(db, "products", "restock_flag", "INTEGER DEFAULT 0");
  addColumnIfMissing(db, "products", "source_name", "TEXT DEFAULT ''");
  addColumnIfMissing(db, "products", "source_url", "TEXT DEFAULT ''");
  addColumnIfMissing(db, "products", "last_info_verified_at", "TEXT DEFAULT ''");
  addColumnIfMissing(db, "products", "search_interest_score", "REAL DEFAULT 55");
  addColumnIfMissing(db, "products", "trend_direction", "TEXT DEFAULT 'steady'");
  addColumnIfMissing(db, "products", "retail_visibility_score", "REAL DEFAULT 55");
  addColumnIfMissing(db, "products", "view_count", "INTEGER DEFAULT 0");
  addColumnIfMissing(db, "products", "add_to_list_count", "INTEGER DEFAULT 0");
  addColumnIfMissing(db, "products", "enquiry_count", "INTEGER DEFAULT 0");

  // Performance Indexes for 10,000+ Products
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);
    CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_subcat ON products(subcategory_id);
    CREATE INDEX IF NOT EXISTS idx_products_type ON products(product_type);
    CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured);
    CREATE INDEX IF NOT EXISTS idx_products_new ON products(is_new_arrival);
    CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock_status);
    CREATE INDEX IF NOT EXISTS idx_products_verified ON products(image_verified, info_verified);
    CREATE INDEX IF NOT EXISTS idx_products_interest ON products(search_interest_score DESC);
    CREATE INDEX IF NOT EXISTS idx_products_enquiry ON products(enquiry_count DESC);
    CREATE INDEX IF NOT EXISTS idx_products_views ON products(view_count DESC);
    CREATE INDEX IF NOT EXISTS idx_search_norm ON search_analytics(normalized_query);
    CREATE INDEX IF NOT EXISTS idx_search_results ON search_analytics(results_count);
    CREATE INDEX IF NOT EXISTS idx_events_type ON product_events(event_type, created_at);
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

  // 2. Upsert Categories (ensures Cosmetics-First sort order & new Fragrances + subcategories exist)
  const upsertCat = db.prepare(`
    INSERT INTO categories (slug, name, parent_id, description, image_url, sort_order, is_featured)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      sort_order = excluded.sort_order,
      image_url = CASE WHEN categories.image_url = '' THEN excluded.image_url ELSE categories.image_url END,
      is_featured = excluded.is_featured
  `);
  const getCatId = db.prepare(`SELECT id FROM categories WHERE slug = ?`);

  const catTx = db.transaction(() => {
    for (const cat of CATEGORY_SEEDS.filter((c) => !c.parent)) {
      upsertCat.run(cat.slug, cat.name, null, cat.description, cat.image_url, cat.sort_order, cat.is_featured);
    }
    for (const cat of CATEGORY_SEEDS.filter((c) => c.parent)) {
      const parentRow = getCatId.get(cat.parent!) as { id: number } | undefined;
      upsertCat.run(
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
  catTx();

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
        info_verified?: number;
        shades?: ProductShade[];
        ingredients?: string;
        usage_instructions?: string;
        skin_type?: string;
        skin_concern?: string;
        availability_status?: string;
        stock_status?: StockStatus;
        source_name?: string;
        source_url?: string;
        last_info_verified_at?: string;
        search_interest_score?: number;
        trend_direction?: TrendDirection;
        retail_visibility_score?: number;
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

    // Priority Cosmetics, Skincare, Body Care, Hair Care & Fragrance Brands First
    const featuredBrands = new Set([
      "CeraVe",
      "The Ordinary",
      "La Roche-Posay",
      "Neutrogena",
      "Cetaphil",
      "COSRX",
      "Good Molecules",
      "Beauty of Joseon",
      "Skin1004",
      "Simple",
      "Garnier",
      "Face Facts",
      "Dang Lifestyle",
      "Uncover Skincare",
      "Nivea",
      "Dove",
      "Vaseline",
      "Palmer's",
      "Dr Teal's",
      "Tree Hut",
      "The Body Shop",
      "Cantu",
      "SheaMoisture",
      "Mielle Organics",
      "Adopt Parfum",
      "Bodycology",
      "Lattafa",
      "Bath & Body Works",
      "Olay",
      "Maybelline New York",
      "L'Oréal Paris",
      "NYX Professional Makeup",
      "Clinique",
      "Dior",
    ]);

    const insertProduct = db.prepare(`
      INSERT OR IGNORE INTO products (
        slug, sku, name, brand_id, category_id, subcategory_id, product_type,
        short_description, description, size_volume, main_image, gallery_images,
        image_verified, info_verified, shades, ingredients, usage_instructions, skin_type,
        skin_concern, availability_status, stock_status, source_name, source_url,
        last_info_verified_at, search_interest_score, trend_direction, retail_visibility_score,
        is_featured, is_new_arrival, tags
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `);

    const tx = db.transaction(() => {
      for (const item of raw.products || []) {
        const bSlug = slugify(item.brand);
        if (!bSlug) continue;
        insertBrand.run(bSlug, item.brand, featuredBrands.has(item.brand) ? 1 : 0);
        const brandRow = getBrand.get(item.brand) as { id: number } | undefined;
        const catRow = getCat.get(item.category) as { id: number } | undefined;
        const subRow = item.subcategory
          ? (getCat.get(item.subcategory) as { id: number } | undefined)
          : undefined;

        if (!brandRow || !catRow) continue;
        const stockStatus: StockStatus = item.stock_status || "confirmation_required";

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
          item.info_verified ?? 1,
          JSON.stringify(item.shades || []),
          item.ingredients || "",
          item.usage_instructions || "",
          item.skin_type || "",
          item.skin_concern || "",
          formatStockStatusLabel(stockStatus),
          stockStatus,
          item.source_name || "Verified Catalogue",
          item.source_url || "",
          item.last_info_verified_at || new Date().toISOString(),
          item.search_interest_score ?? 60,
          item.trend_direction || "steady",
          item.retail_visibility_score ?? 60,
          item.is_featured ?? 0,
          item.is_new_arrival ?? 0,
          JSON.stringify(item.tags || [])
        );
      }
    });
    tx();
    rebuildFtsIndex(db);
  }

  // 4. Seed Cosmetics-First Curated Bundles built strictly from real existing products in DB
  const bundleCount = (db.prepare(`SELECT COUNT(*) as c FROM bundles`).get() as { c: number }).c;
  const totalProductsNow = (db.prepare(`SELECT COUNT(*) as c FROM products`).get() as { c: number }).c;
  if (bundleCount === 0 && totalProductsNow > 0) {
    const pickIds = (whereSql: string, limit: number): number[] => {
      const rows = db
        .prepare(
          `SELECT p.id FROM products p JOIN categories c ON c.id = p.category_id LEFT JOIN categories sc ON sc.id = p.subcategory_id WHERE p.image_verified = 1 AND p.main_image != '' AND ${whereSql} ORDER BY p.is_featured DESC, p.search_interest_score DESC, p.id ASC LIMIT ?`
        )
        .all(limit) as { id: number }[];
      return rows.map((r) => r.id);
    };

    const skincareRoutineIds = [
      ...pickIds(`sc.slug = 'facial-cleansers'`, 1),
      ...pickIds(`sc.slug IN ('serums', 'dark-spot-treatments')`, 1),
      ...pickIds(`sc.slug = 'moisturisers'`, 1),
      ...pickIds(`sc.slug = 'sunscreens'`, 1),
    ];
    const bodyRitualIds = [
      ...pickIds(`sc.slug IN ('body-wash', 'shower-gels')`, 1),
      ...pickIds(`sc.slug = 'body-scrubs'`, 1),
      ...pickIds(`sc.slug = 'body-lotions'`, 1),
      ...pickIds(`sc.slug = 'body-oils'`, 1),
    ];
    const fragranceLayerIds = [
      ...pickIds(`sc.slug = 'perfumes'`, 1),
      ...pickIds(`sc.slug = 'body-mists'`, 2),
    ];
    const hairRevivalIds = [
      ...pickIds(`sc.slug = 'shampoos'`, 1),
      ...pickIds(`sc.slug = 'conditioners'`, 1),
      ...pickIds(`sc.slug IN ('hair-masks', 'hair-growth', 'hair-oils')`, 1),
    ];
    const makeupEditIds = [
      ...pickIds(`sc.slug = 'foundation'`, 1),
      ...pickIds(`sc.slug = 'blush'`, 1),
      ...pickIds(`sc.slug = 'mascara'`, 1),
      ...pickIds(`sc.slug = 'lipsticks'`, 1),
    ];

    const bundleDefs = [
      {
        slug: "daily-barrier-glow-skincare-routine",
        name: "Daily Barrier & Glow Skincare Routine",
        tagline: "Cleanse • Treat • Hydrate • Protect",
        description:
          "A balanced four-step daily skincare edit pairing a gentle cleanser, brightening serum, barrier-supporting moisturiser and SPF protection from verified brands.",
        category_tag: "Skincare Routine",
        image_url: "/images/editorial/cat-skincare.jpg",
        ids: skincareRoutineIds.length >= 2 ? skincareRoutineIds : pickIds(`c.slug = 'skincare'`, 4),
        sort_order: 1,
      },
      {
        slug: "nourishing-body-care-ritual",
        name: "Velvet Skin Body Care Ritual",
        tagline: "Cleanse • Polish • Moisture-Lock • Glow",
        description:
          "A deeply hydrating body care combination designed to cleanse gently, polish skin texture and lock in lasting softness with layered lotion and body oil.",
        category_tag: "Body Care Combination",
        image_url: "/images/editorial/cat-bodycare.jpg",
        ids: bodyRitualIds.length >= 2 ? bodyRitualIds : pickIds(`c.slug = 'body-care'`, 4),
        sort_order: 2,
      },
      {
        slug: "signature-scent-layering-edit",
        name: "Signature Scent Layering Edit",
        tagline: "Mist • Parfum • All-Day Trail",
        description:
          "A refined fragrance combination pairing an authentic Eau de Parfum with everyday body mists curated for Nigeria's warm climate.",
        category_tag: "Fragrance Edit",
        image_url: "/images/editorial/cat-fragrances.jpg",
        ids:
          fragranceLayerIds.length >= 2
            ? fragranceLayerIds
            : pickIds(`c.slug = 'fragrances-personal-care'`, 3),
        sort_order: 3,
      },
      {
        slug: "crown-moisture-hair-kit",
        name: "Crown Moisture & Growth Hair Kit",
        tagline: "Wash • Condition • Nourish",
        description:
          "A restorative hair care combination pairing gentle cleansing with intensive conditioning and botanical nourishment for soft, healthy hair.",
        category_tag: "Hair Care Kit",
        image_url: "/images/editorial/cat-haircare.jpg",
        ids: hairRevivalIds.length >= 2 ? hairRevivalIds : pickIds(`c.slug = 'hair-care'`, 3),
        sort_order: 4,
      },
      {
        slug: "signature-soft-glam-edit",
        name: "Signature Soft-Glam Makeup Edit",
        tagline: "Luminous Complexion & Defined Finish",
        description:
          "Our curated makeup combination featuring complexion coverage, sculpted blush, defining mascara and a statement lip shade.",
        category_tag: "Makeup Essentials",
        image_url: "/images/editorial/cat-makeup.jpg",
        ids: makeupEditIds.length >= 2 ? makeupEditIds : pickIds(`c.slug = 'makeup'`, 4),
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

  // 5. Seed Grounded Nigerian Beauty Market Trends
  const trendsCount = (db.prepare(`SELECT COUNT(*) as c FROM market_trends`).get() as { c: number }).c;
  if (trendsCount === 0) {
    const insTrend = db.prepare(`
      INSERT OR IGNORE INTO market_trends (keyword, category_slug, region, search_interest, trend_direction, source, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const tx = db.transaction(() => {
      for (const t of NIGERIAN_MARKET_TRENDS) {
        insTrend.run(t.keyword, t.category_slug, t.region, t.search_interest, t.trend_direction, t.source, t.notes);
      }
    });
    tx();
  }

  // 6. Seed Discovery Candidates Workflow Queue (strictly pending admin verification)
  const discCount = (db.prepare(`SELECT COUNT(*) as c FROM discovery_candidates`).get() as { c: number }).c;
  if (discCount === 0) {
    const insCand = db.prepare(`
      INSERT INTO discovery_candidates (
        name, brand_name, category_slug, subcategory_slug, product_type, size_volume,
        main_image, description, ingredients, source_name, source_url,
        search_interest_score, trend_direction, retail_visibility_score, status, duplicate_of_product_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const findDup = db.prepare(`
      SELECT p.id FROM products p JOIN brands b ON b.id = p.brand_id
      WHERE LOWER(b.name) = LOWER(?) AND LOWER(p.name) LIKE LOWER(?)
      LIMIT 1
    `);
    const tx = db.transaction(() => {
      for (const c of INITIAL_DISCOVERY_CANDIDATES) {
        const dup = findDup.get(c.brand_name, `%${c.name.slice(0, 28)}%`) as { id: number } | undefined;
        insCand.run(
          c.name,
          c.brand_name,
          c.category_slug,
          c.subcategory_slug,
          c.product_type,
          c.size_volume,
          c.main_image,
          c.description,
          c.ingredients,
          c.source_name,
          c.source_url,
          c.search_interest_score,
          c.trend_direction,
          c.retail_visibility_score,
          dup ? "duplicate" : "pending_review",
          dup?.id ?? null
        );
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
  info_verified: number;
  shades: string;
  ingredients: string;
  usage_instructions: string;
  skin_type: string;
  skin_concern: string;
  availability_status: string;
  stock_status: StockStatus;
  supplier_name: string;
  supplier_contact: string;
  last_stock_verified_at: string;
  restock_flag: number;
  source_name: string;
  source_url: string;
  last_info_verified_at: string;
  search_interest_score: number;
  trend_direction: TrendDirection;
  retail_visibility_score: number;
  view_count: number;
  add_to_list_count: number;
  enquiry_count: number;
  is_featured: number;
  is_new_arrival: number;
  tags: string;
  created_at: string;
  updated_at: string;
}

function hydrateProduct(row: ProductRow): Product {
  const stockStatus: StockStatus = row.stock_status || "confirmation_required";
  return {
    ...row,
    stock_status: stockStatus,
    availability_status: formatStockStatusLabel(stockStatus),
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
  return getCached("site_settings", () => {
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
  });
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
  invalidateQueryCache();
  return getSiteSettings();
}

export function getCategoriesTree(onlyNonEmpty = true): Category[] {
  return getCached(`categories_tree_${onlyNonEmpty}`, () => {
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
  });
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
  return getCached(`brands_${onlyNonEmpty}`, () => {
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
  });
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
  stockStatus?: StockStatus | "all";
  hasShades?: boolean;
  featured?: boolean;
  newArrivals?: boolean;
  excludeCategory?: string;
  imageStatus?: "all" | "verified" | "flagged";
  infoStatus?: "all" | "verified" | "unverified";
  sort?: "featured" | "newest" | "name_asc" | "name_desc" | "brand_asc" | "trending" | "most_requested";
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
  const pageSize = Math.min(100, Math.max(1, Number(input.pageSize) || 24));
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
  if (input.excludeCategory) {
    where.push(`c.slug != ?`);
    params.push(input.excludeCategory);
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
  if (input.stockStatus && input.stockStatus !== "all") {
    where.push(`p.stock_status = ?`);
    params.push(input.stockStatus);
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
  if (input.infoStatus === "verified") {
    where.push(`p.info_verified = 1`);
  } else if (input.infoStatus === "unverified") {
    where.push(`p.info_verified = 0`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  // Cosmetics, Skincare, Body Care, Hair Care & Fragrances FIRST; Makeup secondary
  let orderSql = `ORDER BY (CASE WHEN c.slug = 'makeup' THEN 1 ELSE 0 END) ASC, p.is_featured DESC, p.search_interest_score DESC, p.id DESC`;
  switch (input.sort) {
    case "newest":
      orderSql = `ORDER BY p.is_new_arrival DESC, (CASE WHEN c.slug = 'makeup' THEN 1 ELSE 0 END) ASC, p.created_at DESC, p.id DESC`;
      break;
    case "trending":
      orderSql = `ORDER BY p.search_interest_score DESC, p.retail_visibility_score DESC, p.id DESC`;
      break;
    case "most_requested":
      orderSql = `ORDER BY p.enquiry_count DESC, p.add_to_list_count DESC, p.view_count DESC, p.id DESC`;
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

  // Build facets (cached per category/brand context for 10,000+ SKU speed)
  const facetKey = `facets:${input.category || "*"}:${input.brand || "*"}`;
  const facets = getCached<ProductFilterFacets>(facetKey, () => {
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
        LIMIT 80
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
        LIMIT 30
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
        LIMIT 35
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

    const stockRows = db
      .prepare(
        `
        SELECT p.stock_status as status, COUNT(p.id) as count
        FROM products p
        JOIN brands b ON b.id = p.brand_id
        JOIN categories c ON c.id = p.category_id
        LEFT JOIN categories sc ON sc.id = p.subcategory_id
        ${facetWhereSql}
        GROUP BY p.stock_status
      `
      )
      .all(...facetParams) as { status: StockStatus; count: number }[];

    return {
      brands: brandFacets,
      categories: categoryFacets,
      subcategories: subFacets,
      productTypes: typeFacets,
      skinTypes,
      skinConcerns,
      availabilityStatuses: stockRows.map((r) => formatStockStatusLabel(r.status)),
      stockStatuses: stockRows.map((r) => ({
        status: r.status,
        label: formatStockStatusLabel(r.status),
        count: r.count,
      })),
    };
  });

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
            ORDER BY (CASE WHEN c.slug = 'makeup' THEN 1 ELSE 0 END) ASC, p.is_featured DESC, p.search_interest_score DESC
            LIMIT 6
          `
          )
          .all(fts)
      : db
          .prepare(
            `
            ${PRODUCT_SELECT}
            WHERE p.name LIKE ? OR b.name LIKE ? OR p.product_type LIKE ?
            ORDER BY (CASE WHEN c.slug = 'makeup' THEN 1 ELSE 0 END) ASC, p.is_featured DESC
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
        p.search_interest_score DESC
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
      ORDER BY p.is_featured DESC, p.search_interest_score DESC
      LIMIT ?
    `
    )
    .all(product.brand_id, product.id, limit) as ProductRow[];
  return rows.map(hydrateProduct);
}

export function getBundlesWithProducts(): Bundle[] {
  return getCached("bundles_with_products", () => {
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
  });
}

export function getCatalogueStats() {
  return getCached("catalogue_stats", () => {
    const db = getDb();
    const totalProducts = (db.prepare(`SELECT COUNT(*) as c FROM products`).get() as { c: number }).c;
    const verifiedImages = (
      db
        .prepare(`SELECT COUNT(*) as c FROM products WHERE image_verified = 1 AND main_image != ''`)
        .get() as { c: number }
    ).c;
    const flaggedImages = totalProducts - verifiedImages;
    const awaitingInfoVerification = (
      db.prepare(`SELECT COUNT(*) as c FROM products WHERE info_verified = 0`).get() as { c: number }
    ).c;
    const confirmedAvailable = (
      db
        .prepare(`SELECT COUNT(*) as c FROM products WHERE stock_status = 'confirmed_available'`)
        .get() as { c: number }
    ).c;
    const confirmationRequired = (
      db
        .prepare(`SELECT COUNT(*) as c FROM products WHERE stock_status = 'confirmation_required'`)
        .get() as { c: number }
    ).c;
    const restockingNeeded = (
      db
        .prepare(`SELECT COUNT(*) as c FROM products WHERE stock_status = 'restocking_needed' OR restock_flag = 1`)
        .get() as { c: number }
    ).c;
    const discontinued = (
      db
        .prepare(`SELECT COUNT(*) as c FROM products WHERE stock_status = 'discontinued'`)
        .get() as { c: number }
    ).c;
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
    const pendingDiscoveries = (
      db
        .prepare(`SELECT COUNT(*) as c FROM discovery_candidates WHERE status = 'pending_review'`)
        .get() as { c: number }
    ).c;

    const byCategory = db
      .prepare(
        `
        SELECT c.slug, c.name, COUNT(p.id) as count
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id
        WHERE c.parent_id IS NULL
        GROUP BY c.id
        ORDER BY c.sort_order ASC
      `
      )
      .all() as { slug: string; name: string; count: number }[];

    const topBrands = db
      .prepare(
        `
        SELECT b.slug, b.name, COUNT(p.id) as count
        FROM brands b
        JOIN products p ON p.brand_id = b.id
        GROUP BY b.id
        ORDER BY count DESC
        LIMIT 15
      `
      )
      .all() as { slug: string; name: string; count: number }[];

    return {
      totalProducts,
      verifiedImages,
      flaggedImages,
      awaitingInfoVerification,
      confirmedAvailable,
      confirmationRequired,
      restockingNeeded,
      discontinued,
      totalBrands,
      totalCategories,
      totalBundles,
      totalConsultations,
      totalContacts,
      pendingDiscoveries,
      byCategory,
      topBrands,
    };
  });
}

// ---------- ANONYMOUS CUSTOMER SEARCH & INTEREST ANALYTICS ----------

export function recordSearchEvent(params: {
  query: string;
  resultsCount: number;
  categoryFilter?: string;
  brandFilter?: string;
}) {
  const q = params.query.trim().slice(0, 120);
  if (q.length < 2) return;
  const db = getDb();
  db.prepare(
    `INSERT INTO search_analytics (query, normalized_query, results_count, category_filter, brand_filter) VALUES (?, ?, ?, ?, ?)`
  ).run(
    q,
    q.toLowerCase().replace(/\s+/g, " "),
    Math.max(0, Number(params.resultsCount) || 0),
    (params.categoryFilter || "").slice(0, 60),
    (params.brandFilter || "").slice(0, 60)
  );
}

export function recordProductEvent(params: {
  eventType: "view" | "whatsapp_enquiry" | "add_to_list" | "category_view" | "brand_view";
  productId?: number;
  categorySlug?: string;
  brandSlug?: string;
}) {
  const db = getDb();
  const pid = params.productId && Number.isInteger(params.productId) ? params.productId : null;
  db.prepare(
    `INSERT INTO product_events (event_type, product_id, category_slug, brand_slug) VALUES (?, ?, ?, ?)`
  ).run(params.eventType, pid, params.categorySlug || "", params.brandSlug || "");

  if (pid) {
    if (params.eventType === "view") {
      db.prepare(`UPDATE products SET view_count = view_count + 1 WHERE id = ?`).run(pid);
    } else if (params.eventType === "add_to_list") {
      db.prepare(`UPDATE products SET add_to_list_count = add_to_list_count + 1 WHERE id = ?`).run(pid);
    } else if (params.eventType === "whatsapp_enquiry") {
      db.prepare(`UPDATE products SET enquiry_count = enquiry_count + 1 WHERE id = ?`).run(pid);
    }
  }
}

export function getCustomerAnalyticsReport() {
  const db = getDb();

  const topSearches = db
    .prepare(
      `
      SELECT normalized_query as term, COUNT(*) as searches, ROUND(AVG(results_count)) as avg_results, MAX(created_at) as last_searched
      FROM search_analytics
      GROUP BY normalized_query
      ORDER BY searches DESC, last_searched DESC
      LIMIT 25
    `
    )
    .all();

  const failedSearches = db
    .prepare(
      `
      SELECT normalized_query as term, COUNT(*) as searches, MAX(created_at) as last_searched
      FROM search_analytics
      WHERE results_count = 0
      GROUP BY normalized_query
      ORDER BY searches DESC, last_searched DESC
      LIMIT 25
    `
    )
    .all();

  const mostViewedProducts = (
    db
      .prepare(`${PRODUCT_SELECT} WHERE p.view_count > 0 ORDER BY p.view_count DESC LIMIT 15`)
      .all() as ProductRow[]
  ).map(hydrateProduct);

  const mostRequestedProducts = (
    db
      .prepare(
        `${PRODUCT_SELECT} WHERE (p.enquiry_count > 0 OR p.add_to_list_count > 0) ORDER BY (p.enquiry_count * 2 + p.add_to_list_count) DESC LIMIT 15`
      )
      .all() as ProductRow[]
  ).map(hydrateProduct);

  const popularCategories = db
    .prepare(
      `
      SELECT category_slug as slug, COUNT(*) as views
      FROM product_events
      WHERE event_type = 'category_view' AND category_slug != ''
      GROUP BY category_slug
      ORDER BY views DESC
      LIMIT 12
    `
    )
    .all();

  const popularBrands = db
    .prepare(
      `
      SELECT brand_slug as slug, COUNT(*) as views
      FROM product_events
      WHERE event_type = 'brand_view' AND brand_slug != ''
      GROUP BY brand_slug
      ORDER BY views DESC
      LIMIT 12
    `
    )
    .all();

  const whatsappEnquiriesTotal = (
    db
      .prepare(`SELECT COUNT(*) as c FROM product_events WHERE event_type = 'whatsapp_enquiry'`)
      .get() as { c: number }
  ).c;

  const listAdditionsTotal = (
    db
      .prepare(`SELECT COUNT(*) as c FROM product_events WHERE event_type = 'add_to_list'`)
      .get() as { c: number }
  ).c;

  const totalSearches = (
    db.prepare(`SELECT COUNT(*) as c FROM search_analytics`).get() as { c: number }
  ).c;

  return {
    totalSearches,
    whatsappEnquiriesTotal,
    listAdditionsTotal,
    topSearches,
    failedSearches,
    mostViewedProducts,
    mostRequestedProducts,
    popularCategories,
    popularBrands,
  };
}

// ---------- MARKET INTELLIGENCE, DEMAND RANKING & DISCOVERY WORKFLOW ----------

export function listMarketTrends(): MarketTrend[] {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM market_trends ORDER BY search_interest DESC, researched_at DESC`)
    .all() as MarketTrend[];
}

export function addMarketTrend(input: {
  keyword: string;
  category_slug?: string;
  region?: string;
  search_interest?: number;
  trend_direction?: TrendDirection;
  source?: string;
  notes?: string;
}) {
  const db = getDb();
  db.prepare(
    `
    INSERT INTO market_trends (keyword, category_slug, region, search_interest, trend_direction, source, notes, researched_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(keyword) DO UPDATE SET
      search_interest = excluded.search_interest,
      trend_direction = excluded.trend_direction,
      source = excluded.source,
      notes = excluded.notes,
      researched_at = datetime('now')
  `
  ).run(
    input.keyword.trim(),
    input.category_slug || "skincare",
    input.region || "Nigeria",
    Math.min(100, Math.max(0, Number(input.search_interest) || 75)),
    input.trend_direction || "rising",
    input.source || "Google Search & Market Research",
    input.notes || ""
  );
  return listMarketTrends();
}

export function listDiscoveryCandidates(): DiscoveryCandidate[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM discovery_candidates ORDER BY (CASE status WHEN 'pending_review' THEN 0 WHEN 'duplicate' THEN 1 ELSE 2 END) ASC, search_interest_score DESC, id DESC`
    )
    .all() as DiscoveryCandidate[];
}

export function addDiscoveryCandidate(input: {
  name: string;
  brand_name: string;
  category_slug?: string;
  subcategory_slug?: string;
  product_type?: string;
  size_volume?: string;
  main_image?: string;
  description?: string;
  ingredients?: string;
  source_name?: string;
  source_url?: string;
  search_interest_score?: number;
  trend_direction?: TrendDirection;
  retail_visibility_score?: number;
}) {
  const db = getDb();
  const dup = db
    .prepare(
      `
      SELECT p.id FROM products p JOIN brands b ON b.id = p.brand_id
      WHERE LOWER(b.name) = LOWER(?) AND LOWER(p.name) = LOWER(?)
      LIMIT 1
    `
    )
    .get(input.brand_name.trim(), input.name.trim()) as { id: number } | undefined;

  const info = db
    .prepare(
      `
      INSERT INTO discovery_candidates (
        name, brand_name, category_slug, subcategory_slug, product_type, size_volume,
        main_image, description, ingredients, source_name, source_url,
        search_interest_score, trend_direction, retail_visibility_score, status, duplicate_of_product_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
    )
    .run(
      input.name.trim(),
      input.brand_name.trim(),
      input.category_slug || "skincare",
      input.subcategory_slug || "",
      input.product_type || "",
      input.size_volume || "",
      (input.main_image || "").trim(),
      (input.description || "").trim(),
      (input.ingredients || "").trim(),
      input.source_name || "Nigerian Market Research",
      (input.source_url || "").trim(),
      Number(input.search_interest_score) || 75,
      input.trend_direction || "rising",
      Number(input.retail_visibility_score) || 70,
      dup ? "duplicate" : "pending_review",
      dup?.id ?? null
    );
  invalidateQueryCache();
  return Number(info.lastInsertRowid);
}

export function reviewDiscoveryCandidate(
  candidateId: number,
  action: "approve" | "reject",
  reviewNotes = ""
): { ok: boolean; product?: Product; error?: string } {
  const db = getDb();
  const cand = db
    .prepare(`SELECT * FROM discovery_candidates WHERE id = ?`)
    .get(candidateId) as DiscoveryCandidate | undefined;
  if (!cand) return { ok: false, error: "Discovery candidate not found." };

  if (action === "reject") {
    db.prepare(
      `UPDATE discovery_candidates SET status = 'rejected', review_notes = ?, reviewed_at = datetime('now') WHERE id = ?`
    ).run(reviewNotes, candidateId);
    invalidateQueryCache();
    return { ok: true };
  }

  // Approve: Strictly adds to catalogue as 'confirmation_required' (never auto-marks as confirmed stock!)
  const created = createProduct({
    name: cand.name,
    brand_name: cand.brand_name,
    category_slug: cand.category_slug || "skincare",
    subcategory_slug: cand.subcategory_slug || null,
    product_type: cand.product_type,
    size_volume: cand.size_volume,
    main_image: cand.main_image,
    image_verified: cand.main_image.trim() ? 1 : 0,
    info_verified: cand.description.trim() ? 1 : 0,
    short_description: cand.description.slice(0, 140),
    description: cand.description,
    ingredients: cand.ingredients,
    stock_status: "confirmation_required",
    source_name: cand.source_name,
    source_url: cand.source_url,
    search_interest_score: cand.search_interest_score,
    trend_direction: cand.trend_direction,
    retail_visibility_score: cand.retail_visibility_score,
    is_new_arrival: 1,
  });

  db.prepare(
    `UPDATE discovery_candidates SET status = 'approved', review_notes = ?, reviewed_at = datetime('now') WHERE id = ?`
  ).run(reviewNotes || "Approved & added with stock status set to Confirmation Required", candidateId);
  invalidateQueryCache();
  return { ok: true, product: created };
}

export function getDemandIntelligenceReport() {
  const db = getDb();

  const trendingMarketProducts = (
    db
      .prepare(
        `${PRODUCT_SELECT} WHERE p.trend_direction IN ('rising', 'new') ORDER BY p.search_interest_score DESC, p.retail_visibility_score DESC LIMIT 15`
      )
      .all() as ProductRow[]
  ).map(hydrateProduct);

  const increasingCustomerDemand = (
    db
      .prepare(
        `${PRODUCT_SELECT} WHERE (p.enquiry_count > 0 OR p.add_to_list_count > 0 OR p.view_count > 0) ORDER BY (p.enquiry_count * 5 + p.add_to_list_count * 3 + p.view_count) DESC LIMIT 15`
      )
      .all() as ProductRow[]
  ).map(hydrateProduct);

  const recentlyAdded = (
    db
      .prepare(`${PRODUCT_SELECT} ORDER BY p.created_at DESC, p.id DESC LIMIT 12`)
      .all() as ProductRow[]
  ).map(hydrateProduct);

  const needingStockConfirmation = (
    db
      .prepare(
        `${PRODUCT_SELECT} WHERE p.stock_status = 'confirmation_required' ORDER BY (p.enquiry_count * 5 + p.search_interest_score) DESC LIMIT 15`
      )
      .all() as ProductRow[]
  ).map(hydrateProduct);

  const decliningInterest = (
    db
      .prepare(
        `${PRODUCT_SELECT} WHERE p.trend_direction = 'declining' OR p.search_interest_score < 58 ORDER BY p.search_interest_score ASC LIMIT 10`
      )
      .all() as ProductRow[]
  ).map(hydrateProduct);

  const risingCategories = db
    .prepare(
      `
      SELECT c.slug, c.name, COUNT(p.id) as product_count, ROUND(AVG(p.search_interest_score), 1) as avg_interest,
        SUM(p.enquiry_count) as total_enquiries
      FROM categories c
      JOIN products p ON p.category_id = c.id
      WHERE c.parent_id IS NULL
      GROUP BY c.id
      ORDER BY avg_interest DESC
    `
    )
    .all();

  const growingBrands = db
    .prepare(
      `
      SELECT b.slug, b.name, COUNT(p.id) as product_count, ROUND(AVG(p.search_interest_score), 1) as avg_interest,
        SUM(p.enquiry_count) as total_enquiries
      FROM brands b
      JOIN products p ON p.brand_id = b.id
      GROUP BY b.id
      HAVING product_count >= 3
      ORDER BY avg_interest DESC, product_count DESC
      LIMIT 15
    `
    )
    .all();

  return {
    trendingMarketProducts,
    increasingCustomerDemand,
    recentlyAdded,
    needingStockConfirmation,
    decliningInterest,
    risingCategories,
    growingBrands,
  };
}

export function getDuplicateAlerts() {
  const db = getDb();
  const dupSkus = db
    .prepare(
      `
      SELECT sku, COUNT(*) as count, GROUP_CONCAT(name, ' | ') as names
      FROM products
      WHERE sku != ''
      GROUP BY sku
      HAVING count > 1
      LIMIT 25
    `
    )
    .all() as { sku: string; count: number; names: string }[];

  const dupNames = db
    .prepare(
      `
      SELECT b.name as brand_name, LOWER(TRIM(p.name)) as norm_name, COUNT(*) as count, GROUP_CONCAT(p.id) as ids
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      GROUP BY p.brand_id, norm_name
      HAVING count > 1
      LIMIT 25
    `
    )
    .all() as { brand_name: string; norm_name: string; count: number; ids: string }[];

  return { dupSkus, dupNames, totalAlerts: dupSkus.length + dupNames.length };
}

// ---------- ADMIN CRUD, STOCK MANAGEMENT & BULK IMPORT ----------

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
  info_verified?: number;
  shades?: ProductShade[];
  ingredients?: string;
  usage_instructions?: string;
  skin_type?: string;
  skin_concern?: string;
  availability_status?: string;
  stock_status?: StockStatus;
  supplier_name?: string;
  supplier_contact?: string;
  last_stock_verified_at?: string;
  restock_flag?: number;
  source_name?: string;
  source_url?: string;
  last_info_verified_at?: string;
  search_interest_score?: number;
  trend_direction?: TrendDirection;
  retail_visibility_score?: number;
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
  const stockStatus: StockStatus = input.stock_status || "confirmation_required";
  const nowIso = new Date().toISOString();

  const info = db
    .prepare(
      `
      INSERT INTO products (
        slug, sku, name, brand_id, category_id, subcategory_id, product_type,
        short_description, description, size_volume, main_image, gallery_images,
        image_verified, info_verified, shades, ingredients, usage_instructions, skin_type,
        skin_concern, availability_status, stock_status, supplier_name, supplier_contact,
        last_stock_verified_at, restock_flag, source_name, source_url, last_info_verified_at,
        search_interest_score, trend_direction, retail_visibility_score,
        is_featured, is_new_arrival, tags
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
      input.info_verified ?? (input.description?.trim() ? 1 : 0),
      JSON.stringify(input.shades || []),
      (input.ingredients || "").trim(),
      (input.usage_instructions || "").trim(),
      (input.skin_type || "").trim(),
      (input.skin_concern || "").trim(),
      formatStockStatusLabel(stockStatus),
      stockStatus,
      (input.supplier_name || "").trim(),
      (input.supplier_contact || "").trim(),
      input.last_stock_verified_at || (stockStatus === "confirmed_available" ? nowIso : ""),
      input.restock_flag ? 1 : 0,
      (input.source_name || "Admin Verified Entry").trim(),
      (input.source_url || "").trim(),
      input.last_info_verified_at || nowIso,
      input.search_interest_score ?? 60,
      input.trend_direction || "steady",
      input.retail_visibility_score ?? 60,
      input.is_featured ? 1 : 0,
      input.is_new_arrival ? 1 : 0,
      JSON.stringify(input.tags || [])
    );

  const id = Number(info.lastInsertRowid);
  syncProductFts(db, id);
  invalidateQueryCache();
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

  const stockStatus: StockStatus = input.stock_status ?? current.stock_status;
  const nowIso = new Date().toISOString();
  const lastStockVerified =
    input.last_stock_verified_at !== undefined
      ? input.last_stock_verified_at
      : input.stock_status && input.stock_status !== current.stock_status
        ? nowIso
        : current.last_stock_verified_at;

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
      info_verified = ?,
      shades = ?,
      ingredients = ?,
      usage_instructions = ?,
      skin_type = ?,
      skin_concern = ?,
      availability_status = ?,
      stock_status = ?,
      supplier_name = ?,
      supplier_contact = ?,
      last_stock_verified_at = ?,
      restock_flag = ?,
      source_name = ?,
      source_url = ?,
      last_info_verified_at = ?,
      search_interest_score = ?,
      trend_direction = ?,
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
    input.info_verified !== undefined ? input.info_verified : current.info_verified,
    JSON.stringify(input.shades !== undefined ? input.shades : current.shades),
    input.ingredients !== undefined ? input.ingredients.trim() : current.ingredients,
    input.usage_instructions !== undefined ? input.usage_instructions.trim() : current.usage_instructions,
    input.skin_type !== undefined ? input.skin_type.trim() : current.skin_type,
    input.skin_concern !== undefined ? input.skin_concern.trim() : current.skin_concern,
    formatStockStatusLabel(stockStatus),
    stockStatus,
    input.supplier_name !== undefined ? input.supplier_name.trim() : current.supplier_name,
    input.supplier_contact !== undefined ? input.supplier_contact.trim() : current.supplier_contact,
    lastStockVerified,
    input.restock_flag !== undefined ? (input.restock_flag ? 1 : 0) : current.restock_flag,
    input.source_name !== undefined ? input.source_name.trim() : current.source_name,
    input.source_url !== undefined ? input.source_url.trim() : current.source_url,
    input.last_info_verified_at !== undefined ? input.last_info_verified_at : current.last_info_verified_at,
    input.search_interest_score !== undefined ? input.search_interest_score : current.search_interest_score,
    input.trend_direction !== undefined ? input.trend_direction : current.trend_direction,
    input.is_featured !== undefined ? (input.is_featured ? 1 : 0) : current.is_featured,
    input.is_new_arrival !== undefined ? (input.is_new_arrival ? 1 : 0) : current.is_new_arrival,
    JSON.stringify(input.tags !== undefined ? input.tags : current.tags),
    id
  );

  syncProductFts(db, id);
  invalidateQueryCache();
  return getProductById(id);
}

export function bulkSyncStockFeed(
  updates: Array<{
    sku?: string;
    slug?: string;
    stock_status: StockStatus;
    supplier_name?: string;
    supplier_contact?: string;
    restock_flag?: number;
  }>
): { updated: number; notFound: number } {
  const db = getDb();
  let updated = 0;
  let notFound = 0;
  const nowIso = new Date().toISOString();

  const findBySku = db.prepare(`SELECT id FROM products WHERE sku = ? LIMIT 1`);
  const findBySlug = db.prepare(`SELECT id FROM products WHERE slug = ? LIMIT 1`);
  const stmt = db.prepare(`
    UPDATE products SET
      stock_status = ?,
      availability_status = ?,
      supplier_name = CASE WHEN ? != '' THEN ? ELSE supplier_name END,
      supplier_contact = CASE WHEN ? != '' THEN ? ELSE supplier_contact END,
      restock_flag = ?,
      last_stock_verified_at = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `);

  const tx = db.transaction(() => {
    for (const u of updates) {
      const target =
        (u.sku ? (findBySku.get(u.sku.trim()) as { id: number } | undefined) : undefined) ||
        (u.slug ? (findBySlug.get(u.slug.trim()) as { id: number } | undefined) : undefined);
      if (!target) {
        notFound++;
        continue;
      }
      const st: StockStatus =
        u.stock_status === "confirmed_available" ||
        u.stock_status === "restocking_needed" ||
        u.stock_status === "discontinued"
          ? u.stock_status
          : "confirmation_required";
      const sName = (u.supplier_name || "").trim();
      const sContact = (u.supplier_contact || "").trim();
      stmt.run(
        st,
        formatStockStatusLabel(st),
        sName,
        sName,
        sContact,
        sContact,
        u.restock_flag ? 1 : st === "restocking_needed" ? 1 : 0,
        nowIso,
        target.id
      );
      updated++;
    }
  });
  tx();
  invalidateQueryCache();
  return { updated, notFound };
}

export function deleteProduct(id: number): boolean {
  const db = getDb();
  const res = db.prepare(`DELETE FROM products WHERE id = ?`).run(id);
  db.prepare(`DELETE FROM products_fts WHERE product_id = ?`).run(id);
  invalidateQueryCache();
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
          // Strictly never auto-mark bulk researched imports as confirmed stock unless explicitly verified by supplier feed
          stock_status: row.stock_status || "confirmation_required",
        });
        imported++;
      } catch (e) {
        skipped++;
        errors.push(`Row ${idx + 1}: ${e instanceof Error ? e.message : "Invalid row"}`);
      }
    });
  });

  tx();
  invalidateQueryCache();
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
  invalidateQueryCache();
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
  invalidateQueryCache();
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
