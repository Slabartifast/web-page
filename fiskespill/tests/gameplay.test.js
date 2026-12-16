const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const context = vm.createContext({ window: {}, console, Math, Date });
for (const file of ["gameState", "spriteData", "fishData", "maps", "shop", "player", "fishBehavior","fishing", "restaurant"]) {
  vm.runInContext(fs.readFileSync(`src/${file}.js`, "utf8"), context, { filename: file });
}
const App = context.window.FjordFritert;
const state = App.createInitialState();
state.phase = "day";
const map = App.getMapById(state.currentMapId);
assert.equal(App.getBagCapacity(state), 3);
state.player.x = map.spawn.x;
state.player.y = map.spawn.y;
const shortCast = App.getCastContext(state, map, 1);
state.equipment.rodLevel = 3;
const improvedCast = App.getCastContext(state, map, 1);
assert.ok(improvedCast.waterDepth > shortCast.waterDepth, "Bedre stang må nå dypere vann");
state.equipment.rodLevel = 1;

const lureState = App.createInitialState();
lureState.phase = "day";
lureState.activeBaitId = "sluk";
lureState.player.x = map.spawn.x;
lureState.player.y = map.spawn.y;
lureState.fishing.mode = "waiting";
lureState.fishing.castPoint = { x: 390, y: map.spawn.y };
lureState.fishing.waterDepth = 75;
const startDistance = Math.abs(lureState.fishing.castPoint.x - lureState.player.x);
App.handleFishingInput(lureState, map, { interactPressed: true });
App.handleFishingInput(lureState, map, { interactReleased: true });
assert.ok(Math.abs(lureState.fishing.castPoint.x - lureState.player.x) < startDistance,
  "Sveiving med sluk må trekke agnet inn");

const castState = App.createInitialState();
castState.phase = "day";
castState.player.x = map.spawn.x;
castState.player.y = map.spawn.y;
assert.equal(App.beginFishingCharge(castState, map), true);
App.updateFishing(castState, { interactHeld: true }, 0.35, map);
App.handleFishingInput(castState, map, { interactPressed: true });
assert.equal(castState.fishing.mode, "aiming");
App.updateFishing(castState, {}, 0.23, map);
castState.fishing.aim = 0.5;
App.handleFishingInput(castState, map, { interactPressed: true });
assert.equal(castState.fishing.mode, "casting");
App.updateFishing(castState, {}, 0.51, map);
assert.equal(castState.fishing.mode, "waiting");
for (let attempt = 0; attempt < 100 && castState.fishing.mode === "waiting"; attempt += 1) {
  App.updateFishing(castState, {}, castState.fishing.waitTime + 0.01, map);
}
assert.equal(castState.fishing.mode, "bite");

state.fishing.mode = "bite";
state.fishing.timer = 0.4;
state.fishing.biteWindow = 0.4;
App.updateFishing(state, {}, 0.2, map);
assert.equal(state.fishing.mode, "bite");
App.updateFishing(state, {}, 0.21, map);
assert.equal(state.fishing.mode, "idle", "Nappet må forsvinne når fristen går ut");

state.fishing.mode = "bite";
state.fishing.timer = 1;
state.fishing.biteWindow = 1;
App.handleFishingInput(state, map, { interactPressed: true });
assert.equal(state.fishing.mode, "hooking");
state.fishing.hookMarker = state.fishing.hookCenter;
App.handleFishingInput(state, map, { interactPressed: true });
assert.equal(state.fishing.mode, "reeling");
const hooked = state.fishing.hookedFishId;
state.fishing.fishSpeed = 0;
state.fishing.fishMoveTimer = 100;
state.fishing.fishPosition = state.fishing.marker;
for (let frame = 0; frame < 40; frame += 1) {
  App.updateFishing(state, { interactHeld: frame % 2 === 0 }, 0.05, map);
}
assert.ok(state.fishing.mode === "reeling" && state.fishing.progress < 1,
  "En fiskekamp skal ikke være ferdig etter to sekunder");
state.fishing.progress = 0.999;
state.fishing.marker = state.fishing.fishPosition;
App.updateFishing(state, { interactHeld: false }, 0.05, map);
assert.equal(state.pendingCatch.fishId, hooked, "Fangsten må være fisken som bet");
assert.equal(state.inventory.length, 0);
assert.equal(App.resolvePendingCatch(state, "keep"), true);
assert.equal(state.inventory.length, 1);

