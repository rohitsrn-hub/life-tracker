// Runs the planner's parser and setup-code reader outside the browser.
const fs = require("fs");
const html = fs.readFileSync(process.argv[2], "utf8");
const js = html.split("<script>")[1].split("/* ---------- small svg pieces")[0];
const store = {};
global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
const setupJs = html.split("/* ---------- setup code ---------- */")[1].split("/* ---------- actions")[0];
const THEMES_CARDS = ""; // already in js
const api = new Function(js + setupJs + "\nreturn {parseLine, parseSetup, applySetup, keyOf, get S(){return S;}};")();
const { parseLine, parseSetup, keyOf } = api;

// Fixed "today": Friday 1 Jan 2027
const now = new Date(2027, 0, 1);
const D = (m, d, y = 2027) => keyOf(new Date(y, m - 1, d));
const cases = [
  ["dentist tue 4pm", { type: "task", text: "Dentist", date: D(1, 5), time: "16:00" }],
  ["gym every mon wed fri 7am", { type: "repeat", text: "Gym", time: "07:00", weekdays: [1, 3, 5] }],
  ["buy flowers", { type: "list", text: "Buy flowers" }],
  ["call mom sat 10am", { type: "task", text: "Call mom", date: D(1, 2), time: "10:00" }],
  ["walk every day 6pm", { type: "repeat", text: "Walk", time: "18:00", weekdays: [0, 1, 2, 3, 4, 5, 6] }],
  ["team call thu 11am for 45 min", { type: "task", text: "Team call (45 min)", date: D(1, 7), time: "11:00" }],
  ["date night sat 7:30pm", { type: "task", text: "Date night", date: D(1, 2), time: "19:30" }],
  ["mom's birthday jan 20", { type: "task", text: "Mom's birthday", date: D(1, 20), time: null }],
  ["mom's birthday 20 jan", { type: "task", text: "Mom's birthday", date: D(1, 20), time: null }],
  ["pay rent 5/2", { type: "task", text: "Pay rent", date: D(2, 5), time: null }],
  ["submit report 2027-03-15", { type: "task", text: "Submit report", date: D(3, 15), time: null }],
  ["lunch with Sam 1pm", { type: "task", text: "Lunch with Sam", date: D(1, 1), time: "13:00" }],
  ["standup 09:30", { type: "task", text: "Standup", date: D(1, 1), time: "09:30" }],
  ["dentist tomorrow at 4", { type: "task", text: "Dentist", date: D(1, 2), time: "16:00" }],
  ["review PR today", { type: "task", text: "Review PR", date: D(1, 1), time: null }],
  ["plan week every sunday 5pm", { type: "repeat", text: "Plan week", time: "17:00", weekdays: [0] }],
  ["yoga every weekday 6am", { type: "repeat", text: "Yoga", time: "06:00", weekdays: [1, 2, 3, 4, 5] }],
  ["long run every weekend", { type: "repeat", text: "Long run", time: null, weekdays: [0, 6] }],
  ["badminton every tue and thu 7pm", { type: "repeat", text: "Badminton", time: "19:00", weekdays: [2, 4] }],
  ["meds daily 9pm", { type: "repeat", text: "Meds", time: "21:00", weekdays: [0, 1, 2, 3, 4, 5, 6] }],
  ["call bank on monday", { type: "task", text: "Call bank", date: D(1, 4), time: null }],
  ["meeting next fri 3pm", { type: "task", text: "Meeting", date: D(1, 8), time: "15:00" }],
  ["fri 3pm meeting", { type: "task", text: "Meeting", date: D(1, 1), time: "15:00" }],
  ["noon lunch", { type: "task", text: "Lunch", date: D(1, 1), time: "12:00" }],
  ["midnight snack 12am", { type: "task", text: "Midnight snack", date: D(1, 1), time: "00:00" }],
  ["renew passport dec 5", { type: "task", text: "Renew passport", date: D(12, 5), time: null }],
  ["dinner with friends thu 7:30 pm", { type: "task", text: "Dinner with friends", date: D(1, 7), time: "19:30" }],
  ["pick up dry cleaning 4:30pm", { type: "task", text: "Pick up dry cleaning", date: D(1, 1), time: "16:30" }],
  ["sunday reset sun 5pm", { type: "task", text: "Sunday reset", date: D(1, 3), time: "17:00" }],
  ["read 20 pages", { type: "list", text: "Read 20 pages" }],
  ["fix the login bug", { type: "list", text: "Fix the login bug" }],
  ["  ", null],
  ["water plants every mon, thu", { type: "repeat", text: "Water plants", time: null, weekdays: [1, 4] }],
  ["haircut 15th feb 11am", { type: "task", text: "Haircut", date: D(2, 15), time: "11:00" }],
  ["call Ujjwal tmrw 8pm", { type: "task", text: "Call Ujjwal", date: D(1, 2), time: "20:00" }],
  ["deep work 9am for 2 hours", { type: "task", text: "Deep work (2 h)", date: D(1, 1), time: "09:00" }],
  ["flight 6:45am wed", { type: "task", text: "Flight", date: D(1, 6), time: "06:45" }],
  ["tax filing 31/7", { type: "task", text: "Tax filing", date: D(7, 31), time: null }],
  ["coding session every day", { type: "repeat", text: "Coding session", time: null, weekdays: [0, 1, 2, 3, 4, 5, 6] }],
  ["new year party dec 31 9pm", { type: "task", text: "New year party", date: D(12, 31), time: "21:00" }],
  ["call vendor at 3", { type: "task", text: "Call vendor", date: D(1, 1), time: "15:00" }],
];
let pass = 0, fail = 0;
for (const [input, want] of cases) {
  const got = parseLine(input, now);
  const ok = JSON.stringify(got) === JSON.stringify(want === null ? null : Object.assign({}, want));
  // compare key by key ignoring key order
  const same = want === null ? got === null : got && Object.keys(want).every(k => JSON.stringify(got[k]) === JSON.stringify(want[k])) && Object.keys(got).length === Object.keys(want).length;
  if (same) pass++; else { fail++; console.log("FAIL", JSON.stringify(input), "\n  want", JSON.stringify(want), "\n  got ", JSON.stringify(got)); }
}
// year facts
const jan1 = new Date(2027, 0, 1);
if (jan1.getDay() !== 5) { fail++; console.log("FAIL 2027 should start on Friday"); } else pass++;
const days2027 = Math.round((new Date(2028, 0, 1) - jan1) / 86400000);
if (days2027 !== 365) { fail++; console.log("FAIL 2027 should have 365 days, got", days2027); } else pass++;

