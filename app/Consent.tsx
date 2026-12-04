import Link from "next/link";
import { UI } from "./wording";

// The one short line by a button that sends data. The whole of it is on the privacy page.

export function Consent({ id, children }: { id?: string; children: string }) {
  return (
    <p id={id} className="consent">
      {children} <Link href="/privacy">{UI.whatSent}</Link>
    </p>
  );
}
