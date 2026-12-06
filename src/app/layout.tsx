import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import Script from "next/script";

import { THEME_INIT_SCRIPT } from "@/components/layout/theme";

import "./globals.css";

// Design system fonts: Nunito for all text, Fredoka for titles, scores and answer letters.
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Page titles read "Mes cours · Arcademy"; a page without its own title gets the name alone.
  title: { default: "Arcademy", template: "%s · Arcademy" },
  description: "Révise ton cours avec des mini-jeux générés à partir des documents de cours.",
};

// Students play on phones: render at device width.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

/**
 * Root layout shared by every page.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script sets data-theme on <html> before hydration: React must not flag it.
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${nunito.variable} ${fredoka.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        {/* Injected into the initial HTML by Next and run before hydration, so the stored
            theme applies before the first paint; a plain <script> would trip React. */}
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
        {children}
      </body>
    </html>
  );
}
