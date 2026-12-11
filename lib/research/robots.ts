// robots.txt as RFC 9309 says (https://www.rfc-editor.org/rfc/rfc9309.txt, read 2026-12-11): the groups that name us, joined, or
// else the groups of "*"; the longest rule that matches the path wins, allow when two are equally long; "*" stands for anything
// and "$" for the end. Pure.

type Rule = { allow: boolean; pattern: string };
export type Rules = readonly Rule[];

export function parseRobots(text: string, token: string): Rules {
  const own: Rule[] = [];
  const everyone: Rule[] = [];
  let named = false;
  let agents: string[] = [];
  let inRules = false;
  for (const line of text.split(/\r\n|\r|\n/)) {
    const [, key, value] = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i.exec(line.replace(/#.*/, "")) ?? [];
    if (!key) continue;
    const field = key.toLowerCase();
    if (field === "user-agent") {
      // Names that follow one another share the rules below them.
      if (inRules) agents = [];
      inRules = false;
      agents.push(value.toLowerCase());
      if (value.toLowerCase() === token.toLowerCase()) named = true;
    } else if (field === "allow" || field === "disallow") {
      inRules = true;
      if (!value) continue; // "Disallow:" with nothing forbids nothing
      const rule = { allow: field === "allow", pattern: value };
      if (agents.includes(token.toLowerCase())) own.push(rule);
      if (agents.includes("*")) everyone.push(rule);
    }
  }
  return named ? own : everyone;
}

/** Whether a pattern matches the start of a path. By hand, in time proportional to both: a pattern of many "*" cannot stall us. */
function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const pieces = (anchored ? pattern.slice(0, -1) : pattern).split("*");
  if (!path.startsWith(pieces[0])) return false;
  let at = pieces[0].length;
  if (pieces.length === 1) return !anchored || at === path.length;
  for (const piece of pieces.slice(1, -1)) {
    const found = path.indexOf(piece, at);
    if (found < 0) return false;
    at = found + piece.length;
  }
  const last = pieces.at(-1)!;
  if (anchored) return path.length - last.length >= at && path.endsWith(last);
  return path.indexOf(last, at) >= 0;
}

/** `path`: the path and query of a page, "/careers?x=1". */
export function allows(rules: Rules, path: string): boolean {
  let best: Rule | null = null;
  for (const rule of rules) {
    if (!matches(rule.pattern, path)) continue;
    if (!best || rule.pattern.length > best.pattern.length || (rule.pattern.length === best.pattern.length && rule.allow)) best = rule;
  }
  return best?.allow ?? true;
}
