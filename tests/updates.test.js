// Updates card: notes from his dashboards arrive with the sync.
const fs = require("fs");
const { JSDOM, VirtualConsole } = require("jsdom");
const html = fs.readFileSync(process.argv[2], "utf8");
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log("FAIL", n); } };
function open(saved, now) {
  const errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(e.message)); vc.on("error", e => errors.push(String(e)));
  const dom = new JSDOM(html, { url: "https://rohitsrn-hub.github.io/life-tracker/", runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) { w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); if (saved) w.localStorage.setItem("lifeTracker.v1", saved); w.scrollTo = () => {};
      if (now) { const R = w.Date, T = new R(now).getTime(); class D extends R { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } } w.Date = D; } } });
  return { w: dom.window, d: dom.window.document, errors };
}
const cardOf = (d, t) => [...d.querySelectorAll("section.card")].find(s => (s.querySelector("h2.ct")||{}).textContent && s.querySelector("h2.ct").textContent.trim().startsWith(t));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  { const o = open(null, "2027-01-04T09:00:00");
    ok(/Turn on automatic sync/.test(cardOf(o.d, "Updates").textContent), "empty card without sync");
    const L = o.w.LT; L.state.money.sync = { url: "https://script.google.com/macros/s/X/exec", key: "abcdef0123456789abcd", last: null, lastNew: 0, error: "" };
    o.w.fetch = async () => ({ json: async () => ({ format: "lifetracker.expenses", v: 3, items: [], updates: [
      { date: "2026-12-28", source: "Weekly dashboard", headline: "Old week", detail: "x", link: "https://claude.ai/artifact/A" },
      { date: "2027-01-03", source: "Weekly dashboard", headline: "Week 1: 4 of 6 goals moved", detail: "SARAI audit closed.", link: "https://claude.ai/artifact/A" },
      { date: "2027-01-04", source: "Market brief", headline: "Nifty flat; 2 stop-loss alerts", detail: "", link: "javascript:alert(1)" },
      { date: "2027-01-02", source: "Second Brain", headline: "12 notes filed", detail: "", link: "" },
      { date: "2027-01-03", source: "Rosh-OS", headline: "Agent router v0.3", detail: "<img src=x onerror=alert(1)>", link: "https://example.com/r" },
      { date: "2027-01-03", source: "", headline: "no source" } ] }) });
    await L.syncExpenses(true); await sleep(30);
    const c = cardOf(o.d, "Updates"), rows = [...c.querySelectorAll(".upd")];
    ok(L.state.updates.length === 5, "updates stored, bad row dropped");
    ok(rows.length === 4 && /Weekly dashboard/.test(rows[0].textContent) && /Week 1/.test(rows[0].textContent) && !/Old week/.test(c.textContent), "newest per source, weekly dashboard first");
    ok(/Second Brain/.test(rows[1].textContent) && /Rosh-OS/.test(rows[2].textContent) && /Market brief/.test(rows[3].textContent), "fixed order of sources");
    ok(rows[3].querySelector(".tag") && !rows[3].querySelector("a") && rows[0].querySelector('a[href="https://claude.ai/artifact/A"]'), "new tag; unsafe link dropped; https link kept");
    ok(!c.querySelector("img") && /4 this week/.test(c.textContent), "detail escaped; count this week");
    ok(o.errors.length === 0, "no script errors: " + o.errors.join(" | ")); }
  console.log(pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})();
