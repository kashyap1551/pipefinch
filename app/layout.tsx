import type { Metadata } from "next";
import { THEME_SCRIPT } from "@/lib/theme";
import { Footer } from "./Footer";
import "./globals.css";
import { SessionProvider } from "./session";
import { TopBar } from "./TopBar";
import { UI } from "./wording";

export const metadata: Metadata = {
  title: UI.title,
  description: UI.description,
};

// The head script sets a saved light or dark choice before the first paint (node_modules/next/dist/docs/app/guides/
// preventing-flash-before-hydration.md). It changes <html> before React reads it, hence suppressHydrationWarning there.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <SessionProvider>
          <TopBar />
          {children}
        </SessionProvider>
        <Footer />
      </body>
    </html>
  );
}
