import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CatalogFusion",
  description: "Consolidate supplier PDF catalogs into a master product catalog."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans text-ink antialiased dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
