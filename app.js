(() => {
  "use strict";

  // -----------------------------
  // DOM helpers
  // -----------------------------
  const $ = (id) => document.getElementById(id);

  // Story / meta
  const storyImg = $("storyImg");
  const storyTitle = $("storyTitle");
  const storyBadge = $("storyBadge");
  const storyCaption = $("storyCaption");
  const weatherChip = $("weatherChip");
  const eventChip = $("eventChip");
  const dialogueName = $("dialogueName");
  const dialogueLine = $("dialogueLine");
  const brandTag = $("brandTag");

  // Stats
  const statMoney = $("statMoney");
  const statTime = $("statTime");
  const statPrice = $("statPrice");
  const statDemand = $("statDemand");
  const statLemons = $("statLemons");
  const statSugar = $("statSugar");
  const statBottles = $("statBottles");
  const statReady = $("statReady");
  const dashNotice = $("dashNotice");
  const goalLine = $("goalLine");

  // Log
  const logBox = $("logBox");

  // Top buttons
  const btnHelp = $("btnHelp");
  const btnSettings = $("btnSettings");
  const btnReset = $("btnReset");

  // Docks
  const dockL1 = $("dockL1");
  const dockL2 = $("dockL2");

  // L1 actions
  const btnBuy = $("btnBuy");
  const btnMake = $("btnMake");
  const btnSell = $("btnSell");
  const btnNext = $("btnNext");
  const btnTrolley = $("btnTrolley");
  const btnCart = $("btnCart");

  // L2 actions
  const btnRunWeek = $("btnRunWeek");
  const btnPath = $("btnPath");
  const btnShop = $("btnShop");
  const btnUpgradeA = $("btnUpgradeA");
  const btnUpgradeB = $("btnUpgradeB");
  const btnEnd = $("btnEnd");

  // Modal
  const modal = $("modal");
  const modalTitle = $("modalTitle");
  const modalBody = $("modalBody");
  const btnModalClose = $("btnModalClose");
  const modalBackdrop = $("modalBackdrop");

  // Toast
  const toast = $("toast");
  const toastTitle = $("toastTitle");
  const toastBody = $("toastBody");

  // -----------------------------
  // Constants
  // -----------------------------
  const COST = {
    lemon: 0.50,
    sugarPerKg: 2.00,
    bottle: 0.50,

    trolley: 100.00,
    cart: 500.00,

    // L2 upgrades (balanced for a 6–12 min session)
    eff_press: 3500.00,     // +cap
    eff_supplier: 4500.00,  // -ingredient cost
    eff_equipment: 9000.00, // +cap big

    brand_labels: 2500.00,  // +price while active (credits)
    brand_marketing: 6000.00,// +demand boost while active
    brand_premium: 12000.00 // +price permanently
  };

  const BASE_PRICE = 2.00;

  const BASE_DAILY_CAP = 350;
  const WEEK_DAYS = 7;

  const GOAL_L1_UNLOCK = 1000.00;
  const GOAL_L2_MID = 20000.00;
  const GOAL_L2_FINISH = 60000.00; // slightly longer than before

  const SPOILAGE_RATE = 0.08; // 8% lemons spoil per day (light strategy)

  // -----------------------------
  // RNG (seeded for “replayability” + fairness)
  // -----------------------------
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // -----------------------------
  // Scenes / dialogue
  // -----------------------------
  const SCENES = [
    { key:"L1_START", title:"Eddie and the Lemons", img:"L1_01_grocery_store.png",
      cap:"Eddie pauses outside the grocery store. The lemons look like possibility." },
    { key:"L1_BOX", title:"A Box of Lemons", img:"L1_02_box_of_lemons.png",
      cap:"He starts small: a box of lemons and a plan." },
    { key:"L1_WORK", title:"Learning the Squeeze", img:"L1_05_puzzled_juicer.png",
      cap:"The first setup is clumsy… but it’s real. He learns by doing." },
    { key:"L1_DREAM", title:"Bigger Dreams", img:"L1_06_cafe_dream.png",
      cap:"At night, Eddie imagines a café — and a future that scales." },
    { key:"L2_FLOW", title:"A Real Workflow", img:"L2S_02_sharry_juicing.png",
      cap:"With routine and rhythm, the work becomes a system." },
    { key:"L2_PUSH", title:"Momentum Week", img:"L2S_03_sharry_with_trolley.png",
      cap:"Sharry keeps things moving. Growth is starting to feel inevitable." }
  ];

  const DIALOGUE = {
    start: [
      ["Eddie", "“Start small. Learn fast.”"],
      ["Eddie", "“If I can sell one bottle, I can sell a hundred.”"]
    ],
    afterFirstSale: [
      ["Eddie", "“Okay… that worked.”"],
      ["Eddie", "“One good day. Now do it again.”"]
    ],
    sharry: [
      ["Sharry", "“We need a better system — not more hustle.”"],
      ["Sharry", "“Pick a lane: efficiency or brand. Both can win.”"]
    ],
    ending: [
      ["Eddie", "“From a stand… to a business.”"],
      ["Sharry", "“Now imagine what you could build next.”"]
    ]
  };

  // -----------------------------
  // Weather + Events
  // -----------------------------
  const WEATHER = [
    { key:"Sunny", demand: 1.15, label:"Sunny ☀️ (+15% demand)" },
    { key:"Mild",  demand: 1.00, label:"Mild 🌤 (+0% demand)" },
    { key:"Windy", demand: 0.90, label:"Windy 🌬 (-10% demand)" },
    { key:"Rainy", demand: 0.75, label:"Rainy 🌧 (-25% demand)" }
  ];

  const DAY_EVENTS = [
    { key:"None", label:"No event", demand:1.00, price:1.00, cap:1.00,
      text:"A normal day. Perfect for steady progress." },
    { key:"SchoolRun", label:"School run nearby", demand:1.20, price:1.00, cap:1.00,
      text:"Kids spot the stand. Demand spikes for a few hours." },
    { key:"SupplierDelay", label:"Supplier delay", demand:1.00, price:1.00, cap:0.85,
      text:"A small delay slows production. Make what you can." },
    { key:"RivalDiscount", label:"Rival discount", demand:0.88, price:0.95, cap:1.00,
      text:"A competitor undercuts price. You’ll need volume to win today." }
  ];

  const WEEK_EVENTS = [
    { key:"None", label:"No event", demand:1.00, price:1.00, cap:1.00,
      text:"A steady week. Consistency prints money." },
    { key:"Festival", label:"Local festival", demand:1.35, price:1.05, cap:1.05,
      text:"Crowds everywhere. This is your week to push." },
    { key:"HealthInspection", label:"Health inspection", demand:1.00, price:1.00, cap:0.70,
      text:"An inspection costs time. Stay compliant, lose output." },
    { key:"CafeOffer", label:"Cafe trial offer", demand:1.15, price:1.12, cap:1.00,
      text:"A café tries your lemonade. Price improves if you deliver quality." }
  ];

  // -----------------------------
  // State
  // -----------------------------
  let state;

  function freshState() {
    const seed = Math.floor(Date.now() % 2147483647);
    return {
      seed,
      rng: mulberry32(seed),

      level: 1,
      day: 1,
      week: 1,

      money: 100.00,

      lemons: 0,
      sugarKg: 0,
      bottles: 0,
      ready: 0,

      producedToday: 0,
      soldToday: 0,

      trolley: false,
      cartOwned: false,

      // L2 path + upgrades
      path: null, // "eff" or "brand"
      effLevel: 0,
      brandLevel: 0,

      // Temporary boosts (credits)
      labelsCredits: 0,    // increases price while > 0
      marketingWeeks: 0,   // increases demand while > 0

      // Environment
      weather: WEATHER[1],
      activeEvent: DAY_EVENTS[0],
      demandMult: 1.0,

      // Achievements
      achievements: new Set(),
      totalSold: 0,

      finished: false,

      // Settings
      reducedMotion: false
    };
  }

  // -----------------------------
  // UI helpers
  // -----------------------------
  const fmtMoney = (n) => `$${n.toFixed(2)}`;
  const clampInt = (v, min, max) => Math.max(min, Math.min(max, v | 0));
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function log(html) {
    const div = document.createElement("div");
    div.innerHTML = html;
    logBox.prepend(div);
  }

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modal.hidden = false;
  }

  function closeModal() {
    modal.hidden = true;
    modalBody.innerHTML = "";
  }

  function showToast(title, body) {
    toastTitle.textContent = title;
    toastBody.textContent = body;
    toast.hidden = false;
    setTimeout(() => (toast.hidden = true), 2600);
  }

  btnModalClose?.addEventListener("click", closeModal);
  modalBackdrop?.addEventListener("click", closeModal);

  function setDockForLevel() {
    if (state.level === 1) {
      dockL1.hidden = false;
      dockL2.hidden = true;
      if (brandTag) brandTag.textContent = "Level 1 • Daily Turns";
    } else {
      dockL1.hidden = true;
      dockL2.hidden = false;
      if (brandTag) brandTag.textContent = "Level 2 • Weekly Turns";
    }
  }

  function setBtnTrafficLight(btn, good) {
    btn.classList.remove("btnGood", "btnBad");
    btn.classList.add(good ? "btnGood" : "btnBad");
  }

  // -----------------------------
  // Simulation knobs (mechanics)
  // -----------------------------
  function baseCap() {
    let cap = BASE_DAILY_CAP;
    if (state.trolley) cap += 70;
    if (state.effLevel >= 1) cap += 90;     // press
    if (state.effLevel >= 3) cap += 140;    // equipment big
    return cap;
  }

  function ingredientCostMult() {
    // efficiency supplier deal reduces ingredient costs
    if (state.effLevel >= 2) return 0.85;
    return 1.0;
  }

  function currentPrice() {
    let price = BASE_PRICE;

    // brand upgrades
    if (state.brandLevel >= 1 && state.labelsCredits > 0) price += 0.75; // labels active
    if (state.brandLevel >= 3) price += 0.50; // premium permanently

    // small event impacts
    price *= (state.activeEvent?.price ?? 1.0);

    return price;
  }

  function computeDemandMultiplier() {
    let mult = 1.0;
    mult *= state.weather.demand;
    mult *= (state.activeEvent?.demand ?? 1.0);

    // marketing (weekly)
    if (state.level === 2 && state.marketingWeeks > 0) mult *= 1.18;

    // brand makes demand a bit stickier
    if (state.brandLevel >= 2) mult *= 1.08;

    return mult;
  }

  function dailySellCap() {
    // Demand affects how many you can sell (soft cap)
    // Still bounded by production cap to stay punchy.
    const cap = baseCap();
    const demand = state.demandMult;
    return Math.max(50, Math.floor(cap * demand));
  }

  // -----------------------------
  // Achievements
  // -----------------------------
  const ACH = [
    { id:"FIRST_SALE", title:"First Sale", body:"Sold your first bottle." },
    { id:"NO_WASTE", title:"Clean Operator", body:"Ended a day with 0 spoiled lemons (at least once)." },
    { id:"SOLD_1000", title:"Moving Product", body:"Sold 1,000 bottles total." },
    { id:"LEVEL2", title:"Level Up", body:"Unlocked weekly turns." },
    { id:"MID_GOAL", title:"Momentum", body:`Reached ${fmtMoney(GOAL_L2_MID)}.` },
    { id:"FINISH", title:"Lemon Millionaire (Demo)", body:`Reached ${fmtMoney(GOAL_L2_FINISH)}.` }
  ];

  function unlockAch(id) {
    if (state.achievements.has(id)) return;
    state.achievements.add(id);
    const a = ACH.find(x => x.id === id);
    if (a) showToast(`🏆 ${a.title}`, a.body);
  }

  // -----------------------------
  // Story selection
  // -----------------------------
  function pickScene() {
    if (state.level === 1) {
      if (state.day === 1 && state.money === 100) return SCENES[0];
      if (state.totalSold >= 1 && state.totalSold < 80) return SCENES[1];
      if (state.ready > 0) return SCENES[2];
      return SCENES[3];
    } else {
      // Level 2
      return (state.week % 2 === 0) ? SCENES[4] : SCENES[5];
    }
  }

  function setDialogue() {
    if (state.level === 1 && state.totalSold === 0) {
      const pick = DIALOGUE.start[Math.floor(state.rng() * DIALOGUE.start.length)];
      dialogueName.textContent = pick[0];
      dialogueLine.textContent = pick[1];
      return;
    }

    if (state.level === 1 && state.totalSold > 0 && state.totalSold < 50) {
      const pick = DIALOGUE.afterFirstSale[Math.floor(state.rng() * DIALOGUE.afterFirstSale.length)];
      dialogueName.textContent = pick[0];
      dialogueLine.textContent = pick[1];
      return;
    }

    if (state.level === 2) {
      const pick = DIALOGUE.sharry[Math.floor(state.rng() * DIALOGUE.sharry.length)];
      dialogueName.textContent = pick[0];
      dialogueLine.textContent = pick[1];
      return;
    }

    const pick = DIALOGUE.ending[Math.floor(state.rng() * DIALOGUE.ending.length)];
    dialogueName.textContent = pick[0];
    dialogueLine.textContent = pick[1];
  }

  // -----------------------------
  // Environment rolls
  // -----------------------------
  function rollWeather() {
    // weighted to feel fair
    const r = state.rng();
    if (r < 0.35) return WEATHER[1]; // Mild
    if (r < 0.60) return WEATHER[0]; // Sunny
    if (r < 0.82) return WEATHER[2]; // Windy
    return WEATHER[3];               // Rainy
  }

  function rollDayEvent() {
    const r = state.rng();
    if (r < 0.55) return DAY_EVENTS[0];
    if (r < 0.75) return DAY_EVENTS[1];
    if (r < 0.88) return DAY_EVENTS[2];
    return DAY_EVENTS[3];
  }

  function rollWeekEvent() {
    const r = state.rng();
    if (r < 0.50) return WEEK_EVENTS[0];
    if (r < 0.72) return WEEK_EVENTS[1];
    if (r < 0.88) return WEEK_EVENTS[2];
    return WEEK_EVENTS[3];
  }

  function applyEnvironmentForTurn() {
    state.weather = rollWeather();
    state.activeEvent = (state.level === 1) ? rollDayEvent() : rollWeekEvent();
    state.demandMult = computeDemandMultiplier();

    if (weatherChip) weatherChip.textContent = `Weather: ${state.weather.label}`;
    if (eventChip) eventChip.textContent = `Event: ${state.activeEvent.label}`;
  }

  // -----------------------------
  // Animated numbers (tick-up)
  // -----------------------------
  function animateNumber(el, from, to, formatter, ms = 260) {
    if (!el) return;
    if (state.reducedMotion) {
      el.textContent = formatter(to);
      return;
    }
    const start = performance.now();
    const dur = ms;
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = from + (to - from) * eased;
      el.textContent = formatter(val);
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // -----------------------------
  // Rendering
  // -----------------------------
  function updateStatsUI(prevMoney) {
    animateNumber(statMoney, prevMoney, state.money, (v) => fmtMoney(v), 280);

    statTime.textContent = state.level === 1 ? `Day ${state.day}` : `Week ${state.week}`;
    statPrice.textContent = fmtMoney(currentPrice());
    statDemand.textContent = `${Math.round(state.demandMult * 100)}%`;

    statLemons.textContent = String(state.lemons);
    statSugar.textContent = state.sugarKg.toFixed(2);
    statBottles.textContent = String(state.bottles);
    statReady.textContent = String(state.ready);

    if (state.level === 1) {
      goalLine.textContent = `Goal: reach ${fmtMoney(GOAL_L1_UNLOCK)} to unlock Level 2.`;
    } else if (state.money < GOAL_L2_MID) {
      goalLine.textContent = `Goal: reach ${fmtMoney(GOAL_L2_MID)} for Momentum.`;
    } else {
      goalLine.textContent = `Goal: reach ${fmtMoney(GOAL_L2_FINISH)} to finish the demo.`;
    }

    dashNotice.innerHTML =
      state.level === 1
        ? `Today’s sell cap reacts to <b>weather</b> and <b>events</b>. Keep stock tight — lemons can spoil.`
        : `Weekly events can boost or hurt output. Choose upgrades: <b>Efficiency</b> (cap/cost) or <b>Brand</b> (price/demand).`;
  }

  function updateStoryUI() {
    const scene = pickScene();
    storyImg.src = scene.img;
    storyTitle.textContent = scene.title;
    storyCaption.textContent = scene.cap;
    storyBadge.textContent = state.level === 1 ? `Day ${state.day}` : `Week ${state.week}`;
    setDialogue();
  }

  function updateButtons() {
    // L1
    if (state.level === 1) {
      btnTrolley.disabled = state.trolley || state.money < COST.trolley;
      btnCart.disabled = state.money < GOAL_L1_UNLOCK || state.money < COST.cart;

      btnCart.textContent =
        (state.money >= GOAL_L1_UNLOCK && state.money >= COST.cart)
          ? "Buy Cart (Level Up)"
          : `Buy Cart (Need ${fmtMoney(Math.max(GOAL_L1_UNLOCK, COST.cart))})`;
    }

    // L2
    if (state.level === 2) {
      btnEnd.disabled = state.money < GOAL_L2_FINISH && !state.finished;

      btnUpgradeA.disabled = !state.path || state.path !== "eff";
      btnUpgradeB.disabled = !state.path || state.path !== "brand";

      btnUpgradeA.textContent = state.effLevel >= 3 ? "Efficiency (Maxed)" : "Efficiency Upgrade";
      btnUpgradeB.textContent = state.brandLevel >= 3 ? "Brand (Maxed)" : "Brand Upgrade";

      setBtnTrafficLight(btnUpgradeA, state.path === "eff");
      setBtnTrafficLight(btnUpgradeB, state.path === "brand");
    }
  }

  function renderAll(prevMoney = state.money) {
    setDockForLevel();
    updateStoryUI();
    updateStatsUI(prevMoney);
    updateButtons();

    // Ach triggers
    if (state.level === 2) unlockAch("LEVEL2");
    if (state.money >= GOAL_L2_MID) unlockAch("MID_GOAL");
    if (state.money >= GOAL_L2_FINISH) unlockAch("FINISH");
  }

  // -----------------------------
  // Core actions
  // -----------------------------
  function openBuyDialog() {
    const mult = ingredientCostMult();
    const lemonCost = COST.lemon * mult;
    const sugarCost = COST.sugarPerKg * mult;
    const bottleCost = COST.bottle * mult;

    const html = `
      <p><b>Buy Supplies</b></p>
      <p class="muted" style="margin-top:6px;">
        Costs: Lemons ${fmtMoney(lemonCost)} • Sugar ${fmtMoney(sugarCost)}/kg • Bottles ${fmtMoney(bottleCost)}
      </p>
      <div style="display:grid; gap:10px; margin-top:10px;">
        <label> Lemons:
          <input id="buyLemons" type="number" min="0" step="1" value="60" style="width:100%; padding:10px; border-radius:12px;" />
        </label>
        <label> Sugar (kg):
          <input id="buySugar" type="number" min="0" step="0.5" value="12" style="width:100%; padding:10px; border-radius:12px;" />
        </label>
        <label> Empty bottles:
          <input id="buyBottles" type="number" min="0" step="1" value="60" style="width:100%; padding:10px; border-radius:12px;" />
        </label>
        <button id="buyConfirm" class="modalBtn modalBtnPrimary" style="width:100%;">Confirm Purchase</button>
      </div>
      <p class="muted" style="margin-top:10px;">Money available: <b>${fmtMoney(state.money)}</b></p>
    `;
    openModal("Buy", html);

    $("buyConfirm")?.addEventListener("click", () => {
      const lemons = clampInt(parseInt($("buyLemons").value || "0", 10), 0, 999999);
      const sugar = clamp(parseFloat($("buySugar").value || "0"), 0, 999999);
      const bottles = clampInt(parseInt($("buyBottles").value || "0", 10), 0, 999999);

      const cost = lemons * lemonCost + sugar * sugarCost + bottles * bottleCost;

      if (cost <= 0) return openModal("Buy", `<p>Please enter at least one item to buy.</p>`);
      if (cost > state.money) {
        return openModal("Buy", `<p><b>Not enough money.</b></p><p class="muted">Total: ${fmtMoney(cost)} • You have: ${fmtMoney(state.money)}</p>`);
      }

      const prev = state.money;
      state.money -= cost;
      state.lemons += lemons;
      state.sugarKg += sugar;
      state.bottles += bottles;

      closeModal();
      log(`🛒 Bought <b>${lemons}</b> lemons, <b>${sugar.toFixed(2)}</b>kg sugar, <b>${bottles}</b> bottles. (-${fmtMoney(cost)})`);
      renderAll(prev);
    });
  }

  function openMakeDialog() {
    const capLeft = baseCap() - state.producedToday;

    const maxByStock = Math.min(
      state.lemons,
      Math.floor(state.sugarKg / 0.05),
      state.bottles
    );

    const maxMake = Math.max(0, Math.min(capLeft, maxByStock));
    const suggested = Math.min(60, maxMake);

    const html = `
      <p><b>Make Lemonade</b></p>
      <p class="muted" style="margin-top:6px;">
        Each bottle needs: 1 lemon • 0.05kg sugar • 1 bottle.
      </p>
      <p class="muted" style="margin-top:6px;">
        Capacity left today: <b>${capLeft}</b> (cap ${baseCap()}/day)
      </p>
      <div style="display:grid; gap:10px; margin-top:10px;">
        <label> Bottles to make (max ${maxMake}):
          <input id="makeCount" type="number" min="0" step="1" value="${suggested}" style="width:100%; padding:10px; border-radius:12px;" />
        </label>
        <button id="makeConfirm" class="modalBtn modalBtnPrimary" style="width:100%;">Make</button>
      </div>
    `;
    openModal("Make", html);

    $("makeConfirm")?.addEventListener("click", () => {
      const n = clampInt(parseInt($("makeCount").value || "0", 10), 0, maxMake);
      if (n <= 0) return openModal("Make", `<p>Enter a number greater than 0.</p>`);

      state.lemons -= n;
      state.sugarKg -= n * 0.05;
      state.bottles -= n;
      state.ready += n;
      state.producedToday += n;

      closeModal();
      log(`🍋 Made <b>${n}</b> bottles. Ready to sell: <b>${state.ready}</b>.`);
      renderAll(state.money);
    });
  }

  function sellNow() {
    const capLeft = dailySellCap() - state.soldToday;
    const canSell = Math.max(0, Math.min(capLeft, state.ready));

    if (canSell <= 0) {
      return openModal("Sell", `<p>No sales capacity left (or nothing ready).</p><p class="muted">Try making more or start a new day.</p>`);
    }

    const price = currentPrice();
    const revenue = canSell * price;

    const prev = state.money;
    state.ready -= canSell;
    state.soldToday += canSell;
    state.totalSold += canSell;
    state.money += revenue;

    log(`💸 Sold <b>${canSell}</b> bottles for <b>${fmtMoney(revenue)}</b>. <span class="muted">(Demand ${Math.round(state.demandMult * 100)}%)</span>`);
    if (state.totalSold >= 1) unlockAch("FIRST_SALE");
    if (state.totalSold >= 1000) unlockAch("SOLD_1000");

    renderAll(prev);
  }

  function spoilLemons() {
    if (state.lemons <= 0) return { spoiled: 0 };
    const spoiled = Math.floor(state.lemons * SPOILAGE_RATE);
    state.lemons = Math.max(0, state.lemons - spoiled);
    return { spoiled };
  }

  function nextDay() {
    const { spoiled } = spoilLemons();
    if (spoiled === 0 && state.day > 1) unlockAch("NO_WASTE");

    state.day += 1;
    state.producedToday = 0;
    state.soldToday = 0;

    applyEnvironmentForTurn();
    log(`🌙 New day. <b>Day ${state.day}</b>. ${spoiled > 0 ? `🗑 <b>${spoiled}</b> lemons spoiled.` : ""}`);
    renderAll(state.money);
  }

  function buyTrolley() {
    if (state.trolley) return;
    if (state.money < COST.trolley) return openModal("Trolley", `<p>Not enough money for the trolley.</p>`);

    const prev = state.money;
    state.money -= COST.trolley;
    state.trolley = true;

    log(`🛞 Bought a trolley! Daily cap is now <b>${baseCap()}</b>/day. (-${fmtMoney(COST.trolley)})`);
    renderAll(prev);
  }

  function buyCartAndLevelUp() {
    if (state.money < COST.cart) {
      return openModal("Cart", `<p>You need ${fmtMoney(COST.cart)} to buy the cart.</p>`);
    }
    if (state.money < GOAL_L1_UNLOCK) {
      return openModal("Cart", `<p>Reach <b>${fmtMoney(GOAL_L1_UNLOCK)}</b> to unlock Level 2.</p>`);
    }

    const prev = state.money;
    state.money -= COST.cart;
    state.cartOwned = true;

    state.level = 2;
    state.week = 1;

    // Clear daily counters
    state.producedToday = 0;
    state.soldToday = 0;

    // Roll first week environment
    applyEnvironmentForTurn();

    log(`🚚 <b>Level Up!</b> Weekly turns unlocked. Choose a growth path: <b>Efficiency</b> or <b>Brand</b>.`);
    unlockAch("LEVEL2");
    renderAll(prev);
  }

  // -----------------------------
  // Level 2 systems
  // -----------------------------
  function ensureAutomationStockNeeded(targetBottles) {
    const mult = ingredientCostMult();
    const lemonCost = COST.lemon * mult;
    const sugarCost = COST.sugarPerKg * mult;
    const bottleCost = COST.bottle * mult;

    const needLemons = Math.max(0, targetBottles - state.lemons);
    const needSugar = Math.max(0, targetBottles * 0.05 - state.sugarKg);
    const needBottles = Math.max(0, targetBottles - state.bottles);

    const cost = needLemons * lemonCost + needSugar * sugarCost + needBottles * bottleCost;
    if (cost > state.money) return { ok:false, cost };

    state.money -= cost;
    state.lemons += needLemons;
    state.sugarKg += needSugar;
    state.bottles += needBottles;

    return { ok:true, cost };
  }

  function weeklyOutput() {
    // Base per day output is cap * event cap modifier
    const cap = baseCap();
    const capMult = state.activeEvent?.cap ?? 1.0;

    // Demand affects sellable output. We translate demand into a soft scaler.
    const demand = state.demandMult;

    // Brand leans demand; efficiency leans cap
    let prod = Math.floor(cap * capMult);

    // Weekly = 7 days of output, but we avoid runaway scaling
    let week = prod * WEEK_DAYS;

    // Demand influences how much actually sells
    week = Math.floor(week * Math.min(1.25, demand));

    // marketing weeks are already included in demandMult
    return Math.max(200, week);
  }

  function runWeek() {
    const plannedWeek = weeklyOutput();

    const autoBuy = ensureAutomationStockNeeded(plannedWeek);
    if (!autoBuy.ok) {
      return openModal("Run Week", `<p><b>Not enough cash to stock a full week.</b></p>
        <p class="muted">Try choosing Efficiency upgrades (cheaper inputs / higher cap), or run again after smaller investments.</p>`);
    }

    // Consume stock
    state.lemons -= plannedWeek;
    state.sugarKg -= plannedWeek * 0.05;
    state.bottles -= plannedWeek;

    // Sell
    const price = currentPrice();
    const revenue = plannedWeek * price;

    const prev = state.money;
    state.money += revenue;
    state.totalSold += plannedWeek;

    // Temporary credits tick down
    if (state.labelsCredits > 0) state.labelsCredits = Math.max(0, state.labelsCredits - plannedWeek);
    if (state.marketingWeeks > 0) state.marketingWeeks -= 1;

    log(`📦 Week <b>${state.week}</b>: sold <b>${plannedWeek}</b> bottles • Revenue <b>${fmtMoney(revenue)}</b> • ${state.activeEvent.label}`);
    state.week += 1;

    // Roll next week environment
    applyEnvironmentForTurn();

    // End flag
    if (state.money >= GOAL_L2_FINISH) state.finished = true;

    renderAll(prev);
  }

  function choosePath() {
    if (state.path) {
      return openModal("Path Chosen", `
        <p>You already chose <b>${state.path === "eff" ? "Efficiency" : "Brand"}</b>.</p>
        <p class="muted">To change paths, Reset the game (keeps the demo simple).</p>
      `);
    }

    openModal("Choose Your Growth Path", `
      <p><b>This choice shapes your upgrades:</b></p>
      <div style="display:grid; gap:10px; margin-top:10px;">
        <button id="pickEff" class="modalBtn modalBtnPrimary">⚙ Efficiency (cap + cheaper inputs)</button>
        <button id="pickBrand" class="modalBtn">🏷 Brand (price + demand)</button>
      </div>
      <p class="muted" style="margin-top:10px;">
        Tip: Efficiency feels like a machine. Brand feels like a premium product.
      </p>
    `);

    $("pickEff")?.addEventListener("click", () => {
      state.path = "eff";
      closeModal();
      log(`⚙ Path chosen: <b>Efficiency</b>. Build a lean machine.`);
      renderAll(state.money);
    });

    $("pickBrand")?.addEventListener("click", () => {
      state.path = "brand";
      closeModal();
      log(`🏷 Path chosen: <b>Brand</b>. Build premium pricing and demand.`);
      renderAll(state.money);
    });
  }

  function openShop() {
    const lemonCost = COST.lemon * ingredientCostMult();
    const sugarCost = COST.sugarPerKg * ingredientCostMult();
    const bottleCost = COST.bottle * ingredientCostMult();

    const html = `
      <p><b>Shop</b></p>
      <p class="muted">Buy ingredients any time. Efficiency path can reduce costs.</p>
      <p class="muted" style="margin-top:6px;">Costs: Lemons ${fmtMoney(lemonCost)} • Sugar ${fmtMoney(sugarCost)}/kg • Bottles ${fmtMoney(bottleCost)}</p>
      <div style="display:grid; gap:10px; margin-top:10px;">
        <label> Lemons:
          <input id="buyLemons" type="number" min="0" step="1" value="200" style="width:100%; padding:10px; border-radius:12px;" />
        </label>
        <label> Sugar (kg):
          <input id="buySugar" type="number" min="0" step="0.5" value="40" style="width:100%; padding:10px; border-radius:12px;" />
        </label>
        <label> Empty bottles:
          <input id="buyBottles" type="number" min="0" step="1" value="200" style="width:100%; padding:10px; border-radius:12px;" />
        </label>
        <button id="buyConfirm" class="modalBtn modalBtnPrimary" style="width:100%;">Buy</button>
      </div>
      <p class="muted" style="margin-top:10px;">Money available: <b>${fmtMoney(state.money)}</b></p>
    `;

    openModal("Shop", html);

    $("buyConfirm")?.addEventListener("click", () => {
      const lemons = clampInt(parseInt($("buyLemons").value || "0", 10), 0, 999999);
      const sugar = clamp(parseFloat($("buySugar").value || "0"), 0, 999999);
      const bottles = clampInt(parseInt($("buyBottles").value || "0", 10), 0, 999999);

      const cost = lemons * lemonCost + sugar * sugarCost + bottles * bottleCost;
      if (cost <= 0) return openModal("Shop", `<p>Please enter at least one item to buy.</p>`);
      if (cost > state.money) return openModal("Shop", `<p><b>Not enough money.</b></p><p class="muted">Total: ${fmtMoney(cost)} • You have: ${fmtMoney(state.money)}</p>`);

      const prev = state.money;
      state.money -= cost;
      state.lemons += lemons;
      state.sugarKg += sugar;
      state.bottles += bottles;

      closeModal();
      log(`🛒 Stocked up: <b>${lemons}</b> lemons, <b>${sugar.toFixed(2)}</b>kg sugar, <b>${bottles}</b> bottles. (-${fmtMoney(cost)})`);
      renderAll(prev);
    });
  }

  function upgradeEfficiency() {
    if (state.path !== "eff") return;

    const next = state.effLevel + 1;
    if (next > 3) return;

    const cost =
      next === 1 ? COST.eff_press :
      next === 2 ? COST.eff_supplier :
      COST.eff_equipment;

    if (state.money < cost) {
      return openModal("Efficiency Upgrade", `<p>Not enough money. Need <b>${fmtMoney(cost)}</b>.</p>`);
    }

    const prev = state.money;
    state.money -= cost;
    state.effLevel = next;

    if (next === 1) log(`⚙ Efficiency I: Press upgrade installed. Daily cap rises to <b>${baseCap()}</b>.`);
    if (next === 2) log(`⚙ Efficiency II: Supplier deal secured. Ingredient costs drop by <b>15%</b>.`);
    if (next === 3) log(`⚙ Efficiency III: Equipment upgrade. Daily cap rises to <b>${baseCap()}</b>.`);

    renderAll(prev);
  }

  function upgradeBrand() {
    if (state.path !== "brand") return;

    const next = state.brandLevel + 1;
    if (next > 3) return;

    const cost =
      next === 1 ? COST.brand_labels :
      next === 2 ? COST.brand_marketing :
      COST.brand_premium;

    if (state.money < cost) {
      return openModal("Brand Upgrade", `<p>Not enough money. Need <b>${fmtMoney(cost)}</b>.</p>`);
    }

    const prev = state.money;
    state.money -= cost;
    state.brandLevel = next;

    if (next === 1) {
      state.labelsCredits += 2500;
      log(`🏷 Brand I: Labels & packaging ready. Price rises while labels last.`);
    }
    if (next === 2) {
      state.marketingWeeks += 3;
      log(`📣 Brand II: Marketing push booked. Demand improves for <b>3 weeks</b>.`);
    }
    if (next === 3) {
      log(`✨ Brand III: Premium positioning. Price permanently increases.`);
    }

    renderAll(prev);
  }

  function finishNow() {
    state.finished = true;
    openModal("Demo Complete", `
      <p><b>🎉 You did it.</b></p>
      <p>Eddie and Sharry turned a tiny stand into a real system.</p>
      <p class="muted">This is the portfolio ending. You can keep running weeks or Reset to replay with a different path.</p>
    `);
    log(`🏁 <b>Demo complete.</b> Try replaying: Efficiency vs Brand.`);
    unlockAch("FINISH");
    renderAll(state.money);
  }

  // -----------------------------
  // Help / Settings / Reset
  // -----------------------------
  function showHelp() {
    openModal("Help", `
      <p><b>Level 1:</b> Buy → Make → Sell → Next Day</p>
      <p class="muted">Weather and events affect demand (how much you can sell).</p>
      <hr style="border:none; border-top:1px solid rgba(255,255,255,.12); margin:12px 0;">
      <p><b>Level 2:</b> Run Week → Choose a Path → Upgrade → Run again</p>
      <p class="muted">Efficiency raises cap and lowers costs. Brand raises price and demand.</p>
      <hr style="border:none; border-top:1px solid rgba(255,255,255,.12); margin:12px 0;">
      <p><b>Tip:</b> Lemons spoil a little each day — buy closer to what you can use.</p>
    `);
  }

  function showSettings() {
    openModal("Settings", `
      <p><b>Session Seed:</b> <span class="muted">${state.seed}</span></p>
      <p class="muted">Seed drives weather/events. Reset creates a new seed.</p>
      <div style="margin-top:12px;">
        <label style="display:flex; gap:10px; align-items:center;">
          <input id="toggleMotion" type="checkbox" ${state.reducedMotion ? "checked" : ""} />
          Reduce motion (no tick-up animations)
        </label>
      </div>
      <div style="display:flex; gap:10px; margin-top:14px;">
        <button id="saveSettings" class="modalBtn modalBtnPrimary" style="flex:1;">Save</button>
        <button id="closeSettings" class="modalBtn" style="flex:1;">Close</button>
      </div>
    `);

    $("saveSettings")?.addEventListener("click", () => {
      state.reducedMotion = !!$("toggleMotion")?.checked;
      closeModal();
      renderAll(state.money);
    });
    $("closeSettings")?.addEventListener("click", closeModal);
  }

  function resetGame() {
    state = freshState();
    logBox.innerHTML = "";
    closeModal();

    applyEnvironmentForTurn();
    log(`<b>Welcome.</b> Buy supplies to begin.`);
    log(`🌤 Weather and events change demand. 🗑 Lemons can spoil each new day.`);
    renderAll(state.money);
  }

  // -----------------------------
  // Wire events
  // -----------------------------
  btnHelp?.addEventListener("click", showHelp);
  btnSettings?.addEventListener("click", showSettings);

  btnReset?.addEventListener("click", () => {
    openModal("Reset game?", `
      <p>Reset everything and start over?</p>
      <div style="display:flex; gap:10px; margin-top:12px;">
        <button id="resetYes" class="modalBtn modalBtnPrimary" style="flex:1;">Reset</button>
        <button id="resetNo" class="modalBtn" style="flex:1;">Cancel</button>
      </div>
    `);
    $("resetYes")?.addEventListener("click", resetGame);
    $("resetNo")?.addEventListener("click", closeModal);
  });

  // L1
  btnBuy?.addEventListener("click", () => state.level === 1 && openBuyDialog());
  btnMake?.addEventListener("click", () => state.level === 1 && openMakeDialog());
  btnSell?.addEventListener("click", () => state.level === 1 && sellNow());
  btnNext?.addEventListener("click", () => state.level === 1 && nextDay());
  btnTrolley?.addEventListener("click", () => state.level === 1 && buyTrolley());
  btnCart?.addEventListener("click", () => state.level === 1 && buyCartAndLevelUp());

  // L2
  btnRunWeek?.addEventListener("click", () => state.level === 2 && runWeek());
  btnPath?.addEventListener("click", () => state.level === 2 && choosePath());
  btnShop?.addEventListener("click", () => state.level === 2 && openShop());
  btnUpgradeA?.addEventListener("click", () => state.level === 2 && upgradeEfficiency());
  btnUpgradeB?.addEventListener("click", () => state.level === 2 && upgradeBrand());
  btnEnd?.addEventListener("click", () => state.level === 2 && finishNow());

  // -----------------------------
  // Init
  // -----------------------------
  state = freshState();
  applyEnvironmentForTurn();
  log(`<b>Welcome.</b> Buy supplies to begin.`);
  log(`🌤 Weather and events change demand. 🗑 Lemons can spoil each new day.`);
  renderAll(state.money);
})();
