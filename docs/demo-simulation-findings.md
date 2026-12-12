# MSU demo simulation: findings

Found by running docs/demo-walkthrough-msu.md in the browser (Parts 0 to 10 and 12b; 11 and 12 skipped). The other findings are fixed (see changelog.md, DEC-262 to DEC-267) and the script is updated. All findings are now settled; this file is kept as the record.

- 61 Settled. The sidebar sometimes looked narrow with wrapped labels right after navigation (sale page, fry order page). Group titles and item labels now stay on one line and end in "…" when too long. Checked in the browser at 1440 px on Dec 12, 2026: icon bar, hover-open sidebar during and after its transition, after the pointer leaves, and after navigating to a sale in both widths. It did not happen again.
- 20 Settled, not changed. Opening a lot highlights the Items tab, not Receipts. A lot belongs to its item, and the breadcrumb says Items.
