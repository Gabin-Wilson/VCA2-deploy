import type { Metadata } from "next";
import type { ReactNode } from "react";

// The admin URL carries the secret token: keep it out of search engines and
// out of the Referer header of any outgoing link or request.
export const metadata: Metadata = {
  title: "Gérer le cours",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Layout of every course admin page under `/admin`. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
