# VOFA member registration

The static page uses Google Sign-In and a Google Apps Script endpoint to save member records to a private Google Sheet. Members can submit or update the row associated with their verified Google account. The page does not load or display the shared register.

## Configure Google Sign-In

1. In Google Cloud Console, configure the OAuth consent screen for the member-registration app.
2. Create an OAuth client ID with application type **Web application**.
3. Add `https://joechoka.github.io` as an authorized JavaScript origin.
4. Copy the client ID. It is a public identifier, not a client secret.

## Configure the private sheet and saving endpoint

1. Keep the spreadsheet private to register keepers. Anyone with access to the spreadsheet can read the member records.
2. From the spreadsheet URL, copy the ID between `/d/` and `/edit`.
3. Create a standalone project at [Google Apps Script](https://script.google.com/).
4. Replace its `Code.gs` with the contents of this repository's `Code.gs`.
5. In **Project Settings > Script properties**, add:
   - `VOFA_SPREADSHEET_ID`: the spreadsheet ID from step 2.
   - `VOFA_GOOGLE_CLIENT_ID`: the OAuth client ID from the previous section.
   - `VOFA_SHEET_NAME`: `Member Submissions` (optional; this is the default).
6. Deploy the Apps Script as a web app:
   - **Execute as:** your account (the account that can edit the private spreadsheet).
   - **Who has access:** Anyone.
   - Authorize the requested Google Sheets and external-request permissions.
7. Copy the deployed web-app URL. It must start with `https://script.google.com/macros/s/` and end with `/exec`.
8. In `index.html`, replace `PASTE_GOOGLE_OAUTH_CLIENT_ID` and `PASTE_APPS_SCRIPT_WEB_APP_URL` in the `CONFIG` object with the OAuth client ID and deployed URL.
9. Commit and push the updated `index.html` to the `main` branch. GitHub Pages will publish it.

The endpoint accepts submissions only when Google verifies the ID token for the configured OAuth client. It validates required fields and consent, then inserts or updates the row for that verified Google email. The endpoint does not return spreadsheet data to members.

## Access and privacy

This configuration allows any Google account to register, as requested. The Google account email is saved alongside the member details. The spreadsheet itself must remain private; do not make it public or share it with all members. Members can only submit or update their own record through the page, while register keepers manage the complete register directly in Google Sheets.

Do not add OAuth client secrets, private keys, or other credentials to this repository. If Google Cloud does not permit the GitHub Pages origin for the OAuth client, use a custom domain you control for the site and register that origin instead.
