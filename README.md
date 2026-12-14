# Calendar app

An installable calendar (PWA) built on the ai-tos app starter: header, side menu, standard pages, light/dark, auto-update, Download Beta and health reports.

**Live (once Pages is on):** https://neyshanaddo-chat.github.io/Calander-app/

## What it does
- Month view (weeks start Monday). Tap a day to see it, **+ Add** to add an event.
- **Connected apps** page and a **Your apps** list in the side menu link to: My Life, Rostering app, Project manager, Clock and Switch board.
- **Import** brings other apps' dates onto the calendar, tagged with the app's name. Importing again replaces that app's old copy.
  - **My Life:** its backup file (Settings → Download backup). Open tasks with a due date, active goals' target dates and any events.
  - **Rostering app / Project manager:** a `.ics` calendar file.
- **Add-to-calendar link:** any app can open
  `…/Calander-app/#add?title=Late%20shift&date=2026-12-20&time=14:00&end=22:00&from=roster`
  (`from` = `roster`, `projects` or `my-life`; `time`, `end`, `notes` optional). The calendar asks before adding it.
- **100-day cycle:** start one on Home (or import My Life, whose 100-Day AI Skills Project becomes the cycle). Shows day N of 100, days done, streak, a progress bar and marks every cycle day on the calendar. Tick days from Home or the selected day.
- **Download .ics** exports everything for Google Calendar, Apple Calendar or Outlook.

All data stays on the device (localStorage). Nothing is sent anywhere except the anonymous health reports (off until `HEALTH_URL` is set in `health.js`).

## Updating
Bump `APP_VERSION` in `index.html` **and** `version.json` on every change, and add any new file to `FILES` in `sw.js`.
