// The words after `npm run demo:drafts --` (PF-42). An unknown word stops the command before anything is asked: a mistyped
// `--redo` must not turn into a plain run that asks for other drafts.

export type DemoDraftsArgs = { ok: true; mode: "run"; redoAll: boolean; dry: boolean; redoRefused?: true } | { ok: true; mode: "review" } | { ok: false; message: string };

const KNOWN = ["--redo-all", "--redo-refused", "--dry", "--review-file"];

export function parseDemoDraftsArgs(args: readonly string[]): DemoDraftsArgs {
  const unknown = args.find((arg) => !KNOWN.includes(arg));
  if (unknown) return { ok: false, message: `Unknown option "${unknown}". Nothing was asked. Options: ${KNOWN.join(", ")}.` };
  if (args.includes("--review-file")) {
    return args.length === 1 ? { ok: true, mode: "review" } : { ok: false, message: "--review-file stands alone: it reads the files and asks for nothing. Nothing was asked." };
  }
  if (args.includes("--redo-all") && args.includes("--redo-refused")) {
    return { ok: false, message: "--redo-all and --redo-refused cannot be used together: the first asks for every draft, the second only for those today's checks refuse. Nothing was asked." };
  }
  // PF-43: --redo-refused asks once more, and only, for the drafts of the file that today's checks refuse.
  return { ok: true, mode: "run", redoAll: args.includes("--redo-all"), dry: args.includes("--dry"), ...(args.includes("--redo-refused") ? { redoRefused: true as const } : {}) };
}
