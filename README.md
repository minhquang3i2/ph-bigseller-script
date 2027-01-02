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

## Pickup

One Excel file with every order the couriers picked up on one day (transit time), for accounting. Bulacan and all FBS-PH warehouses.

1. BigSeller Orders page > **Pickup**.
2. Choose the pickup date (yesterday is already chosen) and click **Download**. It takes 1 to 5 minutes. Keep the tab open.

- Orders canceled after pickup are in the file. Orders completed on that day without a transit time are added, with a note in the last column.
- The number of orders must be the same as BigSeller's own count. If not, no file is saved and the box says why.
- It only reads orders.

## Print sticker (1 PC, up to 3 printers)

1. On the PC with the printers: download this repo as ZIP, unzip, double-click `print-helper/start-helper.cmd`. Keep the window open.
2. BigSeller Orders page > **Print sticker** > **Set up printers**: choose the Windows printer of Printer 1, 2, 3. **Test** prints a number card.
3. Click the box of a printer, type the list number and click the right list below, or press Enter, check the name on the screen, and press Enter again. Or scan the QR code of the summary list, that prints at once. The pile prints by itself, title sticker last.

The helper updates itself: `launcher.ps1` downloads a newer `print-helper.ps1` from `main`, tries it on another port, and switches only after 15 minutes without use and with no list printing. If it fails, the old version stays. To release a helper version, raise `$VERSION` in `print-helper.ps1`. `launcher.ps1` and `start-helper.cmd` do not update themselves.

With helper 1.5 or newer the page gets the stickers straight from BigSeller (one PDF per platform and courier, every page matched to its order) and hands them to the helper. The BigSeller print plugin is not used, so its "Select an export location" boxes do not appear.

Without the helper the stickers print one list at a time.

## Out of stock (off)

Every 15 minutes the script reads the OSS column of the Dispatch tab. The orders get the mark **Hết hàng** and the note `Out of stock: 2026-12-30` in BigSeller.

Works only on a computer that opened the Orders page once with `#phoos=<Google Sheet file id>` at the end. `#phoos=off` stops it. Never write the file id in this public repo.

- Every 15 minutes it looks up only the numbers that are new in the column, every 2 hours the whole column.
- Runs while a BigSeller Orders tab is open on that computer. **Run now** runs it at once, **Check only** counts and changes nothing.
- Empty cells and gaps in the column do not matter. The script compares its count with the sheet's own count and warns when they differ.
- The date is the date of the Dispatch tab (cell AL3, it follows C2) when the script first sees the number. A date in the note is never changed, also when the number stays or comes back on a later day. If C2 is not today, the script uses today's date (Manila) and says so.
- Canceled orders, shipped orders and orders of other warehouses get no mark. The script only adds marks, it never removes one.
- If the mark is removed by hand while the number is still in the sheet, the next round adds it again.

## Test tools (hidden)

Unfinished features sit together behind one button. Open the Orders page once with `#phtest=on` at the end to see **Test tools** on that computer. `#phtest=off` hides it. For developers: a feature adds itself with `ttAdd('Name', openFunction)`.

### Late list

Lists the Bulacan orders printed yesterday or earlier that are still in Shipping. Reading changes nothing.

- **LATE**: no PACKED SCAN mark, make them again.
- **Product still out of stock**: contains a code typed in the box.
- **Packed or not is unknown**: tick a courier only when all its packed parcels were scanned. Orders of a courier without a tick never go to LATE.
- **Packed, waiting for the courier** and **Packed more than 1 day ago**: do not make them again.
- **Send back to a new round** clears the printed mark. Locked: it works only with our own test orders, manual with a tracking number starting with TESTPACK (`LS.REAL`).

## Packed scan (test, off)

Scan the sticker of each packed parcel. The order gets the mark **PACKED SCAN** in BigSeller and stays in Shipping. It does not ship the order and does not change the printed mark.

Works only on a computer that opened the Orders page once with `#phpacked=on` at the end. `#phpacked=off` stops it.

1. BigSeller Orders page > **Packed scan (test)**. Type your name.
2. Scan. Green = saved. Yellow = nothing to do (already packed, already with the courier). Red = stop, read the text, give the parcel to the admin.
3. Wrong parcel: click **Remove a mark**, then scan that parcel.

- Name and time are saved in the pick note of the order (`Packed: Name 2026-12-29 14:50`, Manila time), so every computer sees them. This computer also keeps its own list for 7 days (**Copy list**).
- The mark stays after void and revert. When the order was printed again after the scan, the old mark does not count: scan the parcel again.

## For developers

- `core.js` holds all the features. Edit this file. `mark-printed.user.js` is the file people install: a small loader with a copy of `core.js` inside. It is built, do not edit it by hand.
- Each computer checks `core.js` on `main` every 5 minutes. **A push to `main` goes to all computers** in about 5 to 10 minutes. The page reloads by itself only after 3 minutes with no clicks, and never during a run, with orders ticked or with a dialog open.
- If a new version fails to start, the computer goes back to the copy inside `mark-printed.user.js`. A version that starts but works wrongly is NOT caught: release the old code with a higher number.
- For each release, raise `// @version` and `var VERSION` in `core.js` together. Never lower them. Rebuild `mark-printed.user.js` with the same number.
- Before a push, run `node test.js`, `node test_lists.js`, `node test_summary_list.js`, `node test_stickers.js`, `node test_print_sticker.js`, `node test_pickup_download.js`, `node test_packed_scan.js`, `node test_late_list.js` and `node test_loader.js` (Playwright and Chromium). All must say `PASS ALL`.
- Never put passwords, tokens, setup links, install links, connect codes, internal links or order data in this repo.
