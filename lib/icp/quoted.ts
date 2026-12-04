import type { Buyer } from "./types";
import { NOT_ENOUGH, type Quoted } from "./proposal";

// Short forms for a profile written by hand (the demo examples, the eval's test businesses). Pure.

export const from = <T>(evidence: string, ...values: T[]): Quoted<T> => ({ values, evidence });
export const unstated = <T>(): Quoted<T> => ({ values: [], evidence: NOT_ENOUGH });
export const buyers = (evidence: string, levels: Buyer["levels"], ...roles: Buyer["role"][]) => from<Buyer>(evidence, ...roles.map((role) => ({ role, levels })));
