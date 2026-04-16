import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Color Palette App",
  description: "Build, generate, and extract color palettes",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
