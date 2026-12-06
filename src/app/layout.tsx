import type { Metadata, Viewport } from "next";
import { Archivo_Black, Exo_2, Work_Sans } from "next/font/google";
import ImageGuard from "@/components/layout/ImageGuard";
import "./globals.css";

// Only the inner pages and fallbacks use it, so it is not preloaded on every page.
const display = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
  preload: false,
});

const body = Work_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

// Hero title and tagline: heavy, extended italic, as in the hero design.
// Exo 2 is a variable font: one file per style covers every weight used
// (700 to 900), instead of one file per weight.
const title = Exo_2({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-title",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Battle Arena",
  description:
    "The premier robot-combat arena. School and University teams go circle to circle in Battle Arena's first Mini Battle — 8 February 2027, SLIIT.",
};

export const viewport: Viewport = {
  themeColor: "#0B0C10",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Browser extensions add attributes to <html> before React loads. This
    // silences that mismatch for this element's attributes only.
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${title.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ImageGuard />
        {children}
      </body>
    </html>
  );
}
