# MSU demo simulation: findings to fix

Found by running docs/demo-walkthrough-msu.md in the browser (Parts 0 to 10 and 12b; 11 and 12 skipped). Work list for the next session; remove this file once the fixes are done.

Decision (user): technicians keep seeing prices and receipt amounts (finding 30); reword the script, do not hide them.

## App: dates on actions (one shared fix)
- 21 Mark prepared saves today: add "Prepared on" (default now, past allowed, not before last entry). Confirm dialog body is empty.
- 25 Finish stocking: add "Finished on".
- 35 Water-quality "Action taken": add "Action taken at".
- 52 Close batch / close cycle: add "Closed on".

## App: bugs
- 4 Hatchery short code: leaving the name field writes the suggestion into the code field (overwrites/appends). Suggest as placeholder only; apply on save if empty. hatchery-edit-dialog.component.ts suggestCode()/(blur).
- 5 Staff account email required though the app sends no email: make optional, generate placeholder (users.component.ts ~80, FarmUserDtos.cs ~37/61).
- 13 Notifications say "documents in order" while listing Al's expired TESDA; count expired staff licences under Needs attention and on the Overview.
- 17 0 kg on hand shows green "OK": say "None in stock".
- 20 Opening a lot highlights the Items tab instead of Receipts.
- 33 Record operations header shows today's day of culture for any date (Nov 22 should be day 70, Dec 10 day 88).
- 34 Mortality saved summary omits the cause; count shows "1550".
- 36 Logbooks list row shows "Out of range" but not the alert status (Resolved); default 14-day range hides older entries.
- 37 Activity log "Data changes" shows raw entity dumps (IDs, RowVersion, UTC); "User actions" shows "Log · Create", "Feeding · SaveSheet". Plain wording.
- 40 Harvest time in the future: Save disabled with only a generic message; the date field needs its own ("Can't be later than now").
- 46 Saving a sale returns to the harvest, not the new sale.
- 47 Price terms default to Base-10 for every customer; consider a default price term per customer.
- 48 Sale page summary row has an empty 4th tile.
- 51 Customer's kg in a tally box that scrolls on its own; add "Go to container no." or similar.
- 53 Cycle page shows "—" for closed batches' DOC; show final.
- 54 Closed cycle shows two badges (Closed + Completed); keep one.
- 56 Cycle codes rendered with non-breaking hyphens U+2011: copy/paste breaks search. Use normal hyphens + nowrap.
- 58 Order form text shows "(DEC-261)" to users; remove, check other screens for DEC numbers.
- 61 Sidebar sometimes narrow with wrapped labels right after navigation (sale page, fry order page). Investigate.
- 3 Overview shows "Stock a batch" when the farm has no ponds; should say "Add ponds".
- 9 Settings review shows two rows per water test; make one.
- 10 Standards page shows "pH pH"; † marker not shown.
- 28 Batch Stocking details omit the pond water readings at stocking.
- 45 Saved harvest page shows the whole edit form below; consider an Edit button.

## App: number, date and wording consistency
- 14, 31 ISO dates in messages/options (2026-10-07, "exp. 2027-03-12"): use farm date format.
- 19, 42, 49, 57 Quantities: "600.000", "20.000", "2846.00 kg" toast, "1,996.000 kg", "container(s)", 0.4 vs 0.40 on the same page. One kg format.
- 26 Receive fry review: 300000, 108450 unformatted. 27 Stocking review time "2026-09-13 07:30".
- 11 "Licenses and certificates ." stray space.
- 43 Harvest review "in Container"; 50 dispatch receipt says "crates" while app says "containers"; SFSC no. sits in the farm header line, belongs with lot/pond.
- 32 Technician Overview feeding table: Kg column wraps "not yet".

## App: badges and icons
- 22 Prepared: header info blue vs tab green. 44 Post-harvest and 60 Under preparation in warning gold: normal states, use neutral/info.
- 15, 55, 59 Header icons with no gap (pond form, Close this batch, Record an order, Current preparation).
- 23 Lot picker in "Add an entry" has no label.

## New requests (user)
- A. Fry receipt number is hard to remember/trace. Keep the hatchery's own number as typed (it is their document) and add a farm reference built from the hatchery code and arrival date, e.g. `SNA-260913` (+ `-2` for a second delivery that day), shown with the arrival date and time wherever a delivery is picked or referenced: "SNA-260913 · Sep 13, 05:30 · receipt SNA-DR-0912". Needs a DEC.
- B. Reference identifiers (lot codes, DR numbers, cycle codes, batch codes, receipt and delivery numbers, Farm ID) shown in one consistent style: a monospace "reference chip" (like the existing Farm ID / "Lot 01" chips), linking to the record's detail page, normal hyphens so copy/paste works. Shared component (e.g. `<fpms-ref>`) in shared/fpms, tokens only. Needs a DEC.

## Demo script updates (docs/demo-walkthrough-msu.md)
- 1 Admin's forced password change. 2 Farm codes upper case (seed USM-AQUA, SARANGANI-AQUALAND).
- 6 "Water test reminders", 1 a day. 7 Show on printouts under Settings → Document types. 8 Mention the review step on every form.
- 12 Backup banner is local-only; check the real server.
- 16 Pond inlet/outlet/aeration under More details. 18 "Feed Stocks"/"Pond Stocks"; Brand under More details; no "Pond stock total" (Suppliers shows "Bought this year"). 24/29 dates follow D; confirm steps; "Create 2 batches"; acclimation/survival under More details.
- 30 Technicians do see prices and receipt amounts: reword.
- 36 Logbooks: set the start date back. 37 Activity log: use User actions.
- 38/39 FCR 0.01 because only 3 feedings per pond: record more feeding or explain; day strip zeros.
- 40 Harvest times must be before the time of recording. 41 Lot code is 26-0-22-02-01-01 (year first). 43 Fill in each container switches to By container.
- 46 Open the sale from Harvests → Sales after saving. 47 Choose Processing plant price terms.
- 55 Close-batch blank-days list is expected.
