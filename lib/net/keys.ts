/** A key is one run of printable characters. Anything else is refused before it reaches a request. */
export const looksLikeKey = (key: string) => /^[\x21-\x7e]{1,200}$/.test(key);
