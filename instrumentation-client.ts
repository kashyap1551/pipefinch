import { config } from "zod";

// PF-106: zod tries `new Function` once to see whether it may build faster checkers. The content policy forbids that (next.config.ts),
// the try is caught, but Firefox writes it in the console anyway. Told not to try, zod checks the plain way (its own `jitless`
// setting, node_modules/zod/v4/core/util.js). This file runs before the app's code in the browser
// (node_modules/next/dist/docs/app/api-reference/file-conventions/instrumentation-client.md).
config({ jitless: true });
