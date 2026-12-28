let currentMenu = null;

const state = {
  burger: null,
  burgerModifiers: [],
  fries: null,
  friesDoneness: null,
  friesAddOns: [],
  drink: null,
  shake: null
};

async function fetchMenu() {
  const res = await fetch("data/menu.json");
  return res.json();
}

function isAvailable(item, stateCode) {
  return !item.states || item.states.includes(stateCode);
}

function allowsModifier(burger, mod) {
  if (mod.needsCheese && burger.noCheese) return false;
  return !burger.modifiers || burger.modifiers.includes(mod.name);
}

function conflictsWith(a, b) {
  return (a.conflicts || []).includes(b.name) || (b.conflicts || []).includes(a.name);
}

function getSelectedItem(select) {
  const opt = select.options[select.selectedIndex];
  return opt && opt.value ? JSON.parse(opt.dataset.itemJson) : null;
}

function populateSelect(id, items) {
  const el = document.getElementById(id);
  const prev = el.value;
  el.innerHTML = '<option value="">-- None --</option>';
  items.forEach(item => {
    const opt = document.createElement("option");
    opt.value = item.name;
    opt.textContent = item.secret ? `${item.name} \uD83E\uDD2B` : item.name;
    opt.dataset.itemJson = JSON.stringify(item);
    el.appendChild(opt);
  });
  if ([...el.options].some(o => o.value === prev)) {
    el.value = prev;
  } else {
    el.value = "";
  }
}

function populateFriesDoneness(doneness) {
  const el = document.getElementById("friesDoneness");
  el.innerHTML = "";
  doneness.forEach(d => {
    const opt = document.createElement("option");
    opt.value = d.name;
    opt.textContent = d.secret ? `${d.name} \uD83E\uDD2B` : d.name;
    opt.dataset.itemJson = JSON.stringify(d);
    el.appendChild(opt);
  });
  el.value = "Regular";
}

function showDescription(divId, item) {
  let text = item ? (item.description || "") : "";
  if (item && item.unofficial) text += " Staff may not know this name, so the script describes it instead.";
  document.getElementById(divId).textContent = text;
}

// Checking an option unchecks anything it contradicts. Returns the checked items.
function resolveChecks(grid, changed) {
  const boxes = [...grid.querySelectorAll("input[type=checkbox]")];
  const item = cb => JSON.parse(cb.dataset.itemJson);
  if (changed.checked) {
    boxes.forEach(cb => {
      if (cb !== changed && conflictsWith(item(cb), item(changed))) cb.checked = false;
    });
  }
  return boxes.filter(cb => cb.checked).map(item);
}

function renderCheckboxGrid(containerId, items, onChangeFn) {
  const grid = document.getElementById(containerId);
  grid.innerHTML = "";
  let group = null;
  items.forEach(item => {
    if (item.group && item.group !== group) {
      group = item.group;
      const heading = document.createElement("span");
      heading.className = "subsection-label";
      heading.textContent = group;
      heading.dataset.group = group;
      grid.appendChild(heading);
    }

    const label = document.createElement("label");
    label.className = item.secret ? "modifier-item modifier-secret" : "modifier-item";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = item.name;
    cb.dataset.itemJson = JSON.stringify(item);

    const nameSpan = document.createElement("span");
    nameSpan.className = "modifier-name";
    nameSpan.textContent = item.secret ? `${item.name} \uD83E\uDD2B` : item.name;

    const descSpan = document.createElement("span");
    descSpan.className = "modifier-desc";
    descSpan.textContent = item.description || "";

    label.append(cb, nameSpan, descSpan);
    grid.appendChild(label);
  });
  grid.addEventListener("change", onChangeFn);
}

function onBurgerChange(e) {
  const item = getSelectedItem(e.target);
  state.burger = item;
  state.burgerModifiers = [];
  showDescription("burgerDescription", item);

  const grid = document.getElementById("burgerModifiers");
  const allowed = item ? currentMenu.burgerModifiers.filter(m => allowsModifier(item, m)).map(m => m.name) : [];
  grid.hidden = allowed.length === 0;
  grid.querySelectorAll("input[type=checkbox]").forEach(cb => {
    cb.checked = false;
    cb.closest("label").hidden = !allowed.includes(cb.value);
  });
  grid.querySelectorAll("[data-group]").forEach(heading => {
    heading.hidden = !currentMenu.burgerModifiers.some(m => m.group === heading.dataset.group && allowed.includes(m.name));
  });
  updateOrder();
}

function onBurgerModifierChange(e) {
  const cb = e.target;
  if (!cb.matches("input[type=checkbox]")) return;
  state.burgerModifiers = resolveChecks(e.currentTarget, cb);
  updateOrder();
}

