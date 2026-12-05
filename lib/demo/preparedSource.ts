import file from "@/lib/demo/preparedDrafts.json";
import { readPrepared } from "./prepared";

// The prepared drafts a build shows: those of the owner's run, read when the leads page is built. The browser tests' build, and no
// other, puts two hand-written drafts in the file's place (next.config.ts; the import above is the name it replaces).

export const PREPARED_DRAFTS = readPrepared(file);
