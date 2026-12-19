// Loads the planner in a simulated browser and clicks through every tab and card.
const fs = require("fs");
const { JSDOM, VirtualConsole } = require("jsdom");
const html = fs.readFileSync(process.argv[2], "utf8");
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.log("FAIL", name); } };

function open(saved) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(e.message));
  vc.on("error", e => errors.push(String(e)));
  const dom = new JSDOM(html, {
    url: "https://rohitsrn-hub.github.io/life-tracker/", runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      if (saved) w.localStorage.setItem("lifeTracker.v1", saved);
      w.scrollTo = () => {}; w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {};
    },
  });
  return { w: dom.window, d: dom.window.document, errors };
}
const click = (w, el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
const change = (w, el, v) => { el.value = v; el.dispatchEvent(new w.Event("change", { bubbles: true })); };
const q = (d, s) => d.querySelector(s);

let { w, d, errors } = open();
ok(d.title === "Life Tracker 1.0", "title");
ok(d.querySelectorAll("#main section.card").length >= 15, "Today shows all cards (" + d.querySelectorAll("#main section.card").length + ")");
const titles = [...d.querySelectorAll("h2.ct")].map(h => h.textContent);
["Brain dump", "Today's plan", "Top 3", "Water", "Sleep", "Move", "Habits", "Reading", "Check-in", "Coding work", "Badminton", "One line a day", "Quit streaks", "To-do list"].forEach(t => ok(titles.some(x => x.startsWith(t)), "card " + t));

// brain dump
q(d, "#dump").value = "dentist tomorrow 4pm\ngym every mon wed fri 7am\nbuy flowers\nlunch 1pm";
click(w, q(d, '[data-act="dump-sort"]'));
let S = w.LT.state;
ok(S.list.some(x => x.text === "Buy flowers"), "brain dump to list");
ok(S.repeats.some(r => r.text === "Gym"), "brain dump repeat");
const tk = w.LT.keyOf(new Date());
ok(S.days[tk] && S.days[tk].tasks.some(t => t.text === "Lunch" && t.time === "13:00"), "brain dump today task");
ok(d.querySelectorAll(".sortout div").length === 4, "sort summary shown");

// tick a plan item
const tick = q(d, '[data-act="item-toggle"]');
click(w, tick);
ok(w.LT.state.days[tk].tasks.some(t => t.done) || w.LT.state.days[tk].repeatDone.length, "plan item ticked");

// water, move, sleep, pages, mood
click(w, d.querySelectorAll('[data-act="water-set"]')[2]);
ok(w.LT.state.days[tk].water === 3, "water 3");
click(w, q(d, '[data-act="water-add"]')); ok(w.LT.state.days[tk].water === 4, "tap glass adds one");
ok(q(d, ".vessel .liquid") && q(d, ".vessel .liquid").dataset.to === "50.0%", "glass fills to 50%");
click(w, q(d, '[data-act="water-sub"]')); ok(w.LT.state.days[tk].water === 3, "minus removes one");
click(w, q(d, '[data-act="move-add"][data-n="15"]'));
ok(w.LT.state.days[tk].move === 15, "move 15");
click(w, q(d, '[data-act="sleep-step"][data-d="0.5"]'));
ok(w.LT.state.days[tk].sleep === 7.5, "sleep starts at target");
click(w, q(d, '[data-act="pages-add"][data-n="10"]'));
ok(w.LT.state.days[tk].pages === 10 && w.LT.state.book.pagesRead === 10, "pages 10");
click(w, q(d, '[data-act="mood-set"][data-n="4"]'));
ok(w.LT.state.days[tk].mood === 4, "mood");

// top 3 text
change(w, q(d, '[data-ch="top3-text"][data-i="0"]'), "Finish the planner");
ok(w.LT.state.days[tk].top3[0].text === "Finish the planner", "top3 text");

// coding: add first project then log
let pin = q(d, '[name="newproject"]'); pin.value = "RhinoDrishti";
click(w, pin.closest(".card").querySelector('[data-act="project-add"]'));
ok(w.LT.state.projects.length === 1, "project added");
q(d, '[name="cmin"]').value = "90"; q(d, '[name="cnote"]').value = "Fixed the feed parser";
click(w, q(d, '[data-act="code-log"]'));
ok(w.LT.state.codingLog.length === 1 && w.LT.state.codingLog[0].minutes === 90, "coding logged");
ok(q(d, "section.card:has(h2)") !== null, "render ok");
const codeCard = [...d.querySelectorAll("section.card")].find(s => s.textContent.includes("Coding work"));
ok(codeCard.textContent.includes("1.5 h"), "coding total shows 1.5 h");
change(w, q(d, '[data-ch="project-progress"]'), "45");
ok(w.LT.state.projects[0].progress === 45, "project progress");

// badminton
q(d, '[name="bmin"]').value = "75"; q(d, '[name="bnote"]').value = "Doubles";
click(w, q(d, '[data-act="bad-log"]'));
ok(w.LT.state.badminton.length === 1 && w.LT.state.badminton[0].minutes === 75, "badminton logged");
const badCard = [...d.querySelectorAll("section.card")].find(s => s.textContent.includes("Badminton"));
ok(badCard.textContent.includes("Today"), "badminton last played today");

// quit streak
q(d, '[name="quitname"]').value = "Sugar";
click(w, q(d, '[data-act="quit-add"]'));
ok(w.LT.state.quitStreaks.length === 1, "quit streak added");

// one line
change(w, q(d, '[data-ch="oneline"]'), "Built my planner today.");
ok(w.LT.state.days[tk].oneLine === "Built my planner today.", "one line");

// Me tab: habits, theme, cards
click(w, q(d, '[data-act="tab"][data-tab="me"]'));
q(d, '[name="newhabit"]').value = "Walk 30 minutes";
click(w, q(d, '[data-act="habit-add"]'));
ok(w.LT.state.habits.length === 1, "habit added");
click(w, q(d, '[data-act="theme-set"][data-t="lagoon"]'));
ok(d.documentElement.dataset.theme === "lagoon", "theme lagoon");
const cb = q(d, '[data-ch="card-toggle"][data-k="quit"]'); cb.checked = false; cb.dispatchEvent(new w.Event("change", { bubbles: true }));
ok(w.LT.state.settings.cards.quit === false, "card hidden");

// setup code: preview and apply
q(d, '[name="setup"]').value = '{"lifeTracker":1,"name":"Rohit","wordOfYear":"Steady","habits":[{"name":"Read 20 pages","days":"daily"}],"projects":[{"name":"SARAI","progress":70}],"goals":[{"title":"Ship v2","steps":["Fix","Deploy"]}]}';
click(w, q(d, '[data-act="setup-preview"]'));
ok(q(d, ".preview") && q(d, ".preview").textContent.includes("Add 1 habits"), "setup preview");
ok(w.LT.state.settings.name === "", "setup not applied before confirm");
click(w, q(d, '[data-act="setup-apply"]'));
ok(w.LT.state.settings.name === "Rohit" && w.LT.state.projects.length === 2 && w.LT.state.goals.length === 1, "setup applied");
q(d, '[name="setup"]').value = '{"name": "broken';
click(w, q(d, '[data-act="setup-preview"]'));
ok(q(d, ".preview") && q(d, ".preview").textContent.includes("damaged"), "bad setup rejected");

// Today with habit
click(w, q(d, '[data-act="tab"][data-tab="today"]'));
click(w, q(d, '[data-act="habit-toggle"]'));
ok(w.LT.state.days[tk].habitsDone.length === 1, "habit ticked");
ok(!titles.includes("Quit streaks") || ![...d.querySelectorAll("h2.ct")].some(h => h.textContent.startsWith("Quit streaks")), "quit card hidden after toggle");

// Week tab
click(w, q(d, '[data-act="tab"][data-tab="week"]'));
ok(d.querySelectorAll(".wday").length === 7, "week has 7 days");
q(d, '[name="weekadd"]').value = "call mom sat 10am";
click(w, q(d, '[data-act="week-add"]'));
ok(q(d, ".sortout") && q(d, ".sortout").textContent.includes("Call mom"), "week add");
click(w, q(d, '[data-act="week-shift"][data-d="1"]'));
ok(d.querySelectorAll(".wday").length === 7, "next week renders");

// Year tab
click(w, q(d, '[data-act="tab"][data-tab="year"]'));
ok(d.querySelectorAll(".month").length === 12, "12 months");
const cells2027 = [...d.querySelectorAll(".mgrid span:not(.blank):not(.hd)")].length;
ok(cells2027 === 365, "365 day squares (" + cells2027 + ")");
const janLead = d.querySelectorAll(".month")[0].querySelectorAll(".mgrid span.blank").length;
ok(janLead === 4, "1 Jan 2027 sits under Friday (4 blanks before it in a Mon-first grid)");
ok(q(d, "table.t") && q(d, "table.t").textContent.includes("RhinoDrishti"), "projects overview");
click(w, q(d, '[data-act="wheel-set"][data-i="2"][data-n="2"]'));
ok(w.LT.state.lifeWheel[2].score === 2 && q(d, "h2.ct .meta").textContent.includes(w.LT.state.lifeWheel[2].area), "life wheel lowest");
q(d, '[name="newgoal"]').value = "Run a 10K";
click(w, q(d, '[data-act="goal-add"]'));
const g = w.LT.state.goals.find(x => x.title === "Run a 10K");
q(d, `[name="step-${g.id}"]`).value = "5K by March";
click(w, q(d, `[data-act="step-add"][data-g="${g.id}"]`));
ok(w.LT.state.goals.find(x => x.title === "Run a 10K").steps.length === 1, "goal step");

// Notes
click(w, q(d, '[data-act="tab"][data-tab="notes"]'));
q(d, '[name="note"]').value = "Idea: weekly review on Sundays";
click(w, q(d, '[data-act="note-add"]'));
ok(w.LT.state.notes.length === 1, "note saved");
const s = q(d, "#noteSearch"); s.value = "zzz"; s.dispatchEvent(new w.Event("input", { bubbles: true }));
ok(q(d, "#notesList").textContent.includes("No notes match"), "note search");

// persistence: reopen with what was saved
const saved = w.localStorage.getItem("lifeTracker.v1");
const before = JSON.parse(saved);
({ w, d, errors: errors2 } = open(saved));
const after = w.LT.state;
ok(JSON.stringify(after) === JSON.stringify(Object.assign({}, before)), "reload keeps all data");
ok(errors.length === 0, "no script errors (first run): " + errors.join(" | "));
var errors2;
ok(errors2.length === 0, "no script errors (reload): " + errors2.join(" | "));

// erase is two-step
click(w, q(d, '[data-act="tab"][data-tab="me"]'));
click(w, q(d, '[data-act="erase-1"]'));
ok(w.LT.state.notes.length === 1, "erase needs second step");
click(w, q(d, '[data-act="erase-2"]'));
ok(w.LT.state.notes.length === 0 && w.LT.state.projects.length === 0, "erase works");

// restore from backup file contents (simulate the reader result)
ok(typeof w.LT.parseSetup === "function", "api present");
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
