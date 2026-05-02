import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MD Diagrams",
  description: "Mermaid diagram editor with Pattern 8 architecture",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
