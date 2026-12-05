import type { Metadata, Viewport } from "next";
import { Archivo_Black, Barlow_Condensed, Exo_2, Work_Sans } from "next/font/google";
import "./globals.css";

const display = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

const body = Work_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const hero = Barlow_Condensed({
  subsets: ["latin"],
  weight: "800",
  style: "italic",
  variable: "--font-hero",
  display: "swap",
});

// Hero title and tagline: heavy, extended italic, as in the hero design.
const title = Exo_2({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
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
      className={`${display.variable} ${body.variable} ${hero.variable} ${title.variable}`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
