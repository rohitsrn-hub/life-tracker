# Life Tracker 1.0

A personal planner and life tracker for 2027 in one HTML file. It opens in any browser on Windows, Mac or a phone, needs no install or account, and keeps everything you enter in your own browser.

## What's in it

- **Today:** day ring, brain dump that sorts what you type, today's plan, top 3, to-do list, water, sleep, move, habits with streaks, reading, mood and energy check-in, coding work, badminton, one line a day, quit streaks.
- **Week:** the week's plan; type "dentist tue 4pm" and it lands on the right day.
- **2027:** word for the year, life wheel, goals with steps, coding projects overview, the year in days.
- **Notes:** quick notes with search.
- **Me:** name, targets, habits, repeating items, projects, which cards show, 6 colour schemes, setup code, backup and restore.

## Look and feel

Dark glass cards with soft gradient glows, in six colour schemes: Aurora, Lagoon, Orchid, Glacier, Sunset and a light Daylight (or Auto, which follows your device). Tiles respond to taps:

- **Water:** tap the glass and it fills by one glass, with a wave. The dots and − button set or undo.
- **Move:** the ring fills as you add minutes and glows once you reach your goal.
- **Sleep:** a 7-night bar chart that grows as you log.
- **Week:** drag a plan item to another day or hour (snaps to 15 min); a toast lets you undo. Tap an item to tick it off.
- **Life wheel:** drag a point on the wheel, or tap the 10-step bars, to rate an area.
- Numbers count up and cards rise in when you switch tabs. Motion is turned off if your device asks for reduced motion.

## Your data

- Everything is saved in the browser you use (local storage). Nothing is sent anywhere, and the hosted page holds no personal data.
- Each browser keeps its own copy. To move data between your laptop and phone, use **Me → Download backup**, then **Restore from file** on the other device.
- Clearing your browser's site data deletes your entries, so download a backup now and then.

## Brain dump examples

| You type | Where it goes |
| --- | --- |
| dentist tue 4pm | Tuesday's plan at 4 pm |
| gym every mon wed fri 7am | Repeats Mon, Wed, Fri at 7 am |
| call mom sat 10am | Saturday at 10 am |
| mom's birthday jan 20 | 20 Jan |
| pay rent 5/2 | 5 Feb (day/month) |
| team call thu 11am for 45 min | Thursday at 11 am, noted as 45 min |
| buy flowers | To-do list |

## Set it up with Claude

Paste [SETUP-PROMPT.md](SETUP-PROMPT.md) into any Claude chat, answer the questions, and paste the code it gives you into **Me → Load setup code**. The same steps are packaged as a Claude skill in `skill/life-tracker-setup/`.

## Files

- `index.html`: the whole planner.
- `SETUP-PROMPT.md`: the setup interview prompt.
- `skill/life-tracker-setup/SKILL.md`: the same interview as a Claude skill.
