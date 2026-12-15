"use client"; // An error boundary must be a Client Component.

import { TopBar } from "./TopBar";
import { UI } from "./wording";

// PF-79: a page that breaks says so in plain words, inside the app's own frame, and offers one thing to do
// (node_modules/next/dist/docs/app/api-reference/file-conventions/error.md). The error itself is not shown: it could hold
// what a visitor typed. A client component cannot export metadata, so the title is a <title> element.

export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <title>{UI.crashTitle}</title>
      <TopBar title={UI.crashHeading} />
      <main className="page">
        <section role="alert" aria-labelledby="crash-heading" className="card">
          <h2 id="crash-heading" className="card-heading">
            {UI.crashHeading}
          </h2>
          <p className="mt-1">{UI.crashText}</p>
          <p className="mt-3">
            <button type="button" className="btn-primary" onClick={() => retry()}>
              {UI.crashRetry}
            </button>
          </p>
        </section>
      </main>
    </>
  );
}