state.inventory[0].weightKg = 1.4;
const first = state.inventory[0];
state.inventory.push({ ...first, id: "two", weightKg: 1.3 });
state.pendingCatch = { ...first, id: "new", weightKg: 2.1 };
assert.equal(App.resolvePendingCatch(state, "keep"), false, "Full bag kan ikke overfylles");
assert.equal(App.resolvePendingCatch(state, "replace", "two"), false, "Et bytte må også holde seg innenfor kg-grensen");
state.pendingCatch = { ...first, id: "new", weightKg: 1.1 };
assert.equal(App.resolvePendingCatch(state, "replace", "two"), true);
assert.equal(state.inventory.length, 2);
assert.equal(state.inventory[1].id, "new");

state.money = 1000;
state.phase = "afterShop";
assert.equal(App.purchaseItem(state, "bag").ok, true);
assert.equal(App.getBagCapacity(state), 10);
const hydrated = App.hydrateState(JSON.parse(JSON.stringify(state)));
assert.equal(App.getBagCapacity(hydrated), 10);
assert.equal(App.getTankCapacity(state), 0);
assert.equal(App.purchaseItem(state, "tank").ok, true);
assert.equal(App.getTankCapacity(state), 5);
state.phase = "day";
assert.equal(App.endDay(state), true);
assert.equal(state.phase, "restaurant");
assert.equal(App.setRestaurantChoice(state, first.id, "tank"), true);
assert.equal(App.setRestaurantChoice(state, "new", "kaker"), true);
assert.equal(App.runRestaurantService(state), true);
assert.equal(state.phase, "evening");
assert.equal(App.updateEvening(state, 2), false);
assert.equal(App.updateEvening(state, 3), true);
assert.equal(state.phase, "summary");
assert.equal(state.fishTank.length, 1);
assert.equal(state.lastDaySummary.soldCount, 1);
assert.ok(state.lastDaySummary.avgReview >= 5);
assert.ok(state.lastDaySummary.revenue > 0);
assert.ok(state.lastDaySummary.reputationFactors.length >= 4);
assert.ok(Math.abs(state.lastDaySummary.reputationFactors.reduce((sum, factor) => sum + factor.value, 0) -
  state.lastDaySummary.reputationChange) < 0.001, "Rykteberegningen må stemme med endringen");
state.phase = "restaurant";
state.inventory = [];
assert.equal(App.setRestaurantChoice(state, first.id, "stekt"), true);
assert.equal(App.runRestaurantService(state), true);
App.updateEvening(state, 5);
assert.equal(state.fishTank.length, 0, "Fisk fra tanken kan serveres senere");
const recipeState = App.createInitialState();
recipeState.phase = "restaurant";
recipeState.reputation = 20;
recipeState.customerMix = ["lokale", "familier", "turister"];
recipeState.inventory = [{ ...first, id: "recipe", quality: 20, taste: 45, weightKg: 1 }];
recipeState.restaurantPlan = { recipe: "stekt" };
App.runRestaurantService(recipeState);
const lowStekt = recipeState.lastDaySummary.avgFood;
const turnedAway = recipeState.lastDaySummary.turnedAway;
assert.equal(turnedAway, 1, "Sitteplasser skal begrense kvelden");
const cakeState = App.createInitialState();
cakeState.phase = "restaurant";
cakeState.reputation = 20;
cakeState.customerMix = ["lokale", "familier", "turister"];
cakeState.inventory = [{ ...first, id: "recipe", quality: 20, taste: 45, weightKg: 1 }];
cakeState.restaurantPlan = { recipe: "kaker" };
App.runRestaurantService(cakeState);
assert.ok(cakeState.lastDaySummary.avgFood > lowStekt, "Fiskekaker skal løfte enkel fisk");
assert.ok(cakeState.lastDaySummary.reputationFactors.some((factor) => factor.value < 0),
  "Mangel på plasser skal koste rykte");
const largeFish = App.createInitialState();
largeFish.phase = "restaurant";
largeFish.customerMix = ["matnerder", "lokale", "familier", "turister", "lokale"];
largeFish.equipment.chairsLevel = 2;
largeFish.inventory = [{ ...first, id: "big", weightKg: 5, quality: 80, taste: 70 }];
App.runRestaurantService(largeFish);
assert.equal(largeFish.lastDaySummary.served, 5, "Én stor fisk skal gi flere porsjoner");
assert.equal(largeFish.lastDaySummary.withoutFood, 0);
assert.equal(largeFish.lastDaySummary.tableRevenue + largeFish.lastDaySummary.wholesaleRevenue,
  largeFish.lastDaySummary.revenue, "Inntektsoppstillingen må stemme");
