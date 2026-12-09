// What a markdown file points at, so that a test can check that each target is in the repository (PF-62, PF-63).

/** Both kinds of reference, with the words of a picture; `![alt](path)` first so that its `](path)` is not read as a link. */
export function referencesIn(markdown: string) {
  const pictures = [...markdown.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map(([, alt, path]) => ({ alt, path }));
  const withoutPictures = markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  const links = [...withoutPictures.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)].map(([, path]) => path);
  return { pictures, links };
}

/** A path inside the repository, not a web address, a mail link or an anchor. */
export const isRepositoryPath = (target: string) => !/^([a-z][a-z0-9+.-]*:|#)/i.test(target);

/** The path without its anchor, and with its percent-codes read. */
export const pathOf = (target: string) => decodeURIComponent(target.split("#")[0]);
