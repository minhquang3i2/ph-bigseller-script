# BigSeller Mark Printed (PH)

Userscript for the BigSeller Orders page: Sort Guard, Mark printed, Summary list.

## How to print a summary list

1. Open BigSeller **Orders**. Click **Summary list** (bottom left).
2. Type the list number, for example `74`.
3. Click **PRINT**.

- First time on a computer: open the setup link from your manager. Sign in to BigSeller first.
- New Pickup file: click **New file**, paste the link. Do it on one computer only.
- Red button: some orders are not in Shipping. Check them, then click it to print the rest.
- Keep the BigSeller Orders tab open until the sheet is printed.

## For developers

- `mark-printed.user.js` on `main` is the release. **A push to `main` goes to all computers** in about 5 to 10 minutes.
- For each release, raise `// @version` and `var VERSION` together. Never lower them. To roll back, release the old code with a higher number.
- Before a push, run `node test.js` and `node test_summary_list.js` (Playwright and Chromium). Both must say `PASS ALL`.
- Never put passwords, tokens, setup links, connect codes, internal links or order data in this repo.
