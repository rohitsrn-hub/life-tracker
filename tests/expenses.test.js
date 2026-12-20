// Expenses card: quick add, cap, statement and expense-file import, setup, year view.
const fs = require("fs");
const { JSDOM, VirtualConsole } = require("jsdom");
const html = fs.readFileSync(process.argv[2], "utf8");
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.log("FAIL", name); } };
function open(saved) {
  const errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(e.message)); vc.on("error", e => errors.push(String(e)));
  const dom = new JSDOM(html, { url: "https://rohitsrn-hub.github.io/life-tracker/", runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) { w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); if (saved) w.localStorage.setItem("lifeTracker.v1", saved); w.scrollTo = () => {}; w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {}; w.DecompressionStream = globalThis.DecompressionStream; w.Response = globalThis.Response; w.TextDecoder = globalThis.TextDecoder; } });
  return { w: dom.window, d: dom.window.document, errors };
}
const click = (w, el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
const change = (w, el, v) => { el.value = v; el.dispatchEvent(new w.Event("change", { bubbles: true })); };
const q = (d, s) => d.querySelector(s);
const cardOf = (d, t) => [...d.querySelectorAll("section.card")].find(s => (s.querySelector("h2.ct")||{}).textContent && s.querySelector("h2.ct").textContent.trim().startsWith(t));
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function upload(w, d, name, text, wait) {
  const inp = q(d, "#expFile"); Object.defineProperty(inp, "files", { value: [new w.File([text], name)], configurable: true });
  inp.dispatchEvent(new w.Event("change", { bubbles: true })); await sleep(wait || 60);
}
const FIX = require("path").join(__dirname, "fixtures") + "/";
(async () => {
  let { w, d, errors } = open();
  const LT = w.LT, tk = LT.keyOf(new Date()), ym = tk.slice(0, 7);
  const [Y, M] = ym.split("-");
  // dates
  ok(LT.parseAnyDate("05/12/2026") === "2026-12-05", "dd/mm/yyyy");
  ok(LT.parseAnyDate("15-Dec-2026") === "2026-12-15", "dd-Mon-yyyy");
  ok(LT.parseAnyDate("2027-01-03") === "2027-01-03", "iso date");
  ok(LT.parseAnyDate("3 Jan 27") === "2027-01-03", "d Mon yy");
  ok(LT.parseAnyDate("31/02/2026") === null && LT.parseAnyDate("hello") === null, "bad dates rejected");
  ok(LT.parseMoney("1,234.50") === 1234.5 && LT.parseMoney("₹ 500 Dr") === 500 && LT.parseMoney("(200)") === -200 && isNaN(LT.parseMoney("abc")), "money parsing");
  ok(LT.expCat("UPI/SWIGGY/123") === "Eating out" && LT.expCat("UPI/ramesh/pay") === "Transfers" && LT.expCat("AMAZON PAY") === "Shopping" && LT.expCat("xyz") === "Other", "auto categories");
  // card present
  let c = cardOf(d, "Expenses");
  ok(c && c.textContent.includes("Set a monthly cap"), "expenses card shows with cap hint");
  // quick add
  c.querySelector('[name="expamt"]').value = "250"; c.querySelector('[name="expcat"]').value = "Eating out"; c.querySelector('[name="expnote"]').value = "Lunch";
  click(w, c.querySelector('[data-act="exp-add"]'));
  ok(LT.state.expenses.length === 1 && LT.state.expenses[0].amount === 250 && LT.state.expenses[0].cat === "Eating out", "quick add");
  c = cardOf(d, "Expenses");
  ok(c.textContent.includes("₹250") && c.textContent.includes("Lunch"), "card shows the spend");
  click(w, cardOf(d, "Expenses").querySelector('[data-act="exp-add"]'));
  ok(LT.state.expenses.length === 1, "empty amount ignored");
  // cap in Me
  click(w, q(d, '[data-act="tab"][data-tab="me"]'));
  change(w, q(d, '[data-ch="exp-cap"]'), "30000");
  ok(LT.state.money.cap === 30000, "cap saved");
  click(w, q(d, '[data-act="tab"][data-tab="today"]'));
  c = cardOf(d, "Expenses");
  ok(c.textContent.includes("₹29,750 left of ₹30,000") && c.textContent.includes("1% of cap"), "cap progress shown");
  // ICICI-style savings statement CSV with preamble
  const d1 = "02/" + M + "/" + Y, d2 = "03/" + M + "/" + Y;
  const csv = `ICICI Bank,,,,,,,\nAccount Number,XXXX1234,,,,,,\n,,,,,,,\nS No.,Value Date,Transaction Date,Cheque Number,Transaction Remarks,Withdrawal Amount (INR ),Deposit Amount (INR ),Balance (INR )\n1,${d1},${d1},-,UPI/SWIGGY/4471/food,"1,234.50",0.00,"10,000.00"\n2,${d1},${d1},-,AUTO SWEEP TO FD,"5,000.00",0.00,"5,000.00"\n3,${d2},${d2},-,SALARY CREDIT,0.00,"80,000.00","85,000.00"\n4,${d2},${d2},-,AMAZON PAY INDIA,899.00,0.00,"84,101.00"\n5,${d2},${d2},-,AMAZON PAY INDIA,899.00,0.00,"83,202.00"\n`;
  await upload(w, d, "OpTransactionHistory.csv", csv);
  c = cardOf(d, "Expenses");
  const pv = c.querySelector(".preview");
  ok(pv && /Add 3 expenses/.test(pv.textContent) && pv.textContent.includes("₹3,033") && pv.textContent.includes("skip words") && pv.textContent.includes("money coming in"), "statement preview: " + (pv && pv.textContent));
  ok(LT.state.expenses.length === 1, "nothing added before confirm");
  click(w, pv.querySelector('[data-act="exp-apply"]'));
  ok(LT.state.expenses.length === 4 && LT.state.expenses.filter(e => e.note.includes("AMAZON")).length === 2, "statement applied, identical rows both kept");
  ok(LT.state.expenses.find(e => e.note.includes("SWIGGY")).cat === "Eating out" && LT.state.expenses.find(e => e.note.includes("AMAZON")).cat === "Shopping", "imported rows categorised");
  // re-import is a no-op
  await upload(w, d, "OpTransactionHistory.csv", csv);
  c = cardOf(d, "Expenses");
  ok(/Add nothing new/.test(c.querySelector(".preview").textContent) && /3 already imported/.test(c.querySelector(".preview").textContent) && !c.querySelector('[data-act="exp-apply"]'), "re-import skips duplicates");
  click(w, c.querySelector('[data-act="exp-cancel"]'));
  ok(!cardOf(d, "Expenses").querySelector(".preview"), "preview closes");
  // credit card CSV with Cr suffix and Mon dates
  const cc = `Date,Transaction Details,Amount (in Rs.)\n05-${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+M-1]}-${Y},NETFLIX.COM,649.00\n06-${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+M-1]}-${Y},PAYMENT RECEIVED,"5,000.00 Cr"\n`;
  let pl = LT.planExpenses(cc, "cc.csv");
  ok(pl.items.length === 1 && pl.items[0].cat === "Subscriptions" && pl.lines.some(l => /money coming in/.test(l)), "card statement: debits only");
  // expense file (feed) with refs
  const feed = JSON.stringify({ format: "lifetracker.expenses", generatedAt: new Date().toISOString(), items: [{ date: tk, amount: 120, note: "Chai", cat: "Eating out", ref: "a1" }, { date: tk, amount: 80, note: "Auto", ref: "a2" }, { date: "bad", amount: 5 }] });
  pl = LT.planExpenses(feed, "feed.json");
  ok(pl.kind === "expense file" && pl.items.length === 2 && pl.items[1].cat === "Other", "expense file planned");
  LT.applyExpenses(pl);
  ok(LT.planExpenses(feed).items.length === 0, "expense file refs dedupe");
  let threw = ""; try { LT.planExpenses("hello,world\n1,2", "x.csv"); } catch (e) { threw = e.message; }
  ok(/couldn't find the columns/.test(threw), "bad csv rejected");
  threw = ""; try { LT.planExpenses('{"format":"other"}'); } catch (e) { threw = e.message; }
  ok(/isn't an expense file/.test(threw), "wrong json rejected");
  await upload(w, d, "statement.xls", "binary");
  ok(/can't be read here/.test(cardOf(d, "Expenses").querySelector(".preview").textContent), "old .xls asks for xlsx or CSV");
  // undo of an import
  click(w, cardOf(d, "Expenses").querySelector('[data-act="exp-cancel"]'));
  // delete one
  const n0 = LT.state.expenses.length;
  click(w, cardOf(d, "Expenses").querySelector('[data-act="exp-del"]'));
  ok(LT.state.expenses.length === n0 - 1, "delete a spend");
  // year view
  click(w, q(d, '[data-act="tab"][data-tab="year"]'));
  const yc = cardOf(d, "Spending in");
  ok(yc && (Y === "2027" ? yc.textContent.includes("Eating out") : yc.textContent.includes("lands here")), "year spending card follows planner year");
  // setup cap
  const st = LT.parseSetup('{"lifeTracker":1,"spendCap":45000}');
  ok(st.lines.some(l => l.includes("₹45,000")) && st.plan.spendCap === 45000, "setup reads spending cap");
  // hide card
  click(w, q(d, '[data-act="tab"][data-tab="me"]'));
  change(w, q(d, '[data-ch="card-toggle"][data-k="money"]'), "");
  q(d, '[data-ch="card-toggle"][data-k="money"]').checked = false; q(d, '[data-ch="card-toggle"][data-k="money"]').dispatchEvent(new w.Event("change", { bubbles: true }));
  click(w, q(d, '[data-act="tab"][data-tab="today"]'));
  ok(!cardOf(d, "Expenses"), "expenses card can be hidden");
  // persistence + migration filter
  const saved = JSON.parse(w.localStorage.getItem("lifeTracker.v1"));
  saved.expenses.push({ id: "bad", date: "nope", amount: 5 }, { id: "neg", date: tk, amount: -3 });
  const o2 = open(JSON.stringify(saved));
  ok(o2.w.LT.state.expenses.length === saved.expenses.length - 2 && o2.w.LT.state.money.cap === 30000, "reload keeps expenses, drops broken rows");
  const o3 = open(JSON.stringify({ version: 2, settings: {}, days: {} }));
  ok(Array.isArray(o3.w.LT.state.expenses) && o3.w.LT.state.money.skip.includes("sweep"), "older data gains expenses");
  ok(errors.length === 0 && o2.errors.length === 0, "no script errors: " + errors.concat(o2.errors).join(" | "));
  // balance scale: last month left, this month right
  { const t = new Date(), lm = new Date(t.getFullYear(), t.getMonth()-1, 5), k0 = (d) => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
    const tk2 = k0(new Date(t.getFullYear(), t.getMonth(), 1)), lk = k0(lm);
    const seed = { version: 2, settings: {}, days: {}, money: { cap: 0, skip: "" }, expenses: [
      { id: "a", date: lk, amount: 1000, cat: "Eating out", note: "UPI/SWIGGY/1", src: "import" },
      { id: "b", date: lk, amount: 5000, cat: "Groceries", note: "BIGBASKET", src: "import" },
      { id: "c", date: tk2, amount: 1500, cat: "Eating out", note: "UPI/SWIGGY/2", src: "import" },
      { id: "d", date: tk2, amount: 1000, cat: "Groceries", note: "BIGBASKET", src: "import" } ] };
    const o6 = open(JSON.stringify(seed)); const d6 = o6.d, w6 = o6.w;
    const mc = cardOf(d6, "Expenses"), beam = mc.querySelector(".scale.big .sc-beam");
    const ang = parseFloat(beam.dataset.to.match(/-?[\d.]+/)[0]);
    ok(beam && ang < 0 && !mc.querySelector(".scale.big .sc-warn") && /left before you pass/.test(mc.textContent), "total under last month: tilts to last month, no warning (" + ang + ")");
    const tiles = [...mc.querySelectorAll(".sc-tile")];
    ok(tiles.length === 2 && tiles.some(x => x.classList.contains("st-over") && /Eating out/.test(x.textContent)) && tiles.some(x => x.classList.contains("st-calm") && /Groceries/.test(x.textContent)), "category tiles show over and calm");
    ok(/1 past/.test(mc.textContent), "count of categories past last month");
    click(w6, tiles.find(x => /Eating out/.test(x.textContent)));
    const mc2 = cardOf(d6, "Expenses"), b2 = mc2.querySelector(".scale.big .sc-beam"), a2 = parseFloat(b2.dataset.to.match(/-?[\d.]+/)[0]);
    ok(a2 > 0 && mc2.querySelector(".scale.big .sc-warn") && mc2.querySelector(".scale-box.st-over") && /₹500 over/.test(mc2.textContent), "selected category over: tilts right, warning and red");
    ok(Math.abs(a2 - 14 * (500 / 1500)) < 0.05, "tilt grows with the gap");
    click(w6, mc2.querySelector('[data-act="scale-cat"][data-k=""]'));
    ok(!cardOf(d6, "Expenses").querySelector(".sc-tile.on"), "show all resets");
    // learned categories: an alert for SWIGGY takes his tracker's category
    const pl6 = w6.LT.planExpenses(JSON.stringify({ format: "lifetracker.expenses", items: [{ date: tk2, amount: 99, note: "UPI/SWIGGY/9", ref: "q" }, { date: tk2, amount: 50, note: "BIGBASKET ORDER", ref: "r" }] }));
    ok(pl6.items[0].cat === "Eating out" && pl6.items[1].cat === "Groceries", "alerts reuse tracker categories");
    // quick add list offers his categories first
    const opts = [...cardOf(d6, "Expenses").querySelectorAll('[name="expcat"] option')].map(o => o.textContent);
    ok(opts[0] === "Groceries" && opts.includes("Eating out") && opts.includes("Transport"), "category list starts with his own");
    // no last month data
    const o7 = open(JSON.stringify({ version: 2, settings: {}, days: {}, expenses: [{ id: "z", date: tk2, amount: 40, cat: "Other", note: "x" }] }));
    ok(/Import your .* tracker to fill the left pan/.test(cardOf(o7.d, "Expenses").textContent), "asks for last month when missing");
    ok(o6.errors.length === 0 && o7.errors.length === 0, "no script errors in scale run"); }
  // paste an expense file in Me
  { const o5 = open(); click(o5.w, q(o5.d, '[data-act="tab"][data-tab="me"]'));
    q(o5.d, '[name="exppaste"]').value = 'Here you go:\n```json\n' + JSON.stringify({ format: "lifetracker.expenses", items: [{ date: "2027-01-02", amount: 300, note: "Petrol HPCL", ref: "p1" }] }) + '\n```';
    click(o5.w, q(o5.d, '[data-act="exp-paste"]'));
    const pv5 = q(o5.d, ".preview"); ok(pv5 && /Add 1 expense\b/.test(pv5.textContent), "paste preview");
    click(o5.w, pv5.querySelector('[data-act="exp-apply"]'));
    ok(o5.w.LT.state.expenses.length === 1 && o5.w.LT.state.expenses[0].cat === "Transport" && o5.w.LT.state.expenses[0].src === "feed", "pasted expense file applied");
    click(o5.w, q(o5.d, '[data-act="exp-paste"]')); ok(/Paste/.test(q(o5.d, "#toast").textContent), "empty paste asks for text"); }
  // Excel tracker: picks the data sheet, keeps his categories, replaces daily alert entries in its date range
  { const o4 = open(); const L4 = o4.w.LT;
    L4.applyExpenses(L4.planExpenses(JSON.stringify({ format: "lifetracker.expenses", items: [{ date: "2027-01-03", amount: 450, note: "SWIGGY alert", ref: "x1" }, { date: "2027-01-09", amount: 99, note: "later alert", ref: "x2" }] })));
    await upload(o4.w, o4.d, "tracker.xlsx", new Uint8Array(fs.readFileSync(FIX + "tracker.xlsx")), 400);
    const pv4 = cardOf(o4.d, "Expenses").querySelector(".preview"), t4 = pv4 ? pv4.textContent : "";
    ok(/Read the sheet "Data Input"/.test(t4) && /Add 3 expenses/.test(t4) && /Replace 1 daily alert/.test(t4) && /money coming in/.test(t4) && /skip words/.test(t4), "xlsx preview: " + t4);
    click(o4.w, pv4.querySelector('[data-act="exp-apply"]'));
    const ex = L4.state.expenses;
    ok(ex.length === 4 && !ex.some(e => e.note === "SWIGGY alert") && ex.some(e => e.note === "later alert"), "statement replaced only overlapping alert entries");
    ok(ex.find(e => /SWIGGY/.test(e.note)).cat === "Eating out" && ex.find(e => /RAMESH/.test(e.note)).cat === "Rent - landlord" && ex.find(e => /AMAZON/.test(e.note)).cat === "Shopping", "keeps tracker categories, fills blanks");
    ok(ex.find(e => /SWIGGY/.test(e.note)).amount === 450.5 && ex.find(e => /SWIGGY/.test(e.note)).date === "2027-01-03", "excel dates and amounts read");
    await upload(o4.w, o4.d, "bad.xlsx", new Uint8Array(fs.readFileSync(FIX + "bad.xlsx")), 400);
    ok(/couldn't find/.test(cardOf(o4.d, "Expenses").querySelector(".preview").textContent), "workbook without columns rejected");
    await upload(o4.w, o4.d, "junk.xlsx", "not a zip", 200);
    ok(/couldn't be opened/.test(cardOf(o4.d, "Expenses").querySelector(".preview").textContent), "broken xlsx rejected");
    ok(o4.errors.length === 0, "no script errors in xlsx run: " + o4.errors.join(" | ")); }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
