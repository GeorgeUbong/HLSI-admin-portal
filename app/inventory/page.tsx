"use client";

import { useState, type FormEvent } from "react";
import { Archive, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  TABLE_PAGE_SIZE,
  TablePagination,
} from "@/components/ui/table-pagination";
import { ActionMenu } from "../components/action-menu";
import { Modal } from "../components/modals";
import { toFiniteNumber } from "@/lib/number";
import { toastPromise } from "@/lib/toast-promise";
import {
  getFirstFieldErrors,
  useAdminCatalogDetails,
  useAllCatalogs,
  useCreateCatalog,
  useDeleteCatalog,
  useUpdateEntityStatus,
  useUpdateCatalog,
} from "../_api/api.routes";
import type { Catalog } from "../_api/types";

function CatalogStatus({ status }: { status: Catalog["status"] }) {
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
      {isActive ? "Active" : "Deactivated"}
    </span>
  );
}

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

function CatalogRow({ catalog }: { catalog: Catalog }) {
  const details = useAdminCatalogDetails(catalog.id);
  const products = details.data?.catalog.products ?? catalog.products;
  const productCount = products?.length;
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [name, setName] = useState(catalog.name);
  const [description, setDescription] = useState(catalog.desc ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [statusError, setStatusError] = useState("");

  const updateCatalog = useUpdateCatalog({
    onSuccess: () => setDialog(null),
  });
  const deleteCatalog = useDeleteCatalog({
    onSuccess: () => setDialog(null),
  });
  const updateStatus = useUpdateEntityStatus();

  function openEditDialog() {
    setName(catalog.name);
    setDescription(catalog.desc ?? "");
    setFieldErrors({});
    setFormError("");
    setDialog("edit");
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError("");
    if (!name.trim()) {
      setFieldErrors({ name: "Catalog name is required." });
      return;
    }

    const updatedName = name.trim();
    try {
      await toastPromise(
        updateCatalog.mutateAsync({
          id: catalog.id,
          payload: {
            name: updatedName,
            desc: description.trim() || null,
          },
        }),
        {
          loading: `Updating catalog "${updatedName}"...`,
          success: `Updated catalog "${updatedName}".`,
          error: `Could not update catalog "${updatedName}".`,
        },
      );
    } catch (error) {
      const errors = getFirstFieldErrors(error);
      setFieldErrors(errors);
      setFormError(
        Object.keys(errors).length
          ? ""
          : error instanceof Error
            ? error.message
            : "Could not update catalog.",
      );
    }
  }

  async function handleDeleteCatalog() {
    try {
      await toastPromise(deleteCatalog.mutateAsync(catalog.id), {
        loading: `Deleting catalog "${catalog.name}"...`,
        success: `Deleted catalog "${catalog.name}".`,
        error: `Could not delete catalog "${catalog.name}".`,
      });
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not delete catalog.",
      );
    }
  }

  async function handleToggleStatus() {
    const status = catalog.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    setStatusError("");

    try {
      await toastPromise(
        updateStatus.mutateAsync({
          type: "catalog",
          id: catalog.id,
          payload: { status },
        }),
        {
          loading: `${status === "ACTIVE" ? "Activating" : "Disabling"} catalog "${catalog.name}"...`,
          success: `${status === "ACTIVE" ? "Activated" : "Disabled"} catalog "${catalog.name}".`,
          error: `Could not update catalog "${catalog.name}".`,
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
      <tr className="border-t border-border">
        <td className="px-4 py-3.5 sm:px-6 sm:py-4">
          <Link
            href={`/products?catalogId=${encodeURIComponent(catalog.id)}`}
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {catalog.name}
          </Link>
          <div className="mt-1 break-words text-xs text-muted-foreground sm:hidden">
            {catalog.desc || "No description"}
          </div>
        </td>
        <td className="hidden max-w-xs truncate px-5 py-4 text-muted-foreground sm:table-cell">
          {catalog.desc || "—"}
        </td>
        <td className="whitespace-nowrap px-3 py-3.5 text-foreground sm:px-5 sm:py-4">
          {productCount ?? (
            <span
              aria-label={
                details.isError
                  ? "Product count unavailable"
                  : "Loading product count"
              }
              className={
                details.isError ? "text-destructive" : "text-muted-foreground"
              }
              title={details.isError ? details.error.message : undefined}
            >
              {details.isError ? "Unavailable" : "Loading..."}
            </span>
          )}
        </td>
        <td className="px-3 py-3.5 sm:px-5 sm:py-4">
          <CatalogStatus status={catalog.status} />
          {statusError && (
            <p role="alert" className="mt-1 text-xs text-destructive">
              {statusError}
            </p>
          )}
        </td>
        <td className="hidden whitespace-nowrap px-5 py-4 text-muted-foreground md:table-cell">
          {formatDate(catalog.createdAt)}
        </td>
        <td className="px-2 py-3.5 sm:px-3 sm:py-4">
          <ActionMenu
            label={catalog.name}
            onEdit={openEditDialog}
            onDelete={() => {
              setFormError("");
              setDialog("delete");
            }}
            statusAction={{
              label: catalog.status === "ACTIVE" ? "Disable" : "Activate",
              disabled: updateStatus.isPending,
              onClick: () => void handleToggleStatus(),
            }}
          />
        </td>
      </tr>

      <Modal
        open={dialog === "edit"}
        onClose={() => setDialog(null)}
        title="Edit catalog"
        description={`Update the details for ${catalog.name}.`}
      >
        <form onSubmit={handleUpdate} className="grid gap-4">
          <div className="space-y-2">
            <label
              htmlFor={`catalog-name-${catalog.id}`}
              className="text-sm font-medium text-foreground"
            >
              Catalog name
            </label>
            <input
              id={`catalog-name-${catalog.id}`}
              required
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setFieldErrors((current) => ({ ...current, name: "" }));
                setFormError("");
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              className="h-11 w-full rounded-lg border border-input bg-white px-3.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 aria-invalid:border-destructive"
            />
            {fieldErrors.name && (
              <p className="text-sm text-destructive">{fieldErrors.name}</p>
            )}
          </div>
          <div className="space-y-2">
            <label
              htmlFor={`catalog-description-${catalog.id}`}
              className="text-sm font-medium text-foreground"
            >
              Description
            </label>
            <input
              id={`catalog-description-${catalog.id}`}
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setFieldErrors((current) => ({ ...current, desc: "" }));
                setFormError("");
              }}
              className="h-11 w-full rounded-lg border border-input bg-white px-3.5 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
            />
            {fieldErrors.desc && (
              <p className="text-sm text-destructive">{fieldErrors.desc}</p>
            )}
          </div>
          {formError && (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          )}
          <div className="mt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialog(null)}
              disabled={updateCatalog.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updateCatalog.isPending}>
              {updateCatalog.isPending ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        title="Delete catalog?"
        description={`This will permanently delete ${catalog.name}. This action cannot be undone.`}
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
            disabled={deleteCatalog.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleDeleteCatalog()}
            disabled={deleteCatalog.isPending}
          >
            {deleteCatalog.isPending ? "Deleting..." : "Delete catalog"}
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function InventoryPage() {
  const catalogs = useAllCatalogs();
  const [page, setPage] = useState(1);
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const createCatalog = useCreateCatalog({
    onSuccess: () => {
      setIsCreateFormOpen(false);
      setName("");
      setDescription("");
      setFieldErrors({});
      setFormError("");
    },
  });

  const catalogList = catalogs.data?.catalogs ?? [];
  const pageCount = Math.max(1, Math.ceil(catalogList.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleCatalogs = catalogList.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );

  async function handleCreateCatalog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError("");
    if (!name.trim()) {
      setFieldErrors({ name: "Catalog name is required." });
      return;
    }

    const catalogName = name.trim();
    try {
      await toastPromise(
        createCatalog.mutateAsync({
          name: catalogName,
          ...(description.trim() ? { desc: description.trim() } : {}),
        }),
        {
          loading: `Creating catalog "${catalogName}"...`,
          success: `Created catalog "${catalogName}".`,
          error: `Could not create catalog "${catalogName}".`,
        },
      );
    } catch (error) {
      const errors = getFirstFieldErrors(error);
      setFieldErrors(errors);
      setFormError(
        Object.keys(errors).length
          ? ""
          : error instanceof Error
            ? error.message
            : "Could not create catalog.",
      );
    }
  }

  function refreshCatalogs() {
    void catalogs.refetch();
  }

  return (
    <main className="min-h-screen bg-muted/40 px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-medium text-primary">
              Inventory management
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">
              Inventory
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Create and manage your product catalogs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
            <Button
              type="button"
              variant="secondary"
              className="h-10 gap-2"
              onClick={refreshCatalogs}
              disabled={catalogs.isFetching}
            >
              <RefreshCw
                aria-hidden="true"
                className={`size-4 ${catalogs.isFetching ? "animate-spin" : ""}`}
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
              Create catalog
            </Button>
          </div>
        </header>

        <Modal
          open={isCreateFormOpen}
          onClose={() => setIsCreateFormOpen(false)}
          title="Create a catalog"
          description="Add a catalog to organize your products."
        >
          <form onSubmit={handleCreateCatalog} className="grid gap-4">
            <div className="space-y-2">
              <label
                htmlFor="catalog-name"
                className="text-sm font-medium text-foreground"
              >
                Catalog name
              </label>
              <input
                id="catalog-name"
                name="name"
                required
                autoComplete="off"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setFieldErrors((current) => ({
                    ...current,
                    name: "",
                  }));
                  setFormError("");
                }}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? "catalog-name-error" : undefined
                }
                placeholder="e.g. Seasonal produce"
                className="flex h-11 w-full rounded-lg border border-input bg-white px-3.5 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/15"
              />
              {fieldErrors.name && (
                <p id="catalog-name-error" className="text-sm text-destructive">
                  {fieldErrors.name}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <label
                htmlFor="catalog-description"
                className="text-sm font-medium text-foreground"
              >
                Description{" "}
                <span className="text-muted-foreground">(optional)</span>
              </label>
              <input
                id="catalog-description"
                name="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="A short description"
                className="flex h-11 w-full rounded-lg border border-input bg-white px-3.5 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
              />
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
                onClick={() => {
                  setIsCreateFormOpen(false);
                  setFieldErrors({});
                  setFormError("");
                }}
                disabled={createCatalog.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createCatalog.isPending}>
                {createCatalog.isPending ? "Creating..." : "Create catalog"}
              </Button>
            </div>
          </form>
        </Modal>

        <section className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
          <div className="flex flex-col gap-1 border-b border-border px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                All catalogs
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Catalogs and the number of products in each.
              </p>
            </div>
            <div className="mt-2 inline-flex items-center gap-2 self-start rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground sm:mt-0">
              <Archive aria-hidden="true" className="size-4" />
              <span>
                {catalogs.data
                  ? `${toFiniteNumber(catalogs.data.count)} ${
                      toFiniteNumber(catalogs.data.count) === 1
                        ? "catalog"
                        : "catalogs"
                    }`
                  : catalogs.isPending
                    ? "Loading..."
                    : "0 catalogs"}
              </span>
            </div>
          </div>

          {catalogs.isError && (
            <p
              role="alert"
              className="border-b border-destructive/20 bg-destructive/5 px-5 py-3 text-sm text-destructive sm:px-6"
            >
              Could not load catalogs: {catalogs.error.message}
            </p>
          )}

          <div className="max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full border-collapse text-left text-sm md:min-w-[720px]">
              <thead className="bg-muted/50 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3.5 sm:px-6">
                    Catalog
                  </th>
                  <th scope="col" className="hidden px-5 py-3.5 sm:table-cell">
                    Description
                  </th>
                  <th scope="col" className="px-3 py-3.5 sm:px-5">
                    Products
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
                {catalogs.isPending && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-muted-foreground"
                    >
                      Loading catalogs...
                    </td>
                  </tr>
                )}
                {!catalogs.isPending &&
                  catalogs.data?.catalogs.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-10 text-center text-muted-foreground"
                      >
                        No catalogs yet. Create one to get started.
                      </td>
                    </tr>
                  )}
                {visibleCatalogs.map((catalog) => (
                  <CatalogRow key={catalog.id} catalog={catalog} />
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={currentPage}
            totalItems={catalogList.length}
            onPageChange={setPage}
          />
        </section>
      </div>
    </main>
  );
}