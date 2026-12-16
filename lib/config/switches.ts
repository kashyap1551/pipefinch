// The kill switches. Off unless set to exactly "true".

export type Switches = {
  dataEnabled: boolean;
  aiEnabled: boolean;
  /** Whether a user's own provider key is accepted. It needs data to be on as well. */
  ownKeysEnabled: boolean;
};

/**
 * PF-88: the meaning check of the research (a second model judges whether a quote supports its sentence). Off unless the setting is
 * exactly "true", like the switches above, and read apart from them so that nothing else changes. Needs AI and data on as well.
 */
export const meaningCheckOn = (env: Record<string, string | undefined>): boolean => env.MEANING_CHECK_ENABLED === "true";

export function readSwitches(env: Record<string, string | undefined>): Switches {
  return { dataEnabled: env.DATA_ENABLED === "true", aiEnabled: env.AI_ENABLED === "true", ownKeysEnabled: env.OWN_KEYS_ENABLED === "true" };
}
