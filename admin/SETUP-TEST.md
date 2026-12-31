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

Nothing is analyzed yet.

## Test settings: Standard and Sandbox (v79)
Settings > TEST SETTINGS (closed menu, last thing in the free and the paid Settings).
- TESTING: Free / Paid. SETUP: Standard / Sandbox. SANDBOX: START OVER (asks first).
- Standard is the app as it is. The Sandbox is one blank band: it opens this setup, tapping the blank logo square fills in a test logo, saves as you go, and SAVE opens the app as that band.
- Everything the Sandbox saves has `sb:` in front of its name in the browser's storage (the `SBX` block at the top of `Rehearsal.html` and `admin/index.html`; keep the two the same). It never writes any of Standard's data.
- START OVER removes only the `sb:` data. It never touches Google Drive.
- The Sandbox has no drill or music yet: reading a show out of Drive is not built.
