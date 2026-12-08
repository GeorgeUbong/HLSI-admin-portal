import type { ReactNode } from "react";
import { Sidebar } from "../components/sidebar";

export default function ProductsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-muted/40 md:flex">
      <Sidebar />
      <div className="min-w-0 flex-1 pt-14 md:pt-0">{children}</div>
    </div>
  );
}