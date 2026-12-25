# Calendar app

An installable calendar (PWA) built on the ai-tos app starter: header, side menu, standard pages, light/dark, auto-update, Download screen and health reports.

**Live:** https://neyshanaddo-chat.github.io/Calander-app/

## What it does
- Month view (weeks start Monday). Tap a day to see it, **+ Event** to add an event, tap an item to change it. **+ Shift** opens the Rostering app on that day, which saves the shift into this app's `events`. Deleting can be undone.
- **Shifts:** DoorDash, Support work, Cleaning or Other, with the last times remembered for each job. An end time earlier than the start means it finishes the next day; it stays one item on the day it starts. Shifts show as lettered chips on the month, other events as dots.
- **Holiday pay days** (`paydays.js`): Australian public holidays for your state (Settings), marked `$`. The state is guessed from the device's time zone until you pick one. They are also saved in `events` (`kind: "holiday"`) so Mini Me shows them.
- **Connected apps** page and a **Your apps** list in the side menu link to: My Life, Rostering app, Project manager, Clock and Switch board.
- **Import** brings other apps' dates onto the calendar, tagged with the app's name. Importing again replaces that app's old copy.
  - **My Life:** its backup file (Settings → Download backup). Open tasks with a due date, active goals' target dates and any events.
  - **Rostering app / Project manager:** a `.ics` calendar file.
- **Download screen** (`download.js`): in a browser the app shows its icon and one Download button. `#download` opens it any time (`#beta` still works).
- **Add-to-calendar link:** any app can open
  `…/Calander-app/#add?title=Late%20shift&date=2026-12-20&time=14:00&end=22:00&from=roster`
  (`from` = `roster`, `projects` or `my-life`; `time`, `end`, `notes` optional). The calendar asks before adding it.
- **100-day cycle:** start one on Home (or import My Life, whose 100-Day AI Skills Project becomes the cycle). Shows day N of 100, days done, streak, a percentage ring and marks every cycle day on the calendar. Tick days from Home or the selected day.
- **Download .ics** exports everything for Google Calendar, Apple Calendar or Outlook.

All data stays on the device (localStorage). Nothing is sent anywhere except the anonymous health reports (off until `HEALTH_URL` is set in `health.js`).

## Updating
Bump `APP_VERSION` in `index.html` **and** `version.json` on every change, and add any new file to `FILES` in `sw.js`.

Add each new year of holidays to `paydays.js` from the [Fair Work Ombudsman list](https://www.fairwork.gov.au/employment-conditions/public-holidays) once it is published. 2028 and 2029 are only in for WA so far.

## Mini Me reads this app's storage
[Mini Me](https://neyshanaddo-chat.github.io/My-Life/mini-me/) is on the same web address, so he reads `events` and `cycle` from localStorage. Keep both names, keep the app at the same address, and keep these fields:
- `events`: a plain list of `{ id, title, date: 'YYYY-MM-DD', time: 'HH:MM' or '', end: 'HH:MM' or '', notes, src }`, plus our own `kind` (`shift`, `event` or `holiday`). He reads the first 3000.
- `cycle`: `{ title, start: 'YYYY-MM-DD', days, src }`.
- He takes an item for work when `src` is `roster` or the title has DoorDash, support, care, clean, shift or work in it. So shift titles must have one of those words, and holiday titles must not.
