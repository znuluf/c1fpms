# MSU demo simulation: findings still open

Found by running docs/demo-walkthrough-msu.md in the browser (Parts 0 to 10 and 12b; 11 and 12 skipped). The other findings are fixed (see changelog.md, DEC-262 to DEC-266) and the script is updated. Remove this file once these are settled.

- 47 Price terms start at Base-10 for every customer. Consider a default price term per customer (Calumpang → Processing plant). Not changed yet: needs a decision on where it is set (customer page or Farm settings).
- 61 The sidebar sometimes looked narrow with wrapped labels right after navigation (sale page, fry order page). Likely the icon bar widening on hover while a heavy page draws. Group titles now stay on one line; check it in the browser at 1440 px.
- 20 Opening a lot highlights the Items tab, not Receipts. Not changed: a lot belongs to its item, and the breadcrumb says Items.
