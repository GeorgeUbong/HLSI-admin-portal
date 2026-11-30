import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseMutationOptions,
  type UseQueryOptions,
} from "@tanstack/react-query";
import {
  API_BASE_URL,
  apiClient,
  ApiError,
  clearAuthToken,
  getAuthToken,
  getFieldErrors,
  getFirstFieldErrors,
  isApiError,
  parseApiError,
  setAdminEmail,
  setAuthToken,
} from "./axios";
import type {
  AdminLoginResponse,
  CatalogResponse,
  CatalogsListResponse,
  CreateCatalogRequest,
  CreateProductRequest,
  EntityType,
  InventoryStatsResponse,
  LoginRequest,
  MessageResponse,
  Product,
  ProductResponse,
  UploadProductImagesResponse,
  DeleteProductImageResponse,
  UpdateCatalogRequest,
  UpdateProductRequest,
  UpdateStatusRequest,
} from "./types";

export * from "./types";
export {
  API_BASE_URL,
  apiClient,
  ApiError,
  clearAuthToken,
  getAuthToken,
  getFieldErrors,
  getFirstFieldErrors,
  isApiError,
  parseApiError,
  setAdminEmail,
  setAuthToken,
};

// ============================================================================
// Query Keys
// ============================================================================

export const apiQueryKeys = {
  admin: {
    all: ["admin"] as const,
    stats: ["admin", "stats"] as const,
    catalogs: ["admin", "catalogs"] as const,
    catalogDetail: (id: string) => ["admin", "catalogs", id] as const,
    products: ["admin", "products"] as const,
  },
} as const;

// ============================================================================
// 1. Admin Auth & Inventory Stats
// ============================================================================

/**
 * POST /api/v1/admin/login — Authenticates an admin user and stores the JWT bearer token.
 */
export async function adminLogin(
  credentials: LoginRequest
): Promise<AdminLoginResponse> {
  const { data } = await apiClient.post<AdminLoginResponse>(
    "/api/v1/admin/login",
    credentials
  );

  if (data.token) {
    setAuthToken(data.token);
  }
  setAdminEmail(data.user.email);

  return data;
}

/**
 * Clears the locally stored admin JWT bearer token.
 */
export function adminLogout(): void {
  clearAuthToken();
  setAdminEmail(null);
}

/**
 * GET /api/v1/admin/stats — Fetches InventoryStats for an admin dashboard overview.
 */
export async function getInventoryStats(): Promise<InventoryStatsResponse> {
  const { data } = await apiClient.get<InventoryStatsResponse>(
    "/api/v1/admin/stats"
  );
  return data;
}

// ============================================================================
// 2. Admin Catalog Management (Auth Required)
// ============================================================================

/**
 * GET /api/v1/admin/catalogs — Lists all catalogs in the database (active and disabled).
 */
export async function listAllCatalogs(): Promise<CatalogsListResponse> {
  const { data } = await apiClient.get<CatalogsListResponse>(
    "/api/v1/admin/catalogs"
  );
  return data;
}

/**
 * POST /api/v1/admin/catalogs — Creates a new catalog.
 */
export async function createCatalog(
  payload: CreateCatalogRequest
): Promise<CatalogResponse> {
  const { data } = await apiClient.post<CatalogResponse>(
    "/api/v1/admin/catalogs",
    payload
  );
  return data;
}

/**
 * GET /api/v1/admin/catalogs/{id} — Retrieves a catalog and all nested products inside it.
 */
export async function getAdminCatalogDetails(
  id: string
): Promise<CatalogResponse> {
  const { data } = await apiClient.get<CatalogResponse>(
    `/api/v1/admin/catalogs/${encodeURIComponent(id)}`
  );
  return data;
}

/**
 * PUT /api/v1/admin/catalogs/{id} — Updates an existing catalog.
 */
export async function updateCatalog(
  id: string,
  payload: UpdateCatalogRequest
): Promise<CatalogResponse> {
  const { data } = await apiClient.put<CatalogResponse>(
    `/api/v1/admin/catalogs/${encodeURIComponent(id)}`,
    payload
  );
  return data;
}

/**
 * DELETE /api/v1/admin/catalogs/{id} — Deletes a catalog.
 */
export async function deleteCatalog(id: string): Promise<MessageResponse> {
  const { data } = await apiClient.delete<MessageResponse>(
    `/api/v1/admin/catalogs/${encodeURIComponent(id)}`
  );
  return data;
}

