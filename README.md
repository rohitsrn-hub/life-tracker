# Life Tracker 1.0

A personal planner and life tracker for 2027 in one HTML file. It opens in any browser on Windows, Mac or a phone, needs no install or account, and keeps everything you enter in your own browser.

## What's in it

- **Today:** day ring, brain dump that sorts what you type, today's plan, top 3, to-do list, daily checks (each with an optional "by" time), water, sleep, move, habits with streaks, mood and energy check-in, projects today, Instagram, watching, AI learning, badminton, weight with a weekly weigh-in and pace to your goal date, one line a day.
- **Week:** the week's plan; type "dentist tue 4pm" and it lands on the right day.
- **Projects:** every project across Claude, Antigravity, ChatGPT and other tools, grouped as live, building and paused, with progress, next step, a 14-day time chart, quick +30 min logging, minor one-off jobs, and a project feed for RoshOS.
- **2027:** word for the year, life wheel, goals with steps, projects overview with hours per tool, series and movies watched, the year in days.
- **Notes:** quick notes with search, and the full AI learning log.
- **Me:** name, targets, weight goal and weigh-in day, income and monthly saving goal, habits, repeating items, Instagram accounts, daily checks, which cards show, 6 colour schemes, setup code, backup and restore.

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

## Expenses

The Expenses card on Today opens with a balance scale: last month on the left pan, this month so far on the right. As this month's spending grows the beam tips towards it, turns amber near last month's total and red with a warning once it passes. Tap a category tile to weigh just that category. The card also shows what you've spent today and in the year so far, with your average month and the biggest categories. Set a monthly cap in **Me** to see what's left and how much that leaves per day.

- **Quick add:** type an amount, pick a category, add a note.
- **Import your tracker or a statement:** press **Import statement** and pick your expense tracker workbook (.xlsx), a bank or card statement (.xlsx or CSV). In a workbook it reads the sheet that has Date and Debit or Amount columns, and keeps your own Category column where there is one. The tracker finds the date, description and debit columns, leaves out money coming in and rows that match your skip words (sweep and card bill payments by default, so nothing is counted twice), and sorts each row into a category. You see a preview first. Importing the same statement again adds nothing. A statement also replaces any daily alert entries for the same dates, so a month is never counted twice.
- **Automatic sync (no taps):** in **Me → Expenses → Set up**, copy the script into script.google.com in your own Google account, run `setup` once and deploy it as a web app. Every hour it reads your ICICI alert emails, logs each spend in a private sheet in your Drive ("Life Tracker spends (auto)"), and the tracker pulls new spends by itself whenever it's open. The script is in `sync/Code.gs`; the copy in the page carries your private key, which never leaves your browser and Google account. Rows with Source `statement` in that sheet (your monthly tracker's rows) replace the alert rows for the same dates. When the script changes, **Me** shows the steps to update it: paste the new copy, run `setup` again (it rereads 60 days of alerts and keeps statement rows), and deploy a new version.
- **Expense file:** a JSON file in this shape, for a scheduled job that reads bank alert mails. You can import it as a file or paste it into the box in **Me**:

```json
{ "format": "lifetracker.expenses", "generatedAt": "2027-01-05T20:00:00Z",
  "items": [ { "date": "2027-01-05", "amount": 249, "note": "Swiggy", "cat": "Eating out", "ref": "alert-123" } ] }
```

`cat` is optional and must be one of the card's categories; `ref` stops the same item being added twice. Statements and files are read in your browser and never uploaded.

## Updates from your dashboards

The **Updates** card on Today shows the newest note from each of your other dashboards (weekly dashboard, Second Brain, Rosh-OS, market brief, or any other source). Notes arrive with the automatic sync: each weekly or daily run adds one row to the **Updates** tab of your private sheet "Life Tracker spends (auto)", with these columns:

| Date | Source | Headline | Detail | Link |
|---|---|---|---|---|
| 2027-01-03 | Weekly dashboard | One line on what changed | Up to two or three short sentences | https link to open the dashboard |

Only `https` links are shown. Nothing from this tab is stored in this repository.

## Project feed (for RoshOS)

Projects → **Export feed** downloads a JSON file in this shape, and **Import feed** merges one back in. Importing matches projects by id or name, adds new ones, updates a project only when the feed's copy is newer, skips log entries it already has, and never deletes anything.

```json
{
  "format": "lifetracker.projects",
  "version": 1,
  "source": "roshos",
  "generatedAt": "2027-01-05T09:00:00+05:30",
  "projects": [
    { "id": "proj-example", "name": "Example app", "tools": ["claude"], "status": "building", "kind": "app",
      "progress": 40, "nextStep": "Wire the login page", "parent": null,
      "links": { "live": "", "repo": "" }, "updatedAt": "2027-01-05T08:55:00+05:30" }
  ],
  "logs": [
    { "projectId": "proj-example", "date": "2027-01-05", "minutes": 45, "note": "Fixed the feed", "progressDelta": 5 }
  ]
}
```

`tools`: claude, antigravity, chatgpt, other. `status`: live, building, paused, minor. `kind`: app, content, data, plan. `parent` is another project's id in the same feed.