// setup code
const sample = '```json\n{"lifeTracker":1,"name":"Rohit","theme":"midnight","wordOfYear":"Steady","wordLine":"Small things daily","targets":{"water":8,"sleep":7,"move":30,"pages":15},"cards":{"insta":false},"habits":[{"name":"Walk 30 minutes","days":"daily"},{"name":"No phone after 10","days":["mon","tue","wed","thu","fri"]}],"repeats":[{"text":"Gym","time":"7am","days":["mon","wed","fri"]}],"goals":[{"title":"Ship RhinoDrishti v2","steps":["Fix feeds","Deploy"]}],"lifeWheel":[{"area":"Health","score":6},{"area":"Career","score":8}],"quit":[{"name":"Sugar","since":"2027-01-01"}],"projects":[{"name":"RhinoDrishti","progress":40},{"name":"SARAI","progress":70}],"book":{"title":"Deep Work","totalPages":290}}\n```';
try {
  const r = parseSetup(sample);
  const p = r.plan;
  const checks = [
    ["name", p.name === "Rohit"], ["theme (old name maps to new)", p.theme === "aurora"], ["habits", p.habits.length === 2 && p.habits[1].weekdays.join() === "1,2,3,4,5"],
    ["daily habit", p.habits[0].weekdays.length === 7], ["repeat time", p.repeats[0].time === "07:00"], ["repeat days", p.repeats[0].weekdays.join() === "1,3,5"],
    ["goals", p.goals[0].steps.length === 2], ["projects", p.projects[1].progress === 70], ["cards", p.cards.insta === false], ["book", p.book.totalPages === 290],
    ["lines", r.lines.length >= 9],
  ];
  checks.forEach(([n, ok]) => { if (ok) pass++; else { fail++; console.log("FAIL setup", n); } });
} catch (e) { fail++; console.log("FAIL setup threw", e.message); }
for (const bad of ['{"name": "x"', "hello", "", "[1,2]"]) {
  try { parseSetup(bad); fail++; console.log("FAIL setup accepted bad input", JSON.stringify(bad)); } catch (e) { pass++; }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
