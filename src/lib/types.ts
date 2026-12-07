export interface ProductShade {
  name: string;
  hex: string;
}

export type StockStatus =
  | "confirmed_available"
  | "confirmation_required"
  | "restocking_needed"
  | "discontinued";

export type TrendDirection = "rising" | "steady" | "declining" | "new";

export interface Category {
  id: number;
  slug: string;
  name: string;
  parent_id: number | null;
  parent_slug?: string | null;
  parent_name?: string | null;
  description: string;
  image_url: string;
  sort_order: number;
  is_featured: number;
  product_count?: number;
  subcategories?: Category[];
}

export interface Brand {
  id: number;
  slug: string;
  name: string;
  logo_url: string;
  description: string;
  is_featured: number;
  product_count?: number;
  categories?: string[];
}

export interface Product {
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
  gallery_images: string[];
  image_verified: number;
  info_verified: number;
  shades: ProductShade[];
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
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface Bundle {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category_tag: string;
  image_url: string;
  product_ids: number[];
  products?: Product[];
  is_featured: number;
  sort_order: number;
}

export interface SiteSettings {
  business_name: string;
  whatsapp_number: string;
  phone_number: string;
  store_address: string;
  email: string;
  instagram_url: string;
  tiktok_url: string;
  facebook_url: string;
  opening_hours: string;
  map_embed_url: string;
  hero_headline: string;
  hero_subheadline: string;
  hero_image: string;
  announcements: string[];
}

export interface EnquiryItem {
  productId: number;
  slug: string;
  name: string;
  brandName: string;
  image: string;
  shade?: string;
  quantity: number;
}

export interface ProductFilterFacets {
  brands: { slug: string; name: string; count: number }[];
  categories: { slug: string; name: string; count: number }[];
  subcategories: { slug: string; name: string; count: number }[];
  productTypes: { name: string; count: number }[];
  skinTypes: string[];
  skinConcerns: string[];
  availabilityStatuses: string[];
  stockStatuses: { status: StockStatus; label: string; count: number }[];
}

export interface PaginatedProducts {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: ProductFilterFacets;
}

export interface MarketTrend {
  id: number;
  keyword: string;
  category_slug: string;
  region: string;
  search_interest: number;
  trend_direction: TrendDirection;
  source: string;
  notes: string;
  researched_at: string;
}

export interface DiscoveryCandidate {
  id: number;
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
  status: "pending_review" | "approved" | "rejected" | "duplicate";
  duplicate_of_product_id: number | null;
  review_notes: string;
  created_at: string;
  reviewed_at: string;
}

export function formatStockStatusLabel(status: StockStatus | string): string {
  switch (status) {
    case "confirmed_available":
      return "Confirmed Available";
    case "restocking_needed":
      return "Restocking Soon";
    case "discontinued":
      return "Discontinued";
    case "confirmation_required":
    default:
      return "Confirm Stock via WhatsApp";
  }
}
