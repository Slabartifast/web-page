(function () {
  const App = (window.FjordFritert = window.FjordFritert || {});

  App.RODS = [
    {
      level: 1,
      name: "Bambusstang",
      cost: 0,
      rareBonus: 0,
      easeBonus: 0,
      sizeBonus: 0.02,
      note: "Lager mer nostalgi enn rekkevidde, men den duger.",
    },
    {
      level: 2,
      name: "Enkel teleskopstang",
      cost: 280,
      rareBonus: 0.06,
      easeBonus: 0.05,
      sizeBonus: 0.05,
      note: "Kaster lenger og får deg til å se ut som du mener alvor.",
    },
    {
      level: 3,
      name: "Solid haspelstang",
      cost: 980,
      rareBonus: 0.12,
      easeBonus: 0.1,
      sizeBonus: 0.1,
      note: "Mindre kvist, mer fisk. Ren hverdagsluksus.",
    },
    {
      level: 4,
      name: "Proff kyststang",
      cost: 2900,
      rareBonus: 0.18,
      easeBonus: 0.16,
      sizeBonus: 0.16,
      note: "Får fjorden til å føle seg sett og lommeboka til å skjelve litt.",
    },
    {
      level: 5,
      name: "Dypvannsstang",
      cost: 7800,
      rareBonus: 0.24,
      easeBonus: 0.22,
      sizeBonus: 0.22,
      note: "Når kastet ditt får egen postadresse ute på havet.",
    },
  ];

  App.REELS = [
    { level: 1, name: "Enkel snelle", cost: 0, controlBonus: 0, note: "Den durer, den virker, og den klager ikke." },
    { level: 2, name: "Bedre snelle", cost: 240, controlBonus: 0.07, note: "Litt glattere gange, litt mindre banning." },
    { level: 3, name: "Presisjonssnelle", cost: 820, controlBonus: 0.14, note: "Lar deg late som alt var planlagt." },
    { level: 4, name: "Havsnelle", cost: 3000, controlBonus: 0.22, note: "Bygd for tyngre tak og roligere skuldre." },
  ];

  App.LINES = [
    { level: 1, name: "Tynt snøre", cost: 0, heavyBonus: 0.02, note: "Billig og modig. Noen ganger litt for modig." },
    { level: 2, name: "Sterkere snøre", cost: 210, heavyBonus: 0.08, note: "Tåler mer før dramatikken starter." },
    { level: 3, name: "Flettet snøre", cost: 820, heavyBonus: 0.14, note: "Skikkelig arbeidsjern med færre overraskelser." },
    { level: 4, name: "Havsnøre", cost: 2600, heavyBonus: 0.22, note: "Til fisk som tror de driver treningssenter." },
  ];

  App.BOATS = [
    { level: 0, name: "Ingen båt", cost: 0, rareBonus: 0, speedBonus: 0, cargoBonus: 0, note: "To bein og en drøm." },
    { level: 1, name: "Liten robåt", cost: 2500, rareBonus: 0.12, speedBonus: 0, cargoBonus: 30, note: "Sakte, men med 30 kg lasteplass." },
    { level: 2, name: "Påhengsmotor", cost: 8200, rareBonus: 0.22, speedBonus: 52, cargoBonus: 100, note: "Raskere og 100 kg lasteplass." },
    { level: 3, name: "Havkutter", cost: 28000, rareBonus: 0.38, speedBonus: 100, cargoBonus: 300, note: "Stor båt med 300 kg lasteplass." },
  ];

  App.getBoatSpeed = level => 42 + (App.getBoatData(level).speedBonus || 0);

  App.BAGS = [
    { level: 1, name: "Liten fiskebag", cost: 0, capacity: 3, note: "Plass til 3 kg fisk." },
    { level: 2, name: "Romslig fiskebag", cost: 300, capacity: 10, note: "Plass til 10 kg fisk." },
    { level: 3, name: "Stor fiskebag", cost: 1100, capacity: 30, note: "Plass til 30 kg fisk." },
    { level: 4, name: "Kjølekasse", cost: 3200, capacity: 80, note: "Plass til 80 kg fisk." },
    { level: 5, name: "Stor kjølekasse", cost: 9800, capacity: 200, note: "Plass til 200 kg fisk." },
  ];
  App.TANKS = [
    { level: 0, name: "Ingen fisketank", cost: 0, capacity: 0, note: "Kjøp en tank for å spare fisk." },
    { level: 1, name: "Liten fisketank", cost: 320, capacity: 5, note: "Lagrer 5 kg levende fisk til senere kvelder." },
    { level: 2, name: "Større fisketank", cost: 850, capacity: 12, note: "Lagrer 12 kg levende fisk." },
    { level: 3, name: "Fjordbasseng", cost: 3000, capacity: 25, note: "Lagrer 25 kg levende fisk." },
  ];
  App.KITCHENS = [
    { level: 0, name: "Enkelt kjøkken", cost: 0, bonus: 0, note: "Grunnutstyr." },
    { level: 1, name: "God stekeplass", cost: 500, bonus: 6, note: "+6 matpoeng." },
    { level: 2, name: "Fagkjøkken", cost: 2100, bonus: 13, note: "+13 matpoeng og fin filet." },
    { level: 3, name: "Mesterkjøkken", cost: 6400, bonus: 22, note: "+22 matpoeng og fiskesuppe." },
  ];
  App.CHAIRS = [
    { level: 0, name: "Ingen ekstra stoler", cost: 0, seats: 0, note: "Grunnkapasitet." },
    { level: 1, name: "Flere bord", cost: 320, seats: 2, note: "4 sitteplasser totalt." },
    { level: 2, name: "Utvidet sal", cost: 850, seats: 6, note: "8 sitteplasser totalt." },
    { level: 3, name: "Stor sal", cost: 4200, seats: 18, note: "20 sitteplasser totalt." },
    { level: 4, name: "Festsal", cost: 17000, seats: 48, note: "50 sitteplasser totalt." },
    { level: 5, name: "Festivalservering", cost: 48000, seats: 98, note: "100 sitteplasser totalt." },
  ];
  App.COMFORTS = [
    { level: 0, name: "Enkel innredning", cost: 0, bonus: 0, spendBonus: 0, note: "Nøkternt og rent." },
    { level: 1, name: "Varme benker", cost: 360, bonus: 3, spendBonus: .09, note: "Trivelige bord og fornøyde gjester." },
    { level: 2, name: "Trivelig sal", cost: 1450, bonus: 7, spendBonus: .18, note: "Gjestene unner seg litt ekstra." },
    { level: 3, name: "Fjordutsikt", cost: 4300, bonus: 12, spendBonus: .30, note: "En middag folk vil bli sittende ved." },
  ];
  App.SERVICE_UPGRADES = [
    { level: 0, name: "Enmannsdrift", cost: 0, bonus: 0, spendBonus: 0, queueCare: 0, note: "Du gjør alt selv." },
    { level: 1, name: "Raskere servering", cost: 450, bonus: 4, spendBonus: .12, queueCare: .15, note: "Bedre mersalg og en hyggelig beskjed når det er fullt." },
    { level: 2, name: "God flyt", cost: 2700, bonus: 9, spendBonus: .28, queueCare: .30, note: "Effektiv drift og bedre omsorg for køen." },
  ];
  App.WHOLESALE = [
    { level: 0, name: "Tilfeldig grossist", cost: 0, rate: 0.1, note: "10 % av råvareverdien." },
    { level: 1, name: "Fast avtale", cost: 520, rate: 0.25, note: "25 % av råvareverdien." },
    { level: 2, name: "Bygrossist", cost: 2000, rate: 0.45, note: "45 % av råvareverdien." },
    { level: 3, name: "Kystmarked", cost: 6000, rate: 0.65, note: "65 % av råvareverdien." },
    { level: 4, name: "Eksportavtale", cost: 14000, rate: 0.8, note: "80 % av råvareverdien." },
  ];

  App.RESTAURANT_UPGRADES = [
    { level: 1, name: "Enkelt lokale", cost: 0, saleMultiplier: 1, ambienceBonus: 0, note: "Et nøkternt sted ved vannet." },
    { level: 2, name: "Nymalt lokale", cost: 420, saleMultiplier: 1.08, ambienceBonus: 2, note: "Litt finere omgivelser." },
    { level: 3, name: "Maritim stil", cost: 1500, saleMultiplier: 1.18, ambienceBonus: 4, note: "Gjestene legger merke til detaljene." },
    { level: 4, name: "Fjordrestaurant", cost: 4100, saleMultiplier: 1.32, ambienceBonus: 7, note: "Et lokale med særpreg." },
    { level: 5, name: "Kystperle", cost: 9800, saleMultiplier: 1.5, ambienceBonus: 10, note: "Et sted folk forteller om." },
  ];

  App.BAITS = {
    mark: {
      id: "mark",
      name: "Markebøtte",
      cost: 90,
      description: "Litt oftere napp og +3 råvarepoeng mot mais. God i ferskvann, svak i sjøen.",
      bonusSpecies: ["laue", "mort", "abbor", "orret", "harr", "roye"],
    },
    mais: {
      id: "mais",
      name: "Mais",
      cost: 0,
      description: "Enkelt startagn. Mest småfisk, lav råvarekvalitet og litt lengre ventetid.",
      bonusSpecies: ["laue", "mort", "abbor"],
    },
    sluk: {
      id: "sluk",
      name: "Norskesilden",
      cost: 210,
      description: "Sjøsluk. Sveiv langs kysten etter torsk, sei og makrell.",
      bonusSpecies: ["torsk", "makrell", "sei", "lyr"],
    },
    spinner: {
      id: "spinner",
      name: "Spinner",
      cost: 260,
      description: "Ferskvannssluk. Ørret, røye og gjedde liker glimt og fart.",
      bonusSpecies: ["orret", "harr", "gjedde", "roye"],
    },
    reke: {
      id: "reke",
      name: "Reke",
      cost: 380,
      description: "Bryggenes diplomat. Får saltvannsfisk til å senke garden.",
      bonusSpecies: ["torsk", "steinbit", "uer"],
    },
    sild: {
      id: "sild",
      name: "Sild",
      cost: 520,
      description: "Lukter penger, fjord og en anelse overmot.",
      bonusSpecies: ["sei", "torsk", "lyr", "steinbit", "breiflabb", "kveite"],
    },
    pilk: {
      id: "pilk",
      name: "Pilk",
      cost: 880,
      description: "Tung, direkte og fullstendig uinteressert i småprat.",
      bonusSpecies: ["brosme", "lange", "uer", "breiflabb", "kveite"],
    },
  };

  App.getRodData = function getRodData(level) {
    return App.RODS.find((item) => item.level === level) || null;
  };

  App.getReelData = function getReelData(level) {
    return App.REELS.find((item) => item.level === level) || null;
  };

  App.getLineData = function getLineData(level) {
    return App.LINES.find((item) => item.level === level) || null;
  };

  App.getBoatData = function getBoatData(level) {
    return App.BOATS.find((item) => item.level === level) || null;
  };

  App.getBagData = function getBagData(level) {
    return App.BAGS.find((item) => item.level === level) || App.BAGS[0];
  };
  App.getTankData = function getTankData(level) {
    return App.TANKS.find((item) => item.level === level) || App.TANKS[0];
  };
  App.getTankCapacity = function getTankCapacity(state) {
    return App.getTankData(state.equipment.tankLevel).capacity;
  };
  App.getTankWeight = function getTankWeight(state) {
    return state.fishTank.reduce((sum, fish) => sum + fish.weightKg, 0);
  };

  App.getBagCapacity = function getBagCapacity(state) {
    return App.getBagData(state.equipment.bagLevel).capacity +
      (App.getBoatData(state.equipment.boatLevel)?.cargoBonus || 0);
  };
  App.getBagWeight = function getBagWeight(state) {
    return state.inventory.reduce((sum, fish) => sum + fish.weightKg, 0);
  };

  App.getRestaurantData = function getRestaurantData(level) {
    return App.RESTAURANT_UPGRADES.find((item) => item.level === level) || null;
  };

  App.getActiveBait = function getActiveBait(state) {
    return App.BAITS[state.activeBaitId] || App.BAITS.mais;
  };
  App.getUpgradeRequiredLevel = function (type, nextLevel) {
    if (type === "rod") return Math.max(1, nextLevel * 2 - 2);
    if (type === "boat") return nextLevel * 3;
    if (type === "kitchen") return nextLevel * 2;
    return 1;
  };

  // A small positive chance remains for unusual bait/habitat combinations.
  App.getBaitHabitatRate = function (state, point) {
    const p=point || state.fishing.castPoint || state.player;
    const sea=App.getWaterBody?.(p.x,p.y)?.zone === "fjordkanten";
    const rates=sea ? {mark:.018,mais:.009,spinner:.1,sluk:1,reke:.95,sild:.85,pilk:.85}
      : {mark:1,mais:.85,spinner:1,sluk:.48,reke:.13,sild:.16,pilk:.06};
    const rate=rates[state.activeBaitId] || .1;
    return state.activeBaitId==="pilk" && sea ? rate*(.15+.85*Math.min(1,(state.fishing.waterDepth||0)/170)) : rate;
  };
  App.getBaitModifier = function getBaitModifier(fish, baitId) {
    const bait = App.BAITS[baitId];
    if (!bait) {
      return 1;
    }
    if (bait.bonusSpecies.includes(fish.id)) return 1.65;
    return fish.preferredBaits.includes(baitId) ? 1.25 : 0.8;
  };

  App.setActiveBait = function setActiveBait(state, baitId) {
    if (!App.BAITS[baitId] || state.fishing.mode!=="idle" || !state.ownedBaits[baitId]) {
      return false;
    }
    state.activeBaitId = baitId;
    App.recordBalanceEvent?.(state,"equip",{bait:baitId});
    App.addMessage(state, `Du gjør klar ${App.BAITS[baitId].name.toLowerCase()}.`);
    return true;
  };

  App.purchaseItem = function purchaseItem(state, type, itemId) {
    if (state.phase === "day") {
      const building=App.BUILDINGS?.find(b=>b.id===state.ui.shopBuildingId);
      const allowed={tackle:["rod","reel","line","bag"],builder:["boat"],bait:["bait"],
        workshop:["restaurant","kitchen","chairs","comfort","service","wholesale","tank"]};
      if (!building || !App.getWorldInteraction || App.getWorldInteraction(state)?.id!==building.id ||
          !allowed[building.id]?.includes(type)) return {ok:false,message:"Denne varen kjøpes i riktig butikk. Gå til inngangen."};
    }
    if (type === "bait") {
      const bait = App.BAITS[itemId];
      if (!bait) {
        return { ok: false, message: "Fant ikke agnet." };
      }
      if (state.ownedBaits[itemId]) {
        App.setActiveBait(state, itemId);
        return { ok: true, message: `${bait.name} valgt som aktivt agn.` };
      }
      if (state.money < bait.cost && !state.devFreeUpgrades) {
        return { ok: false, message: "Du har ikke nok penger." };
      }
      if (!state.devFreeUpgrades) state.money -= bait.cost;
      App.recordBalanceEvent?.(state,"purchase",{type,itemId,cost:state.devFreeUpgrades?0:bait.cost,free:!!state.devFreeUpgrades});
      state.ownedBaits[itemId] = true;
      state.activeBaitId = itemId;
      App.addMessage(state, `Du kjøpte ${bait.name.toLowerCase()}${state.devFreeUpgrades ? " gratis" : ` for ${bait.cost} kr`}.`);
      return { ok: true, message: "Kjøpet er gjennomført." };
    }

    const categoryMap = {
      rod: { key: "rodLevel", items: App.RODS },
      reel: { key: "reelLevel", items: App.REELS },
      line: { key: "lineLevel", items: App.LINES },
      boat: { key: "boatLevel", items: App.BOATS },
      bag: { key: "bagLevel", items: App.BAGS },
      tank: { key: "tankLevel", items: App.TANKS },
      restaurant: { key: "restaurantLevel", items: App.RESTAURANT_UPGRADES },
      kitchen: { key: "kitchenLevel", items: App.KITCHENS },
      chairs: { key: "chairsLevel", items: App.CHAIRS },
      comfort: { key: "comfortLevel", items: App.COMFORTS },
      service: { key: "serviceLevel", items: App.SERVICE_UPGRADES },
      wholesale: { key: "wholesaleLevel", items: App.WHOLESALE },
    };

    const category = categoryMap[type];
    if (!category) {
      return { ok: false, message: "Ukjent oppgradering." };
    }

    const currentLevel = state.equipment[category.key];
    const nextItem =
      type === "boat"
        ? category.items[currentLevel + 1]
        : category.items.find((item) => item.level === currentLevel + 1);

    if (!nextItem) {
      return { ok: false, message: "Denne oppgraderingen er allerede maks." };
    }
    const neededLevel = App.getUpgradeRequiredLevel(type, nextItem.level);
    if (state.level < neededLevel && !state.devFreeUpgrades) {
      return { ok: false, message: `Krever fiskernivå ${neededLevel}. Du er nivå ${state.level}.` };
    }
    if (state.money < nextItem.cost && !state.devFreeUpgrades) {
      return { ok: false, message: `Du trenger ${nextItem.cost} kr, men har ${Math.round(state.money)} kr.` };
    }

    if (!state.devFreeUpgrades) state.money -= nextItem.cost;
    state.equipment[category.key] = nextItem.level;
    App.recordBalanceEvent?.(state,"purchase",{type,level:nextItem.level,cost:state.devFreeUpgrades?0:nextItem.cost,free:!!state.devFreeUpgrades});
    App.addMessage(state, `Du kjøpte ${nextItem.name.toLowerCase()}${state.devFreeUpgrades ? " gratis" : ` for ${nextItem.cost} kr`}.`);
    return { ok: true, message: `${nextItem.name} er nå i bruk.` };
  };
})();
