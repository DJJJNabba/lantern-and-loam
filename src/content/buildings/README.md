# content/buildings — farm buildings

Owner: farmdata. `farm.ts`: coop/big coop, barn/big barn, silkhouse, hive stand, koi pond, tea shed, storage shed,
well, farmhouse + 3 upgrades (kitchen, cellar, second room), glasshouse. Costs/capacities: economy.md §8.

- `interior` ids (`int.coop`, `int.barn`, `int.tea_shed`, `int.farmhouse`, `int.farmhouse_2..4`, `int.glasshouse` …)
  are templates the map agent should provide.
- `when.flag` uses `lantern.leaf`, `lantern.herd`, `lantern.loam` — rename here if the rites system chooses other ids.
- The well counts as a flume water source; the glasshouse is free once the Loam lantern is relit.
