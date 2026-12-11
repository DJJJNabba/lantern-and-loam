/** Events added by the world model (declaration merging on GameEvents). */
export {};

declare module '@/core/events' {
  interface GameEvents {
    /**
     * A map instance was created on this client: first request, lazy restore from a save (`fromSave`), or a
     * multiplayer snapshot. Systems that keep per-map caches or spawn things into maps listen here.
     */
    'map:loaded': { mapId: string; fromSave: boolean };
    /** (authority) A map instance was unloaded (template floors, idle maps); its delta restores on the next request. */
    'map:unloaded': { mapId: string };
  }
}
