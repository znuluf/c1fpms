# MSU demo simulation: findings to fix

Found by running docs/demo-walkthrough-msu.md in the browser (Parts 0 to 10 and 12b; 11 and 12 skipped). Work list for the next session; remove this file once the fixes are done.

Decision (user): technicians keep seeing prices and receipt amounts (finding 30); reword the script, do not hide them.

## App: bugs
- 20 Opening a lot highlights the Items tab instead of Receipts. Not changed: a lot belongs to its item, and the breadcrumb says Items.
- 47 Price terms default to Base-10 for every customer; consider a default price term per customer.
- 61 Sidebar sometimes narrow with wrapped labels right after navigation (sale page, fry order page). Investigate.

## App: number, date and wording consistency
- 31 ISO dates in options (2026-10-07, "exp. 2027-03-12"): use farm date format.
- 19, 42, 49, 57 Quantities: "600.000", "20.000", "2846.00 kg" toast, "1,996.000 kg", "container(s)", 0.4 vs 0.40 on the same page. One kg format.
- 27 Stocking review time "2026-09-13 07:30".
- 11 "Licenses and certificates ." stray space.
- 43 Harvest review "in Container"; 50 dispatch receipt says "crates" while app says "containers"; SFSC no. sits in the farm header line, belongs with lot/pond.
- 32 Technician Overview feeding table: Kg column wraps "not yet".

## App: badges and icons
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
- 46 A new sale now opens its page after saving: say so. 47 Choose Processing plant price terms.
- 55 Close-batch blank-days list is expected.
