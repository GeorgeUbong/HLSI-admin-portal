"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import { Dialog } from "@base-ui/react/dialog";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  TABLE_PAGE_SIZE,
  TablePagination,
} from "@/components/ui/table-pagination";
import { ActionMenu } from "../components/action-menu";
import { Modal } from "../components/modals";
import {
  API_BASE_URL,
  getFirstFieldErrors,
  useAdminCatalogDetails,
  useAllProducts,
  useCreateProduct,
  useDeleteProduct,
  useUpdateProduct,
  useUpdateEntityStatus,
} from "../_api/api.routes";
import type { Product } from "../_api/types";
import { toFiniteNumber } from "@/lib/number";
import { toastPromise } from "@/lib/toast-promise";

const CURRENCY = "NGN";

type ProductFormPayload = {
  name: string;
  price: number;
  desc: string;
  catalogId?: string;
  newFiles: File[];
  removedImages: string[];
};

const MAX_IMAGES = 10;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

const inputClass =
  "flex h-11 w-full rounded-lg border border-input bg-white px-3.5 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/15";

/* ----------------------------- helpers ----------------------------- */

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function formatPrice(value: number | string | null | undefined) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: CURRENCY,
  }).format(toFiniteNumber(value));
}

/**
 * The API may return either a complete Supabase URL or a path relative to its
 * own origin. Plain img elements need a complete URL for the latter case.
 */
