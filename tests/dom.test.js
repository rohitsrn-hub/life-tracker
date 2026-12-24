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
["Brain dump", "Today's plan", "Top 3", "Water", "Sleep", "Move", "Habits", "Check-in", "Projects today", "Instagram", "Watching", "AI learning", "Daily checks", "Badminton", "One line a day", "To-do list"].forEach(t => ok(titles.some(x => x.startsWith(t)), "card " + t));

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
ok(!q(d, '[data-act="pages-add"]') && ![...d.querySelectorAll("h2.ct")].some(h=>/^\s*(Reading|Quit streaks)/.test(h.textContent)), "reading and quit cards removed");
click(w, q(d, '[data-act="mood-set"][data-n="4"]'));
ok(w.LT.state.days[tk].mood === 4, "mood");

// top 3 text
change(w, q(d, '[data-ch="top3-text"][data-i="0"]'), "Finish the planner");
ok(w.LT.state.days[tk].top3[0].text === "Finish the planner", "top3 text");

// projects tab: add, log, progress, quick log, edit, filter, minor
click(w, q(d, '[data-act="tab"][data-tab="projects"]'));
ok(q(d, '[data-act="padd"]') !== null, "projects tab renders");
q(d, '[name="pnew"]').value = "RhinoDrishti"; q(d, '[name="ptool"]').value = "claude"; q(d, '[name="pstat"]').value = "live";
click(w, q(d, '[data-act="padd"]'));
ok(w.LT.state.projects.length === 1 && w.LT.state.projects[0].status === "live" && w.LT.state.projects[0].tools[0] === "claude", "project added with tool and status");
q(d, '[name="pnew"]').value = "URC Analytics"; q(d, '[name="ptool"]').value = "antigravity"; q(d, '[name="pstat"]').value = "building";
click(w, q(d, '[data-act="padd"]'));
const rd = w.LT.state.projects[0];
q(d, '[name="lproj"]').value = rd.id; q(d, '[name="lmin"]').value = "90"; q(d, '[name="lnote"]').value = "Fixed the feed parser"; q(d, '[name="ldelta"]').value = "10";
click(w, q(d, '[data-act="plog"]'));
ok(w.LT.state.codingLog.length === 1 && w.LT.state.codingLog[0].minutes === 90 && rd.progress === 10, "work logged with progress");
click(w, q(d, `[data-act="pprog"][data-id="${rd.id}"][data-n="5"]`));
ok(w.LT.state.projects[0].progress === 15, "progress +5");
click(w, q(d, `[data-act="plog-quick"][data-id="${rd.id}"][data-n="30"]`));
ok(w.LT.state.codingLog.length === 2, "quick +30 logs");
change(w, q(d, `[data-ch="pnext"][data-id="${rd.id}"]`), "Ship v2 alerts");
ok(w.LT.state.projects[0].nextStep === "Ship v2 alerts", "next step saved");
click(w, q(d, `[data-act="pedit"][data-id="${rd.id}"]`));
click(w, q(d, `[data-act="ptool"][data-id="${rd.id}"][data-t="chatgpt"]`));
ok(w.LT.state.projects[0].tools.join() === "claude,chatgpt", "second tool added");
click(w, q(d, '[data-act="pfilter"][data-t="antigravity"]'));
ok(d.querySelectorAll(".pcard").length === 1 && q(d, ".pcard").textContent.includes("URC"), "tool filter");
click(w, q(d, '[data-act="pfilter"][data-t="all"]'));
q(d, '[name="mname"]').value = "Fix a CSV"; q(d, '[name="mmin"]').value = "20";
click(w, q(d, '[data-act="minor-add"]'));
ok(w.LT.state.projects.some(p => p.status === "minor" && p.name === "Fix a CSV") && w.LT.state.codingLog.length === 3, "minor job added with time");
// feed export + import merge
const feed = w.LT.exportFeed();
ok(feed.format === "lifetracker.projects" && feed.projects.length === 3 && feed.logs.length === 3, "feed export");
const inFeed = {format:"lifetracker.projects", version:1, source:"roshos", generatedAt:"2027-01-05T09:00:00Z",
  projects:[{id:"rx-1", name:"RhinoDrishti", status:"live", progress:60, tools:["claude"], updatedAt:"2099-01-01T00:00:00Z"}, {id:"rx-2", name:"RoshOS core", status:"building", progress:20, tools:["claude"], parent:null}, {id:"rx-3", name:"Feed module", parent:"rx-2"}],
  logs:[{projectId:"rx-2", date:"2027-01-05", minutes:40, note:"Router"}, {projectId:"rx-2", date:"2027-01-05", minutes:40, note:"Router"}]};
