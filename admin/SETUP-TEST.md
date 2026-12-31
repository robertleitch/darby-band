# Director setup: test site

The old admin page is now `admin/admin-old.html`.

A clickable test page for reviewing the director setup flow. It is **not** linked from the live app.

- Open `admin/` and it runs full screen, like the real app. Add `#test` to the address (`admin/#test`) to get the black review bar for jumping to any screen or starting over.
- Every screen has its own address: `admin/#analyze`, `#drive`, `#files`, `#review`, `#colors`, `#publish`, `#fee`, `#signin`, `#join`, `#license`, `#band`, `#computer`, `#welcome`. With the review bar: `admin/#test-analyze`.
- What you type is saved in this browser only (localStorage).
- Payment, email and sign-in are pretend. Nothing is charged or sent.

## Google Drive

The director pastes one link: their band's Google Drive folder, shared as "Anyone with the link". No codes and no Google sign-in. `fc-drive.js` reads it with the app's own Google key, which sits in the page on purpose: it only answers on darbybandscores.org, and only reads. From any other address (a local copy too) Google refuses it.

- It looks for `Drill`, `Scores` (with `Show Music` and `Other Music`) and `Audio`, in the folder itself or inside `SHOW`. Loose files are sorted by type. Videos come from YouTube playlists, in Settings > APP SETUP.
- **Review** shows every file with its type and status (Usable / Needs a fix / Usable with AI).

## Analyze (v126)

`fc-show.js` reads the files on the device, with no AI and no tokens: the Pyware `.3dz` (sets, counts, instructions, notes, tap times, props), the MusicXML scores, and the printed coordinate sheets PDF (the dots; Pyware scrambles them in its own file). PDFs are read with pdf.js (`lib/`, Apache-2.0), loaded only when there is one.

- It lines the drill sets up with the music, asks about what does not match, one question per screen, and builds the show. Unanswered questions get a best guess, and it says so.
- **Check my whole show**, **Check tempos and holds** and **Analyze a part or section** run. **Read a PDF score** is not built: it needs AI.
- Typed answers are kept with the show, but only a typed tempo changes anything. Understanding other typed answers needs AI.
- Special jobs come from the notes in the Pyware cast list ("Lift G9 in part 1"). Tap a person on the field and their card shows the jobs for that part. A show analyzed before v127 has none until ANALYZE is run again.
- When the drill notes plainly say how a prop is used ("sit on desks", "move desks"), its question is a yes or no with the notes quoted.
- The built show is `fc_show`, the answers `fc_showans`. Only the Sandbox plays it (`builtShow()` in `Rehearsal.html`); Standard keeps the built-in show.

## Test settings: Standard and Sandbox (v79)
Settings > TEST SETTINGS (closed menu, last thing in the free and the paid Settings).
- TESTING: Free / Paid. SETUP: Standard / Sandbox. SANDBOX: START OVER (asks first).
- Standard is the app as it is. The Sandbox is one blank band: it opens this setup, tapping the blank logo square fills in a test logo, saves as you go, and SAVE opens the app as that band.
- Everything the Sandbox saves has `sb:` in front of its name in the browser's storage (the `SBX` block at the top of `Rehearsal.html` and `admin/index.html`; keep the two the same). It never writes any of Standard's data.
- START OVER removes only the `sb:` data. It never touches Google Drive.
- The Sandbox is blank until its files are analyzed. The first time files are found in APP SETUP, the setup opens by itself.
