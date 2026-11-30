/**
 * Shared OpenAPI 3.0.3 data models and request/response types
 * for the Admin Backend API (v1.0.0).
 */

export type EntityStatus = "ACTIVE" | "DISABLED";

export type EntityType = "product" | "catalog";

export interface Product {
  id: string;
  name: string;
  images: string[];
  price: string | number;
  desc: string | null;
  status: EntityStatus;
  catalogId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Catalog {
  id: string;
  name: string;
  desc: string | null;
  status: EntityStatus;
  products?: Product[];
  createdAt: string;
  updatedAt: string;
}

export interface InventoryStats {
  totalProducts: number;
  activeProducts: number;
  deactivatedProducts: number;
  totalInventoryPrice: number;
  activeInventoryPrice: number;
  deactivatedInventoryPrice: number;
}

export interface AdminUser {
  id: string;
  email: string;
}

// ============================================================================
// Request Payloads
// ============================================================================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateCatalogRequest {
  name: string;
  desc?: string | null;
}

export interface UpdateCatalogRequest {
  name?: string;
  desc?: string | null;
}

export interface CreateProductRequest {
  name: string;
  price: number;
  desc?: string | null;
  catalogId?: string | null;
}

export interface UpdateProductRequest {
  name?: string;
  price?: number;
  desc?: string | null;
  catalogId?: string | null;
}

export interface UpdateStatusRequest {
  status?: EntityStatus;
}

// ============================================================================
// Responses & Errors
// ============================================================================

export interface MessageResponse {
  message: string;
}

export type ValidationFieldErrors = Record<string, string[]>;

export interface ValidationErrorResponse {
  message: string;
  errors: ValidationFieldErrors;
}

export interface CatalogsListResponse extends MessageResponse {
  count: number;
  catalogs: Catalog[];
}

export interface CatalogResponse extends MessageResponse {
  catalog: Catalog;
}

export interface ProductResponse extends MessageResponse {
  product: Product;
}

export interface UploadProductImagesResponse extends ProductResponse {
  images: string[];
}

export type DeleteProductImageResponse = ProductResponse;

export interface AdminLoginResponse extends MessageResponse {
  token: string;
  user: AdminUser;
}

export interface InventoryStatsResponse extends MessageResponse {
  stats: InventoryStats;
}
