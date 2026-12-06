import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { readSwitches } from "@/lib/config/switches";
import { THEME_SCRIPT } from "@/lib/theme";
import { FlagsProvider } from "./flags";
import { Footer } from "./Footer";
import "./globals.css";
import { SessionProvider } from "./session";
import { Shell } from "./Shell";
import { UI } from "./wording";

export const metadata: Metadata = {
  title: UI.title,
  description: UI.description,
};

// Inter is downloaded when the site is built and served by the site itself: a visitor's browser asks no other host for it
// (node_modules/next/dist/docs/app/getting-started/fonts.md).
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

// The head script sets a saved light or dark choice before the first paint (node_modules/next/dist/docs/app/guides/
// preventing-flash-before-hydration.md). It changes <html> before React reads it, hence suppressHydrationWarning there.
// The "Demo data" badge says what the data switch was where this was rendered: for a page made at build time, at build time.
export default function RootLayout({ children }: LayoutProps<"/">) {
  const switches = readSwitches(process.env);
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <FlagsProvider aiOn={switches.aiEnabled}>
          <SessionProvider>
            <Shell footer={<Footer />} demo={!switches.dataEnabled}>
              {children}
            </Shell>
          </SessionProvider>
        </FlagsProvider>
      </body>
    </html>
  );
}