// ============================================================================
// 3. Admin Product Management & Status Toggles (Auth Required)
// ============================================================================

/**
 * POST /api/v1/admin/create — Creates a new product.
 */
export async function createProduct(
  payload: CreateProductRequest
): Promise<ProductResponse> {
  const { data } = await apiClient.post<ProductResponse>(
    "/api/v1/admin/create",
    payload
  );
  return data;
}

/**
 * PUT /api/v1/admin/{id} — Updates a product by ID.
 */
export async function updateProduct(
  id: string,
  payload: UpdateProductRequest
): Promise<ProductResponse> {
  const { data } = await apiClient.put<ProductResponse>(
    `/api/v1/admin/${encodeURIComponent(id)}`,
    payload
  );
  return data;
}

/**
 * DELETE /api/v1/admin/{id} — Deletes a product by ID.
 */
export async function deleteProduct(id: string): Promise<MessageResponse> {
  const { data } = await apiClient.delete<MessageResponse>(
    `/api/v1/admin/${encodeURIComponent(id)}`
  );
  return data;
}

/** POST /api/v1/admin/{id}/images — Uploads product images as multipart form data. */
export async function uploadProductImages(
  id: string,
  files: File[]
): Promise<UploadProductImagesResponse> {
  const formData = new FormData();
  files.forEach((file) => formData.append("images", file));

  const { data } = await apiClient.post<UploadProductImagesResponse>(
    `/api/v1/admin/${encodeURIComponent(id)}/images`,
    formData
  );
  return data;
}

/** DELETE /api/v1/admin/{id}/images — Deletes one stored product image. */
export async function deleteProductImage(
  id: string,
  imageUrl: string
): Promise<DeleteProductImageResponse> {
  const { data } = await apiClient.delete<DeleteProductImageResponse>(
    `/api/v1/admin/${encodeURIComponent(id)}/images`,
    { data: { imageUrl } }
  );
  return data;
}

/**
 * PATCH /api/v1/admin/{type}/{id}/status — Activates or disables a product or catalog.
 */
export async function updateEntityStatus(
  type: EntityType,
  id: string,
  payload: UpdateStatusRequest = {}
): Promise<MessageResponse> {
  const { data } = await apiClient.patch<MessageResponse>(
    `/api/v1/admin/${encodeURIComponent(type)}/${encodeURIComponent(id)}/status`,
    payload
  );
  return data;
}

// ============================================================================
// Cache Invalidation Helpers
// ============================================================================

async function invalidateAdminInventoryCaches(
  queryClient: QueryClient
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: apiQueryKeys.admin.stats }),
    queryClient.invalidateQueries({ queryKey: apiQueryKeys.admin.catalogs }),
    queryClient.invalidateQueries({ queryKey: apiQueryKeys.admin.products }),
  ]);
}

// ============================================================================
// React Query Hooks — Queries
// ============================================================================

type QueryHookOptions<TData> = Omit<
  UseQueryOptions<TData, ApiError>,
  "queryKey" | "queryFn"
>;

export function useInventoryStats(
  options?: QueryHookOptions<InventoryStatsResponse>
) {
  return useQuery({
    queryKey: apiQueryKeys.admin.stats,
    queryFn: getInventoryStats,
    ...options,
  });
}

export function useAllCatalogs(
  options?: QueryHookOptions<CatalogsListResponse>
) {
  return useQuery({
    queryKey: apiQueryKeys.admin.catalogs,
    queryFn: listAllCatalogs,
    ...options,
  });
}

export function useAdminCatalogDetails(
  id: string,
  options?: QueryHookOptions<CatalogResponse>
) {
  return useQuery({
    queryKey: apiQueryKeys.admin.catalogDetail(id),
    queryFn: () => getAdminCatalogDetails(id),
    ...options,
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

interface AdminProductsResponse {
  count: number;
  products: Product[];
}

async function getAllProducts(
  catalogId: string | undefined,
  queryClient: QueryClient
): Promise<AdminProductsResponse> {
  const getCatalogDetails = (id: string) =>
    queryClient.fetchQuery({
      queryKey: apiQueryKeys.admin.catalogDetail(id),
      queryFn: () => getAdminCatalogDetails(id),
    });

  if (catalogId) {
    const { catalog } = await getCatalogDetails(catalogId);
    const products = catalog.products ?? [];
    return { count: products.length, products };
  }

  const { catalogs } = await listAllCatalogs();
  const productsByCatalog = await Promise.all(
    catalogs.map(async (catalog) => {
      if (catalog.products) {
        return catalog.products;
      }

      const { catalog: details } = await getCatalogDetails(catalog.id);
      return details.products ?? [];
    })
  );
  const products = productsByCatalog.flat();

  return { count: products.length, products };
}

export function useAllProducts(
  catalogId?: string,
  options?: QueryHookOptions<AdminProductsResponse>
) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: [...apiQueryKeys.admin.products, catalogId ?? null],
    queryFn: () => getAllProducts(catalogId, queryClient),
    ...options,
  });
}

