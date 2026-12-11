/**
 * Hask Forge services (owner: craftdata). Not ShopDef stock: these take the player's materials and time, like tool
 * upgrades. The shop system shows them on the forge's "Commission" tab while Hale is at the counter.
 * - Tool upgrades: TOOL_UPGRADES in src/content/items/tools.ts (depthsdata) — 5 bars + chimes, 2 days.
 * - Stone eggs: cracked for 25 chimes each with GEODE_TABLES (src/content/items/depths_minerals.ts).
 * - Commissions below: the depths agent's 'obtain.forge' gear. Ready after `days` (collect at the counter).
 */
export interface ForgeCommission {
  item: string;
  materials: { id: string; qty: number }[];
  chimes: number;
  days: number;
  /** Shared flag required before Hale will take the job. */
  flag?: string;
}

export const FORGE_COMMISSIONS: ForgeCommission[] = [
  { item: 'hat_moonsteel_helm', materials: [{ id: 'moonsteel_bar', qty: 3 }, { id: 'vein_core', qty: 1 }], chimes: 4000, days: 2, flag: 'lantern.stone' },
  { item: 'boots_moonsteel', materials: [{ id: 'moonsteel_bar', qty: 2 }, { id: 'vein_core', qty: 1 }], chimes: 3500, days: 2, flag: 'lantern.stone' },
  { item: 'moonsteel_longblade', materials: [{ id: 'moonsteel_bar', qty: 3 }, { id: 'dreamstone', qty: 1 }], chimes: 6000, days: 3, flag: 'lantern.stone' },
];

export const GEODE_CRACK_PRICE = 25;
