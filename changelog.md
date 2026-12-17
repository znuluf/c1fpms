# Changelog

All notable changes to this project are documented here.

## Unreleased

### Added (harvest containers)
- The harvest form has a **Container** field in the Weight step: choose Banyera, Crate, Tub or Styro box, or type another. Tick **Mixed containers** to name the kind on each row; a row left blank takes the harvest's container. Only the name is kept, with no usual kg or empty weight (DEC-278).
- A container typed on a harvest is added to the farm's list. **Farm › Settings › Harvest containers** shows the list; the Farm Owner adds and removes names there.
- Tallies name the container: "Banyera no." when one kind is used, a Container column when kinds are mixed, and the printed tally's count, e.g. "17 containers (Banyera)".

### Fixed (phones and tablets)
- The system alert banner wraps on a phone: the message takes its own line, with **Open system health**, **Show details** and **Dismiss** below it. On tablets and phones the link and **Show details** are full-size touch targets.

### Fixed (sample data)
- The first sample farm's running crops are now stocked 85 and 35 days before the day the database is built, instead of on 14 Sep and 9 Nov 2026. EP-01 is always near harvest with its power-cut morning a few days ago, and the sample test no longer fails after mid-December. Their cycle codes and lot numbers follow the stocking month (DEC-277).

### Changed (Pond application)
- The database and the code now call the Pond application record by its screen name: the table is `FpmsPondApplicationDetails` (was `FpmsChemicalApplicationDetails`), and the API's names follow (`pondApplication`). The screens still say Pond application. A development database is recreated after this change (DEC-276, which replaces DEC-273's "Stock application").

### Added (System health)
- **Alert settings** on System health, for the System Administrator (DEC-274):
  - **Backup checks** can be turned off while backups are not set up yet, or are checked another way. Missed and failed backups then raise no alert and no Owner banner; storage, certificate and error alerts still do, and the page keeps a warning while the checks are off.
  - **Alerts for Farm Owners** can be turned off, so Owners no longer see the system alert banner. The System Administrator still sees every alert.
- The Owners' banner now says what needs attention: backups, storage or the security certificate.

### Fixed (System administration)
- Account recovery no longer turns on an account the farm turned off. It explains that a Farm Owner turns it back on under Users, and warns when the farm itself is deactivated (DEC-275).
- Dissolved oxygen, temperature, pH and salinity can no longer be removed under Reference data: stocking needs them, so removing one stopped every farm from stocking (DEC-275).
- Farms, Account recovery, Reference data, Security and error logs and System health show a loading state, and say so when a page could not be loaded instead of loading forever.

### Changed (People and their accounts agree)
- **Position is a list on the person form.** Farm owner and Farm technician come first, under "Can have a sign-in account", then the farm's other positions, then **Other…**, which opens a box for a new one. For someone with an account the list is locked, as before.
- **A position is stored in one spelling.** "farm technician" is saved as "Farm technician", and "CARETAKER" as the farm's "Caretaker", so the list never holds the same job twice.
- **A person and their account share one name.** Renaming someone on People renames their account (which batches, logs and Users show), and renaming an account under Users renames the person. Users › Edit says so under First name.
- **The account of someone marked Left is not turned back on** under Users until People marks them Active again. Undo after marking someone left still turns both back on.

### Changed (Fry deliveries)
- On the batch page and the Overview, a fry delivery reads on one line, `SNA-260914 · Sep 14, 2026 5:00 AM · receipt DR-260914`. The hatchery's full name shows when you point at the reference. The cycles list shows the reference without repeating the hatchery code. Stock a batch keeps its layout (DEC-271).

### Changed (Demo script)
- The MSU demo script covers the person, sale and hatchery tabs, the sign-in rule and the Cycle finance button.

### Changed (Sign-in accounts)
- Only a person whose position is **Farm owner** or **Farm technician** can have a sign-in account, and the account's role follows the position (DEC-270):
  - Users › Add user lists only them and shows their role instead of asking for it.
  - Changing a role under Users changes the person's position to match.
  - The position of someone with an account can't be edited on their profile.
  - Link an existing account offers only accounts of the matching role.
  - For anyone else, the person's Sign-in account tab explains why they have no account.
- Fields that can't be changed in a form (a computed value, or one set elsewhere) now show as muted, read-only fields.

### Changed (Pages in tabs)
- The **person** page is in tabs: Details, Licenses and certificates, and Sign-in account. The license expiry alert opens the licenses tab (DEC-268).
- The **sale** page has Tally and Payments tabs, so a long tally no longer pushes the payments down. The details stay beside them (DEC-268).
- The **hatchery** page has Fry deliveries and Accreditation and documents tabs, and its deliveries show their farm reference (DEC-268).
- Panels in a side column no longer have a double gap between them.
- The **cycle** page has a **Cycle finance** button that opens the cycle's sales, costs and margin, and the Finance page leads back to the cycle (DEC-269).

### Fixed (Batches)
- An open batch that has had a partial harvest shows its days from stocking to the last harvest as **Days to last harvest**, so it no longer reads as a second, different day of culture next to DOC. A closed batch still shows **Days of culture**.

### Added (Customers)
- **Price terms for new sales** on the customer's form: choose one of the farm's Base-[grams] prices, for example Processing plant for a processor. A new sale for the customer starts with it, ahead of the terms last used; each sale can still change it. The customer's page shows the choice (DEC-267).

### Added (References)
- **Fry deliveries get a farm reference** when the fry arrive, made from the hatchery's short code and the arrival date: `SNA-260913`, or `SNA-260913-2` for a second delivery that day. The hatchery's receipt number is kept as typed and shown beside it. The reference names the delivery on its page, in the list (with the arrival date and time), in Stock a batch, on the cycle and batch pages, on the Overview and in the trace report, and the list's search finds it (DEC-265).
- **Reference chips**: cycle codes, lot codes, dispatch receipt numbers and fry delivery references are shown in one style, a monospace chip that opens the record (DEC-266).

### Changed (Numbers, dates and wording)
- Dates in messages and lists read "Sep 13, 2026" instead of "2026-09-13": the lot picker's expiry ("exp. Mar 12, 2027"), stocking, harvest, sale and feeding errors, withdrawal warnings and accreditation notes.
- Kg in a sentence or a message drop trailing zeros and group thousands ("Kg sold is now 2,846.5 kg", "600 kg"). Columns keep their fixed decimals. "container(s)" reads "1 container" or "3 containers".
- The stocking check shows the stocking time as "Sep 13, 2026 7:30 AM".
- A harvest's review no longer says "in Container" when the containers have no type named.
- The dispatch receipt counts **containers**, as the app does, and shows the **SFSC no.** under the lot code instead of in the farm's header line.
- "Add it under Licenses and certificates." no longer has a space before the full stop.
- The daily record's Kg column keeps "not yet" on one line.

### Fixed (Icons and labels)
- Panel and section titles keep a gap after their icon (the pond form, Close this batch, Record an order, Current preparation).
- The lot picker in a preparation's **Add an entry** has a visible label, **Pond stock lot**.