function onFriesChange(e) {
  const item = getSelectedItem(e.target);
  state.fries = item;
  state.friesAddOns = [];
  showDescription("friesDescription", item);

  const opts = document.getElementById("friesOptions");
  opts.hidden = !item;

  if (item) {
    document.getElementById("friesDoneness").value = "Regular";
    const regularDoneness = currentMenu.friesDoneness.find(d => d.name === "Regular");
    state.friesDoneness = regularDoneness || null;
    showDescription("friesDonenessDescription", regularDoneness);
    document.getElementById("friesAddOns").querySelectorAll("input[type=checkbox]").forEach(cb => { cb.checked = false; });
  } else {
    state.friesDoneness = null;
    showDescription("friesDonenessDescription", null);
  }
  updateOrder();
}

function onFriesDonenessChange(e) {
  const item = getSelectedItem(e.target);
  state.friesDoneness = item;
  showDescription("friesDonenessDescription", item);
  updateOrder();
}

function onFriesAddOnChange(e) {
  const cb = e.target;
  if (!cb.matches("input[type=checkbox]")) return;
  state.friesAddOns = resolveChecks(e.currentTarget, cb);
  updateOrder();
}

function onDrinkChange(e) {
  state.drink = getSelectedItem(e.target);
  showDescription("drinkDescription", state.drink);
  updateOrder();
}

function onShakeChange(e) {
  state.shake = getSelectedItem(e.target);
  showDescription("shakeDescription", state.shake);
  updateOrder();
}

function onFilterChange() {
  const vegOnly = document.getElementById("vegetarianOnly").checked;
  const stateCode = document.getElementById("location").value;

  // Every drink and shake is meat-free, so the vegetarian filter only affects burgers
  populateSelect("burger", currentMenu.burgers.filter(i => !vegOnly || i.vegetarian));
  populateSelect("drink", currentMenu.drinks.filter(i => isAvailable(i, stateCode)));

  // Update state if previous selection is no longer available
  const burgerEl = document.getElementById("burger");
  if (!burgerEl.value) {
    state.burger = null;
    showDescription("burgerDescription", null);
    document.getElementById("burgerModifiers").hidden = true;
    state.burgerModifiers = [];
  }

  const drinkEl = document.getElementById("drink");
  if (!drinkEl.value) {
    state.drink = null;
    showDescription("drinkDescription", null);
  }

  document.querySelectorAll("#combos button").forEach((btn, i) => {
    const burger = currentMenu.burgers.find(b => b.name === currentMenu.combos[i].burger);
    btn.hidden = vegOnly && !burger.vegetarian;
  });

  updateOrder();
}

function onLocationChange() {
  const code = document.getElementById("location").value;
  document.getElementById("locationNote").textContent = locationNote(code);
  onFilterChange();
}

function locationNote(code) {
  if (!code) return "Pick your state to see anything that's only sold there.";
  if (code === "CA") return "Home turf. Everything below is fair game.";
  const extras = currentMenu.drinks.filter(d => d.states && d.states.includes(code)).map(d => d.name);
  return extras.length
    ? `Same menu as California, plus ${joinAnd(extras)}, which California doesn't have.`
    : "Same menu as California, so order exactly like you would there.";
}

function applyCombo(combo) {
  const setSelect = (id, name) => {
    const el = document.getElementById(id);
    el.value = name || "";
    el.dispatchEvent(new Event("change"));
  };
  const check = (gridId, names = []) => {
    document.querySelectorAll(`#${gridId} input[type=checkbox]`).forEach(cb => {
      if (names.includes(cb.value)) cb.click();
    });
  };

  setSelect("burger", combo.burger);
  check("burgerModifiers", combo.burgerModifiers);
  setSelect("fries", combo.fries);
  if (combo.friesDoneness) setSelect("friesDoneness", combo.friesDoneness);
  check("friesAddOns", combo.friesAddOns);
  setSelect("drink", combo.drink);
  setSelect("shake", combo.shake);
  document.getElementById("verbalOrder").scrollIntoView({ behavior: "smooth", block: "center" });
}

function renderCombos(combos) {
  const container = document.getElementById("combos");
  combos.forEach(combo => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "combo";

    const nameSpan = document.createElement("span");
    nameSpan.className = "modifier-name";
    nameSpan.textContent = combo.name;

    const descSpan = document.createElement("span");
    descSpan.className = "modifier-desc";
    descSpan.textContent = combo.description;

    btn.append(nameSpan, descSpan);
    btn.addEventListener("click", () => applyCombo(combo));
    container.appendChild(btn);
  });
}

function article(name) {
  return /^[aeiou]/i.test(name) ? "an" : "a";
}

function spokenName(item) {
  return item.say || `${article(item.name)} ${item.name}`;
}

function fountainTip(drink) {
  if (!drink || !drink.fountain) return "";
  return `Most stores hand you a cup to fill at the fountain: ${drink.fill || drink.name}. ` +
    `If they pour it for you, like at the drive-thru, ask for "${spokenName(drink)}".`;
}

