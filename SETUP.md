# VOFA member registration setup

The public form must **not** write members’ personal information into this GitHub repository. Repository commits and a public GitHub Pages site are not a private database. This setup keeps submissions in a Google Sheet owned by the register keeper; the sheet itself should remain private.

## One-time setup by the register keeper

1. Sign in to the Google account that should own the member data. Create a new Google Sheet and keep its sharing setting restricted to you and any specifically authorized editors. Do not enable “Anyone with the link” for the spreadsheet.
2. Copy the spreadsheet ID from its URL (`https://docs.google.com/spreadsheets/d/THIS_PART_IS_THE_ID/edit`).
3. In the sheet, open **Extensions → Apps Script**. Replace the editor contents with `apps-script/Code.gs`. Set `SPREADSHEET_ID` to the ID from step 2 and replace `ACCESS_CODE` with a strong, private group code. Save the project. The code is shared with members separately; do not put it in this repository or in the HTML page.
4. In Apps Script, choose **Deploy → New deployment → Web app**. Set **Execute as** to your account and access to **Anyone** so group members can submit without your Google sign-in. Review and accept the requested permissions, then deploy. Copy the Web App URL ending in `/exec`.
5. Edit `index.html` and replace `PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE` in `SUBMISSION_ENDPOINT` with the deployed URL. Commit that change and publish the site using GitHub Pages (Settings → Pages, if not already enabled).
6. Share the published form URL and the group access code privately with the 30 members. Do not share the Sheet URL with the group. Test one submission first and confirm it appears in the private sheet before circulating the form.

The receiver rejects submissions without the group code and consent, duplicate National ID numbers, and submissions beyond 30. The page does not display submitted records to members. The register keeper can manage, correct, or export the records directly in the private Sheet. If you change the Apps Script after deployment, create a new deployment version and update the endpoint if Google gives you a different URL.

## Privacy and operational notes

This form collects National ID numbers, phone numbers, and other personal data. Limit Sheet access to people who need it, use a Google account with two-step verification, and agree with members how the data will be used, retained, and deleted. The access code is a basic sharing safeguard, not identity verification; if it is forwarded, others could submit. The 30-record limit and duplicate check help with the intended group size but are not a substitute for access controls or backups.
