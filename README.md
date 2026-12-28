# BigSeller Mark Printed (PH)

Userscript for the BigSeller Orders page: Sort Guard, Mark printed, Summary list.

## How to print a summary list

1. Open BigSeller **Orders**. Click **Summary list** (bottom left).
2. Type the list number, for example `74`.
3. Click **PRINT**.

- First time on a computer: install the script, sign in to BigSeller, then open the private setup link once. That is all.
- New Pickup file: click **New file**, paste the link. Do it on one computer only.
- The script finds orders in every BigSeller tab and compares each order with the Pickup file (order, products, quantity).
- All the same: it prints. Something is different: **nothing is printed**, a red box shows every problem. Read it, then choose what to print.
- Canceled orders are never printed.
- A sheet with a red **STOP** line is not complete. Do not use it, print again.
- Keep the BigSeller Orders tab open until the sheet is printed.

## For developers

- `core.js` holds all the features. Edit this file. `mark-printed.user.js` is the file people install: a small loader with a copy of `core.js` inside. It is built, do not edit it by hand.
- Each computer checks `core.js` on `main` every 5 minutes. **A push to `main` goes to all computers** in about 5 to 10 minutes. The page reloads by itself only after 3 minutes with no clicks, and never during a run, with orders ticked or with a dialog open.
- If a new version fails to start, the computer goes back to the copy inside `mark-printed.user.js`. A version that starts but works wrongly is NOT caught: release the old code with a higher number.
- For each release, raise `// @version` and `var VERSION` in `core.js` together. Never lower them. Rebuild `mark-printed.user.js` with the same number.
- Before a push, run `node test.js`, `node test_summary_list.js` and `node test_loader.js` (Playwright and Chromium). All must say `PASS ALL`.
- Never put passwords, tokens, setup links, install links, connect codes, internal links or order data in this repo.