function productImageSource(value: string) {
  const url = value.trim().replace(/\\\//g, "/");
  if (/^https?:\/\//i.test(url) || url.startsWith("blob:")) return url;

  try {
    return new URL(url, API_BASE_URL).toString();
  } catch {
    return url;
  }
}

function createProductFormData(data: ProductFormPayload) {
  const formData = new FormData();
  formData.append("name", data.name);
  formData.append("price", String(data.price));
  if (data.desc) formData.append("desc", data.desc);
  if (data.catalogId) formData.append("catalogId", data.catalogId);
  data.newFiles.forEach((file) => formData.append("images", file));
  return formData;
}

function updateProductFormData(data: ProductFormPayload, product: Product) {
  const formData = new FormData();

  if (data.name !== product.name) formData.append("name", data.name);
  if (data.price !== Number(product.price)) {
    formData.append("price", String(data.price));
  }
  if (data.desc !== (product.desc ?? "")) {
    formData.append("desc", data.desc);
  }
  if (data.catalogId && data.catalogId !== product.catalogId) {
    formData.append("catalogId", data.catalogId);
  }
  if (data.removedImages.length) {
    formData.append("removeImages", JSON.stringify(data.removedImages));
  }
  data.newFiles.forEach((file) => formData.append("images", file));

  return formData;
}

function ProductImageViewer({
  images,
  productName,
  activeIndex,
  onClose,
  onChange,
}: {
  images: string[];
  productName: string;
  activeIndex: number | null;
  onClose: () => void;
  onChange: (index: number) => void;
}) {
  const touchStartX = useRef<number | null>(null);
  const isOpen = activeIndex !== null && images.length > 0;
  const currentIndex =
    activeIndex === null || images.length === 0
      ? 0
      : Math.min(activeIndex, images.length - 1);

  function showPrevious() {
    onChange((currentIndex - 1 + images.length) % images.length);
  }

  function showNext() {
    onChange((currentIndex + 1) % images.length);
  }

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[60] bg-black/95" />
        <Dialog.Viewport className="fixed inset-0 z-[60] flex items-center justify-center">
          <Dialog.Popup
            className="relative flex h-dvh w-full flex-col items-center justify-center p-4 outline-none sm:p-8"
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" && images.length > 1) {
                event.preventDefault();
                showPrevious();
              } else if (event.key === "ArrowRight" && images.length > 1) {
                event.preventDefault();
                showNext();
              }
            }}
          >
            <Dialog.Title className="sr-only">
              {productName} images
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close image viewer"
              className="absolute right-4 top-4 z-10 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={showPrevious}
                  className="absolute left-3 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-6 sm:size-12"
                >
                  <ChevronLeft aria-hidden="true" className="size-6" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={showNext}
                  className="absolute right-3 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-6 sm:size-12"
                >
                  <ChevronRight aria-hidden="true" className="size-6" />
                </button>
              </>
            )}
            {isOpen && (
              <>
                <div
                  className="flex min-h-0 flex-1 items-center justify-center"
                  onTouchStart={(event) => {
                    touchStartX.current =
                      event.changedTouches[0]?.clientX ?? null;
                  }}
                  onTouchEnd={(event) => {
                    const startX = touchStartX.current;
                    touchStartX.current = null;
                    if (startX === null || images.length < 2) return;

                    const distance =
                      (event.changedTouches[0]?.clientX ?? startX) - startX;
                    if (Math.abs(distance) < 50) return;
                    if (distance > 0) showPrevious();
                    else showNext();
                  }}
                  onTouchCancel={() => {
                    touchStartX.current = null;
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={productImageSource(images[currentIndex])}
                    alt={`${productName} image ${currentIndex + 1}`}
                    className="max-h-full max-w-full select-none object-contain"
                    draggable={false}
                  />
                </div>
                <p className="mt-4 shrink-0 text-sm text-white/80">
                  {currentIndex + 1} / {images.length}
                </p>
              </>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ---------------------------- breadcrumb ---------------------------- */

function CatalogName({
  catalogId,
  fallback,
}: {
  catalogId: string | null;
  fallback: string;
}) {
  if (!catalogId) return <>{fallback}</>;

  return <CatalogNameLoaded catalogId={catalogId} fallback={fallback} />;
}

function CatalogNameLoaded({
  catalogId,
  fallback,
}: {
  catalogId: string;
  fallback: string;
}) {
  const details = useAdminCatalogDetails(catalogId);

  return <>{details.data?.catalog.name ?? fallback}</>;
}

function Breadcrumb({ catalogId }: { catalogId: string | null }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <li>
          <Link
            href="/inventory"
            className="underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Inventory
          </Link>
        </li>
        <li
          aria-current="page"
          className="flex items-center gap-1.5 font-medium text-foreground"
        >
          <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
          <span className="max-w-[240px] truncate">
            <CatalogName catalogId={catalogId} fallback="Catalog" />
          </span>
        </li>
      </ol>
    </nav>
  );
}

/* ------------------------------ status ------------------------------ */

function ProductStatus({ status }: { status: Product["status"] }) {
  const isActive = status === "ACTIVE";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        isActive
          ? "bg-primary/10 text-primary"
          : "bg-secondary/35 text-foreground"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          isActive ? "bg-primary" : "bg-foreground/50"
        }`}
      />
      {isActive ? "Active" : "Disabled"}
    </span>
  );
}

/* ----------------------------- product form -------------------------- */

function ProductForm({
  idPrefix,
  product,
  catalogId,
  isPending,
  submitLabel,
  pendingLabel,
  fieldErrors,
  formError,
  onClearError,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  product?: Product;
  catalogId: string | null;
  isPending: boolean;
  submitLabel: string;
  pendingLabel: string;
  fieldErrors: Record<string, string>;
  formError: string;
  onClearError: (field?: string) => void;
  onSubmit: (
    data: ProductFormPayload,
    localErrors: Record<string, string>,
  ) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(
    product?.price !== undefined ? String(product.price) : "",
  );
  const [description, setDescription] = useState(product?.desc ?? "");
  const [removedImages, setRemovedImages] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [localImageError, setLocalImageError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const existingImages = (product?.images ?? []).filter(
    (url) => !removedImages.includes(url),
  );
  const isBusy = isPending;

  const previews = useMemo(
    () => newFiles.map((file) => URL.createObjectURL(file)),
    [newFiles],
  );
  useEffect(
    () => () => previews.forEach((url) => URL.revokeObjectURL(url)),
    [previews],
  );

  function handleFiles(files: FileList | null) {
    if (!files) return;
    const selectedFiles = Array.from(files);
    const rejected: string[] = [];
    const validImages = selectedFiles.filter((file) => {
      if (!file.type.startsWith("image/")) {
        rejected.push(`${file.name} is not an image.`);
        return false;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        rejected.push(`${file.name} exceeds the 5 MB limit.`);
        return false;
      }
      return true;
    });

    const availableSlots = Math.max(
      0,
      MAX_IMAGES - existingImages.length - newFiles.length,
    );
    const acceptedFiles = validImages.slice(0, availableSlots);
    if (validImages.length > acceptedFiles.length) {
      rejected.push(`You can upload a maximum of ${MAX_IMAGES} images.`);
    }

    if (acceptedFiles.length) {
      setNewFiles((current) => [...current, ...acceptedFiles]);
    }
    if (rejected.length) {
      setLocalImageError(rejected.join(" "));
    } else {
      setLocalImageError("");
      onClearError("images");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const localErrors: Record<string, string> = {};
    const parsedPrice = Number(price);

    if (!name.trim()) localErrors.name = "Product name is required.";
    if (price.trim() === "" || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      localErrors.price = "Enter a valid price.";
    }

    const data: ProductFormPayload = {
      name: name.trim(),
      price: parsedPrice,
      desc: description.trim(),
      newFiles,
      removedImages,
      ...(catalogId ? { catalogId } : {}),
    };

    onSubmit(data, localErrors);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="space-y-2">
        <label
          htmlFor={`${idPrefix}-name`}
          className="text-sm font-medium text-foreground"
        >
          Product name
        </label>
        <input
          id={`${idPrefix}-name`}
          name="name"
          required
          autoComplete="off"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            onClearError("name");
          }}
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={fieldErrors.name ? `${idPrefix}-name-error` : undefined}
          placeholder="e.g. Fresh tomatoes (1kg)"
          className={inputClass}
        />
        {fieldErrors.name && (
          <p id={`${idPrefix}-name-error`} className="text-sm text-destructive">
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor={`${idPrefix}-price`}
          className="text-sm font-medium text-foreground"
        >
          Price ({CURRENCY})
        </label>
        <input
          id={`${idPrefix}-price`}
          name="price"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          required
          value={price}
          onChange={(event) => {
            setPrice(event.target.value);
            onClearError("price");
          }}
          aria-invalid={Boolean(fieldErrors.price)}
          aria-describedby={
            fieldErrors.price ? `${idPrefix}-price-error` : undefined
          }
          placeholder="0.00"
          className={inputClass}
        />
        {fieldErrors.price && (
          <p
            id={`${idPrefix}-price-error`}
            className="text-sm text-destructive"
          >
            {fieldErrors.price}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor={`${idPrefix}-description`}
          className="text-sm font-medium text-foreground"
        >
          Description <span className="text-muted-foreground">(optional)</span>
        </label>
        <textarea
          id={`${idPrefix}-description`}
          name="description"
          rows={3}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            onClearError("desc");
          }}
          placeholder="A short description"
          className="flex w-full rounded-lg border border-input bg-white px-3.5 py-3 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
        />
        {fieldErrors.desc && (
          <p className="text-sm text-destructive">{fieldErrors.desc}</p>
        )}
      </div>

      <div className="space-y-2">
        <span className="text-sm font-medium text-foreground">
          Images <span className="text-muted-foreground">(optional)</span>
        </span>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {existingImages.map((url) => (
            <div
              key={url}
              className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={productImageSource(url)}
                alt=""
                className="size-full object-cover"
              />
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => setRemovedImages((current) => [...current, url])}
                disabled={isBusy}
                className="absolute right-1 top-1 inline-flex size-6 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
          ))}

          {previews.map((url, index) => (
            <div
              key={url}
              className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={productImageSource(url)}
                alt=""
                className="size-full object-cover"
              />
              <button
                type="button"
                aria-label="Remove image"
                onClick={() =>
                  setNewFiles((current) =>
                    current.filter((_, position) => position !== index),
                  )
                }
                disabled={isBusy}
                className="absolute right-1 top-1 inline-flex size-6 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-input bg-white text-xs text-muted-foreground transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ImagePlus aria-hidden="true" className="size-5" />
            Add image
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-label="Upload product images"
          onChange={(event) => handleFiles(event.target.files)}
        />
        {(localImageError || fieldErrors.images) && (
          <p className="text-sm text-destructive">
            {localImageError || fieldErrors.images}
          </p>
        )}
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          {formError}
        </p>
      )}

      <div className="mt-2 flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isBusy}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isBusy}>
          {isBusy ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/* ------------------------------ table row ---------------------------- */

function ProductRow({
  product,
  catalogId,
}: {
  product: Product;
  catalogId: string | null;
}) {
  const [dialog, setDialog] = useState<"view" | "edit" | "delete" | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [statusError, setStatusError] = useState("");
  const thumbnail = product.images?.[0];
  const isActive = product.status === "ACTIVE";

  const updateProduct = useUpdateProduct();
  const updateStatus = useUpdateEntityStatus();
  const deleteProduct = useDeleteProduct({
    onSuccess: () => setDialog(null),
  });

  function openDialog(next: "view" | "edit" | "delete") {
    setFieldErrors({});
    setFormError("");
    setDialog(next);
  }

  async function saveProduct(data: ProductFormPayload) {
    const formData = updateProductFormData(data, product);
    if ([...formData.keys()].length === 0) {
      setDialog(null);
      return;
    }

    try {
      await toastPromise(
        updateProduct.mutateAsync({ id: product.id, payload: formData }),
        {
          loading: `Updating product "${product.name}"...`,
          success: `Updated product "${product.name}".`,
          error: `Could not update product "${product.name}".`,
        },
      );
    } catch (error) {
      const errors = getFirstFieldErrors(error);
      setFieldErrors(errors);
      setFormError(Object.keys(errors).length ? "" : error instanceof Error ? error.message : "Could not save product.");
      return;
    }

    setDialog(null);
  }

  async function handleDeleteProduct() {
    try {
      await toastPromise(deleteProduct.mutateAsync(product.id), {
        loading: `Deleting product "${product.name}"...`,
        success: `Deleted product "${product.name}".`,
        error: `Could not delete product "${product.name}".`,
      });
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not delete product.",
      );
    }
  }

  async function handleToggleStatus() {
    const status = isActive ? "DISABLED" : "ACTIVE";
    setStatusError("");

    try {
      await toastPromise(
        updateStatus.mutateAsync({
          type: "product",
          id: product.id,
          payload: { status },
        }),
        {
          loading: `${status === "ACTIVE" ? "Activating" : "Disabling"} product "${product.name}"...`,
          success: `${status === "ACTIVE" ? "Activated" : "Disabled"} product "${product.name}".`,
          error: `Could not update product "${product.name}".`,
        },
      );
    } catch (error) {
      setStatusError(
        error instanceof Error ? error.message : "Could not update status.",
      );
    }
  }

  return (
    <>
      <Modal
        open={dialog === "view"}
        onClose={() => {
          setDialog(null);
          setViewerIndex(null);
        }}
        title="Product details"
        description="Product images and information."
      >
        <div className="space-y-5">
          {product.images?.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {product.images.map((image, index) => (
                <button
                  type="button"
                  key={image}
                  onClick={() => setViewerIndex(index)}
                  aria-label={`View ${product.name} image ${index + 1} of ${product.images?.length}`}
                  className="aspect-square overflow-hidden rounded-xl border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={productImageSource(image)}
                    alt={`${product.name} image ${index + 1}`}
                    className="size-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground">
              <div className="flex flex-col items-center gap-2 text-sm">
                <ImagePlus aria-hidden="true" className="size-6" />
                No images available
              </div>
            </div>
          )}
          <div className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {product.name}
            </h2>
            <p className="text-lg font-semibold text-primary">
              {formatPrice(product.price)}
            </p>
            <div className="border-t border-border pt-3">
              <h3 className="text-sm font-medium text-foreground">
                Description
              </h3>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                {product.desc || "No description provided."}
              </p>
            </div>
          </div>
        </div>
      </Modal>
      <ProductImageViewer
        images={product.images ?? []}
        productName={product.name}
        activeIndex={viewerIndex}
        onClose={() => setViewerIndex(null)}
        onChange={setViewerIndex}
      />

      <tr className="border-t border-border">
        <td className="px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openDialog("view")}
              aria-label={`View ${product.name} details`}
              aria-haspopup="dialog"
              className="size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-muted text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:size-11"
            >
              {thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={productImageSource(thumbnail)}
                  alt={product.name}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-foreground">
                  <ImagePlus aria-hidden="true" className="size-4" />
                </div>
              )}
            </button>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => openDialog("view")}
                aria-haspopup="dialog"
                className="block max-w-full truncate text-left font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {product.name}
              </button>
              <div className="mt-0.5 truncate text-xs text-muted-foreground sm:hidden">
                {product.desc || "No description"}
              </div>
            </div>
          </div>
        </td>
        <td className="hidden max-w-xs truncate px-5 py-4 text-muted-foreground sm:table-cell">
          {product.desc || "—"}
        </td>
        <td className="whitespace-nowrap px-3 py-3.5 text-foreground sm:px-5 sm:py-4">
          {formatPrice(product.price)}
        </td>
        <td className="px-3 py-3.5 sm:px-5 sm:py-4">
          <ProductStatus status={product.status} />
          {statusError && (
            <p role="alert" className="mt-1 text-xs text-destructive">
              {statusError}
            </p>
          )}
        </td>
        <td className="hidden whitespace-nowrap px-5 py-4 text-muted-foreground md:table-cell">
          {formatDate(product.createdAt)}
        </td>
        <td className="px-2 py-3.5 sm:px-3 sm:py-4">
          <ActionMenu
            label={product.name}
            onEdit={() => openDialog("edit")}
            onDelete={() => openDialog("delete")}
            statusAction={{
              label: isActive ? "Disable" : "Activate",
              disabled: updateStatus.isPending,
              onClick: () => void handleToggleStatus(),
            }}
          />
        </td>
      </tr>

      <Modal
        open={dialog === "edit"}
        onClose={() => setDialog(null)}
        title="Edit product"
        description={`Update the details for ${product.name}.`}
      >
        {dialog === "edit" && (
          <ProductForm
            idPrefix={`product-${product.id}`}
            product={product}
            catalogId={catalogId}
            isPending={updateProduct.isPending}
            submitLabel="Save changes"
            pendingLabel="Saving..."
            fieldErrors={fieldErrors}
            formError={formError}
            onClearError={(field) => {
              if (field) setFieldErrors((current) => ({ ...current, [field]: "" }));
              setFormError("");
            }}
            onCancel={() => setDialog(null)}
            onSubmit={(data, localErrors) => {
              setFieldErrors(localErrors);
              setFormError("");
              if (Object.keys(localErrors).length) return;
              void saveProduct(data);
            }}
          />
        )}
      </Modal>

      <Modal
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        title="Delete product?"
        description={`This will permanently delete ${product.name}. This action cannot be undone.`}
      >
        {formError && (
          <p role="alert" className="mb-4 text-sm text-destructive">
            {formError}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDialog(null)}
            disabled={deleteProduct.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleDeleteProduct()}
            disabled={deleteProduct.isPending}
          >
            {deleteProduct.isPending ? "Deleting..." : "Delete product"}
          </Button>
        </div>
      </Modal>
    </>
  );
}

/* -------------------------------- page ------------------------------- */

function ProductsContent() {
  const searchParams = useSearchParams();
  const catalogId = searchParams.get("catalogId");

  const products = useAllProducts(catalogId ?? undefined);
  const [page, setPage] = useState(1);
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const createProduct = useCreateProduct();

  async function createProductWithImages(data: ProductFormPayload) {
    try {
      await toastPromise(
        createProduct.mutateAsync(createProductFormData(data)),
        {
          loading: `Creating product "${data.name}"...`,
          success: `Created product "${data.name}".`,
          error: `Could not create product "${data.name}".`,
        },
      );
    } catch (error) {
      const errors = getFirstFieldErrors(error);
      setFieldErrors(errors);
      setFormError(Object.keys(errors).length ? "" : error instanceof Error ? error.message : "Could not create product.");
      return;
    }
    setIsCreateFormOpen(false);
    setFieldErrors({});
    setFormError("");
  }

  function refreshProducts() {
    void products.refetch();
  }

  const count = toFiniteNumber(products.data?.count);
  const productList = products.data?.products ?? [];
  const pageCount = Math.max(1, Math.ceil(productList.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleProducts = productList.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );

  return (
    <main className="min-h-screen bg-muted/40 px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
      <div className="mx-auto max-w-[1440px]">
        <Breadcrumb catalogId={catalogId} />

        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-medium text-primary">
              Inventory management
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">
              <CatalogName catalogId={catalogId} fallback="Catalog" />
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Add and manage the products in your catalogs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
            <Button
              type="button"
              variant="secondary"
              className="h-10 gap-2"
              onClick={refreshProducts}
              disabled={products.isFetching}
            >
              <RefreshCw
                aria-hidden="true"
                className={`size-4 ${products.isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              type="button"
              className="h-10 gap-2"
              onClick={() => {
                setIsCreateFormOpen(true);
                setFieldErrors({});
                setFormError("");
              }}
            >
              <Plus aria-hidden="true" className="size-4" />
              Create product
            </Button>
          </div>
        </header>

        <Modal
          open={isCreateFormOpen}
          onClose={() => setIsCreateFormOpen(false)}
          title="Create a product"
          description="Add a product with its price, images and description."
        >
          {isCreateFormOpen && (
            <ProductForm
              idPrefix="product-new"
              catalogId={catalogId}
              isPending={createProduct.isPending}
              submitLabel="Create product"
              pendingLabel="Creating..."
              fieldErrors={fieldErrors}
              formError={formError}
              onClearError={(field) => {
                if (field)
                  setFieldErrors((current) => ({ ...current, [field]: "" }));
                setFormError("");
              }}
              onCancel={() => {
                setIsCreateFormOpen(false);
                setFieldErrors({});
                setFormError("");
              }}
              onSubmit={(data, localErrors) => {
                setFieldErrors(localErrors);
                setFormError("");
                if (Object.keys(localErrors).length) return;
                void createProductWithImages(data);
              }}
            />
          )}
        </Modal>

        <section className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
          <div className="flex flex-col gap-1 border-b border-border px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                All products
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {catalogId
                  ? "Products in this catalog."
                  : "Products across all catalogs."}
              </p>
            </div>
            <div className="mt-2 inline-flex items-center gap-2 self-start rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground sm:mt-0">
              <Archive aria-hidden="true" className="size-4" />
              <span>
                {products.data
                  ? `${count} ${count === 1 ? "product" : "products"}`
                  : products.isPending
                    ? "Loading..."
                    : "0 products"}
              </span>
            </div>
          </div>

          {products.isError && (
            <p
              role="alert"
              className="border-b border-destructive/20 bg-destructive/5 px-5 py-3 text-sm text-destructive sm:px-6"
            >
              Could not load products: {products.error.message}
            </p>
          )}

          <div className="max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full border-collapse text-left text-sm md:min-w-[720px]">
              <thead className="bg-muted/50 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3.5 sm:px-6">
                    Product
                  </th>
                  <th scope="col" className="hidden px-5 py-3.5 sm:table-cell">
                    Description
                  </th>
                  <th scope="col" className="px-3 py-3.5 sm:px-5">
                    Price
                  </th>
                  <th scope="col" className="px-3 py-3.5 sm:px-5">
                    Status
                  </th>
                  <th scope="col" className="hidden px-5 py-3.5 md:table-cell">
                    Created
                  </th>
                  <th scope="col" className="px-2 py-3.5 sm:px-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {products.isPending && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-muted-foreground"
                    >
                      Loading products...
                    </td>
                  </tr>
                )}
                {!products.isPending && products.data?.products.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-muted-foreground"
                    >
                      No products yet. Create one to get started.
                    </td>
                  </tr>
                )}
                {visibleProducts.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    catalogId={catalogId}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={currentPage}
            totalItems={productList.length}
            onPageChange={setPage}
          />
        </section>
      </div>
    </main>
  );
}

// useSearchParams requires a Suspense boundary in the Next.js App Router.
export default function ProductsPage() {
  return (
    <Suspense fallback={null}>
      <ProductsContent />
    </Suspense>
  );
}
