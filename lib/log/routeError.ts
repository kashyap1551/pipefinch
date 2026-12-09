import type { CallRoute } from "./call";

// PF-61: the line about a route that failed for a reason of our own. Server only. It says which route, what kind of error and the
// file and line it came from. It NEVER holds the error's words: they could repeat a key, a person's name or a description.

export function logRouteError(route: CallRoute, error: unknown): void {
  const failed = error instanceof Error ? error : null;
  const name = failed && /^\w{1,60}$/.test(failed.name) ? failed.name : null;
  // The first frame of the stack, read after the message, so that no word of the message can pass for a place.
  const stack = failed?.stack ?? "";
  const frames = failed ? stack.slice(stack.indexOf(failed.message) + failed.message.length) : "";
  const at = /^\s+at .*?([\w.-]+:\d+):\d+\)?$/m.exec(frames)?.[1] ?? null;
  console.error(JSON.stringify({ event: "route_error", route, name, at }));
}
