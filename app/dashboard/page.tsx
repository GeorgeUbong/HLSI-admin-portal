"use client";

import { useState } from "react";
import {
  ArchiveX,
  Boxes,
  CircleDollarSign,
  Package,
  PackageCheck,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  TABLE_PAGE_SIZE,
  TablePagination,
} from "@/components/ui/table-pagination";
import {
  useAdminCatalogDetails,
  useAllCatalogs,
  useInventoryStats,
} from "../_api/api.routes";
import type { Catalog, Product } from "../_api/types";
import { toFiniteNumber } from "@/lib/number";

const numberFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
});

function formatAmount(amount: number) {
  return numberFormatter.format(toFiniteNumber(amount));
}

function MetricCard({
  label,
  value,
  supportingText,
  icon: Icon,
  accent = "primary",
}: {
  label: string;
  value: string;
  supportingText?: string;
  icon: typeof Package;
  accent?: "primary" | "secondary";
}) {
  const iconColors =
    accent === "secondary"
      ? "bg-secondary/30 text-foreground"
      : "bg-primary/10 text-primary";

  return (
    <article className="rounded-xl border border-border bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
            {value}
          </p>
          {supportingText && (
            <p className="mt-1 text-xs text-muted-foreground">
              {supportingText}
            </p>
          )}
        </div>
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${iconColors}`}>
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </div>
    </article>
  );
}

function StatusBadge({ status }: { status: "ACTIVE" | "DISABLED" }) {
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

type RecentCatalogRow =
  | { key: string; catalog: Catalog; kind: "loading" }
  | { key: string; catalog: Catalog; kind: "empty" }
  | { key: string; catalog: Catalog; kind: "error"; message: string }
  | { key: string; catalog: Catalog; kind: "product"; product: Product };

function getRecentCatalogRows(
  catalog: Catalog,
  details: ReturnType<typeof useAdminCatalogDetails>,
): RecentCatalogRow[] {
  const products = details.data?.catalog.products ?? catalog.products ?? [];

  if (details.isPending && !catalog.products) {
    return [{ key: `${catalog.id}-loading`, catalog, kind: "loading" }];
  }

  if (details.isError && !catalog.products) {
    return [{
      key: `${catalog.id}-error`,
      catalog,
      kind: "error",
      message: details.error.message,
    }];
  }

  if (products.length === 0) {
    return [{ key: `${catalog.id}-empty`, catalog, kind: "empty" }];
  }

  return products.map((product) => ({
    key: product.id,
    catalog,
    kind: "product",
    product,
  }));
}

export default function DashboardPage() {
  const stats = useInventoryStats();
  const catalogs = useAllCatalogs();
  const [page, setPage] = useState(1);
  const recentCatalogs = [...(catalogs.data?.catalogs ?? [])]
    .sort(
      (first, second) =>
        new Date(second.createdAt).getTime() -
        new Date(first.createdAt).getTime()
    )
    .slice(0, 5);
  const catalogDetails = [
    useAdminCatalogDetails(recentCatalogs[0]?.id ?? ""),
    useAdminCatalogDetails(recentCatalogs[1]?.id ?? ""),
    useAdminCatalogDetails(recentCatalogs[2]?.id ?? ""),
    useAdminCatalogDetails(recentCatalogs[3]?.id ?? ""),
    useAdminCatalogDetails(recentCatalogs[4]?.id ?? ""),
  ];
  const recentRows = recentCatalogs.flatMap((catalog, index) =>
    getRecentCatalogRows(catalog, catalogDetails[index]),
  );
  const pageCount = Math.max(1, Math.ceil(recentRows.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleRows = recentRows.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );
  const deactivatedCatalogs =
    catalogs.data?.catalogs.filter((catalog) => catalog.status === "DISABLED")
      .length ?? 0;
  const isLoading = stats.isPending || catalogs.isPending;

  function refreshDashboard() {
    void Promise.all([stats.refetch(), catalogs.refetch()]);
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
              Dashboard
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              A snapshot of your products, catalogs, and inventory value.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            className="h-10 gap-2 self-start sm:self-auto"
            onClick={refreshDashboard}
            disabled={stats.isFetching || catalogs.isFetching}
          >
            <RefreshCw
              aria-hidden="true"
              className={`size-4 ${
                stats.isFetching || catalogs.isFetching ? "animate-spin" : ""
              }`}
            />
            Refresh
          </Button>
        </header>

        {(stats.isError || catalogs.isError) && (
          <div
            role="alert"
            className="mb-6 space-y-1 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            {stats.isError && (
              <p>Could not load inventory statistics: {stats.error.message}</p>
            )}
            {catalogs.isError && (
              <p>Could not load catalogs: {catalogs.error.message}</p>
            )}
          </div>
        )}

        <section
          aria-label="Inventory statistics"
          className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
        >
          <MetricCard
            label="Total products"
            value={
              stats.data
                ? numberFormatter.format(
                    toFiniteNumber(stats.data.stats.totalProducts),
                  )
                : isLoading
                  ? "—"
                  : "0"
            }
            supportingText={
              stats.data
                ? `${numberFormatter.format(
                    toFiniteNumber(stats.data.stats.deactivatedProducts),
                  )} deactivated`
                : undefined
            }
            icon={Package}
          />
          <MetricCard
            label="Catalogs"
            value={
              catalogs.data
                ? numberFormatter.format(toFiniteNumber(catalogs.data.count))
                : isLoading
                  ? "—"
                  : "0"
            }
            supportingText="Across all catalogs"
            icon={Boxes}
          />
          <MetricCard
            label="Active products"
            value={
              stats.data
                ? numberFormatter.format(
                    toFiniteNumber(stats.data.stats.activeProducts),
                  )
                : isLoading
                  ? "—"
                  : "0"
            }
            supportingText="Currently available"
            icon={PackageCheck}
          />
          <MetricCard
            label="Net worth"
            value={
              stats.data
                ? formatAmount(stats.data.stats.totalInventoryPrice)
                : isLoading
                  ? "—"
                  : "0"
            }
            supportingText="Total inventory value"
            icon={CircleDollarSign}
            accent="secondary"
          />
          <MetricCard
            label="Deactivated catalogs"
            value={
              catalogs.data
                ? numberFormatter.format(toFiniteNumber(deactivatedCatalogs))
                : isLoading
                  ? "—"
                  : "0"
            }
            supportingText="Not currently active"
            icon={ArchiveX}
          />
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
          <div className="flex flex-col gap-1 border-b border-border px-5 py-5 sm:px-6">
            <h2 className="text-lg font-semibold text-foreground">
              Recent catalogs
            </h2>
            <p className="text-sm text-muted-foreground">
              Products in your five most recently created catalogs.
            </p>
          </div>
          <div className="max-w-full overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="bg-muted/50 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Catalog
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Product
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Price
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {catalogs.isPending && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-10 text-center text-muted-foreground"
                    >
                      Loading catalogs...
                    </td>
                  </tr>
                )}
                {!catalogs.isPending && recentCatalogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-10 text-center text-muted-foreground"
                    >
                      {catalogs.isError
                        ? "Catalogs are unavailable right now."
                        : "No catalogs yet."}
                    </td>
                  </tr>
                )}
                {visibleRows.map((row) => {
                  if (row.kind === "loading") {
                    return (
                      <tr key={row.key} className="border-t border-border">
                        <td className="px-5 py-4 font-medium text-foreground">{row.catalog.name}</td>
                        <td colSpan={3} className="px-5 py-4 text-sm text-muted-foreground">
                          Loading products...
                        </td>
                      </tr>
                    );
                  }
                  if (row.kind === "error") {
                    return (
                      <tr key={row.key} className="border-t border-border">
                        <td className="px-5 py-4 font-medium text-foreground">{row.catalog.name}</td>
                        <td colSpan={3} className="px-5 py-4 text-sm text-destructive">
                          Could not load products: {row.message}
                        </td>
                      </tr>
                    );
                  }
                  if (row.kind === "empty") {
                    return (
                      <tr key={row.key} className="border-t border-border">
                        <td className="px-5 py-4 font-medium text-foreground">{row.catalog.name}</td>
                        <td colSpan={2} className="px-5 py-4 text-sm text-muted-foreground">
                          No products in this catalog
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={row.catalog.status} />
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={row.key} className="border-t border-border">
                      <td className="px-5 py-4 font-medium text-foreground">{row.catalog.name}</td>
                      <td className="px-5 py-4 text-foreground">{row.product.name}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
                        {formatAmount(Number(row.product.price))}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={row.product.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={currentPage}
            totalItems={recentRows.length}
            onPageChange={setPage}
          />
        </section>
      </div>
    </main>
  );
}