assert.equal(largeFish.lastDaySummary.incomeItems.reduce((sum, item) => sum + item.amount, 0),
  largeFish.lastDaySummary.revenue, "Hver inntektspost må summere til totalen");
assert.equal(largeFish.lastDaySummary.wholesaleRate, 0.1);
const lockedRod = App.createInitialState();
lockedRod.money = 10000;
assert.match(App.purchaseItem(lockedRod, "rod").message, /nivå 2/);
const broke = App.createInitialState();
broke.money = 0;
assert.match(App.purchaseItem(broke, "bag").message, /300 kr/);
const freeTank = App.createInitialState();
freeTank.devFreeUpgrades = true;
freeTank.money = 0;
assert.equal(App.purchaseItem(freeTank, "tank").ok, true);
assert.equal(App.getTankCapacity(freeTank), 5);
freeTank.equipment.tankLevel = 3;
assert.equal(App.TANKS.find((item) => item.level === freeTank.equipment.tankLevel + 1), undefined,
  "Maks tank skal ikke vise starttanken som neste kjøp");
assert.equal(App.purchaseItem(freeTank, "tank").ok, false);
assert.equal(App.purchaseItem(freeTank, "wholesale").ok, true);
assert.equal(freeTank.equipment.wholesaleLevel, 1);
assert.equal(App.purchaseItem(freeTank, "boat").ok, true);
assert.equal(App.purchaseItem(freeTank, "boat").ok, true);
assert.equal(App.purchaseItem(freeTank, "boat").ok, true);
assert.ok(App.getBoatData(3).speedBonus > App.getBoatData(2).speedBonus);
freeTank.equipment.bagLevel = 5;
assert.ok(App.getBagCapacity(freeTank) >= 500, "Fullt oppgradert båt og bag må romme storfisk");
for (let i = 0; i < 20; i += 1) {
  const reputationEight = App.createInitialState();
  reputationEight.phase = "day";
  reputationEight.reputation = 8;
  App.endDay(reputationEight);
  assert.ok(reputationEight.customerMix.length >= 8 && reputationEight.customerMix.length <= 12);
}
for (const destination of App.MAPS) {
  const traveler = App.createInitialState();
  traveler.phase = "mapSelect";
  traveler.unlockedMapIds.push(destination.id);
  assert.equal(App.changeMap(traveler, destination.id), true);
  assert.equal(App.canOccupyPoint(destination, traveler, traveler.player.x, traveler.player.y), true,
    `${destination.name}: startpunktet må være gyldig`);
  assert.equal(App.getCastContext(traveler, destination, 0.7).ok, true,
    `${destination.name}: første kast må nå vann`);
  assert.ok(destination.fishPool.every(({ fishId }) => App.getFishById(fishId)),
    `${destination.name}: alle arter må finnes`);
}
assert.equal(App.MAPS.find((map) => map.id === "skogstjern").fishPool.some((entry) => entry.fishId === "laue"), true);
assert.match(App.getFishSprite("abbor"), /^data:image\/png;base64,/);
assert.match(App.getFishSprite("orret"), /^data:image\/svg\+xml,/);
for (let i = 0; i < 30; i += 1) {
  const newcomer = App.createInitialState();
  newcomer.phase = "day";
  App.endDay(newcomer);
  assert.ok(newcomer.customerMix.length >= 1 && newcomer.customerMix.length <= 3,
    "Rykte 0 skal gi 1–3 kunder");
  const known = App.createInitialState();
  known.phase = "day";
  known.reputation = 48;
  App.endDay(known);
  assert.ok(known.customerMix.length >= 43 && known.customerMix.length <= 55,
    "Kundetallet skal vokse gradvis med ryktet");
  const famous = App.createInitialState();
  famous.phase = "day";
  famous.reputation = 100;
  App.endDay(famous);
  assert.ok(famous.customerMix.length >= 89 && famous.customerMix.length <= 111,
    "Rykte 100 skal gi rundt 100 gjester med variasjon");
}
const dev = App.createInitialState();
dev.devFreeUpgrades = true;
dev.money = 0;
assert.equal(App.purchaseItem(dev, "rod").ok, true);
assert.equal(dev.money, 0);
assert.equal(App.spendSkillPoint(dev, "social").ok, true);
assert.equal(dev.skillPoints, 0);
dev.stats.totalCaught = 1;
App.syncAchievements(dev);
assert.ok(dev.achievements.some((entry) => entry.id === "first_catch"));
console.log("Gameplay checks passed");
