// `--only <id>` of the eval commands: one item instead of all of them.

type Only<T> = { ok: true; one: T | null } | { ok: false; message: string };

export function onlyOf<T>(argv: readonly string[], items: readonly T[], idOf: (item: T) => string): Only<T> {
  const at = argv.indexOf("--only");
  if (at === -1) return { ok: true, one: null };
  const one = items.find((item) => idOf(item) === argv[at + 1]);
  // Never "all of them" by mistake: a real run would then send far more than was asked for.
  return one ? { ok: true, one } : { ok: false, message: `--only needs one of: ${items.map(idOf).join(", ")}.` };
}
