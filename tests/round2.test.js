// Round 2 setup: weight card, check times, savings goal.
const fs = require("fs");
const { JSDOM, VirtualConsole } = require("jsdom");
const html = fs.readFileSync(process.argv[2], "utf8");
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.log("FAIL", name); } };
function open(saved, now) {
  const errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(e.message)); vc.on("error", e => errors.push(String(e)));
  const dom = new JSDOM(html, { url: "https://rohitsrn-hub.github.io/life-tracker/", runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) { w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); if (saved) w.localStorage.setItem("lifeTracker.v1", saved); w.scrollTo = () => {};
      if (now) { const R = w.Date, T = new R(now).getTime(); class D extends R { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } } w.Date = D; } } });
  return { w: dom.window, d: dom.window.document, errors };
}
const click = (w, el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
const change = (w, el, v) => { el.value = v; el.dispatchEvent(new w.Event("change", { bubbles: true })); };
const q = (d, s) => d.querySelector(s);
const cardOf = (d, t) => [...d.querySelectorAll("section.card")].find(s => (s.querySelector("h2.ct")||{}).textContent && s.querySelector("h2.ct").textContent.trim().startsWith(t));
const code = { lifeTracker: 1, habits: [{ name: "Morning juice and dry fruits", days: "daily" }, { name: "10 push-ups and 15 sit-ups", days: "daily" }],
  repeats: [{ text: "Badminton (till 7 pm)", time: "17:00", days: "daily" }, { text: "Office (till 2:30 pm)", time: "09:00", days: "weekdays" }],
  checks: [{ name: "Sales files uploaded", time: "19:00" }], saveGoal: 10000, income: 60000, weight: { start: 90, goal: 80, by: "2027-06-30", day: "sun" } };
// Sunday 3 Jan 2027, 19:30 local
{ const o = open(null, "2027-01-03T19:30:00"); const L = o.w.LT;
  const r = L.parseSetup(JSON.stringify(code));
  ok(r.lines.some(l => /Sales files uploaded \(by 7(:00)? ?pm\)/i.test(l)) && r.lines.some(l => /Add 2 habits/.test(l)) && r.lines.some(l => /Add 2 repeating items/.test(l)) && r.lines.some(l => /save ₹10,000/.test(l)) && r.lines.some(l => /90 kg to 80 kg.*every Sunday/.test(l)), "preview lines: " + r.lines.join(" | "));
  L.applySetup(r.plan); o.w.localStorage.setItem("lifeTracker.v1", JSON.stringify(L.state));
  const s = L.state;
  ok(s.habits.length === 2 && s.repeats.length === 2 && s.checks[0].time === "19:00", "habits, repeats, check time applied");
  ok(s.money.save === 10000 && s.money.income === 60000 && L.capOf() === 50000, "income minus savings gives the spending limit");
  ok(s.weight.start === 90 && s.weight.goal === 80 && s.weight.day === 0 && s.weight.by === "2027-06-30", "weight settings applied");
}
{ const saved = JSON.stringify(Object.assign(JSON.parse(JSON.stringify({ version: 2, settings: {}, days: {} })), { checks: [{ id: "c1", name: "Sales files uploaded", time: "19:00" }, { id: "c2", name: "Late one" }], money: { cap: 0, save: 10000, income: 60000 }, weight: { start: 90, goal: 80, by: "2027-06-30", day: 0 }, weights: [] }));
  const o = open(saved, "2027-01-03T19:30:00"), d = o.d, w = o.w;
  const ch = cardOf(d, "Daily checks"), rows = [...ch.querySelectorAll(".check")];
  ok(rows[0].classList.contains("late") && /by 7/.test(rows[0].textContent) && !rows[1].classList.contains("late"), "check with 7 pm time is late at 7:30, default one is not");
  const wc = cardOf(d, "Weight");
  ok(wc && /Sunday weigh-in/.test(wc.textContent) && /weigh-in today/.test(wc.textContent), "weigh-in prompt on Sunday");
  wc.querySelector('[name="wkg"]').value = "89.4"; click(w, wc.querySelector('[data-act="wt-log"]'));
  const wc2 = cardOf(d, "Weight");
  ok(w.LT.state.weights.length === 1 && /89\.4 kg/.test(wc2.textContent) && /−0\.6 kg/.test(wc2.textContent) && /9\.4 kg/.test(wc2.textContent) && !/Sunday weigh-in\./.test(wc2.textContent), "log weight: now, change, to go; prompt gone");
  ok(/a week to reach 80 kg/.test(wc2.textContent), "weekly pace to goal date");
  const mc = cardOf(d, "Expenses");
  ok(/left of ₹50,000/.test(mc.textContent) && /₹10,000 stays saved/.test(mc.textContent), "expenses card uses income minus savings");
  click(w, q(d, '[data-act="tab"][data-tab="me"]'));
  const inc = q(d, '[data-ch="exp-income"]'), sv = q(d, '[data-ch="exp-save"]'), ct = q(d, '[data-ch="chk-time"]'), wd = q(d, '[data-ch="wt-set"][data-k="day"]');
  ok(inc && sv && ct && wd && inc.value === "60000" && ct.value === "19:00" && wd.value === "0", "Me shows income, saving, check time, weigh-in day");
  change(w, q(d, '[data-ch="exp-income"]'), "70000"); ok(w.LT.capOf() === 60000, "changing income updates the limit");
  change(w, q(d, '[data-ch="chk-time"]'), "18:30"); ok(w.LT.state.checks[0].time === "18:30", "check time edits");
  change(w, q(d, '[data-ch="wt-set"][data-k="goal"]'), "78"); ok(w.LT.state.weight.goal === 78, "goal edits");
  ok(o.errors.length === 0, "no script errors: " + o.errors.join(" | "));
}
// Monday, no prompt; savings without income asks for income
{ const saved = JSON.stringify({ version: 2, settings: {}, days: {}, money: { save: 10000 }, weight: { day: 0 }, weights: [{ date: "2027-01-03", kg: 90 }] });
  const o = open(saved, "2027-01-04T08:00:00");
  ok(!/weigh-in\./.test(cardOf(o.d, "Weight").textContent), "no prompt on Monday");
  ok(/Add your monthly income/.test(cardOf(o.d, "Expenses").textContent), "asks for income when only a saving goal is set");
  ok(o.errors.length === 0, "no script errors (2)"); }
console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
