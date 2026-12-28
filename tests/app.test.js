const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const menu = JSON.parse(fs.readFileSync(path.join(root, "data/menu.json"), "utf8"));
const ctx = vm.createContext({ document: { addEventListener() {} } });
vm.runInContext(
  fs.readFileSync(path.join(root, "assets/js/app.js"), "utf8") +
    "\nthis.app = { state, isAvailable, allowsModifier, conflictsWith, generateVerbalOrder, fountainTip };",
  ctx
);
const app = ctx.app;

const find = (key, name) => {
  const item = menu[key].find(i => i.name === name);
  assert.ok(item, `${key} has no "${name}"`);
  return item;
};

function say(order) {
  app.state.burger = order.burger ? find("burgers", order.burger) : null;
  app.state.burgerModifiers = (order.burgerModifiers || []).map(n => find("burgerModifiers", n));
  app.state.fries = order.fries ? find("fries", order.fries) : null;
  app.state.friesDoneness = order.fries ? find("friesDoneness", order.friesDoneness || "Regular") : null;
  app.state.friesAddOns = (order.friesAddOns || []).map(n => find("friesAddOns", n));
  app.state.drink = order.drink ? find("drinks", order.drink) : null;
  app.state.shake = order.shake ? find("shakes", order.shake) : null;
  return app.generateVerbalOrder();
}

test("menu has no prices and no Roadkill Fries item", () => {
  assert.ok(!JSON.stringify(menu).includes('"price"'));
  assert.ok(!menu.friesAddOns.some(a => a.name === "Roadkill"));
});

test("every modifier reference points at a real modifier", () => {
  menu.burgers.forEach(b => (b.modifiers || []).forEach(n => find("burgerModifiers", n)));
  ["burgerModifiers", "friesAddOns"].forEach(key =>
    menu[key].forEach(m => (m.conflicts || []).forEach(n => find(key, n))));
});

test("every combo is orderable in every state", () => {
  menu.combos.forEach(c => {
    assert.ok(say(c), c.name);
    const burger = find("burgers", c.burger);
    const mods = app.state.burgerModifiers;
    mods.forEach(m => assert.ok(app.allowsModifier(burger, m), `${c.name}: ${m.name}`));
    mods.forEach(a => mods.forEach(b => assert.ok(!app.conflictsWith(a, b), c.name)));
    [app.state.drink, app.state.shake].filter(Boolean).forEach(i =>
      menu.states.forEach(s => assert.ok(app.isAvailable(i, s.code), c.name)));
  });
});

test("sweet tea is only available in Texas and Tennessee", () => {
  const tea = find("drinks", "Iced Tea (Sweet)");
  const codes = menu.states.filter(s => app.isAvailable(tea, s.code)).map(s => s.code);
  assert.deepStrictEqual(codes.sort(), ["TN", "TX"]);
  assert.ok(app.isAvailable(find("drinks", "Coke"), "CA"));
});

test("conflicts apply in both directions", () => {
  const a = find("burgerModifiers", "Pickles");
  const b = find("burgerModifiers", "No Pickles");
  assert.ok(app.conflictsWith(a, b));
  assert.ok(app.conflictsWith(b, a));
  assert.ok(!app.conflictsWith(a, find("burgerModifiers", "No Tomato")));
});

test("bunless burgers do not offer bun options", () => {
  const dutchman = find("burgers", "Flying Dutchman");
  assert.ok(!app.allowsModifier(dutchman, find("burgerModifiers", "Protein Style")));
  assert.ok(app.allowsModifier(dutchman, find("burgerModifiers", "Animal Style")));
  assert.ok(app.allowsModifier(find("burgers", "Hamburger"), find("burgerModifiers", "Protein Style")));
});

test("onion styles can be mixed, but not with No Onions", () => {
  const onions = ["Whole Raw Onion", "Chopped Raw Onion", "Grilled Onions", "Whole Grilled Onions"]
    .map(n => find("burgerModifiers", n));
  onions.forEach(a => {
    onions.forEach(b => assert.ok(!app.conflictsWith(a, b)));
    assert.ok(app.conflictsWith(a, find("burgerModifiers", "No Onions")));
  });
});

test("cheese options need a burger with cheese", () => {
  ["Extra Cheese", "Cold Cheese"].forEach(n => {
    const mod = find("burgerModifiers", n);
    assert.ok(!app.allowsModifier(find("burgers", "Hamburger"), mod));
    assert.ok(app.allowsModifier(find("burgers", "Cheeseburger"), mod));
  });
});

test("fountain tip says what to fill, and what to ask for if staff pour it", () => {
  assert.strictEqual(app.fountainTip(find("drinks", "Lemon-Up")),
    "Most stores hand you a cup to fill at the fountain: half pink lemonade, half 7UP. " +
    "If they pour it for you, like at the drive-thru, ask for \"a drink that's half pink lemonade, half 7UP\".");
  assert.strictEqual(app.fountainTip(find("drinks", "Coffee")), "");
  assert.strictEqual(app.fountainTip(null), "");
});

test("spoken orders", () => {
  assert.strictEqual(say({}), null);
  assert.strictEqual(
    say(menu.combos.find(c => c.name === "The Californian")),
    "Can I get a Double-Double, Animal Style, fries well-done, and a Neapolitan shake?");
  assert.strictEqual(
    say({ burger: "Cheeseburger", burgerModifiers: ["Chopped Chilies", "No Tomato", "No Lettuce"], fries: "Fries" }),
    "Can I get a Cheeseburger, with chopped chilies, no tomato, no lettuce, and fries?");
  assert.strictEqual(
    say({ fries: "Fries", friesDoneness: "Well-Done", friesAddOns: ["Animal Style", "Chopped Chilies"] }),
    "Can I get Animal Style fries well-done with chopped chilies?");
  assert.strictEqual(say({ drink: "Lemon-Up" }), "Can I get a drink?");
  assert.strictEqual(say({ drink: "Root Beer Float" }), "Can I get a root beer float?");
  assert.strictEqual(say({ fries: "Fries", friesAddOns: ["Cheese"] }), "Can I get cheese fries?");
});
