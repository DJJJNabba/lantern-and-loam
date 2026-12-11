# content/animals — farm animals

Owner: farmdata. `livestock.ts`: 8 AnimalDefs (hen, duck, angora_rabbit, goat, shaggy_cow, bee_colony, silk_moth,
koi). Products, deluxe products and feed live in `items/farm_animal.ts`. Paybacks: `docs/design/economy.md` §6.

Rules for the ranching system: deluxe chance = affection fraction × 0.5; grazers eat no feed on fair days outside;
bee colonies eat `bee_syrup` only in winter (and do not produce then). Homes map to buildings in
`buildings/farm.ts` by `kind` (coop, barn, hive, silkhouse, pond).
