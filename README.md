# Stage Log

[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Storage](https://img.shields.io/badge/Storage-localStorage-2E7D32)](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) [![Claude API](https://img.shields.io/badge/Descriptions-Claude_API-D97757)](https://docs.claude.com/) [![GitHub Pages](https://img.shields.io/badge/Hosted_on-GitHub_Pages-222222)](https://memeepad.github.io/stage-log/) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

During my university internship I had to log my hours and a short description of what I did each day on a portal. I kept forgetting to do it, and by the end of the week I couldn't remember what I'd done on Tuesday.

So I made this little app for my phone. During the day I tap when I get in, when I go to lunch and when I leave, and I jot down a few notes. In the evening everything is ready to copy into the portal, and it helps me turn my notes into a proper description.

It's not meant to track my hours to the minute, just a rough guide so I don't forget to log the day.

It was designed for mobile, but **[Give it a try!](https://memeepad.github.io/stage-log/)**

<p>
  <img src="docs/today.png" alt="Today view with the punch button and the day's times" width="260">
  <img src="docs/description.png" alt="Notes turned into a description, marked as logged" width="260">
  <img src="docs/history.png" alt="Past days and settings" width="260">
</p>

## What it does

- **One button for the day.** It walks through clock in, lunch start, lunch end and clock out, and stamps the current time at each tap. If I forget, I can edit any time by hand.
- **Hours worked.** It counts live during the day and subtracts the lunch break.
- **Notes to description.** During the day I jot down rough notes in any style. In the evening, *Write description* turns them into a short first-person description in Italian or English, ready to copy into the official register. It keeps the wording neutral and only uses what's in the notes.
- **Logged or not.** Once I've copied a day into the register, I mark it as logged. Days still missing stand out in the list.
- **Past days.** I can open any day from the list, the arrows or the date picker to check it or fix it.

## How it works

It's plain HTML, CSS and JavaScript, with no framework, build step or backend:

```
index.html   layout
style.css    styles, light and dark mode
app.js       all the logic
```

Everything is saved in the browser's `localStorage`, so the data never leaves the device.

To write descriptions inside the app, I add an Anthropic API key in Settings, and the app calls the Claude API directly. Without a key, the button opens Claude with the prompt already filled in. In Settings I can also describe my role, so the wording fits the job, and choose short or detailed descriptions.

## Running it

Open `index.html` in a browser, or publish the folder with GitHub Pages (Settings → Pages → deploy from `main`).

On iPhone, open the page in Safari and tap Share → Add to Home Screen. It then opens full-screen like a normal app.

## License

MIT
