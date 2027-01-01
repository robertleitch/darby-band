# Director setup: test site

The old admin page is now `admin/admin-old.html`.

A clickable test page for reviewing the director setup flow. It is **not** linked from the live app.

- Open `admin/` and it runs full screen, like the real app. Add `#test` to the address (`admin/#test`) to get the black review bar for jumping to any screen or starting over.
- Every screen has its own address: `admin/#analyze`, `#drive`, `#files`, `#review`, `#colors`, `#publish`, `#fee`, `#signin`, `#join`, `#license`, `#band`, `#computer`, `#welcome`. With the review bar: `admin/#test-analyze`.
- What you type is saved in this browser only (localStorage).
- Payment is pretend. Nothing is charged. Director sign-in (`#signin`) is real.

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
- The built show is `fc_show`, the answers `fc_showans`, and what a later change needs is `fc_showsrc` (zipped). `builtShow()` in `Rehearsal.html` plays it in Standard and in the Sandbox. PUT IT BACK in APP SETUP removes it and the show built into the app plays again.
- `showCarry()` in `Rehearsal.html` moves the director's work (chains, edits, to-dos, rits) onto the new show by the sets' names, once, at the next open (`fc_showprev`).
- Props come from the Charts PDF (one page a set). Where the drill and the score don't agree, setup asks Drill or Score; each one is a box in Show Setup, and changing it builds the show again on the device.
- `meet()` in `fc-show.js` finds who crosses, pushes or rides a prop (`D.spots`). It uses the drill notes, or a best guess marked as one. The director's own picks are in `rm_showed` under `spots`.

## Test settings: Standard and Sandbox (v79)
Settings > TEST SETTINGS (closed menu, last thing in the free and the paid Settings).
- TESTING: Free / Paid. SETUP: Standard / Sandbox. SANDBOX: START OVER (asks first).
- Standard is the app as it is. The Sandbox is one blank band: it opens this setup, tapping the blank logo square fills in a test logo, saves as you go, and SAVE opens the app as that band.
- Everything the Sandbox saves has `sb:` in front of its name in the browser's storage (the `SBX` block at the top of `Rehearsal.html` and `admin/index.html`; keep the two the same). It never writes any of Standard's data.
- START OVER removes only the `sb:` data. It never touches Google Drive.
- The Sandbox is blank until its files are analyzed. The first time files are found in APP SETUP, the setup opens by itself.

## Director sign-in and shared saving (v128)
`fc-save.js` signs a director in with Google and keeps the setup and the finished show on the server (Firestore, project `field-commander-caddf`), so a computer and a phone share them. Students never load it. Standard and the Sandbox are saved apart.
- If a newer save arrives while the page is in use it asks first. Nothing runs while the show plays. With no signal the device keeps its own copy and saves later.
- START OVER in the Sandbox empties the Sandbox on every signed-in device. Standard is not touched.
- `firestore.rules` is the lock: an account can only open its own save. It must be pasted in Firebase > Firestore > Rules by hand.
- Google Folder screen > TURN ON keeps a scrambled copy in SETUP > AppData. Google's pass lasts about an hour; after that the side panel shows "Update the copy".
- There is no button yet to bring the Drive copy back (`FCSave.drvRead`).

## Everything in the cloud (v134)
Everything a director makes is saved to the account: the setup and show, to-dos, chains, blocks, the day's list, debrief answers, edits and settings. The device always keeps its own copy.
- The small things are one document, `directors/<uid>/<std|sb>/work`, merged item by item against what was last saved (`fc_base:`). A chain or block changed on two devices is kept twice ("Phone: Warm-up"). Something deleted on one device and changed on the other stays. Debrief answers are put together and the show is built again.
- Nothing is sent or changed while the met or show plays, or while PLAN, a builder or Show Setup is open. Settings from another device are used at the next open (`fc_pend:`).
- Stays on the device: light and speaker timing, volume, click on or off, tempo, and what is loaded.
- APP SETUP starts with YOUR ACCOUNT: saved, waiting with no signal, or sign in.
- The recording goes scrambled to SETUP > AppData in the director's own Google Drive, once the Drive copy is turned on, and other devices get it from there. It never goes to the app's server.
- START OVER also covers all of this. A device that was off is emptied when it comes back, and its old items don't return.
