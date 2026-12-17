import { CONTACT_EMAIL } from "./wording";

// PF-101: a sentence in which the owner's address (where an access code is to be had) is a mail link. Any other text is shown as it is. The link stands inside a sentence, so it is a plain inline link (the 40 by 40 rule is for links on a line of their own).

export function Linked({ text }: { text: string }) {
  const [before, after] = text.split(CONTACT_EMAIL);
  if (after === undefined) return text;
  return (
    <>
      {before}
      <a href={`mailto:${CONTACT_EMAIL}`} className="link">
        {CONTACT_EMAIL}
      </a>
      {after}
    </>
  );
}