// ============================================================================
// React Query Hooks — Mutations
// ============================================================================

export function useAdminLogin(
  options?: UseMutationOptions<AdminLoginResponse, ApiError, LoginRequest>
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: adminLogin,
    onSuccess: async (...args) => {
      await queryClient.invalidateQueries({ queryKey: apiQueryKeys.admin.all });
      await options?.onSuccess?.(...args);
    },
  });
}

export function useCreateCatalog(
  options?: UseMutationOptions<CatalogResponse, ApiError, CreateCatalogRequest>
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: createCatalog,
    onSuccess: async (...args) => {
      await invalidateAdminInventoryCaches(queryClient);
      await options?.onSuccess?.(...args);
    },
  });
}

export interface UpdateCatalogVariables {
  id: string;
  payload: UpdateCatalogRequest;
}

export function useUpdateCatalog(
  options?: UseMutationOptions<CatalogResponse, ApiError, UpdateCatalogVariables>
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: ({ id, payload }) => updateCatalog(id, payload),
    onSuccess: async (...args) => {
      await invalidateAdminInventoryCaches(queryClient);
      await options?.onSuccess?.(...args);
    },
  });
}

export function useDeleteCatalog(
  options?: UseMutationOptions<MessageResponse, ApiError, string>
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: deleteCatalog,
    onSuccess: async (...args) => {
      await invalidateAdminInventoryCaches(queryClient);
      await options?.onSuccess?.(...args);
    },
  });
}

export function useCreateProduct(
  options?: UseMutationOptions<ProductResponse, ApiError, CreateProductRequest>
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: createProduct,
    onSuccess: async (...args) => {
      await invalidateAdminInventoryCaches(queryClient);
      await options?.onSuccess?.(...args);
    },
  });
}

export interface UpdateProductVariables {
  id: string;
  payload: UpdateProductRequest;
}

export function useUpdateProduct(
  options?: UseMutationOptions<ProductResponse, ApiError, UpdateProductVariables>
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: ({ id, payload }) => updateProduct(id, payload),
    onSuccess: async (...args) => {
      await invalidateAdminInventoryCaches(queryClient);
      await options?.onSuccess?.(...args);
    },
  });
}

export function useDeleteProduct(
  options?: UseMutationOptions<MessageResponse, ApiError, string>
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: deleteProduct,
    onSuccess: async (...args) => {
      await invalidateAdminInventoryCaches(queryClient);
      await options?.onSuccess?.(...args);
    },
  });
}

export interface UploadProductImagesVariables {
  id: string;
  files: File[];
}

export function useUploadProductImages(
  options?: UseMutationOptions<
    UploadProductImagesResponse,
    ApiError,
    UploadProductImagesVariables
  >
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: ({ id, files }) => uploadProductImages(id, files),
    onSuccess: async (...args) => {
      await invalidateAdminInventoryCaches(queryClient);
      await options?.onSuccess?.(...args);
    },
  });
}

export interface DeleteProductImageVariables {
  id: string;
  imageUrl: string;
}

export function useDeleteProductImage(
  options?: UseMutationOptions<
    DeleteProductImageResponse,
    ApiError,
    DeleteProductImageVariables
  >
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: ({ id, imageUrl }) => deleteProductImage(id, imageUrl),
    onSuccess: async (...args) => {
      await invalidateAdminInventoryCaches(queryClient);
      await options?.onSuccess?.(...args);
    },
  });
}

export interface UpdateEntityStatusVariables {
  type: EntityType;
  id: string;
  payload?: UpdateStatusRequest;
}

export function useUpdateEntityStatus(
  options?: UseMutationOptions<
    MessageResponse,
    ApiError,
    UpdateEntityStatusVariables
  >
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: ({ type, id, payload }) =>
      updateEntityStatus(type, id, payload),
    onSuccess: async (...args) => {
      await invalidateAdminInventoryCaches(queryClient);
      await options?.onSuccess?.(...args);
    },
  });
}
