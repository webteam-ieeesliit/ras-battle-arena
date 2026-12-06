import type { Metadata } from "next";

/** The admin area is never indexed, whatever a page inside it returns. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
