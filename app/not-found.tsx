import type { Metadata } from "next";
import Link from "next/link";
import { TopBar } from "./TopBar";
import { UI } from "./wording";

// An address that matches no page: shown inside the app's own frame (sidebar, top bar, theme) instead of the default page.
// (node_modules/next/dist/docs/app/api-reference/file-conventions/not-found.md)

export const metadata: Metadata = { title: UI.notFoundTitle };

export default function NotFound() {
  return (
    <>
      <TopBar title={UI.notFoundHeading} />
      <main className="page">
        <section aria-labelledby="not-found-heading" className="card">
          <h2 id="not-found-heading" className="card-heading">
            {UI.notFoundHeading}
          </h2>
          <p className="mt-1">{UI.notFoundText}</p>
          <p className="mt-3 flex flex-wrap gap-2">
            <Link href="/start" className="btn-primary">
              {UI.navFind}
            </Link>
            <Link href="/" className="btn">
              {UI.notFoundHome}
            </Link>
          </p>
        </section>
      </main>
    </>
  );
}
