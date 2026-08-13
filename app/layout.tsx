import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "whereis — natural-language map search",
  description:
    "Search OpenStreetMap in plain language. Type what you're looking for and see it on the map.",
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
