// The kill switches. Off unless set to exactly "true".

export type Switches = { dataEnabled: boolean; aiEnabled: boolean };

export function readSwitches(env: Record<string, string | undefined>): Switches {
  return { dataEnabled: env.DATA_ENABLED === "true", aiEnabled: env.AI_ENABLED === "true" };
}
