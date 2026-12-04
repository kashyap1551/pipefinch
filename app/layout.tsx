import type { Metadata } from "next";
import { Footer } from "./Footer";
import "./globals.css";
import { SessionProvider } from "./session";
import { UI } from "./wording";

export const metadata: Metadata = {
  title: UI.title,
  description: UI.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <SessionProvider>{children}</SessionProvider>
        <Footer />
      </body>
    </html>
  );
}
