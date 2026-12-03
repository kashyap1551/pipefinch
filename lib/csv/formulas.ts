// Spreadsheets run a cell that starts with = + - @, a tab or a carriage return as a formula. An apostrophe in front keeps it text.
// The same is done after a semicolon, tab or line break inside a cell: German Excel splits a comma file at semicolons, and what
// follows would start a new cell. Both steps are exactly reversible.

const DANGER = /(?<=^|[;\t\r\n])(?='*[=+\-@\t\r])/g;
const GUARD = /(?<=^|[;\t\r\n])'(?='*[=+\-@\t\r])/g;

export const neutralizeFormulas = (cell: string) => cell.replace(DANGER, "'");

export const restoreFormulas = (cell: string) => cell.replace(GUARD, "");