function joinAnd(arr) {
  if (arr.length === 0) return "";
  if (arr.length === 1) return arr[0];
  if (arr.length === 2) return `${arr[0]} and ${arr[1]}`;
  return `${arr.slice(0, -1).join(", ")}, and ${arr[arr.length - 1]}`;
}

function generateVerbalOrder() {
  const parts = [];

  if (state.burger) {
    const styles = state.burgerModifiers.filter(m => m.category === "style").map(m => m.name);
    const adds   = state.burgerModifiers.filter(m => m.category === "add").map(m => m.name.toLowerCase());
    const removes = state.burgerModifiers.filter(m => m.category === "remove").map(m => m.name.toLowerCase());

    let burgerStr = spokenName(state.burger);
    if (styles.length) burgerStr += `, ${styles.join(", ")}`;
    if (adds.length)   burgerStr += `, with ${joinAnd(adds)}`;
    if (removes.length) burgerStr += `, ${removes.join(", ")}`;
    parts.push(burgerStr);
  }

  if (state.fries) {
    const style = state.friesAddOns.find(a => a.category === "style");
    const adds = state.friesAddOns.filter(a => a.category === "add").map(a => a.name.toLowerCase());

    let friesStr = "fries";
    if (style) friesStr = style.name === "Cheese" ? "cheese fries" : `${style.name} fries`;
    if (state.friesDoneness.name !== "Regular") friesStr += ` ${state.friesDoneness.name.toLowerCase()}`;
    if (adds.length) friesStr += ` with ${joinAnd(adds)}`;
    parts.push(friesStr);
  }

  if (state.drink) {
    parts.push(state.drink.fountain ? "a drink" : spokenName(state.drink));
  }

  if (state.shake) {
    parts.push(spokenName(state.shake));
  }

  if (parts.length === 0) return null;
  if (parts.length === 1) return `Can I get ${parts[0]}?`;
  if (parts.length === 2) {
    const comma = parts[0].includes(",") ? "," : "";
    return `Can I get ${parts[0]}${comma} and ${parts[1]}?`;
  }
  const last = parts.pop();
  return `Can I get ${parts.join(", ")}, and ${last}?`;
}

function updateOrder() {
  const lines = [];

  if (state.burger) {
    lines.push(`Burger: ${state.burger.name}`);
    state.burgerModifiers.forEach(mod => {
      lines.push(`  + ${mod.name}`);
    });
    lines.push("");
  }

  if (state.fries) {
    const donenessStr = state.friesDoneness && state.friesDoneness.name !== "Regular"
      ? `, ${state.friesDoneness.name}`
      : "";
    lines.push(`${state.fries.name}${donenessStr}`);
    state.friesAddOns.forEach(addOn => {
      lines.push(`  + ${addOn.name}`);
    });
    lines.push("");
  }

  if (state.drink) {
    lines.push(`Drink: ${state.drink.name}`);
    lines.push("");
  }

  if (state.shake) {
    lines.push(`Shake: ${state.shake.name}`);
    lines.push("");
  }

  const out = document.getElementById("orderOutput");
  if (lines.length === 0) {
    out.textContent = "Select items to build your order...";
  } else {
    out.textContent =
      `*** IN-N-OUT ORDER ***\n\n` +
      lines.join("\n") +
      `\n` +
      `"That's ready in a few!"`;
  }

  const verbal = generateVerbalOrder();
  const verbalBox = document.getElementById("verbalOrder");
  if (verbal) {
    document.getElementById("verbalText").textContent = verbal;
    document.getElementById("fountainTip").textContent = fountainTip(state.drink);
    verbalBox.hidden = false;
  } else {
    verbalBox.hidden = true;
  }

  const receipt = document.querySelector(".receipt");
  receipt.classList.remove("animate");
  void receipt.offsetWidth;
  receipt.classList.add("animate");
}

function attachEvents() {
  document.getElementById("burger").addEventListener("change", onBurgerChange);
  document.getElementById("fries").addEventListener("change", onFriesChange);
  document.getElementById("friesDoneness").addEventListener("change", onFriesDonenessChange);
  document.getElementById("drink").addEventListener("change", onDrinkChange);
  document.getElementById("shake").addEventListener("change", onShakeChange);
  document.getElementById("vegetarianOnly").addEventListener("change", onFilterChange);
  document.getElementById("location").addEventListener("change", onLocationChange);
}

document.addEventListener("DOMContentLoaded", async () => {
  currentMenu = await fetchMenu();

  currentMenu.states.forEach(s => document.getElementById("location").add(new Option(s.name, s.code)));
  renderCombos(currentMenu.combos);
  populateSelect("fries", currentMenu.fries);
  populateSelect("shake", currentMenu.shakes);
  populateFriesDoneness(currentMenu.friesDoneness);

  renderCheckboxGrid("burgerModifiers", currentMenu.burgerModifiers, onBurgerModifierChange);
  renderCheckboxGrid("friesAddOns", currentMenu.friesAddOns, onFriesAddOnChange);

  attachEvents();
  onLocationChange();
});
