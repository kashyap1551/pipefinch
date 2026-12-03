// The kill switches. Off unless set to exactly "true".

export type Switches = {
  dataEnabled: boolean;
  aiEnabled: boolean;
  /** Whether a user's own provider key is accepted. It needs data to be on as well. */
  ownKeysEnabled: boolean;
};

export function readSwitches(env: Record<string, string | undefined>): Switches {
  return { dataEnabled: env.DATA_ENABLED === "true", aiEnabled: env.AI_ENABLED === "true", ownKeysEnabled: env.OWN_KEYS_ENABLED === "true" };
}
