import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import "./globals.css";

// Anek, from the Indian foundry Ek Type. Its width axis does the work of a second typeface.
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek", display: "swap" });

const title = "Meet Thakur, software engineer in Bengaluru";
const description = "A portfolio you can drop a ball down: Meet Thakur's projects, contest ratings and tools, bolted to one long painted wall.";

export const metadata: Metadata = {
  metadataBase: new URL("https://meeeet.dev"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "https://meeeet.dev", siteName: "Meet Thakur", locale: "en_US", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f5ab17" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={anek.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
