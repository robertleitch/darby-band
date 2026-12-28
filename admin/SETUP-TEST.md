# Director setup: test site

The old admin page is now `admin/admin-old.html`.

A clickable test page for reviewing the director setup flow. It is **not** linked from the live app.

- Open `admin/` and it runs full screen, like the real app. Add `#test` to the address (`admin/#test`) to get the black review bar for jumping to any screen, Google settings, demo Drive, or starting over.
- What you type is saved in this browser only (localStorage).
- Payment, email and sign-in are pretend. Nothing is charged or sent.

## Google Drive

In full-screen mode, the first Google step asks once for the Client ID and API key (saved on that device). In `#test` mode, with no keys, it uses a **demo Drive** with sample folders and files.

On darbybandscores.org the page **reuses the Google keys already saved in the live app** (Client ID and Picker API key from the app's Google Drive settings), so nothing new is needed there. Otherwise, to use a real Drive:

1. In Google Cloud, create a project and turn on the **Google Drive API** and the **Google Picker API**.
2. Under Credentials, create an **OAuth client ID** (type: Web application). Add the page's address as an authorized JavaScript origin, for example `https://darbybandscores.org`.
3. Create an **API key** and limit it to the Picker API.
4. On the OAuth consent screen, add yourself as a test user.
5. On the test page, click **Google settings** and paste the client ID, the API key and the project number.

What the page does with Drive (scope `drive.file`, so it only sees what the director picks or what Field Commander creates):

- **Google Folder**: opens Google Picker to choose a folder, or takes a pasted folder link. Then it creates `Field Commander Files` with `Drill`, `Music`, `Audio` and `Video` inside it.
- **Show files**: files dropped from the computer are uploaded into the right subfolder. **Add from Google Drive** opens the Picker (multi-select, starting in the chosen folder). Each file is sorted by type. Google Docs and Sheets are test-read by exporting them as text or CSV, to prove the app can see them.
- **Review**: shows every file with its type and status (Usable / Needs a fix / Usable with AI).

Nothing is analyzed yet.

## Test settings: Standard and Sandbox (v79)
Settings > TEST SETTINGS (closed menu, last thing in the free and the paid Settings).
- TESTING: Free / Paid. SETUP: Standard / Sandbox. SANDBOX: START OVER (asks first).
- Standard is the app as it is. The Sandbox is one made-up band (Maple Ridge) with every answer filled in up to the Google Folder: it opens this setup, saves as you go, and SAVE opens the app as that band.
- Everything the Sandbox saves has `sb:` in front of its name in the browser's storage (the `SBX` block at the top of `Rehearsal.html` and `admin/index.html`; keep the two the same). It reads Standard's Google keys but never writes any of Standard's data.
- START OVER removes only the `sb:` data. It never touches Google Drive.
- The Sandbox has no drill or music yet: reading a show out of Drive is not built.
