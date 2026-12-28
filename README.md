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
- Product codes that differ only in where the dash sits (`CB-2SHORT` and `CB2-SHORT`) count as the same product: it prints, with a note on the sheet. A dash between two numbers still counts (`1-1` is not `11`).
- Canceled orders are never printed.
- A sheet with a red **STOP** line is not complete. Do not use it, print again.
- Keep the BigSeller Orders tab open until the sheet is printed.

## Lists (test, hidden)

Splits new orders into lists and gives a list to a packer, without the Pickup file. The button shows only on a computer that opened the Orders page once with `#phlists=A` at the end (use another letter on each computer). `#phlists=off` hides it again.

1. **Make lists**: takes orders with no label printed and no pick note, sorts them by product, and writes the list name in the BigSeller pick note.
2. **Give list and print**: writes the packer and picker in the pick note of every order, reads every order back, then prints the summary list. If one order was not saved, nothing is printed.
3. Print the labels with BigSeller's own button.

If the script is down: filter orders with no label printed, sort by Merchant SKU, select one page of 100, then Bulk Action > edit pick note > fill all.

## Stickers by product (test, off)

Works only on a computer that opened the Orders page once with `#phstickers=on` at the end. `#phstickers=off` stops it.

1. Print the summary list as usual. It now has a table: sticker 1-63 is this product, 64-90 is that product. Colors and sizes of one product are next to each other, each one separate. Orders with 2 or more products come last.
2. Click **Print stickers (Scan to Print)**, choose the document tab, choose the printer, scan the QR code of the sheet.

The table is right only for stickers printed this way. Stickers printed from the Orders page come out in BigSeller's own order.

## Print sticker (1 PC, up to 3 printers)

1. On the PC with the printers: download this repo as ZIP, unzip, double-click `print-helper/start-helper.cmd`. Keep the window open.
2. BigSeller Orders page > **Print sticker** > **Set up printers**: choose the Windows printer of Printer 1, 2, 3. **Test** prints a number card.
3. Click the box of a printer, scan the QR code of the summary list (or type the list number + Enter). The pile prints by itself, title sticker last.

Without the helper the stickers print one list at a time.

## Scan station (pickers and packers scan their badge)

Use it on ONE computer, the one next to the sticker printers. Nothing happens on a computer until someone clicks **Scan station**.

1. First time: **Scan station** > **Set up**: print the badges and the area codes. Printers are set in **Print sticker**.
2. Picker: scan your badge, then 1 to 4 summary lists. The screen says where each box goes. When you come back, scan only your badge.
3. Packer: scan your badge. The screen gives your list and the area, the stickers print. When you finish, scan your badge again: next list.
4. Lunch or home: scan **DONE**, then your badge.

Times are kept on that computer (**Admin** > **Save all times**). With a station code it also fills the PACKER tab: empty cells only, never over what an admin typed. Two computers do not share their lists yet.

## For developers

- `core.js` holds all the features. Edit this file. `mark-printed.user.js` is the file people install: a small loader with a copy of `core.js` inside. It is built, do not edit it by hand.
- Each computer checks `core.js` on `main` every 5 minutes. **A push to `main` goes to all computers** in about 5 to 10 minutes. The page reloads by itself only after 3 minutes with no clicks, and never during a run, with orders ticked or with a dialog open.
- If a new version fails to start, the computer goes back to the copy inside `mark-printed.user.js`. A version that starts but works wrongly is NOT caught: release the old code with a higher number.
- For each release, raise `// @version` and `var VERSION` in `core.js` together. Never lower them. Rebuild `mark-printed.user.js` with the same number.
- Before a push, run `node test.js`, `node test_lists.js`, `node test_summary_list.js`, `node test_stickers.js`, `node test_print_sticker.js`, `node test_station.js` and `node test_loader.js` (Playwright and Chromium). All must say `PASS ALL`.
- Never put passwords, tokens, setup links, install links, connect codes, internal links or order data in this repo.
