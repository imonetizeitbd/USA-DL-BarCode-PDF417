import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AAMVA PDF417 Studio | Synthetic QA Barcode Generator",
  description: "Free synthetic AAMVA PDF417 generator and compliance validator for parser and scanner QA across all 50 US states plus Washington, DC.",
  applicationName: "AAMVA PDF417 Studio",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