### Fixed (MSU demo run)
- **Hatchery short code**: the suggested code is shown in the field as a hint and used on save when the field is left empty. Leaving the name field no longer writes it into the code.
- **Staff accounts** can be added without an email. The app sends no email; an empty one is stored as a placeholder that is never shown (DEC-263).
- **Expired and expiring staff licenses** now count under **Needs attention** and in the Overview's permits figure, with **Open profile**. Dates in these messages read "Oct 7, 2026".
- **Inventory**: an item with nothing on hand says **None in stock** instead of a green OK.
- **Badges**: Under preparation, Post-harvest and Harvested are blue (a normal step), not gold. Gold is kept for what needs a look. The pond's preparation badge matches its tab.
- **Record operations** for a past day shows that day's day of culture, not today's.
- **Mortality**: the check before saving shows the cause, and counts read "1,550".
- The check before saving groups thousands in every number ("300,000"). Each water test in the farm's settings is one row, for example "3 times a day".
- **Logbooks**: an out-of-range entry also shows its alert state: **Open**, **Action taken** or **Resolved**.
- **Activity log**: user actions and data changes are in plain words ("Harvests · Changed", "Saved a feeding sheet"). IDs, row versions and audit fields are left out, and times are in farm time (DEC-264).
- **Harvest**: a time later than now, after the first sale or before stocking says so under the date field.
- **A saved harvest** opens with its details read-only. **Edit** opens the fields; Cancel puts them back.
- **A new sale** opens its own page after saving, where the dispatch receipt is printed (DEC-235).
- **Summary figures**: a row of three figures no longer leaves an empty fourth cell (the sale page).
- **A long tally** has **Go to container no.**: type a number to scroll to that container and type its customer's kg.
- **Cycle page**: closed batches show their final days of culture instead of "—". A closed cycle shows one badge, for example **Closed · Completed**.
- **Cycle, batch and receipt codes** use normal hyphens, so a code copied from a list can be pasted into search.
- Decision numbers no longer appear in the interface (the fry order's pond plan, the PL counted column).
- **Overview**: a farm with no ponds is told to **Add ponds** first instead of to stock a batch.
- **Farm standards**: pH no longer reads "pH pH", and the team's defaults carry the † the note describes.
- **Batch page**: Stocking details show the pond's **Water at stocking**: each reading saved with the stocking, with out-of-range ones marked.
- **Sidebar**: group titles stay on one line, so the icon bar no longer shows wrapped titles while it widens.

### Changed (Dates on actions)
- **Mark prepared**, **Finish stocking**, **Record action taken** on a water-quality alert, **Close batch** and **Close cycle** ask when it was done: **Prepared on**, **Finished on**, **Action taken at** and **Closed on**. They start at now; type a past time for records written up later. The time cannot be in the future or before the record it follows (the last preparation entry, the last stocking, the reading, the last harvest, the last batch closed) (DEC-262).
- Mark prepared asks in the preparation panel instead of an empty confirm dialog.

### Added (Fry deliveries)
- **How the fry were counted** when fry arrive (Receive fry, a delivery recorded at the gate, and the delivery's edit form) (DEC-256):
  - **Total count**: one number, as before. Bags received can be noted for the record.
  - **Count each bag**: type the bags received and the app lists that many bags, numbered 1, 2, 3…. Type the PL counted in each; PL counted is their sum. The rows start empty.
- The check before saving shows the count as a table and, counted bag by bag, one row per bag with the total.
- The delivery page shows the bags and how they were counted, and a **Bags** panel lists each bag's count with the total. Undoing receiving clears them.

### Changed (Fry deliveries)
- **Planned ponds are a guide, not a lock** (DEC-261):
  - only ponds being prepared or already prepared can be planned, and each shows its state;
  - the plan can be changed on the delivery's Ponds tab (**Plan ponds** / **Change plan**) until stocking is finished, also after the fry are received;
  - **Stock a batch** starts with the planned ponds chosen and their planned PL filled in, says when a planned pond is still being prepared, and allows a pond outside the plan;
  - **Finish stocking** frees planned ponds that were not stocked, so other deliveries can use them.
- A delivery's **Ponds** tab lists where its fry went: each pond and batch stocked from it, with the date and PL stocked, and an order's planned ponds beside them. It replaces the Planned ponds tab. A partly stocked delivery says **"3,855 PL left to stock"** in its header (DEC-260).
- **Finish stocking** no longer asks to split the PL not stocked by reason. It shows PL counted − stocked = **PL not stocked** and asks for the reason in your own words. It no longer starts with the whole remainder as Dead on arrival (DEC-259).
- The delivery's **Status** is now a timeline: Ordered, Received, Stocked and Stocking finished, each with when, who and what it holds (PL ordered, PL counted and bags, PL stocked and cycle, what was not stocked). The next step is marked **Next** and carries its button: Receive fry, Stock a batch or Finish stocking. Undo sits on the step it undoes. A rejected or cancelled delivery ends at that step with its reason (DEC-257).
- The delivery page is in tabs under its figures: **Status**, **Delivery and documents**, **Bags** and, for an order, **Planned ponds**. The open tab stays in the address, so a refresh keeps it (DEC-258). The Status timeline reads left to right (top to bottom on a phone), and Stocking finished lists what was not stocked one reason per line, with its note under it. The separate History panel and the "Stocked into cycle" and "Stocking finished" notices are gone; the timeline shows them.
- **Take back the last step** is now named for what it undoes: **Undo receiving**, **Undo rejection** or **Undo cancellation**. The form says what changes (for example, that the count and bags are cleared), and the history notes "Undone:" with the reason.
- Finish stocking's "PL short (pcs)" is now **PL not stocked**.

### Changed (Review before saving)
- The review before saving shows lists as tables, one row each, instead of repeating the same labels:
  - a fry order's destination ponds, with the planned total against PL ordered;
  - a pond application's products;
  - a harvest's not-sold entries, with their total;
  - the farm's Base-[grams] prices, with each changed value shown as old → new. A removed price is now shown too (DEC-255).
- The sale's **Check before saving** shows the total, kg and payment first, then the customer, date, payment and due date, then a table of what was sold: harvest and lot, containers, kg, price and amount.

### Changed (Stock receipts)
- **Check the receipt before saving** shows the receipt total and number of items first, then the receipt's details, then the items as a table in the paper's columns: item, quantity, amount, unit cost and expiry, with the total under them. On a phone each item is a card. Before, every field of every item ran together in one list (DEC-255).
- Saving a feed or pond stock receipt opens its page, so it can be checked item by item against the paper.
- The receipt's Note is now with the number, date and supplier, above the items.
- Fixed: typing a receipt number showed "An error has occurred" and the warning for a receipt entered twice never appeared. It now warns as intended.

### Added (Demo)
- `docs/demo-walkthrough-msu.md`: a demo script that registers **MSU Aqua GenSan** live on the sample database, with the same people, suppliers, hatcheries, customers and prices as USM Aqua, and runs one crop through EP-01 and EP-02, from the supplier receipts to the two sales, closing, traceability and reports.

### Changed (Water-quality alerts)
- An unresolved water-quality alert now ends when its pond is harvested, its batch fails or is closed, instead of staying Open for good: no follow-up reading can be recorded then. It leaves the dashboard, the entry marks it **Ended**, and an action can no longer be recorded on it. Voiding the Final harvest opens it again (DEC-254).

### Changed (Deployment safeguards)
- A farm server can no longer be installed with the development admin password: without `SystemAdmin:InitialPassword` the Migrator stops and says which setting to set (DEC-253).
- `ng build` now builds the production client by default, so the development sign-in buttons are never shipped; `ng serve` still runs the development build.
- The Migrator switches on read-committed snapshot and the FULL recovery model, so the 30-minute log backups work on a new install. It prints both settings when it finishes.
- The API logs at INFO in production instead of DEBUG, and every response says not to sniff content types, not to be framed by another site, and not to send the page address on.
- Fixed: the Production cycle performance CSV gave a batch that was still growing its "final" figures after a partial harvest: FCR as all the feed divided by only the kg harvested so far, and survival as only the pieces harvested so far. It now shows FCR to date and estimated survival until the batch is closed, as the report page does.
- The runbook explains how to build the release package and where to set the server's address, and asks for farm registration to be turned off once the farm's account exists.

### Changed (Batches shown by pond and cycle)
- A batch is shown as its pond and cycle, **EP-01 · 2026-09-SNA-01**, instead of "Batch A". Where the pond and cycle are already shown, the batch code is no longer repeated; column titles, tally sheets and the trace report label it **Batch (pond · cycle)**, and the lot trace says how its lot code leads to the batch: the pond and its harvest number, and the one batch in that pond on the harvest day (DEC-252).
- The printed **harvest tally sheet** shows the **batch (pond · cycle)** and the **fry source** (hatchery, fry receipt number, SFSC number) beside the pond and the lot code, so a paper copy traces back to the fry without the system (DEC-252).

### Fixed (exports and Record operations)
- **CSV exports** write choices in the words on screen: Pond application, Pond activity, Water exchange, Final, Other and Semi-intensive instead of code names such as `ChemicalApplication`, `WaterExchange` or `Total` (DEC-251).
- **Record operations** leaves a gap between the time hint and **What are you recording?**, so they no longer read as one block on a phone.
- **Mortality** asks for the count first, with a hint on what to count, then the cause as tiles that say when each applies (DEC-250).

### Changed (Pond activity)
- **Record operations › Pond activity** keeps the whole entry in one panel. Each activity is a tile with a line on what it covers, and a product put in the pond is pointed to **Pond application**. Once an activity is chosen, the details field asks for what fits it: how much water and why, which aerators and how long, what was cleaned, or what was done for **Other** (DEC-250).

### Added (Ready to harvest)
- **Harvests** opens with **Ready to harvest**: the batches at their target size, the ready ones first, with its DOC, ABW against the target and when it was sampled, estimated biomass, whether it is ready or waiting for a withdrawal period, and **Record harvest** for that batch. The recorded harvests follow under **Harvests recorded** (DEC-249). Batches still growing are not listed there; they stay on **Batches**. It opens with three cards, **Ready now**, **In withdrawal** and **Next 30 days**; selecting a card opens its list below, and selecting it again closes it. The **Overview** no longer has the upcoming harvests table: one line gives the three counts and opens **Harvests** with the matching card open.

### Changed (People and sign-in accounts)
- **Users › Add user** asks who the account is **For**: a new person, or someone already on People without an account. The account is added to that person's profile, so no second profile appears. An account for a new person gets its profile at once (DEC-248).
- A person's page has a **Sign-in account** panel. Without an account it offers **Give a sign-in account** and **Link an existing account**; with one, the username, role, whether it can sign in, **Manage under Users** and **Unlink**. The profile's Edit form no longer sets the account.
- Linking an account that sits on a profile made from it and never filled in moves the account and removes that profile, which fixes a person listed twice.
- **Mark as left** also turns off the person's sign-in, unless **Also turn off their sign-in** is unticked. Undo turns it back on.
- The People list says **No sign-in** for people without an account.
- On **People**, the **Everyone**, **To renew** and **No license or certificate** chips are gone; the Working now / No longer working choice and the search remain. The **To renew** figure now reads **License expiring**.
- On **Users**, the **Work profile** link is gone: select an account's row to open that person's page on People.
- Suppliers no longer have an active or inactive state: **Make inactive**, the **Current** and **Inactive** chips and the **Inactive** count are gone, and every supplier is offered on a receipt. The fourth figure on Suppliers is now the **Last receipt**.
- A customer is edited on their own page: **Edit** opens the customer form there, and **Remove** or **Restore** sits beside it with Undo. Older links that opened the form on the Customers list open it on the customer's page.

### Added (Harvest void and safer corrections)
- A harvest entered by mistake can be voided from its page with a reason, while no sale sells from it (DEC-243).

### Changed
- Editing a harvest locks the containers already on a sale, keeps the harvest date on or before its first sale, and records a not-sold outcome straight away.
- Editing a sale with payments keeps its customer and its date on or before the first payment, and the total cannot go below what is paid. The sale edit page has **Cancel**.

### Added (Suppliers and receipts as records)
- **Inventory › Suppliers** lists the farm's feed and pond stock suppliers with their contact person, phone, what they supply, their last receipt and how much was bought from each. Each supplier has a page with this year's and all-time purchases and their receipts (DEC-247).
- The receipt form picks the supplier from that list; **New supplier…** adds one by name. One supplier is kept per name, whatever capitals or spaces were typed, and receipts saved before this are linked to their supplier automatically.
- **Receipts** now shows one row per supplier receipt. Each opens its own page, where the receipt number, supplier and note can be edited, and the date too while none of its stock is used. A receipt entered by mistake can be voided with a reason while none of its stock is used (DEC-246).
- The receipt form warns when the same receipt number is already recorded for that category.

### Changed
- **Record feed receipt** and **Record pond stock receipt** look alike now, both filled, with a sprout and a flask icon to tell them apart.
- On the Items tab, **Receipts** now reads **Receipts of this item**. A lot's page links to its whole receipt and its supplier.

### Fixed
- On phones, the item lines of a receipt form stack two fields to a row instead of squeezing four into one.

### Changed (Stock receipts by category)
- Feeds and pond stocks are received on separate receipts: **Record feed receipt** offers only Feed Stocks items and **Record pond stock receipt** only Pond Stocks items. A supplier's receipt listing both is entered twice with the same receipt number. The Receipts list filters by feed or pond stock receipts (DEC-245).

### Added (Personnel profiles)
- **Personnel › People** lists everyone working on the farm, with or without a sign-in account: name and position, phone, age, highest education, and their licenses and certificates with the next expiry. Each person has their own page with personal details, work, highest education, emergency contact and notes (DEC-244).
- Licenses and certificates (such as a TESDA Aquaculture NC II or a PRC license) are added on the person's page, with an optional number, issuing body, dates and a photo or PDF of the paper. The Farm Owner is told when one is about to expire or has expired.
- **Personnel › Licenses and certificates** is the farm's own list of their names. It starts with the common ones, and the farm adds, renames, orders and removes its own.
- A birthdate under 15 is refused and under 18 is saved with a warning about hazardous work (RA 9231). A person who leaves is marked as left and keeps their page.
- **My account** shows your work profile, and you can update your phone, address and emergency contact there. The Users list links each account to its profile.

### Fixed (Adding a pond)
- The add-pond form has a Name prefix field, so the prefixes added under Ponds › Prefixes can name a new pond (for example GP-01 Grow-out Pond 1). Left at "From construction type", the construction type names the pond as before. The number suggestion and the code preview follow the prefix chosen.

### Fixed (Dates in farm time)
- A date shown on its own now follows farm time. An entry made early in the morning (for example a pond preparation entry done at 7:02 AM on Dec 1) showed the day before (Nov 30), because its date was read in UTC while its time was in farm time. The same fix applies to started, prepared, harvested, uploaded and other recorded-at dates.

### Changed (Sample data)
- Sarangani Aqualand is now a semi-intensive farm: two earthen ponds, EP-01 and EP-02 (2,500 m² each), 125,000 PL each per crop (50 PL/m², within the 40 to 60 band), feed broadcast for two weeks and then checked on four trays. It sells at one price, Base-10 (₱210 per kg at 10 g, plus ₱5 for each gram above), to one customer, Sarangani Cold Storage. Its dates count back from the day the sample is built: a finished crop (stocked 224 days before, both ponds harvested whole, sold, paid and closed) and a running crop stocked 84 days before, where EP-02 was harvested four days before and closed, and EP-01 is at about 21 g, ready for a Final harvest. It replaces the three super-intensive concrete tanks. Rebuild the sample databases to see it (delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/` and rerun `.devcontainer/start-fpms.sh`).
- New demo script `docs/demo-walkthrough-sarangani-aqualand.md`: the whole process on Sarangani Aqualand, with every add form (user, document, hatchery, customer, item type, item, pond EP-03), a new crop started in EP-03 from a fry order, EP-01's Final harvest sold to two customers at Base-10, payments, and closing the batch and the cycle.

### Changed (Harvest tally, no container setup)
- The harvest tally is now just numbered rows: each container's number and its kg of shrimp, a bin to remove a row, and **Add container**. Nothing is set up first: the container type, usual kg and empty weight fields are gone, and so is **Farm settings, Harvest containers** (DEC-236). Older harvests keep their container names.
- Boxes on a sale need no setup either: type the kg per box and **Pack the kg sold**, or type how many boxes and their kg. **In boxes** is always offered.
- The printed tally sheets and dispatch receipt no longer put a caption such as "Box 10 kg – Calumpang Processing tally, kg" over a tally of one kind of container; the column already says Box no. or Container no.
- Inventory lot page: the supplier has its own row under On hand, Unit cost and Expiry date, and a long name wraps instead of running off the card.

### Added (Document and accreditation pages)
- Each farm document opens on its own page instead of a pop-up: status, expiry and issue date at the top, the details, the copy of the paper, and the whole renewal history by reference number. **Edit**, **Renew** and **Archive** are on the page, and a renewal opens the new record's page (DEC-239).
- Each BFAR accreditation number opens on its own page from the hatchery: its dates, the ponds stocked under it, a copy of the certificate, the hatchery's other numbers, **Edit** and **Renew**. An accreditation can now record its issue date and a note.
- A hatchery can have an email address, shown on its page and in the list.

### Changed (Documents)
- **Renew** has its own dialog, separate from **Edit**. It shows the category, document, issuing agency and current number as what stays the same, and asks only for the new number, issue date, expiry date and notes. The server keeps the category, title and agency of the earlier record, and a renewal always has an expiry date (DEC-240).
- A permit whose document type was removed later can still be renewed.
- **Edit** now says it is for fixing a mistake on the record, and points to **Renew** for a new paper.

### Changed (Searchable dropdowns)
- More dropdowns can be searched by typing once they have 8 or more choices: a document's category and title (and the Documents category filter), a sale's price terms, a batch's cover for days off, the dashboard's technician filter, the activity log's user and record filters, and the province, city and barangay on the sign-up page (DEC-241).
- The Reports filters all use the same dropdown: Finance **Status** and Compare cycles **Show** now match the Customer and Cycle pickers beside them. A table's **Per page** and the **Sort** shown above tables on phones use it too; the phone Sort can be searched on a table with many columns.
- The other list filters match too: Harvests **Type**, Documents **Status**, Daily status **days**, Health **job**, the dashboard **Sort**, a batch's log type, a pond's history and the list toolbar's status filter.

### Changed (Hatcheries)
- Accreditation numbers in a hatchery's history can no longer be removed; **Edit** corrects a number or expiry typed wrong, and a renewal is still added as a new number. Older health certificates are read-only (DEC-238).
- The hatchery edit dialog is tidier: "Edit hatchery" with the name under it, a fixed short code shown as text, contact person and phone side by side, the accreditation history as a list, and the renewal form only after **Add renewal**, so it no longer says fields are empty before anything is typed.
- The sample hatcheries have placeholder phone numbers (0917 000 2001 to 2004), so their edit dialog can be saved without typing one.

### Changed (Inventory)
- **Mark reconciled** on a stock lot flagged for a shortfall is only offered once the stock is adjusted: while the lot is below zero, the page says to count it and record the adjustment first, and the server refuses to clear the flag (DEC-237).

### Changed (Sale form)
- When a sale can only be handed over one way, "How it was handed over" shows that way as text instead of a single radio button, and says why the others aren't offered: the harvest was recorded as a total weight with no container tally, or the farm has no boxes of its own or for that customer.

### Added (Harvest form)
- The Weight section shows the totals as the tally is written: total kg, containers, average per container and estimated pieces (DEC-229). On a phone they are smaller, so each figure stays on one line.
- On a phone the harvest is entered in four steps: Harvest details, Weight, Size and Not sold. Next checks the step before going on.
- The kg are checked as they are typed. On a new harvest, the not-sold section shows the kg not sold against the kg harvested and flags more than was harvested. On a saved harvest, a weight below what is already sold and not sold is flagged. Save waits until it is fixed, instead of being refused at Save.

### Added (Boxes on the dispatch receipt)
- A sale records the boxes the shrimp was handed over in, as groups: the box, how many and the kg (DEC-228). Choose the box and the form packs the kg sold into full boxes and one part-full box. It shows whether the boxes hold the kg sold and offers a one-tap fix. A difference saves, marked Check this entry.
- The dispatch receipt lists the boxes and their total.

### Changed (Tally sheets)
- Tallies print like the farm's paper sheet: "Container no." and "Weight (kg)" in pairs, numbered down each pair, with a total under each column. The blank tally sheet has 30 rows by 7 pairs (210 or 420 crates). A recorded tally shows only the filled cells, spread across the pairs (17 crates are 3 rows over 6 pairs).

### Changed (Dispatch receipt)
- The dispatch receipt is laid out like the farm's paper tally sheet (DEC-231): name of customer, address, pond no. and ABW with its sample; the tally (the numbered boxes for a sale in boxes); then total kilos, price per kilo, total amount, the agreed base price and one payment line; two signature lines. The farm's registration numbers are one small line under its name.
- The customer's tally sheet has the same simple layout: customer, pond no., ABW with its sample, the tally, total kilos, price per kilo, total amount and the agreed base price.
- When a harvest's containers go straight to the customer, a new sale that takes the whole harvest starts with all its containers filled in under "Containers for this customer", so the receipt and the customer's tally list them.
- The harvest form has no Customer field: the customer is chosen on each sale (Add sale on the harvest's page). The form's container list holds all containers, the farm's own first; a customer's container is named for them. The batch page's harvest list no longer has a Customer column.
- The farm's harvest tally sheet is about the harvest only: pond no., date, ABW with its sample, lot code, the tally, total kilos and any kg not sold. Customers, prices and boxes are on each sale's own tally sheet ("Sheet for …" on the page).
- The Back link at the top of a page is a button, easier to see and tap. The top bar's breadcrumbs include the record a page belongs to ("… / Dispatch receipt / Customer's tally sheet"), so going back works from anywhere on a long page.
- The list of payments shows under the receipt on screen only. The Customer copy / Farm copy switch is gone: every copy shows the agreed base price.
- Tallies end with a short count ("50 boxes", "25 crates") instead of repeating the container's full name, and a box tally heads its numbers "Box no.".

### Added (Sale page)
- A sale opens on its own page instead of the dispatch receipt (DEC-235): kg sold, amount and payment at the top, its tally, its payments (add or remove one here) and its details. Print dispatch receipt and Print customer's tally are buttons on it.
- The sale's tally is the same table as the harvest's: container no., container and kg. Where the customer weighed a container differently, type their kg and click Save customer's kg; the kg sold and the amount follow, and the difference stays on the harvest as not yet sold.
- The harvest page shows its tally in the same table, with the sale each container went to and the customer's kg where it differs.

### Changed (Sale form)
- The sale form asks how the shrimp was handed over: in the harvest's containers, in boxes, or by weight only (DEC-234). Only that way's section shows, and it gives the kg sold, so the containers or boxes can no longer disagree with it.
- A new sale starts with no payment status chosen. Choose Unpaid, Partial or Paid before Review sale.

### Changed (Harvest form)
- ABW shows as a worked-out figure instead of a field, and Estimated pieces shows once, in the Weight totals.

### Fixed (Printing)
- Prints are full size. Before, every printed sheet came out shrunk to about 70 %, and the dispatch receipt and tally sheets added a blank second page. The receipt, the customer's and the farm's tally sheets, and the blank tally sheet now print on one A4 sheet (DEC-233).
- Printed greys are print greys: signature lines, small print and the log sheets' column titles and rules.
- The receipt's payment line and agreed price have more room, and amounts and the due date stay on one line.
- The blank harvest tally sheet asks only for the harvest: pond, date, harvest type, ABW sample, the tally, total kilos and two farm signatures. Customers and prices are on each sale.

### Fixed (Spacing)
- Buttons under a row of fields (Add not-sold entry, Add container) no longer touch the help text above them. The sale form's Boxes section joins the form like its other sections, and the first sale line no longer sits on the price terms' help.

### Fixed (Back and the page after saving)
- After saving a sale from its harvest, Back on the harvest page pointed to the same page and did nothing, and the browser's or phone's Back seemed stuck. Back now goes to the page before (DEC-232). The same is fixed after editing a sale and after voiding a log entry or a sale.
- Editing a sale returns to its dispatch receipt, not the harvest. A new sale returns to the page it was added from (harvest, batch, customer); from the Sales list, its new receipt opens. Voiding a sale returns to where the receipt was opened from.

### Fixed (New accounts)
- A new Owner or Technician who changes the temporary password at first sign-in now goes straight into the app. Before, the sign-in that follows was refused with "You must change your temporary password before continuing." and the page asked for the temporary password that no longer worked.
- Someone who signed in with a temporary password and left without changing it can sign in again. The farm code check was refused.
- Reloading the "Choose a new password" page, or opening the app again before changing a temporary password, now shows the form again. Before, it sent the person into the app, where every page was refused, with no way back to the form except clearing the browser.

### Fixed (Stocking)
- "Stock a batch from this delivery" now opens the wizard with that delivery chosen. Before, it was chosen only when no other delivery was waiting to be stocked.

### Fixed (Reliability and readability)
- The harvest form and the daily feeding sheet no longer spin forever when the farm network drops. They say what could not be loaded and offer Try again (DEC-230).
- No text on screen is under 12 px: the tally's column titles and marks, the sidebar group labels, the farm ID, tab counts, the phone tab bar labels, list filter counts and the notification badge. "Container no." wraps onto two lines where a column is narrow.
- Printed documents use the design system's print greys instead of typed colours. They look the same.

### Changed (Tally sheets on screen)
- The harvest tally sheet lists the boxes each dispatch receipt was handed over in, as the dispatch receipt does: each box, how many and the kg, with the part-full box on its own row (DEC-228).
- The customer's tally sheet shows the agreed price terms under a price on base grams: the base price at the base grams, the price per gram above, and the ABW the price was worked from ("Agreed: ₱380.00/kg at 20.00 g base, + ₱5.00 per g above; ABW 24.50 g"). Before, only the price per kilo showed.
- A customer who receives boxes gets a box tally on their tally sheet instead of the harvest's crates: the boxes numbered 1, 2, 3… with each box's kg (503 kg in 10 kg boxes is boxes 1 to 50 at 10.00 kg and box 51 at 3.00 kg). The crates stay on the farm's harvest tally sheet.
- The tally table has more room on screen. The harvest, customer and blank tally sheets, and the dispatch receipt, are wider (1040 px), rows are taller, the weight columns are wider than the number columns, and "Container no." fits its column. Column totals are no longer cut short ("359…"). A small gap separates each pair of columns, on screen and on paper. On a tablet or phone the sheet scrolls sideways instead of squeezing. Printed A4 sheets are unchanged.

### Changed (Wording)
- The harvest tally's containers are called containers throughout, not crates: the harvest's summary, the sale's "Containers for this customer" (was "Crates for this customer"), "Use the containers' kg", the review before saving, the blank tally sheet, and the error messages ("Container 12 is already on another sale."). Crate stays as the name of a kind of container.

### Changed (Sample data)
- No sample crate holds more than its usual kg: EP-02's spoiled set-aside fills one 20 kg crate (it was 25 kg), and the last crate of a tally is no longer up to 4 kg over. The sample data's checks now include the boxes: each sale's boxes hold exactly the kg sold.
- The sample processor no longer re-weighs a sale at its plant: every sample sale is paid on the kg the farm weighed, as at this farm.
- The sample farm's harvest containers are named by kind: **Crate 20 kg** (the farm's) and **Crate 25 kg – Calumpang Processing** (the processor's), instead of Banyera and Tub. The processor's **Box 10 kg** stays a Box. The Harvest containers page's examples say "Crate 30 kg".

### Changed (Sidebar)
- Ponds moves to Farm administration, after Farm (DEC-227). Farm Technicians still see it.

### Fixed (Fields that depend on another)
- When a choice changes, fields that depend on it no longer keep a value that does not apply (DEC-226):
  - **Inventory item:** switching to Feed Stocks clears the withdrawal period, and a type from the other category's list is cleared.
  - **Farm profile:** another city or province brings its own postal code and clears a barangay from the old city.
  - **Sale:** "Last used with this customer" shows the chosen customer's terms.
  - **Pond application:** the withdrawal period filled in from the products follows them when a product is changed or removed.
  - **Stock a batch:** choosing another delivery asks for the delivery to be confirmed again.
  - **Farm settings:** a hidden "Also use this plan for the batches in culture" tick is no longer sent.

### Added (Package units)
- **The farm keeps its own list of package units (DEC-225).** Farm › Settings › Item types has a Package units panel to add or remove units such as tray or sachet. A unit already on the list cannot be added again, in any letter case. The item form picks the package unit from this list, and an item keeps its unit if it is later removed. The list starts with the ten former units. The farm settings have a new column: rebuild the sample databases (delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/` and rerun `.devcontainer/start-fpms.sh`).

### Fixed (Sample database)
- EP-03's open low-oxygen alert no longer closes itself on every 5th day of culture. On those days the sample data also logged an in-range afternoon oxygen reading, which resolved the alert and made `SimpleSampleData_Tests` fail depending on the date.

### Added (Searchable dropdowns)
- **Dropdowns of the farm's records can be searched (DEC-224).** Customers, ponds and batches, product and feed lots, harvests, inventory items, hatcheries, cycles, farms, and the province, city and barangay lists have a search field once they hold 8 or more choices, and the list narrows as you type. The search ignores accents and letter case and also finds batch and hatchery codes. Short fixed lists such as units and reasons stay as before.

### Added (Customers)
- **Customer email:** customers can have an email address. It is optional and checked when entered. The New and Edit customer form has an Email field, the customer page shows it, the Customers list searches it, and the Customers CSV export has an Email column. The app does not send email (DEC-223).
- **Database:** `FpmsCustomers` has a new `Email` column. In an existing Codespace, delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/` and rerun `.devcontainer/start-fpms.sh`. This rebuilds the sample databases.

### Changed (Landing page & styling)
- **Landing page (`/`):** Updated the visitor home page to match the `shrimp.io` palette (warm off-white ground, soft orange and blue ambient glows, shared `fpms-button` actions, and `Shrimp.io` branding) using `tw:` Tailwind utilities alongside Bootstrap 4, and added `src/welcome` and the remaining `_tokens.scss` (`gray`, `r-sm`) mappings to `tailwind.css` (DEC-221).
- **Ponds:** Exposed `Pond.LotNumber` on `PondListDto` / `PondDetailDto` and displayed each pond's two-digit harvest lot number (`Lot PP`) on the Ponds list (Table and Tiles views, searchable) and Pond detail header.
- **Harvest tally sheets:** Switched `fpms-crate-grid` to vertical columns (`#1–10`, `#11–20`, … with per-column subtotals), dynamically adapted headings, summaries, and footers to each harvest's selected container name/type (including mixed-container breakdowns), and added a container selector to the Blank harvest tally sheet.

### Changed (Reports)
- **Farmer-friendly analytics & progressive disclosure (DEC-222):**
  - **Cycle report:** Added a modern `shrimp.io` at-a-glance summary card with plain-English `Key takeaways` pills and an `Open cycle finance` shortcut. Kept `Ponds compared` open by default and made the heavier diagnostic sections (`Growth and feed`, `Water and health`, `Record keeping`, `Harvest and sales`, `Finance for this cycle`) collapsible with live 1-line status summaries, an `Expand all / Collapse all` control, and auto-expansion when water/health alerts or unaccounted harvest kg are present.
  - **Cycle finance:** Added a visual `Where input costs went` breakdown bar and trimmed the `By pond` table to 6 core columns by default (`Pond`, `Harvested`, `Input costs`, `Sales`, `Margin`, `Unpaid`) with a `Show cost breakdown` toggle for the 4 granular cost columns (`Fry`, `Feed`, `Preparation`, `Other`).
  - **Compare cycles:** Added a 4-card `Typical finished cycle` benchmark strip above the table, tucked date-range and custom cycle-picker controls behind `More filters`, made `Trend charts` collapsible, and simplified labels (`Still running`, `Typical`, `Selling price vs. cost / kg`).
- **Compare cycles:** Replaced the inline cycle chip row with a single-row toolbar featuring a `Show` window selector (`Last 5 cycles` default, `Last 10 cycles`, `This year`, `All cycles`), stocking date range (`From` – `To`), `Finished only` toggle, and a searchable `Cycles (N of M)` multi-select popover. Added client-side table pagination (with the Median row pinned across all selected finished cycles) and a readability cap plotting the latest 8 selected cycles on the growth curve chart (DEC-219, DEC-220).
- **Finance → Cycles:** Added cycle search, status filter (`All` / `Closed` / `In culture`), stocking date range, dynamic KPI totals, sortable columns, pagination, and a Totals footer row. Selecting a cycle now opens its own **Cycle finance** page (`/app/reports/finance/:cycleId`) with a sortable pond-by-pond breakdown instead of an inline card below the table. `Unpaid balances by customer` is now a sortable table linking to each customer page.
- **Cycle report:** Added column sorting and batch-page row links to `Ponds compared`, `Record keeping`, and `Harvest and sales`.
- **Trace report:** Fixed the "items not recorded" panel's border, padding, and spacing above the printed trace sheet.

### Changed (Defense sample database)
- Rebuilt `FPMS_Simple` around the two defense sample farms from one reconciling model (DEC-218):
  - **USM Aqua GenSan** (`usm-aqua`, Brgy. Siguel, General Santos): `emesyu` (Owner), `rajac` and `alja` (Technicians). Six earthen ponds covering every pond status (`In production`, `Post-harvest`, `Prepared`, `Under preparation`, `Under maintenance`), closed 2025 dry/wet and Feb–Apr 2026 cycles for Compare cycles, a running Sep 2026 cycle (`EP-01` ready to harvest at 18 g+, `EP-02` emptied by a disease Emergency harvest), an early Nov 2026 cycle in `EP-03`, and an unstocked RDEX fry delivery ready for "Stock a batch".
  - **Sarangani Aqualand** (`sarangani-aqualand`, Malapatan): `hilusyam` (Owner) and `ysuli` (Technician), with super-intensive concrete tanks (`CT-01` and `CT-02` in culture, `CT-03` Available).
  - Covers per-tray leftover readings (four trays from DOC 15 via a dated culture-plan change), extra feedings, pond preparation stock applications (stocked, waiting to stock, abandoned, and corrected), Base-10 and Base-12 pricing, overdue/unpaid/voided sales, withdrawal and SFSC warnings, water alerts in every state, entry flags, low/expired/negative stock, and expiring/expired permits.

### Added (Feeding trays in the Daily record)
- A batch's Daily record shows the feed left in each tray for every feeding: tags per tray in the day view, and the trays' percents under each feeding in the week grid.

### Changed (Farm administration and customers)
- Farm administration lists Farm, Documents, Ponds, Personnel and Customers.
- A customer's sales sort by any column, and show the balance still owed and its due date. The Customers list sorts by name, contact or total sales.
- The Details box on customer and hatchery pages has even rules between rows and lines up with the box beside it.
- Record harvest's sample fields have shorter labels, so their inputs stay level on a tablet.
- Receive fry: "PL counted (pcs)" fits on one line and the receipt amount sits level with the fields beside it.

### Added (Documents on printouts)
- Document types can be ticked "Show on printed receipts and trace sheets"; the current record's number is listed on dispatch receipts and trace sheets.
- The farm's BFAR registration keeps printing when its document type is renamed. That type, marked "Farm registration", cannot be removed.
- A missing registration number on the trace sheet now links to Documents.

### Changed (Customer everywhere)
- The database, API, permissions and code say customer instead of buyer, as the interface already did. The customers page address is now /app/resources/customers; the old one still works.

### Changed (Receive fry)
- Fry deliveries has one Receive fry button. It lists the orders waiting for fry first, so fry for an order are received on that order instead of entered again. "It wasn't ordered" records fry that came without an order.
- Receive fry on the overview opens the receive form on that order.

### Changed (Fry deliveries under Cycles)
- Fry deliveries is the first tab of Cycles for everyone, before Cycles and Batches. Hatcheries now lists only the hatcheries.

### Changed (Sidebar names)
- Production management now lists Cycles, Records, Harvests and Reports. Reports folds with the group.

### Changed (Date and time display examples)
- Farm settings shows the date choices as Month first (Jan 1, 2026) and Day first (1 Jan 2026), and the time choices as 12-hour (6:00 PM) and 24-hour (18:00), the same moment in both.

### Changed (Base-[grams] pricing)
- "Base ABW" is now called Base-[grams], as buyers say it: Base-10, Base-12.
- Farm settings keeps the farm's Base-[grams] prices, each with an optional label.
- A sale picks its price terms: the customer's last terms, a farm price, custom terms for that sale, or no base price. Custom terms never change Farm settings.
- The sample harvests are all 18 g or more, and new batches default to an 18 g target.

### Added (Hatchery accreditation at stocking)
- Each batch keeps the hatchery's BFAR accreditation that was in force on its stocking day.
- It shows on the batch page and on the trace sheet, with "Expired before stocking" when it had lapsed.
- The trace completeness check uses it.

### Removed (Unused fields and tables)
- **Dropped from the database and the app:**
  - pond notes and dead at stocking;
  - the PL health certificate and transport permit numbers on fry deliveries;
  - the BAI registration number on inventory items;
  - the crate types' Default tick;
  - price tables and pricing by count;
  - the farm profile's old copies of settings;
  - the old pond preparation log.
- A new harvest tally now starts with the customer's own crate, else the first crate in the list.

### Changed (Setup names)
- Names in the setup lists are saved without extra spaces, so "Agricultural  lime" and "Agricultural lime" are one name.
- A name removed from a list cannot be added again. The message says to restore the removed one instead.
- An item type typed twice in a category is refused with a message instead of merged silently.
- Customer and hatchery names are unique in the database too.

### Added (Extra feedings)
- **Add an extra feeding** on the feeding sheet records a feeding beyond the day's plan, up to eight a day, with the time it was fed.
- An extra feeding counts in the feed totals and tray checks, but is never counted as missing.
- The sheet shows "3 of 4 entered · 1 extra".

### Changed (Preparation applications use the farm's item types)
- Pond stock applied in a preparation no longer asks for a purpose.
- The entry and the trace sheet show each item's type, as the farm set it up in Inventory (for example Lime, Disinfectant, Probiotic).
- The note can say why the stock was used.

### Removed (Fry trip details and preparation step buttons)
- **Fry deliveries:** "Packed at the hatchery", "How the fry came" and the time on the road are removed from Receive fry, the delivery page and the database.
- **Pond preparation:**
  - the common-step buttons are removed;
  - the entry types no longer list example words;
  - farmers describe the work done in their own words.

### Changed (Pond preparation layout)
- **New Preparation tab** on the pond page. It shows:
  - the current preparation's status, start date, entries and pond stock cost;
  - what was done, as a dated list, beside the form to add an entry;
  - the earlier preparations, each with the batch that used it and its stock cost.
- **Overview** keeps a short preparation summary with a link to the tab.
- **Pond list:** ponds under preparation or prepared link straight to the tab.

### Changed (Fry cost from the receipt)
- **Fry cost:**
  - The fry cost is the **amount on the hatchery's receipt**, typed as written. It is no longer worked out from a price per PL.
  - It is entered in Receive fry, next to the receipt number, or in the delivery's edit form after arrival.
  - Under the amount, a guide shows what it comes to per PL counted.
- **Receipt photo:** it can be kept in the delivery's Documents section. This is optional.
- **Rename:** the receipt number is stored as `FryReceiptNo` throughout (the database column, the API and the client).

### Added (Pond preparation uses pond stock)
- A preparation entry is either **Work done** (free text, as before) or **Pond stock applied**:
  - a purpose: liming, disinfection, fertilization, probiotic or other;
  - one or more Pond Stocks lots with quantities, taken out of stock at the lot's cost;
  - an optional note.
- When the pond is stocked, the preparation's stock becomes part of that batch's cost. Finance and the Cycle report show it as its own line, **Pond preparation**, and it is included in input costs, cost per kg and margin.
- After stocking, and until the batch closes, someone who can manage ponds can correct the preparation with a reason. The stock and the batch's cost follow, and the pond history keeps the old entry and the reason.
- The trace sheet lists pond preparation inputs with their lots. A recall from a lime, chlorine or probiotic lot finds the batches whose ponds were prepared with it.
- Finance shows preparation stock not yet in any cycle: ponds waiting to be stocked, and abandoned preparations.
- The sample data applies lime or chlorine and probiotic in every pond preparation.

### Added (Cycle report and Compare cycles)
- The Cycle report shows one cycle from stocking to the last sale, compared with the farm's usual results:
  - ponds compared;
  - growth and feed charts, including tray leftover;
  - water within range, and morning against afternoon;
  - losses by cause;
  - record keeping against each pond's culture plan;
  - harvest and sales per pond;
  - the cycle's finances.

  Every chart can be shown as a table (DEC-200).
- A Compare cycles tab puts every cycle side by side with the median of the finished ones. It includes growth by day of culture, FCR and survival, and price against input cost per kg (DEC-200).
- The sample farm has four earlier finished cycles (2024 and 2025) with daily records, so reports and comparisons have a history to show (DEC-200).
- `docs/reports.md` explains what each report shows and how every figure is calculated.

### Changed (Reports and Traceability)
- Reports has tabs (Cycle report, Finance, Traceability) in place of the chips, and remembers the tab in the address. Cycle summary is now called Cycle report and opens first (DEC-199).
- Finance shows "Margin over input costs" (revenue minus fry, feed and other stock used) in place of "Gross margin", and says plainly that electricity, fuel, wages, lease and other farm expenses are not included (DEC-199).
- Traceability searches by lot code, dispatch receipt, feed or treatment lot number, hatchery receipt or certificate number, or pond. A feed or treatment lot, or a fry delivery, opens a recall list: the ponds that received it, the harvest lots that can contain it, and every customer to contact, with print and CSV export. A lot's trace reads as a chain from fry source to customer, starts with a completeness check, and ends with the kg balance (DEC-199).

### Fixed (page refresh timing)
- A page could briefly show its previous values after loading or changing a filter, for example the Stock a batch page right after it loaded, the batch page title, or the feeding sheet's pond filter. Pages now refresh in the same step as the data they load. The feeding sheet reads the farm clock once a minute to point at the current feeding, instead of while drawing the page.

### Changed (each batch keeps its own culture plan)
- Farm settings are the starting point for new batches, under "Culture plan for new batches". Changing them no longer changes what earlier days of a running batch expected. When batches are in culture, you can tick "Also use this plan for the batches in culture, from tomorrow" (DEC-198).
- A batch's page has a Culture plan tab: its feeding times, tray checks and water tests, any upcoming change, and the plan history. The Farm Owner can change the plan from today or a later day, with a reason (DEC-198).
- The feeding sheet shows each pond's own feeding times and tray check (DEC-198).
- Stock a batch is now a page instead of a popup, with a new Culture plan step: harvest targets, feeding times, tray checks and water tests, one plan for all ponds or one per pond, starting from Farm settings. The review shows each pond's plan (DEC-198).

### Added (tray-check reminders)
- Farm settings has "Feeding trays are checked after every feeding". With it on, a feeding saved without a tray check shows as missing in the daily records, the same way as a missed feeding, and the feeding sheet marks the tray check as expected (DEC-197).

### Fixed
- The batch page now names the scheduled water tests still due on a day (DEC-195).

### Changed (water test schedule)
- Water test reminders take any number of tests a day (1 to 8) or a week (up to 7), or every 2 weeks, instead of a fixed list. Weeks are the batch's weeks of culture, starting on the stocking day (week 1 is DOC 0 to 6, week 2 is DOC 7 to 13), and a weekly test is only flagged once the week runs short of days to fit it in (DEC-196).

### Added (water test reminders and harvest weight unit)
- Farm settings has an optional "Water test reminders" section: choose, for each water parameter, whether it is tested twice a day, every day, every few days, once a week or not on a schedule. The daily records then name the scheduled tests still due, like feedings. Nothing is scheduled to start with, and readings taken at any time are kept as usual (DEC-195).
- Farm settings has "Harvest weights in" kg or tonnes. Harvest totals are shown in that unit, and Record harvest's Total weight has a kg/t button to enter one harvest in the other unit. Container weights and prices stay per kg (DEC-195).

### Removed
- The "Water quality is tested every day" switch, replaced by the water test schedule (DEC-195).

### Changed (review before saving)
- The review before saving shows the record's key figures first (for a harvest: total weight, containers, ABW and pieces), lists any warnings at the top, and groups the fields under the form's own sections. Nothing is cut off as "more fields" any more, and container rows are summed up in one line (DEC-194).
- On phones the review opens as a sheet from the bottom, with each label above its value.
- Fixed: harvest type and how it was weighed were labelled "Batch" in the review.

### Changed (harvest weight and sample)
- The harvest form says **By container** instead of by crate.
- **Total weight only** now works out the containers: with the kg per container, it shows the full containers and the part-full one, fills in the number of containers, and **Fill in each container** turns that into rows you can adjust (DEC-193).
- The harvest sample is entered in **kg** (such as the 5 kg the customer asks for) with the shrimp counted in it; ABW is worked out from that.
- The Customer field no longer claims price terms are filled in.

### Changed (recording a harvest)
- **Record harvest is crate-first.** Choose the container and enter the number of crates; the form makes one row per crate at the container's usual kg, and you change only the crates that weighed differently. The total comes from the crates. **Total weight only** is still there when crates were not weighed one by one (DEC-192).
- Radio options now sit level with the fields beside them, on the harvest form, customer form, cycle closing and quick-add customer.

### Removed (size grading, internal)
- Size grades are gone from the data: a sale line sells directly from a harvest, and pieces come from the final count or the ABW. Needs a new migration and reseed (DEC-191).

### Removed (size grading)
- The dispatch receipt, customer's tally sheet and harvest tally sheet no longer show a size or grade column. The harvest form has no grade controls, the harvest and trace reports and the harvest CSVs have no grade columns, and sale messages no longer name a grade. Sample harvests are no longer graded (DEC-190).

### Changed (inventory)
- Inventory has two stocks: **Feed Stocks** (used on the feeding sheet) and **Pond Stocks** (everything applied to the pond: lime, probiotics, disinfectants, minerals, supplements, medicines). Finer grouping is the farm's own item types. The application log is now **Pond application** (DEC-189).

### Added (checking entries)
- A number that looks like a mistake stays on its entry as **Check this entry**, with **Correct it**, **It's right** (with a reason) and **Void it**. Needs attention lists them under **Check entries**; Logbooks and the Daily record mark them **Check** (DEC-188).

### Changed (dates and fry receipts)
- Fry are received with the hatchery's **receipt number**; "Hatchery batch number" is gone (DEC-186).
- Date fields only offer dates that can happen: a fry order is expected from today, packing is within 72 hours of arrival, a due date is within 180 days of the sale, stock expiry and adjustments are not before the day received, sales and payments are not in the future, and log and harvest times are not before stocking. Filter ranges cannot end before they start (DEC-187).

### Changed (fry and Overview)
- The Overview lists **Fry expected**: orders due in the next 14 days and overdue ones. An overdue order is a Needs attention item (DEC-185).
- **Receive fry** records when the fry were packed and how they came, and shows the time on the road; a long trip is pointed out.
- High mortality's next step follows its cause: Record treatment for a disease, Record water quality otherwise.

### Changed (feeding)
- Each feeding tray records the **percent of feed left**: 0 is cleared, empty is not checked. Cleared and Consumed were the same and are one now (DEC-184).

### Changed (Needs attention)
- Each item's buttons now lead to the step that clears it: missing entries open the Daily record; an alert with its action recorded asks for a new reading; Add and Renew document open their forms; Ready to harvest offers Record harvest (DEC-183).
- Stock items say whether they are low, below zero or to be counted again.
- The bell no longer counts an alert twice.
- New guide: `docs/needs-attention-guide.md`.

### Changed (harvest and feeding)
- **Crate types** are now **Harvest containers**: kinds of container (Crate and Box to start, add your own), and each container can be the farm's or a customer's. The harvest form offers the farm's and the chosen customer's containers (DEC-181).
- The feeding sheet checks each feeding tray: **Another tray** adds one, the same as Another feed (DEC-182).

### Changed (inventory)
- **Item types** under Farm › Settings: each inventory category has its own list of types, chosen on the item form beside its name. Only feed starts with types (starter, grower, finisher); the farm adds the rest (DEC-179).

### Changed (fry deliveries)
- "In transit" is removed: an order is received, rejected or cancelled (DEC-180).
- A delivery's page leads with its figures and its next step; an order no longer shows empty stocking figures or a disabled count.
- The list shows one status per delivery and turns into cards on a phone.

### Changed (lists)
- Customers, pond prefixes, crate types, Base ABW pricing schemes, inventory items and reference data use **Remove** and **Restore** instead of an Active box or Deactivate. Removed entries fold away under "Removed" and keep their history. User accounts keep Deactivate (DEC-178).
- Crate types read first; Edit opens the item in the side form.
- Sample data: the retired Base ABW pricing scheme is no longer seeded.

### Changed (documents)
- **Presets** are now **Document types**, under Farm › Settings. Each category lists its document types with Edit and Remove; editing opens one small form with one Save. Removed types are kept for the documents filed under them and can be restored (DEC-177).
- The Active box is replaced by Remove and Restore.
- On phones, the Documents status counts sit two to a row.

### Changed (naming)
- "Permits and licenses" is now **Documents**: the page, the sidebar, its buttons (Add document, Renew document), the Overview, Farm settings and notifications (DEC-176).

### Changed (phones)
- A batch's Harvests are cards on a phone: date and lot, then type, customer, kg and ABW, then where it went across the card, then Tally sheet (DEC-175).

### Fixed (screen review)
- A harvest with a recorded not-sold outcome stopped part-way: its Save button had no label (DEC-174).
- Daily log status did not show who looks after each pond.
- On phones, the feeding sheet's Save bar was hidden behind the tab bar.
- Add sale showed what was missing before anything was typed.

### Changed (screen review)
- Feeding sheet: four feedings a row on a laptop and a gap between ponds. Reports: costs listed one per line; overdue balances say "overdue". Dialog titles are larger. The daily record's date jump fits on one line.

### Changed (figures and after saving)
- Figures on a batch's Harvests tab, the batch summary and the saved panels have room: the label over the number, even spacing, and one left edge (DEC-173).
- After saving a record: one main button to keep going, then the other actions, then **Go to** links (daily record, batch, Logbooks). The feeding sheet shows the same links.
- Tally sheet on a batch's harvest rows is a labelled button.

### Fixed
- Warnings were drawn in the brand orange; they are gold, as the other warnings.
- The saved panel lost its green (or gold, or blue) edge.
- On phones, a batch's Harvests tab made the page scroll sideways.

### Changed (notifications and Daily records)
- **Needs attention** moved from the Overview into the bell's drawer on the right, with the notification messages under it. It opens from any page; the bell's number is what to act on today plus unread messages (DEC-171).
- The time on a log entry is named for what was done: Tested at, Sampled at, Applied at, Done at or Observed at. Lists that mix types say When; the printable sheets match (DEC-172).

### Changed (filters, spacing and Overview)
- Every list's filters are one kind of box with the filter's name inside ("Customer  All customers"), and a date range is one box. Filters, search and buttons on a row are the same height (DEC-170).
- On phones, lists shown as cards have a **Sort** filter, since their column titles are hidden.
- Label, field and hint are evenly spaced, and fields are the same distance apart in columns as when stacked. Page titles are larger, as in fpms.
- Summary figures sit in one card divided into columns by lines.
- **Overview** opens on four figures: Stocked ponds, Water-quality alerts, Ready to harvest, and Permits / stock flags (or Low stock items for technicians). The separate tiles for each pond status are removed; the Ponds list shows them.
- New pages open at the top, and pages no longer shift sideways when one scrolls and the next does not.

### Fixed
- The batch list offered "Harvested" twice.
- The dialog close button sits at the right of the title; a permit's documents read as part of its dialog.
- The CI build failed on a test that still expected the sales export column "Buyer"; the column is "Customer".

### Changed (look and layout)
- Page titles, section tabs and cards now start on one edge, and tables in cards start under the card title (DEC-169).
- Row actions sit side by side on one line; filters in use sit on their own line under the search.
- Status labels such as **Overdue** have the same size and shape as the other badges; warnings are gold.
- Long forms (Farm profile, Farm settings) read as one panel again, with no doubled borders between sections.
- Feeding times on Farm settings show the whole time, with the label above each picker.

### Changed (reports)
- **Traceability** traces a lot on the Reports page, as in fpms: one step back (origin, stocking, feed and treatments with their safe harvest dates) and one step forward (dispatches and kg not sold), with recent lot codes to tap (DEC-168).
- **Cycle summary** loads as soon as a cycle is chosen: production results per pond and the compliance record (water-quality exceptions, mortality and treatments). The longer printable report is under Full cycle report (DEC-168).

### Changed (reports)
- **Finance** now shows every cycle's standing, as in the fpms prototype: sales revenue, direct costs (fry, feed, other stock), gross margin with its percentage and cost per kg, collected and unpaid, a breakdown by pond, and unpaid balances by customer. The earlier report is the **Sales by customer** tab inside Finance (DEC-167).

### Fixed
- The sidebar's foot (My account, Help, your name and Sign out) was pushed below the screen; it is back at the bottom of the sidebar.

### Changed (harvests)
- Saving a **Final** harvest now asks "Any shrimp left in the pond?" as the last step, instead of a confirmation box on the form (DEC-166).

### Changed (sign-in)
- **New sign-in and farm registration screens**, in the look of the fpms prototype: a warm page with soft colour glows, an introduction beside a frosted sign-in card, and the registration steps as tiles (DEC-165).
- On the feeding sheet, "Another receipt" is now **Another feed**.

### Changed (fry deliveries)
- **PL cost helper:** type the hatchery's price per PL or per 1,000 PL, or the total, and the delivery's total PL cost is worked out from the PL ordered. A delivery's page shows the price per PL and per 1,000 PL (DEC-164).

### Changed (inventory receipts)
- **One stock receipt, several items:** enter the receipt number, date and supplier once, then each item with its quantity and the amount printed for it. The cost per kg or per unit is worked out for you, and the form shows the receipt total (DEC-163).

### Added (documents)
- **Documents on hatcheries and fry deliveries:** keep photos or PDFs of the SFSC, BFAR accreditation, health or lab certificates, transport permits, invoices or any other paper with the record, and open them from its page (DEC-162).
- **Documents on farm permits:** open a permit under Permits and licenses to keep a photo or PDF of it (DEC-162).

### Changed (hatcheries)
- **BFAR accreditation history:** each hatchery keeps every accreditation number it has held, with its expiry date. Add renewal appends the new number; the latest unexpired one is current. The list, the hatchery page and its summary show the accreditation and when it expires (DEC-161).
- Health certificates are no longer asked for; those already recorded are kept under "Older health certificates" (DEC-161).

### Removed (size grading)
- Size grading is gone from the screens: no Size grades column on Harvests, no size distribution in the cycle summary, no size grades on trace records. Harvests graded before keep and show their grades (DEC-160).

### Changed (inventory)
- **Five categories** after PNS/BAFS 84:2010: Feed, Supplement, Additive or probiotic, Chemical and Medicine, each with a note on what belongs in it. Existing probiotic items can be moved to Additive or probiotic (DEC-159).
- Inventory has **Items, Receipts and Usage** tabs. Items has a tab per category; Receipts lists every stock receipt with what it brought in and what is left (DEC-159).
- In Record, products are grouped by category (DEC-159).

### Changed (harvests and sales)
- **Sales are added inside each harvest.** The harvest page shows its type, total kg, ABW, unsold kg and follow-up date, then its sales with an Add sale button (DEC-158).
- **Add sale** shows the harvest it sells from, lets you add a new customer without leaving the form, starts the price from the farm's Base ABW price (change it if a different price was agreed), and asks for payment as Unpaid, Partial or Paid with an optional payment date (DEC-158).
- Record harvest no longer records a sale at the same time; after saving, the harvest opens on its page, ready for Add sale (DEC-158).
- A sale now sells from one harvest only. Price tables and the price method choice are removed; the Sales tab lists every sale and no longer has its own Record sale button (DEC-158).

### Changed (navigation)
- **Overview replaces Dashboard and My pond**: one page for everyone. The Owner sees the farm-wide figures; a technician sees their pond with today's records open, ponds to prepare or stock, and recent entries (DEC-157).
- The sidebar is grouped as Farm administration, Resource management and Production management, with Reports at the end. Groups fold, Production management starts open, and technicians see only Overview and Production management (DEC-157).
- Feeding sheet and other records sit together under Daily records > Record; crate types move to Farm > Settings; Daily log status opens from the Overview; on a phone the tabs are Overview, Batches, Records and More (DEC-157).

### Changed (field review, first wave)
- Clearer labels across ponds, fry deliveries, logbooks, inventory, harvests, sales and reference data; pond notes, dead at stocking, BAI registration no., active ingredient and the crate-type Default and Active switches are no longer asked for (DEC-156).

### Changed (Sales)
- Summary cards for the sales matching the filters (total, kg sold, paid, still owed and overdue) replace the totals row under the table; filters sit in the list's card; on a phone each sale is a card and the filters no longer push the page sideways (DEC-155).

### Changed (Inventory)
- Summary cards (active items, feed on hand, low stock, to reconcile); the stock list and the feed and supplement use tables read as cards on a phone (DEC-155).

### Changed (Hatcheries)
- **Each hatchery has a page** with its BFAR accreditation, current health certificate, fry deliveries, cycles supplied, details and certificates. The list gains summary cards (including how many need a certificate renewed) and reads as cards on a phone (DEC-155).

### Changed (Customers)
- **Each customer has a page** with their total sales, kg sold, number of sales, overdue sales, contact details and sales history, and a Record sale button that starts with that customer chosen. The Customers list gains summary cards and reads as cards on a phone (DEC-155).

### Changed (Dashboard)
- A page title with a greeting and how many ponds are in production; Farm at a glance uses the same summary cards as Ponds; Upcoming harvests reads as cards on a phone and no longer repeats its count (DEC-155).

### Changed (Ponds and lists)
- **Ponds:** four summary cards (ponds on record, in production, ready to stock, total area); search, filter and count on one row; on a phone each pond is a card instead of a table that scrolls sideways (DEC-155).
- **Every list:** the filter dropdown sits beside the search box instead of under it.

### Changed (Reports)
- **Three reports:** Finance, Traceability and Cycle summary. The cycle summary brings performance, harvest and survival, water-quality exceptions and incidents together (DEC-154).
- **Feed and supplement use** is now on the Inventory page.

### Changed (wording)
- **Customer** replaces Buyer on every screen, printed sheet and CSV export (DEC-153).

### Changed (look and navigation)
- **One look:** the app uses the Farm.Shrimp.io colours throughout. The theme choice on My account is gone (DEC-151).
- **Sidebar:** shorter rows so every item fits on a laptop screen; the collapse button is beside the logo; My account, Help and Sign out sit together at the foot.
- **Top bar:** the Farm ID shows as a chip after the farm name.
- **Phones:** a tab bar at the foot of the screen (Dashboard, Ponds or My pond, Operations, More) replaces the sidebar, which used to cover the page (DEC-152).

### Changed (sample data)
- **FPMS_Simple covers the latest scenarios:** pond length and width; a fourth pond (CP-02) emptied by an Emergency harvest, and an Emergency harvest that leaves shrimp in HP-01; unsold shrimp due and not yet due for follow-up; Base ABW pricing schemes; batch target ABW and maximum culture duration with upcoming harvests, one held back by a withdrawal period; open, action-taken, resolved and voided water readings; an expired feed lot.
- The running cycle is now logged up to 90 days (was 75). Fry orders have no hatchery batch number, and new sample harvests leave out fields the forms no longer ask for.

### Fixed (sample data)
- Old out-of-range water readings in the sample, such as April's power interruption, no longer show as active alerts.

### Changed (Dashboard)
- Harvest planning and dashboard panels now use shared radius, spacing and flat-surface tokens; pond filters use 32 px desktop controls and keep 44 px touch targets on smaller screens.

### Changed (Daily log status)
- Search, date filters and batch chips now use shared control sizing and spacing, with a visible search focus state and reduced-motion support.

### Changed (Batch detail)
- Section tabs now use shared spacing and control sizing, including the larger touch target on smaller screens and a quieter hover state.

### Changed (Stock batch)
- Fry delivery choices now show their shared selected and keyboard-focus tile states.

### Changed (Harvest entry)
- Crate tally column labels now use the shared 12 px text token for clearer hierarchy in the dense table.

### Fixed (core UI review)
- Sale review now identifies incomplete lines, focuses the first invalid field, and submits exactly the lines shown in the review.
- Dashboard, stock batch, inventory, fry deliveries, sale entry and log entry show a retry action when their initial data load fails; refresh failures preserve already loaded data.
- Modal dialogs move focus inside, keep Tab navigation within the dialog, restore focus when closed and close with Escape. Backdrop clicks do not dismiss forms.
- Log-entry radio groups support arrow-key selection and roving Tab stops. Dashboard search has a visible keyboard focus state, and its filter controls use 32 px desktop sizing while retaining tablet and phone touch targets.
- Inventory navigation is a real route link, and the sale crate-weight action is a button.

### Changed (shared UI consistency)
- FPMS buttons now share token-based hover, pressed, disabled and keyboard-focus states, space icons consistently, and respect reduced-motion preferences. Pond and batch pages now use the shared button, panel and table primitives instead of local duplicates.
- FPMS controls show focus rings for keyboard navigation; shared status badges and labels no longer contain conflicting duplicate rules.
- FPMS data tables now use the shared 12 px column-title scale across screens.
- Shared calendar cells, batch calendar tiles and pond-status chips now follow role-based radius and label-size tokens.
- Trace report headings and column labels now use sentence case and the shared type scale; account-help labels align with the 13 px label size.

### Changed (numeric entry)
- Number fields now reject non-numeric keyboard and pasted input while preserving each field's existing integer/decimal, range and step validation.

### Changed (fry delivery forms)
- “Record an order” and “Record fry received” now share the same field order and responsive layout, with a full-width hatchery selector. The PL health certificate number is no longer an entry field; existing certificate data is preserved.

### Changed (fry delivery status)
- Delivery status and stocking state are shown separately in the list and detail header; the cycle link remains with stocking. Filters, sorting and CSV export continue to use delivery status.

### Changed (Ponds list)
- The table shows Pond ID, Status · batch, Construction, Dimensions (area × maximum depth) and Farming system.
- The three pond summary cards display in one row on desktop and stack on narrow screens.
- Pond purpose is no longer recorded; all farm ponds are used for grow-out production. Average depth is removed; pond dimensions use maximum depth only.
- This development repository does not track migrations. Rebuild its database from the current EF model; no in-place migration is included.

### Changed (sales entry)
- Record sale uses one "Total Harvested kg" field to calculate new sale amounts. Existing buyer-weight data remains preserved for historical sales and reporting.

### Fixed (sale payments)
- Exact settlement no longer triggers an overpayment warning, and genuine overpayments report the correct total. Initial payments on a new sale use the same warning rule.
- Retrying an Add payment submission with its request id no longer creates a duplicate payment; separate submissions remain separate audit records. The Codespace database must be recreated for the new payment request-id column.

### Changed (water-quality alert lifecycle, DEC-150)
- Out-of-range readings remain active until a later in-range reading for the same batch and parameter resolves them; recording an action captures the actor, time and note without resolving the alert.
- Dashboard, Daily log status and pond alerts no longer hide unresolved readings after seven days. Historical readings remain visible in reporting.
- Water-quality corrections now void the original with a reason and create a replacement, preserving the original reading in audit history. Rebuild the development database from the current EF model; migrations are not tracked here.

### Fixed (table alignment)
- Numeric and action headers now align with their cells, numeric columns use tabular figures, and the batch-allocation total sits under the PL column. Table scrolling remains contained within its panel.

### Changed (table navigation)
- **Rows with a primary detail destination** now open that detail when clicked or activated from the keyboard. Links and buttons within a row keep their own destinations and actions.

### Changed (harvest targets and upcoming harvests, DEC-147)
- **Targets for each batch.** The farm sets a default target ABW and maximum culture duration; stocking copies them to the batch, where they can be changed. A database made before this change must be recreated or migrated (new columns on batches and farm settings).
- **Upcoming harvests.** The dashboard lists batches estimated for the next 30 days. No date falls before the end of a treatment withdrawal period.
- **Farm standards.** "Harvest ready from DOC" and "Harvest ready at ABW" are removed; harvest readiness uses the batch's target ABW.

### Fixed (consultation follow-up, DEC-139, DEC-140, DEC-142)
- **One remaining-biomass figure.** The batch's Harvests tab now shows the same biomass as the summary and FCR, including a selected partial-harvest ABW, and names the ABW used.
- **Estimated pieces** are shown on the harvest form, worked out from the weight and ABW. A counted number is still used in place of the estimate.
- **Time zone** is no longer shown in Farm settings or on report headings. The saved value is kept and still used for farm dates.
- **"Weighed on"** is off the harvest tally sheet, the buyer tally sheet and the blank tally sheet. Saved values are kept.

### Changed (reference sizes and shapes, DEC-146)
- **Sizes from the reference app.** On screens 1025 px wide and up, buttons and fields are 32 px tall (28 px small, 40 px large), with 14 px text in fields and buttons, 13 px labels, and 12 px hints, badges and column titles. Page titles are 24 px (36 px from 768 px wide) and bold. Cards have 18 px corners and no shadow, badges are 24 px pills, sidebar rows are 36 px, and dialogs have a warm surface with one soft shadow.
- **Fields and buttons.** A hairline border that darkens on hover, an ink border with a soft ring on focus, a red border when invalid. Outline buttons are quiet, and Delete is a soft red that turns solid on hover.
- **Reference component patterns.** Sign-in and registration fields now use a label, hint or error, visible password-strength meter, and whole-row choice treatment consistent with the reference app. Dashboard summary values and flat panels follow the same restrained card scale.
- **Form and menu recovery.** Invalid `fpms-control` fields now show consistent red borders and focus rings, registration has an accessible Show/Hide password action, feeding reasons have clear selected states, and More menus close after an item is chosen.
- **Tablets and phones are unchanged.** At 1024 px and narrower, controls keep the larger touch size. Fields are 16 px under 768 px so iOS does not zoom in.
- **Account and shell layout.** Sign-in and registration use a 45/55 paper-and-warm split on desktop and stack below 1024 px. The sidebar uses the reference's ink active state and soft blue hover; dashboard summary tiles become two columns on phones.

### Changed (look from the reference screenshots, DEC-145)
- **Theme.** Warm off-white background, white cards with thin borders, ink navy for primary buttons and the current page, larger page titles, softer status pills, and section tabs drawn as a segmented control. The neutral theme keeps its own colours and gets the same shapes. Link blue, success green, error red, the line colour and the hover tint now use the reference app's values (checked for AA contrast); a `.mono` class gives codes and IDs a system monospace font.

### Changed (harvest ABW sample, DEC-144)
- **The sample is required.** Every harvest, of any type, needs the sample weight and the shrimp counted. The ABW is worked out from them and can no longer be typed. An older harvest without a sample needs one before a correction can be saved.

### Changed (simpler, calmer interface, DEC-143)
- **Fewer fields at first sight.** On the harvest form (sample weight and pieces, counted shrimp, the biomass checkbox), the pond form (inlet, outlet, aeration, map location, notes) and the inventory item form (brand, feed type or active ingredient, BAI registration no., reorder level), these fields are under **More details**. It opens by itself when one of them holds something. No field or saved value was removed.
- **Theme.** A softer background, rounder cards with a light shadow, dark headings, bolder buttons, and a tinted highlight with an edge bar for the current page in the sidebar. Sidebar section labels are sentence case at 14 px.
- **AdminLTE removed.** The client loads Bootstrap 4.6.2 and `shell.less` instead.

### Added and changed (harvests, DEC-140)
- **Emergency harvests.** A harvest can be Partial, Final or **Emergency**. An Emergency harvest asks for a reason (disease concern, poor water conditions, weather, market opportunity, other), a short explanation (required for Other) and whether shrimp are still in the pond. It is never a batch failure: the batch becomes Harvested only when no shrimp are left, and correcting the answer reopens it. A batch has one harvest that empties the pond, and none can be dated after it.
- **One batch lifecycle.** New batches move from Stocked to Harvested when a Final harvest or an Emergency Harvest with no shrimp left empties the pond, then to Closed when the Owner finalizes the records. An Emergency Harvest with shrimp remaining leaves the batch Stocked. The separate Declare failure action is no longer shown in the batch page. Historical batches stored with the retired Failed status are presented as Harvested; their underlying history is retained. The old API endpoint remains for compatibility only.
- **A simpler harvest form.** "Weighed on", the quality checks and "Dead at harvest" are no longer on the form. Values already saved are kept and still shown in the trace report and exports.
- **Clearer labels and units** on the harvest form: "Total weight (kg)", "Number of crates", "Sample weight (g)", "Shrimp counted in the sample (pieces)", "Average body weight, ABW (g per shrimp)" and "Counted shrimp (pieces)", each with a line saying what it is for.
- **Unsold shrimp has a follow-up.** Kilograms neither sold nor recorded as not sold are now called "Unsold, awaiting outcome". Each such harvest has a follow-up day: the farm's setting (Farm settings > Follow up unsold shrimp, 7 days to start, 1 to 60) after the harvest, or a day chosen on the harvest. When it is due the harvest says so and the dashboard lists it under Admin and supply. The system only reminds: it never marks the shrimp sold or used.
- A database made before this change must be recreated (new columns on harvests and farm settings, and a new harvest type value).

### Changed (capstone consultation, 21 Nov 2026)
- **Plainer for farm owners and technicians.** The tagline is now "Farm Production Information System" (the name stays Farm.Shrimp.io, and "Farm code" stays). The farm profile shows the **Farm ID** in the format of docs/farm-id-proposal.md, `A-LL-FF` (area, place, farm number, e.g. 0-24-03), which is the farm part of the harvest lot code. The sidebar lists Farm management above Production management. Registration steps read "1. Farm", "2. Owner account", "3. Review".
- **Fewer fields.** Removed time zone (farm profile), "Time packed at the hatchery", the transport permits (fry delivery, sales, trace report) and the hatchery Active/Inactive switch.
- **Pond area is worked out** from length and width, which are now saved with the pond (DEC-139); units sit beside the field label. A pond made earlier keeps a typed area until its length and width are entered.
- **Phone numbers have one format** (DEC-139): `0917 123 4567` for mobile, `(083) 552 1234` for a landline. The field writes what you type or paste in that format.
- **Permit numbers** keep their format; a renewal updates the year only when the number carries the old permit's own year (DEC-139).
- **Transport fields are gone** (DEC-139): the sale form, dispatch receipt and trace report no longer have transporter, driver, plate no., loaded at, destination or temperature note, and the fry delivery no longer has "Travelled by". Values already recorded are kept.
- **Hatcheries are simply listed**: no Active or Inactive, no Deactivate (DEC-139).
- **Getting started** shows two steps: farm profile, then ponds.
- "Density band" is now "Density range".

### Fixed (DEC-137)
- **"Set up your farm" now ticks "Complete the farm profile" when the profile is saved.** The step needed a contact phone the form did not ask for; the phone is now required on the farm profile, and the step says what is missing.

### Fixed (DEC-136)
- **The farm profile can no longer be read without signing in.** Before, a request that named a farm could read its name, address and contacts.
- **A kept entry the server refuses** shows "Not accepted" with the reason at the next send, instead of after five tries.

### Added (guides)
- `docs/system-overview.md`: how the system works, with diagrams. `docs/api-and-keys.md`: every endpoint, sign-in and every secret. `docs/database-queries.md`: what the reads and writes look like in SQL.

### Changed (offline entries and saves on SQL Server, DEC-134, DEC-135)
- **Recording carries on without a connection.** A new log entry, feeding sheet save or pond preparation entry that cannot reach the farm server is kept on this tablet and sent by itself when the connection is back. The top bar shows how many are waiting; its list shows each one, any the server did not accept and why, with Try again and Discard.
- **The farm profile and the account form keep a draft** and offer it back after the sign-in ends or the page reloads, like the recording forms. Passwords are never kept.
- **Sales at the same moment never oversell a grade,** and pages never show a save that was not finished.
- **A save sent twice at the same moment** (a retry while the first is still saving) returns the saved record instead of an error.
- **Two corrections at the same moment:** the second now gets "This record was changed by someone else. Refresh the page and try again." instead of a general error.

### Changed (sample data)
- **The second sample technician is Far Ilusyam** (`filusyam`), and has a quick sign-in button on the development login page, "Far (tech)". Far looks after CP-01, with Kim covering for three days, and shares HP-01 with Kim.

### Changed (safe saves, DEC-133)
- **Saving again after a dropped connection never makes a second harvest or sale.** The second save returns the one already saved, with the same lot code or receipt number.
- **Two people correcting the same record find out.** Harvests, sales, log entries and the farm profile now refuse a correction from an out-of-date page: "This record was changed by someone else. Refresh the page and try again."
- **Delivery steps taken at the same moment** (two people pressing Receive fry) run one after the other; the second is refused if it no longer fits.
- **The Sales form keeps a draft** and offers it back, like the harvest form.
- **Clearer messages** when there is no connection ("Not saved: no connection to the farm server") and when the sign-in ends (you come back to the same page after signing in again).

### Changed (fry delivery steps, DEC-131; branch `feature/batch-technician`)
- **Sample farm shows every step.** The Codespace sample farm now has a delivery logged at the gate, an order not here yet, one in transit, a cancelled order and fry rejected at the gate; a second technician (Jun) shares HP-01 with Kim and looks after CP-01, with Kim covering his days off.
- **Record fry received, or record an order.** Fry logged at the gate are recorded with the hatchery batch number and the farm's count; an order is recorded with the PL ordered (pcs) and counted later. Capture the hatchery batch number when the fry arrive; pending orders show "Pending receipt" until then.
- **Steps instead of a free status list.** A delivery goes Ordered → In transit → Received → Stocked. Receive fry takes the count, papers and trip; Cancel order and Reject fry need a reason; only the next steps are offered.
- **Take back a step.** The Farm Owner can take back the last step with a reason; it stays in the history.

### Changed (form layout, DEC-129 and DEC-130; branch `feature/batch-technician`)
- **Fields line up.** In every form, fields on one row start at the same height even when a label wraps, and tick boxes such as Active sit level with them. Several forms are regrouped into even rows: fry delivery, inventory item, hatchery source, account, pond, harvest and the farm address.
- **One button order.** Every form and dialog ends with its main action first, then Cancel.
- **"PL ordered (pcs)".** The label identifies the ordered post-larvae count, not a purchase-order number.

### Changed (transport on the fry delivery, DEC-128; branch `feature/batch-technician`)
- **Stock a batch no longer asks how the fry travelled.** "How the fry travelled" and "Time packed at the hatchery" are now optional fields on the fry delivery, asked once for the whole trip. The batch page and trace report show them from the delivery.

### Added (technician per batch, DEC-127; branch `feature/batch-technician`)
- **Name who looks after each batch.** On the batch page (Looked after by · Change) or when stocking, the Owner names a technician and, for days off, a cover with a last day. It is a name, not a lock: anyone can still record for any pond.
- **My pond.** A technician's own batch on one page: its figures, who covers, and today's Daily record ready to record. Recording is done from that Daily record; the header keeps only a link to the batch page.
- **Your pond first.** The feeding sheet, Record operations and the side drawer start on your pond and mark it "yours". Recording for someone else's pond shows a short note, never a block.
- **Stock it, look after it.** A technician who stocks a batch is named on it automatically; only the Owner can name someone else.
- **Two people on one pond.** Tick one or more people on the batch page or when stocking; the pond is "yours" for each of them, and both names show on the dashboard and Daily log status. If both record the same feeding, the second save is refused with who recorded it and when, instead of overwriting it.
- **More than one pond.** A technician with several ponds gets "Your ponds" on the feeding sheet and one button per pond on My ponds.
- **Same as the last feeding.** One tap copies the previous feeding's lots and kilos, to adjust before saving.
- **Names for the Owner.** The dashboard and Daily log status show who looks after each pond; the dashboard can filter by technician.

### Changed (Daily record View and Edit, DEC-126; branch `feature/daily-record-actions`)
- **The Daily record has View and Edit.** View shows the day without buttons; Edit shows Correct, Void and Record on its rows. It starts in View and remembers your choice on this device.

### Added (Daily record actions, DEC-125; branch `feature/daily-record-actions`)
- **Record, correct and void from the Daily record.** Each entry has Correct (or View) and Void; a missing feeding or water reading has Record; other kinds have a Record row. Each opens its form in the side drawer, already set to the pond and day.
- **The drawer shows the day as a checklist.** Each kind of record is marked recorded or not yet, with Record and Correct beside it.

### Added (super-intensive, DEC-124; branch `feature/page-structure`)
- **Super-intensive is a farming system again.** The national standard gives it no stocking density band, so Farm standards asks for the farm's own; until it is set, super-intensive stockings are not checked for density.

### Changed (feeding schedule, DEC-123; branch `feature/page-structure`)
- **Farm profile: set feeding times with a time picker.** Each feeding has its own row and picker; Add feeding and × change how many there are (1 to 8). The list keeps itself in time order, and a time used twice is flagged before saving.

### Changed (system administration, DEC-122; branch `feature/page-structure`)
- **System health, Reference data, Security logs, Farms and Account recovery fit a 1,000 px screen.** System health opens with its figures and alerts in one band; the backup history and the logs have fewer, merged columns, and filters above the lists.
- **Account and registration actions ask first.** Unlocking an account or issuing a temporary password shows the account, farm, verification and note before it goes ahead; opening farm registration and deactivating a farm do too. Editing a water-quality parameter is reviewed before saving.

### Changed (trace report, DEC-121; branch `feature/page-structure`)
- **"Items not recorded" on the trace report is easier to read.** The list is grouped by the sheet's sections, repeats are merged into one line with their dates, and each line has a visible button to where it is recorded.

### Changed (sidebar, DEC-120; branch `feature/page-structure`)
- **The menu button (☰) is gone.** A collapsed sidebar opens over the page while the mouse rests on it and closes when the mouse leaves; Collapse / Expand at its foot keeps it open or closed.
- **Narrow windows show the icon bar** instead of a slide-in menu, so the navigation is always on screen.

### Added (collapsible sidebar, DEC-119; branch `feature/page-structure`)
- **The sidebar can collapse to icons.** Use the ☰ button in the top bar or Collapse at the foot of the sidebar; the page gets the width. Hover or focus an icon to see its name. The choice is remembered on this device.

### Fixed
- **On a phone, the menu button opens the menu on the first tap** (it needed two).

### Changed (feeding sheet saving, DEC-118; branch `feature/page-structure`)
- **The feeding sheet shows what it will save.** Save lists each feeding (pond, feeding, kilos and lot, or Not fed and the reason) with the day's total drawn from stock; a correction shows the old entry and the new one.
- **Saved feedings are marked where you are working.** Each saved tile shows "Saved just now" and its own warnings; the Saved note gives the kilos from stock and how many to check; the panel at the top lists everything saved.
- **Void feeding asks with what was saved and your reason**, and says how many kilos went back to stock.

### Changed (Record operations after saving, DEC-117; branch `feature/page-structure`)
- **Record operations shows what was saved.** After Save, the pond's "today" summary stays and a panel shows what was saved (each reading or field on its own row), any warnings under "Check this", the pond's figures now, and buttons for Record another, Record something else, Correct it and Open the Daily record.
- **The review before saving lists every reading and choice** (record type, cause, activity) in screen order, and flags an out-of-range reading before you save.

### Added (review before saving, DEC-116; branch `feature/page-structure`)
- **Review before saving.** Saving a form first shows what will be saved: everything entered for a new record, or only what changed (old → new) for an existing one. "Back to editing" returns to the form.
- **Clearer removals.** Removing, voiding or archiving asks with the action's own words on the button, in red.
- **Saved note with Undo.** After a save a note in the corner says what was saved. Deactivating a buyer or hatchery, or archiving a permit, can be undone from the note.
- **My account > Review before saving:** choose "Changes only" to save new records without the review step.

### Changed (details as ruled rows, DEC-116)
- **Details read as ruled rows.** Stocking details and the other detail lists show each item as label and value on one line, with a thin line between rows. Daily record water readings show one reading per row.

### Changed (farm admin, harvest setup, reports and account, DEC-115; branch `feature/page-structure`)
- **Users, Permits and licenses, Farm standards, Crate types and the Activity log fit a 1,000 px screen.** Users shows each person with their username and email in one column. Permits show the status above the expiry date, and View, Edit, Renew and Archive as stacked buttons with words instead of icons. Farm standards show "Differs from standard" and "Unsaved" under each row's name. Crate types have one Use column with Default and Active ticks. Activity log dates are no longer cut off.
- **Reports fit a 1,000 px screen.** The trace box, report choice and filters sit above the report. Headline numbers are a summary band. Harvest, sales, water-quality and inventory tables have fewer, merged columns.
- **My account:** Appearance sits under Profile.

### Changed (stock a batch and logbook, DEC-114; branch `feature/page-structure`)
- **Stock a batch fits a 1,000 px screen.** Fry deliveries are tiles that show the lot, hatchery, PL left and health certificate; the chosen one is outlined. The ponds step has four columns, with the density and its band under the count. Review has five columns.
- **Logbook fits a 1,000 px screen.** Filters sit above the list. Each record reads as its pond tag and batch, type and badges; readings stay on one line each, so Details no longer breaks one word per line. Correct and Void stack.

### Reverted (ponds, DEC-108; branch `feature/page-structure`)
- **Ponds list and pond page are back to their earlier design.** The two-to-a-row pond cards and the grouped pond details are undone; both screens are as they were before DEC-108. On the Ponds list, a day square opens the feeding sheet again, as it did before.

### Changed (batches list, DEC-113; branch `feature/page-structure`)
- **Pond batches fit a 1,000 px screen.** Search and status sit above the list. Each batch reads as its pond tag and "Batch A", with its cycle and status under it, then the stocking date with PL stocked, DOC, ABW, FCR and survival. The list sorts by pond or stocking date.

### Changed (buyers, hatchery sources and cycles, DEC-112; branch `feature/page-structure`)
- **Buyers, Hatchery sources and Production cycles fit a 1,000 px screen.** Search and filters sit above each list. Buyers show the type and address under the name, the phone under the contact, and the number of sales under the total. Hatchery sources show the short code as a tag, the contact under the address, and one Papers column for accreditation and the health certificate. Cycles show the hatchery and lot under the cycle code, and "of … received" under PL stocked.
- **A cycle's page** opens with a summary (PL received, stocked, feed to date, harvested) and its closing note; the batches table takes the full width, with the fry delivery details under it.
- **Fixed:** in the hatchery edit dialog, the Add certificate form no longer covers the certificate list when you scroll.

### Changed (fry deliveries, DEC-111; branch `feature/page-structure`)
- **Fry deliveries fit a 1,000 px screen.** The list has five columns: the delivery with its hatchery, the date with the PL age, PL counted with the difference from the papers, PL left, and the status with its cycle. A delivery's page opens with a summary of its PL (counted, stocked, not stocked, against the papers) and notes on the cycle it went into and when stocking was finished; the form takes the full width on a laptop, with Status history under it.

### Changed (inventory, DEC-110; branch `feature/page-structure`)
- **Inventory fits a 1,000 px screen.** Search and category chips sit above the list. An item reads as its code tag and name, with category, feed type and BAI number on a line under it (the Category and BAI columns are gone). In an item's lots, the received date sits under the lot number, the Negative and Reconcile flags under the quantity, and Adjust and Mark reconciled stack; the lot number opens its movements.

### Changed (farm profile, DEC-109; branch `feature/page-structure`)
- **Farm profile as one panel.** "Settings" is split: **How the farm works** (farming system, feeding schedule, water quality tested every day, harvests graded by size) now follows the farm details, and **Dates, times and alerts** (time zone, permit alert, date and time display) comes last. "Document alert window" reads "Permit alert", in days. Save and Cancel sit at the foot of the panel; nothing is cut off at 1,000 px.

### Changed (ponds, DEC-108; branch `feature/page-structure`)
- **Ponds list, two to a row.** The pond cards sit straight under the search, two to a row on a laptop, and are shorter: the pond tag with its name and area, "Batch A · Day 52", ABW, FCR and survival with biomass, feed and the last sample on one line, the latest water reading on one line, and the last 7 days with their counts. A day opens the batch's Daily record on that day (it used to open the feeding sheet).
- **Pond page.** Details are grouped in columns (Pond; Size and build; Water and aeration; Location and notes); the Batches tab shows "Batch B" with its cycle.

### Changed (harvests and sales, DEC-107; branch `feature/page-structure`)
- **Harvests and sales fit a 1,000 px screen.** On both lists the search and filters sit above the list instead of in a box. Sales has four columns: date, receipt and payment status; buyer, batch and lot; total with kg and paid; balance with its due date and the Payment button (the receipt number opens the dispatch receipt). Harvests shows the time and lot under the date and the type under the kg, and the tally sheet is an icon button.
- **Record sale.** Each line sold is a block: the harvest across the top (its full name shows), then Farm kg, Buyer kg, Price agreed, Price / kg and the amount. The note on kg and prices folds under "How kg and prices work"; the button reads "Add another harvest" on farms that do not grade. The form is one panel with Review sale at its foot.
- **Record harvest** is one panel with Save at its foot; "Total kg" has "Farm weight" as its hint; the batch reads "HP-01 · Batch B".

### Changed (Record operations, DEC-106; branch `feature/page-structure`)
- **Record operations as one panel.** "This pond today" (feedings, water quality, mortality, last growth sample and a link to the Daily record) is a band above the form. The form is one panel with Save at its foot; Observed at sits beside the pond; the kinds of entry are smaller tiles, so the seven fit in two or three rows. The last few entries of the chosen kind sit beside the form on a wide screen and under it otherwise.

### Changed (feeding sheet, DEC-105; branch `feature/page-structure`)
- **Feeding sheet tidied, still a tile per feeding.** Pond, Date and Today are one line. Tiles keep their own height, so opening a feeding no longer stretches the one beside it. An unrecorded feeding shows its usual time on the right and "Current feeding" as a tag. An open feeding has full-size Fed and Not fed buttons, the feed lot on its own line (the full name shows), and the kg with one "kg" label under it. The Save button stays on one line.

### Changed (batch page, DEC-104; branch `feature/page-structure`)
- **Batch page fits a 1,000 px screen.** Daily record: the day and Record for this day on one line, the controls under it; day tiles are three short lines (date, day of culture, "4/4 fed" and a water mark); "Figures at the end of" a day only for past days; "entered 2:20 PM" instead of the full date. Feeding and Logs: the day of culture under each date, and the name with a short entered time. Harvests: the totals as one figures band with a one-line note, and sold, not sold and still to account for in one "Where it went" cell with the kg bar.

### Changed (Daily log status, DEC-103; branch `feature/page-structure`)
- **Daily log status redesigned** in the dashboard calendar's look. Each pond is two lines: the pond (with its full cycle) and its days, then "Last mortality", "Last growth sample" and "Last chemical" under the days, with the water status. Fourteen days fit a 1,000 px screen.
- **Water alerts on Daily log status.** A pond with an out-of-range reading in the last 7 days shows the reading and its day (e.g. "DO 3.1 mg/L (low) · Nov 12"), which opens the reading, and has a gold edge; the day it was out has a gold water circle. A "Water alerts" filter lists those ponds.

### Changed (dashboard ponds calendar, DEC-102; branch `feature/page-structure`)
- **Ponds calendar redesigned.** Still one row per pond, now in one panel under a "Ponds" heading: the pond tag and batch letter with the full cycle code under them (no longer cut off), the last 7 days with today marked in the header, a rule, then Day, ABW (g), FCR and Survival (last sample and water status are on Daily log status). Survival above 100% shows "check count" under the figure; a pond with a water alert says so under its name and has a gold edge. The legend and the link to the full status share one footer line. The Cycle filter appears only when more than one cycle runs.
- **Needs attention beside the ponds.** On a wide screen it sits in a column beside the ponds and stays in view; on a smaller one it follows the ponds. Each group is a heading with its count that opens its to-do list, the most urgent open by itself.
- **Farm at a glance** no longer has the Today's feeding tile.

### Added (figures show their working, DEC-101; branch `feature/page-structure`)
- **Tap a figure to see how it is worked out.** On the batch page, day of culture, ABW, FCR and survival open a panel with the working in the batch's own numbers and a link to the record behind it: ABW from the latest growth sample (weight ÷ pieces) or harvest; FCR = feed ÷ (est. biomass + harvested); survival from the latest survival estimate less the dead and harvested since. Survival above 100% says what to check.
- **Figures as of a day.** The Daily record's Day view shows the batch's figures at the end of that day (or so far today), worked out from the records up to that day, with the same working.

### Changed (size grading off, DEC-100; branch `feature/page-structure`)
- **Size grading is a farm setting, off by default.** Farm profile > "Harvests are graded by size". With it off, a harvest is recorded by its total kg (or its crates) with no size grades: the Size grading card, "Grade each crate", the harvests list's Size grades column and Setup > Size grades are gone, and the sale form picks a harvest instead of a harvest grade. Behind the scenes the harvest's kg not recorded as not sold stays on one "Ungraded / mixed" line, so sales, receipts and traces work as before. Prices per kg, by count or from a price table work as before. Harvests graded earlier keep their grades. Needs a new database in a Codespace (delete the local Migrations folder).

### Changed (page structure, DEC-99; branch `feature/page-structure`)
- **Fewer boxes, same information.** Card titles no longer have a rule under them, and table column titles are no longer on a grey band, on every page. Lists of ponds show each pond's code as the same tinted tag, with "Batch B" beside it (the full batch code on hover).
- **Batch page.** One summary band replaces the alerts, hint line, figure strip and footnote above the tabs: day of culture, ABW, FCR and survival large; population, biomass, feed, mortality and harvested on one line under them; then the closed, failed, safe-harvest and PCR notices, one line each. Stocking details are grouped (Fry, Stocking, Pond at stocking) in columns, with the record counts beside them. The PCR health-check hint shows again; it never appeared before.
- **Daily record.** Day tiles are three short lines (date and day of culture, feedings, water). The summary bar is gone: the day's feedings and kg head the Feeding card, out-of-range readings head Water quality and the dead count heads Other entries. The time fed sits under each feeding.
- **Dashboard.** Farm at a glance is one panel, five summaries to a row. Each pond row is its tag, batch letter and cycle, half the height it was.
- **Pond page.** A summary band (area, depth, construction, open batch, with preparation and archive notices) replaces four cards and three alerts; the subtitle names the pond and its purpose. The manual status form folds under "Change status".
- **Feeding sheet.** Each pond's card says how many feedings are entered and the kg so far; "Stocked" shows only for a batch that is not. A saved feeding reads "Feeding 1: 24.5 kg", its lot, then the time fed and who recorded it on one line.
- **A day opens its Daily record.** On Daily log status and the dashboard, clicking a day's square opens that pond's batch on the Daily record tab for that day (`?tab=daily&date=`), where Record for this day fills a gap. The "Open the feeding sheet" button on Daily log status is gone; the Feeding tab sits beside it. Pond rows there use the pond tag.
- **Harvests and sales lists.** Both fit a 1366 px screen. Sales: date and receipt, buyer and batch, total and paid, balance and due date share columns; status badges stack. Harvests: the lot code is under the date, and the sale status heads the kg bar. The From and To dates wrap together.

### Added (daily record, DEC-88; branch `feature/daily-record`)
- **Daily record tab on Batch detail.** See everything logged on a batch for one day, or for one week of culture. The Day view shows the day's feedings, water-quality readings and other entries. The Week view is laid out like the paper logbook: one row per day of culture, one column per feeding, with totals, water quality, dead and remarks.
- **Weeks of culture.** Week 1 starts on the stocking day.
- **Batch page header.** Record operations and Record harvest stay as buttons; Trace report, Close batch, Reopen batch and Declare failure move into a "More" menu.
- **Batch indicators.** The seven figures sit in one strip instead of seven separate cards. Survival above 100% is tinted and says so in words.
- **Log calendar squares (DEC-89).** On the dashboard, Daily log status and the pond strips, the number in a square is the feedings entered; a circle in the corner is filled when water quality was entered and empty when it was not.
- **Needs attention.** Items are shown under their group heading (Act today, Catch up on entry, Admin and supply) with an icon and their detail line.
- **Sales paid in full by default (DEC-90).** A new sale, or a sale recorded with its harvest, starts as paid in full on the day by cash; untick it for credit. Choosing a buyer on a new harvest turns on recording the sale with it. Price by count is no longer offered unless a sale already uses it.
- **Pond activity (DEC-91).** Record operations has a new entry type for water exchange, aeration, pond cleaning or other work on the pond. It shows on the Daily record and in the logbook.
- **Pond preparation steps (DEC-92).** Draining, Black soil removal, Sun drying, Liming and Filling are one-tap suggestions above the preparation entry.
- **Fry counts (DEC-93).** A fry delivery takes the PL on the hatchery's papers beside the PL counted at the farm, and shows the difference. Only the farm's count is used in calculations. Needs a new database in a Codespace (delete the local Migrations folder).
- **Water quality tested on some days (DEC-94).** The farm profile says whether water quality is tested every day. When it is not, a day without a reading is no longer a gap in the calendars, Daily log status, Needs attention or Close Batch. The sample farm has it off.
- **Feeding sheet.** Back to one card per pond with a tile per feeding, as before the redesign: each feeding shows its lot, kilograms, time fed and notes in the open. The table version and its pond lot ("Feed lot for the next feeding", DEC-95) are withdrawn. Choosing Fed after a Not fed reason clears that reason.
- **Consistent terms.** One word per idea across screens and messages (glossary in `decisions.md`): feeding (not session), left to sell (not unsold), No sales yet as a harvest's sale status, Inventory (not the Stock page), Stock a batch (not Create batch), Final harvest (not Total), days of culture, buyer, supplement, Other (not Others), and one list of pond preparation steps (Sun drying, Black soil removal, Disinfection added). Report names and a few buttons are in sentence case; page titles match the menu.
- **Calmer screens: shared basics (DEC-96).** Text is at least 14 px everywhere on screen (tables 15 px), with roomier table rows and cards. Optional fields fold the same way everywhere: a "⋯" button in a table cell, "More details" in a form. The stocking wizard has a one-line step bar with numbered circles, its optional stocking fields under More details, and Back and Next in a footer that stays in view; Create is the Review step's button, not a step.
- **Dashboard (DEC-96).** Needs attention comes first and shows only the groups that have something (Act today, Catch up on entry, Admin and supply), each with a count; a group opens its list underneath, and the most urgent opens by itself. With nothing to show it is one line, "Nothing needs attention", which says what was checked (Catch up covers days before today; today is in Today's feeding). Low stock is one line. Then Farm at a glance: fixed-size tiles for active cycles (count, ponds, PL stocked, oldest day of culture), one per pond status that has ponds in it (in production, ready to stock, under preparation, post-harvest, available, under maintenance), today's feeding (the current feeding's ponds entered and the next feeding) and fry left to stock (today's deliveries included); each links to its page. Then the ponds table: each pond with its batch, its last 7 days (feedings number, water circle, dots), day of culture, ABW, FCR, survival ("check count" above 100%), last sample and water. The five-figure strip (active cycles, stocked batches and three farm averages) is gone: an average of ponds stocked weeks apart, or of their FCRs, describes no pond. The search and sort appear only on farms with more than six ponds. The three count cards (ponds with water alerts, high-mortality days, blank daily records) are gone too: Needs attention lists the same things with a way to act on each.
- **Logging forms (DEC-96, DEC-97).** Growth sampling leads with the ABW, typed as in the logbook; "Work it out from a sample" and "Estimated survival" fold under it, and the change since the last sample shows under the ABW. Water quality shows DO and salinity first, with the other readings under "Other readings" (open for pre-stocking readings). Mortality says what share of the population the count is, and folds symptoms and action taken (open with a disease). Chemical treatment details use the same fold. On a wide screen the page shows "This pond today" beside the form: feedings entered, water quality, mortality and the last growth sample, and the last few entries of the kind being recorded. The kinds of entry are tiles, as in the logging wizard. Needs a new database in a Codespace (delete the local Migrations folder).
- **Permits and licenses form (DEC-96).** The required fields come first: category, title, reference number and expiry date, with "No expiry date (perpetual)" under the expiry date. Issuing agency, issue date and notes or location fold under "More details", which opens by itself when a preset or the record fills one.
- **Pond name prefixes (DEC-96).** The prefixes are a plain list: name, short code, how many ponds use it and what the next pond will be called, with "Hidden when adding a pond" on inactive ones. Edit opens one row at a time (name, "Offer it when adding a pond"); arrows move a prefix up or down instead of typing an order number. "Add a prefix" opens one form with a preview of the first pond's name and code.
- **Day squares.** On farms that do not test water every day (DEC-94), a square has a water circle only on days water was tested; the empty ring on every other day is gone, and the legend says "Water tested" (and "Water not tested" only when a required reading is missing). On the dashboard the batch shows as "Batch B" under the pond (the full code on hover), and the column titles have a line under them.
- **Product codes (DEC-98).** An inventory item can have the farm's code, e.g. N314, and the code leads wherever the product is named: lot lists on the Feeding sheet and forms ("N314 · Uni-President Nu Ri — lot N314-261020 …"), saved feedings, inventory, stock alerts and reports. The sample farm's feeds have FM and N310 to N315. Needs a new database in a Codespace (delete the local Migrations folder).
- **Batch page.** The Log calendar's months fill the width two to a row, with larger days (the day of culture in the corner, the feeding bars at the bottom), and weeks with no culture day are left out. Days on farms that do not test water daily have no water bar. The figure strip wraps without a grey filler. On the dashboard the ponds table fills its card.
- **Fry deliveries list (DEC-93).** "PL received" reads "PL counted", and a "Vs. papers" column shows the farm's count against the hatchery's papers, e.g. "+3,000 (+1.0%)", or a dash when the papers' count was not entered.
- **Sample farm.** Covers the redesign: a water alert and a high-mortality morning on HP-01, two feedings not entered on EP-01, a Not fed "Molting" on CP-01, an expiring permit, typed-ABW growth samples (DEC-97), water exchanges every two days (DEC-91), a papers count on both deliveries (DEC-93) and product codes (DEC-98). Recreate the sample to see them.
- **Pond calendars.** On the dashboard and Daily log status each pond shows its batch ("Batch B") and its cycle (2026-09-SNA-01) again, and both have a Cycle filter (All cycles or one) for when several cycles run at once; search finds a cycle too. The dashboard's search, sort and the All batches / Alerts chips are back for every farm.
- **Record operations.** The title names the pond ("Record for CP-01 · …"); the empty "Pond:" label and "Feeding 1 feeding" are fixed. What is already logged on the day shows as small chips under "Today so far", with the day picker beside it, and the kinds of entry are equal tiles with an icon in two columns (DEC-96).
- **One set of day colours.** The dashboard squares, Daily log status, pond strips, the batch page's calendar and the Daily record's day strip now share the same colours: all fed light green, some light gold, nothing fed amber, today ringed. No calendar uses red for a blank day any more, and growth-sample dots are navy so they differ from the blue water circle.
- **Theme colours everywhere.** The batch page calendar, log calendar, trace report, pond strips, help and print pages no longer carry their own colours; they use the theme's variables, so the Neutral theme now covers them. New status tints in `theme.less`. A few shades move slightly to the theme's own (for example the calendar's grey labels are a little darker, which reads better).

### Changed (interface design; branch `design/theme-extension`, DEC-87)
- **Two themes.** My account > Appearance offers Farm (default) and Neutral. The choice is kept on this device.
- **Create a farm account.** The card is wider, with a large title and a one-line lead. Barangay is required where a barangay list exists (everywhere except Malungon). Optional fields say "(optional)" instead of carrying asterisks, and a show-password toggle replaces the confirm field. Each step puts the cursor in its first field, Enter moves to the next step, a finished step can be reopened, and a missing field says what to enter once you leave it.
- **Soft form style.** Sign-in and registration have roomier, rounder fields, a flat card and quiet secondary buttons.
- **Help text.** Clearer helper text and errors across the registration form; the farm code and username show an example in the field.
- **Dashboard.** The "Set up your farm" card lists only the open tasks, with "n of m done" and the finished ones folded away.
- **Backup banner.** One slim row with Dismiss (for this browser session); the System Administrator's details fold away.
- **Page width.** Feeding, Record operations, Farm standards and the other form pages start at the same left edge as the tab bar and list pages.
- **Detail lists.** Labels on Batch and Cycle detail take about 40% of the width instead of half. Sign out is no longer drawn in the error colour.
- **Feeding.** On today's sheet the current feeding is labelled and feedings still ahead are quieter. Nothing is marked overdue.
- **Farm standards.** Save is available only for a row you changed, which shows "Unsaved". A source shared by most rows is shown once under the table. Number fields have no spinner arrows.
- **Survival above 100%.** Batches, Cycle detail and Batch detail show a warning icon and text when survival is above 100%.
- **Sorting and tables.** The sort arrow in right-aligned column headings sits on the correct side; selects and checkboxes look the same in every browser.

### Changed (feedings per day, DEC-61; branch `feature/flexible-feeding`)
- **Numbered feedings.** Feeding is recorded as Feeding 1, 2, 3 … instead of AM and PM. Existing AM entries are Feeding 1 and PM entries Feeding 2.
- **Feeding schedule.** The farm profile has a feeding schedule: the usual feeding times, 1 to 8 a day (default 06:00, 10:00, 14:00, 18:00). The feeding sheet shows one slot per feeding with its usual time as a hint.
- **Log calendar and checks.** The batch calendar, Daily log status, Close Batch and the dashboard count each scheduled feeding plus water quality. Calendar cells show one bar per feeding.
- **Why a feeding was skipped.** A Not fed feeding offers quick-pick reasons (Molting, Rain / weather, Low DO, Treatment, Tray not cleared, Power outage) that fill the reason box; staff can still type their own.
- **Stock time.** A feeding's stock is drawn at its typed time, else its usual time, instead of 06:00 or 16:00.
- **Print and export.** The printable feeding log has one column per feeding. The feeding CSV export has a "Feeding" column and the stock ledger names the feeding.
- **Sample farm.** rkabubba-aqua's batches are fed four times a day; on the rainy day the afternoon feedings are Not fed. Its feeds are now the partner farm's: a fry mash powder (brand to confirm) and Uni-President Nu Ri N310 to N315 by day of culture, mixed half and half for the first two days of each new code.
- **Specification.** docs/Capstone-Planning.md describes numbered feedings and the farm's feeding schedule.

### Added (crates dispatched per sale, DEC-86; branch `feature/harvest-sales-redesign`)
- **Crates for this buyer.** The Sales form has a box per harvest for the crate numbers that went to the buyer (for example `1-10, 15`), with an "All free crates" button and a check against the kilos sold. The dispatch receipt then prints a crate tally of only those crates.
- **Crate tally grid.** The tally sheet and the dispatch receipt print crates as numbered boxes, ten to a row, with a total per row, like a paper tally card. On a split harvest each box shows its receipt's letter.
- **Buyer's tally sheet.** Each sale prints its own harvest tally sheet with only that buyer's crates, kilos, price and amount, from the dispatch receipt, the farm's tally sheet and the harvest page.
- **Blank tally sheet.** A printable empty tally sheet with numbered crate boxes, from the Harvests list and from Printable log sheets, to fill in by hand at the pond.
- **Rules.** Each crate of a harvest can be marked with the sale it was dispatched on. A sale accepts a list of crates, a crate can be on one sale only, voiding a sale frees its crates, and a harvest saved together with its sale puts every crate on it. Crates that do not add up to the kilos sold give a warning.
- **Where it went.** A saved harvest opens on a summary: a kg balance bar, each sale with its receipt, crates, kilos and amount, each not-sold entry and what is not yet accounted for. The farm's tally sheet prints the same table and shows the dispatch receipt beside each crate. With several sales, their price tables are on the dispatch receipts, not on the tally sheet.

### Changed (harvest and sales screens, DEC-85; branch `feature/harvest-sales-redesign`)
- **Three tabs.** Harvest and sales now shows Harvests, Sales and Setup. Size grades, Crate types and Price tables are under Setup, as a second row; their addresses are unchanged.
- **One price and payment block.** The sale on the harvest form and the Sales form use the same price-terms fields, working line, "price differs" warning and payment fields. On the Sales form, payment terms and due date are now in a Payment card below the lines.
- **Prints.** The harvest tally sheet and the dispatch receipt now share a letterhead and show the lot code in a box. Their tables are ruled with right-aligned figures; the crate tally has a subtotal per block and separate scale, crate and shrimp kg columns when a container was weighed; the receipt has a lot code column, prints "Buyer kg" only when recorded, shows transport as a grid, and has a Buyer copy / Farm copy switch. Both print on A4 with page numbers.
- **One customer on the tally sheet.** The top of the sheet names a customer only when there is exactly one: the single buyer the harvest was sold to, or, before any sale, the buyer chosen on the harvest. A harvest split between buyers has no customer line; "Where it went" lists them. The "Harvested for" label is gone.
- **Tab bar.** In every section a tab is now a place and the main action is a button at the right of the bar: Record harvest, Record sale, Stock a batch. Record operations stays a tab in Operations. Setup's lists show in the same style as the tabs with a count each. A page title that repeats the open tab is no longer shown twice. On a narrow screen the tabs stay on one row that scrolls sideways.
- **Reports and log sheets.** The six reports and the paper log sheets now use the same letterhead as the tally sheet and the dispatch receipt, one style of section and table headings, ruled tables on paper with the heading repeated on each page, and A4 pages with page numbers (wide log sheets on landscape). A printed list that is longer than the rows on screen now says how many rows were printed.
- **Report content.** Printing a report now prints every row, not only the rows on the screen page. The batch, size, buyer and sales tables have totals rows. The cycle report shows the margin in its summary and puts each batch's harvests and financial performance before its feed, growth and water-quality tables. The trace report carries the shared letterhead.
- **Harvests list.** One "Where it went" bar and a status (Unsold, Partly sold, Sold) replace the three kg columns. Status chips with counts, a "Not accounted for" chip, and Type, Buyer and date filters. Lot code, pond and the balance can be sorted.
- **Sales list.** Lot code and Due columns, Kg can be sorted, and Overdue is a chip beside the payment statuses.
- **Filters in use.** Both lists show each active filter as a tag that can be removed, with Clear all, so a filtered list no longer looks empty.
- **Setup pages.** Size grades, Crate types and Price tables no longer show a "back to Harvests" or "back to Sales" link; they are tabs now.
- **Tables.** Every table: scrolls inside its card when it is too wide, keeps its action buttons on one row in a column only as wide as they are, lines a sortable number column's title up with its figures, and right-aligns figures typed into it.
- **Review before a harvest-form sale.** Recording a harvest with its sale now shows "Check before saving" first, like the Sales form.

### Added (trace by lot code, DEC-84; branch `feature/lot-trace`)
- **Harvest and sales tabs.** Size grades, Crate types and Price tables are now tabs beside Harvests and Sales instead of buttons in the page headers.
- **Tally sheet button.** Every harvest row in Harvests and in the batch's Harvests tab has a labelled "Tally sheet" button (it was an unlabelled print icon on the batch), and the harvest page shows it first, as the main outline button.
- **Trace a lot code.** Reports has a "Trace a lot code" box: type the code from a crate, dispatch receipt or tally sheet to open the trace report for that one harvest. "Trace this lot" also opens it from the harvest page, the tally sheet and each dispatch receipt line, and the lot codes on the Harvests list and the batch's Harvests tab link to it.
- The lot sheet shows the batch's fry source, the feed up to the harvest day, the treatments up to the harvest, and only that harvest's sales, not-sold and not-accounted-for kg. A treatment whose withdrawal period had not ended by the harvest date is marked "not over at harvest", with a warning above the sheet. The batch trace report is unchanged.
- The lot sheet opens with the lot code, a fry-source-to-buyer chain and four summary tiles (harvested kg, where it went, fry source and SFSC, withdrawal status), so a recall question is answered before the detail. A treatment still withdrawing at harvest is a red tile and a red row, and both print. Section headings on all trace sheets are ruled and do not print alone at the foot of a page.
- **Trace sheet redesign.** The six sections are now four numbered parts: Origin (fry source and stocking as labelled facts), Grow-out (feed and treatments), Harvest (each harvest with its grades as chips) and Where it went (a bar of sold, not sold and not-accounted-for kg, then sales grouped by buyer). Lot, supplier, dose and transport details sit in a muted second line instead of extra columns; feed has a total; a lot sheet's treatments show "Ended" or "Not over" at harvest. Missing items read "Not recorded" in amber. Applies to the batch sheet too.
- **Trace sheet print layout.** Prints on A4 with a footer naming the farm and the lot (or batch) and "Page n of N", in compact 9.5 pt type. The four summary tiles print in one row, the origin facts in three columns, table headings repeat on each new page, and colours (withdrawal, missing items, the where-it-went bar) print. No blank page after the sheet. A sign-off block prints at the end: prepared by, checked by and date, or for a buyer copy, released by, date and received by.
- **Trace sheet, minimal layout.** The sheet is now set like a document: a header with the lot (or batch) code, its harvest, pond, batch and cycle; one sentence on the withdrawal status; four key figures without boxes; then 01 Origin, 02 Grow-out, 03 Harvest and 04 Where it went, using labelled lists and tables with hairlines only and right-aligned numbers. Where it went accounts for the kilos (harvested − sold − not sold = not accounted for) before the sales by buyer. Colour is used only for status: red for withdrawal not over, amber for missing records and unaccounted kg. Wide tables scroll on a phone. Replaces the tiles, chain, chips and bar.
- **Trace sheet tables.** Tables have a tinted header band, more room in each row and fixed column widths. The product or receipt is the first line in bold, with lot and supplier, then quantity, dose and prescription, on their own grey lines; date ranges are stacked ("to …"). Each buyer's group shows its receipt count and kg, and the buyer's kg shows the difference from the farm's kg (amber when lower).
- **Crate tally as a table.** On the harvest form the crates are now rows: crate no., crate type, grade, kg, crate weight and shrimp kg (when a crate type has an empty weight), and a running total, with the crate count and total kg in the footer, and the count and kg per grade when crates are graded. Each crate's type can be changed in its row. Enter after a weight goes to the next crate, or adds one of the same type and grade after the last; it no longer submits the form. Long tallies scroll with the header and total kept in view.

### Added (harvest tally sheet, DEC-80 to DEC-83; branch `feature/harvest-tally`)
- **Harvest lot code.** Every harvest gets a lot code when saved, e.g. `26-0-24-03-07-02`: year, area (0 General Santos, 1 Sarangani), barangay or municipality, farm, pond, and the pond's harvest number for the year. It never changes, appears on the harvest, receipt, tally sheet and trace report, and can be searched in Harvests and Sales. Farm profile shows the farm's part of the code, or what to fix in the address first.
- **Pricing by count and by price table.** A sale line can be priced "Base count" (a base price at a count, plus an amount for each piece per kg fewer) or "From a price table" (the row covering the shrimp's count). Sales › Price tables holds the farm's or a buyer's prices by count range. The count comes from the grade (50/60 → 55) or the harvest ABW (12.08 g → 83), and the line keeps a copy of the row and price used.
- **Grade each crate.** In the crate tally, each crate can carry its size grade; the size grading then adds up the crates.
- **Printable tally sheet.** Harvest › Tally sheet prints the harvest like the paper form, with crates, total kilos, the sale's price and amount, and signature lines.
- **Buyer on the harvest (optional).** A harvest can record its buyer ("Name of Customer") and whose scale was used. Choosing a buyer suggests their usual crate type, scale, payment terms and base-ABW terms, learned from their last harvest and sale.
- **Tally sheet entry.** On a new harvest with a buyer, turn on "Record the sale … now" to enter the price and payment on the same form. One save records the harvest and its sale together and opens the dispatch receipt. Split or partly kept harvests still use the separate screens.
- **Sell this harvest.** A saved harvest's button opens a sale with its unsold grades, its buyer and that buyer's terms.
- **Crate tally on the harvest (optional).** Enter each crate's weight, or "Add 16 crates of 30 kg", as on the paper Harvest Tally Sheet. The total kg and box count then come from the crates. Farms that weigh only a total enter it as before.
- **Crate types.** "Crate" is the standard word; a crate with no type is just "Crate". Harvests › Crate types lets the Owner name the crates the farm uses (banyera, tub, box) with their usual kg, an optional empty weight, and a default. The crate tally's quick add starts on the default ("Add 16 × Banyera, 30 kg each"). A crate type with an empty weight is weighed with the crate and the weight is subtracted. Saved tallies keep the type's name and empty weight even if it changes later. Suggested names: kind, capacity, then the owner when the crates are a buyer's ("Tub 25 kg – Mindanao Processing").
- **ABW sample on the harvest (optional).** Enter the sample weight in grams and the pieces counted; the ABW is worked out (5,002 g ÷ 414 = 12.08 g).
- **Base-ABW pricing on a sale line.** Choose "Base ABW price" and enter the buyer's base price, the base ABW and the amount per gram above it (₱210 at 10 g + ₱5/g → ₱220.40 at 12.08 g). The shrimp ABW defaults to the harvest's sample, the terms are prefilled from the buyer's last base-ABW sale, and the dispatch receipt shows them. A different agreed price is saved with a warning. "Fixed price" works as before.
- The `rkabubba-aqua` sample has two crate types ("Banyera 20 kg", the default; "Tub 25 kg – Mindanao Processing", lent by the processor and weighed with the tub), its harvests have banyera crate tallies and ABW samples, and the local processor's 60/70 sales use base-ABW pricing (₱300 at 12 g + ₱10/g).
- The `rkabubba-aqua` market buyer has a price table by count, used for the 50/60 sales (55 pcs/kg → ₱380).
- Data model change: drop the development database and let the Codespace generate a new Initial migration.

### Added (barangay dropdown)
- The farm address (registration and Farm profile) now has a Barangay dropdown that follows the chosen city or municipality: General Santos City (26), Alabel (14), Glan (31), Kiamba (19), Maasim (16), Maitum (19) and Malapatan (12). It is saved in the farm's address line 2, so no database change. Malungon's list is not included yet, so its barangay is typed in. An older value outside the list is kept. Source: Wikipedia lists, not yet checked against the PSA/PSGC.

### Changed (development data)
- The Simple sample (`FPMS_Simple`, farm `rkabubba-aqua`) is now the development database: the Codespace starts it by default (`SEED_SAMPLE_DATA=0` for the clean `FPMS`), and the Development environment seeds it. The older "Test farms (Development)" data (`pilot-farm`, `test-farm-b`) is removed from the app, along with `Seed:DevelopmentData`, the migrator's `--dev-data` and the sign-in buttons for those farms; the backend tests keep it as a test-only fixture (`test/Capstone.Tests/TestData`). The API smoke test (which needed those farms) is removed.

### Removed (hosting files)
- The root and Web.Host `Dockerfile`s, `.dockerignore`, `render.yaml`, `deploy/render/` and `docs/render.md` (Render hosting). The Codespace only needs `.devcontainer/` and `aspnet-core/docker/sqlserver/` (SQL Server in Docker), which stay.

### Added (sample: a delivery to stock)
- The `rkabubba-aqua` sample now has a received, unstocked fry delivery from RDEX (303,000 PL, dated the seed day) and two Prepared ponds, EP-02 and HP-02, so "Stock a batch" can be tried from the app.

### Changed (batch log calendar)
- Batch page › Log calendar is now a month calendar (Monday first) instead of a strip of small squares. Each day shows its date and day of culture, three small bars for AM feeding, PM feeding and water quality (in, not fed or missing), dots for mortality, growth samples and chemicals, and a green, amber or red background for all, some or none of the three daily records. Today is outlined. Above the months: counts of fully, partly and not logged days and a bar of the share. Clicking a day still opens its log; the tooltip and screen-reader label give the date, day of culture and what is missing.

### Added (SFSC warnings, DEC-79)
- A fry delivery without a Shrimp Fry Source Certificate (SFSC) number is now flagged, never blocked: a warning when it is stocked, a warning on a sale of shrimp from its batches (confiscation risk under BFAR FAO 225-1), an item in Close Batch, and "Not recorded: required by BFAR FAO 225-1" on the trace report. `CloseCheckDto.SfscMissing`, `TraceFrySourceDto.SfscMissing`; test in `SimpleSampleData_Tests`. In the sample, the September delivery has no SFSC yet. Screens, the dispatch receipt and the delivery CSV now use the full name, "Shrimp Fry Source Certificate no.", instead of "SFSC".

### Changed (one sample database on this branch)
- Only the `rkabubba-aqua` sample farm (`FPMS_Simple`) is kept; the larger `gensan-semi` sample (`FPMS_Sample`, `SampleDataBuilder`, `SampleData_Tests`) and the `Seed:SampleData` setting are removed. `SEED_SAMPLE_DATA=1` (or `simple`) now starts `FPMS_Simple`.
- The sample's hatcheries are the three BFAR-accredited P. vannamei hatcheries of Region XII, from the BFAR list as of 30 Nov 2025, with their accreditation numbers and expiry dates: Gensan Shrimp Hatchery (Charoen Pokphand Foods Philippines Corporation, Maasim) and Sto. Niño Aquaculture Corporation (Malapatan), both valid to 17 Oct 2028, and RDEX Food International Philippines, Inc. (Bawing, General Santos), valid to 15 Aug 2027. The February cycle uses CP fry (₱0.36 per piece), the September cycle Sto. Niño fry (₱0.33), as quoted in the farm interviews; both come by truck. The farm also has its permits on file, all current: BFAR registration and GAqP farm certification, Mayor's permit, barangay clearance, ECC and BIR registration.

### Added (simple sample database)
- `SEED_SAMPLE_DATA=simple` seeds a separate `FPMS_Simple` database with the small `rkabubba-aqua` farm: two Owners (Abi Rkabubba, Sam Amsedel), one Technician (Kim Onacsus), three intensive ponds (one earthen, one concrete, one HDPE-lined) one closed 75-day cycle (stocked 2 Feb 2026, harvested 18 Apr 2026) and one running cycle stocked 14 Sep 2026, logged to the day before seeding, harvest planned 28 Nov 2026. See `docs/dev-accounts.md`. New setting `Seed:SimpleSampleData`; test `SimpleSampleData_Tests`.

### Changed (farm address dropdowns)
- Register and Farm profile: Province and City / Municipality are dropdowns limited to the coverage area, General Santos City (listed under South Cotabato) and the seven municipalities of Sarangani. Choosing a province narrows the city list (General Santos is picked automatically) and an empty postal code is filled from the city. An older value outside the list still shows and can be kept. The street, purok and barangay stay typed. The list is in `angular/src/shared/fpms/coverage-area.ts`; the server does not enforce it.

### Changed (sample database for the table and list pages; seed checked by tests)
- The `gensan-semi` sample farm (`FPMS_Sample`, `SEED_SAMPLE_DATA=1`) is rebuilt to fit this branch: 28 ponds named by construction type (EP, CP, HP) with every pond status, two archived ponds, preparation rounds that were edited, reopened and abandoned, seven cycles with the app's own cycle codes, 43 batches, and enough harvests, sales and lots to page. It adds a farm code change (`tambler-shrimp` to `gensan-semi`), three hatcheries, five buyers and a set of permits with current, expiring, expired and renewed records. See `docs/dev-accounts.md`.
- Dates are counted back from the seed date, so the running batches end yesterday. Drop `FPMS_Sample` to get the new data in an existing Codespace.
- New tests in `SampleData_Tests` seed the sample farm and check the pond statuses, the list sizes, the code formats and that seeding twice adds nothing.

### Added (pond rules, preparation actions and the pond page; not built or run yet)
- Pond fields lock once a pond has been in production. While a batch is open, the area, the depths and the farming system cannot change. Once any batch exists, the purpose cannot change. The construction type is fixed from the moment the pond is created, because the pond's name and code depend on it (a wrong entry means adding a new pond). After the batches have closed, area and depth can still be corrected, but a change note is required and goes in the pond history; earlier batches keep the area they were stocked with. The pond detail now reports `LockedFields` (field and reason) and `SizeChangeNeedsNote`, and the page shows a lock and the reason beside each locked field.
- Ponds can be archived and restored (Ponds manage permission). An archived pond keeps its batches, history, number and code, but leaves the pond list, the dashboard and every choice list, and cannot be edited, prepared or stocked until restored. Only a pond with no open batch and no preparation round in progress can be archived. The ponds page has a "Show archived ponds" checkbox. New endpoints `Pond.Archive` and `Pond.Restore`; `Pond.GetAll` takes `includeArchived`. The data model gains `Pond.IsArchived`: reset the database as the README describes.
- Harvests list: fixed the table header, which had two extra columns ("Total kg" and "Boxes" twice) and put the wrong title over ABW, size grades and the sold, not sold and unaccounted figures. The cycle now sits under the pond and batch, size grades show as small chips, zero and missing values show as a dash, unaccounted weight is marked with a warning icon, and a footer row totals the rows shown.
- Farm profile: the Ponds tab opens with summary tiles (ponds, total pond area, ponds in production, share of the farm area with a bar), depth is split into average and maximum columns, and a footer row totals the pond area. Users who cannot edit the profile now see a read-only summary instead of disabled form fields.
- Tables: shared styles for totals rows, dash placeholders and chips.
- List filters: a filter with more than 5 options (including All) is now a dropdown showing each option with its count and a "Clear filter" link, instead of a row of chips that grows with every status and number. Filters with up to 5 options stay as chips. This is the shared list toolbar, so it applies to every list page. Counts show thousands separators.
- Ponds page: archived ponds show in All ponds after the active ones, dimmed with an Archived badge, and Archived is a filter option with its own count (no separate checkbox). Pond cards show 24 at a time with a "Show more" button.
- Sortable column headers: the sort arrows are drawn with CSS shapes instead of an icon font glyph, which showed as an empty box with an x when the glyph did not load. The current direction is drawn solid and the other faint.
- Permits and licenses: the Add, Edit, Renew and View windows now use the same dialog as the rest of the app (the old Bootstrap-modal markup clashed with the shared dialog styles and left the window mis-sized and unscrollable). Escape closes the open window, focus moves to the first field and returns to the button afterwards, and clicking outside the form no longer discards it; Cancel, X and Escape ask first when something was typed. Add no longer pre-selects a category and title (you choose them, and the title list waits for a category). Renew carries over the reference number with a hint and suggests the next expiry date from the previous permit's validity. The document title in the table opens the record.
- Farm profile: the farm code is now shown under Farm details (read-only, with a note that it is the sign-in code and appears on exports). It stays fixed on purpose; changing it would break every user's sign-in and the codes on old exports.
- Farm code (DEC-78): the Farm Owner can change it from Farm profile › Change code, with a warning, a live check that the code is free, and the new code typed twice. It can change once in 30 days. The old code stays reserved for every farm, and on the sign-in page it shows the new code and fills it in. People signed in stay signed in. New table `FpmsFarmCodeChanges`, endpoints `FarmProfile.ChangeFarmCode` and `FarmProfile.GetFarmCodeAvailability`, and tests in `FarmCode_Tests` (not built or run yet).
- The create-pond form now warns that the construction type cannot be changed afterwards.
- Pond preparation: a Prepared pond can be reopened (back to Under preparation) and an unused round can be abandoned; both need the Ponds manage permission and a reason, and are logged in the pond history as "Preparation change". A preparation entry can be edited or removed (reason required) until the pond is marked Prepared. The pond detail shows how many days ago the pond was marked Prepared, with a warning after 30 days (`PondPreparationRound.StaleAfterDays`, fixed in code).
- New endpoints `Pond.ReopenPreparation`, `Pond.AbandonPreparation`, `Pond.EditPreparationEntry` and `Pond.VoidPreparationEntry`.
- Pond page: summary tiles and Overview, Details, Batches and History tabs (the tab is kept in the address). Details are read-only until Edit is pressed. History can be filtered by type. The purpose is now a choice (it was fixed text) until a batch exists.
- Creating a pond without a prefix when that construction type's default prefix (Earthen, Concrete or HDPE-lined pond) is inactive now says so and what to do.
- New tests in `PondRules_Tests`.

### Changed (navigation; not built or run yet)
- The failure report uses the pond area each batch was stocked with, not the pond's current area.
- The Back button on a record opened from the dashboard goes to that record's own list instead of the dashboard. The batch page's Back goes to the batch list (it went to the cycle page). From any other page it still returns to where you came from.
- The sidebar highlight follows the page you end up on, including redirects such as /app to the dashboard, is lit as soon as the destination is known, and goes back to the current page when a move is cancelled (for example the unsaved-changes prompt). It is repainted explicitly because the app runs without zone.js.
- The "Record operations" button is removed from the Ponds and Batches lists (it opened the wizard with nothing chosen). It stays on a batch page and in the Operations section; the pond cards still open the wizard for a pond and day.

### Fixed (build; found in GitHub Actions)
- Creating a pond without a prefix failed with "no such entity" when its default prefix was created on the spot; the new prefix is now used directly. The AC-04 test expected a pond without a prefix to be rejected, which is no longer true (the construction type names it); it now checks an unknown prefix instead.

### Added (suggested farm code and usernames, DEC-75; built and 245 tests passed in GitHub Actions; screens not checked by hand)
- Register: the farm name now comes before the farm code, and the farm code is filled in from it (`GENSAN-SEMI`, then `GENSAN-SEMI-2` when taken). The Owner username is filled in from the first initial and surname (`jdelacruz`). Both can be changed before saving; once changed, they are not replaced again.
- Farm › Users: a new account's username is filled in the same way, with `2`, `3` and so on when the name is taken in this farm.
- New endpoints `Account.GetRegistrationSuggestions` and `FarmUser.GetSuggestedUserName`; the rules live in `AccountNameGenerator`.
- A GitHub Actions build (`.github/workflows/build.yml`) runs on every push: API build and tests, the Initial migration, and the Angular build.
- The farm code index (`AbpTenants.TenancyName`) and the username index per farm (`AbpUsers` TenantId + NormalizedUserName) are now unique. Two saves of the same value cannot both succeed; the second gets a message to choose another.

### Changed (home page, sign-in redirect and routes; not built or run yet)
- The home page is one minimal screen: the Farm.Shrimp.io wordmark and Sign in at the top; a centred "Feed. Log. Harvest." headline with one line, Create a farm account and Sign in buttons; and a small footer. The records diagram, the facts strip, the feature cards, the "Built for wet hands" band and the closing section are removed for now (see commit bd251ae to bring them back).
- The home page is now at "/" (the old /welcome address still works) and is for visitors only: it offers Sign in and Create a farm account. A signed-in user who opens "/" goes straight to their start page (Dashboard, or Farms for the System Administrator). On small phones the top bar keeps only Sign in.
- After signing in from the home page (or from /account), the app used to go back to the welcome page. It now reopens the requested page only when it is inside the app (a bookmark or shared link), and otherwise opens /app, which sends the System Administrator to Farms and farm users to the Dashboard. Registering a farm and the forced password change use the same rule.
- Sign-in, register and change-password pages no longer lose their top on short windows (a laptop, or the taller register form): the page grows and scrolls instead of being fixed to the window height, and is still centred when it fits. The logo is a little smaller and the card padding a little tighter; fields and buttons keep their touch sizes.
- Signing out goes straight to the sign-in page, so handing over a shared tablet takes one step.
- A signed-in user who opens the sign-in or register page goes straight into the app.
- Unknown addresses, including /app pages that do not exist, go to the home page (or into the app when signed in) instead of a blank screen.
- A user with no permission for their usual start page goes to My account instead of being redirected in a loop.
- The logo on the sign-in pages opens the home page without reloading the site; "What is FPMS?" now reads "What is Farm.Shrimp.io?".

### Changed (branding: Farm.Shrimp.io; not built or run yet)
- The app is named Farm.Shrimp.io (tagline: Farm Production Management System). Browser tabs read "Page name · Farm.Shrimp.io", or just "Farm.Shrimp.io" when a page has no title. Footers, the welcome page and desktop notifications use the new name.
- The four-ponds drawing is replaced by the logo: the shrimp mark and the name in the sidebar and on the welcome page, the full Farm.Shrimp.io wordmark on the sign-in and register pages (light backgrounds only). One shared `fpms-logo` component replaces three copies of the drawing, and `shared/fpms/brand.ts` holds the name.
- Tab icon, tablet home-screen icon and notification icon added (they were missing). Images are in `angular/src/assets/img/brand/` and are PNG exports of the final logo; the SVG source is kept outside the repo to save space.
- The interface colours follow the CFLRS logo: sidebar indigo #213260, buttons and links mid blue #1b6697 (hover #063e6a), hover and selected backgrounds aqua mist #def4f4. Text and button contrast stays above 4.5 : 1. Status colours (success green, warning gold, error red) are unchanged, and the logo's green is used in the logo only.
- The glow colour for marks on dark backgrounds now matches the logo orange (#ff921e).
- Not renamed: the ABP localization source `Capstone` (`AppConsts.ts`), which the server also uses.

### Added (batch log calendar, DEC-69; not built or run on a machine with .NET yet)
- Batch detail shows a Log calendar: one square per day from stocking to the end of culture, amber when nothing is logged, green for 1 to 3 of AM, PM and water, with dots for mortality, growth sampling and chemical entries. New endpoint `Batch.GetLogCalendar`.
- Close Batch is unchanged: it still only warns about blank days (DEC-69).

### Added (step F, reports and operations; browser check still open)
- Server-side paging on every long list (25 per page by default, 100 at most; a larger request is refused) with sortable columns, and totals for all matching rows (AC-27). Master lists stay unpaged.
- Six named reports: Production Cycle Performance, Batch Harvest and Survival, Sales by Buyer and Period (new), Water Quality Exceptions, Feed and Additives Usage, and Batch Failure Report. Date ranges are limited to 24 months, except for one batch or cycle. Operational history tab removed.
- CSV export of lists and reports (Owner only, audit-logged, formula-injection guard, UTF-8 with byte-order mark, dates in farm time).
- System health page for the System Administrator: version, database size, free disk, last backup of each job, certificate expiry, server errors and the backup history. Critical alerts show as a banner for the System Administrator and the Owners (AC-26).
- Backup scripts: daily full backup, 30-minute log backup, weekly integrity check, weekly encrypted off-site copy, retention (14 days, Sundays for 12 weeks, monthly for 5 years), restore with the log chain and a point-in-time option, timed restore test, certificate renewal, and Windows and cron schedules. Every run is recorded in `FpmsBackupRuns`.
- `docs/runbook.md` for the farm server: installation, schedule, health alerts, restore, certificate renewal, account recovery and release and rollback.
- Migration `Fpms_StepF_BackupRuns` adds the backup table and sets the database to the FULL recovery model.

### Deviations from the plan (step F)
- Master lists (ponds, buyers, hatcheries, items) are not paged.
- Sales and fry-delivery lists are paged in memory after filtering, because payment status and Overdue are computed.
- Health alerts are computed live when the page or banner is read, instead of by a 15-minute worker. The only worker is the daily audit-log purge.
- The backup scripts are not run on the farm PC yet; the restore test has not been run against a real farm backup.

### Changed (code, step E: harvest and sales)
- Harvests are Partial or Total. Saving the Total harvest marks the batch Harvested; changing it back to Partial reverts the batch. Optional final count and dead-at-harvest count (DEC-55).
- Harvest weight is split into grade lines linked to the farm's size grades, including "Ungraded / mixed". Kg that are not sold are recorded as home use, given away, spoiled or other (DEC-67). The harvest form keeps a draft.
- One sale can sell grade lines from several harvests. The buyer's accepted kg sets the amount; a large weight difference warns (DEC-67).
- Sales get a dispatch receipt number (DR-yyyy-nnnn), an optional due date with an Overdue badge and filter, transport details and the farm's BFAR registration number on the printed receipt (DEC-55, DEC-67).
- Payments are separate rows; the Owner can remove a payment or void a sale with a reason.
- Close Batch shows harvested kg not yet sold or recorded as not sold.
- Batch finance shows revenue (on buyer kg), inventory use and the batch's share of the delivery cost, including PL not stocked (DEC-68).
- Removed: income and expense records, the Transactions page, the Income and Expense report and the Mark harvested button. Old finance rows are kept in `FpmsTransactions_Archived` and `FpmsTransactionCategories_Archived`.
- Migration `Fpms_StepE_HarvestSales` converts existing harvests (Final → Total; Emergency → Total if the batch failed, else Partial), links grade and sale lines to size grades, turns amounts paid into payment rows and keeps existing sale references as receipt numbers.

### Changed (spec v2.6, planning only; no code yet)
- **Specification v2.6** after a production business logic review (26 Oct 2026): decisions DEC-63 to DEC-68 added; DEC-56 to DEC-59 and DEC-62 accepted, DEC-60 rejected, DEC-61 waiting on the partner farm.
- Stocking is checked against the delivery's received date (window default 1 day †), never today, so late entry still works; Finish stocking records PL not stocked so every delivery adds up (DEC-63).
- The Owner can reopen a closed batch or cycle with a reason; a cycle closes as Completed or Failed (DEC-64).
- Farming systems are extensive, semi-intensive and intensive; construction types are earthen, concrete and HDPE-lined; density bands come from PNS/BAFS 197:2025 per construction type and warn, never block (DEC-65).
- Logs can't be dated before stocking; histories always show when an entry was recorded (DEC-66).
- Water-quality defaults follow PNS/BAFS 197:2025; Owners can adjust ranges, bands and thresholds in Farm Standards (DEC-56, DEC-58).
- Treatment records gain dosage and withdrawal days with a safe-harvest warning (DEC-57; the banned-substance list was dropped); deliveries gain the PL health certificate and batches a dead-at-stocking count (DEC-59).
- Harvest and sales: an "Ungraded / mixed" grade, buyer's accepted kg, not-sold entries and sale due dates (DEC-67).
- Inventory pack sizes, earliest-expiring lot pre-selected, delivery cost shared including PL not stocked (DEC-68).

### Changed (spec v2.5, planning only; no code yet)
- **Specification v2.5** and decisions DEC-49 to DEC-55 (accepted) and DEC-56 to DEC-62 (proposed), after a review against PNS/BAFS 197:2025, 135:2025, 338:2022, 48:2022, the BAFS explanatory manual and the BFAR Shrimp Farmers' Manual.
- Out-of-range readings and other entry checks warn on screen and in dashboard summaries and reports; notifications only for permit expiry and system alerts (DEC-49).
- Feeding sessions can be marked Not fed; a Daily log status view shows blank days; Close Batch lists them; late entry has no cutoff (DEC-50).
- Logs dated after the Total harvest are rejected (DEC-51).
- Batches keep the pond's farming system, construction and density judgment from stocking; density bands become reference data (DEC-52).
- Growth sampling can record estimated survival, used for biomass (DEC-53).
- One farm-wide feeding sheet grouped by pond (DEC-54, provisional).
- Step E adds sale transport details, dead-at-harvest count and the BFAR number on the dispatch receipt (DEC-55).

### Added
- **Planning specification** [docs/Capstone-Planning.md](docs/Capstone-Planning.md) v2.4. It covers the PRD, TRD, app flow, UI/UX brief, backend schema in third normal form with a validation and integrity catalog, a reliability, scalability and maintainability plan, the implementation plan, decisions DEC-01 to DEC-45, manuscript alignment notes, and a terminology map. It gives the build an agreed, traceable scope before any code is written.
- **Repository guide files:** README.md, roadmap.md, architecture.md, changelog.md, decisions.md.
- **Gap analysis** (docs/gap-analysis.md): every AC and DEC marked Done, Change, or New against the current code, 14 data conversions, and the migration order A–G.

### Changed (migration step D, operations; DEC-48)
- **Operations menu.** Feeding (AM/PM), Record operations, Logbooks and printable sheets moved to their own menu. Record operations asks for the production cycle, then the pond; your last choice is remembered.
- **Feeding is AM and PM.** One page shows every pond of a cycle for a day: tick AM or PM, enter kilograms and the feed lot (add another lot if a session used two). Saving a session again corrects it, and the stock is corrected with it.
- **Chemical and supplement application** replaces "Treatment / health intervention": one or more product lots, quantities and a reason.
- **Mortality causes** are Disease (with the disease name), Water quality, or Others (with a description).
- **Owners void mistaken entries with a reason**: logs and feeding sessions disappear from records and indicators, and their products go back to stock. Technicians correct their own entries.
- **Unsaved forms survive a dropped connection.** Log, feeding and preparation forms keep a draft on the tablet for the signed-in user only, for up to 24 hours.
- **Water-quality alerts** come once per pond per day and list every out-of-range reading with Low or High.
- **Stock lots show their unit cost**, and the lot ledger shows where each movement came from (for example "PM feeding, 2026-10-22"). The average cost column was removed.
- Existing data was converted: feeding rounds became AM/PM sessions with the same feed totals, treatments became applications, mortality causes were mapped, and lot costs were taken from their receipts. The old detail tables are kept as archives.

### Changed (migration step C, production model; DEC-47)
- **Fry deliveries** (Resources → Fry deliveries): the Owner records each delivery (hatchery batch number, date, PL age, PL received, cost); the Owner or a Technician updates its status (Ordered, In transit, Received, Rejected) with a note, and every change is kept with who made it.
- **Pond preparation is on the pond.** Add dated entries describing the work; the pond shows Under preparation, then Prepared after Mark Prepared.
- **Create Batch (Stocking)** replaces "new cycle → plan batch → stock batch". One stepper picks a Received delivery, allocates PL to Prepared ponds, records stocking details (transport mode, time processed, acclimation, survival estimate) and pre-stocking water quality, shows a review, then creates the cycle and its batches together. More batches can be added from the cycle while PL is left. Codes are generated: cycle "2026-10-SBH-01", batches "…-A", "…-B".
- **No Planned cycles or batches.** Failure is declared per batch; a cycle is Active or Closed.
- **Stocking no longer shows a permit reminder** (the dashboard still does).
- Existing data was converted: each cycle got its delivery, Planned batches were voided with their preparation moved to the pond, and existing codes were kept.

### Changed (migration step B, reference and setup data; DEC-46)
- **Pond names follow a pattern.** A new pond is a name prefix plus a number ("Grow-out Pond 3") and gets a code made once from the prefix's short code ("GP-03"); nobody types the pond ID any more. Owners manage the prefixes under Ponds → Name prefixes. Existing ponds keep their codes; their old free-text names are kept in the notes.
- **Farming system is set for the whole farm** in Farm Profile → Settings; a pond can still set its own.
- **Hatcheries** have a short code (used later in cycle codes) and a certificate history: a renewal adds a certificate and the old one stays. The existing certificate number and expiry became the first entry.
- **Buyers** are an Individual or a Company. For an individual, the Owner confirms the buyer was told their details are kept for sales records (Data Privacy Act).
- **Size grades** are a farm list (30/40 to 100/120 to start) under Harvests → Size grades.
- **Dates and times** show as "Oct 22, 2026 2:30 PM" by default; the Owner can switch to day first and 24-hour time.
- **"Compliance documents" is now "Permits and licenses"**, with the spec's category names (Business and Local Permits, Fisheries (BFAR), Environmental (DENR), Tax (BIR), Water Rights (NWRB), Land / Lease, Health and Safety, Other).
- **Out-of-range water-quality warnings include a recommendation** (draft texts for the adviser to review; the System Administrator can edit them).

### Changed (migration step A, foundations; built and tested; manual checks skipped for now)
- **Sessions end sooner and safely (DEC-37).** Sign-in tokens last 4 hours instead of 10. Every request checks the account's security stamp, so a deactivated account or a changed password ends all sessions within a minute. Changing your own password on My account now signs you out.
- **Swagger only in Development.** The API's start page opens Swagger in Development and `/health` elsewhere; the demo notification endpoint is removed.
- **Data-change history is narrowed (DEC-43)** to farm profile, hatcheries, feed and additive items and lots, ponds, cycles, batches, harvests, sales and permits. High-volume records (logs, feeding, measurements) no longer add entries to the activity log's change history; they keep their own recorder and void fields.
- **Read-committed snapshot** is turned on by a migration (DEC-38), so reports no longer wait on writers.
- **Log files** keep 30 × 10 MB instead of 10.
- **Background-worker scaffold** for per-farm scheduled checks (no jobs yet) and an API `.editorconfig`.

### Changed (spec v2.4, DEC-45)
- The spec now follows the existing code for permission names (`Farm.*` / `System.*`), enum storage (integers with explicit fixed values), notifications (existing farm notification tables with grouping), password policy (upper, lower, digit), and lockout (15 minutes).

### Changed
- **Specification restarted (v2.3, now v2.4) for the existing Capstone codebase.** It supersedes fpms.md v1.2–v1.5 and the D-01 to D-39 decision log (mapping in spec Appendix C). The code keeps its `Capstone.*` names. Behavior that changes from the current build:
  - **Pond preparation** is recorded on the pond, and only Prepared ponds can be stocked.
  - **Create Batch (Stocking)** is a stepper that starts the cycle from one fry delivery. Transport mode and time processed are recorded per batch.
  - **Lifecycle:** batch Stocked → Harvested or Failed → Closed; cycle Active → Closed.
  - **Daily logs:** feeding is AM/PM sessions (one or more lots per session); "Intervention" became Chemical and Supplement Application; mortality causes are Disease, Water quality and Others.
  - **Permits** are reference records named "Permits and Licenses".
  - **Sales** are per harvest grade, with individual payments and a dispatch receipt.

### Fixed
- Nothing yet under spec v2.4.

### Removed (compared with the current build)
- The planned 15-minute idle logout (DEC-37 amended 22 Oct 2026); staff use "Switch user" to hand over a tablet.
- The financial transaction ledger.
- Production protocols and "Today's tasks".
- Post-production management logging.
- The permit reminder inside batch creation (it now appears on the dashboard only).
- Moving-average stock cost (cost now comes from each lot's receipt price).

## Update rules
- Add an entry whenever user-visible behavior changes.
- Describe what changed and why it matters.
- Link to the relevant issue or pull request when available.
- Move Unreleased entries into a version section at release time (`## 0.1.0 - <date>` at the end of Milestone 2, then one version per milestone).
- Use Git history for version recovery; use this file for a readable summary.
