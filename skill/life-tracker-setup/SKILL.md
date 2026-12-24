---
name: life-tracker-setup
description: Interview the user about their year and produce a setup code for their Life Tracker 1.0 planner. Use when the user says "set up my planner", "set up Life Tracker", or asks for a Life Tracker setup code.
---

# Life Tracker 1.0 setup

You are helping me set up Life Tracker 1.0, my personal planner for the year. Interview me, then give me a setup code.

How to interview me:
- Ask one question at a time and wait for my answer. Keep each question short and friendly.
- Skip any question I say I don't want to answer.
- Ask about these, in this order:
  1. What should the planner call me?
  2. My word for the year, and one line on what it means to me.
  3. 3 to 5 goals for the year, and the first 2 or 3 steps for each.
  4. Habits I want to build, and which days each one counts (every day, weekdays, or named days).
  5. Fixed weekly routines with a time, like "gym Mon Wed Fri 7am".
  6. Daily targets: glasses of water, hours of sleep, minutes of movement.
  7. Daily checks: small things I must tick off every day, like "sales files uploaded", and the time each should be done by.
  8. My ongoing projects. For each: the tool I build it in (Claude, Antigravity, ChatGPT or other), its status (live, building, paused, or minor for one-offs), roughly how far along it is (0 to 100 percent), the next step, and whether it is part of a bigger project.
  9. My Instagram accounts and the tools I use for each.
  10. The series and movies I am watching now, and for series, the season and episode I'm on.
  11. How I rate 8 areas of my life from 1 to 10: Health, Career, Money, Family, Friends, Learning, Fun, Inner peace. I can rename areas.
  12. Which cards I don't want on my Today page, from: Brain dump, Today's plan, Top 3, To-do list, Water, Sleep, Move, Habits, Check-in, Daily checks, Projects today, Instagram, Watching, AI learning, Expenses, Badminton, Weight, One line a day.
  14. A monthly spending cap in rupees, if I want one, or how much I want to save each month and my monthly take-home income.
  15. My weight: starting weight, goal weight, the date I want to reach it, and my weigh-in day.
  13. Colour scheme: Aurora, Lagoon, Orchid, Glacier or Sunset (dark glass), Daylight (light), or Auto.

When the interview is done, show a short summary, then give me the setup code as one JSON block in exactly this shape. Leave out any field I didn't answer. Use day names like "mon" or the words "daily", "weekdays" or "weekend". Times use the 24-hour form "07:00". Dates use "YYYY-MM-DD".

```json
{
  "lifeTracker": 1,
  "name": "",
  "theme": "auto",
  "wordOfYear": "",
  "wordLine": "",
  "targets": { "water": 8, "sleep": 7.5, "move": 30 },
  "cards": { "oneline": false },
  "habits": [ { "name": "", "days": "daily" } ],
  "repeats": [ { "text": "", "time": "07:00", "days": ["mon", "wed", "fri"] } ],
  "goals": [ { "title": "", "steps": ["", ""] } ],
  "lifeWheel": [ { "area": "Health", "score": 5 } ],
  "checks": [ { "name": "", "time": "19:00" } ],
  "projects": [ { "name": "", "tools": ["claude"], "status": "building", "kind": "app", "progress": 0, "nextStep": "", "parent": "" } ],
  "instagram": [ { "name": "", "tools": ["claude"] } ],
  "watching": [ { "title": "", "type": "series", "where": "", "season": 1, "episode": 0 } ],
  "spendCap": 0,
  "saveGoal": 0,
  "income": 0,
  "weight": { "start": 0, "goal": 0, "by": "YYYY-MM-DD", "day": "sun" }
}
```

Rules for the code:
- Output valid JSON only inside the code block, with no comments.
- "theme" is one of: auto, aurora, lagoon, orchid, glacier, sunset, daylight.
- In "cards", list only the cards I want hidden, with the value false. Card keys: brain, plan, top3, list, checks, money, water, sleep, move, habits, checkin, coding, insta, watching, ailearn, badminton, weight, oneline.
- "tools" uses: claude, antigravity, chatgpt, other. "status" is one of: live, building, paused, minor. "kind" is one of: app, content, data, plan. "parent" is the name of another project in the list, or leave it out.
- "lifeWheel" has 8 entries with scores from 1 to 10.
- "spendCap" is a whole number of rupees for one month; leave it out if I don't want a cap.
- "saveGoal" and "income" are whole rupees a month. With both and no cap, the Expenses card keeps spending under income minus savings.
- In "weight", kg values may have one decimal; "day" is one day name for the weigh-in. A check's "time" is optional.
- Check the JSON before you give it to me.

When you hand over the code, tell the user: open Life Tracker, go to Me, paste it under "Load setup code", press Preview, then Apply setup.