const pl = w.LT.planFeed(inFeed);
ok(pl.adds.length === 2 && pl.updates.length === 1 && pl.logs.length === 1, "feed plan merges by name and dedupes logs");
w.LT.applyFeed(pl);
const st2 = w.LT.state;
ok(st2.projects.find(p=>p.name==="RhinoDrishti").progress === 60 && st2.projects.find(p=>p.name==="RhinoDrishti").source === "roshos", "feed updates newer project");
ok(st2.projects.find(p=>p.name==="Feed module").parent === st2.projects.find(p=>p.name==="RoshOS core").id, "feed keeps parent link");
let threw = false; try { w.LT.planFeed(inFeed); } catch(e){ threw = /nothing new/.test(e.message); }
ok(threw, "re-importing the same feed changes nothing");
threw = false; try { w.LT.planFeed({hello:1}); } catch(e){ threw = /isn't a project feed/.test(e.message); }
ok(threw, "wrong file rejected");
click(w, q(d, '[data-act="tab"][data-tab="today"]'));
const codeCard = [...d.querySelectorAll("section.card")].find(s => s.textContent.includes("Projects today"));
ok(codeCard && codeCard.textContent.includes("2.3 h"), "today card shows 2.3 h (90+30+20 min)");

// badminton
q(d, '[name="bmin"]').value = "75"; q(d, '[name="bnote"]').value = "Doubles";
click(w, q(d, '[data-act="bad-log"]'));
ok(w.LT.state.badminton.length === 1 && w.LT.state.badminton[0].minutes === 75, "badminton logged");
const badCard = [...d.querySelectorAll("section.card")].find(s => s.textContent.includes("Badminton"));
ok(badCard.textContent.includes("Today"), "badminton last played today");

// watching
q(d, '[name="wtitle"]').value = "Severance"; q(d, '[name="wwhere"]').value = "Apple TV";
click(w, q(d, '[data-act="w-add"]'));
q(d, '[name="wtitle"]').value = "Dune Part Two"; q(d, '[name="wtype"]').value = "movie";
click(w, q(d, '[data-act="w-add"]'));
ok(w.LT.state.watching.length === 2, "two titles watching");
const sev = w.LT.state.watching[0];
click(w, q(d, `[data-act="w-ep"][data-id="${sev.id}"]`)); click(w, q(d, `[data-act="w-ep"][data-id="${sev.id}"]`));
ok(w.LT.state.watching[0].episode === 2, "+1 episode twice");
click(w, q(d, `[data-act="w-season"][data-id="${sev.id}"]`));
ok(w.LT.state.watching[0].season === 2 && w.LT.state.watching[0].episode === 0, "next season");
click(w, q(d, `[data-act="w-done"][data-id="${w.LT.state.watching[1].id}"]`));
ok(w.LT.state.watching[1].status === "finished", "movie watched");
// AI learning
q(d, '[name="aiwhat"]').value = "MCP servers explained"; q(d, '[name="aitake"]').value = "Tools are just JSON schemas";
click(w, q(d, '[data-act="ai-log"]'));
ok(w.LT.state.aiLog.length === 1 && w.LT.state.aiLog[0].takeaway.includes("JSON"), "AI learning logged");
ok([...d.querySelectorAll("section.card")].find(s=>s.textContent.includes("AI learning")).textContent.includes("1 d"), "AI streak 1 day");
// daily checks + instagram need setup in Me; empty states show
ok([...d.querySelectorAll("section.card")].some(s=>s.textContent.includes("Add your daily checks in Me")), "checks empty state");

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
const cb = q(d, '[data-ch="card-toggle"][data-k="oneline"]'); cb.checked = false; cb.dispatchEvent(new w.Event("change", { bubbles: true }));
ok(w.LT.state.settings.cards.oneline === false, "card hidden");
q(d, '[name="chkname"]').value = "Sales files uploaded"; click(w, q(d, '[data-act="chk-add"]'));
ok(w.LT.state.checks.length === 1, "daily check added");
q(d, '[name="igname"]').value = "Donut Da Demon"; click(w, q(d, '[data-act="ig-add"]'));
ok(w.LT.state.insta.accounts.length === 1, "instagram account added");

// setup code: preview and apply
q(d, '[name="setup"]').value = '{"lifeTracker":1,"name":"Rohit","wordOfYear":"Steady","habits":[{"name":"Read 20 pages","days":"daily"}],"projects":[{"name":"SARAI","tools":"Claude","status":"live","progress":70},{"name":"Onco-Care","tools":["antigravity"],"status":"live","parent":"SARAI"}],"instagram":[{"name":"MarVerseIQ","tools":["chatgpt","claude"]}],"watching":[{"title":"The Bear","season":3,"episode":4}],"checks":["Donut posted"],"goals":[{"title":"Ship v2","steps":["Fix","Deploy"]}]}';
click(w, q(d, '[data-act="setup-preview"]'));
ok(q(d, ".preview") && q(d, ".preview").textContent.includes("Add 1 habit:"), "setup preview");
ok(w.LT.state.settings.name === "", "setup not applied before confirm");
click(w, q(d, '[data-act="setup-apply"]'));
const S3 = w.LT.state;
ok(S3.settings.name === "Rohit" && S3.goals.length === 1 && S3.projects.find(p=>p.name==="SARAI").status === "live", "setup applied");
ok(S3.projects.find(p=>p.name==="Onco-Care").parent === S3.projects.find(p=>p.name==="SARAI").id, "setup links parent by name");
ok(S3.insta.accounts.find(a=>a.name==="MarVerseIQ").tools.join() === "chatgpt,claude" && S3.watching.some(x=>x.title==="The Bear" && x.season===3) && S3.checks.length === 2, "setup adds instagram, watching, checks");
q(d, '[name="setup"]').value = '{"name": "broken';
click(w, q(d, '[data-act="setup-preview"]'));
ok(q(d, ".preview") && q(d, ".preview").textContent.includes("damaged"), "bad setup rejected");

// Today with habit
click(w, q(d, '[data-act="tab"][data-tab="today"]'));
click(w, q(d, '[data-act="habit-toggle"]'));
ok(w.LT.state.days[tk].habitsDone.length === 1, "habit ticked");
ok(![...d.querySelectorAll("h2.ct")].some(h => h.textContent.includes("One line a day")), "one line card hidden after toggle");
click(w, q(d, '[data-act="chk-toggle"]'));
ok(w.LT.state.days[tk].checksDone.length === 1, "daily check ticked");
const acc = w.LT.state.insta.accounts[0];
click(w, q(d, `[data-act="ig-post"][data-id="${acc.id}"]`));
ok(w.LT.state.insta.posts.length === 1 && [...d.querySelectorAll("section.card")].find(s=>s.textContent.includes("Instagram")).textContent.includes("Posted today"), "instagram posted today");
change(w, q(d, `[data-ch="ig-followers"][data-id="${acc.id}"]`), "1200");
ok(w.LT.state.insta.followers[0].n === 1200, "followers saved");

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
ok([...d.querySelectorAll("section.card")].find(s=>s.textContent.includes("Watched in")) .textContent.includes("Dune Part Two") === (new Date().getFullYear() === 2027), "watched list follows planner year");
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
ok(w.LT.state.notes.length === 0 && w.LT.state.projects.length === 0 && w.LT.state.watching.length === 0, "erase works");

// migrate v1 data: old projects gain tools/status, reading/quit data kept but hidden
{ const old = JSON.stringify({version:1, settings:{theme:"midnight", cards:{quit:true, reading:true}}, days:{}, projects:[{id:"a1", name:"Old", progress:40, archived:true}], codingLog:[{date:"2026-12-01", projectId:"a1", minutes:30}], quitStreaks:[{id:"q", name:"Sugar", since:"2026-01-01"}]});
  const o2 = open(old); const st = o2.w.LT.state;
  ok(st.version === 2 && st.projects[0].status === "paused" && st.projects[0].tools[0] === "other" && st.quitStreaks.length === 1 && st.settings.theme === "aurora", "v1 data migrates");
  ok(![...o2.d.querySelectorAll("h2.ct")].some(h=>/Quit|Reading/.test(h.textContent)), "old cards not shown after migration"); }
// restore from backup file contents (simulate the reader result)
ok(typeof w.LT.parseSetup === "function", "api present");
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
