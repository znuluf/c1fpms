# Technical Decisions

Decision IDs match Appendix A of [docs/Capstone-Planning.md](docs/Capstone-Planning.md) (v2.9). Do not reverse an Accepted decision without adding a new decision that supersedes it, and update the spec at the same time.

All decisions below were accepted on 2026-10-22 by the capstone development team. The full write-ups cover choices about architecture, database, authentication, hosting, APIs, libraries and security; the rest are summarized in the index.

## Index

| ID | Decision | Status |
| :---- | :---- | :---- |
| DEC-148 | New Record sale amounts use total harvested kg; preserve buyer-weight history | Accepted (2026-11-29) |
| DEC-149 | Ponds are grow-out only and use maximum depth | Accepted (2026-11-29) |
| DEC-150 | Water-quality alerts stay active until a matching reading resolves them | Accepted (2026-11-30); alerts end when the batch leaves the pond (DEC-254) |
| DEC-151 | One theme: the shrimp.io palette; no dark or alternative theme | Accepted (2026-12-02); supersedes the theme choice in DEC-145 |
| DEC-152 | Application shell in the shrimp.io style; a tab bar replaces the sidebar on phones | Accepted (2026-12-02); changes DEC-120 below 768 px |
| DEC-153 | "Customer" replaces "Buyer" in everything people see | Accepted (2026-12-02) |
| DEC-154 | Three reports: Finance, Traceability, Cycle summary; feed and supplement use moves to Inventory | Accepted (2026-12-02) |
| DEC-155 | Shared page blocks: stat strip, table card, list toolbar on one row, tables as cards on phones | Accepted (2026-12-02) |
| DEC-156 | Field review, first wave: label renames and removal of fields the farm does not record | Accepted (2026-12-02) |
| DEC-157 | Sidebar by role and by the cycle: Overview, Farm administration, Resource management, Production management, Reports | Accepted (2026-12-02) |
| DEC-158 | Sales are recorded inside each harvest: one harvest per sale, Base ABW price, simple payment status | Accepted (2026-12-02) |
| DEC-159 | Inventory categories after PNS/BAFS 84:2010, and Items, Receipts and Usage tabs | Accepted (2026-12-02) |
| DEC-160 | Size grading removed from the interface | Accepted (2026-12-02) |
| DEC-161 | BFAR accreditation history per hatchery; health certificates leave the screens | Accepted (2026-12-02) |
| DEC-162 | Documents (photos or PDFs) kept with hatcheries, fry deliveries and farm permits | Accepted (2026-12-02) |
| DEC-163 | A stock receipt holds several items; each line's cost comes from its amount on the receipt | Accepted (2026-12-02) |
| DEC-164 | PL cost entered as the hatchery quotes it: per PL, per 1,000 PL or total | Superseded by DEC-202 |
| DEC-165 | Tailwind CSS beside Bootstrap (prefixed, tokens only); the fpms sign-in look | Accepted (2026-12-03) |
| DEC-166 | A Final harvest asks "Any shrimp left in the pond?" when saving, not on the form | Accepted (2026-12-03) |
| DEC-167 | Finance report is every cycle's standing, as in fpms; sales by customer is its second tab | Accepted (2026-12-03) |
| DEC-185 | Fry orders stay as Ordered, show as expected, and record time on the road | Accepted (2026-12-04) |
| DEC-186 | Fry are received with the hatchery's receipt number, not a batch number | Accepted (2026-12-04) |
| DEC-187 | Date limits follow what can happen on a farm | Accepted (2026-12-04) |
| DEC-188 | A possible mistake stays on the entry until it is answered | Accepted (2026-12-04) |
| DEC-189 | Inventory is Feed Stocks and Pond Stocks; Pond application | Accepted (2026-12-04) |
| DEC-190 | No size grading left on prints, forms, exports or sample data | Accepted (2026-12-04) |
| DEC-191 | Size grading removed from the data model; a sale line sells from a harvest | Accepted (2026-12-04) |
| DEC-192 | Record harvest is crate-first; radio options sit on a control-high row | Accepted (2026-12-04) |
| DEC-193 | Harvest by container, sample weighed in kg, total weight tallied into containers | Accepted (2026-12-04) |
| DEC-194 | The save review shows key figures, warnings first, and the form's sections; a bottom sheet on phones | Accepted (2026-12-04) |
| DEC-195 | An optional water test schedule per parameter, and harvest weights in kg or tonnes | Accepted (2026-12-04) |
| DEC-196 | Water tests are scheduled as any number of times a day or a week, weeks counted in DOC | Accepted (2026-12-04) |
| DEC-197 | Optional tray-check reminders: a farm that feeds by tray expects a check after every feeding | Accepted (2026-12-04) |
| DEC-198 | Each batch keeps its own culture plan; Farm settings are defaults for new batches; Stock a batch is a page | Accepted (2026-12-04) |
| DEC-199 | Reports as tabs; Finance shows margin over input costs and leaves other farm expenses out of scope; Traceability starts from any link, with a recall list | Accepted (2026-12-04) |
| DEC-200 | Cycle report with charts and the farm's usual results; Compare cycles; four earlier cycles in the sample data | Accepted (2026-12-04) |
| DEC-201 | Pond stock applied in pond preparation is used from stock and charged to the batch stocked from the round; own cost line; corrections until the batch closes | Accepted (2026-12-04) |
| DEC-202 | Fry cost is the amount on the hatchery's receipt, entered when the fry arrive; the receipt number field is named FryReceiptNo | Accepted (2026-12-04) |
| DEC-203 | Pond page: a Preparation tab with the current round's figures, its entries beside the form to add one, and earlier preparations by batch | Accepted (2026-12-04) |
| DEC-204 | No packing time or transport on fry deliveries; preparation entries without suggested steps | Accepted (2026-12-04) |
| DEC-205 | Preparation applications take no purpose; the farm's own item types describe what was applied | Accepted (2026-12-04) |
| DEC-206 | Extra feedings beyond the day's plan, with the time fed; never counted as missing | Accepted (2026-12-04) |
| DEC-207 | Setup names: spaces tidied, a removed name is restored not added again, item types not entered twice, unique customer and hatchery names | Accepted (2026-12-04) |
| DEC-208 | Unused columns and tables dropped: pond notes, dead at stocking, PL health certificate, fry transport permit, BAI number, crate default, price tables and count pricing, old profile settings, the old preparation log | Accepted (2026-12-04) |
| DEC-209 | A batch links the hatchery's BFAR accreditation in force on its stocking day; shown on the batch page and trace sheet | Accepted (2026-12-04) |
| DEC-210 | "Base-[grams]" pricing: farm prices with an optional label, and per-sale terms picked from the customer's last sale, a farm price or typed for that sale; sample harvests at 18 g or more | Accepted (2026-12-04) |
| DEC-211 | Production management sidebar items are Cycles, Records, Harvests and Reports; Reports moves into the group | Accepted (2026-12-05) |
| DEC-212 | Fry deliveries is the first Cycles tab for everyone; Hatcheries keeps only the hatchery list | Accepted (2026-12-05) |
| DEC-213 | One "Receive fry" button offers the waiting orders first; "It wasn't ordered" records fry without an order | Accepted (2026-12-05) |
| DEC-214 | "Customer" in the database, models, API and client code; "buyer" is gone from the code | Accepted (2026-12-05) |
| DEC-215 | Printouts find the farm registration by the document type's role, not its name; other types can be marked "Show on printouts" | Accepted (2026-12-05) |
| DEC-216 | Farm administration order; customer lists sort by every column; details as ruled rows | Accepted (2026-12-05) |
| DEC-217 | The batch's Daily record shows each feeding tray's feed left, in the day view and the week grid | Accepted (2026-12-05) |
| DEC-218 | Defense sample database: USM Aqua GenSan (six earthen ponds, 2025–2026 cycles) and Sarangani Aqualand (semi-intensive earthen ponds) built from one consistent model | Accepted (2026-12-06) |
| DEC-219 | Reports: cycle selection and date-range filters, dedicated cycle finance detail page, sortable tables, and trace gaps panel spacing | Accepted (2026-12-06) |
| DEC-220 | Compare cycles: scalable window selector, searchable cycle-picker popover, table pagination, and 8-series growth chart cap | Accepted (2026-12-06) |
| DEC-223 | Customers have an optional email address, stored only (the app sends no email) | Accepted (2026-12-10) |
| DEC-224 | Dropdowns of the farm's records are searchable; short fixed lists stay plain | Accepted (2026-12-10) |
| DEC-225 | Package units are a farm list, edited under Item types, with no duplicates | Accepted (2026-12-10) |
| DEC-226 | A field that depends on another is cleared or updated when that one changes | Accepted (2026-12-10) |
| DEC-227 | Ponds is under Farm administration, after Farm, and stays open to Farm Technicians | Accepted (2026-12-10) |
| DEC-228 | Boxes handed over are recorded on the dispatch receipt in groups, worked out from the kg sold; tallies print like the paper sheet | Accepted (2026-12-10) |
| DEC-229 | The harvest form shows live totals and checks the kg as it is typed; phones enter a harvest in steps | Accepted (2026-12-10) |
| DEC-230 | Printed documents take their greys from print tokens; no screen text under 12 px; a page that cannot load says so and offers Try again | Accepted (2026-12-10) |
| DEC-231 | The dispatch receipt is laid out like the farm's paper tally sheet: customer, pond, ABW, the tally, then kilos, price and amount | Accepted (2026-12-10) |
| DEC-232 | Saving or voiding returns to the page the form or record was opened from, and Back never points to the page you are on | Accepted (2026-12-10) |
| DEC-233 | Every print is the document alone at full size: no screen frame, no shrink-to-fit, no blank last page; one-sheet documents fit one A4 sheet | Accepted (2026-12-10) |
| DEC-234 | A sale is handed over one way (in the harvest's containers, in boxes or by weight only), and that way gives its kg sold | Accepted (2026-12-10) |
| DEC-235 | Each sale has its own screen page with the same tally table as the harvest; the customer's kg per container is kept on the sale; receipts and tallies are printed from buttons | Accepted (2026-12-10) |
| DEC-236 | No harvest container setup: a tally is numbered rows of kg, boxes on a sale are a count and kg; a printed tally of one kind of container has no caption | Accepted (2026-12-10); the container's name returns with DEC-278 |
| DEC-237 | A lot flagged for a shortfall is marked reconciled only once its stock is no longer below zero | Accepted (2026-12-10) |
| DEC-238 | A hatchery's accreditation history is corrected, never removed; the edit dialog keeps details and the history apart | Accepted (2026-12-10) |
| DEC-239 | Each farm document and each accreditation number has its own page; accreditations keep an issue date and notes; hatcheries have an email | Accepted (2026-12-10) |
| DEC-240 | A renewal keeps the document's category, title and issuing agency; only its number, dates and notes change. Renew has its own dialog, apart from Edit | Accepted (2026-12-10) |
| DEC-241 | The remaining dropdowns that grow with the farm's lists are searchable, and every list filter uses the same dropdown | Accepted (2026-12-10) |
| DEC-242 | Adding a pond offers the farm's name prefixes; left empty, the construction type names the pond as before | Accepted (2026-12-11) |
| DEC-243 | A harvest entered by mistake can be voided with a reason while nothing sells from it; harvest and sale corrections are refused where they would contradict a sale, a payment or the next pond preparation | Accepted (2026-12-11) |
| DEC-244 | Everyone working on the farm has a profile page, with or without a sign-in account: personal details, work, highest education, emergency contact, and licenses and certificates named from the farm's own list | Accepted (2026-12-11) |
| DEC-245 | Feed Stocks and Pond Stocks are received on separate receipts: one button and form for each, and the server refuses a receipt that mixes them | Accepted (2026-12-11) |
| DEC-246 | A stock receipt is one record: one row per receipt on Receipts, its own page to edit the number, date, supplier and note (the date only while unused) or void it, and a warning when its number is already recorded for that category | Accepted (2026-12-11) |
| DEC-247 | Feed and pond stock suppliers are records on Inventory's Suppliers tab, with contact details and what was bought from each; receipts pick one, and a new name typed on a receipt adds one | Accepted (2026-12-11) |
| DEC-248 | A sign-in account and a person stay one-to-one: Users adds the account to someone already on People or makes their profile at once, an account on an untouched profile made from it can be linked to the right person, marking someone left can turn off their sign-in, and the account is set on the person's page | Accepted (2026-12-11) |
| DEC-249 | Harvests opens with readiness cards (Ready now, In withdrawal, Next 30 days); a card opens its list of batches with ABW against target, estimated biomass, the harvest date and Record harvest. The Overview keeps one line that links there | Accepted (2026-12-11) |
| DEC-250 | The Pond activity form says what each activity covers and what to write for it | Accepted (2026-12-11) |
| DEC-251 | CSV exports write a choice in the words on screen (Pond application, Water exchange, Final), never its code name | Accepted (2026-12-11) |
| DEC-252 | A batch is shown as its pond and cycle (EP-01 · 2026-09-SNA-01), not Batch A; the harvest tally sheet prints the cycle and fry source beside the lot code | Accepted (2026-12-11) |
| DEC-253 | Deployment safeguards: no development admin password on a farm server, production client by default, database options set by the Migrator | Accepted (2026-12-11) |
| DEC-254 | A water-quality alert ends when its batch leaves the pond (Final harvest, failure or close) | Accepted (2026-12-11) |
| DEC-255 | Review steps show lists as tables (stock receipt items, fry order ponds, pond application products, not-sold entries, the farm's prices, sale lines); saving a stock receipt opens its page | Accepted (2026-12-11) |
| DEC-256 | Fry are counted on arrival as a total or bag by bag (rows numbered 1 to the bags received, typed empty); the review lists each bag | Accepted (2026-12-11) |
| DEC-257 | A fry delivery's status is a vertical timeline (Ordered, Received, Stocked, Stocking finished), each step with its details and the action that moves it on; superseded in layout by DEC-258 | Accepted (2026-12-11) |
| DEC-258 | The fry delivery page is in tabs: Status (a left-to-right timeline), Delivery and documents, Bags, Planned ponds; the open tab is kept in the address | Accepted (2026-12-11) |
| DEC-259 | Finish stocking records one figure, the PL not stocked (PL counted − stocked), with the reason typed; no reason list | Accepted (2026-12-11) |
| DEC-260 | The fry delivery page lists where its fry went (a Ponds tab: pond, batch, date, PL stocked, with an order's planned ponds beside them) and says in its header how many PL are left to stock | Accepted (2026-12-11) |
| DEC-261 | A delivery's planned ponds are a guide: a pond is planned once its preparation has started, the plan changes until stocking is finished, stocking starts from it but may use other ponds, and Finish stocking releases what was not stocked | Accepted (2026-12-11) |
| DEC-262 | Mark prepared, Finish stocking, Action taken on a water alert, Close batch and Close cycle each ask when it was done (default now, a past time allowed, never in the future or before the record it follows) | Accepted (2026-12-11) |
| DEC-263 | A staff account's email is optional; an account without one gets a placeholder address the app never shows or sends to | Accepted (2026-12-11) |
| DEC-264 | The activity log is written in plain words: actions as verbs, records by name, no IDs, row versions or audit fields, times in farm time | Accepted (2026-12-11) |
| DEC-265 | A fry delivery gets a farm reference when the fry arrive, from the hatchery's short code and the arrival date ("SNA-260913", "-2" for a second that day); the hatchery's receipt number is kept as typed beside it | Accepted (2026-12-11) |
| DEC-266 | Record references (lot codes, receipt and DR numbers, cycle and batch codes, fry delivery references) are shown as one reference chip, `<fpms-ref>`, linking to the record | Accepted (2026-12-11) |
| DEC-267 | A customer can have its own price terms for new sales, chosen on the customer page from the farm's Base-[grams] prices; a new sale starts with them, ahead of the terms last used | Accepted (2026-12-12) |
| DEC-268 | The person, sale and hatchery pages are in tabs, like the batch and fry delivery pages; the cycle page stays one page until it gathers the cycle's harvests and sales | Accepted (2026-12-12) |
| DEC-269 | The cycle page links to the cycle's Finance page for its whole-cycle sales and costs instead of repeating them; opened from there, Finance leads back to the cycle | Accepted (2026-12-12) |
| DEC-270 | Only a person whose position is Farm owner or Farm technician can have a sign-in account, and the account's role follows the position | Accepted (2026-12-12); extends DEC-248 |
| DEC-271 | Where another record mentions a fry delivery, it reads on one line, reference · arrival date and time · receipt, with the hatchery's code in the reference rather than its full name; Stock a batch keeps its fuller layout | Accepted (2026-12-12) |
| DEC-272 | A person and their sign-in account agree: the position is chosen from a list and stored in one spelling, the two share one name, and the account of someone marked Left stays off | Accepted (2026-12-12); extends DEC-248 and DEC-270 |
| DEC-273 | The record of Pond Stocks applied to a pond is a **Stock application**, in the database, the code and on screen (was ChemicalApplication, shown as Pond application) | Superseded by DEC-276 (2026-12-15) |
| DEC-274 | Two System Administrator switches on System health: backup checks, and alerts for Farm Owners | Accepted (2026-12-15); extends DEC-36 and AC-26 |
| DEC-275 | System Administrator review: account recovery never turns on an account the farm turned off; the four stocking parameters cannot be removed; the system pages show loading and load errors | Proposed (2026-12-15); built; closes the gap noted in DEC-272 |
| DEC-276 | The record of Pond Stocks applied to a pond is a **Pond application** on screen, in the code and in the database (`FpmsPondApplicationDetails`) | Accepted (2026-12-15); supersedes DEC-273 |
| DEC-277 | The sample farm's two running crops are stocked a fixed number of days before the build day (85 and 35), with their cycle codes, receipts and lot numbers taken from those dates | Accepted (2026-12-16) |
| DEC-278 | A harvest names the kind of container it was weighed in, on the harvest form; a mixed tally names each row; the farm's list grows from what is typed and is tidied under Farm settings. Only the name is kept | Accepted (2026-12-17); takes back part of DEC-236 |
| DEC-184 | A feeding tray records the percent of feed left | Accepted (2026-12-03) |
| DEC-183 | Needs attention actions reviewed; each leads to the step that clears it | Accepted (2026-12-03) |
| DEC-182 | A feeding can check several trays | Accepted (2026-12-03) |
| DEC-181 | Crate types become Harvest containers, with kinds and customers | Accepted (2026-12-03) |
| DEC-180 | Fry deliveries without In transit; one status per delivery | Accepted (2026-12-03) |
| DEC-179 | Item types per inventory category; only feed types are preset | Accepted (2026-12-03) |
| DEC-178 | Remove and Restore replace Active across setup lists and customers; users keep Deactivate | Accepted (2026-12-03) |
| DEC-177 | Presets become Document types under Farm settings; Remove and Restore replace the Active box | Accepted (2026-12-03) |
| DEC-176 | "Permits and licenses" is called Documents | Accepted (2026-12-03) |
| DEC-175 | A batch's harvests are cards on a phone | Accepted (2026-12-03) |
| DEC-174 | Remaining screens reviewed; templates type-checked in full | Accepted (2026-12-03) |
| DEC-173 | Figures with room, gold warnings, and one "what next" pattern after saving | Accepted (2026-12-03) |
| DEC-172 | A log's time is named for what was done | Accepted (2026-12-03) |
| DEC-171 | Needs attention moves to the bell's drawer | Accepted (2026-12-03) |
| DEC-170 | One filter control, even field spacing, divided summary cards and steady page changes | Accepted (2026-12-03) |
| DEC-169 | Shared components follow the fpms recipes and one page edge | Accepted (2026-12-03) |
| DEC-168 | Traceability and Cycle summary shown on the Reports page as in fpms | Accepted (2026-12-03) |
| DEC-147 | Harvest targets belong to the batch; upcoming harvest dates respect withdrawal | Proposed (full write-up); not yet built or tested |
| DEC-145 | Default theme follows the reference traceability app | Proposed (full write-up); screens not checked |
| DEC-146 | Controls, text and shapes use the reference app's sizes at desktop widths | Proposed (full write-up); screens not checked |
| DEC-144 | Every harvest records the ABW sample weight and pieces | Accepted (full write-up) |
| DEC-143 | Optional fields folded on three forms, a calmer theme, and replacing AdminLTE with plain Bootstrap | Proposed (full write-up); screens not checked |
| DEC-01 | Local on-premise MVP with a SaaS-ready multi-tenant model | Accepted (full write-up) |
| DEC-02 | JWT Bearer authentication and framework password hashing | Accepted (full write-up) |
| DEC-03 | SQL Server: Docker/OrbStack in development, Express in production | Accepted (full write-up) |
| DEC-04 | ASP.NET Boilerplate v10.2.0 template, generated as Capstone | Accepted (full write-up) |
| DEC-05 | Accept ABP and .NET 9 end-of-support risk for the capstone | Accepted risk (full write-up) |
| DEC-06 | Roles: Farm Owner, Farm Technician; restricted System Administrator; no developer production accounts | Accepted (full write-up) |
| DEC-07 | Angular client served from its own origin; template antiforgery unchanged | Accepted (full write-up) |
| DEC-08 | One fry delivery → one Production Cycle → batches (one per pond) → logs and harvests | Accepted (full write-up) |
| DEC-09 | Pond-level preparation; only Prepared ponds can be stocked; Create Batch (Stocking) stepper | Accepted (full write-up) |
| DEC-10 | Batch Stocked → Harvested / Failed → Closed; cycle Active → Closed | Accepted (full write-up); amended by DEC-64 (reopening, cycle outcome) |
| DEC-11 | Transport mode and time processed per batch; hatchery, batch number, PL age, PL received per delivery | Accepted; transport amended by DEC-128 |
| DEC-12 | GAqP ranges as reference data: flag with recommendations, never block | Accepted (full write-up); notifications part superseded by DEC-49; host-only ranges superseded by DEC-58 |
| DEC-13 | Daily logs: cycle → pond selection; AM/PM feeding; chemical and supplement application; three mortality causes | Accepted |
| DEC-14 | Asia/Manila for display, day boundaries and DOC (stocking day = 0); UTC storage | Accepted |
| DEC-15 | Transaction mechanism = inventory movement ledger; lot-based cost; no financial ledger | Accepted (full write-up); kept by DEC-67 and DEC-68 |
| DEC-16 | Sales keep prices and payments; dispatch receipt is internal, not a BIR receipt | Accepted |
| DEC-17 | Farm-level farming system with pond override; unusual combinations warn | Accepted; refined by DEC-52 and DEC-65 |
| DEC-18 | Permits and Licenses as reference records, no files; required presets remind on the dashboard | Accepted (full write-up) |
| DEC-19 | Structured farm address; optional total farm area | Accepted |
| DEC-20 | Ponds set up first; pond names from prefix plus number | Accepted |
| DEC-21 | Technicians may use Create Batch and edit their own entries until the batch is Closed | Accepted |
| DEC-22 | Hosting: farm-office PC on a UPS, LAN-only HTTPS with a local CA | Accepted (full write-up) |
| DEC-23 | Backups (superseded by DEC-36) | Superseded |
| DEC-24 | Pond Wi-Fi walk test; printable log sheets are P2 | Accepted |
| DEC-25 | System Administrator custody and account recovery | Accepted |
| DEC-26 | Retention periods | Accepted (confirm with adviser) |
| DEC-27 | Performance: two-year single-farm dataset, 5 users, p95 < 500 ms | Accepted |
| DEC-28 | Pilot: one deployment plus a second test farm | Accepted |
| DEC-29 | Scope: manuscript Table 6 with the P1/P2 split as revised by the panel | Accepted |
| DEC-30 | Terminology follows the manuscript's use-case names | Accepted |
| DEC-31 | No production protocols or "Today's tasks" | Accepted |
| DEC-32 | Free-text pond preparation; no post-production logging; no permit check in batch creation | Accepted |
| DEC-33 | Technicians can update fry delivery status | Accepted |
| DEC-34 | Schema in third normal form | Accepted (full write-up); "no row when not fed" revised by DEC-50 |
| DEC-35 | One validation and integrity catalog; void instead of delete | Accepted (full write-up) |
| DEC-36 | Backups: 30-minute data-loss target, 2-hour restore target | Accepted (full write-up) |
| DEC-37 | Shared-device security | Accepted (full write-up) |
| DEC-38 | Concurrency: read-committed snapshot and parent-row locks | Accepted (full write-up) |
| DEC-39 | Operations: time sync, services, health page, runbook, rollback by restore | Accepted |
| DEC-40 | Pagination, report range, audit retention, enums with explicit fixed values, CSV export, visible version | Accepted |
| DEC-41 | Naming and formatting conventions enforced by tooling | Accepted |
| DEC-42 | Fixed file-name patterns; limited configurable settings | Accepted |
| DEC-43 | Expert review fixes (soft-delete-aware indexes, generated codes, one-way stock links, and others) | Accepted (full write-up) |
| DEC-44 | Template hardening | Accepted (full write-up) |
| DEC-45 | Spec follows the existing code where sound (permissions, enums, notifications, password, lockout) | Accepted |
| DEC-46 | Reference and setup data details settled during migration step B | Accepted (full write-up) |
| DEC-47 | Production model details settled during migration step C | Accepted (full write-up); cycle outcome added by DEC-64 |
| DEC-48 | Operations details settled during migration step D | Accepted (full write-up) |
| DEC-49 | Entry-triggered checks warn inline and in summaries; notify only for time-triggered events | Accepted (full write-up) |
| DEC-50 | Daily log completeness: Not fed sessions, Daily log status, Close Batch blank-day list, no late-entry cutoff | Accepted (full write-up); amended by DEC-66 |
| DEC-51 | Reject logs dated after the Total harvest (salvage excepted) | Accepted (full write-up) |
| DEC-52 | Batch snapshots of farming system and construction; density bands as reference data | Accepted (full write-up); amended by DEC-65 |
| DEC-53 | Estimated survival % on growth sampling drives biomass | Accepted (full write-up); confirm with adviser |
| DEC-54 | One farm-wide daily feeding sheet; pond-first operations | Accepted, provisional (full write-up) |
| DEC-55 | Step E: sale transport details, dead-at-harvest count, BFAR number on the receipt | Accepted (full write-up) |
| DEC-56 | Water ranges and density bands from PNS/BAFS 197:2025 | Accepted 2026-10-26; adviser to confirm values |
| DEC-57 | Treatment record with withdrawal period (banned-substance list dropped) | Accepted 2026-10-26, warning only; banned list dropped 2026-10-26 |
| DEC-58 | Owner-editable Farm Standards (values, not protocols) | Accepted 2026-10-26 |
| DEC-59 | PL health certificate on the delivery; dead-at-stocking count | Accepted 2026-10-26 |
| DEC-60 | Top-up stocking and several deliveries per batch | Rejected 2026-10-26 (one delivery, one stocking per pond) |
| DEC-61 | Feeding sessions per day configurable (numbered feedings, farm feeding schedule) | Proposed (full write-up) 2026-11-13; built on `feature/flexible-feeding`, not run |
| DEC-62 | Health milestone hints by DOC (display only) | Superseded by DEC-138 |
| DEC-63 | Stocking window and Finish stocking | Accepted (full write-up) |
| DEC-64 | Owner reopening of batches and cycles; cycle outcome at closing | Accepted (full write-up) |
| DEC-65 | Farming systems, construction types and density bands per construction type | Accepted (full write-up) |
| DEC-66 | Logs within the batch's life; recorded time always shown | Accepted (full write-up) |
| DEC-67 | Harvest and sales options (ungraded grade, historical buyer weight, not-sold entries, due dates) | Accepted; amended by DEC-148 |
| DEC-68 | Inventory and indicator rules (pack sizes, lot pre-selection, cost and revenue) | Accepted; revenue rule amended by DEC-148 |
| DEC-69 | Batch log calendar and closing with blank days | Accepted (full write-up) |
| DEC-70 | Optional SFSC number on the fry delivery | Accepted (full write-up) |
| DEC-71 | Optional time of feeding on a feeding session | Accepted (full write-up) |
| DEC-72 | Trace report for one batch | Accepted (full write-up) |
| DEC-73 | Flagged stock lots shown at Close Batch and on the trace report | Accepted (full write-up) |
| DEC-74 | BFAR Shrimp Grow-out Farm Certification as a required permit preset | Accepted (full write-up) |
| DEC-75 | Suggested farm code and usernames, editable before saving; unique indexes on both | Accepted (full write-up) |
| DEC-76 | No stocking window; Finish stocking prompts from the next day | Accepted (full write-up); amends DEC-63 |
| DEC-77 | A pond's construction type is fixed at creation; ponds are archived, never deleted | Accepted (full write-up); extends DEC-35 |
| DEC-78 | The Farm Owner can change the farm code; old codes stay reserved and point to the new one | Accepted (full write-up); extends DEC-75 |
| DEC-79 | A missing SFSC number is warned at stocking and at sale, and listed at Close Batch and on the trace report | Accepted; settles the hold under DEC-70 |
| DEC-140 | Harvest types (Emergency), remaining-shrimp figures, held unsold stock, Base 10 pricing per gram with farm-set terms | Proposed (full write-up); terms marked † need the partner farm |
| DEC-141 | Farm-configured Base ABW pricing presets selected per sale; no buyer-specific pricing defaults | Accepted (full write-up, 2026-11-23); supersedes DEC-140 pricing setup |
| DEC-84 | Trace report for one harvest lot code | Proposed (full write-up); built on `feature/lot-trace` (from `feature/harvest-tally`), not run |
| DEC-83 | Harvest lot code YY-A-LL-FF-PP-HH (year, area, barangay or municipality, farm, pond, harvest) | Proposed (full write-up); format from the adviser; built on `feature/harvest-tally`, not run |
| DEC-82 | Pricing by count and by price table, a size grade per crate, and a printable tally sheet | Proposed (full write-up); built on `feature/harvest-tally`, not run |
| DEC-81 | The buyer on the harvest, and tally sheet entry that saves a harvest and its sale together | Proposed (full write-up); built on `feature/harvest-tally`, not run; buyer profiles deferred |
| DEC-80 | Harvest tally sheet: optional crate tally with farm container presets and ABW sample on the harvest; base-ABW pricing on a sale line | Proposed (full write-up); built on `feature/harvest-tally`, not run; pricing terms need the partner farm |

---

## Decision DEC-01: Local on-premise MVP with a SaaS-ready multi-tenant model

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The capstone is piloted at one partner farm without reliable Internet, but the product could later serve many farms as a cloud service.

### Options considered
1. Cloud SaaS now: multi-farm from day one, but needs Internet the farm lacks, and hosting costs.
2. Single-farm app with no tenancy: simplest, but a later SaaS move means a schema rewrite.
3. Local deployment with a multi-tenant data model: works on the LAN and keeps FarmId on every row.

### Decision
Option 3. One on-premise deployment at the partner farm. Every farm-owned entity implements `IMustHaveTenant` (TenantId = FarmId), and ABP's data filter scopes every query.

### Why
It fits the farm's connectivity, and the template's tenancy gives SaaS readiness at almost no cost.

### Consequences
Positive:
- No schema rewrite for Phase 2.
- Farm isolation is testable now with two farms.

Negative:
- The team owns the server's security, TLS, backups and updates.

### Revisit when
Phase 2 starts, or the farm gets reliable Internet.

### Related links
- Spec Sections 1, 2 and 5; DEC-22, DEC-28

---

## Decision DEC-02: JWT Bearer authentication and framework password hashing

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The API serves an Angular client from another origin and may later serve a cloud deployment.

### Options considered
1. Cookie sessions: simple for same-origin apps, but need CSRF handling and differ from the template.
2. JWT Bearer tokens (template TokenAuth): stateless, built in, and carry over to the cloud.
3. Custom authentication: full control, but high security risk.

### Decision
Option 2. Every endpoint uses JWT Bearer tokens (4 hours, with a security-stamp check per DEC-37). Passwords are hashed only by ASP.NET Core Identity. Plaintext passwords, custom hashing and cookie-only sessions are rejected.

### Why
It is the template default, avoids writing security code ourselves, and needs no change for Phase 2.

### Consequences
Positive:
- One authentication model everywhere.

Negative:
- There are no refresh tokens, so staff sign in again after 4 hours.
- The signing key and HTTPS must be configured correctly.

### Revisit when
A refresh-token or single-sign-on requirement appears.

### Related links
- Spec Section 2, "Authentication and roles"; DEC-37, DEC-44

---

## Decision DEC-03: SQL Server, Docker/OrbStack in development and Express in production

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The team develops on macOS, which has no native SQL Server. The farm needs a free production database.

### Options considered
1. SQL Server in Docker via OrbStack for development, SQL Server Express in production: same engine everywhere, no cost.
2. Azure SQL or a shared remote server: needs Internet and money.
3. PostgreSQL or SQLite in development: native on Mac, but behaves differently from production.

### Decision
Option 1. Development uses a pinned SQL Server image in `aspnet-core/docker/sqlserver/` with the SA password in `.env`. Production uses SQL Server Express.

### Why
Identical SQL dialect and migrations in both environments, at no cost.

### Consequences
Positive:
- Migrations and query plans match production.

Negative:
- The image runs under x86-64 emulation on Apple Silicon.
- Express caps a database at 10 GB (estimated use: under 2 GB after 5 years) and has no SQL Agent, so backups are scheduled by the OS (DEC-36).

### Revisit when
The database approaches 7 GB, or Phase 2 moves to the cloud.

### Related links
- README "Run locally"; spec Section 6, "Scalability"

---

## Decision DEC-04: ASP.NET Boilerplate v10.2.0 template, generated as Capstone

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The team needs auth, tenancy, permissions, auditing and a layered solution without building them.

### Options considered
1. ASP.NET Boilerplate v10.2.0 (.NET 9, Angular 19.2.1): free, and includes all of the above.
2. ASP.NET Zero: richer, but a paid license.
3. Plain ASP.NET Core and Angular: no framework lock-in, but everything built by hand.

### Decision
Option 1, generated as `Capstone` (projects `Capstone.*`), with abp-ng2-module, zoneless Angular, and the template hardening in DEC-44.

### Why
It provides the infrastructure the spec needs and is what the team has.

### Consequences
Positive:
- A faster start on proven framework features.

Negative:
- The template's defaults must be hardened (DEC-44).
- The framework has reached end of support (DEC-05).

### Revisit when
Phase 2 planning.

### Related links
- https://github.com/aspnetboilerplate/aspnetboilerplate
- https://aspnetboilerplate.com/Pages/Documents/Zero/Startup-Template-Angular

---

## Decision DEC-05: Accept ABP and .NET 9 end-of-support risk for the capstone

Status: Accepted risk
Date: 2026-10-22
Owners: Capstone development team

### Context
ASP.NET Boilerplate support ended in May 2026, and .NET 9 support ends on 10 November 2026.

### Options considered
1. Accept the risk for the capstone and upgrade later: no schedule impact.
2. Retarget to .NET 10 LTS now: supported until November 2028, but untested with this template.
3. Switch frameworks: long-term support, but major rework.

### Decision
Option 1. Pin all versions, apply the final .NET 9 patches, and keep the server LAN-only with no Internet exposure.

### Why
The capstone timeline cannot absorb a framework migration, and LAN-only exposure limits the security impact.

### Consequences
Positive:
- No delay.

Negative:
- No security patches after 10 November 2026; this must be resolved before any Internet exposure.

### Revisit when
Phase 2, before any Internet-facing deployment, or when a critical vulnerability affects .NET 9 or ABP.

### Related links
- https://devblogs.microsoft.com/dotnet/dotnet-8-9-end-of-support/

---

## Decision DEC-06: Roles, and a restricted System Administrator

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The manuscript limits users to farm staff, but someone must install the system and recover a locked-out Owner (there is no email reset).

### Options considered
1. Only farm roles: nobody can recover a farm whose only Owner is locked out.
2. Developers as full-access users: breaks farm data privacy.
3. Farm roles plus a restricted host-level System Administrator.

### Decision
Option 3. Static roles are FarmOwner, FarmTechnician and SystemAdministrator, with permissions granted in code and no role editing.

The System Administrator handles:
- installation
- farm activation and the registration switch
- reference data (water-quality ranges and recommendations)
- the health page and the security and error logs
- account recovery

It cannot read farm production, stock, sales or permit records. Developers have no personal production accounts.

### Why
It gives recovery and maintenance without exposing farm data.

### Consequences
Positive:
- A safe recovery path.
- A clean platform-operator role for Phase 2.

Negative:
- Host code must never load farm-owned entities, which needs dedicated tests (AC-21).

### Revisit when
Phase 2 SaaS operations.

### Related links
- DEC-25, DEC-44; spec permissions table

---

## Decision DEC-07: Angular client served from its own origin

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The template adds cookie-based antiforgery validation to API actions. On the same origin, the browser sends cookies and the template's sign-in call fails its antiforgery check.

### Options considered
1. Serve the client from its own origin, listed in `App:CorsOrigins`.
2. Serve the client from the API host and add the XSRF header to sign-in.
3. Turn off antiforgery validation.

### Decision
Option 1, in both development (port 4200 vs the API port) and production (two sites on the farm PC).

### Why
No code change, the template's configuration stays intact, and it matches a future SaaS layout.

### Consequences
Positive:
- Sign-in and API calls work as tested.

Negative:
- Two sites and two certificates to configure; CORS must list the client origin.

### Revisit when
A deployment needs one address behind a reverse proxy.

### Related links
- Spec Section 2, "Hosting"

---

## Decision DEC-08: One fry delivery → one Production Cycle → batches

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The manuscript defines a cycle as rearing shrimp from one fry source batch. The panel asked for multiple batches per cycle and multiple batches on the same day.

### Options considered
1. One cycle = one pond: simplest, but contradicts the definitions.
2. One cycle per fry delivery, with one batch per pond.
3. One cycle per hatchery with several deliveries: more flexible, but weakens traceability to a single source.

### Decision
Option 2. A FryDelivery starts exactly one ProductionCycle. Each ShrimpBatch is that delivery's share in one pond and records transport mode, time processed and stocking count. Logs, feeding sessions and harvests belong to the batch; cycle and pond come from the batch.

### Why
Daily data and indicators are per pond, and batches with the same genetic source can be compared.

### Consequences
Positive:
- Clear traceability from sale back to grade, harvest, batch, pond, delivery and hatchery.

Negative:
- A second delivery, even from the same hatchery, starts a new cycle.

### Revisit when
The partner farm models nursery-to-grow-out transfers.

### Related links
- Spec "Core definitions"; DEC-09, DEC-10, DEC-11

---

## Decision DEC-09: Pond-level preparation and the Create Batch (Stocking) stepper

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The panel required that unprepared ponds never receive fry, that the source is chosen before initializing, and that the process is continuous with a review step.

### Options considered
1. Keep batch-level preparation and block stocking until the pond is marked Prepared.
2. Prepare on the pond, then use a stepper that creates the cycle and its batches in one save.

### Decision
Option 2.

**Preparation:** preparation rounds hold free-text entries, and Mark Prepared needs at least one entry.

**The stepper:**
- Steps: fry source → Prepared ponds with PL allocation → batch details with pre-stocking water quality → review → create.
- The first creation from a delivery starts the cycle; later creations add batches to it.
- Each round gets `UsedAt` when its batch is stocked.

### Why
It matches the panel's required order with one transaction and no empty "Planned" state.

### Consequences
Positive:
- A pond cannot receive fry unless it is Prepared.
- One guided flow.

Negative:
- A pond's previous batch must be Closed before it can be stocked again; the stepper explains this.

### Revisit when
The farm wants to plan cycles in advance.

### Related links
- Spec Journeys 2 and 3; AC-07 to AC-10

---

## Decision DEC-10: Batch and cycle lifecycle

Status: Accepted; amended by DEC-64 (2026-10-26): the Owner can reopen a Closed batch or cycle with a reason, and the cycle outcome is recorded at closing. "No reopening" below no longer applies.
Date: 2026-10-22
Owners: Capstone development team

### Context
The manuscript's use cases include Close Batch and Close Production Cycle. Records must lock so final indicators stay fixed.

### Options considered
1. Lock only at cycle close.
2. Close each batch, then close the cycle.

### Decision
Option 2.
- **Batch:** Stocked → Harvested (after a Total harvest) or Failed (Declare Batch Failure) → Closed by the Owner.
- **Cycle:** Active → Closed, when every batch is Closed.
- Closed records are read-only. Sales and payments can still be recorded. There is no reopening in Phase 1.

### Why
Corrections stay possible until the Owner is satisfied, and each pond can be released independently.

### Consequences
Positive:
- Final FCR, survival and ABW never change after Close Batch.

Negative:
- Owners must remember to close batches; the dashboard lists Harvested and Failed batches awaiting closing.

### Revisit when
The adviser requires reopening with an audit trail.

### Related links
- AC-15 to AC-17

---

## Decision DEC-12: GAqP ranges flag with recommendations, never block

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The manuscript cites GAqP (PNS/BAFS 197:2017) optimal ranges, and the panel asked for recommendations when values go beyond thresholds. A bad reading is real data.

### Options considered
1. Reject out-of-range readings: loses real problem data.
2. Save and flag, show a recommendation, and reject only physically impossible values.
3. Save after a confirmation dialog: extra friction at the ponds.

### Decision
Option 2. The ranges are host reference data:

| Parameter | Optimal range |
| :---- | :---- |
| DO | 5.0–9.0 ppm |
| Temperature | 28–32 °C |
| pH | 7.0–8.3 |
| Salinity | 15–35 ppt |
| TAN | < 0.03 ppm |
| Nitrite | < 1.0 ppm |
| Alkalinity | > 100 ppm |
| Nitrate | recorded only |

Each parameter has low-side and high-side recommendation texts, reviewed by the adviser. Alerts are grouped as one per pond per day. `IsOutOfRange` is stored with each reading.

### Why
Alerts are only useful if the bad readings are saved.

### Consequences
Positive:
- Complete history with timely advice.

Negative:
- The recommendation texts need adviser review before release.
- A strict TAN limit may produce frequent alerts.

### Revisit when
The adviser supplies different ranges, or GAqP is revised.

### Related links
- Spec Section 5, water-quality table

---

## Decision DEC-15: Inventory movement ledger with lot-based cost

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
Manuscript Objective 2 requires a transaction mechanism. The team removed the financial bookkeeping ledger. Feed and additives must be traceable by lot.

### Options considered
1. A stored quantity per item, updated in place: unexplainable when wrong.
2. A movement ledger per lot with a moving-average cost: back-dated receipts rewrite past costs.
3. A movement ledger per lot, with cost taken from each lot's receipt price.

### Decision
Option 3.
- Quantity on hand = Σ a lot's movements (receipt, usage, adjustment).
- Usage links one way to its source (feeding session or chemical application), so one session can draw from several lots.
- Usage cost = quantity × the lot's unit cost.
- A shortfall warns but does not block.
- Movements are never edited; corrections are reversing movements.
- There is no financial ledger.

### Why
Every balance and cost is explainable and exact, and field logging is never blocked.

### Consequences
Positive:
- Lot traceability and exact batch costs.

Negative:
- Negative balances can occur and need Owner reconciliation.

### Revisit when
The farm wants bookkeeping or FIFO valuation.

### Related links
- AC-11, AC-22

---

## Decision DEC-18: Permits and Licenses as reference records without files

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The panel asked for multiple uploads, but hard copies stay in the farm office, and file storage adds backup and upload-security work.

### Options considered
1. Files with an approval step.
2. Files without approval.
3. Reference records only (no files), with attachments deferred.

### Decision
Option 3.
- Each record holds: category, preset or custom title, reference number, agency, issue date, expiry date or perpetual, and the hard copy's location.
- Records can be renewed and archived, never deleted.
- Expiry reminders are sent.
- Required presets show on the dashboard only and never block stocking.
- File attachments are P2.

### Why
It keeps what the farm needs without file infrastructure.

### Consequences
Positive:
- Backups are database-only.
- There is no upload attack surface.

Negative:
- The response to the panel must explain the deferral.
- Inspectors see the hard copy, not a scan.

### Revisit when
The adviser or panel insists, or a regulator requires digital copies.

### Related links
- AC-05; roadmap "Later"

---

## Decision DEC-22: Hosting on a farm-office PC

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
Phase 1 must work without Internet and survive frequent power interruptions.

### Options considered
1. A dedicated farm-office PC on the LAN.
2. A team laptop brought to the farm: not always available.
3. A cloud VM: needs Internet.

### Decision
Option 1:

| Item | Choice |
| :---- | :---- |
| Hardware | 8–16 GB RAM, SSD, on a UPS with shutdown software; BIOS set to power on after AC loss |
| Operating system | Windows 11 Pro or Ubuntu LTS |
| Database | SQL Server Express |
| Services | API and client as auto-starting services |
| Network | LAN only, fixed IP, no port forwarding |
| HTTPS | A 1-year server certificate from a local root CA installed on farm devices |
| Clock | Automatic time sync |
| Recovery | A standby machine for restores |

### Why
Always-on service on the LAN at low cost.

### Consequences
Positive:
- Works during Internet and power interruptions.

Negative:
- Every new device needs the root certificate.
- Certificates must be renewed yearly (the health page alerts).

### Revisit when
Phase 2.

### Related links
- DEC-36, DEC-39; spec Section 6

---

## Decision DEC-34: Schema in third normal form

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The earlier schema copied keys, used AM/PM repeating columns, and stored derived values that could drift from their sources.

### Options considered
1. Keep the denormalized fields for convenience.
2. Third normal form, with derived values computed on read and documented exceptions.

### Decision
Option 2.
- **Computed on read:** pond status, totals, payment status, ABW and indicators.
- **Rows instead of columns:** AM/PM feeding becomes session rows; the quantity used lives only on stock movements.
- **History tables:** payments, certificates and delivery status changes.
- **Links:** sale lines point to harvest grade lines; size grades are a farm table.
- **Allowed snapshots:** pond area at stocking, water-quality flags, lot unit cost, and generated codes.

### Why
One source of truth per fact, so nothing drifts.

### Consequences
Positive:
- Fewer integrity bugs, and easier offline sync in Phase 2.

Negative:
- Indicators are computed per request. At this scale that is fine; a cache would be rebuildable from source.

### Revisit when
Reports exceed the 3-second target.

### Related links
- Spec Section 5, "Allowed snapshots and caches"

---

## Decision DEC-35: One validation and integrity catalog; void instead of delete

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
Rules were scattered, and deleting production records breaks traceability and stock.

### Options considered
1. Rules decided per screen, with hard deletes allowed.
2. One catalog (Reject, Warn, Info) enforced in the API and repeated on screen; void with a reason and reversing stock movements.

### Decision
Option 2.
- The catalog in spec Section 5 covers general input rules, field limits and thresholds, lifecycle guards, edits and voids, concurrency, and database constraints.
- Only Owners void.
- Values marked † are team defaults to confirm.

### Why
It gives consistent behavior and complete history.

### Consequences
Positive:
- Every rule is testable (AC-20).

Negative:
- More tests to write.
- Some thresholds need adviser confirmation.

### Revisit when
The adviser revises a threshold.

### Related links
- AC-20, AC-22

---

## Decision DEC-36: Backups, at most 30 minutes of data lost and service back within 2 hours

Status: Accepted (supersedes DEC-23)
Date: 2026-10-22
Owners: Capstone development team

### Context
A single server PC could fail, and daily backups alone could lose a day of logs. SQL Server Express has no SQL Agent and no backup encryption.

### Options considered
1. Daily full backups only: up to 24 hours lost.
2. Full recovery model with daily full and 30-minute log backups, OS-scheduled, plus a standby machine.

### Decision
Option 2.

| Item | Choice |
| :---- | :---- |
| Schedule | Full backup daily at 01:00 and a log backup every 30 minutes, using `sqlcmd` scripts on Task Scheduler or cron, made `WITH CHECKSUM` |
| Copies | To an external drive at once; a weekly AES-256 archive kept off-site |
| Retention | 14 days of backups on the drive and 8 weekly copies off-site |
| Checks | Weekly `DBCC CHECKDB`; a monthly timed restore to a cold standby machine |
| Monitoring | Results are written to BackupRun and shown on the health page |

File names follow DEC-42.

### Why
It meets realistic targets without paid features.

### Consequences
Positive:
- At most 30 minutes of data lost, and service back within 2 hours.

Negative:
- Needs a standby machine and an off-site routine kept by the Owner.

### Revisit when
Phase 2 moves to managed cloud backups.

### Related links
- AC-24, AC-26; spec Section 6, "Reliability"

---

## Decision DEC-37: Shared-device security

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
Technicians share tablets at the ponds. The template issues 1-day tokens and does not refresh them.

### Options considered
1. Template defaults: logs get recorded under the wrong person, and stolen tokens stay valid for a day.
2. Shorter tokens, a server-side revocation check, and per-user drafts (a 15-minute idle logout was part of this option until the amendment below).

### Decision
Option 2.
- **Sessions:** a 4-hour JWT. No idle logout (amended 22 Oct 2026: the team removed it; a user hands over a tablet with "Switch user").
- **Revocation:** a security-stamp check on every request, so deactivating a user or resetting a password ends their sessions at once.
- **Passwords:** at least 8 characters with an uppercase letter, a lowercase letter, and a digit; lockout after 5 failures for 15 minutes.
- **Tablet screen:** a "Switch user" button, and the signed-in name always shown.
- **Drafts:** per-user form drafts in localStorage, kept for up to 24 hours.

### Why
Correct attribution and limited exposure on shared devices.

### Consequences
Positive:
- Entries are recorded under the right person.

Negative:
- Staff sign in more often.
- Without idle logout, a tablet left signed in keeps that user's session for up to 4 hours; entries made by someone else are recorded under the signed-in user.

### Revisit when
Devices become personal, refresh tokens are added, or wrong-person entries are seen at the farm (then reintroduce an idle logout).

### Related links
- AC-25; DEC-44

---

## Decision DEC-38: Read-committed snapshot and parent-row locks

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
Reports must not block saves at the ponds. Some rules span rows, so two users could both pass the same check at once.

### Options considered
1. Default locking: reports block writers, and write skew is possible.
2. Read-committed snapshot, plus `UPDLOCK` on parent rows for checks that span rows, plus unique indexes for single-row rules.

### Decision
Option 2.
- **Read-committed snapshot:** enabled outside a transaction (`suppressTransaction: true` or the Migrator).
- **Row locks:** FryDelivery (allocation), HarvestGradeLine (sold kg) and NumberSequence (codes and receipt numbers) are locked with `FromSqlRaw … WITH (UPDLOCK, ROWLOCK)` inside the ABP unit of work.
- **RowVersion:** on ShrimpBatch, ProductionCycle, FryDelivery, Harvest and Sale.

### Why
Consistent reads, no blocking, and no over-allocation.

### Consequences
Positive:
- AC-23 holds under concurrent use.

Negative:
- Raw SQL for the locks must be reviewed carefully.

### Revisit when
Phase 2 moves to a different database or isolation model.

### Related links
- AC-23; spec "Concurrency and duplicates"

---

## Decision DEC-43: Expert review fixes

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
A full-stack review of spec v2.1 found designs that would fail or misbehave on ABP, EF Core or SQL Server.

### Options considered
1. Fix them during coding.
2. Fix them in the spec before coding.

### Decision
Option 2.
- **Unique indexes** are filtered on `IsDeleted = 0`, with explicit void fields.
- **Generated codes** (pond, cycle, batch, dispatch receipt) are stored once, using a locked NumberSequence. They are not cross-table computed columns.
- **Stock movements** link one way to their source.
- **Preparation rounds** get `UsedAt`.
- **Read-committed snapshot** is enabled outside a transaction.
- **Entity history** is enabled for the listed entities.
- **Background workers** run the scheduled checks.
- **Notifications** use the existing farm notification tables, with grouped water-quality alerts (DEC-45).
- **Cost** is taken from each lot.
- **CSV exports** escape formula characters.
- **Individual buyers** get a privacy notice.
- **Pond status** follows a defined precedence.
- **Angular pages** are zoneless-safe.
- **Column types:** `DateOnly` for farm dates and `datetime2` for timestamps.

### Why
These are cheap to fix on paper and costly once code exists.

### Consequences
Positive:
- Fewer rewrites.

Negative:
- None identified.

### Revisit when
Implementation finds a framework limitation.

### Related links
- Spec v2.2 changes; test checkpoint "Review fixes"

---

## Decision DEC-44: Template hardening

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
The generated template ships defaults that conflict with the spec and with basic security.

### Options considered
1. Keep the defaults and work around them.
2. Change them in Milestones 1 and 2.

### Decision
Option 2.

**Remove:**
- the Default tenant and the `admin`/`123qwe` passwords
- tenant user self-registration
- role editing and the template's host pages (replaced by System Administration)

**Change:**
- the "Change tenant" dialog becomes a Farm code field on the sign-in form
- the token becomes 4 hours
- the password policy (upper, lower, digit) and lockout (15 minutes) are already in place
- `Clock.Provider` is UTC, with FarmProfile.TimeZone as the only farm time zone (the ABP timing setting is unused)

**Limit and enable:**
- Swagger in Development only
- entity history for the listed entities

### Why
Every default left in place is either a security hole or a behavior the spec forbids.

### Consequences
Positive:
- A secure baseline that matches the spec.

Negative:
- Template upgrades must reapply these changes, but none are planned (DEC-05).

### Revisit when
The template is regenerated or upgraded.

### Related links
- Spec Section 2, "Template hardening"; roadmap Milestone 2

---

## Decision DEC-46: Reference and setup data details (migration step B)

Status: Accepted
Date: 2026-10-22
Owners: Capstone development team

### Context
Building step B showed details the spec left open: how a prefix's initials become a pond code when two prefixes share initials, what happens to the pond's old free-text name, when a hatchery short code may change, and how existing farms get the new permit categories.

### Options considered
1. Derive everything on the fly from names.
2. Store the short codes, keep the old data, and change existing farms only where it is safe.

### Decision
Option 2.
- **Pond prefixes** store a short code (1–6 letters, unique per farm), suggested from the initials and fixed once created. Pond code = short code + two-digit number ("GP-03"). The pond's name is not stored: it is the prefix name plus the number ("Grow-out Pond 3"). The number defaults to the next free one; prefix and number are fixed after creation.
- **Existing ponds** keep their codes. A code that already reads short code + number gets that prefix; any other gets a "Pond" (P) prefix and the next number. The old free-text name moves into the pond's notes ("Former name: …").
- **Hatchery short codes** are generated from the name's initials for existing hatcheries (a duplicate gets its last letter replaced) and can change only until a cycle uses the hatchery, because cycle codes include it.
- **Permits and Licenses**: existing farms' categories are renamed to the spec names and the missing categories are added with their presets, but existing presets stay in their category (no records move). New farms get the spec layout.
- **Size grades** are seeded with 30/40 to 100/120 plus any label already used on harvest lines.
- **Recommendation texts** are seeded as drafts for the adviser to review; the System Administrator edits them.
- **NumberSequence** takes numbers with one `MERGE … WITH (HOLDLOCK)` statement in the caller's transaction.

### Why
Codes that never change, no lost data, and no record moved without the Owner knowing.

### Consequences
Positive:
- Pond and cycle codes stay stable and readable.

Negative:
- An existing farm's permit presets may sit in an older category until the Owner moves them.
- A pond converted to the "Pond" prefix keeps a code like "P-01", which does not match its new name.

### Revisit when
The team wants existing ponds or presets renamed or moved; that is an Owner edit, not a migration.

### Related links
- Spec Section 5 (PondNamePrefix, Pond, Hatchery, PermitCategory, SizeGrade, NumberSequence); docs/gap-analysis.md conversions 8, 11, 12, 14

---

## Decision DEC-47: Production model details (migration step C)

Status: Accepted
Date: 2026-10-23
Owners: Capstone development team

### Context
Step C replaced Planned cycles and batches with fry deliveries, pond preparation rounds and the Create Batch (Stocking) stepper. Existing data and some code names needed rules the spec left open.

### Options considered
1. Rename everything to the spec's names and rebuild existing data by hand.
2. Keep the code's names where nothing user-visible changes, convert existing data by fixed rules, and keep old codes.

### Decision
Option 2.
- **Names in code:** the batch entity stays `PondBatch` (table `FpmsPondBatches`); screens say "Batch". The stocking count stays `PlCountStocked`.
- **Existing cycles** each get a fry delivery with the same id, status Received, PL received = Σ stocked, PL age and batch number from the old batch fields (the cycle code when missing or duplicated). Old cycle and batch codes are kept; new ones are generated ("2026-11-SBH-01", "-A").
- **Planned batches** are voided (soft-deleted, kept as history). Their preparation logs became the pond's open preparation round; preparation logs of stocked batches became used rounds. A Planned cycle left with no batch is voided too.
- **Failed cycles** become Active, or Closed when every batch is closed; batch failure fields moved to BatchFailure (reason "no reason given" when it was empty).
- **Pond area snapshot** for existing batches comes from the stored density when it differs from the current pond area, else the pond area. Transport mode = Other, time processed = not recorded.
- **Corrections:** Harvested and Failed batches accept new logs (corrections and notes) until Close Batch. Pond preparation can no longer be logged on a batch.
- **Mark Harvested** stays as a separate Owner action until step E makes the Total harvest do it.
- **PL age** may be empty only on converted deliveries; new deliveries require it.

### Why
No data is lost, codes printed on earlier records stay valid, and the change is limited to what users see.

### Consequences
Positive:
- Existing records keep working under the new model, and the conversion is repeatable.

Negative:
- Converted cycles have one delivery each even if the farm really received several.
- Records attached to a voided Planned batch are hidden with it; restore from backup if any are needed.

### Revisit when
The team wants the code names to match the spec exactly, or a farm reports a converted delivery that should be split.

### Related links
- Spec Section 5 (Production, Hatchery, fry, and stock); docs/gap-analysis.md conversions 1–3

---

## Decision DEC-48: Operations details (migration step D)

Status: Accepted
Date: 2026-10-23
Owners: Capstone development team

### Context
Step D replaced feeding rounds with AM/PM feeding sessions, treatments with chemical and supplement applications, and the seven mortality causes with three. Existing logs needed conversion rules, and a few behaviors the spec describes needed concrete choices.

### Options considered
1. Drop the old detail tables and keep only what maps cleanly.
2. Convert by fixed rules, keep the old detail tables as read-only archives, and keep the original values in text where the new model has no field.

### Decision
Option 2.
- **Feeding rounds → sessions (conversion 4):** a round before 12:00 farm time becomes AM, otherwise PM. Several rounds of one batch, day and session merge into one session; their usage movements (and reversals) move to the session, so feed totals and FCR do not change. Round number, method and tray fields are not carried over; adjustment notes and log notes become the session's notes. The old feeding logs are hidden with the void reason "Converted to a feeding session (step D)". `FpmsFeedingConversion_Archived` keeps the movement-to-log map.
- **Treatments → chemical and supplement applications (conversion 5):** the reason starts with the old intervention type ("Probiotic: …"); dosage and outcome are added to the log notes. Water pumping and water exchange without a product become general notes.
- **Mortality causes (conversion 6):** Disease keeps its disease name (WSSV, AHPND/EMS, "Other disease" or "Not specified"); Water quality stays; Stress, Cannibalism, Predation, Unknown and Other become Others with the old cause as the description.
- **Lot cost (conversion 10):** a lot's unit cost is its first receipt's unit cost; usage and adjustment movements carry their lot's cost; the moving average is dropped.
- **Archives:** the old tables are renamed `FpmsFeedingDetails_Archived` and `FpmsTreatmentDetails_Archived`, not dropped.
- **Feeding sessions:**
  - Their stock movements are timed 06:00 (AM) or 16:00 (PM) farm time on the feeding day.
  - Saving a session that already exists corrects it: the old usage is reversed and the new lots are drawn.
  - A Technician corrects only sessions they recorded.
  - One page, Operations → Feeding, records every pond of a cycle for a day; the batch page links to it.
- **Void:** Owners only, with a required reason; the reason is saved before the soft delete, because ABP reloads the row when it soft-deletes it. A voided session or log can be entered again.
- **Water-quality alerts:** one notification per pond per farm day; the dashboard groups that day's out-of-range readings of a pond into one row with Low/High labels.
- **Operations choice:** each user's last cycle and pond are remembered in the browser.
- **Drafts (AC-25):** log, feeding and preparation forms keep a browser draft keyed by farm and user, deleted on save, on discard, or after 24 hours. The harvest form gets one in step E.
- **Preparation entries** now carry a ClientRequestId (a step C omission); existing entries get a generated one.
- **Integrity:**
  - One reading per parameter per log (unique index).
  - A usage movement has a log or a feeding session as its source, never both (check constraint).
  - A rejected log saves nothing: all Reject rules are checked before the first write.

### Why
No feed, cost or health record is lost; indicators computed before and after the conversion match (the reference batch keeps FCR 1.2 and survival 71.25%).

### Consequences
Positive:
- Feeding entry matches the farm's AM/PM practice and supports several lots per session.
- The lot ledger names each movement's source (for example "PM feeding, 2026-10-22").

Negative:
- Feeding method and tray-check values are only in the archive table.
- Converted feeding sessions created from rounds after 12:00 that were really morning feeds (late entries) are labeled PM.

### Revisit when
The technician confirms structured fields for feeding (method, tray checks) or preparation, or the farm needs more than two feeding sessions a day.

### Related links
- Spec Section 5 (FeedingSession, StockMovement, ChemicalApplication, MortalityDetail); Section 6 (form drafts); docs/gap-analysis.md conversions 4–6 and 10

---

## Decision DEC-49: Entry-triggered checks warn inline; notify only for time-triggered events

Status: Accepted
Date: 2026-10-25
Owners: Capstone development team
Supersedes: the water-quality and stock notification parts of DEC-12 and the spec's Notifications row

### Context
Every record is logged by hand. The person entering a reading already sees the inline flag and recommendation. A notification repeats it, and for a late entry it arrives days after the fact.

### Options considered
1. Keep notifications for every flagged entry (current step D build).
2. Warn inline at entry, count in dashboard summaries and reports, and notify only for events nobody types: permit expiry and operational alerts.

### Decision
Option 2. Entry-triggered: water quality out of range, high mortality, feeding spikes, expired lot used, density outside its band, stock below zero. Time-triggered (notified): permit expiry; backup, disk and certificate alerts. Low stock and lots expiring soon are dashboard lists.

### Consequences
Positive:
- No stale alerts from late entries; fewer notifications to ignore.
- The panel's request for recommendations beyond thresholds is still met inline.

Negative:
- The step D grouped water-quality notifications are retired (code change in step F).
- Owners must look at the dashboard and reports to see entry-triggered problems.

---

## Decision DEC-50: Daily log completeness and late entry

Status: Accepted; amended by DEC-66 (2026-10-26): entries must fall within the batch's life, and histories always show the recorded time
Date: 2026-10-25
Owners: Capstone development team
Revises: DEC-34 ("a session that was not fed has no row")

### Context
With manual logging, a missing feeding row can mean "not fed" or "not logged yet". Staff may log at the end of the day, week or later.

### Decision
- FeedingSession gets Status (Fed, NotFed). NotFed has no stock movement.
- Daily records (AM and PM feeding; water quality once a day) appear in a **Daily log status** view as logged, Not fed or blank. Blank is neutral, never "overdue". Event records (mortality, growth sampling, chemicals, harvest) show the time since the last log instead.
- Close Batch lists blank feeding and water days before the confirmation.
- Late entry has no cutoff while the batch is not Closed. No late badge.
- This is a status view, not the "Today's tasks" removed by DEC-31: nothing is scheduled or assigned.

### Consequences
Positive:
- Owners can see gaps; closing too early is caught.

Negative:
- One more choice in the feeding sheet; a schema change to FeedingSession.

---

## Decision DEC-51: Reject logs dated after the Total harvest

Status: Accepted
Date: 2026-10-25
Owners: Capstone development team

### Context
Harvested batches accept corrections until Close Batch, so a late entry could be dated after the Total harvest and count feed in a finished batch's FCR.

### Decision
Reject any log or feeding session dated after the batch's Total harvest date. Salvage records of a Failed batch are exempt.

### Consequences
Positive: final indicators cannot be distorted by misdated entries.
Negative: an entry with a wrong date must be corrected before saving.

---

## Decision DEC-52: Batch snapshots and density bands as reference data

Status: Accepted; amended by DEC-65 (2026-10-26): bands per construction type (no Earthen/Lined grouping); flag values Within, Below, Above
Date: 2026-10-25
Owners: Capstone development team
Refines: DEC-17 and the density rule of DEC-35

### Context
Farming system and construction type are read live from the pond and farm. An upgraded pond (for example earthen to HDPE-lined) would change how old batches are judged, which contradicts the rule already applied to pond area and water flags.

### Decision
- ShrimpBatch stores FarmingSystemAtStocking, ConstructionTypeAtStocking and DensityFlag (Within, Below, Above, BetweenBands) at stocking.
- Density bands move to host reference data (DensityBand: farming system, construction group Earthen or Lined, min and max PL/m², source). Seeded with the manuscript bands until DEC-56 is decided.
- Warning only, never block. A major rebuild may also be recorded by retiring the pond and creating a new one.

### Consequences
Positive: history is stable; bands can follow PNS/BAFS 197:2025 without code changes.
Negative: a migration backfills existing batches from current pond values (best available).

---

## Decision DEC-53: Estimated survival drives remaining population and biomass

Status: Accepted (confirm the method with the adviser)
Date: 2026-10-25
Owners: Capstone development team

### Context
Remaining population was stocking count minus logged mortality minus harvested pieces. Most dead shrimp are never seen, so remaining population and biomass are overstated and FCR to date looks better than it is. InitialSurvivalEstimatePct was collected but unused.

### Decision
GrowthSamplingDetail gets EstimatedSurvivalPct (optional). With an estimate, remaining = StockingCount × latest estimate − mortality logged after that sample − pieces harvested after it. Without one, the old formula applies. The batch shows which basis is used. Final survival (from harvested pieces) is unchanged.

### Consequences
Positive: more realistic biomass and FCR to date.
Negative: depends on staff estimates; the reference batch test must cover both bases.

---

## Decision DEC-54: One farm-wide daily feeding sheet; pond-first operations

Status: Accepted, provisional (revisit after partner-farm feedback)
Date: 2026-10-25
Owners: Capstone development team

### Context
The feeding sheet is one page per cycle and day. With two deliveries running, a technician walking every pond opens two sheets. Technicians think in ponds, not cycles.

### Decision
One daily sheet lists every open batch on the farm, grouped by pond, with the cycle and batch code shown. Operations choose the pond first. A logged cell shows kg, lot, who and when, and opens for editing only on request.

### Consequences
Positive: one morning round, one page; overwriting another person's entry needs a deliberate Edit.
Negative: changes the step D feeding page and Journey 4.

---

## Decision DEC-55: Step E additions (transport, dead at harvest, BFAR number)

Status: Accepted
Date: 2026-10-25
Owners: Capstone development team

### Context
PNS/BAFS 338:2022 and 135:2025 (8.4.2.6) expect transport details and a Local Transport Permit for shipments; the Shrimp Farmers' Manual form records mortalities during harvest.

### Decision
Sale gets optional Transporter, DriverName, PlateNo, LoadedAt, Destination, LocalTransportPermitNo and TemperatureNote. Harvest gets optional DeadAtHarvest. The dispatch receipt prints the farm's BFAR registration number from a current permit record.

### Consequences
Positive: covers the traceability transport gap while step E is open.
Negative: more optional fields; permit numbers are typed, not validated.

---

## Decision DEC-56: Water ranges and density bands from PNS/BAFS 197:2025

Status: Accepted 2026-10-26 as defaults (verify values against the PDF; adviser sign-off). Nitrate 0.6–1.2 ppm is added from the same table; TAN and nitrate flag only high values.
Date: 2026-10-25

DEC-12 cites PNS/BAFS 197:2017, now replaced. Proposed vannamei values (Annex B): DO ≥ 4 ppm; temperature 25–30 °C; pH 7.5–9.0; salinity 15–25 ppt; unionized ammonia ≤ 0.2 ppm (total 0.1–1.0); nitrite ≤ 0.5 ppm; alkalinity 100–200 ppm. Density (Annex C): extensive 1–30; semi-intensive 40–60; intensive 70–90 (earthen) or 100–140 (lined) PL/m². Data-only change via ParameterDefinition and DensityBand; stored flags keep history.

---

## Decision DEC-57: Treatment record with withdrawal period and banned-substance list

Status: Accepted 2026-10-26, warning only. Amended 2026-10-26: the banned-substance list and its warning are dropped (not needed for the pilot); the item's active ingredient stays as plain information.
Date: 2026-10-25

PNS/BAFS 135:2025 (9.12, 9.13, Annex A), 338:2022 and the explanatory manual expect dosage, duration, withdrawal compliance and prescription control. Proposal: InventoryItem gets ActiveIngredient and DefaultWithdrawalDays; ChemicalApplication gets a structured type, Dosage, Method, EndDate, WithdrawalDays (prefilled) and PrescriptionRef; safe harvest date computed on read; a host BannedSubstance list seeded from 135:2025 Annex A warns on a matching ingredient; harvest before a safe harvest date warns. Not a protocol (DEC-31 stands).

---

## Decision DEC-58: Owner-editable Farm Standards

Status: Accepted 2026-10-26. Also holds the DEC-63 stocking window and the buyer weight-difference threshold (DEC-67).
Date: 2026-10-25

One settings page with values, not workflows: farm overrides of water ranges, density bands and an optional per-pond design maximum density, feeding and mortality thresholds, which alert lists show, expiring-soon days. Defaults from the standards with the source shown, "Reset to standard", and a "differs from standard" badge. Changes apply forward only; Owners edit, Technicians read. Offered as a step in the onboarding checklist. Supersedes DEC-12's host-only ranges if accepted.

---

## Decision DEC-59: PL health certificate on the delivery; dead-at-stocking count

Status: Accepted 2026-10-26
Date: 2026-10-25

FryDelivery gets PlHealthCertificateNo and an optional TransportPermitNo; ShrimpBatch gets an optional DeadAtStocking count (Shrimp Farmers' Manual stocking form).

---

## Decision DEC-60: Top-up stocking and several deliveries per batch

Status: Rejected 2026-10-26: the partner farm stocks each pond once from one delivery; no nursery transfers (DEC-63)
Date: 2026-10-25

The manual's form separates initial, replenishment and additional stocking. DEC-08 allows one delivery per cycle and one stocking event per batch. If the farm tops up ponds, add a stocking table (batch, delivery, count, date, timing) and revise DEC-08. Decide after the farm answers.

---

## Decision DEC-61: Feeding sessions per day

Status: Proposed 2026-11-13 (needs adviser sign-off); built on `feature/flexible-feeding`, not compiled or run
Date: 2026-10-25 (opened), 2026-11-13 (decided)
Related: DEC-50, DEC-54, DEC-68, DEC-69, DEC-71

### Context
The system recorded feeding as an AM and a PM session. The partner farm's grow-out logbook (one cycle, stocked March 2026, harvested June 13, 2026) shows four feedings a day, at 6 AM, 10 AM, 2 PM and 6 PM, with the same kilograms at each. The farm uses one manufacturer's feed codes by growth stage (Uni-President Nu Ri N310 to N315) plus a powder ("fry mash") from another brand, and mixes two codes for a few days when moving to the next code. The farm owner confirmed the mixing but not how it is measured.

### Options considered
1. Keep AM/PM: does not match the farm; four feedings would be squeezed into two rows.
2. Fixed four feedings: matches this farm, but not farms that feed three or five times.
3. Numbered feedings with a feeding schedule set per farm (chosen).
4. Fully free-form feedings per day: most flexible, but the log calendar and Close Batch could no longer say what is missing.

### Decision
Option 3.
- **Feeding number.** `FeedingSession.Session` is the feeding's number in the day, 1 to 8, instead of AM or PM. It stays the key (unique per batch, day and number). Old rows keep their values: AM was 1 and PM was 2.
- **Feeding schedule.** `FarmProfile.FeedingTimes` holds the farm's usual feeding times, "HH:mm" separated by commas, 1 to 8 of them, from earliest to latest. The number of times is the number of feedings a day. Default `06:00,10:00,14:00,18:00`. The Owner edits it on the farm profile; left out of an update, it is kept; blank restores the default.
- **Feeding sheet.** One slot per scheduled feeding, with the usual time as a hint. The typed time of feeding stays optional (DEC-71). A feeding logged beyond the schedule (for example after the schedule was shortened) still shows as an extra slot.
- **Fewer feedings on a day.** A skipped feeding is marked Not fed with a reason (quick picks: Molting, Rain / weather, Low DO, Treatment, Tray not cleared, Power outage, or typed text); it counts as logged and draws no stock. A schedule that changes for a stretch of days is changed on the farm profile.
- **Log calendar, Daily log status, Close Batch, dashboard.** A day's daily records are one per scheduled feeding plus water quality. Blank and Not fed counts are per feeding. Blank stays neutral (DEC-50, DEC-69).
- **Stock movement time.** The typed time of feeding, else the schedule's time for that feeding, else one hour after the last scheduled time. This replaces the fixed 06:00 and 16:00 of DEC-71.
- **Mixing feeds** needs no change: a session already takes one or more feed lots with their own kilograms. When the farm mixes by rough scoop, staff enter an estimated split.
- **Feed codes** need no change: each code (N310 to N315, the other brand's powder) is a feed inventory item with Brand, ProductName and FeedType (for example powder, crumble or pellet).
- **Sample farm.** rkabubba-aqua uses the partner farm's feeds: a fry mash powder (brand still to confirm, DOC 1–3), then Nu Ri N310 (DOC 4–7), N311 (8–14), N312 (15–20), N313 (21–40), N314 (41–60) and N315 (61–74), with the first two days of each new code mixed half and half with the previous one. Pack sizes follow the farm's logbook (10 kg up to N312, 20 kg after); costs and BAI numbers are placeholders.
- **Labels.** "Feeding 1", "Feeding 2" … on screens, in the CSV export ("Feeding" column) and in the stock ledger ("Feeding 2, 2026-11-13"). The printable feeding log sheet has one column per scheduled feeding, like the farm's logbook.

### Scalability plan (not in this change)
- A "total kg only" entry for mixing by rough scoop, without kilograms per feed (changes how stock is drawn).
- A farm setting that hides stock screens for farms that do not keep feed stock.
- A schedule per pond, and a feed-code change suggestion from ABW using each code's size range.

### Consequences
Positive: matches the partner farm's four feedings and other farms' schedules without a code change; old AM/PM data keeps its meaning; no new tables.
Negative: a change to the session key's meaning, the daily status and calendar shapes (`Am`/`Pm` became a `Feedings` list) and the farm profile; a farm with more feedings shows more blanks until staff log every feeding. The specification (docs/Capstone-Planning.md) is updated. Not compiled or run: needs `dotnet build`, the tests and a check of the feeding sheet, calendar and Close Batch, then a fresh migration and database (the Migrations folder is generated per Codespace).

---

## Decision DEC-62: Health milestone hints by DOC

Status: Superseded by DEC-138
Date: 2026-10-25

Historical decision. The display-only PCR timing hint was removed by DEC-138; the batch page no longer suggests or schedules health tests.

---

## Decision DEC-63: Stocking window and Finish stocking

Status: Accepted
Date: 2026-10-26
Owners: Capstone development team
Amends: DEC-09 (Journey 3 "same day or later"); settles DEC-60

### Context
A fry delivery is often split across several ponds, but each pond is stocked once, with a hand count, and there are no nursery transfers or top-ups. Logging is manual and often happens at the end of the day or later, so checks against today's date would block honest entries. Mixing up an older delivery with a new one is the real risk. PL left over in a delivery was never accounted for.

### Options considered
1. Leave stocking open-ended ("same day or later"), as v2.5 does.
2. Limit stocking relative to today's date.
3. Limit stocking relative to the delivery's received date, and close the delivery explicitly.

### Decision
Option 3.
- **Stocking window:** a stocking date must fall between the delivery's received date and the end of the stocking window. The window is a Farm Standards setting, default 1 day †, range 0–3. It is checked against the delivery's date, never against today.
- **Delivery picker:** lists only Received, open deliveries, newest first, each with its received date ("6 days ago") and PL left. Deliveries past their window are hidden behind "Show older deliveries".
- **Review step:** names the delivery and its received date, with a confirmation tick.
- **Finish stocking:** the Owner records any PL not stocked, with a reason: dead on arrival, discarded, returned, or count difference (FryDeliveryShortfall). After that, PL received = Σ stocking counts + Σ not stocked, and the delivery can't be used again.
- **Dashboard:** a delivery still open after its window shows "Finish stocking" on the Owner's dashboard.

### Why
- Late entry keeps working.
- A mismatched delivery is caught by its own dates.
- Every PL received is accounted for.

### Consequences
Positive:
- The PL received always adds up.
- An old delivery can't be picked by mistake.

Negative:
- One more Owner action per delivery.
- The default window needs confirming with the partner farm.

### Revisit when
The partner farm reports stocking more than a day after arrival.

### Related links
- Spec Journey 3, AC-08 to AC-10, rules catalog (Stocking)

---

## Decision DEC-64: Owner reopening and cycle outcome

Status: Accepted
Date: 2026-10-26
Owners: Capstone development team
Amends: DEC-10, DEC-47

### Context
Errors are sometimes found after Close Batch. DEC-10 allowed no reopening, which leaves wrong final indicators in place. A cycle in which every pond failed was closed exactly like a successful one.

### Options considered
1. Never editable.
2. The Owner reopens with a reason.
3. Corrections as separate adjustment entries.

### Decision
Option 2.
- **Who and how:** the Owner can reopen a Closed batch or cycle with a required reason (ReopenEvent). The reopening is shown in the record's history and the activity log.
- **Batch:** a reopened batch returns to Failed if it has a BatchFailure, otherwise to Harvested. Re-closing recomputes the final indicators.
- **Cycle first:** a batch in a Closed cycle can be reopened only after the cycle is reopened.
- **Cycle outcome:** at Close Production Cycle the Owner confirms the outcome, Completed or Failed. It is pre-selected as Failed when every batch failed, and the Owner can change it. The outcome is a field, not a new status.

### Why
Corrections stay possible with an audit trail, and reports can tell failed cycles from completed ones without automatic decisions.

### Consequences
Positive:
- Fixable mistakes.
- Clearer reports.

Negative:
- Indicators of a reopened batch can change; reports show the latest values.

### Related links
- AC-16, AC-17

---

## Decision DEC-65: Farming systems, construction types and density bands

Status: Accepted
Date: 2026-10-26
Owners: Capstone development team
Amends: DEC-17, DEC-52; uses DEC-56

### Context
The density bands in PNS/BAFS 197:2025 Annex C cover extensive, semi-intensive and intensive culture, with earthen and lined values for intensive. v2.5 also had a super-intensive farming system and an "Other" construction type with no band. It also grouped concrete and HDPE-lined ponds together and treated densities between bands as information only.

### Decision
- **Farming systems:** Extensive, Semi-intensive and Intensive. Super-intensive is removed.
- **Construction types:** Earthen, Concrete and HDPE-lined. Other is removed.
- **Bands:** one row per farming system and construction type (DensityBand, host defaults, each with its source; farm overrides via DEC-58). The defaults are 1–30 (extensive), 40–60 (semi-intensive), and 70–90 (intensive, earthen) or 100–140 (intensive, concrete or HDPE-lined).
- **Density check:** density = counted PL ÷ pond area at stocking, shown live in the stepper. Outside the pond's band it warns and is stored as DensityFlag Below or Above; a density between two systems' bands is simply outside and warns. It never blocks.
- **Pond warning rule:** extensive in a concrete pond, or extensive in an HDPE-lined pond.

### Why
Every pond lands in a band from the current standard. Stocking is often entered after the fact, so a block would force false counts.

### Consequences
Positive:
- Density warnings match the standard.

Negative:
- Existing ponds or farms set to super-intensive or Other must be reassigned in a reviewed migration.

### Revisit when
The adviser gives separate values for concrete ponds, or bands for another system.

---

## Decision DEC-66: Logs within the batch's life; recorded time shown

Status: Accepted
Date: 2026-10-26
Owners: Capstone development team
Amends: DEC-50

### Context
Logs and feeding sessions could be dated before the batch was stocked, which would count feed and mortality that don't belong to it. A "late entry" label was considered but contradicts DEC-50's "no late badge", and the right threshold is unknown.

### Decision
- **Date limits:** reject a log or feeding session dated before the batch's stocking date. DEC-51 already rejects dates after the Total harvest.
- **Recorded time:** every history shows the event date together with when and by whom it was recorded, for example "Oct 20 · recorded Oct 27, 9:10 AM by Ana".
- **No late label:** DEC-50's "no late badge, no cutoff" stays.

### Consequences
Positive:
- Indicators can't include entries from outside the batch's life.
- The Owner can see what was entered late without a threshold.

Negative:
- A mistyped date must be fixed before saving.

---

## Decision DEC-67: Harvest and sales options

Status: Accepted; buyer re-weighing for new sales amended by DEC-148
Date: 2026-10-26
Owners: Capstone development team
Keeps: DEC-15, DEC-16

### Context
The team could not yet confirm how the partner farm grades, weighs, prices and collects payment. Each option was chosen so that it costs nothing if unused and works either way.

### Decision
- **Ungraded shrimp:** an "Ungraded / mixed" size grade (no count range) is seeded, so an ungraded remainder can be sold. Its pieces are estimated from ABW.
- **Buyer re-weighing:** DEC-148 replaces this input for new sales. SaleLine.BuyerAcceptedKg remains on historical sales, and receipts and reports preserve the recorded value.
- **Harvest not sold:** HarvestDisposal records kg and a reason (staff or home use, given away, spoiled or lost, other). Σ sold kg + Σ not-sold kg ≤ the harvest's total kg, and Close Batch lists kg neither sold nor accounted for.
- **Price:** stays required on the sale and editable afterwards. A price set later by the buyer is an edit.
- **Credit:** Sale.DueDate is optional. An unpaid or partly paid sale past its due date shows Overdue.
- **DEC-15 kept:** cost results are labeled "margin over feed, chemicals and PL".

### Consequences
Positive:
- Harvested kg can be fully accounted for.
- Real-world buyer practices fit without new workflows.

Negative:
- More optional fields.
- Historical revenue and FCR can use different weights: saved buyer kg for revenue, farm kg for FCR. New sales use harvested kg for both.

### Revisit when
The partner farm answers the remaining sales questions in roadmap.md.

---

## Decision DEC-148: Total harvested kg sets new sale amounts

Status: Accepted (2026-11-29)
Date: 2026-11-29
Owners: Capstone development team
Supersedes: DEC-67 buyer re-weighing and DEC-68 revenue rule for new sales

### Context
The Record sale workflow should use the harvested farm weight for amounts and should not ask staff to enter a separate buyer weight. Previously recorded buyer weights remain necessary for historical sales and reports.

### Decision
- Record sale has one required quantity field, "Total Harvested kg", bound to SaleLine.Kg. It no longer accepts buyer weight for new sales.
- New sale amounts and revenue use harvested kg multiplied by price per kg.
- Existing SaleLine.BuyerAcceptedKg values are preserved when an existing sale is edited, are not exposed as an editable field, and continue to support historical amounts, receipts and reports. New lines on an edited sale have no buyer weight.
- No schema change or data migration is made.

### Consequences
Positive:
- New sale amounts consistently use the harvested quantity.
- Existing buyer-weight history and reporting remain intact.

Negative:
- Legacy sales may continue to calculate their historical amount from a saved buyer weight.

### Revisit when
The partner farm requests buyer re-weighing on new sales again.

---

## Decision DEC-149: Ponds are grow-out only and use maximum depth

Status: Accepted
Date: 2026-11-29
Owners: Capstone development team

### Context
All ponds on a farm are used for grow-out production. Recording a per-pond purpose allows distinctions that do not apply to the farm's operation. Average depth is also no longer required; the farm uses maximum depth as its single depth measurement.

### Decision
- Remove pond purpose from the pond entity, API, validation, user interface, exports and development/test data. Every pond is inherently available for grow-out stocking subject to its status, preparation and batch rules.
- Remove average depth from pond data and validation. Require a positive maximum depth; dimensions show area and maximum depth only.
- The final Ponds table columns are Pond ID, Status · batch, Construction, Dimensions (area × maximum depth), and Farming system.
- Do not add an in-place EF migration in this development repository, which intentionally ignores migration files and rebuilds databases from the current model. Existing databases must be rebuilt under this repository's development workflow.

### Consequences
Positive:
- Pond records, forms, exports and stocking rules no longer imply unsupported purpose or average-depth distinctions.
- The maximum-depth rule is consistent across the pond UI and model.

Negative:
- Rebuilding a development database discards its existing data; this change does not upgrade a database in place.

### Revisit when
The farm needs non-grow-out ponds or a production database upgrade path is added to this repository.

---

## Decision DEC-68: Inventory and indicator rules

Status: Accepted
Date: 2026-10-26
Owners: Capstone development team
Keeps: DEC-15, DEC-53

### Decision
- **Lot pre-selection:** the earliest-expiring lot with stock is pre-selected on feeding and chemical forms, and staff can change it.
- **Pack size:** InventoryItem.PackSize is optional, for example 25 kg per bag. A receipt can be entered in packs and is stored in the base unit.
- **Survival:** survival = harvested pieces ÷ stocking count (the hand count of PL actually stocked). Dead at stocking (DEC-59) is shown separately.
- **Delivery cost:** the whole delivery cost is shared by stocking count, including PL recorded as not stocked (DEC-63).
- **Revenue and FCR:** new sale revenue uses harvested kg; FCR and yield use farm-weighed harvest kg. Legacy buyer weights remain available to historical reporting (DEC-148).
- **Warnings only:** an expired lot and negative stock warn, because late entry often logs usage before the receipt.

### Consequences
Positive:
- Less spoiled feed.
- Faster receipts.
- Cost reflects everything the farm paid for.

Negative:
- Pack sizes must be set per item.

---

## Decision DEC-69: Batch log calendar and closing with blank days

Status: Accepted 2026-10-27 (the calendar is built on branch feature/batch-log-calendar; not yet built or run on a machine with .NET)
Date: 2026-10-27
Owners: Capstone development team
Amends: DEC-50

### Context
DEC-50's Daily log status view shows only the last 1 to 31 days of open batches, and Close Batch lists blank days once, at the end. Nobody can see a batch's whole record at a glance, and closed batches cannot be reviewed for gaps. Close Batch only warns, so a batch can be closed with missing days and then becomes read-only. Staff at the ponds may enter paper sheets later because of weak Wi-Fi (printable log sheets), so a hard rule has a cost.

### Decision
- **Log calendar:** the Batch detail page shows one square per farm-local day from the stocking date to the end of culture (Total harvest date, failure date or today), in week columns like a contribution calendar. It also works for Closed batches.
- **Colour:** amber when none of the three daily records is in; light to dark green for 1, 2 or all 3 of AM feeding, PM feeding and water quality. Not fed counts as logged. Gaps are amber on purpose, so they stand out.
- **Event markers:** a dot on days with a mortality, growth sampling or chemical entry. These are event records, so they never count as missing.
- **Click through:** an open batch's day opens the feeding sheet for that batch and date. Closed batches are not clickable.
- **Source of truth:** the per-day status comes from the same service as Close Batch (DEC-50). No new tables. New endpoint: Batch.GetLogCalendar.
- **Still a status view:** blank stays neutral, never "overdue". Nothing is scheduled or assigned, so DEC-31 stands.
- **Closing with blank days:** unchanged. Close Batch keeps DEC-50's rule: it lists the blank days and still allows closing. Blocking, or blocking with an Owner override and reason, was considered and rejected because staff may enter paper sheets later when Wi-Fi at the ponds is weak. Can be revisited after partner-farm feedback.

### Consequences
Positive:
- Owners can see every gap in a batch's life and find them before closing.
- Closed batches can be reviewed after the fact.
- No new data to enter and no schema change.

Negative:
- A long cycle shows many squares and scrolls sideways on a phone.
- A day link only opens the feeding sheet; a missing water-quality entry is added from the Logbook.
- A batch can still be closed with blank days; the calendar and the Close Batch list only warn.

---


## Decision DEC-70: Optional SFSC number on the fry delivery

Status: Accepted 2026-10-31 (branch feature/sfsc-feeding-time-trace; backend built and 224 of 224 tests passed in a Codespace on 2026-10-31; screens not yet checked). The adviser and partner farm should confirm that the certificate is still issued and checked.
Date: 2026-10-31
Owners: Capstone development team
Builds on: DEC-59

### Context
BFAR FAO 225-1 s.2007 requires a grow-out farm to hold a Shrimp Fry Source Certification (SFSC) for its fry. The SFSC states the farm registration number, operator, location, pond area, stocking density and stocking date. The order says that without it the final shrimp product can be confiscated. The 2026 draft BFAR Administrative Circular (marked "draft for pubcon", not in force) keeps the rule in Sec. 10(g) and would add a Domestic Transport Permit for in-country PL movement (Sec. 9(h)). The repository had no SFSC field. The delivery held the PL health certificate and transport permit numbers (DEC-59); the hatchery held its accreditation number.

### Options considered
1. Do nothing: the farm keeps the paper SFSC and traceability to the certificate is lost.
2. An optional text field on the delivery, shown on the batch page, the trace report and the dispatch receipt. Same pattern as DEC-59.
3. A full certificate record with issue date, expiry and a scan. More than the rule needs; no file attachments are planned.

### Decision
Option 2. `FryDelivery.SfscNo` (text, up to 100 characters, optional, not validated). It is entered on Log Fries and Edit delivery, shown on the Batch detail page, printed on the dispatch receipt (the distinct SFSC numbers of the deliveries behind the sold batches), listed in the delivery CSV export and shown on the trace report (DEC-72). The delivery's "Transport permit no." is relabelled "Transport permit (DTP/LTP)". Never required and never blocking (flag-never-block).

### Consequences
Positive:
- Closes the FAO 225-1 gap with one nullable column and no new table.
- An inspection or recall can follow a harvest back to its fry certificate.

Negative:
- The number is typed by hand and not checked.
- If the draft circular is never issued, or the region does not ask for the SFSC, the field stays empty.
- Migrations are generated per Codespace, so the new column appears in the next generated Initial migration.

### Open question: enforcing the SFSC (on hold, 2026-10-31)
FAO 225-1 requires the farm to hold the certificate, but the field stays optional because of flag-never-block and because the paper often reaches the farm after the fry. Today a missing SFSC is silent. Options, lightest first, none built:
1. Warn at stocking when the delivery has no SFSC.
2. Warn at sale when a sold batch's delivery has no SFSC (the point where confiscation becomes a risk).
3. List "SFSC not recorded" at Close Batch and mark it on the trace report.
4. A dashboard list of deliveries still missing an SFSC.
5. A Farm Standards switch, "Require SFSC before stocking" (warn when off, block when on). This is the only option that blocks and would need its own decision as an exception to flag-never-block.

Where the SFSC lives: it stays on the fry delivery, not under Permits and Licenses. It is one hatchery-issued certificate per shipment with no meaningful expiry, and its value is the link to the delivery, batch, harvest and sale. A permit record has no such link and its expiry and renewal features do not fit.

Related, now done: the farm's own BFAR Farm Certification belongs under Permits and Licenses and was added as a required preset (DEC-74).

The team's lean is 1 to 3, adding 5 only if the region checks the SFSC strictly. Waiting on:
- Adviser: is the SFSC still checked in the region and by whom; is a warning enough or should a farm be able to block stocking; is the draft circular (which keeps the rule) expected soon.
- Partner farm: does an SFSC come with every delivery, and with the fry or later; who keeps it; has a buyer, processor or BFAR asked for it.
- Adviser and partner farm: does the farm hold an FAO 225-1 accreditation (Farm Certification) today, with what number and expiry; should the preset stay required (DEC-74)?

---

## Decision DEC-71: Optional time of feeding on a feeding session

Status: Accepted 2026-10-31 (branch feature/sfsc-feeding-time-trace; backend built and 224 of 224 tests passed in a Codespace on 2026-10-31; screens not yet checked)
Date: 2026-10-31
Owners: Capstone development team
Related: DEC-50, DEC-61, DEC-66

### Context
PNS/BAFS 338:2022 Annex B asks the grow-out feeding log for the time of feeding. `FeedingSession` stored the feed date and AM or PM only. The entry's recorded time is when it was saved, which is wrong when staff log late, and late logging is allowed (DEC-66). DEC-61 (more feeding sessions per day) is waiting on the partner farm and would change the session key; this change does not.

### Options considered
1. Leave AM/PM only and treat the recorded time as an approximation: wrong for late entries.
2. An optional time of day typed by the user on each session; AM/PM stays the key.
3. Make sessions per day configurable now: larger change, waiting on the farm.

### Decision
Option 2. `FeedingSession.FedAtTime` is optional text in farm-local 24-hour "HH:mm" (a malformed value is rejected with a message; a blank is fine). It is entered per Fed session on the feeding sheet ("Time fed (optional)"), ignored and cleared for Not fed sessions, saved again when a session is corrected, shown in the session history and the feeding CSV export. AM/PM and the typed time are not cross-checked, so a 1 pm feeding marked AM saves as typed. A blank time still counts as logged on the log calendar and in Close Batch (DEC-50, DEC-69). The session key and the one-session-per-AM/PM rule are unchanged. Stock movement times stay at the fixed 06:00 and 16:00. (Replaced by DEC-61: the typed time, else the farm's schedule.)

### Consequences
Positive:
- Closes the 338:2022 feeding-time gap for farms that enter it, correct for late entries.
- One nullable column, no key change.

Negative:
- One more optional field at the ponds.
- The time is stored as text so it passes through the API without a time-type converter.

---

## Decision DEC-72: Trace report for one batch

Status: Accepted 2026-10-31 (branch feature/sfsc-feeding-time-trace; backend built and 224 of 224 tests passed in a Codespace on 2026-10-31; screens not yet checked). The adviser should confirm that a per-batch sheet is enough for an inspection.
Date: 2026-10-31
Owners: Capstone development team
Related: DEC-55, DEC-57, DEC-59, DEC-67, DEC-70, DEC-71

### Context
PNS/BAFS 338:2022 asks for one step back and one step forward. The links already exist in the data (hatchery, delivery, cycle, batch, feeding and chemical lots, harvest grade, sale, buyer), but no screen showed the chain, so an inspection, a buyer complaint or a recall meant opening many screens.

### Options considered
1. No report; open each screen.
2. A read-only trace sheet per batch, reached from the Batch detail page.
3. Also a reverse lookup from a feed or chemical lot to the batches that used it.

### Decision
Option 2. A new Owner report, "Trace" on the Batch detail page (`/app/reports/trace/:id`, service `Trace.GetBatchTrace`, permission Farm.Reports). It shows: the fry source (hatchery, accreditation, hatchery batch number, delivery, PL health certificate, SFSC, transport permit); the pond and stocking snapshot (DEC-52); feed lots with supplier, lot, first and last day fed and kg; chemical and supplement applications with lot, supplier, quantity, reason, dosage, method, withdrawal days and earliest safe harvest date; each harvest with its size grades; each sale with buyer, receipt, grade, farm kg, buyer's accepted kg and transport details; not-sold entries; and the harvested, sold, not-sold and not-accounted-for kg. It is printable. No table is added and nothing is written. Missing optional data shows "Not recorded". Voided logs, feeding sessions and sales are not listed (the activity log keeps them). The lot-to-batch reverse lookup (option 3) is a follow-up.

### Consequences
Positive:
- One sheet answers an inspection or recall question for a batch, without new data entry.
- Reads existing records in the tenant, so farm isolation holds.

Negative:
- A long cycle produces a long sheet; feed is grouped by lot, not listed per session.
- Feeding time appears only in the feeding history; the trace sheet shows the session counts.
- Not yet run against real data; the spec's reference batch should be used to check the figures.

---


## Decision DEC-73: Flagged stock lots shown at Close Batch and on the trace report

Status: Accepted 2026-10-31 (branch feature/sfsc-feeding-time-trace; backend built and 224 of 224 tests passed in a Codespace on 2026-10-31; screens not yet checked)
Date: 2026-10-31
Owners: Capstone development team
Related: DEC-49, DEC-69, DEC-72

### Context
A feeding or chemical application that uses more than a lot has on hand still saves, takes the lot below zero and flags it for reconciliation (flag-never-block). The flag showed only on the dashboard stock list and the Stock page, and DEC-49 sends no notification for entry checks, so a flagged lot could stay unnoticed while batches were closed and traced.

### Options considered
1. Leave it on the dashboard and Stock page only.
2. List flagged lots at Close Batch and mark them on the trace report.
3. A badge on the Stock menu item.
4. A time-triggered Owner reminder when a lot stays flagged for N days.

### Decision
Option 2. Close Batch lists the feed and chemical lots the batch drew from that are still flagged, beside the blank-day and not-accounted-for kg warnings, and still allows closing. The trace report marks a flagged lot "stock not reconciled". Read-only: no new table. Options 3 and 4 are left for later; option 4 would fit DEC-49 as a † threshold in Farm Standards.

### Consequences
Positive:
- The flag appears where records are checked, with no new notification.
- A trace sheet no longer presents a lot's kg as reliable when its stock is flagged.

Negative:
- A flag cleared later removes the warning, so the sheet reflects the current flag, not the state at the time of the feeding.
- A lot flagged for another batch's shortfall also shows here if this batch drew from it.

---

## Decision DEC-74: BFAR Shrimp Grow-out Farm Certification as a required permit preset

Status: Accepted 2026-10-31 (merged to main via PR #1)
Date: 2026-10-31
Owners: Capstone development team
Related: DEC-18, DEC-70

### Context
BFAR FAO 225-1 s.2007 requires grow-out farms to be accredited, valid for 3 years. The 2026 draft BFAR Administrative Circular (marked "draft for pubcon", not in force) replaces this with a Farm Certification (FC) through GAqP certification against the PNS for penaeid shrimp grow-out, valid 3 years with yearly monitoring and verification (Sec. 10). The farm's own certification belongs under Permits and Licenses; the SFSC does not (DEC-70). The system had no preset for it.

### Options considered
1. Leave it to a custom title.
2. A seeded preset, not required.
3. A seeded preset marked required, so the dashboard reminds the Owner when no current record exists.

### Decision
Option 3. Add "BFAR Shrimp Grow-out Farm Certification (GAqP)" (default agency "BFAR Regional Office XII") to the "Fisheries (BFAR)" category, marked required. It follows DEC-18: a reminder on the dashboard, never a block, no file attachment; expiry and renewal use the existing Permits and Licenses features. New farms get it at registration. The seed adds missing presets by name, so an existing farm gets it the next time the seed runs. Owners can switch off Required per farm if the farm is not under this rule.

### Consequences
Positive:
- The farm's certification is tracked with its number and 3-year expiry, with expiry reminders.
- Farms that lack a current record are reminded on the dashboard.

Negative:
- The rule's status is unconfirmed: FAO 225-1 is in force but the draft circular is not, and whether the partner farm holds an accreditation is a question for the adviser. A farm not under the rule sees a reminder it can switch off.
- Yearly monitoring under the draft is not tracked; only the certificate's own expiry is.
- Preset and required-permit counts in tests change (15 presets, 4 required).

## Decision DEC-75: Suggested farm code and usernames, editable before saving

Status: Accepted 2026-11-02 (merged to main; built and 245 of 245 tests passed in GitHub Actions; screens not yet checked by hand)
Date: 2026-11-02
Owners: Capstone development team
Related: DEC-06, DEC-44

### Context
The farm code and every username were typed by hand: the farm code and Owner username on the Register page, staff usernames on Farm › Users. The team wants them created automatically. A review of the schema found that the template's indexes on `AbpTenants.TenancyName` and on `AbpUsers` (TenantId, NormalizedUserName) are not unique, so only the application checked for duplicates, although the spec lists the farm code as unique. Generated values make a clash more likely: two farms with the same name, or two staff with the same name, get the same suggestion.

### Options considered
1. Keep typing by hand.
2. Generate the values on save, with no way to change them.
3. Suggest the values on the form; the person can change them before saving.

Farm code format: built from the farm name, or a running number (`FARM-0001`). Username format: first initial and surname, or surname and a number.

### Decision
Option 3, with the farm code built from the farm name and the username from first initial and surname.

- Farm code: the first two words of the farm name that are not filler words (The, And, Of, Farm, Shrimp, Prawn, Aquafarm, Pond, Inc., Corp. and similar), in capitals, joined by a hyphen, at most 16 characters; accents removed; `F-` in front when it would start with a digit. When taken by any farm (case ignored, deleted farms included), `-2`, `-3` and so on, staying within 20 characters. Example: "GenSan Semi-Intensive Shrimp Farm" gives `GENSAN-SEMI`.
- Username: first letter of the first name and the whole surname, lower case, letters only, accents removed ("Juan Dela Cruz" gives `jdelacruz`). When taken in the same farm, `2`, `3` and so on. Usernames are unique within a farm only, since sign-in asks for the farm code first. At registration the farm is new, so the Owner username has no number.
- The form fills the value in when the farm name or the person's name is entered (on leaving the field). Once the person types their own value, suggestions stop replacing it; clearing the field turns them back on. A username stays fixed once the account is saved, as before.
- The database enforces uniqueness: unique indexes on `AbpTenants.TenancyName` and on `AbpUsers` (TenantId, NormalizedUserName), with no `IsDeleted` filter, because farms and accounts are never deleted and a farm code is never reused (old exports and logs carry it). If two people save the same value at once, the second save gets "was just taken … choose a different" instead of a server error.
- The existing format checks are unchanged (farm code: starts with a letter, 2–64 letters, digits, `-` or `_`). Generated codes already meet the spec's stricter rule (2–20, uppercase, letters, digits, hyphens).

### Consequences
Positive:
- Faster registration and account setup, with consistent codes and usernames.
- Duplicates are impossible even under concurrent saves; the database now matches the spec's unique farm code.

Negative:
- A suggestion that was free can be taken before it is saved; the person then sees a message and picks another.
- Typed farm codes are still checked against the older 2–64 rule and stored as typed, so the spec's "stored uppercase, 2–20" rule is still not enforced for typed codes. Aligning it would change the seeded test farm codes (`pilot-farm`, `test-farm-b`, `gensan-semi`) and the tests that use them; left for a separate change.
- An existing database with duplicate codes or usernames in one farm would fail to apply the new indexes; none exist in the seeds.

## Decision DEC-76: No stocking window

Status: Accepted
Date: 2026-11-03
Owners: Capstone development team
Amends: DEC-63 (the stocking window and the "Show older deliveries" picker)

### Context
DEC-63 limited a stocking date to the delivery's received date plus a Farm Standards window (default 1 day, 0 to 3). Logging is manual: paper sheets are filled in at the pond and entered later at a desk, so the day a record is typed in says nothing about when stocking happened. A rule that rejects a stocking date, or hides a delivery, because it was entered late works against that.

### Decision
- A stocking date can be any time from the delivery's received date up to now. It is never checked against when the record is entered. Before the received date and in the future are still rejected.
- The delivery picker offers every Received, open delivery, newest first. "Show older deliveries" is removed.
- The Farm Standards "Stocking window" setting is removed. The `StockingWindowDays` column stays unused, so no migration is needed.
- Finish stocking is unchanged for the Owner. The dashboard lists a delivery from an earlier day that is not finished and still has PL not stocked, with the label "Fry delivery with PL not stocked yet".

### Consequences
Positive: late entry never blocks stocking; one less setting; the picker is simpler.
Negative: nothing warns when a very old delivery is picked by mistake; the review step still names the delivery and its received date, with a confirmation tick, which is the only check.

---

## Decision DEC-77: Construction type fixed at creation; ponds are archived, never deleted

Status: Accepted
Date: 2026-11-06
Owners: Capstone development team
Extends: DEC-35 (void instead of delete)

### Context
A pond's name and code are made from its name prefix and number when it is created, and never change. Without a chosen prefix the prefix comes from the construction type ("Earthen Pond 3", EP-03). Until now the construction type could still be changed before the first batch was stocked, which left ponds named for a construction they no longer had. The type also drives density bands, the farming-system warning and the construction recorded on each batch and trace report. There was no way to retire a pond or to undo one added by mistake; Inactive status exists but leaves the pond in every list.

### Decision
- The construction type cannot change after the pond is created. A wrong entry means archiving the pond and adding a new one. The create form warns about this.
- A pond can be archived and restored (Ponds manage permission). Archiving needs no open batch and no preparation round in progress. An archived pond keeps its batches, history, number and code, leaves the pond list, dashboard and choice lists, and cannot be edited, prepared or stocked until restored. A "Show archived ponds" checkbox on the ponds page lists them.
- Ponds are never deleted. Archive is separate from the Inactive and Under maintenance manual statuses, which keep the pond visible.

### Consequences
Positive: names and codes always match the pond; mistakes and retired ponds are tidied away without losing traceability.
Negative: an archived pond keeps its number and code reserved, so a mistaken "Earthen Pond 3" leaves a gap in the numbering. The database column `Pond.IsArchived` needs the database reset described in the README.


---

## Decision DEC-78: The Farm Owner can change the farm code; old codes stay reserved and point to the new one

Status: Accepted 2026-11-09 (not built or run yet)
Date: 2026-11-09
Owners: Capstone development team
Related: DEC-75, DEC-06

### Context
The farm code is what staff type, with their username, to sign in (DEC-06), and DEC-75 made it unique. After registration it could not be changed anywhere in the system, and the Farm profile did not show it. A farm that picked a poor code, or changed its name, had no way to fix it. Changing a sign-in key has costs: every user must learn the new one, saved links break, and old exports and logs carry the old code.

### Options considered
1. Never allow a change (the farm code is fixed at registration).
2. Only the System Administrator can change it, on request.
3. The Farm Owner can change it, with warnings, a uniqueness check and a waiting period.

### Decision
Option 3.

- Only the Farm Owner can change it (Farm profile › Farm details › Change code). The Technician sees the code but not the button.
- The new code follows the same format rule as before (starts with a letter, 2–64 letters, digits, `-` or `_`) and must not be any farm's current code or any retired code. Case is ignored. The dialog checks it while typing and asks for the new code to be typed twice.
- Every change writes a row to `FpmsFarmCodeChanges` (farm, old code, new code, who, when). The old code stays reserved for ever: no farm, including this one, can use it again. The unique index on the old code and the existing unique index on the farm code make this hold even when two people save at once.
- A farm can change its code once in 30 days. The System Administrator has no override in this version.
- On the sign-in page, a retired code does not say "no farm uses this code"; it says the code changed and shows the farm's current code, and fills it into the field. This tells anyone who knows an old code which code the farm uses now. The team accepted this because the old code was already shared with the staff, and the sign-in page already tells a visitor whether a code exists.
- People who are signed in stay signed in (sessions follow the farm's internal id, not the code). Exports and reports keep the code they were made with. Later ones carry the new code.

### Consequences
Positive:
- A wrong or outdated code can be fixed without asking the System Administrator.
- Old bookmarks and remembered codes lead to a helpful message instead of a dead end.

Negative:
- Staff must be told about the new code; the dialog says so and offers a copy button.
- Retired codes use up code space for ever.
- A new table, `FpmsFarmCodeChanges`; an existing Codespace database needs the same reset as for DEC-77.
- Not built or run yet; the new tests in `FarmCode_Tests` have not been run.


## Decision DEC-79: Warn about a missing Shrimp Fry Source Certificate (SFSC)

Date: 2026-11-09
Owners: Capstone development team
Builds on: DEC-70

### Context
DEC-70 added an optional SFSC number to the fry delivery, but a missing number was silent. BFAR FAO 225-1 s.2007 requires the certificate, and without it the final product can be confiscated. The paper often arrives after the fry, so the number cannot be required at stocking without breaking flag-never-block. Five options were on hold under DEC-70: warn at stocking, warn at sale, list at Close Batch and on the trace report, a dashboard list, and an Owner switch to require it.

### Decision
Options 1 to 3, all warnings, never blocks:
1. Stocking: a warning when the delivery has no SFSC number (once per stocking).
2. Sale: a warning naming the batches whose fry delivery has no SFSC number, because confiscation becomes a risk at dispatch.
3. Close Batch lists it with the other open items, and the trace report marks the SFSC "Not recorded: required by BFAR FAO 225-1" (it was already in the report's missing-records list).

The dashboard list and the Owner switch (options 4 and 5) are not built.

### Consequences
Positive: the gap is visible at the two moments it matters and in the records an inspector reads; adding the number on the delivery clears every warning.
Negative: one more warning at stocking for farms whose SFSC always comes later; the number is still typed by hand and not checked.

## Decision DEC-80: Harvest tally sheet (crate tally, ABW sample, base-ABW pricing)

Date: 2026-11-10
Owners: Capstone development team
Status: Proposed. Built on branch `feature/harvest-tally`; not compiled or run. Terms marked † need the partner farm.
Builds on: DEC-55, DEC-67

### Context
The only reference for how the partner farm records a harvest is its paper Harvest Tally Sheet: customer and address, pond, date, crate numbers 1 to 210 with a weight for each, total kilos, an ABW worked out from a sample ("5002/414 = 12.08 g"), an "agreed base-10 price" of ₱210, a price per kilo of ₱220.40 and a total amount of ₱110,861.20 (503 kg × ₱220.40). The numbers fit a base price at 10 g ABW plus ₱5 for each gram above it: 210 + (12.08 − 10) × 5 = 220.40 †.

The system stored only the harvest's total kg, box count and ABW, and a typed price per kg. Practice differs by farm and buyer: some weigh only a total, some price by size grade or by count, and the base and step are set by the buyer.

### Options considered
1. Keep typing totals: nothing new, but the crate weights, the sample and the price working are lost.
2. Optional, layered additions: a crate tally and an ABW sample on the harvest, and a pricing method on the sale line (Fixed, or Base ABW), each storing its inputs.
3. A configurable pricing formula builder: covers any rule, but is hard to validate, test and explain.

### Decision
Option 2. Every part is optional; a farm that does not use it sees no change in what it must enter.
- **Crate tally.** A harvest can hold a list of crate weights (`HarvestCrate`: crate number, kg; at most 1,000). When present, the harvest's TotalKg is their sum and Boxes their count, worked out by the server. Removing every crate returns to a typed total. The existing rules still apply to the total (grades, sold and not-sold kg).
- **Crate types.** "Crate" is the standard word on every screen and message; a crate with no type is just "Crate", and a type only names it ("Crate 3 · Banyera"). The farm keeps a list of crate types (`ContainerType`: name, usual kg, optional empty weight, order, default, active), managed by the Owner under Harvests › Crate types, next to size grades. In the code they are `ContainerType`. The crate tally's quick add starts on the default crate type with its usual kg ("Add 16 × Banyera, 30 kg"); a one-off weight can still be typed. A container with an empty weight is weighed with the container on the scale, and the empty weight is subtracted: the crate keeps the scale reading (GrossKg), the empty weight (TareKg) and the net kg. Naming rule (guidance on the screen, not enforced): kind, usual capacity, then the owner when the crates are not the farm's: "Banyera 30 kg", "Tub 25 kg – Mindanao Processing". Crates a buyer lends get their own type with their own empty weight. Each crate keeps a copy of the container's name and empty weight, and an edited harvest sends its saved empty weight back, so changing or deactivating a container never changes a saved tally. Types are deactivated, never deleted.
- **ABW sample.** Optional sample weight (g) and piece count on the harvest; both or neither. When both are given, the ABW is weight ÷ pieces rounded to 0.01 g and must be within 0.01 to 60 g.
- **Pricing method per sale line.** `PriceMethod`: Fixed (default, unchanged) or BaseAbw. BaseAbw stores the base price per kg, base ABW, step per gram and the ABW used (default: the harvest's sampled ABW). Price = base + (ABW − base ABW) × step, with the ABW rounded to 0.01 g and the price to centavos; a smaller ABW lowers the price. The formula only suggests: the price saved is the one agreed, and a price that differs from the formula warns (flag-never-block). The terms are kept on the line, so later changes never alter a past sale.
- **Buyer terms.** A new sale prefills a base-ABW line from the buyer's latest base-ABW sale (`GetBuyerPriceTerms`), every value editable. No new settings screen.
- The dispatch receipt prints the base-ABW terms under the price.

Built later under DEC-82: pricing by count and by price table, a size grade per crate, a printable tally sheet. Not built: a Farm Standards default for the base ABW and step.

**Later, if buyers bring their own crates †: buyer-owned crate types.** Today a buyer's crates are separate types named after the buyer, which needs no change and suits two or three buyers. If the partner farm confirms buyers lend crates with different empty weights, add, without changing what exists:
1. An optional BuyerId on `ContainerType` (empty = the farm's own); a buyer can have its own default type.
2. An optional BuyerId on `Harvest` ("Name of Customer" on the tally sheet), used only to pick crates; the sale stays separate, so a harvest can still be split between buyers.
3. The quick add groups types as "Farm crates" and "[Buyer]'s crates" and starts on the harvest buyer's default, else the farm default.
Existing types become farm-owned with no data change, and the crate's name and empty-weight copies already keep saved tallies stable. Trigger: the farm confirms buyer-owned crates, or the type list passes about ten.

### Consequences
Positive: the paper sheet can be entered as it is and reprinted with its working; one new table and a few nullable columns; existing sales, reports, yield and revenue are unchanged (revenue stays kg × the saved price). New pricing methods add a value to `PriceMethod` without changing the existing ones.
Negative: more fields on two screens (both collapsed or defaulted); the reading of "base-10" is an inference from one sheet and must be confirmed; a data model change means dropping the development database and generating a new Initial migration.

### Questions for the partner farm
- Is the base always 10 g ABW and the step always ₱5 per gram, and who sets them (buyer or farm)? Is there rounding, or a cap?
- Does any buyer price by count per kg or by size grade instead?
- Is one sheet always one buyer and one pond? Are crates ever graded separately?
- Are crates weighed with the shrimp only (as the sheet's net total suggests) or with the container? Which containers are used, and their usual and empty weights?

## Decision DEC-81: The buyer on the harvest, and tally sheet entry

Date: 2026-11-10
Owners: Capstone development team
Status: Proposed. Built on branch `feature/harvest-tally`; not compiled or run. Questions marked † are for the partner farm.
Builds on: DEC-67, DEC-80

### Context
The partner farm's tally sheet starts with "Name of Customer" and ends with the price and total: the harvest is often the buyer's event. The buyer may set the day, bring the crew, crates and scale, sample the ABW and price on it †. The system kept the harvest (production) and the sale (money) apart, so the common case of one buyer per harvest was entered twice, and nothing on the harvest said whom it was for.

### Options considered
1. Merge harvest and sale into one record: matches the paper, but breaks split harvests, kept or spoiled kg, and the production indicators that must not depend on a buyer.
2. Keep both records; add the buyer as optional context on the harvest, and a single entry for the one-buyer case that creates both.
3. Buyer profiles with stored defaults (crate type, scale, pricing, payment terms): more setup and screens than the farm needs yet.

### Decision
Option 2, in two levels; option 3 is the later level.
- **Level 1, buyer on the harvest.** Optional `BuyerId` ("Name of Customer") and `WeighedBy` (the farm's or the buyer's scale) on the harvest. Choosing a buyer on a new harvest suggests what that buyer decided last time: the crate type used most on their last harvest, whose scale, their payment terms and base-ABW terms (`TallySheet/GetBuyerDefaults`, learned from history, no settings). Anyone who records harvests can pick a buyer (`GetBuyerOptions`) without the Buyers permission. A saved harvest's "Sell this harvest" opens a sale with its unsold grades, its buyer and that buyer's terms.
- **Level 2, tally sheet entry.** On a new harvest with a buyer, an optional section records the sale on the same form: one price (fixed or base ABW) for all of the harvest's graded kg (or the whole total as "Ungraded / mixed"), payment terms, due date and payment received. One save (`TallySheet/Save`) creates the harvest and the sale in one unit of work; the price terms, buyer and grade lines are checked before anything is saved. The dispatch receipt opens. Afterwards they are ordinary records, edited on their own pages. A harvest split between buyers, partly kept, or graded at different prices uses the separate screens.
- When the buyer weighed the harvest, the farm kg are the buyer's weight, so the sale needs no separate buyer kg.
- The harvest stays the production record: yield, survival and FCR never depend on the buyer. A harvest with several buyers names the main one.

### Later: buyer profiles (Level 3) †
Stored defaults per buyer (crate type, scale, pricing method and terms, payment terms), and buyer-owned crate types (see DEC-80). Build only if learning from the last harvest and sale proves unreliable: terms change often, or new buyers have no history.

### Consequences
Positive: the one-buyer case is entered once, like the paper; the harvest records whom it was for; split cases still work; no settings screen.
Negative: a second save path to keep consistent with the separate screens (it calls the same services, so the same rules apply); suggestions come from history, so a buyer's first harvest starts empty. On SQL Server the unit of work is one transaction; the checks before saving keep a bad price from leaving a harvest without its sale on databases without transactions.

### Questions for the partner farm †
- Who harvests: the farm's crew or the buyer's? Whose scale and whose ABW sample?
- Is one tally sheet always one buyer? Is a harvest ever split between buyers or partly kept?

## Decision DEC-82: Pricing by count and by price table, graded crates, printable tally sheet

Date: 2026-11-10
Owners: Capstone development team
Status: Proposed. Built on branch `feature/harvest-tally`; not compiled or run. Terms marked † need the partner farm.
Builds on: DEC-80, DEC-81

### Context
DEC-80 left three extensions for later: buyers who price by count (pieces per kg) rather than ABW, or from a price list; grading crate by crate; and printing the tally sheet to sign at the pond. Each was designed to add to what exists without changing it.

### Decision
All three, each optional.
- **Two more pricing methods** (`PriceMethod` 3 and 4; values 1 and 2 keep their meaning).
  - *Base count:* a base price at a base count, plus a step for each piece per kg fewer (bigger shrimp), minus for more: price = base + (base count − count) × step †.
  - *Price table:* the price of the row covering the count. `PriceTable` (name, optional buyer, active) with `PriceTableRow`s (count from, count to, price per kg; an open end means no limit; no overlaps). Owners manage them under Sales › Price tables.
  - *Count used:* typed on the line, else the grade's middle count (50/60 → 55), else 1000 ÷ the harvest's ABW, as a whole number (12.08 g → 83) †.
  - The line keeps its terms, the count, copies of the table name and row, and the price the method gave (`ReferencePricePerKg`), so editing a table never changes a saved sale. A different agreed price warns, as in DEC-80; a count no row covers is rejected.
  - A buyer's next sale is prefilled from their last priced line of any method, else from their own active price table.
  - On the tally sheet (DEC-81) with several grades, count and table pricing work out each grade's price from its own count.
- **A size grade per crate.** Optional `HarvestCrate.SizeGradeId` ("Grade each crate"). When any crate is graded, the harvest's grade lines are the crates' net kg per grade, and ungraded crates go to "Ungraded / mixed"; typed grade lines are then ignored. The existing rule still holds: a grade line cannot drop below what is already sold.
- **Printable tally sheet** (`TallySheet/GetPrint`, Harvest › Tally sheet). Laid out like the paper: customer and address, pond, date, ABW with its sample, crates in columns of 30 (with the grade or crate type, and scale reading minus crate weight), total kilos, and each sale of the harvest with its price working and amount, plus signature lines. With no crate tally it prints the total; with no sale, or for users who cannot see sales, the price block is left blank to fill in by hand.

### Consequences
Positive: covers the pricing practices seen in the industry with named, testable methods (no formula builder); graded crates remove double entry of grade kg; the printed sheet replaces the paper form at the pond.
Negative: two more tables and several nullable columns on the sale line; the count's rounding and the step direction are assumptions to confirm †; a table's rows are replaced as a whole on save.

### Questions for the partner farm †
- Does any buyer price by count, and how is the count taken (their sample, the grade, or from ABW)? Whole counts or decimals?
- Do buyers give price lists by count range? How often do they change?
- Are crates ever graded separately at the pond?
- Should the printed sheet carry the buyer's signature, the checker's, or both?

## Decision DEC-83: Harvest lot code

Date: 2026-11-10
Owners: Capstone development team; format suggested by the adviser
Status: Proposed. Built on branch `feature/harvest-tally`; not compiled locally. Items marked † to confirm with the adviser.
Builds on: DEC-72 (trace report), DEC-80, DEC-81

### Context
A lot code identifies one harvest through processing, distribution and sale, and is what a buyer, processor or BFAR quotes in a recall. Nothing in the system did that: harvests were known by date and batch. The adviser suggested year-area-barangay/municipality-farm-pond, with area 0 for General Santos (by barangay) and 1 for Sarangani (by municipality).

### Options considered
1. The adviser's code as given: names a pond for a year, not a harvest, so two crops or a partial harvest would share a code.
2. The adviser's code plus a harvest number at the end (chosen), or plus the harvest date (MMDD): the date is longer, clashes when a pond is harvested twice in a day, and goes wrong if a date is corrected.
3. A farm tag (3 letters) instead of a farm number: readable, unique system-wide, but mixes letters into a numeric code; the farm code itself is too long, has hyphens and can change (DEC-78).
4. Official PSGC codes for places: official but much longer than two digits.

### Decision
`YY-A-LL-FF-PP-HH`, e.g. `26-0-24-03-07-02` (16 characters):
- **YY** the harvest's year (farm time). **A** area: 0 General Santos City, 1 Sarangani; 2–9 free for new areas.
- **LL** our own fixed place list, taken from the farm address: General Santos barangays 01–26 in the order of the address list (Apopong 01 … Tambler 24 … Upper Labay 26); Sarangani municipalities 01–07 (Alabel, Glan, Kiamba, Maasim, Maitum, Malapatan, Malungon). A number never changes meaning; a new place gets the next free number †.
- **FF** the farm's number within that place, across all farms: the next free one, given with the farm's first lot code †.
- **PP** the pond's farm-wide lot number (`Pond.LotNumber`), given when the pond is created, never reused (archived ponds keep theirs). Pond codes can repeat a number across prefixes (EP-01, CP-01); this cannot.
- **HH** the pond's harvest count for the year (a never-reused number sequence, like receipt numbers).

Rules:
- The farm's area, place and farm number are stored on Farm profile when first given and then fixed, so an address change does not change the farm's codes.
- The code is given when the harvest is saved and never changes or is reused, even when the harvest's date is corrected, because it may already be on crates and receipts. Unique per farm.
- When the address does not allow a code (outside General Santos and Sarangani, or a General Santos farm with no barangay), the harvest still saves with a warning saying what to fix (flag-never-block); the code is given the next time the harvest is saved.
- One code per harvest. Grades packed separately can add the grade on a label (`26-0-24-03-07-02/6070`) without a second stored code †.
- Shown on the harvest page, the Harvests list (and searchable there), the batch's Harvests tab, the sale form, the dispatch receipt (searchable in Sales), the tally sheet and the trace report. Farm profile shows the farm's part (`0-24-03`) and what to fix.

### Consequences
Positive: one short, stable identifier from pond to buyer, readable by area and place; recalls can start from the code.
Negative: limits of 99 places per area, 99 farms per place, 99 ponds per farm and 99 harvests per pond per year (larger values print with more digits); the place list is ours and must be kept in step with the address list; data model change.

### Questions for the adviser †
- Is the harvest number at the end acceptable, and should the grade suffix go on labels?
- Who confirms the farm number (the system, BFAR or the LGU), and should it match an existing registry?
- Should the place list later map to PSGC codes?

---

## Decision DEC-84: Trace report for one harvest lot code

Date: 2026-11-10
Owners: Capstone development team
Status: Proposed. Built on branch `feature/lot-trace` (from `feature/harvest-tally`); not compiled or run locally.
Builds on: DEC-72 (trace report for one batch), DEC-57 (withdrawal periods), DEC-83 (harvest lot code)

### Context
The trace report (DEC-72) covers a whole batch. In a recall, a buyer, processor or BFAR quotes a lot code (DEC-83), which is one harvest. A batch sheet answers that badly when the batch had partial harvests: it lists feed and treatments given after the lot left the pond, every sale of every harvest, and it does not say whether a withdrawal period was still running on the day this lot was harvested.

### Options considered
1. Keep the batch sheet only; staff read off the right harvest.
2. A trace sheet per lot code, reusing the batch trace limited to one harvest (chosen).
3. Reverse lookup from a feed or chemical lot to the harvests it reached (still the DEC-72 follow-up).

### Decision
Option 2. `Trace.GetLotTrace(lotCode)` (permission Farm.Reports) returns the same sheet as `GetBatchTrace`, with `LotCode`, `LotHarvestId` and `LotHarvestDate` set:
- **Back to the source:** the batch's fry delivery, SFSC and hatchery, as for the batch.
- **Feed:** sessions dated up to the harvest day (farm time). Sessions are AM or PM with no reliable time, so the harvest day's sessions are kept.
- **Treatments:** chemical and supplement applications observed up to the harvest time. Each with an earliest safe harvest date after the harvest date is marked `WithdrawalNotMet` ("not over at harvest"), and the count shows as a warning above the sheet. The batch sheet does not run this check.
- **Forward:** only this harvest, its sales lines, not-sold entries and not-accounted-for kg.
- **Finding it:** "Trace a lot code" on Reports (spaces, dots and en dashes between the parts are accepted); "Trace this lot" on the harvest page, the tally sheet and each dispatch receipt line; the lot code links on the Harvests list and the batch's Harvests tab. Route `/app/reports/trace/lot/:code`. An unknown code shows "No harvest has the lot code …".
No table is added and nothing is written. The batch sheet is unchanged.

### Consequences
Positive: a recall that starts from a crate or receipt code gets one sheet for that harvest, with the food-safety question answered on it.
Negative: feed on the harvest day is included even if fed after the harvest; a treatment's date or end date corrected later changes the check, since it is computed on read; the lot code is unique per farm only, so the lookup works within the signed-in farm.

---

## Decision DEC-85: Harvest and sales screens (tabs, shared sale blocks, lot summary)

Date: 2026-11-11
Owners: Capstone development team
Status: Proposed. Steps 1, 2, 5, 6, 7, 8, 9 and 10 built on branch `feature/harvest-sales-redesign` (from `feature/lot-trace`); not compiled or run locally. Steps 3 to 5 not built.
Builds on: DEC-67 (not sold, buyer kg, credit), DEC-80 to DEC-82 (tally sheet, buyer on the harvest, pricing methods), DEC-83 (lot code), DEC-84 (lot trace)

### Context
The harvest and sales data chain is sound (batch, harvest with its lot code, grade lines, sale lines, sale, payments). The screens were weak in five ways: three set-up lists sat beside the two daily lists in one row of five tabs; the harvest form asked for the total before the crates that work it out; the sale on the harvest form and the Sales form were two separate copies of the pricing fields, and only the Sales form had a review step; a saved harvest opened as an edit form; and the Harvests list spent three columns on one story (sold, not sold, unaccounted). The owner confirmed that harvests are typed in afterwards from the paper tally sheet on a computer, not at the pond on a phone.

### Options considered
1. Leave the screens as they are.
2. Keep the data and rules, and rework the screens in five steps that each ship on their own (chosen).
3. A step-by-step harvest wizard for phone entry at the pond. Rejected: entry is from paper, at a desk.
4. Remove the sale from the harvest form so there is one place to sell. Rejected: it would undo DEC-81.

### Decision
Option 2. No entity, rule, permission or route changes; no migration.
- **Step 1, tabs (built).** The section shows Harvests, Sales and Setup. Setup groups Size grades, Crate types and Price tables as a second row of tabs; it shows when the user may open at least one of them and opens the first. Their routes are unchanged.
- **Step 2, shared sale blocks (built).** The price terms (Base ABW, Base count, Price table), the working line and the "price differs" warning are one component, and payment terms, due date and paid-now are another; the harvest form and the Sales form both use them. On the Sales form, payment terms and due date move from the top card to a Payment card. The harvest-form sale gets the "Check before saving" step: the button reads "Review harvest and sale", and only the review card's button saves. Transport details stay on the Sales form.
- **Step 3, harvest form order (not built).** Harvest, weighing, size grading, sample and counts, not sold, quality checks, sale, with a summary strip that stays visible. No field added or removed.
- **Step 4, harvest view page (not built).** A saved harvest opens as a read-only lot summary (kg balance, grades, sales with payment status, not sold) with Edit as a button.
- **Step 5, Harvests and Sales lists (built).** Harvests: one "Where it went" balance and a sale status (Unsold, Partly sold, Sold) replace the three kg columns; Boxes and ABW move to the harvest page; status chips with counts, plus "Not accounted for" as a flag that cuts across them (kilos neither sold nor recorded as not sold); Type, Buyer (chosen on the harvest or sold to) and From/To filters; lot code, pond and the balance are sortable. Sales: a Lot code column, a sortable Due column, Kg sortable, and Overdue as a chip instead of a checkbox. Both lists show the filters in use as removable tags with Clear all. A status filter or a sort by sold or unaccounted kilos reads every matching harvest first, because those kilos come from the sales. The CSV export of harvests still follows the search and type only.
- **Step 6, prints (built).** The harvest tally sheet and the dispatch receipt share one letterhead (farm left; title, number and date right) and a boxed lot code. Tables are ruled, with right-aligned fixed-width figures and kilos to two decimals. The crate tally prints in blocks of 30 with a subtotal under each and a heading on every row of blocks; crates weighed with a container show scale kg, crate kg and shrimp kg in separate columns; crates, total kilos and ABW are in one boxed summary. On the receipt the lot code has its own column, "Buyer kg" prints only when one was recorded, transport is a labelled grid, and a Buyer copy / Farm copy switch (Buyer copy by default) leaves the price workings off the buyer's copy. Both print on A4 portrait with "Page x of y" (Chrome and Edge). The tally sheet has no BFAR registration number yet: its print data does not carry one.
- **Step 7, tab bar in every section (built).** A tab is a place and an action is a button: Record harvest, Record sale and Stock a batch sit at the right of the tab bar (the first two only on the list page itself). "Record operations" stays a tab in Operations, as before, at the owner's request (2026-11-11). The Setup row uses the same style as the tabs, smaller, with a count on each list that the list page keeps current. A page title that only repeats the open tab is not drawn (it stays for screen readers). Tabs stay on one row that scrolls sideways on a narrow screen, with the open tab brought into view and the action shown as its icon. Create buttons that open a form on the same page (Resources, Farm, the Setup lists) stay in their pages.
- **Step 8, one layout for every sheet and report (built).** The six reports and the paper log sheets take the letterhead of the tally sheet and the dispatch receipt (farm at the left; title, scope and when it was generated at the right). Report section headings and table headings share one style; on paper, cards print as ruled sections, tables as ruled rows with the heading repeated on each page, and badges as outlined text. Reports and log sheets print on A4 with the farm, the report and "Page x of y" in the footer; a log sheet with eight or more columns prints on landscape. A list that is longer than the rows on screen now says so on paper ("Rows 1–25 of 120 are printed"); before, it printed the visible rows with no notice. The trace report keeps its own layout under the shared letterhead.
- **Step 9, report content (built).** A printed report contains every row of every table, not the screen page (the Print button and Ctrl+P alike). Totals rows are added under the batch, size, buyer-allocation, buyer, sales and harvest tables when they have more than one row; inventory tables have none because their units differ. The cycle report's summary gains a Margin tile, and each batch now reads stocking, indicators, harvests, financial performance, then feed, growth and water quality.
- **Step 10, tables (built).** Rules for every table, in the shared stylesheet: a table wider than its card scrolls inside the card; the actions column takes only the width of its buttons and they stay on one row; in a right-aligned sortable column the sort arrows sit left of the title so it ends on the same edge as the figures; figures typed into a table are right-aligned like the figures shown; row labels in key-and-value tables read as labels; two-line cells align at the top; narrower cell padding on phones. No page template was changed for this.

### Consequences
Positive: daily work and set-up are separated; a price is worked out and shown the same way wherever a sale is recorded, and one test compares the two entry points; a sale is always checked before it is saved.
Negative: Size grades, Crate types and Price tables are one click further away; the harvest-form sale takes one more click; payment terms and due date sit lower on the Sales form than before.
Open: whether three tabs satisfy the spec's screen list; whether transport details are needed on the harvest form; the farm's own words for the four statuses; the farm's paper size and what its scale reads to (two kilo decimals assumed).

---

## Decision DEC-86: Crates dispatched per sale

Date: 2026-11-11
Owners: Capstone development team
Status: Proposed. Built on branch `feature/harvest-sales-redesign` (backend, Sales form, dispatch receipt, farm tally sheet, harvest page); not compiled or run locally. Typing new crate weights on the sale (for a farm that weighs per buyer) is not built.
Builds on: DEC-80 (crate tally), DEC-81 (buyer on the harvest, harvest and sale saved together), DEC-82 (graded crates), DEC-85 (prints)

### Context
A buyer pays on weighed crates, and the farm's paper tally sheet is a per-customer document. The system recorded which grade and how many kilos each buyer bought, but not which crates, so when a harvest was split between buyers no print could show a buyer their own crates. It is not yet known whether the partner farm weighs once for the whole harvest or per buyer as each load is filled.

### Options considered
1. Leave it: the buyer gets totals only on the dispatch receipt.
2. Move the crate tally to the sale and remove it from the harvest. Rejected: the harvest total (yield, survival, FCR, lot trace) is the crates' sum, unsold or kept kilos would have no crate record, and crates weighed before a buyer is decided would have nowhere to go.
3. Keep one crate list on the harvest and mark each crate with the sale it went on (chosen). It fits either way of weighing.

### Decision
Option 3. `HarvestCrate.SaleId` (optional, foreign key to the sale, indexed).
- `Sale.Create` and `Sale.Update` accept `Crates` (harvest id and crate number). Null leaves the sale's crates as they are; a list, even empty, replaces them.
- A crate goes on at most one sale, and only from a harvest the sale sells from; naming a crate that is on another sale is refused with that sale's dispatch receipt number. Crates of a harvest the sale no longer sells from are freed. Voiding a sale frees its crates.
- Never blocks on weight: when a harvest's crates on the sale do not add up to the kilos the sale takes from it, the sale saves with a `CrateTally` warning.
- The harvest's tally is still replaced as a whole on save, so a crate on a sale must keep its number, weight and grade; otherwise the harvest save is refused. Its sale is carried to the new row.
- `TallySheet.Save` (one buyer, harvest and sale together) puts every crate on that sale.
- `Sale.Get` returns the sale's crates with their lot code; each harvest crate returns its `SaleId`.
- Sales form: "Crates for this buyer", one box per harvest on the sale that has a crate tally, typed as numbers and ranges (`1-10, 15`) with an "All free crates" button. It shows the crates' count and kilos, says when they differ from the lines, and can copy the crates' kilos to the lines (one line per harvest, or per grade when crates are graded). A user without access to harvests does not see it, and the sale's crates are then left as they are.
- Farm's harvest tally sheet: each crate shows the dispatch receipt it went on, and a "Where it went" table lists each sale (buyer, receipt, crates, kilos, amount), each not-sold entry and the kilos not yet accounted for, adding up to the harvest total. The price table of a sale prints only when the harvest has one sale; with several, the prices are on each dispatch receipt.
- Harvest page (saved harvest): opens on "Where it went" (a kg balance bar with its figures in words, the same table with links to each receipt, and how many crates are on a receipt); the crate tally is collapsed and one click away.
- Dispatch receipt (both copies): a "Crate tally" section per harvest, with crates and kilos per grade when the crates were graded.
- Crate tally layout (all prints): a grid of numbered boxes, ten to a row, each with the crate number small and the net kilos large, a total at the end of each row and the grand total under it; empty-crate weight is subtracted and noted once instead of taking columns. On the farm's tally sheet of a split harvest, each box carries its dispatch receipt's letter (A, B, C) with a legend.
- Buyer's tally sheet (route `/app/sales/:id/tally`): the harvest tally sheet cut down to one sale, marked "Buyer's copy": the buyer as the customer, the lot code, only that sale's crates, its grades, kilos, price and amount, and signature lines; one sheet per harvest the sale took from. Opened from the dispatch receipt, from "Sheet for <buyer>" on the farm's tally sheet and from "Where it went" on the harvest page. Price workings stay on the receipt's farm copy.
- Blank tally sheet (Harvests, and Printable log sheets): the same grid printed empty (100, 150 or 200 boxes) with lines for the customer, pond, date, harvest type, scale, ABW sample, price and signatures, to fill in by hand at the pond and type in afterwards.

### Consequences
Positive: each buyer's dispatch receipt can list their own crates and nobody else's; the farm can see where every crate went; the harvest total and every figure built on it are unchanged.
Negative: a schema change; on a split sale the crates are one more thing to enter; a crate removed from the middle of a tally renumbers the later ones, so dispatched crates after it must be taken off their sale first; the weight check is per harvest, not per grade.

---

## Decision DEC-87: Two themes, a soft form style, a required barangay and a current-feeding cue

Status: Accepted 2026-11-13 (branch design/theme-extension; screens and build not yet checked)
Date: 2026-11-13
Owners: Capstone development team
Builds on: DEC-31, DEC-69, DEC-71

### Context
A design review of the running client found a cramped registration page, repeated source text and always-active Save buttons on Farm standards, a feeding sheet that gave no sign of which feeding was current, and one colour scheme only. The farm network has no Internet, so nothing may be loaded from a CDN, and desktop use comes first.

### Options considered
1. Replace the design system with a component library. Large change, new dependencies, and every page would need rework.
2. Extend the existing `--fpms-*` tokens: a second theme that only redefines variables, plus a roomier form style used on sign-in and registration first.
3. Change nothing and fix pages one by one. Inconsistencies would return.

### Decision
Option 2.
- **Two themes.** Farm (default) and Neutral (`html[data-theme='neutral']`, `theme-neutral.less`), chosen under My account > Appearance and kept in the browser (`fpms.theme`). Neutral redefines variables only. Status colours keep their meaning in both.
- **Soft form style.** New tokens `--fpms-r-field` and `--fpms-field-h`; sign-in and registration use them, and the `.fpms-soft` class applies them to other form pages. The control border keeps its 3:1 contrast. Tables and the dashboard stay compact.
- **Registration.** Barangay is required wherever the barangay list exists for the chosen city (all covered places except Malungon, which keeps a free-text, optional box). Optional fields are labelled "(optional)", not starred. A show-password toggle replaces the confirm field. Completed steps can be reopened.
- **Feeding.** On today's sheet the unrecorded feeding whose usual time has most recently begun is labelled "Current feeding", and feedings still ahead are drawn quieter. It is a pointer only: nothing is assigned or overdue, so DEC-31 stands. Other days show no cue.
- **Farm standards.** Save is enabled only for a changed row, which shows "Unsaved". A source shared by most rows is printed once in the card footer.
- **Batch log calendar.** Unchanged (DEC-69). A day-and-week review of what was logged on a batch is proposed for a later decision.

### Consequences
Positive:
- One set of tokens drives both themes, so a new page needs no theme work.
- Fewer blank or mistyped barangays; fewer accidental saves on Farm standards.

Negative:
- A registration of a place without a barangay list (Malungon) has no barangay check.
- The current-feeding cue is computed when the page renders and does not refresh while the page stays open.
- The date and time of the cue use the usual times in the farm's feeding schedule, so a farm with no schedule times sees no cue.

---

## Decision DEC-88: Daily record on the batch page, by day or by week of culture

Status: Proposed 2026-11-13; built on `feature/daily-record`, not compiled or run
Date: 2026-11-13
Related: DEC-50, DEC-61, DEC-69, DEC-87

### Context
The partner farm's owner asked to see what was logged on one pond batch for a particular day or week. The batch page had a log calendar that shows which records are in, and separate paged lists of feeding sessions and logs, but no place to read one day, or one week, as a whole. The farm's paper logbook is laid out by day of culture with one column per feeding.

### Options considered
1. Make the calendar cells open a read-only summary of the day.
2. A Daily record tab on the batch page with a Day view and a Week view, built from the existing feeding and log lists filtered by date.
3. A new report under Reports.

### Decision
Option 2. A read-only Daily record tab on Batch detail, for Farm Owners and Farm Technicians (anyone who can open the batch page).
- **Day view:** a strip of the week's seven days with each day's record status; the day's feedings (time fed, kg or Not fed, lots, who entered them), its water-quality readings with out-of-range values marked in words, and its other entries (growth sampling, mortality, chemical, notes).
- **Week view:** like the paper logbook, one row per day of culture and one column per feeding, with the day's total, water quality, dead and remarks, and a total row.
- **Weeks of culture:** week 1 starts on the stocking day (day of culture 0, as in `IndicatorCalculator.Doc`), so week n is days 7(n−1) to 7n−1.
- **Status** comes from the batch log calendar (`Batch/GetLogCalendar`), so it agrees with Daily log status and Close Batch (DEC-50, DEC-61). A past blank is shown as "missing"; nothing is overdue (DEC-31).
- **No API change.** The tab reads `Feeding/GetList` and `Log/GetList` with the batch and a date range (at most 100 rows each; a week of one batch is far below that).
- **Recording** still goes through the log drawer; the Day view offers "Record for this day" to anyone allowed to record.

### Consequences
Positive:
- The owner can review a day or week without opening several lists.
- No backend change, so no migration or new permission.

Negative:
- A day or week with more than 100 log entries would be cut off. Not expected for one batch.
- The Log calendar tab stays for now; whether the Daily record replaces it is left for the farm's feedback.

---

## Decision DEC-89: Log calendar squares count feedings; water quality is a corner circle

Status: Proposed 2026-11-14; built on `feature/daily-record`, not compiled or run
Date: 2026-11-14
Related: DEC-50, DEC-61, DEC-69, DEC-88

### Context
The partner farm feeds three or four times a day without fail, but takes water readings less regularly and is strict only about dissolved oxygen and salinity. A square that counted feedings and water quality together ("3 of 5") mixed the two, so a day with every feeding in still looked incomplete.

### Options considered
1. Keep one count of all daily records.
2. Count feedings in the square, and show water quality as a separate mark: a circle in the corner, filled when entered and an empty ring when not.
3. Drop water quality from the calendar.

### Decision
Option 2, on the dashboard, Daily log status and the pond strips (`buildCalendarCells` in `log-calendar.ts`).
- The number and shade of a square are the feedings entered (Not fed counts) out of the farm's schedule (DEC-61).
- The corner circle is filled in the info colour when water quality was entered, and an empty ring when it was not. Each square's title says both in words ("4 of 4 feedings, water quality not entered"), so colour is not the only cue.
- What counts as a blank day is unchanged: a past day still lists as a gap in Needs attention and Close Batch when any feeding or the water quality is missing (DEC-50).
- Which water readings are required stays as it is; making that an owner setting is a separate, later change.

- **One set of day colours (2026-11-14).** Every calendar, and the Daily record's day strip, uses the same colours: all feedings light green, some light gold, none (a past day) amber, today ringed in navy, and the water circle in the info colour. Growth-sample dots move to navy so they are not confused with the water circle, and a missing feeding bar is outlined in gold instead of red: a blank is a gap to fill in, not an error (DEC-31).

### Consequences
Positive:
- A fully fed day reads as complete at a glance; missing water quality is still visible.

Negative:
- A square's number no longer matches the "records" count in Close Batch, which still includes water quality.

---

## Decision DEC-90: Harvest and sale defaults follow the partner farm's way of selling

Status: Proposed 2026-11-14; built on `feature/daily-record`, not compiled or run
Date: 2026-11-14
Related: DEC-67, DEC-80, DEC-81, DEC-82, DEC-85, DEC-86

### Context
The partner farm answered the harvest and sales questions (questions 1 to 13 and 18). The whole pond is weighed at once and usually goes to one buyer, found before harvest. The price is agreed before harvest, always by the kilogram (never by count), as a base price adjusted by size (₱5 more per kg for each gram above the agreed base). Sales are cash, paid in full. There are no transport papers. The forms built under DEC-80 to DEC-86 support all of this, but make the farm's usual case the long way round.

### Options considered
1. Remove the options the farm does not use (credit, count pricing, crates per sale).
2. Keep every option, and change the defaults so the farm's usual case takes the fewest steps.
3. Make each option a farm setting.

### Decision
Option 2. Nothing is removed, so a farm that sells differently still can.
- **Paid in full by default.** A new sale, on its own or recorded with the harvest, starts with "Paid in full on the day" ticked. It records one payment of the whole total on the sale date, by cash unless another method is typed. Unticking it shows the payment terms, due date and amount paid now as before.
- **The sale is recorded with the harvest.** Choosing the buyer on a new harvest turns on "Record the sale to … now" for anyone who can sell; it can be turned off.
- **Price by count is hidden** from the price choices unless the sale already uses it. Fixed price, base ABW price and price table stay. A buyer's last terms still fill in the method (DEC-80), so base ABW pricing becomes the usual after the first sale.
- **Unchanged.** Grading is already optional: a harvest with no grade lines is sold as "Ungraded / mixed", and crates are graded only when asked (DEC-82). Transport details are already optional and folded away (DEC-85). Splitting a harvest between buyers stays possible (DEC-86).

### Consequences
Positive:
- The farm's usual harvest and sale is one form with no payment step.

Negative:
- A credit sale needs one more tick (untick "Paid in full").
- Harvest status words (Unsold, Partly sold) are unchanged; the farm found them unneeded, so they are left for a later review.

---

## Decision DEC-91: Pond activity log for work done on the pond during culture

Status: Proposed 2026-11-14; built on `feature/daily-record`, not compiled or run
Date: 2026-11-14
Related: DEC-32, DEC-66, DEC-88

### Context
The partner farm changes the water every two days and treats it as its most important task (question 22). Its paper logbook notes water changes in the remarks. The system had nowhere to record one: post-production logs were retired (DEC-32), and a general note cannot be counted or listed.

### Options considered
1. Record water changes as general notes.
2. A new log type with its own detail table.
3. A new log type, Pond activity, stored in the existing activity detail table (`FpmsPostProductionDetails`) with new activity values.

### Decision
Option 3. Log type 10, Pond activity, with the activity Water exchange, Aeration, Pond cleaning or Other.
- Recorded from Record operations like the other logs, by Owners and Technicians, from the stocking date until the batch is closed (DEC-66). Other needs the notes to say what was done; the notes can hold the amount (for example "about 30% of the water").
- Stored in the activity detail table with the values 5 (Water exchange), 6 (Aeration) and 7 (Pond cleaning), and 4 (Other). Values 1 to 3 stay the historical post-production steps. No new table.
- The API returns it as `pondActivity` on a log; `postProduction` stays for the historical logs only.
- It shows on the Daily record (DEC-88), in the logbook, and in the logs CSV export.
- It is not a daily record: a day without one is not a gap.

### Consequences
Positive:
- Water changes can be listed and counted per batch and per week.
- The database schema does not change for this.

Negative:
- One table holds two kinds of activity, told apart by the log type.
- Quick remarks on the feeding sheet that save a pond activity in one tap (from the redesign mockups) are not built yet.

---

## Decision DEC-92: Common pond preparation steps as one-tap suggestions

Status: Proposed 2026-11-14; built on `feature/daily-record`, not compiled or run
Date: 2026-11-14
Related: DEC-32

### Context
The partner farm prepares a pond by sun drying, black soil removal and about two months of drying (question 23). Preparation entries are free text (DEC-32), so each step is typed out each time.

### Decision
Keep preparation entries as free text (DEC-32 stands). Above the entry box, offer the farm's usual steps as buttons: Draining, Black soil removal, Sun drying, Liming, Filling. A tap adds the step to the entry's text; the text can still be edited.

### Consequences
Positive:
- Faster entries, and the same words each time.

Negative:
- The steps are fixed in the client. A farm with other steps types them as before.

---

## Decision DEC-93: The PL on the hatchery's papers beside the farm's count

Status: Proposed 2026-11-14; built on `feature/daily-record`, not compiled or run
Date: 2026-11-14
Related: DEC-63

### Context
The partner farm counts the fry itself: a bag is counted by hand and the result multiplied by the number of bags, and quality is checked with a survival net of 100 pieces (question 25). The hatchery adds extra, so the count is usually higher than the purchase order: the logbook shows 100,000 on the papers and 117,810 counted. The farm says fry counting is a must, because feed amounts follow from it. The delivery held one number only.

### Options considered
1. Keep one number and put the papers' count in the notes.
2. Add an optional count from the hatchery's papers beside the farm's count.
3. Use the papers' count for calculations and record the extra as a separate line.

### Decision
Option 2. `FryDelivery.PlOrdered`, optional, 1 to 10,000,000 (check constraint), labelled "PL on the hatchery's papers". `PlReceived` is relabelled "PL counted at the farm" and stays the only number used for stocking, Finish stocking (DEC-63), survival and density. The forms show the difference, for example "17,810 more than the papers (+17.8%)".

### Consequences
Positive:
- The extra from the hatchery is visible, and the farm's counted number drives every figure, as the farm wants.

Negative:
- A schema change: in a Codespace, delete the local `Migrations` folder so the start script makes a new Initial migration (this drops and reseeds the development databases).

---

## Decision DEC-94: Water quality as a daily record is a farm setting

Status: Proposed 2026-11-14; built on `feature/daily-record`, not compiled or run
Date: 2026-11-14
Related: DEC-50, DEC-89, DEC-91

### Context
The partner farm tests water about three times a week and changes the water every two days (question 22). Counting water quality as one of every day's records made most days "partly logged" and filled Needs attention with "Missing entries" for every pond, so real gaps were hard to see.

### Options considered
1. Keep water quality as a daily record for every farm.
2. A farm setting: water quality tested every day (the default) or on some days only.
3. Required readings and readings per day per parameter (the redesign mockup's Farm standards table).

### Decision
Option 2 now; option 3 stays possible later. `FarmProfile.WaterQualityDaily`, default true, set by the Owner on the farm profile ("Water quality is tested every day").
- When it is off, a day without a water reading has water status NotRequired (3): no water circle on that day's square (a filled circle only on days tested; amended 14 Nov, an empty ring every day was noise) and a grey bar on the batch calendar, never a gap. It is left out of the day's record count, Daily log status, the dashboard's blank daily records, Needs attention and Close Batch.
- Readings are still checked against the farm's ranges and still raise alerts.
- The sample farm (FPMS_Simple) has it off, as the partner farm does.

### Consequences
Positive:
- Gaps shown are real gaps: missed feedings.

Negative:
- A farm that tests water most days but not all must choose; per-parameter rules are not built yet.
- A schema change (one column): in a Codespace, delete the local `Migrations` folder before starting.

---

## Decision DEC-95: A feeding's feed lot can change during the day

Status: Withdrawn 2026-11-14. The feeding sheet went back to one card per pond, where every feeding has its own lot lines, so there is no pond lot to carry forward.
Date: 2026-11-14
Related: DEC-50, DEC-61

### Context
The feeding sheet became one table with a feed lot per pond for the day. The farm can switch lots between feedings, for example when a sack runs out at the third feeding. Every feeding already stores its own lots, but on the table the pond's lot overwrote every unsaved feeding, and a single feeding could only add a second lot and split the kilograms.

### Options considered
1. One lot per pond per day (as first built).
2. The pond's lot as a starting value; each feeding can change its own lot.
3. A lot picker in every cell.

### Decision
Option 2.
- The pond's lot is the lot for the next feedings: the one chosen on the sheet, else the lot fed last today, else the lot fed last yesterday, else the first in stock.
- A feeding changes its own lot under "Time, lots, notes". Feedings after it that have not picked their own lot follow the new lot. Saved feedings never change.
- A feeding fed from a different lot than the feeding before it shows the lot's name in its cell.
- "Mix in another lot" (formerly "Add another lot") stays for a feeding that uses two lots.

### Consequences
Positive:
- A mid-day switch takes one change, and the table shows where it happened.

Negative:
- The lot of a typed feeding sits behind "Time, lots, notes"; the name shows in the cell only when it differs from the feeding before.

---

## Decision DEC-96: Calmer screens, with the parts the farm uses kept

Status: Proposed 2026-11-14; shared basics built on `feature/daily-record`, not compiled or run; screens to follow
Date: 2026-11-14
Related: DEC-85, DEC-88, DEC-89, DEC-95

### Context
The screens showed everything they knew at the same weight: the dashboard had four bands before the ponds, the batch page seven figures and a footnote, a feeding cell four controls, and tables forced every word to 14 px with 8 px padding. Calmer versions of the dashboard, feeding sheet, batch page, Record operations and the stocking wizard were drawn beside today's (redesign canvas, "Calmer screens").

### Options considered
1. Keep the screens as they are.
2. Take the calmer mockups whole.
3. Take the calmer mockups, keeping the parts the Owner chose, and change the shared basics first so old and new screens look like one app.

### Decision
Option 3.
- Kept from today: the mortality, growth and chemical dots in the dashboard's day squares; Not fed visible in every feeding cell; the pond's feed lot as a dropdown; the Log calendar tab; Stocking details as the batch page's first tab.
- Shared basics, built first:
  - Text: 16 px body, 15 px table text, 14 px column titles and small text; no screen text below 14 px (printed documents keep their sizes). Table cells 12 × 16 px padding, cards 24 px, 24 px between cards.
  - Optional fields: one pattern. In a table cell, a "⋯" button (`fpms-cell-more`) opens a small panel with the folded fields and shows a dot when they hold something. In a form, `details.fpms-fold` "More details" with a line naming what is inside; it opens by itself when a folded field has a value.
  - Figure strips: at most four figures a row, larger figures (`fpms-stats-fit`).
  - Wizards: a step bar that stays on one line (numbered circles, a tick when done; on a phone only the current step keeps its name) and a footer with Back and Next that stays in view (`fpms-wizard-foot`). A result page is not a step.
- Feeding sheet: stays as it was before the redesign, one card per pond with a tile per feeding showing its lot, kilograms, time fed and notes (Owner, 14 Nov: the table and the ⋯ panel hid time fed and were more confusing). It still gets the shared text and spacing.
- Dashboard: Needs attention, Farm at a glance, then the ponds table with batch, last sample and water (kept, Owner). The three count cards were removed later the same day (Owner): Needs attention lists the same alerts with a way to act on each. The active cycles and stocked batches counts and the farm averages of ABW, FCR and survival are removed (Owner, 14 Nov): the averages weigh a small pond like a big one and mix ponds stocked weeks apart, and no daily decision is made on a farm-wide figure. A correct farm FCR (total feed ÷ total shrimp produced) belongs in the cycle report.
- Then the screens, in order: dashboard, batch page, Record operations, stocking wizard.

### Consequences
Positive:
- Fewer things compete on each screen; the rest is one tap away and marked when it holds something.
- Every table and card gets the new spacing at once, so a screen not yet redone does not look out of place.

Negative:
- Pages are longer; some tables need horizontal scrolling sooner on a tablet.
- A folded field is one more tap; the dot and the open-when-filled rule keep it from being missed.

---

## Decision DEC-97: Growth sampling takes the ABW as the logbook writes it

Status: Proposed 2026-11-14; built on `feature/daily-record`, not compiled or run
Date: 2026-11-14
Related: DEC-53, DEC-96

### Context
The partner farm's logbook writes the ABW of a sampling directly (for example 7.4 g); the count of shrimp and their total weight are not always kept. The form required both and worked the ABW out, so a logbook page could not be entered as written.

### Options considered
1. Keep requiring the sample count and weight.
2. Take the ABW directly; the sample is optional and, when given, the ABW is worked out from it.

### Decision
Option 2.
- `GrowthSamplingDetail.SampleCount` and `TotalSampleWeightG` become optional; a check constraint allows both or neither, and another keeps the ABW above 0 and at most 60 g.
- `GrowthInput.AbwG` is new. With a sample, its ABW wins; with half a sample the save is refused; with neither, the typed ABW is used.
- The form leads with the ABW; "Work it out from a sample" and "Estimated survival" fold under it. The change since the pond's last sample shows under the ABW.

### Consequences
Positive:
- A logbook page is entered as written; the sample is still recorded when the farm takes one.

Negative:
- An ABW with no sample cannot be checked against its count and weight.
- A schema change: in a Codespace, delete the local `Migrations` folder so the start script makes a new Initial migration (this drops and reseeds the development databases).

---

## Decision DEC-98: Products carry the farm's code, and it is shown first

Status: Proposed 2026-11-14; built on `feature/daily-record`, not compiled or run
Date: 2026-11-14
Related: DEC-61, DEC-96

### Context
Technicians know feeds by their code (N310 to N315 for Nu Ri by stage, FM for the fry mash): it is on the bag and in the logbook. The app named them "Uni-President Nu Ri N314 — lot N314-261020 (…)", so the code was buried in the middle and cut off in narrow lists.

### Options considered
1. Leave the names as they are.
2. Work the code out of the product name.
3. An optional Code on the inventory item, shown first wherever the product is named.

### Decision
Option 3. `InventoryItem.Code` (optional, up to 20 characters, stored in capitals), entered on the item form. `DisplayName` becomes "N314 · Uni-President Nu Ri" when there is a code (the code is not repeated) and stays "Brand Product" when there is none, so every place that names a product (lot lists, feedings, inventory, stock alerts, reports, warnings) leads with the code. The sample farm's feeds get FM and N310 to N315.

### Consequences
Positive:
- Lists and records read the way the farm talks; the brand and product stay beside the code.

Negative:
- An item without a code reads as before until someone fills it in.
- A schema change: in a Codespace, delete the local `Migrations` folder before starting (this drops and reseeds the development databases).

## Decision DEC-99: Pages read top to bottom, with fewer boxes

Status: Proposed 2026-11-14; built on `feature/page-structure` (from `feature/daily-record`), compiled and checked in a browser against sample data in both themes; not yet seen by the Owner
Date: 2026-11-14
Related: DEC-85, DEC-96

### Context
The Owner finds the screens crowded and plain, but every piece of information on them is needed. Looked at in a browser, the crowding came from where things sat, not from how much there was:
- Every block was the same white bordered card with a ruled header, so alerts, figures, filters, tables and side notes all looked equally important.
- On the batch page, three full-width alerts, a hint line, seven equal figures (the seventh wrapping onto a row of its own) and a footnote came before the tabs.
- The same fact showed two or three times: the Daily record's day status on the day tile, in a summary bar and in the table; the pond code inside the batch code ("EP-01 · 2026-09-EP-01-A"); "Stocked" on every feeding-sheet card.
- Sales scrolled sideways at 1366 px wide, and the harvests table hid its Status column.

### Options considered
1. Remove information to make room.
2. Keep everything, and give each page the same order and fewer boxes.
3. A new visual theme.

### Decision
Option 2. A page reads top to bottom: who it is (header), how it is doing (summary band), what needs a look (notices, inside the band), then the work (tabs or sections). Shared pieces in `fpms.less`:
- **Summary band** (`fpms-summary`): at most four headline figures (`fpms-figures`, units smaller than the number), the other figures on one line under them (`fpms-figures-more`), then one-line notices (`fpms-notices`, warn or error tint, icon first) instead of a full-width alert each. Used on the batch page (day of culture, ABW, FCR, survival; population, biomass, feed, mortality and harvested on the line below) and the pond page (area, depth, construction, open batch).
- **Sections without boxes**: a heading with a rule (`fpms-section-h`) groups content inside one panel; details read as a grid of label over value (`fpms-facts`) instead of one tall two-column table; reference sits beside the work on wide screens (`fpms-split`).
- **Card titles** have no rule under them, only space, and table column titles are no longer on a grey band; the totals row uses a theme colour. Every card in the app changes at once.
- **Pond tag** (`fpms-pond-tag`): a pond's code is the same tinted mark wherever ponds are listed (dashboard, feeding sheet, harvests), with "Batch B" beside it and the full batch code on hover.
- **One fact, one place**: the Daily record's summary bar is gone (out-of-range and dead counts head their own cards; the day's status is on its tile and the Feeding header); feeding tiles show a lot's kg only when a feeding used several lots; the feeding sheet shows a batch status only when it is not Stocked, and the pond's entered feedings and kg instead.
- **A day leads to its record**: a day square on Daily log status or the dashboard opens that batch's Daily record on that day, not the feeding sheet (Owner, 14 Nov); Record for this day is one tap from there. The Daily log status header loses "Open the feeding sheet", which repeated the Feeding tab.
- **Tables fit**: columns that belong together share a cell (sales: date and receipt, buyer and batch, total and paid, balance and due date; harvests: date and lot code, sale status above the kg bar). Status badges in one cell stack. A from-to date filter wraps as one.
- **Kept as the Owner chose (DEC-96)**: the feeding sheet's tile per feeding, the dashboard's three parts and the dots in its day squares, the Log calendar tab, Stocking details as the batch page's first tab. Farm at a glance is one panel with a cell per summary, five to a row.
- Single figures may drop trailing zeros (`num: 3 : true`, 24.500 reads 24.5); figures in a column keep fixed decimals.
- Fixed with it: the batch page's PCR health-check hint never showed, because it tested a batch status that does not exist (1 instead of Stocked, 2).

### Consequences
Positive:
- The batch page's tabs start about 200 px higher; the dashboard's pond rows are half as tall; sales and harvests fit a laptop screen without scrolling sideways.
- New pages have a pattern to follow instead of a card per block.

Negative:
- Sales can no longer be sorted by receipt number, paid amount or due date (date, buyer, kg, total, balance and payment status still sort); harvests can no longer be sorted by lot code. Search finds a receipt or a lot.
- Removing the rule under card titles changes every card; a page that relied on it to separate a header from a busy body may need a second look.
- The manual pond status form is folded under "Change status"; it opens by itself while a change is pending.



---

## Decision DEC-100: Size grading is a farm setting, off for the partner farm

Status: Proposed 2026-11-14; built on `feature/page-structure`; backend and client compile; not run against a database
Date: 2026-11-14
Related: DEC-67, DEC-82, DEC-85, DEC-86, DEC-94

### Context
The Owner says the farm does not grade harvests by size. Harvests and sales were built around grades (DEC-67, DEC-82): a sale sells kilograms from a harvest's grade lines, the harvest form asks for grade lines or graded crates, and the lists, Setup and sale form name grades everywhere. Pricing differs by buyer: some pay one price per kg, some by count from the ABW.

### Options considered
1. Hide grades in the lists only; the forms still ask for them.
2. A farm setting, like water testing (DEC-94): with it off, a harvest is its total kg and the screens leave grades out.
3. Remove size grades from the database, the API and every screen, and sell from the harvest directly.

### Decision
Option 2 (Owner, 14 Nov). `FarmProfile.UsesSizeGrading`, off by default and on the sample farm; Farm profile > "Harvests are graded by size".
- With it off, saving a harvest keeps one "Ungraded / mixed" line of the total kg less the kg recorded as not sold, and clears crate grades. Sales, dispatch receipts, crates on receipts (DEC-86), the trace report and the Σ sold + Σ not sold ≤ total check (DEC-67) work unchanged on that line. A harvest that already has a real grade line keeps its grades, so nothing sold from a grade moves.
- Pricing per buyer is unchanged: per kg, by count (the count comes from the harvest's ABW, DEC-82) or from a price table.
- Screens: the harvest form has no Size grading card and no "Grade each crate"; the harvests list has no Size grades column; Setup opens on Crate types and has no Size grades page; the sale form picks a harvest, not a harvest grade; the "ungraded kg" warning is not given. A harvest graded earlier still shows and edits its grades.
- The setting travels with the session (`TenantLoginInfoDto.UsesSizeGrading`), so every role sees the same screens without the Farm profile permission.

### Consequences
Positive:
- Recording a harvest asks for its total kg (or its crates) and nothing about size.
- Turning grading on later needs no data change; old ungraded harvests stay ungraded.

Negative:
- Printed documents still say "Ungraded / mixed" where a buyer's tally lists grades.
- Needs a new database in a Codespace (delete the local Migrations folder) for the new column.

---

## Decision DEC-101: A figure shows how it is worked out, and the Daily record shows the figures as of that day

Status: Proposed 2026-11-14; built on `feature/page-structure`; backend and client compile, calculator and harvest tests pass; checked in a browser against sample data
Date: 2026-11-14
Related: DEC-53, DEC-88, DEC-97, DEC-99

### Context
The Owner asked to tap ABW, FCR and survival to see how they were worked out, especially an estimated survival above 100%, and to see the batch's figures on each day of the Daily record. The figures are never stored: `IndicatorCalculator.Compute` works them out from the records on every request, so both asks are the same formula written out, or run on fewer records.

### Options considered
1. A help page describing the formulas.
2. The working of each figure with this batch's numbers and links to the records used, and the same figures as of any day.
3. Store a daily snapshot of the figures.

### Decision
Option 2.
- The batch's headline figures (day of culture, ABW, FCR, survival) are buttons (`fpms-batch-figures`). Each opens a panel with its working in this batch's numbers: ABW from the latest growth sample (weight ÷ pieces, or as written, DEC-97) or a later harvest's ABW, with a link to it; FCR = feed fed ÷ (est. biomass + harvested kg), biomass = est. population × ABW ÷ 1,000; survival = (est. population + harvested pieces) ÷ PL stocked, the population starting from the latest survival estimate (with a link to its sample) less the dead and harvested logged after it, or from PL stocked less all of them (DEC-53). Above 100% says what to check. A closed batch shows final FCR and survival rate.
- `BatchIndicators` reports where its figures came from (ABW source, survival estimate, mortality and pieces subtracted); `BatchFacts` carries feed per day, and `BatchFacts.AsOf(day)` keeps only the records up to that farm day. `Batch/GetIndicatorsOn(id, date)` runs the same formula on them.
- The Daily record's Day view shows "Figures at the end of <day>" (or "so far today"), compact, with the same working.
- No figure is stored; nothing changes in the database.

### Consequences
Positive:
- A surprising figure can be traced to the record behind it and corrected there.
- The figures for any past day match what the batch page showed that evening, as long as no older record was corrected since.

Negative:
- Figures as of a past day change when an older record is corrected later; that is the correct figure, but it can differ from one written down at the time.
- The Week view does not yet show figures per day (one request per day).

---

## Decision DEC-102: The dashboard's ponds stay a calendar, one tidy row per pond

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser against sample data in both themes
Date: 2026-11-14
Related: DEC-89, DEC-96, DEC-99

### Context
The Owner wants a modern, user-friendly dashboard and found the ponds table crowded: fourteen columns in one card, the cycle code cut off, "check count" wrapping beside the survival, the day squares competing with the figures. Every piece of information stays.

### Options considered
1. A card per pond, each with its own 7-day strip.
2. The calendar kept as one row per pond, redesigned.
3. Both, with a switch.

### Decision
Option 2 (Owner, 14 Nov): one row per pond keeps a day readable down every pond.
- The ponds sit on the page ground under a "Ponds" heading with the toolbar; the calendar is one panel, not a table inside a card.
- A row is the pond (tag and batch letter, the full cycle code under them), its last 7 days, a rule, then Day, ABW (g), FCR and Survival. Cells fill the row, so text sits in the middle and the rule runs unbroken.
- Last sample and the water column were removed later the same day (Owner): both are on Daily log status. A pond with a water alert says "Water alert" under its name and has a gold edge; the Alerts filter still works.
- Today's date is marked in the header as well as by the ringed square. Survival above 100% shows "check count" under the figure.
- Needs attention moved beside the ponds on a screen 1500 px wide or more (staying in view while the page scrolls), and under them otherwise. It is one panel: each group with something in it is a heading with its count and icon that opens its to-do list (what, where and since, and the action); the most urgent opens by itself; a closed group shows its first item.
- Farm at a glance lost the Today's feeding tile (Owner): the Feeding tab and Needs attention cover it.
- The legend and "See the full status" share one footer line. The Cycle filter shows only when more than one cycle runs.
- A day square still opens that pond's Daily record on that day.

### Consequences
Positive:
- Each row is two short lines; the calendar fits a 1366 px screen without scrolling sideways.
- The first thing on the page is the farm's state; what needs doing sits beside it instead of above it.

Negative:
- On a phone the calendar scrolls sideways inside its panel, as before.

---

## Decision DEC-103: Daily log status in the dashboard's look, with the water alert

Status: Proposed 2026-11-14; built on `feature/page-structure`; backend and client compile, logbook tests pass; checked in a browser at 1000 and 1366 px in both themes
Date: 2026-11-14
Related: DEC-50, DEC-89, DEC-94, DEC-102

### Context
The dashboard's ponds calendar was redesigned and lost its Last sample and Water columns, on the understanding that Daily log status shows them (DEC-102). Daily log status showed the last mortality, growth sample and chemical, and whether water was tested each day, but not whether a reading was out of range. Its grid of a pond column, 14 days and three "last" columns needed about 1,100 px and was crowded on the Owner's screen (about 1,000 px).

### Options considered
1. Keep the page and add a Water column.
2. Each pond as two lines: the pond and its days, then what was last logged under the days, with the water alert.

### Decision
Option 2.
- The page takes the dashboard calendar's look: the toolbar on the page ground, one panel, today marked in the header, a gold edge on a pond with a water alert.
- Each pond is two lines in one grid: the pond (tag, batch letter, full cycle) beside its days, which share the width; under the days, "Last mortality", "Last growth sample" (warned in words over 14 days) and "Last chemical", then the water: "Water in range", or the latest out-of-range readings and their day as a chip that opens the reading. Fourteen days fit a 1,000 px screen; 31 scroll inside the panel.
- The server adds, per batch, the latest out-of-range readings in the 7 farm days to today (the dashboard's alert window), and per day whether a reading was out of range. That day's water circle turns gold with a ring, its title says so, and the legend shows "Water out of range" when it appears.
- A "Water alerts" filter joins All batches and With gaps. The Cycle filter shows only when more than one cycle runs.

### Consequences
Positive:
- Everything the dashboard left out is on this page, and a water alert can be traced to the day and the reading.

Negative:
- Rows are taller (two lines), so fewer ponds fit on one screen.

---

## Decision DEC-104: The batch page's tabs fit a 1,000 px screen

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-14
Related: DEC-88, DEC-99, DEC-101, DEC-103

### Context
The Owner's screen shows the app about 1,000 px wide. On the batch page the Harvests tab ran off the screen; the Feeding and Logs tabs wrapped "recorded Nov 14, 2026 6:20 PM" over three or four lines; the Daily record's toolbar wrapped Record for this day onto its own line, its day tiles ran to four lines, and on today it showed the same four figures twice.

### Decision
- Daily record: the day and Record for this day share the first line, the Day/Week, arrows and Go to controls the second. A day tile is three short lines: the date, its day of culture, then "4/4 fed" with a water mark (a drop, or a struck-out drop; the words are in its title and for screen readers; no mark on a day the farm does not test, DEC-94). "Figures at the end of" a day shows only for past days: on today the summary band is already today's. "Entered" shows the time alone on the record's own day, else the day and time.
- Feeding and Logs tabs: the date carries its day of culture under it ("Day 57"); a log's time sits on that line too; "By" is the name and a short "entered 2:20 PM". Feeding kg have one decimal, or three when a feeding on the page was weighed to the gram, so the column keeps one width.
- Harvests tab: the four boxed totals are one figures band; the note is one line in the band; Sold, Not sold and still to account for share a "Where it went" cell with the kg bar, as on the Harvests list (DEC-99); the lot code sits under the date and the tally sheet is an icon button. The totals row is gone: the band holds the totals.
- Card titles on the batch page have no icons.

### Consequences
Positive:
- Every tab fits 1,000 px without scrolling sideways.

Negative:
- Log times no longer show the year on the batch page's lists; the day of culture places them in the batch.

---

## Decision DEC-105: The feeding sheet's tiles keep their own height and room for the lot

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes and at phone width
Date: 2026-11-14
Related: DEC-61, DEC-95, DEC-96, DEC-99

### Context
The feeding sheet keeps a tile per feeding (Owner, DEC-96). At 1,000 px an open feeding cut the feed lot's name off ("N313 grower · lot G"), showed "kg" twice, and stretched the tile beside it into a tall empty box; an unrecorded tile wrapped "Record Feeding 3 usually 14:00 Current feeding" over two lines; the Save button wrapped; Pond and Date sat in a box of their own.

### Decision
- Pond, Date and Today are one line on the page ground.
- A pond's feedings are a grid of tiles (two to a row at 1,000 px, one on a phone), each as tall as its own content.
- An unrecorded tile: "Record Feeding 3" with the usual time on the right (a clock and "14:00", "usually" for screen readers); "Current feeding" is a tag under it.
- An open feeding: Fed and Not fed at full touch size; each feed lot on its own line across the tile, its kg under it with one "kg" label; "Time fed (optional)" and the notes under that.
- The Save button stays on one line; its note is one sentence.

### Consequences
Positive:
- The lot's full name and the kg box are readable on a tablet; opening a feeding no longer moves the others.

Negative:
- An open feeding with several lots is a little taller (a line per lot and one for its kg).

---

## Decision DEC-106: Record operations as one panel, with this pond today above it

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-14
Related: DEC-96, DEC-97, DEC-99

### Context
At the Owner's 1,000 px the side column of Record operations (DEC-96) falls under the form, so "This pond today" came after Save. The form was four boxes (pond and type, the readings, notes, then Save alone); the seven kinds of entry took four rows and still filled the screen after one was chosen.

### Decision
- "This pond today" is a band above the form at every width: the pond, the day, Open the Daily record, then feedings, water quality, mortality and the last growth sample on one line. The last few entries of the chosen kind stay beside the form on a wide screen and under it otherwise.
- The form is one panel: its parts are sections divided by rules, and Save with the form hint is its footer.
- Observed at sits beside the pond, with a shorter hint ("Farm time. For a paper sheet, the time written on it.").
- The kinds of entry are smaller tiles, three or more to a row; the chemical tile reads "Chemical or supplement" (its full name for screen readers).
- A fold's name ("Other readings") keeps one line; its hint wraps under it.
- Section titles have no icons.

### Consequences
Positive:
- What is already in for the day is the first thing on the page; the form reads top to bottom as one thing.

Negative:
- On a wide screen the side column now holds only the recent entries; "This pond today" is above the form there too.

---

## Decision DEC-107: Harvests and sales fit a 1,000 px screen

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-14
Related: DEC-85, DEC-99, DEC-100, DEC-106

### Context
At the Owner's 1,000 px the Harvests list ran 68 px and the Sales list 169 px off the screen; their filters sat in a box of their own. Record sale squeezed each line into a table row (the harvest's name cut off, the price method and price stacked in one narrow cell), with a four-line note under it and "Add grade" on a farm that does not grade. Record harvest was five boxes and "Total kg (farm weight)" wrapped and pushed its field down.

### Decision
- Lists: the search, filters, status chips and filter tags sit on the page ground above the list's panel.
- Sales list, four columns: date, receipt and payment status (badges stacked); buyer, batch and lot codes; total with its kg and the amount paid; balance with its due date and the Payment button. The receipt number opens the dispatch receipt, so the print button is gone. Sorting by kg or payment status is no longer offered; the chips filter by payment status.
- Harvests list: the date with its time and lot code under it; the pond with its batch and cycle (the cycle code never breaks at its hyphens); total kg with the harvest type under it; the sale status and kg bar; the tally sheet as an icon button.
- Record sale: one panel; a line sold is a block: the harvest across the top, then Total Harvested kg, Price agreed, Price / kg and the amount, each with its label; price terms under them. "How kg and prices work" folds the note. New amounts use Total Harvested kg; legacy buyer weights stay preserved and visible in historical reporting (DEC-148). The button is "Add another harvest", or "Add grade" on a farm that grades (DEC-100). The total kg and amount sit in the section's title line.
- Record harvest: one panel with Save and Cancel as its footer; "Total kg" with "Farm weight" as its hint; the batch reads "HP-01 · Batch B".

### Consequences
Positive:
- All four screens fit 1,000 px without scrolling sideways; a sale line's harvest and price are readable.

Negative:
- The Sales list cannot be sorted by kg or payment status any more.

---

## Decision DEC-108: Ponds list two to a row, and the pond page in the new look

Status: Reverted 2026-11-14 at the Owner's request: both pond screens are back as they were before this decision (the DEC-99 versions). The styles it added stay in `fpms.less`, unused.
Date: 2026-11-14
Related: DEC-99, DEC-102, DEC-104

### Context
At the Owner's 1,000 px the Ponds list showed one tall card per row inside an outer card, so six ponds made a page about 2,500 px long. Its day squares opened the feeding sheet, unlike the dashboard and Daily log status (DEC-102), and showed no counts. The pond page's Details tab was a 13-row two-column table.

### Decision
- Ponds list: the outer card is gone; the search and filter sit on the page ground and the pond cards follow, two to a row at 1,000 px. A card: the pond tag with its name and area under it and its status; the batch as "Batch A · Day 52"; ABW, FCR and survival as figures with biomass, feed and the last sample on one line; the latest water reading on one line; the last 7 days with their counts and dots, each opening the batch's Daily record on that day; a water alert as one line with Open log and a gold edge. The note that values are what was entered moves into the page's subtitle.
- Pond page: Details as grouped facts in columns (Pond; Size and build; Water and aeration; Location and notes); the Batches tab shows "Batch B" with its cycle; section titles have no icons.
- The "today" chips under a pond's days (Feeding 2/4, Water) are gone: today's square shows the same with its count and water circle.

### Consequences
Positive:
- Six ponds fit in about half the length; a day reads the same on every calendar.

Negative:
- Today's progress is read from the square, not spelled out under the days.

---

## Decision DEC-109: The farm profile as one panel, with how the farm works near the top

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-14
Related: DEC-61, DEC-94, DEC-99, DEC-100, DEC-106

### Context
The farm profile was four boxes with Save under them. Its "Settings" box mixed how dates show (time zone, date and time display, the permit alert) with the settings that change what other screens ask for and count (farming system, feeding schedule, water tested every day, harvests graded by size), the latter at the bottom of the page. At 1,000 px "Document alert window (days)" wrapped, and the date display and province choices were cut off.

### Decision
- One panel with Save and Cancel as its footer (as DEC-106).
- Sections in this order: Farm details; How the farm works (farming system, feeding schedule, water quality tested every day, harvests graded by size, each tick box with its explanation lined up under it); Address; Contact; Dates, times and alerts (time zone, permit alert in days, date display, time display).
- "Document alert window (days)" reads "Permit alert" with "days" beside the box.
- The address row gives Province the room for its longest name.
- Section titles and the Farm details | Ponds tabs have no icons.

### Consequences
Positive:
- The settings that change other screens are seen first after the farm's name; nothing is cut off at 1,000 px.

Negative:
- None known.

---

## Decision DEC-110: Inventory fits a 1,000 px screen, the product code first

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-14
Related: DEC-98, DEC-99, DEC-107

### Context
At the Owner's 1,000 px the item name ran over three or four lines beside separate Category and BAI number columns (Category repeats the filter chips; the BAI number broke at its hyphens). The lots table broke lot numbers ("G-" / "2210") and dates over three lines and ran past its panel with three buttons per lot.

### Decision
- The search and category chips sit on the page ground above the list (DEC-107).
- An item is its product code as a tag (DEC-98), then its brand and name; category, feed type and BAI number are one muted line under it. Columns: item, on hand, stock, actions.
- A lot is its number with "received …" under it; expiry stays on one line; the Negative and Reconcile flags sit under the quantity on hand. The lot number opens its movements, so the Movements button is gone; Adjust and Mark reconciled stack.
- Quantities on hand drop trailing zeros (1,200 kg, 75 kg); grams still show when there are any.
- The chosen item's row takes the theme's tint.

### Consequences
Positive:
- Both tables fit 1,000 px; an item reads as one line plus its details.

Negative:
- Quantities in the On hand column no longer share one number of decimals.

---

## Decision DEC-111: Fry deliveries fit a 1,000 px screen, with the delivery's PL as a summary

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px
Date: 2026-11-14
Related: DEC-93, DEC-99, DEC-107

### Context
At the Owner's 1,000 px the Fry deliveries list was 1,048 px wide in a 717 px panel (nine columns). A delivery's page split at Bootstrap's large breakpoint (992 px), so its form sat in two thirds of the width beside Status history: labels ran over three or four lines and fields cut their values off ("PHC-2026-"). Where the PL went (stocked, not stocked, against the papers) was a sentence under the form.

### Decision
- List: filters on the page ground; five columns: the delivery with its hatchery under it; delivered with the PL age; PL counted with the difference from the papers; PL left; and separately labelled delivery status and stocking state, with the cycle link belonging to stocking. The status filter, sort and export continue to use delivery status. The cycle code never breaks at a hyphen. Sorting by hatchery is no longer offered; search finds a hatchery.
- A delivery's page opens with a summary band: PL counted (against the papers), stocked, not stocked or left to stock, PL age; then "Stocked into cycle …" and "Stocking finished … by …" with the shortfall reasons as notices. The form and its side column split only from 1,200 px; below that Status history follows the form.
- Section titles have no icons.

### Consequences
Positive:
- Both screens fit 1,000 px; a delivery's outcome is read before its fields.

Negative:
- The deliveries list cannot be sorted by hatchery.
---

## Decision DEC-112: Buyers, hatchery sources and cycles fit a 1,000 px screen

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-14
Related: DEC-99, DEC-107, DEC-111

### Context
At the Owner's 1,000 px every table on these screens was wider than its 717 px panel: Buyers 875 px (seven columns), Hatchery sources 852 px, Production cycles 800 px, and a cycle's batches 825 px in a 472 px column beside the fry delivery. A cycle's page showed its totals as two loose figures under the delivery, and its "closed" and "close every batch first" messages in two different places. In the hatchery edit dialog, the Add certificate form stuck to the bottom of the dialog and covered the certificate rows when scrolled.

### Decision
- All three lists: filters on the page ground, the list in one panel; columns that each hold what belongs together; actions stack in their cell.
- Buyers: buyer (type and address under the name), contact with phone, sales total with the number of sales, status. A buyer's sales open above the list as "Date · receipt", kg, amount, payment; the chosen buyer's row is marked.
- Hatchery sources: the short code as a tag before the name, address and contact under it; one Papers column for accreditation (badge and BFAR no.) and the health certificate (number and expiry; expired shows an icon and the word, not colour alone); status with the number of cycles. Certificates in the dialog: number with type, valid from and to, status, recorded by.
- Production cycles: cycle (hatchery code and lot under it), started, PL stocked "of … received", batches with how many are open, status.
- A cycle's page opens with a summary band (PL received with PL age and delivery date; stocked with not stocked or left; feed to date; harvested), and "closed … as …" or "close every batch first" as its notice. Batches take the full width: pond tag and "Batch X" with its status, stocked date with PL, DOC, ABW, FCR, survival. The fry delivery follows as grouped facts, with Reopened beside it from 1,200 px.
- In a dialog only the first card's footer (Save) stays in view; a later card's footer stays under its own content.
- Section titles have no icons. Codes sit in a `fpms-nowrap` span, so they keep their normal hyphens and copy as typed (amended 2026-12-11; they were once written with non-breaking hyphens, which broke search after a copy and paste).

### Consequences
Positive:
- Every table on these screens fits 1,000 px; a cycle's totals and state are read before its batches.

Negative:
- Contact, accreditation and certificate are no longer separate columns, so they cannot be scanned down one column each.
---

## Decision DEC-113: The batches list fits a 1,000 px screen

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-14
Related: DEC-99, DEC-107, DEC-112

### Context
At the Owner's 1,000 px the Pond batches list was 944 px wide in a 717 px panel: ten columns, with the batch, cycle and pond codes each in their own column.

### Decision
- Filters on the page ground, the list in one panel.
- Six columns, the same as a cycle's batches (DEC-112): the batch as its pond tag and "Batch A" (full code in the tooltip), with its cycle and status under it; stocked date with the PL stocked; DOC; ABW; FCR; survival ("Above 100%" written out, not only coloured).
- Sorting is by pond (the Batch column) or stocking date. Sorting by cycle, status or PL is no longer offered; the status filter and search cover the first two.

### Consequences
Positive:
- The list fits 1,000 px and reads the same as the batches on a cycle's page.

Negative:
- The list cannot be sorted by cycle, status or PL stocked.
---

## Decision DEC-114: Stock a batch and the Logbook fit a 1,000 px screen

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px
Date: 2026-11-14
Related: DEC-96, DEC-99, DEC-107

### Context
In Stock a batch, the ponds step was 936 px wide in a 724 px dialog, and a density warning ran off the edge. Deliveries were radio lines that were hard to tell apart. In the Logbook, Details was squeezed to one word per line and the table was 810 px in a 717 px panel.

### Decision
- Stock a batch: each fry delivery is a tile (`fpms-choice`): lot and age, hatchery and date received, PL left of received with PL age, health certificate. The chosen tile has a border and tint as well as its radio. The ponds step has four columns: the pond (tick, tag, name, area and system), prepared, stocking count, density with its band; the density note wraps. Review has five columns (pond with stocking time; PL with PL/m²; dead; transport; water). Section titles have no icons.
- Logbook: filters on the page ground. Five columns: observed; the record (pond tag and "Batch A", type, Out of range and High mortality badges); details, with each reading kept on one line (`fpms-readings`); recorded by; actions stacked. A note is not repeated when it is already the summary.

### Consequences
Positive:
- Both fit 1,000 px; a delivery and a log's readings read at a glance.

Negative:
- The Logbook's Type column is gone; sorting by type is on the Record column.
---

## Decision DEC-115: Farm admin, harvest setup, reports and account pages fit a 1,000 px screen

Status: Proposed 2026-11-14; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-14
Related: DEC-99, DEC-107, DEC-114

### Context
At the Owner's 1,000 px, Users was 1,018 px wide in a 717 px panel, Permits and licenses 1,166 px, Farm standards up to 957 px, Crate types 723 px, and four report tables up to 809 px. The Activity log's date boxes cut the date off. Report headline numbers were loose boxes; money values ran out of them.

### Decision
- Users: four columns (the person with username and email; role; status badges stacked; actions stacked).
- Permits and licenses: filters on the page ground; four columns (document with category and reference no.; issuing agency with issue date; status with expiry; View, Edit, Renew, Archive as stacked text buttons instead of icon buttons).
- Farm standards: "Differs from standard" and "Unsaved" move under the row's name; Save and Reset stack; full-size buttons; shorter headers ("Farm min.", "System").
- Crate types: Default and Active as labelled ticks in one Use column.
- Activity log: filters on the page ground, date boxes wide enough for the whole date.
- Reports: the trace box, report choice and filters on the page ground; headline numbers as a compact summary band, with the detail as a note under each number; section headings without icons; the batch indicators as facts. Tables merge columns: harvests (date with pond and batch; kg with boxes; ABW with pieces), harvest by batch, sales by buyer (sales count, average price and overdue under their figures), sales (date, receipt and buyer together; paid under balance; due date under payment), water-quality exceptions and inventory movements. Tables side by side only from 1,200 px.
- My account: Appearance sits under Profile, so the page has no gap.
- Printable sheets (log sheets, buyer tally) and the trace report keep their print layouts.

### Consequences
Positive:
- Every table on these pages fits 1,000 px.

Negative:
- Some report columns can no longer be sorted on their own (sale count, average price, overdue, receipt, paid, unit cost).
---

## Decision DEC-116: Review before saving, a Saved note with Undo, and details as ruled rows

Status: Proposed 2026-11-15; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-15
Related: DEC-65, DEC-99, DEC-101

### Context
Saving showed a brief corner message from the framework; removals asked "Are you sure?" with OK and Cancel; nothing showed what was about to be saved. Long details (Stocking details, readings in the Daily record) sat in a three-column grid where a long value made a tall, uneven cell. The Owner asked for details as a table with clear lines, and a better saving feedback with a review step. The Owner also asked why there is no super-intensive farming system: DEC-65 removed it because PNS/BAFS 197:2025 has no density band for it, and the Owner chose to keep it removed.

### Decision
- **Review before saving.** Forms that save carry `fpmsReview`. On a valid submit, a review lists what was entered (a new record) or only what changed, old → new (an existing record). Going ahead uses the form's own submit words ("Save", "Add certificate"); "Back to editing" returns to the form. An existing record with nothing changed saves without asking. Fields and labels are read from the form itself, so pages add nothing else.
- **Removals.** `confirm()` uses the same review panel: the title names the action, the button carries its verb ("Remove certificate", "Void entry", "Archive"), and removals have a red button and a warning icon.
- **Easy to reverse acts at once.** Deactivating or reactivating a buyer or hatchery, and archiving a permit, act straight away and offer Undo for ten seconds instead of asking first.
- **Saved note.** A note in the bottom corner says what was saved, read out by screen readers, with Undo where it applies; it leaves after six seconds (ten with Undo), respects reduced motion, and spans the width on a phone.
- **Preference.** My account > Review before saving: "New records and changes" (default) or "Changes only", per device, for people who enter many new daily records. Removals always ask.
- **Details as ruled rows.** `fpms-facts` shows label on the left and value on the right, with a thin rule under each row: two columns of rows when there is room, one below. Daily record water readings use the same rows, one reading per row.
- **Not covered:** sale entry keeps its own review step; inline Save buttons in setup tables (size grades, crate types) and the feeding sheet's quick entries save without a review.

### Consequences
Positive:
- What is saved is seen before it is saved; removals say exactly what they remove; reversible changes can be undone.

Negative:
- One more step on every save, unless "Changes only" is chosen.
---

## Decision DEC-117: Record operations shows what was saved

Status: Proposed 2026-11-15; built on `feature/page-structure`; checked in a browser at 1,000 px
Date: 2026-11-15
Related: DEC-96, DEC-106, DEC-116

### Context
After saving a new entry in Record operations, the form and the pond's "today" band disappeared and a plain "Saved." box took their place: it did not say what was saved, warnings sat under "Saved." in the same box, the figures were one small line, and the page jumped to the top of the window (not of the log drawer). The DEC-116 review missed the readings (their names are bound through NgModel, not the element) and the choices made with buttons (record type, cause, activity), and called a new entry "your changes" because the observed time starts filled in.

### Decision
- **After saving:** the pond's "today" band stays, refreshed; under it a saved panel: "Saved: Water quality, HP-01" with the observed time, then what was saved as ruled rows (the same lines as the review), then "Check this" with any warnings, then "HP-01 now" (day of culture, ABW, FCR, est. population, feed). Next steps: Record another (same kind), Record something else, Correct it (opens the saved entry), Open the Daily record. Green edge, gold when there is something to check; the panel's heading takes focus and scrolls into view, below the fixed top bar and inside the log drawer.
- **Review:** reads fields by name, id or label; reads button choices from their radiogroup (the chosen option); lists rows in screen order; shows a date and time in the farm's format; carries the field's own warning ("Out of range (4–9 mg/L)") under its value. Forms say whether they add a record (`fpmsReviewNew`), so a new entry is reviewed as new.
- Saving changes to an existing entry shows the same panel with "Changes saved" and the changed fields.

### Consequences
Positive:
- The person sees what went in, what to check and where the pond stands, without leaving the page.

Negative:
- The panel is longer than the old box; the next entry is one tap away (Record another).
---

## Decision DEC-118: The feeding sheet reviews before saving and marks what was saved

Status: Proposed 2026-11-15; built on `feature/page-structure`; checked in a browser at 1,000 px
Date: 2026-11-15
Related: DEC-96, DEC-105, DEC-116, DEC-117

### Context
The feeding sheet saves several ponds' feedings at once from a save bar at the bottom of the window. Nothing was shown before saving; after saving, a "Saved n feedings" box appeared at the top of the page, out of sight, with the warnings in it rather than on the feedings they concern. A correction did not show what it replaced, and Void did not say what it voided or what went back to stock.

### Decision
- **Before saving:** a review with one row per feeding ("EP-01 · Feeding 3: 26 kg N313 grower · lot G-2210 · fed 14:00", or "Not fed · Molting") and a line for the day: how many fed, kilos drawn from stock, how many not fed. A correction shows what it was, then what it becomes; a lot short of stock is flagged on its row. The button says "Save 2 feedings". With "Changes only" (My account), new feedings save without the review; corrections are always reviewed.
- **After saving:** each saved tile has a green outline and "Saved just now", with its warnings on the tile; the Saved note in the corner gives the count, the kilos from stock and how many to check; the panel at the top lists every saved feeding and the warnings, as in Record operations (DEC-117). The marks clear when the date or pond changes.
- **Void:** the reason is still typed on the tile; the review then shows what was saved and the reason, with a red "Void feeding" button; the note says how many kilos went back to stock.

### Consequences
Positive:
- What goes into stock records is seen before it is saved, and the result is seen where the person is working.

Negative:
- One more tap per save unless "Changes only" is chosen.
---

## Decision DEC-119: The sidebar collapses to icons

Status: Proposed 2026-11-15; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes and at 390 px
Date: 2026-11-15
Related: DEC-99

### Context
On the Owner's 1,000 px screen the 250 px sidebar leaves a 717 px panel, which is why many tables had to merge columns. The Owner asked for the sidebar to collapse into a narrow bar showing only the icons. AdminLTE's own mini mode was turned off on desktop (DEC-99 fixed the sidebar's geometry), and the header menu button was hidden on desktop. On a phone the menu button also needed two taps the first time: the drawer's open state was read the wrong way round.

### Decision
- **Collapsed:** 72 px wide. The logo becomes the shrimp mark; menu items, My account, Help and Sign out show their icons only; the current page keeps its highlight; the "Production level" and "Farm level" headings become a thin line; the user panel shows the initials. Labels stay in the page for screen readers and appear as a tip beside the icon on hover or keyboard focus.
- **Toggles:** the menu button (☰) in the top bar, now shown on desktop too, and a Collapse / Expand button at the foot of the sidebar; both say whether the navigation is open.
- **Remembered per browser**, like the colour theme; the first visit starts expanded (Owner's choice).
- The page, header and footer follow the width through `--fpms-nav-w`; the width changes in about 160 ms, without motion when reduced motion is set. Hover does not expand the sidebar.
- Phones and narrow windows keep the slide-in menu; one tap opens it and the next closes it.

### Consequences
Positive:
- About 180 px more for the page on a laptop when collapsed (717 px to about 895 px).

Negative:
- Collapsed, a menu item is known by its icon until hovered.
---

## Decision DEC-120: The collapsed sidebar opens on hover; no menu button

Status: Proposed 2026-11-15; built on `feature/page-structure`; checked in a browser at 1,000 px and 800 px
Date: 2026-11-15
Amends: DEC-119

### Context
The Owner did not want the menu button (☰) in the top bar and asked for the collapsed sidebar to open on hover instead. The system is not used on phones. The menu button was also the only way to open the slide-in menu on any window narrower than 992 px (a laptop window snapped to half the screen, a tablet held upright).

### Decision
- **No menu button** at any width.
- **Hover:** collapsed, the sidebar opens to full width over the page when the mouse rests on it for a quarter of a second, with a shadow; the page does not move. It closes when the mouse leaves. Keyboard focus opens it at once. Touch does not hover: a tap opens the page. The tips beside the icons (DEC-119) are removed, since the labels show on hover.
- **Collapse / Expand** at the foot of the sidebar stays: it is how the sidebar is kept open (giving the page its width) or closed, and how a touch screen expands it.
- **Narrow windows (under 992 px):** no slide-in menu; the sidebar is always the 72 px icon bar and opens on hover, and the Collapse button is not shown there.

### Consequences
Positive:
- No menu button; the navigation is always on screen, at any width.

Negative:
- On a touch screen narrower than 992 px the labels cannot be shown; the icons are the only cue there.
---

## Decision DEC-121: The trace report's "not recorded" list as a light, grouped panel

Status: Proposed 2026-11-15; built on `feature/page-structure`; checked in a browser at 1,000 px in both themes
Date: 2026-11-15
Related: DEC-72, DEC-84

### Context
Above the trace sheet, the items the sheet prints as "Not recorded" were a full gold alert box. Its "Open …" buttons showed as empty boxes (the alert's link colour hid their text), and the same missing item was listed once per record (four identical "Withdrawal period for PB" lines).

### Decision
- A white panel with a gold left edge and a warning icon; the heading gives the count ("5 items not recorded"), and the explanation is one muted line.
- Items are grouped under the sheet's sections (Origin, Farm, Grow-out, Where it went). The same item for several records is one line: "Withdrawal period for PB · AquaTest Bacillus probiotic — chemicals and supplements · 4 records: Nov 2, …".
- Each line ends with a visible button to where it is recorded ("Open inventory →").
- The saved panel in Record operations and on the feeding sheet gets its coloured edge the same way (it was hidden by the card border).

### Consequences
Positive:
- What is missing, and where to fix it, reads at a glance; repeats no longer crowd the list.
---

## Decision DEC-122: The system administration pages fit a 1,000 px screen and ask before account actions

Status: Proposed 2026-11-15; built on `feature/page-structure`; checked in a browser at 1,000 px
Date: 2026-11-15
Related: DEC-99, DEC-107, DEC-116

### Context
At 1,000 px, System health's backup history was 1,012 px wide in a 717 px panel, Reference data 919 px, Farms 849 px and the security logs 735 px. System health showed its figures as loose boxes and its alerts in a separate card. Unlocking an account, issuing a temporary password and opening farm registration happened at a click, with no statement of who or what.

### Decision
- **System health:** a summary band (database size against its limit, disk free, server errors in the last 24 hours, version) with the alerts as notices under it (Critical in red with a cross, Warning in gold with a triangle), or one line saying all is well. The backup history has its filters on the page ground and five columns: started; job with its result; size; file with its host; message. Long file names break inside their cell.
- **Reference data:** five columns: the parameter as its code tag and name, with its unit; optimal range; physical limits; frequency, with "Required at stocking" under it; status. The edit dialog is a form, reviewed before saving (DEC-116).
- **Security logs:** filters on the page ground. Sign-in attempts: time; the name typed with its farm code; result; IP address. System events: time; farm with the user; the method with its service; ms; result with the error type.
- **Farms:** the farm as its code tag with its name under it; registered; accounts; status; actions stacked. Activating or deactivating a farm and opening or closing registration go through the review; opening registration has a red button.
- **Account recovery:** the users as person (name, then username), role and status, with a labelled radio. Unlock and Issue temporary password show a review naming the account, the farm, how identity was verified and the note; issuing has a red button.

### Consequences
Positive:
- Every table on these pages fits 1,000 px; account and registration actions say exactly what they do before they do it.

Negative:
- The security logs can no longer show the service and method in separate columns.
---

## Decision DEC-123: The feeding schedule is set with one time picker per feeding

Status: Proposed 2026-11-17; built on `feature/page-structure`; checked in a browser at 1,000 px
Date: 2026-11-17
Related: DEC-61, DEC-109

### Context
Farm profile asked for the feeding schedule as typed text ("06:00, 10:00, 14:00, 18:00"): 24-hour times with colons, separated by commas. It was easy to mistype and gave no picker on a tablet. The Owner asked for a better way to set the times.

### Decision
- A list with one row per feeding ("Feeding 1", "Feeding 2", …), each with the browser's own time picker (a clock wheel on a tablet, in the device's 12- or 24-hour style).
- "Add feeding" adds a row two hours after the last (at most 8); × removes one (at least 1). Rows go back into time order when the person leaves a field, so Feeding 1 is always the earliest.
- A time used twice, or a row left without a time, is shown under the list and keeps the form from saving.
- The saved value is unchanged (the same comma-separated text), so the server, the feeding sheet and existing farms are unaffected. The review before saving lists each feeding's time.
- Built as a shared control (`fpms-time-list`) so another list of times can use it.

### Consequences
Positive:
- No typing of separators; mistakes are caught before saving.
---

## Decision DEC-124: Super-intensive is back, with a band the farm sets

Status: Proposed 2026-11-17; built on `feature/page-structure`
Date: 2026-11-17
Amends: DEC-65

### Context
DEC-65 removed super-intensive because PNS/BAFS 197:2025 gives it no density band. The Owner farms at super-intensive densities and has no published values, but Farm Standards (DEC-58) already lets the Farm Owner set the farm's own band for any farming system and construction type.

### Decision
- **Farming systems:** Extensive, Semi-intensive, Intensive and Super-intensive (value 4).
- **Its band:** one row per construction type (earthen, concrete, HDPE-lined) with no minimum and no maximum, and the source "No value in PNS/BAFS 197:2025; set the farm's own in Farm Standards". An open band judges every density as within, so a super-intensive stocking saves without a density warning until the farm sets its own values.
- **Farm Standards** shows "None in the national standard" for those rows and, until the farm sets values, "Set the farm's own; until then densities are not checked." Once set, the farm's band warns as for any other system.
- Stock a batch says "no band set (Farm standards)" for such a pond.
- The rows are added by the host seed at start-up (existing rows are left alone); no schema change, since the system is stored as a number.

### Consequences
Positive:
- Super-intensive ponds are named as what they are, and the farm can give them a band.

Negative:
- Until the Farm Owner sets the band, super-intensive densities are not checked at all.
---

## Decision DEC-125: Record, correct and void from the Daily record; the drawer shows the day as a checklist

Status: Proposed 2026-11-17; built on `feature/daily-record-actions` (from `feature/page-structure`)
Date: 2026-11-17
Related: DEC-96, DEC-104, DEC-116, DEC-117, DEC-118

### Context
The Daily record showed one pond's day read-only, with one "Record for this day" button. To correct or void an entry, or to fill a gap, the person left it for Record operations and chose the pond, day and kind again. The log drawer's "Today so far" was a row of chips, which did not show what was still missing.

### Options considered
1. Edit inside the Daily record's rows: water quality has up to seven readings, chemicals have product lots and withdrawal, mortality a cause; none fit a row at 1,000 px, and a second set of forms would need its own checks, flags, review and drafts.
2. Row actions that open the existing forms in the log drawer, already set to the pond, day and kind, or to the entry (chosen).

### Decision
- **Daily record:** each entry has Correct (or View when the person cannot change it) and, when allowed, Void; Void opens the entry at its Void section, where the reason is asked. A feeding not recorded has Record; a recorded feeding has Correct and Void, which open the feeding sheet for that pond and day. Water quality has Record (or Add reading). Other entries ends with a Record row: Growth sampling, Mortality, Chemical and supplement application, Pond activity, General note. Nothing shows on a closed batch, to a person who cannot record, or on a day not yet reached. After a save the record reloads in place.
- **Log drawer:** "Today so far" is a checklist: Feeding, then each kind of entry, marked with a filled check and its entries, or an empty circle and "None recorded". Each row has Record (or Add, or Open for feeding); each entry has Correct or View.
- **Log entry:** opens an existing entry when the drawer gives its id; after voiding in the drawer it stays and shows the entry as voided.
- The forms are the same everywhere, so the review before saving, drafts and permissions do not change. "Discard this entry?" in the drawer uses the review panel.

### Consequences
Positive:
- Gaps and mistakes are fixed from the day they are seen on, without choosing the pond, day and kind again.

Negative:
- Feeding rows open the whole feeding sheet for the day rather than a single feeding.
---

## Decision DEC-126: The Daily record opens in View; Edit shows the row actions

Status: Proposed 2026-11-17; built on `feature/daily-record-actions`
Date: 2026-11-17
Amends: DEC-125

### Context
DEC-125 put Correct, Void and Record on every row of the Daily record. The Owner asked for a view-only version the person can switch to, so the record can be read without the buttons.

### Decision
- A View | Edit switch in the Daily record's toolbar, beside Day | Week, in the Day view only. View shows the record without row actions; Edit shows Correct, Void, Record and the Record row of DEC-125.
- It starts in View and remembers the choice on this device. It shows only to a person who can record, on an open batch.
- "Record for this day" at the top stays in both modes.

### Consequences
Positive:
- Reading a day is calm by default; corrections are one switch away.
## Decision DEC-127: Each batch names the technician who looks after it, with a cover for days off

Status: Proposed 2026-11-17; built on `feature/batch-technician`
Date: 2026-11-17
Builds on: DEC-31 (no tasks or schedules), DEC-118, DEC-125

### Context
The farm runs one pond per technician. The Owner asked how the interface could help a technician look after the batch assigned to them. Nothing recorded who that is, so every page treated every person the same: the same pond list, the same first pond, and no way for the Owner to see whose pond is behind.

### Decision
- A batch is looked after by one or more people, as equals (up to four; table `FpmsBatchTechnicians`, one row per person), plus an optional cover with a last day (`PondBatch.CoverUserId`, `CoverUntil`). Two technicians sharing a pond are two ticks, not a main technician and a helper; there are no shifts or rosters (DEC-31). It is set per batch, not per pond, so a new round can go to someone else. The Owner (`Farm.Production.Manage`) sets it on the batch page ("Looked after by … · Change") or when stocking; anyone else only sees it.
- A technician who stocks a batch is named on it by the server, whatever the request says; only the Owner names someone else, adds a cover or changes it later. The wizard says "Looked after by: you" so the technician knows.
- A technician can look after several batches. Then the feeding sheet starts on "Your ponds (n)", Record operations and the drawer start on the last of their ponds used (else the first) and list their ponds first, and My pond becomes "My ponds" with one button per pond.
- Two people on one pond cannot overwrite each other's feeding unseen. The feeding sheet tells the server which feedings it showed as not recorded (`ExpectNew`); if someone saved one meanwhile, the save is refused: "Feeding 3 of Nov 17 was already recorded by Tomas at 2:20 PM. Reload the sheet to see it, then correct it if needed." A refused correction names who recorded it ("Ask them or the Owner to correct it").
- It is a name, never a lock. Anyone who could record for a pond still can. A technician who has a pond of their own and records for another sees "This is Jun's pond. You can still record for it." under the pond; on the feeding sheet the same note appears in the review before saving.
- "Mine" means one of the people named, or the cover from today to their last day included. The API returns `IsMine`, `LookingAfterName` and `CoverActive` on batch lists and the Daily log status.
- Defaults follow "mine": the feeding sheet's pond filter, Record operations and the drawer's pond step start on the person's pond, and lists put it first and mark it "yours". The Logbook only sorts and marks; its filter keeps what the person last chose.
- **My pond**, a sidebar item for people without `Farm.Production.Manage`: the batch's headline figures, who covers, and its Daily record opened in Edit, with Feeding sheet, Record operations and Batch page one tap away. With no batch named, it says so and points to Daily log status.
- "Same as Feeding 2 · 27 kg" on a feeding being recorded copies the day's previous feeding's lots and kilos, to adjust before saving.
- The Owner sees names: on dashboard pond rows and Daily log status ("You" for one's own), and a Technician filter on the dashboard when more than one person (or no one) is named.
- Still no tasks, due times or "overdue" (DEC-31).

### Consequences
Positive:
- A technician opens one page for their pond and records with fewer choices; the Owner sees whose pond each row is.
Negative:
- New columns: the Codespace database must be recreated (delete the Migrations folder, drop the database volume, run `start-fpms.sh`).
- Pond-specific alerts for a technician (only their pond's water alerts and notices) are not in this change.

## Decision DEC-128: Transport mode and time packed move to the fry delivery, optional

Status: Proposed 2026-11-17; built on `feature/batch-technician`
Date: 2026-11-17
Amends: DEC-11

### Context
Stock a batch asked for a transport mode (required, preset to Truck) and a time processed for every pond. Every pond stocked from one delivery came on the same trip, so the answer repeated per pond, and the preset meant most entries said Truck whatever happened. No regulation in `docs/references.md` asks for the vehicle at stocking: transport details are required on sales shipments (DEC-55) and a transport permit on the delivery (DEC-59). Nothing but the batch page showed the field.

### Decision
- `FryDelivery.TransportMode` (Truck, Van, Motorcycle, Boat, Other) and `FryDelivery.TimePackedUtc`, both optional, asked on Record a fry delivery and the delivery page as "How the fry travelled" and "Time packed at the hatchery". Time packed cannot be after the delivery day or in the future.
- `PondBatch.TransportMode` and `TimeProcessedUtc` are removed; Stock a batch no longer asks for them. The batch page and the trace report show the delivery's values ("Not recorded" when blank).
- The stocking warning "stocked more than 24 hours after the fry were packed" now uses the delivery's time packed.

### Consequences
Positive:
- One question per delivery instead of two per pond; stocking has one required field fewer.
Negative:
- Columns move: the Codespace database must be recreated (with DEC-127's reset).
- The planning document's batch definition changes (transport is now a delivery fact); check with the adviser if DEC-11 was a set requirement.

## Decision DEC-129: "PL ordered (pcs)" names the ordered post-larvae count

Status: Proposed 2026-11-17; built on `feature/batch-technician`
Date: 2026-11-17
Amends: DEC-93 (wording only)

### Context
The delivery form called the number of fry ordered "PL on the hatchery's papers", so the farm did not recognise it. The label must describe a post-larvae count, not imply that it is a purchase-order identifier.

### Decision
- The field `FryDelivery.PlOrdered` is labelled "PL ordered (pcs)" on both delivery forms; the comparison reads "17,810 more than ordered (+17.8%)", the list "+3,000 (+1.0%) vs. ordered", and a delivery without it "No ordered count".
- No purchase order number field. Nothing else changes: the count stays optional except when recording an order, and it is still compared with the farm's own count.

## Decision DEC-130: Form rows line up, use one grid, and end with one footer order

Status: Proposed 2026-11-17; built on `feature/batch-technician`
Date: 2026-11-17

### Context
Fields in a form row did not line up when a label wrapped to two lines; tick boxes such as "Active" sat 10–25 px off their row, each placed with its own spacing; some forms mixed quarters, thirds and halves so columns did not line up from row to row; dialog footers had two orders (Save then Cancel at the left in most forms, Cancel then Save at the right in five dialogs).

### Decision
- `FormRowAlignDirective` (in FPMS_IMPORTS, on every `.form-row`) gives the labels on one visual line the height of the tallest, so the fields below them line up. It only sets heights, follows width and content changes, and leaves stacked (one-column) rows alone.
- A cell holding only a tick box uses `fpms-check-cell`: it starts where the fields start and is as tall as a field, so the box is centred on the row. The heading of a group of controls uses `fpms-group-label`, spaced like a label.
- Forms use a grid of thirds (a wide field spans two thirds); short rows stay on the same columns. Regrouped this way: Record a fry delivery and the delivery page, New inventory item, New hatchery source, New account, New pond and the pond page, Record harvest, and the farm address.
- Every footer: the main action first, at the left, then Cancel, then the hint about missing fields. The large buttons stay on the five main recording forms.
- A placeholder in a capitals-only field keeps its case ("e.g. N314").
- An automated check (fields' top edges in each row) was run on 27 forms at 1,000 px; none is misaligned.

### Consequences
Positive:
- Forms read as one system; adding a field no longer needs hand-tuned spacing.
Negative:
- Label heights are set by script after layout, so a label can settle a frame after the form appears.

## Decision DEC-131: A fry delivery moves through steps: ordered, in transit, received, then stocked

Status: Proposed 2026-11-17; built on `feature/batch-technician`
Date: 2026-11-17
Amends: AC-06 status updates, DEC-33 (who may update), DEC-93 (count)

### Context
A delivery was recorded with any "Status now" and then moved to any other status, in any order. "PL counted at the farm" was required even for an order, so the ordered number was typed as the count and then used for stocking and survival. "Rejected" meant both an order that never shipped and fry refused at the gate. Arrival (the count, the papers, the trip) was not a step of its own. The farm usually logs fry at the gate.

### Decision
- Two ways in. **Record fry received** (the main button): the hatchery batch number, arrival time, the farm's count (required), PL ordered (pcs), PL age, papers, trip and cost; the delivery date is the arrival's farm date. **Record an order**: hatchery, expected date, PL ordered (pcs, required), PL age and cost; no batch number or count.
- Steps (`FryDeliveryFlow`): Ordered → In transit, Received or Cancelled; In transit → Received or Rejected; Received → Rejected (turned away after the gate check, before stocking); Cancelled and Rejected end the delivery. Stocking still needs Received. Delivery status remains separate from stocking state: stocking is derived from its cycle and does not replace the delivery status; the timeline may still show stocking as a later step.
- **Receive fry** is the only way to Received: hatchery batch number (required if not already recorded), when, the count (required), PL age, health certificate, SFSC, transport permit, how the fry travelled and time packed. Blank papers keep what the order had.
- Cancel and Reject need a reason. A step cannot be dated in the future or before the step it follows.
- The Farm Owner can take back the last step with a reason; it stays in the audit trail with "Taken back: …". Taking back Received clears the count and arrival time. The first step cannot be taken back, and nothing changes once a cycle uses the delivery.
- New status Cancelled (5). `FryDelivery.PlReceived` is null until the fry arrive; `FryDelivery.ReceivedAtUtc` records the arrival.
- The delivery page shows the steps as a line with times and only the next actions; an order's page shows the PL ordered, "Expected" date and no papers until it is received. The list shows "Not counted" and "Expected" for orders.
- No "overdue" or reminder for an order past its expected date (DEC-31).

### Consequences
Positive:
- The count used for stocking is always the farm's own count, taken when the fry are in hand.
Negative:
- Columns and a status value change: the Codespace database must be recreated (with DEC-127 and DEC-128's reset).

## Decision DEC-133: Saves are safe to retry, corrections do not overwrite each other, sign-in ends gently

Status: Accepted 2026-11-21
Date: 2026-11-21
Amends: DEC-37 (how an ended sign-in is handled; the 4-hour session stays)

### Context
A production review (21 Nov 2026) found five gaps. Harvest and sale saves had no request id, so a save retried after a lost connection could make a second harvest or a second sale with its own receipt number. Only cycles, batches and deliveries had a version check; a correction to a log entry, harvest, sale or the farm profile silently replaced someone else's. Two people taking the same delivery step at once could both pass the step check. The Sales form kept no draft, and a lost connection showed "An error has occurred! Error details were not sent by server." An ended sign-in reloaded the home page, so the person lost their place.

### Decision
- **Retry-safe saves.** Harvests and sales carry a `ClientRequestId` (unique per farm when present). A new harvest form, sale form or tally sheet makes one id and keeps it in its draft; a retry with the same id returns the record already saved, with the same lot code or receipt number. The tally sheet's sale shares the harvest's id. Records saved without an id (older clients) behave as before.
- **Retry-safe payments.** Each AddPayment form creates one `ClientRequestId`; the server stores it on the payment and returns the existing sale if that request is replayed. A different request id always records a separate auditable payment; requests without an id keep the legacy behavior.
- **Version checks** (optimistic concurrency) on harvests, sales, log entries and the farm profile, as already on cycles, batches and deliveries: a correction sends the version its page loaded, and a stale one is refused with "This record was changed by someone else. Refresh the page and try again."
- **Delivery steps run one at a time.** Mark in transit, Receive fry, Cancel, Reject and Take back lock the delivery row before reading its current step (as stocking does), so the second of two simultaneous steps sees the first and is refused if it no longer fits.
- **Sales form draft**, restored with "Discard it", like the harvest form.
- **No connection** (no response at all): "Not saved: no connection to the farm server. Check the Wi-Fi, then try again. What you typed is still on this page."
- **Sign-in ended:** "Your sign-in has ended", then this page reloads; signing in again returns to it and the form's draft brings the entry back. The 4-hour session of DEC-37 is kept, because tablets are shared.
- New columns: `ClientRequestId` and `RowVersion` on harvests and sales, `ClientRequestId` on sale payments, `RowVersion` on log entries and the farm profile (the Codespace database must be recreated).

### Consequences
Positive:
- A dropped Wi-Fi at the pond edge or a double tap never makes a second harvest, sale or receipt; two people correcting the same record find out instead of losing a change.
- A payment request retried after a lost response does not add another payment; a new request remains a separate payment.
Negative:
- A person who loads a record, waits while someone else corrects it, then saves, must refresh and redo their change.
- Forms without a draft (for example the farm profile or users) still lose unsaved typing when the sign-in ends.
- Full offline recording (saving while disconnected and sending later) is still not built.

---

## Decision DEC-134: Saves are tested on SQL Server, and what those tests found is fixed

Status: Accepted 2026-11-21
Date: 2026-11-21
Amends: DEC-38 (row locks), DEC-133 (retry-safe saves, version checks)

### Context
The automated tests ran only on EF in-memory, which has no transactions, row versions or locks, so DEC-133's protections were never shown working on the database the farm uses. Eight tests on a real SQL Server 2022 found four faults:
1. **Two sales at the same moment oversold a grade.** Six 20 kg sales from a 100 kg grade were all saved: the sale checked the kilograms left with no lock, although DEC-38 calls for one.
2. **Reads saw uncommitted data.** ABP's unit of work defaults to READ UNCOMMITTED, so a page or a check could read a save that was later rolled back. Read-committed snapshot (migration `DatabaseSettings`) only applies at READ COMMITTED.
3. **The same save sent twice at the same moment** (a retry while the first attempt was still saving) passed the request-id check twice; the unique index refused the second, and the person got a generic error instead of the saved record.
4. **Two corrections at the same moment** both passed the page's version check; SQL Server kept the first and the second ended in a generic error instead of "This record was changed by someone else".

### Options considered
1. Keep in-memory tests and document the gap (DEC-133's position).
2. Run the database-dependent tests on a real SQL Server, each in its own new database, in CI; fix what they find.

### Decision
Option 2.
- **SQL Server tests.** `SqlServerTestBase` gives a test its own database built by the migrations, with transactions on as in the API, and drops it afterwards. They run when `FPMS_TEST_SQLSERVER` holds a connection string and are skipped otherwise (`dotnet test` with `FPMS_TEST_SQLSERVER` set; CI job `sqlserver`). `SqlServerConcurrency_Tests`: read-committed snapshot is on; a stale correction is refused; two corrections at once keep one and refuse the other with the usual message; the same harvest sent four times at once is saved once; six sales at once get different receipt numbers and never oversell; a delivery step waits for a step in progress; a read is not blocked by a save in progress and sees only committed data; the unique request-id index refuses a second copy.
- **Sales and harvest corrections lock the harvest** (`RowLockTarget.Harvest`), in id order, before checking kilograms left.
- **Reads see committed data only:** `Configuration.UnitOfWork.IsolationLevel = ReadCommitted` (`CapstoneCoreModule`). With read-committed snapshot this never waits.
- **Saves with the same request id run one after the other** (`IRowLocker.LockRequestAsync`, an application lock held until the transaction ends): the retry waits, then returns the record the first attempt saved. Harvests, sales, log entries, feedings, pond preparation and stocking.
- **A conflict found by SQL Server gets the same message as a stale page** (`CapstoneDbContext.SaveChanges` turns `AbpDbConcurrencyException` into `FpmsErrors.ConcurrencyConflict`).

### Consequences
Positive:
- The protections in docs/reliability.md are now shown on SQL Server on every push, not only argued.
- No oversold grade, no dirty reads, and a clear message in every simultaneous case.
Negative:
- Sales of the same harvest now wait for each other for the length of one save (well under a second at the farm's size).
- The SQL Server tests take about ten seconds each and need Docker or a SQL Server; without one they are skipped, not failed.

---

## Decision DEC-135: Entries kept on the tablet while the server cannot be reached; drafts on the farm profile and account forms

Status: Accepted 2026-11-21
Date: 2026-11-21
Amends: DEC-133 (known limits: no offline recording; forms without a draft)

### Context
DEC-133 left two limits. With no connection, a save failed and had to be repeated by hand later, though the pond edge is where Wi-Fi drops. And the farm profile and the account form lost unsaved typing when the sign-in ended.

### Options considered
1. A full offline app (service worker, local database, sync of every record).
2. An outbox for new entries that are already safe to send twice (they carry a request id, DEC-133 and DEC-134): log entries, the feeding sheet and pond preparation.
3. Leave it as DEC-133.

### Decision
Option 2.
- **Kept on this tablet.** When a new log entry, feeding sheet save or preparation entry gets no response at all (or a gateway error), it is kept on the tablet instead of failing: "Kept on this tablet: …. The farm server could not be reached. This entry is kept on this tablet and is sent by itself when the connection is back." The top bar shows "1 to send"; its list ("Kept on this tablet") shows each entry, Send now, and Discard (asked first).
- **Sent by itself,** oldest first, when the app opens, when the browser reports the connection is back, and every 20 seconds while entries wait. A sent entry leaves the list ("2 kept entries sent."). An entry the server refuses (for example the batch was closed meanwhile) stays with the server's reason, "Not accepted: …", with Try again and Discard; a server error is tried five times first. An ended sign-in keeps the entry and sends it after signing in.
- **Kept per farm and person** in the browser's storage, like drafts, with no expiry: an entry leaves only when the server accepts it or the person discards it. Passwords are never kept.
- **Not kept:** corrections (they need the server's current version), harvests and sales (they give a lot code or receipt number to hand over on the spot), and everything else. Those still say "Not saved: no connection" and keep the typing on the page.
- **Drafts on the farm profile and the account form,** like the recording forms. The profile draft is restored only over the version it was made on; if someone saved the profile since, the page says the changes were not restored. The account form reopens with what was typed and a new temporary password; an edit is restored only if the account has not changed since.
- Code: `angular/src/shared/fpms/outbox.ts` (`FpmsOutbox`), `app/layout/header-outbox.component.ts`; callers in `log-entry`, `feeding-sheet` and `pond-detail`; drafts in `farm/profile.component.ts` and `farm/users.component.ts`.

### Consequences
Positive:
- Recording at the pond edge carries on through a dropped connection; nothing is typed twice.
- Sending twice is harmless, so a tablet that sends late, or two tabs sending the same entry, never makes a second record.
Negative:
- Until a kept entry is sent, the Daily record, figures and other tablets do not show it, and a later entry for the same feeding can clash with it (the clash is shown when it is sent).
- Kept entries live in one browser on one tablet: clearing the browser's data before they are sent loses them. The list says so.
- A full offline app (reading data without a connection) is still not built.

## Decision DEC-136: The farm profile needs a sign-in; a refused kept entry is shown at once

Status: Accepted 2026-11-21
Date: 2026-11-21
Amends: DEC-135

### Context
Listing every endpoint for docs/api-and-keys.md showed that `FarmProfile.Get` had no sign-in requirement: a request that named a farm (the `Abp.TenantId` header) without signing in got the farm's name, address and contacts. It also showed that ABP answers a refusal by a business rule with status 500 and a message for the person, so the outbox of DEC-135 would have tried such an entry five times, over about two minutes, before showing the reason.

### Decision
- `FarmProfileAppService` requires `Farm.Profile` (both farm roles have it). Test: `FarmIsolation_Tests.The_farm_profile_is_not_readable_without_signing_in`. No other farm endpoint is open; `Account` (farm code check, registration) and `Session` are open on purpose.
- The outbox treats a 500 answer with ABP's message for the person as a refusal ("Not accepted: …") straight away; only ABP's generic "An internal error occurred" is tried again.
- New guides: docs/system-overview.md (diagrams), docs/api-and-keys.md (endpoints, sign-in, secrets), docs/database-queries.md (SQL captured from SQL Server).

### Consequences
Positive:
- Nothing about a farm can be read without signing in to it.
- A refused kept entry shows its reason at the next send.
Negative:
- None known.

---

## Decision DEC-137: "Complete the farm profile" matches the form and says what is missing

Status: Accepted 2026-11-21
Date: 2026-11-21

### Context
The dashboard's setup step "Complete the farm profile" counted as done only with a street, a city and a contact phone, but the profile form made the phone optional. An Owner who filled every required field and saved still saw the step open, with nothing saying why.

### Decision
- The contact phone is required on the farm profile (form and server: "Enter the farm's contact phone; it is printed on tally sheets and dispatch receipts.").
- The step names what is missing: "Complete the farm profile: add the contact phone". Test: `V26Production_Tests.The_profile_step_says_what_is_missing_and_is_done_once_the_phone_is_saved`.
- Registration keeps the phone optional; the step reminds the Owner afterwards.

### Consequences
Positive:
- The step closes as soon as the profile form saves.
Negative:
- A farm without a phone must enter one to save its profile.

## Decision DEC-139: Plainer forms after the capstone consultation; one phone format; Farm ID

Status: Accepted 2026-11-21
Date: 2026-11-21

### Context
The consultation on 21 Nov 2026 asked for fewer fields and plainer words for farm owners and technicians. Reviewing that branch showed three places where a screen change had no matching server rule: pond length and width were asked for but never stored; a permit renewal could change the wrong number in a permit; and phone numbers were free text, so the same kind of number was written many ways.

### Decision
- **Pond size.** A pond stores optional length and width (`LengthM`, `WidthM`). When both are given the server works out the area as length times width, to two decimals, whatever area is sent. A pond made before they were asked for has only an area, and its area stays editable until length and width are entered.
- **Phone numbers have one format**, in the farm profile, buyers and hatcheries: mobile `0917 123 4567`; landline `(083) 552 1234` (3-digit area code) or `(02) 8123 4567` (Metro Manila). The screens write what is typed or pasted in that format (including +63 forms); the server accepts nothing else (`PhilippinePhone`). Postal code (4 digits), email and coordinates were already checked and are unchanged.
- **Farm ID** (`A-LL-FF`, docs/farm-id-proposal.md): given when the Farm Owner opens the farm profile, by its own call (`FarmProfile.GiveFarmId`), not by reading the profile. The System Administrator may correct it with a reason, but not once any harvest of the farm has a lot code, because that code is on paper. The call and its reason are in the audit log.
- **Permit year on renewal.** Only a year in the permit number that equals the old permit's own issue (else expiry) year is replaced, and only when it is the one such part of the number. Any other number is carried over as it was.
- **Removed fields keep their data.** The transport permits, "time packed", "Travelled by" and the sale's transport block (transporter, driver, plate no., loaded at, destination, temperature note) are no longer asked for or shown, on the screens, the dispatch receipt or the trace report, and the trace no longer lists missing transport details as a gap; values already recorded are left in place, not cleared by an edit, and the 24-hour "packed too long ago" warning is removed. There is no Active or Inactive for a hatchery: the switch, the Inactive label and the Deactivate action are gone, and every hatchery on record is listed and can be chosen on a delivery.

### Consequences
Positive:
- Area, phone numbers and permit numbers can no longer disagree between screen and records.
- Opening a page never writes.
Negative:
- A phone number that is not in the format cannot be saved; an old record in another style is shown in the format when it can be, and must be fixed when it cannot.
- Ponds get two new columns; a database made before this needs recreating (the migration is made fresh in each Codespace).
- The BFAR trace no longer shows a transport permit for new deliveries; confirm this with the partner farm.

---

---

## Decision DEC-138: Remove the PCR health-test hint from batch pages

Status: Accepted 2026-11-21

### Context
The batch page displayed a generic PCR reminder at DOC 30, 45, 60 and 75. The referenced Shrimp Farmers' Manual contains a suggested monitoring schedule with different tests and conditions at those milestones; the generic reminder could be read as a universal farm protocol. The FPMS does not record PCR orders or laboratory results.

### Decision
- Remove the PCR health-test hint and its DOC-based display logic from the batch detail page.
- Do not replace it with another automatic health-test reminder. Farms and their advisers determine their own sampling and laboratory schedule.
- Keep production indicators, water-quality monitoring and mortality records unchanged.
- Mark DEC-62 as superseded. Remove the hint from the requirements and reference descriptions.

### Consequences
Positive:
- The application no longer presents a generic PCR schedule as operational guidance.
- No implication that the application tracks PCR tests or results.

Negative:
- Users will not see an in-app DOC-based PCR reminder.


---

## Decision DEC-140: Harvest types, remaining-shrimp figures, held stock, and Base 10 pricing per gram

Date: 2026-11-22
Owners: Capstone development team
Status: Proposed. Part 1 (Emergency harvests) and the form changes in part 2 are built on `feature/harvest-types-and-indicators`, not compiled or run. Part 4 (unsold shrimp and the follow-up setting) is built on the same branch. The biomass change in part 3 and Base 10 pricing (5) are not built. Items marked † need the partner farm or the adviser.
Builds on: DEC-53, DEC-67, DEC-80, DEC-82, DEC-139
Supersedes in part: DEC-82 (count and price-table pricing are not restored; Base ABW is), the Partial/Total-only harvest types

### Context
The consultation notes ask for one change: the farmer records only what they see or decide, and the system works out totals, estimates, balances and status, explains each estimate, and keeps the history behind it. A review of the code and the farm-practice sources changed three points in the first draft of the plan.

- **"Base 10" is 10 g ABW, not 10 pieces per kg.** A 2025 value-chain study in Glan, Sarangani (fieldwork Feb to Apr 2024) says prices start from a reference of 10 g average body weight, "base 10", and rise by about ₱5 for each additional gram. It gives no base price and does not say how prices move below 10 g. The partner farm's tally sheet fits it: ₱210 + (12.08 − 10) × ₱5 = ₱220.40. A per-piece reading cannot work: 12.08 g is 82.78 pieces per kg, so ₱200 + (10 − 82.78) × ₱5 comes to −₱164 per kg. 10 g is 100 pieces per kg.
- **The one-week follow-up for unsold shrimp was an example.** Nothing in the code or the documents fixes it.
- **Dead at harvest looks like part of the harvested pieces.** The harvest check warns when it is larger than the harvested pieces, so subtracting it again would double-count.

Code facts checked on this branch: `BatchIndicators` takes the current ABW from the latest growth sample or harvest, but estimated biomass still multiplies by `LatestAbwG` (the growth sample), so a newer harvest sample changes the ABW shown and not the biomass. `HarvestFact` does not carry `DeadAtHarvest`. Emergency was retired as a harvest type in step E and became Partial or Total by batch status, which guesses the pond's state and loses that it was an emergency. New sales send only a fixed price.

### Decision

**1. Harvest types.**
- Three types: Partial, Final (the stored `Total`, shown as Final) and Emergency.
- Emergency is always its own type, even when it empties the pond. It is a classification, never a batch failure; failing a batch stays a separate action.
- An Emergency harvest records "Shrimp left in the pond: Yes or No". Partial implies Yes. A Final harvest requires staff to explicitly confirm "No shrimp remain in the pond" before it can be saved; this confirmation is separate from the estimated remaining-population indicator. The batch is marked Harvested only after a confirmed Final harvest, or an Emergency harvest with No shrimp left.
- An Emergency harvest records a reason (disease concern, poor water, weather, market opportunity, other) and a short note.
- Weighed on, the quality checks and notes, and Dead at harvest leave the harvest form. Their saved data is kept, still sent back unchanged on an edit, and still shown in the trace report and exports (as in DEC-139). Dead at harvest is not on the partner farm's paper tally sheet, no calculation uses it, and it is returned to the form only if the adviser says the standard (135:2025, 8.4.2.6) requires it †.

**2. Harvest arithmetic, on the server.** Crate net kg = scale reading − crate weight; total kg = sum of crates; crates counted; ABW = sample weight ÷ sample pieces (not editable when a full sample exists); count per kg = 1,000 ÷ ABW; estimated pieces = kg × 1,000 ÷ ABW. Example: 5,002 g ÷ 414 = 12.08 g, 82.78 pieces per kg, and 500 kg is about 41,391 pieces. The screen calls this "Estimated pieces"; an actual count is typed only when someone really counted. Dead at harvest is off the form; if it returns it is treated as part of the harvested pieces, not subtracted again †.

**3. Batch indicators.**
- Estimated biomass = estimated population × the current ABW, whichever of growth sample or harvest it came from. **Not built, to decide first:** the reference batch (docs/reference-batch.md, Indicator_Tests) is worked out with the latest growth sample's ABW (950 kg; FCR to date 0.870); the current ABW gives 831.25 kg and 0.901. A partial harvest also tends to take the larger shrimp, so its ABW may overstate the shrimp left in the pond †.
- A harvest sample is its own observation with its date and source and never replaces a growth sample in the history.
- The batch page shows estimated shrimp remaining, biomass, current ABW and where it came from, estimated survival, and the basis, each labelled as an estimate.
- Recorded mortality, estimated survival and estimated remaining stay three separate figures. Unexplained loss is not turned into mortality. Cumulative mortality = recorded deaths ÷ stocked × 100. No generic mortality target is added.

**4. Harvest balance, later sales and dispositions (redesign).**
- Treat each harvest as a source of saleable inventory. Its kilograms are accounted for in three mutually exclusive buckets: **Sold**, **Not sold** (consumed by staff/home, given away, spoiled/lost, or other documented non-sale outcome), and **Available to sell** (the remaining balance).
- `Available to sell = Harvested kg − Sold kg − Not-sold kg`. It is not a disposition and must not be entered as one. Do not add a "Held for later sale" disposition: it would double-count stock when a later sale is recorded. Available kilograms remain eligible for subsequent sales.
- A harvest can have multiple sales over time and multiple non-sale disposition entries. Preserve each sale and disposition as a separate dated, auditable record; never overwrite the original harvest or earlier outcomes.
- The harvest detail and list show the three quantities and a clear balance bar. Replace ambiguous "not accounted for" / "awaiting outcome" labels with **Available to sell** where the kilograms are genuinely still saleable. Show follow-up separately as an attention reminder, not as an accounting bucket or harvest status.
- A disposition records only kilograms that will no longer be sold: staff/home use, given away, spoiled/lost, or other with a required explanation. It reduces available-to-sell kilograms but creates no sales revenue.
- Sales must be constrained by available-to-sell kilograms across the entire harvest, not merely by the selected grade line. Existing historical disposals have no grade attribution; preserve them and apply a harvest-level availability cap until a safe grade-allocation migration/workflow is designed. Never silently assign historical disposals to a grade.
- Follow-up is a reminder for available-to-sell stock. The farm default is 7 days (1–60 configurable, placeholder †); a user-selected date may override it. Store the effective due date when the harvest is created so later farm-setting changes do not silently reschedule existing harvests. Reminders stop when available-to-sell reaches zero; they never auto-dispose stock or mark it sold.
- Closing a batch must show any remaining available-to-sell kilograms and require an explicit decision to proceed; closing must not erase or silently dispose of that balance.

**5. Base 10 pricing, per gram.**
- Base ABW pricing (DEC-80) is restored for new sales: price = base price + (ABW − base ABW) × step per gram. ABW is rounded to 0.01 g and the price to centavos. The agreed price is still what is saved; a different one warns and is never blocked.
- The base price is typed on each sale, prefilled from that buyer's last sale. The terms used are stored on the sale line, so changing a setting never changes a saved sale.
- Farm settings (Owner edits, in Farm settings):

| Field | Default | Meaning |
| :---- | :---- | :---- |
| `BaseAbwG` | 10 | The reference weight, in grams |
| `PriceStepPerGram` | 5.00 | Pesos per gram above the base † |
| `BelowBasePricing` | Same step | Same step, No adjustment, or Own step † |
| `BelowBaseStepPerGram` | empty | Used only with Own step |

- A new sale starts from the buyer's last terms, else these defaults; every value can be changed on the line.
- Pricing by piece count and by price table are not restored: no evidence supports them.

**6. Smaller items.** The Ponds page opens as a table with a tile option, and the choice is remembered per user. Feed supplier is already stored on the inventory lot; the feeding form shows supplier beside the feed name and lot, and feed history and the batch feed report include it. A feeding with two lots keeps one entry per lot.

### Order of work
1. Harvest types, form and arithmetic. 2. Batch indicators (the biomass and dead-at-harvest fixes first). 3. Unsold shrimp follow-up and its setting. 4. Base ABW pricing and its settings. 5. Mortality indicators, the Ponds table and feed supplier.

### Tests
Emergency on an active batch does not fail it; Emergency with shrimp left keeps the batch active; Emergency with none left, or Final, closes it as Harvested; a harvest ABW changes biomass; a partial harvest subtracts the right pieces; dead at harvest is not counted twice; held stock can be sold or given an outcome and keeps its history; 12.08 g gives ₱220.40 from ₱210; the below-base setting is respected; changing settings leaves saved sales alone; supplier shows from receipt to batch usage; old harvests and sales survive the migration.

### Consequences
Positive: the figures a farmer reads match what was recorded; the farm's own numbers replace guessed ones; history is kept.
Negative: a new harvest type value and columns on harvests, farm settings and sale lines, so the development database is recreated (see DEC-139); more settings to explain.

### Questions for the partner farm †
- Is the step exactly ₱5 per gram, and does it change?
- What is paid below 10 g?
- Does the buyer or the farm set the base price?
- What follow-up period does the farm use for unsold shrimp?
- Is dead at harvest already inside the weighed kilograms?

---

## Note: glossary of interface terms

Date: 2026-11-14. One word per idea on screen and in API messages. New screens use these; code names (`FeedingSession`, `HarvestType.Total`, `MortalityCause.Others`) stay as they are.

| Use | Not | Meaning |
|---|---|---|
| feeding | session | One scheduled feeding of one pond on one day ("Feeding 1"). |
| left to sell | unsold | Harvested kilograms of a grade not yet on a sale. |
| not sold | | Kilograms kept, given away or spoiled (a not-sold entry). |
| No sales yet, Partly sold, Sold | Unsold | A harvest's sale status. |
| Inventory | Stock page | The page with items, lots and movements; "stock" only for amounts ("stock on hand"). |
| Stock a batch | Create batch, Create Batch (Stocking) | The stocking wizard, its menu item and buttons. |
| Final harvest | Total harvest | The last harvest of a batch; it marks the batch Harvested. |
| day of culture (DOC in a column header) | culture days | Days since stocking. |
| buyer | customer | Who buys a harvest. Printed tally sheets keep "Name of customer", as on the farm's paper form. |
| supplement | additive | Inventory category and report name. |
| Other | Others | The last choice in any list. |
| hatchery | supplier (for fry) | Where fry and PL come from; "supplier" is for feed and chemicals. |
| Draining, Black soil removal, Sun drying, Liming, Disinfection, Filling | Sludge removal, Drying | Pond preparation and after-harvest steps. |
| Record … (opens a form), Save … (commits it), Void (a saved record), Remove (a row before saving), Discard (an unsaved draft) | Delete | Action words. |

Sentence case for buttons, titles and report names. "Farm Owner" and "Farm Technician" are role names and keep their capitals.

---

## Note: sample data for the redesign scenarios (FPMS_Simple)

Date: 2026-11-14. The FPMS_Simple sample now also covers what the redesign shows, so each screen has something real to display. Not a decision; recorded so the sample's contents are known. All dates are relative to the day the sample is made.
- **Act today (dashboard):** HP-01 has a low dawn DO (3.1 mg/L) two days ago and a high-mortality morning three days ago (1.3% of the PL stocked, water quality, symptoms and the action taken).
- **Catch up on entry:** EP-01 has feedings 3 and 4 not entered four days ago (a gap, not a Not fed).
- **Not fed with a reason:** CP-01's last feeding six days ago is Not fed, "Molting".
- **Admin and supply:** the low feed lots as before, and the Barangay Business Clearance expiring in three weeks.
- **Growth sampling (DEC-97):** samples before DOC 42 come from a 100-piece sample; from DOC 42 the ABW is typed directly, with no sample.
- **Pond activity (DEC-91):** each running pond has a water exchange every two days over the last ten days.
- **Fry counts (DEC-93):** the running cycle's delivery has 2,500 fewer PL counted than its papers (a Count difference shortfall); RDX-B delivery has 3,000 more.
- **Product codes (DEC-98):** feeds FM and N310 to N315, the probiotic PB, the disinfectant IOD.
- **Farm at a glance:** one active cycle, three ponds in production, two prepared (EP-02, HP-02) and RDX fry left to stock.
The sample must be recreated for these to show (delete the local Migrations folder in a Codespace).

---

## Note: sample data for the harvest and sales scenarios (FPMS_Simple)

Date: 2026-11-12. The FPMS_Simple sample (`SimpleSampleDataBuilder`) now covers every harvest and sales scenario built so far, so each screen and print has data to show. Not a decision; recorded so the sample's contents are known.
- **Closed cycle (April):** crates graded one by one; at EP-01 and CP-01 each crate is on its grade's dispatch receipt (split between the processor and the market buyer); HP-01's sales have no crates, as sales recorded before DEC-86. All paid; older than 90 days.
- **EP-01 partial, DOC 52:** graded crates split between two buyers with crates per receipt; a crate kept for staff (not sold); count pricing, half paid and overdue; table pricing, paid cash. Status Sold.
- **CP-01 partial, DOC 55:** tubs weighed with the tub on the buyer's scale; four of five tubs sold on credit (unpaid, not yet due); a duplicate sale voided. Status Partly sold, one tub not accounted for.
- **HP-01 partial, DOC 57:** total only, ungraded, no buyer; a quality remark; a disinfectant still withdrawing at harvest (the lot trace warns). Status Unsold.
Each partial harvest is seeded only once its day has passed. The sample must be recreated for the change to show.

---

Copy the decision section format for every new important choice involving architecture, database, authentication, hosting, APIs, libraries or security. Add the decision to the spec's Appendix A at the same time.


---

## Decision DEC-141: Farm-configured Base ABW pricing presets selected per sale

Date: 2026-11-23
Owners: Capstone development team
Status: Accepted
Builds on: DEC-80, DEC-140

### Context

The Base ABW formula already exists in the sales domain, but the new-sale flow had been sending fixed-price terms only. The initial DEC-140 proposal placed pricing terms in farm settings and suggested copying the buyer's last terms. The farm wants reusable farm-wide presets without making pricing buyer-specific at this stage.

### Decision

- Farm Settings holds up to 20 named Base ABW pricing schemes. Each scheme has a base price per kg, a base ABW in grams, a configurable peso adjustment per gram, and an active/inactive state. Any base ABW is allowed; names such as Base 5g, Base 10g and Base 15g are labels, not separate hard-coded modes.
- Each sale selects its own scheme. The same applies to a sale recorded together with a harvest. Staff may instead enter custom Base ABW terms or use a fixed price.
- Do not create buyer-specific pricing profiles, defaults or automatic reuse of a buyer's previous sale terms in this implementation. The harvest's buyer may still be preselected for the transaction; that does not determine its price.
- Price = base price + (actual ABW − base ABW) × adjustment per gram. Apply the same adjustment in either direction above or below the base ABW. Round the ABW to 0.01 g and the price to centavos.
- The calculated price is a reference. Staff may enter a different agreed price; the system warns about the difference and saves the agreed price.
- The sale line stores the terms and formula reference used at the time of sale. Editing, deactivating or removing a scheme later never changes a historical sale.
- A scheme is a reusable preset, not a live link from the sale. Selecting it copies its terms onto the sale line.

### Consequences

Farm staff can configure the farm's commonly used pricing agreements once and choose the applicable agreement for each transaction. Different sales to the same buyer can use different agreements without changing buyer records. A future buyer-specific pricing feature can be added separately if the farm needs it.


---

## Decision DEC-142: Optional partial-harvest ABW basis for remaining biomass

Date: 2026-11-24
Status: Accepted
Builds on: DEC-140

### Decision

- When recording a Partial harvest with an ABW, ask whether that harvest ABW should be used for the pond's estimated remaining biomass.
- Default the answer to **Yes**. Staff can clear the choice when the harvested shrimp may be larger than those left in the pond.
- Save the choice on the harvest record and show it again when the harvest is edited. Existing harvests remain opted out so their historical biomass calculation does not change merely because the feature is introduced.
- The current ABW shown on the batch remains the latest recorded growth-sample or harvest ABW. The ABW used for estimated biomass is a separate basis and its source is shown.
- A selected Partial-harvest ABW is used only while it is newer than the latest growth sample. A newer growth sample supersedes it. A later Partial harvest can again choose Yes or No.
- Final and Emergency harvest ABWs remain harvest measurements; this preference applies only to Partial harvests.

### Consequences

The farm can use a partial-harvest measurement when staff consider it representative of the shrimp remaining, while retaining an explicit opt-out for selective harvests. Biomass and FCR-to-date use the same selected ABW basis, and the source is visible to staff.

---

## Decision DEC-143: Optional fields folded on three forms, a calmer theme, and replacing AdminLTE with plain Bootstrap

Status: Proposed 2026-11-27 (branch design/simple-modern-ui; screens not checked)
Date: 2026-11-27
Related: DEC-85, DEC-96, DEC-120

### Context
The system felt too complicated for a non-technical person, and the interface still loads the AdminLTE stylesheet.

### Options considered
1. Remove optional fields from the forms.
2. Keep every field and fold the optional ones under "More details" (DEC-96 pattern).

### Decision
Option 2 for the harvest, pond and inventory item forms. The harvest ABW sample (weight and pieces), withdrawal period and the SFSC number stay in view. Desktop and laptop come first; layouts for small screens are not reworked.

AdminLTE is replaced by Bootstrap 4.6.2 plus `shared/fpms/shell.less`. The swap needs a package install, so it is a script (`scripts/ui/remove-adminlte.sh`) still to be run and checked.

### Consequences
Positive:
- Shorter forms with no change to saved data, reports or the API.
- After the swap, the shell rules the app depends on are in the repository.

Negative:
- A folded field is one more tap.
- Until the swap is run and checked, AdminLTE is still loaded. `shell.less` was written without a visual check and may need adjustments.

---

## Decision DEC-144: Every harvest records the ABW sample weight and pieces

Status: Accepted 2026-11-27 (branch design/simple-modern-ui; screens not checked)
Date: 2026-11-27
Supersedes in part: DEC-80 (the optional harvest ABW sample)
Related: DEC-140, DEC-142

### Context
The sample weight and piece count are how ABW is recorded at harvest. While they were optional, a harvest could be saved without them.

### Decision
The server refuses a harvest, new or corrected, without both values, for every harvest type. The ABW is always weight ÷ pieces; a typed ABW is ignored. Growth sampling is unchanged. The database columns stay nullable for harvests already saved.

### Consequences
Positive:
- Every harvest saved from now on has an ABW and the figures behind it.

Negative:
- A harvest whose sample was not written down cannot be saved.
- Correcting an older harvest without a sample requires entering one.

---

## Decision DEC-145: Default theme follows the reference traceability app

Status: Proposed 2026-11-27 (branch design/simple-modern-ui; screens not checked)
Date: 2026-11-27
Related: DEC-143

### Context
Screenshots of another shrimp traceability app were given as the preferred look.

### Options considered
1. Add it as a third theme.
2. Apply it to the default theme through the shared variables and rules.

### Decision
Option 2: colours, surfaces, page titles, sidebar current page, section tabs and status pills. Page layouts, icon tiles and step-by-step dialogs are not copied in this step. Text stays at 14 px or more and labels stay in sentence case, so the small uppercase headings of the reference are not used.

### Consequences
Positive:
- Every screen changes together, with no component changes.

Negative:
- Pages keep their current layout; matching the reference further needs template work.

## Decision DEC-146: Controls, text and shapes use the reference app's sizes at desktop widths

Status: Proposed 2026-11-28 (branch design/simple-modern-ui; screens not checked)
Date: 2026-11-28
Related: DEC-143, DEC-145. Changes the size rules in CLAUDE.md that DEC-145 kept.

### Context
The owner asked to try the sizes of the reference app (32 px controls, 13 px labels, 12 px hints and badges, 18 px cards). The farm's partner uses desktop and laptop screens. Earlier rules held text at 14 px or more and tablet-size touch targets everywhere.

### Options considered
1. Keep the earlier sizes and copy only colours and shapes.
2. Use the reference sizes everywhere.
3. Use the reference sizes at 1025 px and wider; keep touch targets on tablets and phones.

### Decision
Option 3. One section at the end of `theme.less` sets the sizes, so it can be removed or adjusted on its own. Colours it needs are variables in that section's `:root`. The field border uses the reference's light line colour, which is below the 3:1 contrast WCAG 2.2 asks for on control edges (1.4.11); changing `--fpms-line` for fields to `--fpms-line-strong` restores it. Text of 12 and 13 px is limited to labels, hints, badges and column titles.

### Consequences
Positive:
- Denser, closer to the reference; more rows and fields fit on a laptop screen.

Negative:
- Smaller targets and text on desktop than before. Tablets used with a wide screen (over 1024 px) get the smaller sizes too.
- Light field borders are harder to see for some users until the stronger line is chosen.

---

## Decision DEC-147: Harvest targets belong to the batch; upcoming harvest dates respect withdrawal

Status: Proposed 2026-11-29 (not yet built or tested)
Date: 2026-11-29
Related: DEC-57, DEC-58

### Context
Harvest readiness moved from two farm-wide thresholds to a target ABW and maximum culture duration kept on each batch. The two thresholds stayed on the Farm standards page without effect, and only a reached target checked the treatment withdrawal period.

### Options considered
1. Keep the farm thresholds as fallbacks for batches without targets.
2. Remove them.

### Decision
Option 2. Readiness needs a batch target ABW and a sample from the last 7 days. Every upcoming harvest date, whatever its basis, moves to the end of the withdrawal period when that is later.

### Consequences
Positive:
- One place sets harvest targets, and no listed date falls inside a withdrawal period.

Negative:
- A batch without a target ABW gets no readiness alert.
- A batch whose withdrawal period ends more than 30 days ahead is not listed.
- Saved farm overrides of the two thresholds stay in the database, unused.

---

## Decision DEC-150: Water-quality alerts stay active until a matching reading resolves them

Status: Accepted and implemented
Date: 2026-11-30
Related: DEC-49, DEC-103, DEC-125, DEC-133

### Context

The dashboard and Daily log status treated an out-of-range reading as active for seven days, after which an unresolved water-quality incident disappeared. The reading itself remained in the log, but there was no place to record what staff did or whether a later reading showed the same parameter back in range. Editing a mistaken reading also replaced its measurement history.

### Options considered

1. Keep the rolling window and rely on the historical log.
2. Track an explicit alert lifecycle on each out-of-range measurement and preserve corrections by voiding and replacing the source entry.

### Decision

Option 2.

- An out-of-range water-quality measurement starts **Open**. A staff member can record an **Action taken** note; this records the actor and time but does not resolve the alert.
- Recording action applies only to unresolved abnormal measurements in the selected log entry; it does not mark other entries from the same day as actioned.
- Only a strictly later, in-range reading for the same batch and parameter resolves it. The resolving reading and its recorder are retained. The lifecycle can return to Open if that follow-up is later voided and no other valid follow-up remains.
- A mistaken water-quality entry is not edited in place. A Farm Owner voids it with a reason, then staff record a replacement. The original measurement and reason remain in audit history.
- Active alerts are not limited to seven farm days on the dashboard or Daily log status. Historical out-of-range markers and reports continue to reflect recorded readings; resolving an alert does not erase the abnormal measurement. Voided entries remain excluded from ordinary production reports.
- Alerts remain operational log data, not notifications. Reading or dismissing a notification never resolves an alert.
- Dashboard, Daily log status and pond alert links open the source entry to record an action; active alerts also link directly to a follow-up reading.

### Consequences

Positive:
- Incidents stay visible until a matching follow-up reading confirms recovery, and actions and corrections are auditable.

Negative:
- An alert can remain active indefinitely if staff do not record a follow-up reading. Water-quality corrections require an Owner to void the original entry.
- Development databases must be rebuilt from the updated EF model because this repository does not track migrations.

## Decision DEC-151: Modal forms support keyboard dismissal without backdrop dismissal

Status: Accepted and implemented
Date: 2026-11-30
Related: DEC-116, DEC-146

### Context
Several modal forms declared themselves modal to assistive technology but did not move or contain keyboard focus, restore focus after closing, or handle Escape consistently. Dismissing a form by clicking outside its bounds could also discard entered work unintentionally.

### Decision
- When a modal opens, move focus to its first form field (or first available control); keep Tab and Shift+Tab within it and restore the prior focus target when it closes or is destroyed.
- Escape follows the dialog's existing Cancel/close behavior. It does not submit the form.
- Clicking the backdrop does not dismiss a dialog, so a pointer miss cannot discard entered work.
- Custom radio groups use roving Tab stops and support arrow keys, Home and End.

### Consequences
Positive:
- Keyboard and assistive-technology users can enter, navigate and leave modal workflows predictably.
- Accidental backdrop clicks cannot discard unsaved form input.

Negative:
- A dialog must be dismissed with its explicit close or cancel action, or with Escape.

---

## Note: sample data for the consultation scenarios (FPMS_Simple)

Date: 2026-11-30. The FPMS_Simple sample now also covers DEC-139 to DEC-150, so those screens have data to show. Not a decision; recorded so the sample's contents are known. This note replaces the 28 Nov harvest plan and the DOC 74 limit of the earlier sample.
- **Ponds (DEC-139):** length and width on every pond; CP-02 is new and used by the running cycle.
- **Emergency harvests (DEC-140):** CP-02 on DOC 63 with no shrimp left (batch Harvested, not closed); HP-01 near the end of the logs with shrimp left (batch Stocked).
- **Unsold follow-up (DEC-140):** due after the farm's 7 days, not yet due, and on a chosen day.
- **Pricing (DEC-141):** two active and one retired Base ABW scheme; sales priced above and below the 10 g base. The April sales keep their earlier prices.
- **Harvest ABW for biomass (DEC-142):** used by the DOC 52, 55 and 72 partial harvests, not by HP-01's DOC 57.
- **Upcoming harvests (DEC-147):** each running batch has a target ABW and a 90-day maximum; one estimate waits for a withdrawal period.
- **Water alerts (DEC-150):** Open, Action taken, resolved, and a voided entry recorded again. Seeded readings are resolved the way the app resolves them.
- **Not covered:** pond reservations for a fry delivery, because reserving EP-02 or HP-02 would block trying "Stock a batch" from other deliveries.
- **Dates:** the running cycle is logged to the day before the seed date, at most DOC 89 (12 Dec 2026). Later seeds show ageing alerts and estimates.
The sample must be recreated for these to show. In a Codespace, deleting the local Migrations folder and running `.devcontainer/start-fpms.sh` drops and rebuilds both `FPMS` and `FPMS_Simple`.

---

## Decision DEC-151: One theme: the shrimp.io palette; no dark or alternative theme

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-145, DEC-146. Supersedes the theme choice in DEC-145 and removes the Neutral theme.

### Context
The owner asked for the Farm.Shrimp.io look (the reference app DEC-145 and DEC-146 already followed for sizes) across the whole app, and for no dark mode and no high-contrast theme for now.

### Decision
- `styles/_tokens.scss` holds the shrimp.io palette, converted from its OKLCH values to hex: ink, ink-2, muted, line, paper and a warm off-white ground, and four tiers (base, deep, soft, tint) of orange, blue, green, amber, red and gray.
- Three values are darker than shrimp.io's so text keeps WCAG 2.2 AA: `--muted` (#5f6e7e, 5.0:1 on the ground), `--green-deep` (#0a7552, 4.8:1 on the soft green) and `--amber-deep` (#8a5600, used for warning text; shrimp.io's #a86a0c is 4.0:1).
- `--fpms-warning` is gold (`--amber-deep`), never the brand orange, as the status rule requires.
- The badge, alert and status shades in `theme.less` now point at the token tiers instead of their own hex values.
- `theme-neutral.less`, `theme-mode.ts` and the Appearance panel on My account are removed. A theme saved in a browser before this is ignored.

### Consequences
Positive:
- One look to design and check; every page follows the tokens.

Negative:
- People who chose the Neutral theme lose it. It can come back later by redefining the same variables.

---

## Decision DEC-152: Application shell in the shrimp.io style; a tab bar replaces the sidebar on phones

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-85 (section tabs), DEC-119 (collapsed sidebar), DEC-120 (icon bar on narrow windows), DEC-127 (My pond).

### Context
The shell's styles were spread over `shell.less`, about 580 lines of `theme.less` and `components-modern.less`, each overriding the last. The sidebar foot took about a third of its height, so on a 900 px tall screen the last menu items scrolled out of view. On phones the sidebar opened over the page and could not be closed.

### Decision
- `shell.less` is the only file that styles the shell. The old shell rules were removed from `theme.less` and `components-modern.less`.
- Sidebar: 36 px rows, small-caps group titles, ink for the open page and soft blue on hover. The collapse button sits beside the logo. The foot holds My account, Help, then the signed-in person with a sign-out button.
- Top bar: breadcrumbs with the Farm ID as a chip; the outbox, farm clock and notifications at the right.
- Section tabs: the open tab in soft orange (a place, never a status), the section's actions at the right.
- Widths: 992 px and wider keeps DEC-119 and DEC-120; 768 to 991 px is always the icon bar (DEC-120). Below 768 px there is no sidebar: a tab bar at the foot shows Dashboard, Ponds (My pond for a technician, DEC-127) and Operations, and More opens the whole menu, My account, Help and Sign out as a sheet. The host gets Farms, Reference data and System health.

### Consequences
Positive:
- Every menu item stays in view on a laptop; phones get one-tap access to the most used places.

Negative:
- On phones, the less used sections are two taps away (More, then the item).

---

## Decision DEC-153: "Customer" replaces "Buyer" in everything people see

Status: Accepted 2026-12-02
Date: 2026-12-02

### Context
The screens said "Buyer" while the printed harvest tally sheet said "Name of customer". The owner chose "Customer".

### Decision
- Every label, title, message, printed sheet, CSV column and export file name says Customer: the Customers page and sidebar item, Customer copy, Customer's tally sheet, Customer kg, Sales by customer, and the server's messages ("Choose a customer.").
- Code, API, database and permission names keep `Buyer` (`BuyerAppService`, `BuyerId`, `Farm.Buyers`) and the page keeps its address, `/app/resources/buyers`, so saved links work and no migration is needed. The permission's display name reads Customers.

### Consequences
- One word on screen and on paper.
- Developers see Buyer in code and Customer on screen; this decision is the reference for that.

---

## Decision DEC-154: Three reports: Finance, Traceability, Cycle summary; feed and supplement use moves to Inventory

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-84 (lot trace), Refs 8.1, 8.2, 7.4.

### Context
Reports offered six separate reports, which the owner found hard to choose between. The owner asked for three, as in the fpms prototype.

### Decision
- **Finance:** sales, payments and what customers owe in a period, per customer (the former Sales by customer and period).
- **Traceability:** a lot code, traced from fry source to customer (DEC-84; the existing trace report).
- **Cycle summary:** one cycle's performance with its finances, harvest and survival, water-quality exceptions for each of its batches, and its incidents when a batch or the cycle failed. The four former reports are the parts of this one, each with its own CSV export.
- **Feed and supplement use** moves to the Inventory page as a second view beside Stock on hand. It is shown to people who may open Reports.
- No server change: the same report and export calls are used. A link that named one of the old reports opens the report it now belongs to.

### Consequences
- One choice of three on Reports; a cycle's whole story on one page.
- Water quality and incidents are no longer reported across all batches for a period; they are seen per cycle.

---

## Decision DEC-155: Shared page blocks: stat strip, table card, list toolbar on one row, tables as cards on phones

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-146 (sizes), DEC-151, DEC-152.

### Context
List pages each built their own summary tiles and toolbars, and several pages kept private copies of shared utility classes in their component styles. On phones, tables were wider than the screen and had to be scrolled sideways; the list toolbar put its filter on a second row under the search box.

### Decision
`pages/_shared.less` holds the blocks every page uses, in the shrimp.io style:
- **Stat strip** (`fpms-stat-strip`, `fpms-stat-card`): four cards across from 1200 px, two per row below; label, optional soft icon tile, a large figure and a short note.
- **Table card** (`fpms-table-card`): title, one-line hint and toolbar in the card's head; the table fills the card with no frame of its own.
- **List toolbar** (`fpms-list-toolbar`): search, the filter dropdown and the result count on one row at the 32 px control size; filter chips, when there are five or fewer, on the row below.
- **Tables as cards on phones** (`fpms-table-cards`): below 768 px each row becomes a card; the first cell is its title and every other cell shows its column title from `data-label`.
- Utilities several pages defined for themselves (`fpms-align-start`, `fpms-justify-end`, `fpms-full-width`, `fpms-cell-middle`, `fpms-button-group`) are shared. Pages drop their private copies as they move to these blocks.

### Consequences
- Pages look and behave the same; a phone never scrolls a table sideways once its page uses `fpms-table-cards`.
- Each table that moves to cards needs `data-label` on its cells.

---

## Decision DEC-156: Field review, first wave: label renames and removal of fields the farm does not record

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: the FPMS Field Review sheet (2026-12-02), DEC-149, DEC-153.

### Context
The owner reviewed every stored field with the stakeholder and marked each Keep, Rename, Remove or Discuss. This first wave applies the renames and the removals that no other rule or feature depends on. Removals that take a feature or a legal or food-safety record away, and the redesigns asked for in the sheet's comments, follow separately.

### Decision
- **Renamed on screen**, for example: Follow up unsold shrimp after (days); Maximum days of culture (DOC); Prefix name, Pond number; Expected delivery date, PL counted on arrival (pcs), PL cost (₱), PL short (pcs); Hatchery name, Customer name, Price table name; Batch pond (the pond picker of a log entry); Feeding tray check; Reason for treatment; Product code, Date received; Usual shrimp per crate (kg), Number of crates, Crate type; Shrimp left in the pond?, Emergency harvest reason, Harvest sample weight (g), Harvest sample shrimp (pcs), Average body weight (ABW, g), Total shrimp counted (pcs); Kg sold; Lowest and Highest possible reading, Minimum and Maximum not included.
- **No longer asked for or shown:** pond notes; dead at stocking ("they cannot know since its all small"); the PL health certificate and the hatchery certification at stocking on the batch page and stocking wizard; BAI registration no. and active ingredient on inventory items; the Default and Active switches on crate types ("no more configurations").
- The database keeps these columns and the values already saved, so the change can be undone without data loss. Dropping the columns is left for the release that removes the remaining unused columns together.

### Consequences
- Shorter forms with the farm's own words.
- Values saved before this stay in the database but are not shown.

---

## Decision DEC-157: Sidebar by role and by the cycle

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-85, DEC-127, DEC-152, DEC-155; supersedes the "My pond" page of DEC-127 and the sidebar order of DEC-155.

### Context
The owner reviewed the user permissions with the stakeholder. Technicians open only the Overview and production work; the Owner also runs the farm's set-up and supplies. The old sidebar mixed both (Dashboard, My pond, Farm management, Resources, Production) and showed technicians items they could only read.

### Decision
- **Overview** (`/app/overview`) is one page for everyone, by role. The Owner sees the farm-wide tiles, upcoming harvests, the ponds' last seven days and Needs attention. A technician sees their pond first (figures and today's Daily record, open for recording), the ponds waiting to be prepared or stocked, the ponds' last seven days and the farm's recent entries. `/app/dashboard` and `/app/my-pond` redirect to it; Daily log status moves under it (`/app/overview/log-status`).
- **Farm administration** (Owner): Farm (Profile, Standards, Settings with General and Crate types), Ponds (Ponds, Prefixes), Customers, Personnel (Users, Activity log), Permits & licenses.
- **Resource management** (Owner): Inventory; Hatcheries (Hatcheries, Fry deliveries).
- **Production management**: Cycles & batches (Cycles, Batches, and Fry deliveries for a technician), Daily records (Record with Feeding sheet and Other operations, Logbooks, Printable log sheets), Harvests & sales.
- **Reports** at the end; the foot keeps the person, My account, Help and Sign out.
- The groups fold. Production management is open until folded; Farm administration and Resource management start folded, and the open page always unfolds its group. The choice is remembered on the device.
- An Owner item shows only with the Owner's manage permission (Farm.Profile.Edit, Farm.Ponds.Manage, Farm.Inventory.Manage, Farm.Hatcheries.Manage, or the page's own permission). The role permissions do not change: a technician still reads ponds, hatcheries and inventory where production work needs them (pickers, pond preparation, fry receiving).
- A URL two sections share (fry deliveries) belongs to the section the user has: Hatcheries for the Owner, Cycles & batches for a technician. Crate types move to `/app/farm/settings/crate-types`; the old address redirects.
- On a phone the tab bar is Overview, Batches, Records and More.

### Consequences
- A technician's sidebar has four items; the Owner's follows the cycle from set-up to sale.
- Old bookmarks keep working through the redirects.

---

## Decision DEC-158: Sales are recorded inside each harvest

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-67, DEC-80, DEC-81, DEC-82, DEC-85, DEC-140, DEC-157; narrows DEC-82 (price tables) and the "several harvests on one sale" of Ref 7.3.

### Context
The farm sells each harvest on its own: a harvest goes to one or more customers, and a sale never mixes harvests. The farm always prices by its Base ABW price, and the stakeholder found the sale form too long (price methods, price tables, several harvests per sale, a paid-now checkbox).

### Decision
- **One harvest per sale.** A harvest has many sales; each sale belongs to one harvest and one customer. The server refuses a new sale whose lines come from more than one harvest. A sale saved earlier from several harvests keeps them when corrected but cannot add another.
- **Harvests & sales** is one place with two tabs: Harvests (pond, batch, date, kg, sale status Unsold, Partly sold or Sold) and Sales (every sale, filtered by date, customer and payment status). The Sales tab has no Record sale button.
- **Harvest page:** a summary (harvest type, total kg, ABW with pieces per kg, unsold kg with the sale status and the follow-up date), then its Sales with **Add sale**, and the kg recorded as not sold.
- **Add sale** opens from the harvest with its pond, batch, harvest date, ABW and unsold kg shown. The person picks the customer, or adds one on the spot (name, phone, type, and the privacy notice for an individual), and enters kg sold, which cannot be more than the unsold kg. Started from a customer's page or an old link, the form first asks for the harvest.
- **Price:** the farm's Base ABW price works out the price per kg from the harvest's ABW; the person can change it, and the form says it was changed. When the harvest has no ABW or it is below the base ABW, the price is typed. Price tables and the price method choice are no longer offered; the price tables page is removed. Sales saved with a price table keep their saved price.
- **Payment status** Unpaid, Partial (with the amount paid) or Paid, with an optional payment date (empty means the sale date), how it was paid, and a due date when not fully paid.
- **Record harvest no longer records a sale with the harvest** (the DEC-81 tally-sheet sale on the harvest form is removed, 2026-12-02). A new harvest opens on its page, and each sale is added there.
- Saving returns to the harvest, whose sold and unsold kg and sale status include the sale. Editing or voiding a sale recalculates them, as before.
- `Sale.GetAll` takes `harvestId` for the harvest's page.

### Consequences
- Shorter sale form; a sale and its harvest always trace one to one.
- A buyer who takes shrimp from two harvests on one trip gets two dispatch receipts.

---

## Decision DEC-159: Inventory categories after PNS/BAFS 84:2010

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-57, DEC-68, DEC-154, DEC-157.

### Context
Inventory had three categories: feed, "additive or supplement", and chemical. The stakeholder asked for the classes of PNS/BAFS 84:2010 (code of good aquaculture practice), in plainer words, so probiotics, vitamins, pond chemicals and veterinary drugs are kept apart, and for the receipts to be listed on their own.

### Decision
- **Five categories:** Feed (1); Supplement (2: vitamin C, amino acids, minerals, lipids); Additive or probiotic (4: probiotics, prebiotics, immunostimulants, enzymes, organic acids, antioxidants); Chemical (3: lime, chlorine, BKC, potassium permanganate, zeolite, fertilizers, pesticides); Medicine (5: approved antibiotics, medicated feeds, antiparasitics). They are listed in that order. Stored values do not change meaning: items saved as 2 stay Supplement until the owner moves a probiotic to Additive or probiotic.
- The item form says what belongs in the chosen category. The withdrawal period is asked for chemicals and medicines. A medicine's default package is a bottle.
- **Inventory has three tabs:** Items (stock on hand, with category tabs Feeds, Supplements, Additives & probiotics, Chemicals, Medicines), Receipts (every stock receipt, newest first, with what it brought in and what is left) and Usage (the period report of DEC-154, at `/app/inventory/use`). The old `?view=use` address opens Usage.
- **Record (Other operations)** lists every product but feed, grouped by category, so a technician finds the probiotic or the lime under its own heading. Feed stays on the feeding sheet.
- Trace records and CSV exports name the category in words.

### Consequences
- Feeds, supplements, additives, chemicals and medicines are counted and listed apart.
- Existing probiotic items need moving to Additive or probiotic by hand.

---

## Decision DEC-160: Size grading removed from the interface

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-82, DEC-100, DEC-158; supersedes the "grading farms" half of DEC-100.

### Context
The field review (owner's comment on row N24) says the farm does not grade harvests by size. DEC-100 already hid grading on farms that do not grade, but the screens still carried it: a Size grades column on Harvests, a size distribution in the cycle summary, size grades on trace records, grade wording on the sale form, and an unused Size grades page.

### Decision
- No screen offers size grading. A harvest is its total kg; the server keeps it as one "Ungraded / mixed" line (DEC-100), which sales sell from.
- A harvest graded before keeps its grade lines and graded crates, and only that harvest shows its Size grading panel, so the record can still be read and corrected.
- Removed: the Size grades column on Harvests, the size distribution in the cycle summary report (customer allocation takes the full width), size grades on trace records, grade wording on the sale form, the unused Size grades page, and the section-tab rule that showed tabs by the grading setting.
- The server is unchanged: farms start with grading off, nothing in the app turns it on, and a farm with grading off already records one ungraded line. The grading setting and size grade data stay in the database.

### Consequences
- Harvest and sale forms ask only for kg.
- Printed tally sheets and dispatch receipts still list the one "Ungraded / mixed" line under their size column.

---

## Decision DEC-161: BFAR accreditation history per hatchery

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: AC-08, DEC-155, DEC-156; the field review (rows 92 to 98 and Terms row 12).

### Context
The owner's comment on BFAR accreditation no. asks to use the fields of BFAR's list of accredited Penaeus vannamei hatcheries (accreditation no., hatchery name, location, owner or operator, expiration date) and to append each renewed number rather than overwrite it: a renewal adds a suffix such as RNW101725. The same review marked hatchery health certificates Remove.

### Decision
- Each BFAR accreditation number is a row in the hatchery's certificate history (new certificate type 3, no schema change), with its expiry date and who recorded it. The current number is the latest one not expired, by the rule the health certificate used.
- A new hatchery takes its first number and expiry on its form. After that the number is read-only there, and **Add renewal** appends the next one; earlier numbers stay, marked Expired or Earlier. A number entered by mistake can be removed. The same number twice is refused.
- A hatchery whose number was typed before the history existed keeps it: the form still lets it be corrected, and its first renewal saves it as the first row.
- The status shown (Accredited, or Not accredited once the current number has expired) is worked out from the history as of today. The hatchery's own number and status are kept in step when the history changes, so fry deliveries, reports and trace records name the current number.
- The batch's certification snapshot at stocking names the BFAR accreditation that applied that day, and a health certificate only when an older record has one.
- Health certificates are no longer asked for. Those already recorded are kept, listed under "Older health certificates" on the hatchery form. The trace report no longer lists a missing PL health certificate as a gap.
- Hatcheries list: a BFAR accreditation column (status, number, expiry); the summary counts hatcheries whose accreditation is expired or not recorded. Hatchery page: Accreditation expires and the accreditation history replace the health certificate.

### Consequences
- The farm sees when a hatchery's accreditation lapses and keeps every number it held, for traceability.
- The stored status can lag an expiry until the history next changes; screens work it out as of today.

---

## Decision DEC-162: Documents kept with hatcheries, fry deliveries and farm permits

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-70, DEC-79, DEC-161; the field review's comment on the SFSC number (row 77).

### Context
The owner asked to upload the Shrimp Fry Source Certificate, then widened it: any document that comes from a hatchery or with a fry delivery. BFAR FAO 225-1 asks for the SFSC with the harvest, and the paper is easily lost, so a photo of it on the record helps at an inspection. The farm PC has no file share, and the system has no file storage yet.

### Decision
- A **Documents** panel on each hatchery's page and each fry delivery's page lists the papers kept with it, newest first, with what each is, an optional note, the file name, size, date and who added it. **Open** shows the photo or PDF in a new tab; **Remove** takes away a wrong file.
- **Add document** asks what the paper is, an optional note (e.g. the certificate number) and the file. Kinds: Shrimp fry source certificate (SFSC), BFAR accreditation, Health or lab certificate, Transport permit, Invoice or receipt, Other. A fry delivery offers the SFSC first; a hatchery offers BFAR accreditation first.
- Files are photos (JPEG, PNG, WebP) or PDFs of at most 5 MB, at most 20 per record. The server tells the type from the file's first bytes, so a renamed file of another kind is refused. On a phone the file picker can take the photo there and then.
- Files are stored in the database (new table `FpmsStoredFiles`), so they are backed up with the farm's data and need no file share. They are farm data like any other: scoped to the farm, and soft-deleted when removed.
- Whoever may see the record sees its documents. Adding and removing: for a fry delivery, whoever receives fry or the Owner (papers arrive with the fry, often later); for a hatchery, the Owner.
- **Farm permits** keep documents too (added the same day at the owner's request): opening a permit under Permits and licenses shows a Documents panel for a photo or PDF of the permit itself ("Permit or license copy"), an invoice or receipt, or another paper. Only the Owner (Farm.Compliance) sees and changes them. A renewed permit is a new record, so its new copy goes with it; the earlier record keeps the old copy.
- The SFSC number stays a field of the delivery; warnings about a missing SFSC still go by the number.

### Consequences
- The paper behind every SFSC, accreditation and permit can be shown from the record.
- The database grows with the files; at 5 MB each and 20 per record it stays well within SQL Server Express's 10 GB for years of deliveries, but large photos should be taken at a lower size.
- The model has a new table, so each Codespace's generated migration must be made again (README, "If the data model changes").

---

## Decision DEC-163: Stock receipts with several items, costed by each line's amount

Status: Accepted 2026-12-02
Date: 2026-12-02
Related: DEC-68, DEC-159; the field review's comment on Unit cost (row 209: "for the whole receipt or for each?").

### Context
A supplier's receipt lists several products, each with a quantity and an amount. The app took one item per receipt and asked for a cost per kg or per pack, which the farm had to work out by hand, and it was unclear whether the cost was for the whole receipt or each item.

### Decision
- **Record stock receipt** holds one supplier receipt: the receipt number, date received and supplier once, then one line per item with its quantity (in sacks or packs, or in kg, L or pcs), the **amount** printed for that item, and an optional expiry date. Add item adds a line; an item can be on a receipt once.
- The cost is **per item line**, never for the whole receipt: the app divides the line's amount by what came in and keeps the cost per kg (or per unit) on that item's stock, as before. Under each line the form shows what it comes to ("= 500 kg · ₱85.00 per kg · ₱2,125.00 per sack") and the receipt total, to check against the paper.
- A line with no amount is allowed (a receipt with no prices); usage reports then show no cost for it.
- The lines save together or not at all (`Inventory.RecordReceiptLines`). Each line is stored as the item's receipt under the shared receipt number, so the Receipts tab, stock and reports work as before. `RecordReceipt` also takes a line amount (`LineTotal`) in place of a unit or pack cost.

### Consequences
- One entry per paper receipt, with the numbers as printed; no arithmetic by hand.
- The cost per kg is rounded to four decimals, so a line's cost times its quantity can differ from the printed amount by a fraction of a centavo.

---

## Decision DEC-164: PL cost entered as the hatchery quotes it

Status: Superseded by DEC-202 (accepted 2026-12-02)
Date: 2026-12-02
Related: DEC-156 (PL cost label); the field review's comment on PL cost (row 71: "how is this calculated? assist user").

### Context
A fry delivery keeps one figure, the total PL cost, used by the cycle's finance. Hatcheries quote a price per PL (₱0.25) or per thousand (₱250 per 1,000), so the farmer had to multiply by hand.

### Decision
- **PL cost (₱)** on Record an order, Record fry received and the delivery's edit form has a choice beside it: **per PL** (the default for a new delivery), **per 1,000 PL** or **total**. With a price, the total is worked out from the PL billed, shown under the field ("= ₱120,000.00 for 480,000 PL ordered"), and saved as the delivery's total, as before.
- The PL billed is the PL ordered (the extras a hatchery adds are usually free), else the PL counted on arrival. When the count changes, the total follows the price.
- A saved cost opens as the total, with what it is per PL and per 1,000 PL under it, so nothing is re-worked by opening a form. Switching between per PL, per 1,000 PL and total keeps the same total.
- The delivery's page shows PL cost beside PL age, with the price per PL and per 1,000 PL.
- No change to the server: it still stores the total.

### Consequences
- The price is typed as quoted; the multiplication is the app's.
- A price per PL is kept to four decimals (₱0.2500), and the total to centavos.

---

## Decision DEC-165: Tailwind CSS beside Bootstrap, and the fpms sign-in look

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-151 (one palette), DEC-152, DEC-155.

### Context
The owner prefers the sign-in and farm registration screens of the fpms (Next.js) prototype, which are built with Tailwind, and asked whether Tailwind could be used here too. c1fpms is styled with Bootstrap 4 and the fpms LESS files, and the two apps already share the shrimp.io palette.

### Decision
- **Tailwind 4 is added alongside Bootstrap**, not in its place (`tailwindcss` and `@tailwindcss/postcss` 4.3.5, through `.postcssrc.json`; the entry is `src/styles/tailwind.css`, loaded last).
  - **No preflight.** Tailwind's base reset is left out, so Bootstrap's reboot stays the base and no existing page changes.
  - **Prefix `tw:`.** Every utility is written `tw:flex`, `tw:md:grid-cols-2`, so it never collides with Bootstrap's class names.
  - **Tokens only.** Tailwind's default colours, radii, fonts and shadows are cleared; the theme maps the shrimp.io variables (`--ink`, `--muted`, `--orange-soft`, `--r-xl`, `--fpms-font`) to names such as `tw:text-ink`, `tw:bg-orange-soft`, `tw:rounded-card`. A utility can only use a colour the design system already has.
  - The utilities are not in a cascade layer, so a class wins over Bootstrap's element rules as a class should.
- Tailwind is for layout and one-off presentation in templates. Repeated patterns stay `fpms-*` classes in the LESS files. `CLAUDE.md` says so.
- **Sign-in, registration and password change** take the fpms look, written in `tw:` utilities: a warm page with two soft blurred glows; on sign-in and password change, the introduction (mark, name, a one-line description and the standards followed) beside a frosted card; on registration, one wider card with "Back to sign in", the mark and title, and the three steps as tiles with the open one filled. The content floats in on opening, not for people who ask for less motion. The forms, validation and sign-in logic are unchanged.
- The old two-panel sign-in layout rules in `theme.less` are removed.
- ng-native (coralogix) was considered and not used: it renders Angular as native mobile apps and needs Angular 22.

### Consequences
- Two ways to style a template; the rule above keeps them apart.
- Bundle: the Tailwind output holds only the classes used.

---

## Decision DEC-166: "Any shrimp left?" is asked when a Final harvest is saved

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-140 (Emergency harvest, shrimp left), DEC-116 (review before saving); the field review's comments on rows 224 and 234.

### Context
The owner asked that "Shrimp left in the pond?" be asked only at the review step, and only for a Final harvest. The Final harvest form carried a required box, "I confirm that no shrimp remain in the pond", which was easy to tick without looking and cluttered the form.

### Decision
- The box is gone from the form. When a **Final** harvest is saved, after the usual review, one question appears: **"Any shrimp left in GP-01?"**, saying that the batch becomes Harvested and nothing can be dated after it, and to check the pond itself. **No, the pond is empty** saves the Final harvest (the server still requires this confirmation). **Yes, some are left** saves nothing and says to choose Partial harvest.
- A harvest already saved as Final was confirmed then; correcting it does not ask again.
- An **Emergency** harvest keeps "Shrimp left in the pond?" on its form, since the answer decides whether the batch ends (DEC-140). A **Partial** harvest never asks.
- "Use this harvest ABW for the pond's remaining-biomass estimate" stays a Partial-harvest option only (comment on row 234), as before.

### Consequences
- The pond is confirmed empty at the moment of saving, as a deliberate answer.

---

## Decision DEC-167: Finance shows every cycle's standing, as in fpms

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-154 (three reports), DEC-68 (fry cost shared by stocking count), DEC-158, DEC-159.

### Context
The owner found that Reports > Finance was not the finance report of the fpms prototype. Ours was "Sales by customer" for a date range; fpms shows each cycle's financial standing with a breakdown by pond and the unpaid balances by customer.

### Decision
- **Finance opens on Cycles**, loaded at once with no Run button:
  - summary cards: sales revenue, direct costs, gross margin (profit or loss) and unpaid;
  - a note: gross margin = sales revenue − (fry cost + feed used + other stock used); running cycles are Provisional;
  - **Cycles financial standing**: per cycle, sales revenue; direct costs split into fry, feed and other stock (supplements, additives, chemicals, medicines); gross margin with its share of revenue and the cost per kg harvested; collected and unpaid. Selecting a cycle shows **By pond**, the same figures per batch;
  - **Unpaid balances by customer**: open receipts, billed and due, with overdue ones marked, each opening the customer's page.
- **Sales by customer** (the earlier Finance report, with customer and date filters) is the second tab inside Finance. Old links with `?report=sales` open it.
- Figures: revenue is each sale line's amount; a sale's payments are shared over its lines; fry cost is the delivery cost shared by stocking count; stock used is at each lot's cost, feed apart from the rest. Voided sales are left out. New server call `Report.GetCycleFinance`.
- Print prints the Finance view as shown.

### Consequences
- The owner sees which cycle and which pond made or lost money, and who still owes.
- Overheads (labour, power, rent) are not recorded, so the margin is before overheads, and the screen says so.

---

## Decision DEC-168: Traceability and Cycle summary as in fpms

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-84 (lot trace), DEC-154, DEC-167.

### Context
After Finance (DEC-167), the owner asked for the other two reports to match the fpms prototype too. Ours sent a lot code to a separate trace page, and the cycle summary needed a Run and printed a long report.

### Decision
- **Traceability** traces on the Reports page: the lot code field with **Trace lot**, and the **recent lots** (the latest harvests' codes) to tap. The result is two panels:
  - **One step back: origin and inputs**: pond, batch and cycle; hatchery, its batch number and the SFSC (marked when missing); stocking date and PL; the feed receipts used with kg and dates; each treatment with its receipt, quantity and reason, and **Cleared** or **Harvested before** its safe harvest date.
  - **One step forward: dispatches and not sold**: the harvest (date, type, kg), each dispatch receipt with the customer, kg and amount, and the kg recorded as not sold.
  - **Full trace report** opens the printable trace page as before. A code that matches nothing says so.
- **Cycle summary** loads when a cycle is chosen, with no Run:
  - **Production results**: per pond batch, stocking density, DOC and feed used; harvested kg, ABW, FCR and survival. Each opens the batch.
  - **Compliance record**: water-quality readings out of range (Resolved or Open alert), mortality records (cause, High mortality), and chemical or medicine applications with the products used and the **Safe** harvest date. Each opens its log.
  - **Full cycle report** still builds the longer printable report (growth, feed, finance, incidents).
- Server: `Report.GetCycleCompliance` (new); water-quality exceptions now say whether they were resolved; trace sales carry their amount.

### Consequences
- Both reports answer at a glance, as in fpms; the printable detail is one button away.

## Decision DEC-169: Shared components follow the fpms recipes and one page edge

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-99, DEC-109, DEC-123, DEC-146, DEC-151, DEC-165.

### Context
The owner asked for the fpms prototype's styling throughout and pointed out borders, cards and fields that did not line up. A review at 1440, 900 and 390 px found the misalignments came from a few shared classes, not from single pages, so they are fixed once in the shared styles and every page follows. No page logic changed.

### Decision
- **One left edge.** The page title, the section tabs and the cards start on the same line: the page header no longer adds Bootstrap's container gutter. The title and the actions beside it share a bottom line, and an empty actions area takes no room.
- **Tables in cards** start their first column on the card's inset (24 px), under the card title. A panel body that scrolls a table is flush, so the rules between rows run to the card's edges (Harvests, Batches and the other lists in plain panels now match Sales and Inventory).
- **Row actions** (Receipts and Edit, Edit and Deactivate) sit side by side on one line, as in fpms, so every row keeps one height.
- **Filters in use** sit on their own line under the toolbar instead of floating at its right; a From–To date pair keeps a gap between its fields.
- **Status labels** (`fpms-label`, such as Overdue on a sale) have the badge's shape: a 24 px pill, 12 px semibold, soft fill. The warning label is gold, not the brand orange, which is never a status.
- **Long forms are one panel** again (DEC-109): the panels in a form stack join edge to edge with one shared rule, round only at the top and bottom, and the form foot closes them. Moving the forms to `fpms-panel` had left them touching with doubled borders.
- **Fields:** a read-only code with no button beside it keeps the control's corners; a unit after a field ("days") is exactly the field's height.
- **Feeding times** (Farm settings) are fields like the others: the label above, the time and its remove button on one line, so the whole time shows and the pickers line up in columns (DEC-123).

### Consequences
- Pages built from the shared classes line up without page-level rules. Field borders stay at the 3:1 contrast of WCAG 1.4.11, a little darker than fpms's hairline, to keep AA.

## Decision DEC-170: One filter control, even field spacing, divided summary cards and steady page changes

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-96, DEC-146, DEC-155, DEC-157, DEC-169.

### Context
The owner found the spacing between parts, the sizes of fields, buttons and their names, and the filter and sort controls inconsistent, asked for lines that divide information, asked which Overview cards to keep without overwhelming the person, and noticed pages jumping when moving between them. A measurement pass showed: dropdown filters 29 px beside 32 px dates and search; filter names at 14.4 px regular while every other label is 13 px semibold; Reports chips 44 px against 32 px list chips; four different filter layouts (name beside the box, name above the box, no name, separate From and To fields); fields 28 px apart in column rows but 16 px when stacked; and no scroll reset between pages.

### Decision
- **One filter control.** A filter is a field-sized box with its name inside, before the value ("Customer  All customers"). A date range is one box ("Dates  from – to"). Checkboxes, the Apply or Run button and the search share the row's height (32 px on desktop, the 44 px touch target on tablets and phones). On phones each filter takes the full width. Used on Sales, Harvests, Logbooks, Feeding sheet, Daily log status, Overview's pond list, Inventory usage, Finance (sales by customer), Activity, Security logs, System health and Permits; the toolbar's own dropdown and the pager's page size use it too.
- **Sort on phones.** A table that turns into cards on a phone hides its column titles and their sort arrows. A "Sort" filter built from the table's own sortable titles appears above the cards on phones only, and sorts exactly as tapping a title does (Sales, Inventory, Reports).
- **Filters in use** are 28 px soft blue pills at 13 px, smaller than the 32 px chips that choose a view, so the two rows read apart. Report and Finance view chips are the list chips (32 px, ink when chosen).
- **Field rhythm** follows fpms's field stack: label, field and hint 6 px apart; fields 16 px apart whether stacked or in columns.
- **Page titles** are fpms's size: 36 px from 768 px wide, 24 px on phones (DEC-146 had this; a later rule had shrunk it to 24 px everywhere).
- **Summary cards are divided into columns.** Every stat strip (Overview, Sales, Inventory, Ponds, Customers, Hatcheries, Reports) is one card cut into columns by hairlines, as fpms's summary card, four across on a wide screen and two on smaller ones. The Upcoming harvests figures are divided the same way; Permits' status counts use the stat type.
- **Overview cards: four figures, not a tile per pond status.** Farm at a glance shows Stocked ponds (stocked / all, with active cycles and ponds ready to stock), Water-quality alerts, Ready to harvest, and Permits / stock flags (Owner) or Low stock items (technician). Each opens its detail. The tiles per pond status (Available, Under maintenance, Post-harvest and the rest) are gone: the Ponds list below already shows every pond's status. Upcoming harvests, Ponds and Needs attention stay. fpms's money strip is not added to the Overview; Finance in Reports carries it.
- **Batches list:** the legacy Failed status (shown as Harvested) is no longer a second "Harvested" choice; the one Harvested choice counts both, as the server's filter already returns both.
- **Dialogs:** the close button sits at the head's right edge; the documents section inside a dialog is a section with a rule above it, not a card inside the dialog.
- **Steady page changes.** A new page opens at its top and Back returns to the earlier position (the router kept the last page's scroll). Room for the scroll bar is always kept, so pages that scroll and pages that do not sit at the same left edge.

### Consequences
- A filter, a field and a button on one row line up at every width. New lists use `fpms-filter-bar`, `fpms-filter`, `fpms-filter-range` and `fpms-filter-check` rather than their own toolbar styles.
- The Overview opens on four figures; the detail lives one tap away.
- No server change. Withdrawal counts are not on the Overview because the Overview data does not carry them; Ready to harvest takes that place.

## Decision DEC-171: Needs attention moves to the bell's drawer

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-96, DEC-102, DEC-157, DEC-170.

### Context
The owner asked for Needs attention to be a notification drawer on the right instead of a column on the Overview. The bell held only a small dropdown of messages, and the to-do list was visible only on the Overview.

### Decision
- The bell opens a drawer on the right, over any page, titled **Notifications**: **Needs attention** first (Act today, Catch up on entry, Admin and supply, with the most urgent group open, as before), then **Messages** (the in-app notifications, unread marked by a blue edge, bold text and the words "Unread", with Mark all as read).
- The bell's red number is what to act on today plus unread messages.
- The list is built in one shared service from the Overview data. The Overview hands over what it loads, so the page and the drawer agree; elsewhere the drawer loads it when opened (at most once a minute) and every five minutes in the background.
- The Overview loses its side column and uses the full width. Its Water-quality alerts and Ready to harvest figures, and Permits / stock flags when there are any, open the drawer.
- The drawer closes with its close button, Escape, a tap outside it, or by following one of its links. Focus moves into it when it opens. Its motion is a 160 ms slide that is switched off for reduced motion.

### Consequences
- What needs doing is one tap away from every page, not only the Overview.
- No server change.

## Decision DEC-172: A log's time is named for what was done

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-61, DEC-125.

### Context
Every log entry's time was labelled "Observed at", but most records are things done, not seen: a product is applied, a sample is taken, an activity is done.

### Decision
- The time field on Record operations is named by the record type: **Tested at** (water quality, pre-stocking water quality), **Sampled at** (growth sampling), **Applied at** (chemical or supplement), **Done at** (pond activity, and the historical pond preparation and post-production), **Fed at** (historical feeding), **Observed at** (mortality, general note), and **Date and time** before a type is chosen. The feeding sheet already says Time fed.
- Lists that mix types (Logbooks, a batch's logs, the log export) title the column **When**; the water-quality report and export say **Tested**.
- The printable log sheets name their first column the same way, and their note asks for the time each entry was done.
- The stored field stays `observedAt`; only the words change.

### Consequences
- The form reads as the person's own words for what they did. No data or API change.

## Decision DEC-173: Figures with room, gold warnings, and one "what next" pattern after saving

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-104, DEC-117, DEC-118, DEC-151, DEC-169, DEC-170.

### Context
The owner found the numbers on a batch's Harvests tab and in the panel shown after saving a record too cramped, and asked for clearer buttons to go on from there. A review also found: the two rows of figures on the Harvests tab started on different edges; the batch summary's secondary figures ran together on one line; the saved panel had lost its colored edge when it moved to the panel style; four equal buttons after saving; an icon-only Tally sheet button; warnings drawn in the brand orange, which is never a status; and, on phones, the batch page scrolling sideways on the Harvests tab.

### Decision
- **Figures:** a 13 px label over the number with 6 px between them; numbers 24 px (20 px in compact bands), units 13 px; 24 px between figures, with a rule before each figure but the first of a row. Inside a panel body the figures start on the body's edge, so every row lines up. On phones two figures a row with a rule between them. A note under figures sits 12 px below them.
- **Secondary figures** (the batch summary) are label over value in even columns, two per row on phones, not one run-on line.
- **Saved panel:** the colored edge is back (green saved, gold check this, blue kept on the tablet). What was saved is one column of label and value with the pond left out (it is in the heading). The pond's five figures sit five across on a wide screen.
- **What next, the same on every save:** one main button to keep going (Record another …), then the others (Record something else, Correct it), then a **Go to** line of plain links to the places that follow (the pond's daily record, the batch, Logbooks; after the feeding sheet, the batch's feeding, Daily log status and Record other operations).
- **Harvests tab:** Tally sheet is a labelled button.
- **Warnings are gold everywhere:** warning text, warning buttons (Renew), warning alerts, badges, rows and panels now use the gold tier. Brand orange stays for where you are (the open tab) and the brand.
- **Tables on phones:** a table's scroll box contains its screen-reader text, so a wide table scrolls inside its card and the page never scrolls sideways.

### Consequences
- Numbers read at a glance on every page that uses the shared figures; every save ends the same way.

## Decision DEC-174: Remaining screens reviewed; templates type-checked in full

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-127, DEC-158, DEC-163, DEC-167, DEC-169, DEC-170, DEC-173.

### Context
The screens not yet checked after the restyle were reviewed at desktop and phone widths: the Feeding sheet, Record harvest and a harvest's page, Add sale, Reports, the stock receipt, hatchery, customer and user dialogs, and the technician's Overview. A harvest with a recorded not-sold outcome stopped rendering part-way (its Save button had no label) because its template read a name the page did not have; the compiler had not caught it because templates were only checked at the top level.

### Decision
- **Templates are type-checked in full** (`fullTemplateTypeCheck`), including inside `@if` and `@for`. Turning it on found and fixed: the harvest page's not-sold list (the bug above); Daily log status dropping who looks after each pond, so "You" or the technician's name never showed (DEC-127); a stale check on the pond form; a stray handler on the sale form; and date pipes that now accept a Date or epoch time.
- **Feeding sheet:** a pond's four feedings fit one row on a laptop; pond panels keep a gap between them; on phones the sticky Save bar sits above the tab bar instead of behind it.
- **Add sale:** what a line is missing shows once kg is typed, not on an empty new sale, in the field's own words ("enter the kg sold, more than 0"); Payment status and the quick-add Type are field labels again (they had taken the status-pill style); the harvest summary and the form are spaced apart.
- **Reports:** a cycle's direct costs list Fry, Feed and Other on their own lines; the formula note and the table keep the page gap; an unpaid balance with overdue receipts says "overdue", not only red.
- **Dialogs:** titles are fpms's sheet title, 20 px bold, whether the dialog is built with a head or a panel; the stock receipt line gives each figure room (the Amount hint reads "on the receipt").
- **Daily record:** the date jump is a filter box ("Go to" or "Week of" inside), so it no longer breaks over two lines.
- Every reviewed page fits a 390 px phone without sideways scrolling.

### Consequences
- A template that reads a missing name, or a field a type does not have, now fails the build instead of breaking a page for the person using it.

## Decision DEC-175: A batch's harvests are cards on a phone

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-104, DEC-155, DEC-173.

### Context
On a phone, the Harvests table on a batch's page scrolled sideways inside its card, so the kg, ABW, where it went and the Tally sheet button were out of sight.

### Decision
- Below 768 px each harvest is a card, as on Sales and Inventory: its date and lot code are the title, then Type, Customer, Kg and ABW (g) each with its label, then **Where it went** across the card's full width (the bar, sold and not sold, and what is still to account for), then its buttons side by side at the foot.
- From 768 px it stays a table. The Where it went column may narrow further, so the table fits a 900 px tablet without hiding the buttons.
- The new card layout for a full-width cell (`fpms-card-wide`: label above, content under it) is shared, for other card tables that hold a bar or a long text.

### Consequences
- A batch's harvests read top to bottom on a phone with nothing hidden to the side.

## Decision DEC-176: "Permits and licenses" is called Documents

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-18, DEC-157, DEC-162.

### Context
The owner asked for "Permits and licenses" to be called "Documents", as the page is the farm's documents page.

### Decision
- The page, its sidebar entry and its browser title are **Documents**. Its subtitle says what it holds: the farm's permits, licenses and certificates, with reference numbers and expiry dates.
- Its wording follows: Add document, Required documents, Add the first document, Edit document, Document saved, Renew document; the attention drawer, the Overview figure (Documents / stock flags), Farm settings (Document expiry reminder) and the notification types (Document expiring, Document expired) say "document".
- Server: the permission's display name is "Documents" and the Overview setup step is "Add the farm's documents".
- Unchanged: the address (`/app/farm/documents`), the permission key (`Farm.Compliance`), the database tables, and the category and preset names (such as "Water Permit"), which are the papers' own titles. No database change or migration is needed: none of the renamed words is stored. Notifications already sent keep their text, which never named the page.
- The page still tracks expiry, renewal and required documents.

### Consequences
- One name, Documents, for the page and what is on it.

## Decision DEC-177: Presets become Document types under Farm settings; Remove and Restore replace the Active box

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-18, DEC-80, DEC-176.

### Context
The Presets panel opened in the middle of the Documents page and showed every category and preset as an open form with its own Save, a dozen Saves on one screen; it did not fit a phone; "Presets" was not the farm's word; and each line carried an Active box. The owner asked whether Active and Inactive are needed. They are, as data: a type that documents are filed under cannot be deleted, and an inactive type is kept for them while no longer offered for new documents. As a box on every line they are not: what a person means is "remove this from the list" or "bring it back".

### Decision
- **Document types** is a tab under Farm › Settings (beside General and Crate types), with its count. The Documents page loses its Presets button; Required documents has a "Manage document types" link.
- The page reads first: each category is a panel (its name, whether its documents need an expiry date, how many are current) with its document types as rows: the title, the usual issuing agency, and a **Required** badge. Each row has **Edit** and **Remove**; each category has **Edit** and **Add document type**; the page has **Add category**.
- **Edit** opens one small form with one Save: a type's title, usual issuing agency and "The farm must keep this document"; a category's name and "Every document here has an expiry date".
- **Remove** takes a type out of the Add document list; documents already filed under it keep it. Removed types are folded under **Removed (n)** in their category, each with **Restore**. A category is removed from its Edit form after a confirmation, and restored from **Removed categories**. The server keeps its IsActive flag for this; the box is gone from the screen.
- The server's messages for a removed type or category say so and where to restore it.
- On phones the rows stack, and the Documents status counts sit two to a row.

### Consequences
- Setup is done once in Settings, one item at a time, with nothing editable by accident.
- The same Remove and Restore pattern is proposed for the other setup lists that show an Active box (pond prefixes, crate types, Base ABW pricing schemes, inventory items, reference data); customers and users already use Deactivate and Reactivate, which keep their names because those are people and companies.

## Decision DEC-178: Remove and Restore replace Active across setup lists and customers; users keep Deactivate

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-80, DEC-116, DEC-141, DEC-177.

### Context
After DEC-177 the owner asked to apply the same thinking to the other lists with an Active box, to include customers, and to keep users as they are. There is no production database yet (the farm has only run in Codespaces), so the sample data can change with it.

### Decision
- **One pattern:** a list shows what is current; each row has **Remove**; removed rows fold away under **Removed (n)** with **Restore**; Remove acts at once and offers Undo, or asks first where it hides something still in use. The server keeps its IsActive flag; no screen shows an Active box or an Inactive badge.
- **Customers:** Remove and Restore replace Deactivate and Reactivate; a removed customer has a **Removed** badge beside their name, leaves the sale and harvest pickers, and keeps their past sales. The filter chips are Current and Removed; the summary's last figure is Removed. The form's Active box is gone. A customer's page says Removed only when they are.
- **Pond prefixes:** Remove beside Edit and the move buttons; removed prefixes fold below the list; the ponds that have one keep it.
- **Crate types:** the rows read first (no always-open inputs); **Edit** loads the side form (with the list order), **Remove** takes a type out of the crate tally's list; crates already weighed keep it.
- **Base ABW pricing schemes:** no Active state at all, because each sale copies its terms: a scheme on the list is offered for new sales and **Remove** deletes it. The sample data's retired scheme is dropped.
- **Inventory items:** the stock list shows current items; **Remove item** is in the item's form and asks first when stock is on hand; removed items fold below the list with their stock and Restore. Their receipts and history stay.
- **Reference data** (System): Remove and Restore per parameter; a removed parameter has a Removed badge and is not offered on water-quality entries.
- **Users keep Deactivate and Reactivate:** an account is about signing in, not about a list of choices.
- **Server messages** for a removed customer, prefix or crate type say it was removed and where to restore it.

### Consequences
- One way to take something off a list and bring it back, everywhere except user accounts.

## Decision DEC-179: Item types per inventory category; only feed types are preset

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-159, DEC-177.

### Context
Only feeds had a type (starter, grower, finisher, offered from a fixed list in the browser). The owner asked for the same preset pattern for the other categories, with only feed's presets fixed in advance.

### Decision
- **Item types** is a tab under Farm › Settings: one panel per category (Feed, Supplement, Additive or probiotic, Chemical, Medicine) listing its types with **Remove**, and a box to **Add type**. Removing a type takes it off the suggestions; items that have it keep it. Undo is offered.
- Only **Feed** starts with types: Starter, Grower, Finisher. Every other category starts empty, with an example only as the placeholder.
- The item form shows **Type** (Feed type for feeds) beside the product name for every category, suggesting the farm's types for the chosen category; another can still be typed. It links to Item types.
- Server: the farm settings keep the list (`InventoryItemTypesJson`, defaulting to the three feed types); `Inventory.GetItemTypes` reads it and `Inventory.SaveItemTypes` (inventory managers) replaces it, trimming, skipping blanks and duplicates, up to 50 a category. An item keeps its type for every category (it was cleared for non-feeds). The column keeps the name FeedType.
- Sample data: the sample feeds are Starter (N310, N311), Grower (N312, N313) and Finisher (N314, N315), the preset types, instead of crumble and pellet.

### Consequences
- Each farm names its own supplement, chemical, additive and medicine types once and picks from them after.
- A database schema change (one column on the farm settings): regenerate the migration.

## Decision DEC-180: Fry deliveries without In transit; one status per delivery

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-111, DEC-131, DEC-162, DEC-164.

### Context
The owner asked to remove "In transit": the farm logs an order and its arrival, not the trip. A review of Fry deliveries also found an order's page led with empty Stocked and Left to stock figures and a disabled count box, put its Steps (with Receive fry) below the documents, and the list showed two status badges (delivery status and stocking) per row and scrolled sideways on a phone.

### Decision
- **No In transit.** An order is **Received** (Receive fry, with the count), **Rejected** at the gate, or **Cancelled** before it comes. The status's number (2) is no longer used. Removed from the server's flow, the create rule, labels, the detail page's Mark in transit button, its step line (Ordered → Received → Stocked), the sample data and the tests.
- **A delivery's page:** for an order, the figures are PL ordered, PL age and PL cost (stocked figures appear once fry are counted); **Steps**, with Receive fry, Cancel order or Reject fry, come right under the figures; the count field appears once fry arrive; panels keep the page gap.
- **The list:** one **Status** badge per row (Stocked, Received, Ordered, Rejected or Cancelled), with the cycle, or "Ready to stock" for fry received and not yet stocked; the date column says Date (Expected for an order); an order reads "Not received yet"; on a phone each delivery is a card.

### Consequences
- Logging fry is two steps for the farm: record the order, receive the fry.
- No database change: no table changes, and sample and test data no longer use status 2.

## Decision DEC-181: Crate types become Harvest containers, with kinds and customers

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-80, DEC-178, DEC-179.

### Context
The farm owner explained that the farm harvests into crates and customers then repack into boxes, and that both differ by farm and by customer. Crate types had only a name, with the owner written into it ("Tub 25 kg – Mindanao Processing").

### Decision
- **Harvest containers** replaces Crate types under Farm › Settings (the old addresses redirect).
- **Kinds of container**, preset with **Crate** and **Box**, shown as chips with a count each; the farm adds its own (e.g. Styro box) and removes those it does not use (Undo offered; containers keep their kind). At least one kind stays.
- Each container has a **Kind** and **Whose**: the farm, or a customer. The list shows both; the side form edits them with the name, usual kg, empty weight and Default.
- The harvest form offers the farm's containers and the chosen customer's, never another customer's, so a tally cannot use the wrong empty weight. Choosing a customer moves the quick add to that customer's crate when they have one. Column titles say Container.
- Server: `ContainerType.Kind` (default Crate) and `ContainerType.BuyerId` (a customer); the farm settings keep the kinds (`ContainerKindsJson`, default Crate and Box); `ContainerType.GetKinds` and `SaveKinds` (harvest editors). The sample's processor tub belongs to the processor, and the processor's 10 kg box is added.

### Consequences
- A database schema change (two columns on the containers, one on the farm settings): regenerate the migration.

## Decision DEC-182: A feeding can check several trays

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: C-04, DEC-61.

### Context
Farms often use two or more feeding trays per pond, and the feeding sheet had one tray check per feeding.

### Decision
- On the feeding sheet, each tray is its own box ("Tray 1  Consumed") with **Another tray** under them, the same as Another feed; up to ten. A saved feeding reads "Trays: Cleared, Leftover".
- The feeding keeps each tray's check (`FeedingSession.TrayChecks`) and one reading for reports (`TrayStatus`): any Leftover, else any Consumed, else Cleared. Entries from before read as one tray.
- `Feeding.Save` takes `TrayChecks`; a save with only `TrayStatus` (older clients) still works.

### Consequences
- A database schema change (one column on feeding sessions): regenerate the migration.

## Decision DEC-183: Needs attention actions reviewed; each leads to the step that clears it

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: DEC-96, DEC-125, DEC-140, DEC-171, DEC-177.

### Context
The owner asked for the actions in Needs attention to be reviewed for correctness and conflicts, and for a guide to every scenario. `docs/needs-attention-guide.md` is that guide: for each item, when it appears, who sees it, what each button does, and what clears it.

### Decision
- **Missing entries** open the pond's Daily record on the first missing day (which records feedings and water quality); the feeding sheet is the second button. The feeding sheet alone could not clear a missing water-quality reading.
- **Water-quality alerts**: Record action, then Record new reading; once the action is recorded, Record new reading leads, as only a reading back in range closes the alert. The text says which step is next.
- **Stock** names each kind as itself (Low stock, Below zero, Count again) with what to do; a lot flagged for recount no longer reads "Low stock".
- **The bell's number** is the Act today count, or the unread messages when Act today is empty; it no longer adds an alert and its message together.
- **Add document** and **Renew document** open the Documents page with that form open (`?add=<document type>`, `?renew=<document id>`).
- **Ready to harvest** adds Record harvest; **High mortality** adds Record water quality; both explain when they leave the list (a Final harvest or 7 days; 7 days).
- Unchanged rules: items leave by themselves when the records show them dealt with; there is no dismiss.

### Consequences
- Every button leads to a step that clears its item, and every item says how it clears.

## Decision DEC-184: A feeding tray records the percent of feed left

Status: Accepted 2026-12-03
Date: 2026-12-03
Related: C-04, DEC-182.

### Context
The tray check was a list: Not checked, Cleared, Consumed, Leftover. The owner asked what separates Cleared from Consumed (nothing: the app defined no difference and no report used one) and suggested recording only how much was left. A tray check answers one question, how much of the feed in the tray is left, which also guides the next feeding's amount.

### Decision
- Each tray is a number box, "Tray 1 [ 15 ] % left": **0** is cleared (all eaten), **1 to 100** is the percent left, and an **empty box** is not checked. Not checked stays possible because a tray is not always lifted (no time, bad weather), and an entry typed later from a paper sheet may have no tray result.
- A saved feeding reads "Tray cleared" or "Trays: cleared, 15% left, not checked".
- The feeding's one reading for reports (`TrayStatus`) is **Feed left** when any tray had feed left, **Cleared** when every checked tray was empty, **Not checked** when none was. Older entries marked Consumed read as Cleared.
- Server: `FeedingSession.TrayLeftoverPct` (each tray's percent, comma separated, blank for not checked) replaces DEC-182's `TrayChecks`; `Feeding.Save` takes `TrayLeftovers` (0 to 100 or null each, up to ten); a save with only `TrayStatus` still works.

### Consequences
- A database schema change (the tray column is replaced): regenerate the migration.

## Decision DEC-185: Fry orders stay as Ordered, show as expected, and record time on the road

Status: Accepted 2026-12-04
Date: 2026-12-04
Related: DEC-128, DEC-131, DEC-180, DEC-183.

### Context
Hatcheries tell the farm when and where fry will be delivered. The owner asked whether that needs its own record beyond Ordered, and noted that knowing how long the fry were on the road matters, as a long trip stresses them. The packing time and transport mode were stored, but no screen asked for them. The owner also asked why High mortality offered Record water quality.

### Decision
- **No new status.** An order (Ordered) with its expected date already is "the hatchery said they are coming". The Overview shows it.
- **Fry expected** on the Overview (anyone with fry deliveries): orders due in the next 14 days and overdue ones, soonest first, saying Arriving today, tomorrow or a date, with the hatchery, PL ordered, PL age and the ponds planned, and Receive fry. Hidden when there are none.
- **Overdue orders** are a Needs attention item: received, rejected, re-dated or cancelled clears it.
- **Receive fry** asks for **Packed at the hatchery** and **How the fry came**, and shows the **time on the road** as the times are typed. 12 hours or more is pointed out in gold with its sign ("A long trip. Check the fry closely at stocking."). The delivery page then shows the trip (time, transport, packed and arrived).
- **High mortality's** second button follows the recorded cause: **Record treatment** (an application) for a disease; **Record water quality** otherwise, as water (low oxygen, high ammonia) is the usual cause of deaths in numbers.
- Server: `FryDeliveryAppService.GetExpectedAsync`; the Overview's `ExpectedDeliveries`; `HighMortalityDto.Cause`.
- A card title with actions beside it pushes them to the right again (a later margin reset had undone it on every card).

### Consequences
- No database change.

## Decision DEC-186: Fry are received with the hatchery's receipt number, not a batch number

Status: Accepted 2026-12-04
Date: 2026-12-04
Related: DEC-128, DEC-131, DEC-185.

### Context
The owner reported that hatcheries do not give a batch number with a fry delivery. What comes with the fry is the hatchery's delivery receipt, which has a number.

### Decision
- The field is **Receipt number** wherever fry are received (Receive fry, Record fry received, the delivery's edit form), with the help text "The receipt number on the hatchery's delivery receipt is recorded when the fry arrive."
- It stays required on arrival and unique per hatchery: "Receipt number 'DR-1187' is already recorded for this hatchery. Check the number on the receipt."
- Shown as **Fry receipt number** on the cycle and the trace report, "receipt" in Reports, and **Fry receipt no.** in the CSV exports (was "Hatchery lot"). Search boxes say "receipt number".
- The column and API property keep the name `HatcheryBatchNumber`, so no database or API change.

### Consequences
- No database change. Sample receipts are DR-004521 and DR-1187.

## Decision DEC-187: Date limits follow what can happen on a farm

Status: Accepted 2026-12-04
Date: 2026-12-04
Related: DEC-128, DEC-180, DEC-185.

### Context
The owner asked for every date field's limits to be reviewed against real life. Most limits were right, but some forms let through dates that cannot happen, some had a limit on the form and none on the server (or the other way round), and filter ranges let the end come before the start.

### Decision
Each date keeps or gains a limit that matches the farm's day, on the form (the date picker greys out what is not possible) and on the server (with a message that says what to check):

| Date | Earliest | Latest |
|---|---|---|
| Log entry's time, harvest time | the batch's stocking day (form now; server already) | now |
| Feeding date | stocking day | today (both already) |
| Sale date | the harvest date (server) | today (server now too) |
| Payment date | the sale date | today (server now too) |
| Due date | the sale date | 180 days after the sale (new; later is usually a mistyped year) |
| Stock received | — | today (server now too) |
| Stock expiry | the day received (new) | — |
| Stock adjustment | the day received (new) | today (server now too) |
| Fry order's expected date | today, for a new order or a changed date; an overdue order may keep its date (new) | 60 days ahead (form now; server already) |
| Fry arrived | — | now |
| Fry packed | 72 hours before arrival (new: fry travel hours, not days) | arrival |
| Hatchery accreditation renewal's expiry | today (form) | — |
| Every From–To filter | To cannot be before From, and From not after To (Sales, Harvests, Logbooks, Reports, Inventory use, Activity, Security logs) | |

- A new order with a past expected date is refused: "The expected date has passed. If the fry already came, record them as received; otherwise enter the new expected date."
- Left open on purpose: no earliest date for arrivals, receipts and documents, as records are typed in late from paper and older papers are recorded when the farm starts using the system. A document may be recorded already expired, so it shows as needing renewal.

### Consequences
- No database change. Server messages added in SaleAppService, InventoryAppService and FryDeliveryAppService; tests that ordered fry for a fixed past date now order a week ahead.

## Decision DEC-188: A possible mistake stays on the entry until it is answered

Status: Accepted 2026-12-04
Date: 2026-12-04
Related: DEC-49, DEC-96, DEC-171, DEC-183.

### Context
Saving an entry runs checks (an ABW drop, a feed amount far above the batch's average, weights or prices that do not agree). Each showed once as "Saved with a warning" and then disappeared, so nobody followed up and nothing showed whether the number was a typo or real. The owner asked how such anomalies should be resolved.

### Decision
- **A flag on the entry.** A check that points at a possible mistake is kept as an `EntryFlag` on the entry: Growth (ABW drop, survival rising), MortalityCount (more dead than the shrimp left), Feeding (amount above the batch's average), DeadAtHarvest, BuyerWeight, Price and CrateTally. Reminders (stock, withdrawal, lot code) and alerts with their own Needs attention item (water quality, high mortality over 1%) are not flags.
- **Three answers, the same everywhere**, in a **Check this entry** box on the entry (log entry, harvest, sale, and the feeding's tile on the feeding sheet):
  - **Correct it** goes to the entry's form (or opens the sale's or feeding's editor). Saving runs the checks again; a check that no longer fires is marked Corrected.
  - **It's right** asks why (required, up to 300 characters) and keeps the entry as it is. Only the person who saved the entry, or someone who can edit any entry (the Owner), may say so.
  - **Void it** opens the entry's own void, with its reason; voiding closes its flags.
- **Answers stay.** "Checks on this entry" lists each answer with who and when, for audits. A check already confirmed is not raised again by a later save with the same result.
- **Where flags show.** Needs attention has a fourth group, **Check entries** (one row per entry, with Check entry). Logbooks rows and the Daily record carry a **Check** badge. The after-save warning says the check stays on the entry.
- Only saves from now on create flags; older entries are not checked again.
- Server: `EntryFlag` (table `FpmsEntryFlags`), `EntryFlags.SyncAsync`/`CloseAsync` called from Log, Feeding, Harvest and Sale saves and voids, `EntryFlagAppService.GetOpen`, `GetForRecord`, `Confirm`. The mortality warning for more dead than left is now kind `MortalityCount`.

### Consequences
- A database schema change (new table `FpmsEntryFlags`): regenerate the migration.

## Decision DEC-189: Inventory is Feed Stocks and Pond Stocks; Pond application

Status: Accepted 2026-12-04
Date: 2026-12-04
Supersedes: the five categories of DEC-159. Related: DEC-57, DEC-163, DEC-179.

### Context
The five categories from PNS/BAFS 84:2010 (feed, supplement, additive or probiotic, chemical, medicine) asked staff to classify each product the way a feed standard does, which is not how a farm thinks about its storeroom. The owner proposed two stocks named by where the product goes: **Feed Stocks** (to the shrimp) and **Pond Stocks** (into the pond). Any finer grouping is left to the farm, through the item-type presets.

### Decision
- **Two categories.** Feed Stocks are used through the feeding sheet and count as feed in cost, FCR and feed reports. Pond Stocks are everything applied to the pond or water: lime, probiotics, disinfectants, minerals, supplements and medicines. They are used through the application log, now called **Pond application**. Feed and pond costs stay separate in reports.
- **No fixed groups below them.** Each item may have a **type** from the farm's presets under Farm › Settings › Item types (DEC-179). Feed Stocks start with starter, grower and finisher; Pond Stocks start empty, with examples (lime, probiotic, disinfectant, mineral, medicine). The farm adds and removes its own.
- The Pond application's product picker groups the lots by type (A to Z, untyped last), and the Inventory tabs are Feed Stocks and Pond Stocks.
- **Withdrawal period** is offered on every Pond Stock item (for medicines and treatments; blank when none) and pre-fills the application, as before. A Feed Stock has none: feeding does not track withdrawal.
- **Default pack:** sack for a Feed Stock, pack for a Pond Stock; any item can set its own unit and pack (DEC-163).
- Server: `InventoryCategory` is `Feed = 1, PondStock = 2`. Item types saved under the old values 3 to 5 read as Pond Stock types. `LotOptionDto.ItemType` is added. The log type keeps its internal name; its label is Pond application.

### Consequences
- No schema change. Existing rows with categories 3 to 5 must become 2. Reseed the sample data, or run: `UPDATE FpmsInventoryItems SET Category = 2 WHERE Category IN (3, 4, 5);`.

## Decision DEC-190: No size grading left on prints, forms, exports or sample data

Status: Accepted 2026-12-04
Date: 2026-12-04
Supersedes: the printed-sheet consequence of DEC-160. Related: DEC-82, DEC-86, DEC-100, DEC-158.

### Context
DEC-160 took size grading out of the interface but left it in places: the dispatch receipt had a **Size** column (showing "Ungraded / mixed"), the customer's tally sheet a **Size grade** column, the harvest tally sheet a **Grade** column and a kilograms-per-grade table, the harvest report and trace report a grades column, and the harvest form still offered **Grade each crate** and a **Size grading** panel on some harvests. The sample data graded two harvests (60/70 and 50/60, 100/120 and 90/100), so those receipts showed grades. Sale messages read "Grade Ungraded / mixed: …".

### Decision
- **Prints.** The dispatch receipt, the customer's tally sheet and the harvest tally sheet list kilos, price and amount with no size or grade column, and no per-grade table. The crate grid no longer carries grade labels.
- **Reports and exports.** The harvest report and the trace report have no grades column. The harvests CSV drops "Graded kg"; the batch harvest CSV drops "Sizes".
- **Forms.** The harvest form has no grade controls: no Grade each crate, no grade column or bulk grade, no Size grading panel. It sends no grade lines; the server keeps the harvest as its one ungraded line (DEC-100). A harvest graded before DEC-160 sends its saved lines and crate grades back unchanged, so its sales stay linked. The sale form says "left to sell from this harvest", "Add line" and "choose a harvest".
- **Messages.** Sale errors and warnings no longer start with "Grade …"; a sale sells from one harvest (DEC-158), so the message needs no line name. "Add at least one sale line", "Each harvest can appear only once on a sale".
- **Sample data.** No sample harvest is graded. Split harvests are one ungraded line sold to two customers, with crates put on each customer's receipt by crate number.

### Consequences
- Internally a sale line still points at the harvest's single grade line (`HarvestGradeLineId`), and the `SizeGrade` table keeps the "Ungraded / mixed" row. Removing them needs a schema change and is left for a later decision.
- Reseed to see the ungraded sample harvests. Supersedes DEC-160's note that printed sheets keep a size column.

## Decision DEC-191: Size grading removed from the data model; a sale line sells from a harvest

Status: Accepted 2026-12-04
Date: 2026-12-04
Supersedes: DEC-100's single ungraded line, DEC-82's graded crates and the internal model left by DEC-190. Related: DEC-67, DEC-140, DEC-158, DEC-160.

### Context
After DEC-190 no screen, print or report showed a size grade, but the data still did: every harvest kept one "Ungraded / mixed" grade line, sale lines pointed at that line (`HarvestGradeLineId`), crates could carry a `SizeGradeId`, each farm was seeded with size grades, and the session reported `UsesSizeGrading`. The farm does not grade by size, so this was code with no purpose, and it made the kg left to sell a two-step sum (grade balance and harvest balance).

### Decision
- **Removed:** the `SizeGrade` and `HarvestGradeLine` entities and tables, `HarvestCrate.SizeGradeId`, `Harvest.GradeLines`, `Harvest.GetGradeOptions`, the grade fields on harvest, sale, report and trace DTOs (`GradeLines`, `GradedKg`, `UngradedRemainderKg`, `SizeLabel`, `SizeDistribution`, `Grades`), `UsesSizeGrading` and the size grade seed.
- **A sale line sells from a harvest:** `SaleLine.HarvestId` (required, restrict on delete, indexed). The kg left in a harvest is its total less its not-sold entries and what other sales took. `GetSellableLines` returns one entry per harvest with `HarvestAvailableKg`.
- **Pieces** (DEC-140) are the final count when there is one, else kg × 1,000 ÷ ABW; with neither, none.
- The sale form, harvest form, harvests list and batch page read the harvest's kg left (`UnaccountedKg`) directly. "Sell this harvest" starts with one line holding all of it.

### Consequences
- Schema change: regenerate the migration and reseed. Existing sale lines must be mapped from their grade line's harvest before the grade line table is dropped (`UPDATE l SET HarvestId = g.HarvestId FROM FpmsSaleLines l JOIN FpmsHarvestGradeLines g ON g.Id = l.HarvestGradeLineId`), if a database with real sales is ever migrated.
- `RowLockTarget.HarvestGradeLine` (2) is gone; the other values keep their numbers.

## Decision DEC-192: Record harvest is crate-first; radio options sit on a control-high row

Status: Accepted 2026-12-04
Date: 2026-12-04
Supersedes: DEC-86's collapsed, optional crate tally on the harvest form. Related: DEC-80, DEC-107, DEC-181.

### Context
Harvests are weighed in containers (banyera, tubs), but the form asked for a total weight first and hid the crate tally in a closed "Crate tally (optional)" section with a separate "Add N crates" row. Radio options (Harvest type, Shrimp left, and the customer type, cycle outcome and quick-add type elsewhere) sat lower than the label beside them: each option label kept the label's bottom margin and the radio its top nudge, so the row was off-centre and not level with the inputs next to it.

### Decision
- **Weight panel.** The harvest form has a **Weight** section with **How it was weighed: By crate | Total weight only**. A new harvest starts **By crate**: choose the **Container**, the **Kg per crate** (its usual reading, with the crate when its empty weight is subtracted) and the **Number of crates**. The rows are made for you, one per crate at the usual kg; change the weight of any crate that differs. Raising the number adds rows; lowering it drops the last rows. Changing the container or the usual kg updates the rows still at the old values and leaves changed ones alone. The total and the crate count come from the rows.
- **Total weight only** shows the total weight and number of crates as before and saves no crate rows. A saved harvest opens in the mode it was saved in.
- **Order.** Batch, harvest type, customer and date first; then Weight; then **Size** (sample, ABW, estimated pieces); then what was not sold.
- **Phones.** When every crate uses the container chosen above, the per-crate container column is hidden under 576 px, so the kg box stays readable.
- **Radio row.** A radio group is a `.fpms-group-label` with an id, then a `.fpms-radio-row` (`role="radiogroup"`, `aria-labelledby`): one row as tall as a control, options at 14 px body weight, each radio centred on its label, wrapping as whole options. `.fpms-check-inline` inputs and labels lose the margins that pulled them off the line.

### Consequences
- Save stays disabled until there is a weight: a total, or at least one crate.
- No server change.

## Decision DEC-193: Harvest by container, sample weighed in kg, total weight tallied into containers

Status: Accepted 2026-12-04
Date: 2026-12-04
Supersedes: DEC-192's "By crate" wording and its separate total-only fields. Related: DEC-80, DEC-140, DEC-181.

### Context
Farms harvest into whatever containers they or the customer use (banyera, tubs, boxes), so "crate" was too narrow. Before a harvest the customer asks for a sample by weight, usually 5 kg; the farmer counts the shrimp in it to work out the ABW, so a sample in grams ("5002") did not match how it is done. A harvest weighed only as a total still went into containers, but the form left the farmer to work out how many. The Customer field's hint said the customer's price terms are filled in, which nothing does.

### Decision
- **By container.** The Weight section reads **By container | Total weight only**. The rows, buttons and hints say "container".
- **Container and kg per container in both modes.** By container, the third field is the number of containers, which makes the rows (DEC-192). Total weight only, it is the total weight.
- **Estimated tally.** With a total and a kg per container (less the container's empty weight when it has one), the form shows the full containers and one part-full container, such as "5 × 30.000 kg and 1 × 28.400 kg = 178.400 kg in 6 containers". The number of containers is filled in from it until the farmer types their own; clearing it brings the estimate back. **Fill in each container** turns the estimate into container rows and switches to By container, to change any that weighed differently.
- **Sample in kg.** The harvest sample is entered as **Harvest sample weight (kg)** with **Shrimp counted in the sample (pcs)**; ABW = kg × 1,000 ÷ pieces, to 0.01 g. The server still stores grams (`AbwSampleWeightG`); the form converts. The tally sheet prints the sample in kg.
- **Customer hint removed.** Choosing a customer still picks their usual container and who weighed it, from their last harvest (DEC-181); no price terms are copied.

### Consequences
- No schema change. Total-only harvests save the total and the number of containers, not rows, unless Fill in each container was used.

## Decision DEC-194: The save review shows key figures, warnings first, and the form's sections; a bottom sheet on phones

Status: Accepted 2026-12-04
Date: 2026-12-04
Supersedes: DEC-116's 14-row cap and flat list. Related: DEC-116, DEC-192, DEC-193.

### Context
The review before saving listed every field of the form as one flat list, cut off after 14 rows with "And N more fields". On the harvest form that made it misleading and hard to check: each container row became two lines ("Type of container 1", "Kg of container 1"), the helper fields (container, kg per container) were listed as if they were data, and the figures that matter (total weight, sample, ABW) fell under "more fields". Radio groups laid out as a radio row (DEC-192) took the form's first label, so the harvest type read "Batch: Partial". Warnings sat inside rows, and on a phone the label column squeezed each label onto two lines.

### Decision
- **Key figures first.** A form can pass `[fpmsReviewFigures]`, a function the review calls on submit, for a strip of tiles at the top. The harvest form shows total weight, containers, ABW and estimated (or counted) pieces.
- **Warnings gathered.** Any warning the form showed beside a field is listed at the top under "Check this before saving", and the row keeps a warning icon.
- **The form's sections.** Rows are grouped under the title of the panel they are in, or the nearest `data-review-section`. Every row is shown; the dialog body scrolls and the buttons stay in view.
- **One line for a list.** An element with `data-review-row="Label"` and `data-review-text` is one row, and the fields inside it are not listed. The harvest's container rows read "5 × 30 kg and 1 × 28.4 kg in Banyera 30 kg". Helper fields are marked `data-review-skip`.
- **Radio labels.** A radio group takes its name from the radiogroup's `aria-labelledby` or `aria-label`, then the field's `.fpms-group-label`.
- **Changes.** An edit still lists only what changed; the old value is struck through before the new one.
- **Phones.** Under 576 px the review is a sheet from the bottom: label above value, the two buttons side by side at full width, a short slide-up that is off with reduced motion.

### Consequences
- Other forms keep working with no change; they gain sections and lose the 14-row cap. A form with long lists should sum them up with `data-review-row`.

## Decision DEC-195: An optional water test schedule, and harvest weights in kg or tonnes
Status: Accepted
Date: 2026-12-04
Supersedes: DEC-94 (the one "water quality is tested every day" switch)

### Context
DEC-94 gave the farm one switch: water quality is a daily record, or it is not. Farms do not test that way. Many take DO and pH twice a day, salinity once a day and ammonia once a week, and many others test whenever they can, with no routine at all. A single switch either nagged the second group every day or told the first group nothing about which test was still due.

Harvest weights were kg only. Larger farms and buyers talk about a harvest in tonnes, and typed 1250 for 1.25 t by converting in their heads.

### Decision
- **Water test schedule.** Farm settings has a "Water test reminders (optional)" section with one row per water parameter in use. Each is Not scheduled (the default), Twice a day, Every day, Every 2 or 3 days, Once a week or Every 2 weeks; the reference's suggested frequency is shown beside it, and "Use the PNS guide" fills them in from it. The schedule is stored on the farm as `WaterScheduleJson` (an empty list means nothing is due).
- **What is due.** Twice a day needs two readings of that parameter on the day ("DO (2nd reading)" when one was taken). Every N days needs one reading in the last N days, counted from stocking. A day's water status is missing when any scheduled test is due, entered when it is not and a reading was taken, and not shown when nothing is scheduled and nothing was entered. The daily status names the tests ("water quality (DO, salinity)"), and the daily record says "Scheduled tests still due: ...".
- **Readings off the schedule.** Always kept and always counted. A farm with no schedule records water whenever it likes and is never reminded.
- **Harvest weight unit.** Farm settings has "Harvest weights in" kg or tonnes (`HarvestWeightUnit`, also sent with the session). Harvest totals on the harvest, the harvests list and the batch's harvests follow it. On Record harvest, Total weight starts in the farm's unit and a kg/t button switches it for that harvest. Weights are always stored in kg; container weights, kg per container, sale kg and prices per kg stay in kg.

### Consequences
- Schema: `FarmSettings.WaterQualityDaily` is replaced by `WaterScheduleJson` (default `[]`) and `HarvestWeightUnit` (default kg). Regenerate the migration and reseed. Sample farms schedule DO, pH, temperature and salinity every 7 days; the test pilot farm schedules the PNS core parameters daily.
- Validation: unknown or repeated parameters, and frequencies other than twice a day or every 1 to 14 days, are refused with a message saying what to fix.

## Decision DEC-196: Water tests are scheduled as times a day or a week, weeks counted in DOC
Status: Accepted
Date: 2026-12-04
Supersedes: the fixed frequency list of DEC-195 (twice a day, every day, every 2 or 3 days, once a week, every 2 weeks)

### Context
DEC-195 offered a fixed list of frequencies. Farms asked to set their own: DO four times a day at night-time aeration checks, or ammonia three times a week. They count weeks by days of culture, not by calendar weeks.

### Decision
- Each scheduled parameter is a number of tests in a period: "[2] times [a day]", "[3] times [a week (DOC)]", or "every 2 weeks (DOC)". A day allows 1 to 8 tests; a longer period at most one a day, so up to 7 a week.
- Periods start on the stocking day (DOC 0, DEC-14) and follow the batch's weeks of culture (as in the daily record's week view): week 1 is DOC 0 to 6, week 2 is DOC 7 to 13, and so on. Readings taken on the stocking day, including pre-stocking water quality, count toward week 1.
- A day is missing a test when the tests still needed in its period, counting readings up to that day, are as many as the days left in the period including that day. A daily test is due every day; once a week is due on the week's last day if not yet done; three a week becomes due on DOC 5 of the week if none was taken. The reminder names the period: "ammonia (TAN) (2 more, week 2, DOC 7–13)", "DO (2nd reading)".
- Stored as `{ Code, Times, PeriodDays }` in `WaterScheduleJson`. "Use the PNS guide" reads "2× daily" as 2 a day and "Weekly" as 1 a week.

### Consequences
- `WaterScheduleJson` items change shape from `{ PerDay, EveryDays }` to `{ Times, PeriodDays }`. Items in the old shape are dropped when read, so reseed (or re-save the settings) after updating.
- A test taken on any day of the period counts toward it, so the farm chooses the days.

## Decision DEC-197: Optional tray-check reminders after every feeding
Status: Accepted
Date: 2026-12-04

### Context
The feeding tray check (DEC-182, DEC-184) is optional, so the farm can't tell a feeding where trays were not checked from one where checking was forgotten. The partner farm checks the trays after every feeding when it feeds by tray, and asked to be reminded of a missed check, as it is for a missed feeding. Farms that broadcast feed have no trays to check. FCR does not use the tray check: feed given is the kg taken from stock, and uneaten feed is part of that cost.

### Decision
- Farm settings has one switch under the feeding schedule, "Feeding trays are checked after every feeding" (`FarmSettings.TrayCheckEveryFeeding`, off by default). Off, tray checks stay optional. A per-feeding choice was tried first and dropped: farms that use trays check them every time.
- With it on, a feeding that was fed (not Not fed) and saved with no tray reading is a gap that day: the daily status lists "tray check (feeding 2)", the day counts as having a gap, the dashboard's missing-entries count includes it, and the daily record marks the feeding "No tray check". A feeding not logged at all is already a missing feeding and is not counted twice.
- The feeding sheet says "(expected at this feeding)" instead of "(optional)". A feeding logged beyond the schedule expects a check too.

### Consequences
- New column `TrayCheckEveryFeeding` (default off). Regenerate the migration.
- Tray leftover stays a guide to appetite. Analytics use it only where it was recorded and say how many feedings had a check.
- The batch calendar's days now also carry the water tests still due (DEC-195), which the batch page did not receive before.

## Decision DEC-198: Each batch keeps its own culture plan; Stock a batch is a page
Status: Accepted
Date: 2026-12-04
Amends: DEC-61 (the feeding schedule), DEC-195 to DEC-197 (water tests, tray checks), DEC-09 (the stocking stepper)

### Context
Target ABW, maximum DOC, farming system and pond area were already copied to a batch at stocking. The feeding times, tray checks and water test schedule were not: every batch read the current Farm settings for every day, past days included. Adding a fifth feeding on DOC 40 made every earlier day of every running batch show "feeding 5" as missing. The owner asked whether settings should be locked once culture starts. Locking them would stop a farm from adjusting its practice mid-cycle. The stocking stepper was also a dialog, cramped on phones for several ponds with water readings, and closed by one Escape.

### Decision
- **Farm settings are not locked.** They are the plan new batches start from, under "Culture plan for new batches".
- **Each batch keeps its own culture plan** (`BatchCulturePlan`): feeding times, tray checks after every feeding, water test schedule, with the day it applies from. It is saved at stocking from what the stepper shows, which starts from Farm settings.
- **The daily records judge each day by the plan in effect that day.** The feeding sheet shows each pond's own feeding times and tray check; stock movement times follow the batch's times.
- **Changing a batch's plan** (batch page, Culture plan tab, Farm Owner) applies from today or a later day, never an earlier one, with an optional reason. A change already set for a later day is replaced. The tab shows the plan today, any upcoming change, and the plan history with who changed it and why.
- **Changing Farm settings** leaves batches in culture as they are. When the plan changes and batches are in culture, the owner can tick "Also use this plan for the N batches in culture, from tomorrow". Batches stocked before this decision, which have no plan of their own, are given the plan they followed so far from their stocking day before the settings change, so their past days are not rewritten either.
- **Stock a batch is a page** with five steps: Fry delivery, Ponds, Pond details (stocking time, people, pre-stocking water), Culture plan, Review. The step is in the address, so Back moves between steps, and the Back / Next bar stays in view (above the tab bar on phones). The Culture plan step holds the harvest targets and the plan, one for all ponds or one per pond, each marked "Farm settings" or "Changed for this batch", with "Use Farm settings again". The review lists each pond's plan.

### Consequences
- New table `FpmsBatchCulturePlans` (unique per batch and effective day among rows not deleted). Regenerate the migration. Seeded batches have no plan and follow Farm settings until settings change or their plan is changed.
- The stepper no longer opens as a dialog over the batch list or cycle page; those buttons open the page.
- The "expression changed after it was checked" errors seen in the development build at the time were fixed in the API service (see the changelog): pages are marked for check when a request starts and when it settles, before the render the request count schedules.

## Decision DEC-199: Reports as tabs; margin over input costs; Traceability from any link, with a recall list
Status: Accepted
Date: 2026-12-04
Amends: DEC-154 (three reports), DEC-167 (Finance), DEC-84 and DEC-168 (lot trace)

### Context
- **Reports navigation.** Reports switched between Finance, Traceability and Cycle summary with a row of chips, and Finance had a second row of chips. The chosen report was not kept in the address.
- **Other farm costs.** Finance subtracted only fry, feed and other stock used, and called the result "Gross margin". Electricity, fuel, wages, lease and permits are real costs. But the partner farm has one electricity meter for the whole farm and records none of these per pond. A split by pond area × days was discussed and set aside: it is an estimate, not a record, and it is outside what traceability (PNS/BAFS 338:2022) needs.
- **Traceability.** It started only from a harvest lot code. A recall usually starts upstream: a feed lot, a treatment lot or a fry delivery turns out to be bad, and the farm must find every harvest and customer that received it.

### Decision
- **Reports are tabs**, using the shared `fpms-tab` style: Cycle report (formerly Cycle summary, opens first), Finance, Traceability. The tab is in the address (`?report=cycle|finance|sales|trace`).
- **Finance shows "Margin over input costs"** (revenue minus fry, feed and other stock used), under "Input costs". It is labelled as not profit: "Electricity, fuel, wages, lease and other farm expenses are not recorded here."
- **Other farm expenses are out of the capstone's scope.** Listed as future work: expenses with electricity bills (provider, account and bill number, billing period, kWh, amount, OR number), split by pond area × days in culture, later by sub-meter.
- **Traceability starts from any link.** One search box finds:
  - harvest lot codes;
  - dispatch receipts (the lots on that dispatch);
  - feed and treatment lot numbers;
  - fry deliveries (hatchery receipt, SFSC or PL health certificate number);
  - ponds and batches.

  One match, or one lot, opens straight away; otherwise the matches are listed by kind.
- **A recall list** from a feed or treatment lot, or a fry delivery (`Trace.GetRecall`):
  - the batches that received it, and how much and when;
  - the harvest lots that can contain it: harvested on or after the first day it was fed or applied, or, for fry, every harvest of the ponds stocked from it;
  - every customer with contact, dispatch receipt, date, lot and kg;
  - kg harvested, dispatched, not sold and unaccounted.

  It prints, and exports as CSV through the report export (`Recall`), since it holds customer contact details.
- **A lot's trace reads as a chain:** 1 fry source, 2 pond batch, 3 feed and treatments up to the harvest (each lot links to its recall list), 4 harvest and where it went, ending with the kg balance (harvested = sold + not sold + unaccounted).
- **A completeness check heads each lot.** Problems come first, each with an icon and words, never colour alone:
  - SFSC and PL health certificate numbers;
  - lot numbers on all feed;
  - treatment withdrawal over at harvest;
  - no water reading out of range in the 7 days before harvest (new on the lot trace);
  - harvest quality checks recorded (new);
  - a receipt number on every dispatch;
  - every kg accounted for.

### Consequences
- No new tables. `Trace.Search` and `Trace.GetRecall` are read-only. The lot trace gains `WaterOutOfRangeBeforeHarvest` and each harvest gains `QualityChecked`.
- The "Gross margin" wording is gone from the app; the cycle report keeps "Margin over feed, chemicals and PL".

## Decision DEC-200: Cycle report with charts, Compare cycles, and a sample history
Status: Accepted
Date: 2026-12-04
Amends: DEC-168 (cycle summary), DEC-199 (report tabs)

### Context
The cycle summary listed each pond's results and the compliance record, and the full cycle report printed tables. Nothing compared a cycle with the farm's other cycles, showed growth or feed over time, or measured record keeping against the culture plan (DEC-198). The sample farm had one finished cycle, too little for comparisons to mean anything. The layout was agreed from a mockup before it was built.

### Decision
- **Cycle report**, one cycle from stocking to the last sale, in this order:
  1. a summary compared with the farm's usual results;
  2. ponds compared;
  3. growth and feed: ABW by day of culture against the farm's usual curve, feed per day and tray leftover by week;
  4. water: share within range per parameter, morning against afternoon for DO and pH;
  5. health and losses: dead by cause, high-mortality events, treatments;
  6. record keeping against each pond's culture plan;
  7. harvest and sales per pond;
  8. finance for the cycle;
  9. the compliance record.

  The full cycle report stays for printing and CSV.
- **"Farm usual"** is the median over the farm's earlier closed pond batches outside the cycle. A median, so one unusual cycle does not pull it. Differences over 2% are written "Better than the usual" or "Worse than the usual", with an arrow, never by colour alone.
- **Compare cycles** is a new tab after Cycle report:
  - one row per cycle, oldest first, with the median of the finished cycles;
  - growth by day of culture for every cycle;
  - FCR and survival, and price against input cost per kg, for finished cycles.

  A cycle in culture shows its figures to date (FCR to date, estimated survival, latest ABW). It is left out of the median, the margin %, the cost per kg and those two charts: it carries all its costs but only part of its sales, and a partial harvest's survival and FCR count only the shrimp taken out.
- **Charts** use Chart.js (bundled through npm, as the farm network has no Internet) in a shared `fpms-chart` component.
  - Colours come from the design tokens.
  - Each chart has a caption, a one-sentence summary, and "Show as table" with the same figures.
  - Motion is 160 ms, or none with reduced motion.
- **Server.** `CycleAnalyticsAppService` (read-only) serves `GetCycleAnalytics` and `GetCycleComparison`. Money comes from the Finance report's calculation, so the reports always agree.
- **Sample data.** Four earlier cycles on the same three ponds: Feb and Sep 2024, Feb and Sep 2025, from three hatcheries.
  - Results vary by season, pond and hatchery, with the wet seasons weaker: survival 70–86%, FCR 1.15–1.7.
  - Logged daily:
    - four feedings, with tray checks from 2025;
    - DO and pH at dawn and mid-afternoon;
    - temperature daily, salinity and ammonia weekly;
    - growth samples every 10 days;
    - losses by cause, a treatment in the wet seasons;
    - a partial and a total harvest, paid sales.
  - A few missed entries, a fixed random seed, and readings out of range closed with their batch.
- **Documentation.** `docs/reports.md` explains every report and calculation.

### Consequences
- No new tables.
- The ponds are dated from Nov 2023 in the sample.
- The sample-data tests count the new cycles: 19 batches, 29 harvests, 54 sales.
- Running a reseed takes longer, as the sample now holds about 15 finished pond batches of daily records.

## Decision DEC-201: Pond preparation uses pond stock, charged to the batch stocked from the round
Status: Accepted
Date: 2026-12-04
Amends: DEC-09 (pond-level preparation), DEC-32 (free-text preparation entries), DEC-167 and DEC-199 (Finance), DEC-200 (Cycle report)

### Context
Preparation entries were free text. Lime, chlorine, fertilizer and probiotic used before stocking were written in a sentence, never taken out of stock and never costed. A batch is already linked to the preparation round it was stocked from, but Finance, the Cycle report and the trace counted only stock used with a batch. So cost per kg was too low, stock on hand was too high, and a recall from a lime or chlorine lot missed the ponds it went into. The owner chose to record these as stock use on the preparation, show them as their own cost line, and allow corrections after stocking with a reason and history.

### Decision
- **Two kinds of preparation entry.**
  - **Work done:** drying, tilling, filling. Free text, as before.
  - **Pond stock applied:**
    - a purpose (liming, disinfection, fertilization, probiotic, other);
    - one or more Pond Stocks lots with quantities;
    - an optional note.
  - Feed lots are refused.
  - Shortfall, low stock and expired lots warn but never block, as for pond applications (AC-12).
- **Stock use.**
  - Each line is a usage movement linked to the entry (`StockMovement.PreparationEntryId`), at the lot's cost.
  - A movement has at most one source: a log, a feeding session or a preparation entry.
- **Charged to the batch at stocking.**
  - When a pond is stocked from a round, every movement of the round's entries gets the new batch's id.
  - The batch's cost, stock used, trace and recall then include them with no copying.
  - Stock used in a round that no batch is stocked from stays on no batch. Finance shows it under the cycles:
    - "in ponds waiting to be stocked";
    - "in abandoned preparations", which stays out of every cycle.
- **Own cost line.**
  - Finance and the Cycle report show **Pond preparation** next to fry, feed and other stock during culture.
  - Input costs, cost per kg and margin include it.
  - Compare cycles follows, as it uses the Finance figures.
- **Corrections.**
  - While the round is being worked on: as before. Reopen first if the pond is marked Prepared.
  - After stocking, until the batch closes:
    - only someone who can manage ponds;
    - with a reason;
    - dated before stocking.
  - An abandoned round or a closed batch's preparation cannot change.
  - A changed or removed application reverses its stock movements and records new ones.
  - The pond history keeps the reason, the old entry and the batch code.
  - Preparation entries are in the activity log's data-change history.
  - A stocked round keeps at least one entry.
- **Trace.**
  - The trace sheet has a Pond preparation table: date, days before stocking, product, lot, supplier, purpose and quantity.
  - A recall from a lot used in preparation lists the batch as "applied in pond preparation", with every harvest of the batch.
  - Uses reversed by a correction are left out of the recall.
- **Lot ledger.** A preparation use reads "Pond preparation, {pond code}".
- **Sample data.**
  - Agricultural lime (about 1.5 t a hectare) on earthen ponds; calcium hypochlorite (30 ppm in 1.3 m) on concrete and lined ponds; probiotic after filling.
  - Bought before each preparation, in every cycle.
  - The ponds waiting to be stocked hold preparation stock on no batch.

### Consequences
- **Database:**
  - a nullable `PreparationEntryId` on `FpmsStockMovements`, with a foreign key and index; the one-source check constraint is widened;
  - `Kind` and `Purpose` on `FpmsPondPreparationEntries`.

  Regenerate the migration and reseed.
- **API:**
  - `AddPreparationEntry` and `EditPreparationEntry` take `Kind`, `Purpose` and `Usages`, and return the entry id with stock warnings;
  - `EditPreparationEntry` takes a `Reason`;
  - rounds return `StockCost`, `CanEditEntries` and `EditNeedsReason`.
- `BatchId` on a preparation movement is set at stocking, never by hand. A future "undo stocking" would have to clear it.
- Lime spread over several ponds in one day is one entry per pond for now.

## Decision DEC-202: Fry cost is the amount on the hatchery's receipt
Status: Accepted
Date: 2026-12-04
Supersedes: DEC-164 (PL cost worked out from a price per PL)
Amends: DEC-186 (receipt number kept the old field name)

### Context
DEC-164 let the farmer type a price per PL or per 1,000 PL, and worked out the fry cost from the PL ordered or counted. The owner pointed out that the cost is what the hatchery's receipt says, not a price times a count. DEC-186 had also kept the old internal name, `HatcheryBatchNumber`, for the receipt number, although hatcheries give no batch number.

### Decision
- **Fry cost.**
  - One field, **Amount on the receipt (₱)**, typed as the receipt reads.
  - No price per PL and no "per 1,000 PL" choice.
  - What the amount comes to per PL counted is shown under the field and on the delivery as a guide only.
- **When it is entered.**
  - In **Receive fry**, next to the receipt number, since the receipt comes with the fry.
  - In the delivery's edit form after arrival.
  - An order has no cost field.
- **Receipt photo.**
  - The delivery's Documents section takes a photo or PDF of the receipt (kind "Invoice or receipt", DEC-162).
  - It is optional and does not block anything; the documents prompt mentions the receipt first.
  - The amount and number are typed, so reports never depend on the photo.
- **Batches' share.** Unchanged: each pond batch's fry cost is the receipt amount shared by PL stocked.
- **Rename.**
  - The receipt number is `FryReceiptNo` everywhere: entity, column, API and client.
  - It replaces `HatcheryBatchNumber`, the reports' `HatcheryLotNumber` and the batch's `FryDeliveryBatchNumber`.
  - `MaxBatchNumberLength` is now `MaxReceiptNoLength`.

### Consequences
- **Database:** the column `FpmsFryDeliveries.HatcheryBatchNumber` becomes `FryReceiptNo`, with the same length and unique index. Regenerate the migration and reseed.
- **API:** `ReceiveFryInput` takes `CostPhp`; any client or export reading the old property names must use `fryReceiptNo`.
- **Fry cost per PL:** older deliveries keep their stored total. Only the way it is entered changes.

## Decision DEC-203: A Preparation tab on the pond page
Status: Accepted
Date: 2026-12-04
Amends: DEC-201 (preparation entries on the pond page)

### Context
With applications added (DEC-201), the Preparation panel on the pond's Overview had grown into one long column:
- the round's line of text;
- every entry with its links;
- the full form, with the Mark prepared, Reopen and Abandon buttons stacked under it;
- a fold for earlier rounds.

It was hard to see where the round stood, what had been done and what belonged to earlier batches. The owner asked for a clearer, better ordered layout.

### Decision
- **Its own tab.** The pond page has **Preparation** after Overview. Overview keeps a short summary: status, start date, entries, pond stock cost and the latest entry, with "Open preparation" (or "Start preparation").
- **Current preparation.**
  - The panel head holds the title, status badge (In progress, or Prepared · ready to stock) and the round's actions: Mark prepared, Reopen, Abandon.
  - Four figures under it:
    - Started, with days ago;
    - Status;
    - Entries, as work and stock applied;
    - Pond stock used.
  - A reason asked for by Reopen, Abandon or Remove, and any stock warnings, show right under the figures.
- **What was done and Add an entry side by side** at 1025 px and wider; stacked below that, the list first.
  - Each entry shows:
    - the date and time;
    - an icon for the kind: tools for work done, flask for pond stock applied;
    - what was done, or the purpose with each lot and quantity, and the entry's cost on the right;
    - the note;
    - the kind and who recorded it, with Edit and Remove on the same line.
  - Kind and recorder are written out, not shown by the icon alone.
  - Work done and Pond stock applied are two choice tiles with a line on what each covers.
- **Earlier preparations.** A table of started date, the batch that used it (linked, with its stocking date) or "No batch (abandoned)", entries and pond stock cost. "Show entries" opens a round's entries in the same list, with Edit and Remove while its batch is open.
- **Pond list.** A pond under preparation or prepared links to "Open preparation", which opens this tab.
- **Styles.** `fpms-prep-*` classes in `pages/_shared.less`, built from the design tokens.

### Consequences
- No server change. The tab is in the page address (`?tab=preparation`), so a link can open it directly.
- Pond history still records every preparation change with its reason (DEC-201).

## Decision DEC-204: No packing time or transport on fry deliveries; free preparation entries
Status: Accepted
Date: 2026-12-04
Supersedes: DEC-185 (time on the road), DEC-128 (transport mode and time packed on the delivery)
Amends: DEC-92 (common preparation steps), DEC-203

### Context
The owner asked to remove "Packed at the hatchery" and "How the fry came" from Receive fry, and from the system entirely. For pond preparation, the owner wants farmers to describe the work in their own words, without suggested step buttons or example words on the entry types.

### Decision
- **Fry deliveries.**
  - No time packed and no transport mode, so no time on the road and no long-trip notice.
  - Removed from:
    - Receive fry, the delivery form and the delivery page;
    - the API and the batch and trace data;
    - the sample data.
  - The `TransportMode` enum is removed.
- **Pond preparation entries.**
  - The common-step buttons (Draining, Black soil removal and the rest) are removed.
  - The two entry types are just **Work done** and **Pond stock applied**, without example words.
  - What was done is free text with no placeholder.
  - A short hint under it still points to Pond stock applied when stock went into the pond, so its cost is recorded.

### Consequences
- **Database:** `FpmsFryDeliveries` loses `TransportMode` and `TimePackedUtc`. Regenerate the migration and reseed.
- **Tests:** the DEC-128 test of transport on the delivery is removed.

## Decision DEC-205: Preparation applications are described by the farm's own item types
Status: Accepted
Date: 2026-12-04
Amends: DEC-201

### Context
A preparation application asked for a purpose from a fixed list: liming, disinfection, fertilization, probiotic or other. Everything else on the entry comes from the farm's own setup: the Pond Stocks items, their types (DEC-189), lots, units and costs. The purpose mostly repeated the item's type and was the one part not tailored to the farm. The owner agreed to drop it.

### Decision
- **No purpose.** An application has no purpose field, and the fixed list is removed.
- **Item types instead.**
  - The entry heading is the type of each item applied, from the farm's presets, for example "Lime" or "Disinfectant, Probiotic".
  - It reads "Pond stock applied" when the items have no type.
- **Trace sheet.** The Pond preparation table shows a Type column, from the item, in place of Purpose.
- **Pond history.** An application reads "Applied: {item} lot {lot} {quantity}", with the note.
- **Why it was applied.** When one product is used for different reasons, the entry's free-text note says why.

### Consequences
- **Database:** `FpmsPondPreparationEntries` loses `Purpose`. Regenerate the migration and reseed.
- **API:** the entry inputs and outputs have no `Purpose`; usages and trace rows carry `ItemType`.

## Decision DEC-206: Extra feedings beyond the day's plan
Status: Accepted
Date: 2026-12-04
Amends: DEC-61 (feedings a day), DEC-198 (per-batch culture plan)

### Context
The server already took up to eight feedings a day for a batch, but the feeding sheet showed only the feedings of the day's culture plan. Farmers sometimes feed once more than planned, for example when the trays come back clean early or after a heavy molt, and had no way to record it.

### Decision
- **Add an extra feeding.**
  - A button under each pond's feedings on the feeding sheet opens the next feeding number, up to eight a day, for a batch still in the pond.
  - It is tagged **Extra** and recorded like any feeding: fed or not fed, feed lots, tray checks and a note.
  - Unticking it before saving removes it.
- **Time fed is required** for a fed extra feeding: the plan has no time for it. The sheet says so, and the server refuses it without one.
- **Never missing.**
  - An extra feeding adds to the day's records and feed totals, but is never expected.
  - The plan's feedings are still expected as before.
  - A number left empty between extra feedings (5 and 7 saved, no 6) is "not required", not missing, on the calendar and the batch's Daily record.
- **The sheet's count** reads "3 of 4 entered · 1 extra", counting the plan's feedings and the extras apart.
- **Future, not built.** "How feed is given" in the culture plan, and the tray appetite view, are on the roadmap under Later.

### Consequences
- No database change.
- An old feeding beyond the plan saved without a time can still be read, but a correction asks for the time.

## Decision DEC-207: Setup names: tidy, unique, and restore instead of adding again
Status: Accepted
Date: 2026-12-04

### Context
The owner asked whether the setup lists refuse duplicates. A review found that they do, with three gaps:
- customer and hatchery names were checked only when saving, with no database rule behind the check;
- an item type typed twice in a category was merged without a word;
- "Agricultural  lime" (two spaces) and "Agricultural lime" counted as different names.

The owner also asked that a name removed from a list cannot simply be added again.

### Decision
- **Tidy names.**
  - Applies to:
    - prefix, hatchery, customer, crate, price table and document category and preset names;
    - an item's brand and product;
    - item types.
  - They are saved with spaces at the ends removed and runs of spaces inside made one.
  - Letter case is not compared (the database compares without it).
- **Removed names stay taken.**
  - A setup item removed from its list (customers, items, crates, prefixes, document categories and presets) keeps its name.
  - Adding it again says "'…' was removed earlier. Restore it from the Removed list instead of adding it again."
  - Its history and links stay with the one record.
  - An archived document's reference number can still be used again, for a renewal under the same number.
- **Item types.** A type entered twice in one category is refused ("'Lime' is in the Pond Stocks types twice. Remove one of them."). The same name in Feed and in Pond Stocks is two types.
- **Database rules** make customer and hatchery names unique in a farm, as the other lists already were.
- **Same type, different products.**
  - An item type only groups items (DEC-189), so any number of products and brands can share one type.
  - Items are told apart by brand and product: the same product from two brands is two items, while the same brand and product is refused.

### Consequences
- **Database:** unique indexes on (`TenantId`, `Name`) for `FpmsBuyers` and `FpmsHatcherySources`, among rows not deleted. Regenerate the migration.
- A farm whose data already has two customers or two hatcheries with the same name must rename one before the migration.

## Decision DEC-208: Drop the columns and tables the screens no longer use
Status: Accepted
Date: 2026-12-04
Completes: DEC-156 (fields hidden but kept), DEC-158 (price tables no longer offered)

### Context
DEC-156 hid several fields and DEC-158 stopped offering price tables, but kept the columns "so the change can be undone". A review found them still in the database, the API, reports and sample data, with some screens still showing them. The owner agreed to drop them. There is no production database yet, so nothing saved is lost.

### Decision
- **Dropped:**
  - pond notes;
  - dead at stocking (fry dead on arrival stay on the fry delivery);
  - the PL health certificate and transport permit numbers on fry deliveries. The sale's transport permit for shipping harvested shrimp stays;
  - the BAI registration number on inventory items;
  - the crate type's Default flag. A new tally starts with the customer's own crate, else the first crate in the farm's list order;
  - price tables, pricing by count, and the price method values 3 and 4. A sale is priced by Base ABW or typed;
  - the farm profile's old copies of settings now kept in Farm settings. A farm with no settings row reads the defaults;
  - the step C pond preparation log detail (preparation is on the pond, DEC-201) and its activity list;
  - the unused feeding-method list.
- **Kept on purpose:**
  - the hatchery certification noted at stocking (filled in by the system, used in reports);
  - `PostProductionDetail`, which stores the activity of today's Pond activity log (DEC-91);
  - the active ingredient on items, still used by the trace sheet and the withdrawal check.
- **Sample data:**
  - the market buyer's sales are typed prices by size, at the same values as before;
  - after a final harvest the batch closes without post-production entries. Cleaning and drying are the next preparation's work.
- **Exports:** the fry delivery CSV drops the health certificate and transport permit columns. The feed table drops the BAI number.

### Consequences
- **Database:** the columns, tables and check constraints listed in `docs/database.md` are removed. Regenerate the migration and reseed.
- **API:** `PriceTable` endpoints are gone. Sale line inputs and outputs no longer have count or table fields.
- `docs/schema.dbml` must be regenerated from a database after the migration.

## Decision DEC-209: The batch keeps the hatchery accreditation in force at stocking
Status: Accepted
Date: 2026-12-04
Amends: DEC-156 (hatchery certification hidden on the batch page), DEC-161 (accreditation history)

### Context
At stocking the system saved a line of text: the hatchery's accreditation that day and, on older records, the health certificate. The text appeared only in the full cycle and failure reports. The trace sheet showed the hatchery's accreditation number today, which can be a later renewal than the one the fry came under. The owner wants the certification at stocking kept, as part of traceability and linked well into the batch.

### Decision
- **A link, not only text.**
  - At stocking the batch links the hatchery's BFAR accreditation record in force that day (`HatcheryAccreditationId`). This is the latest one issued by then that has not expired, or the latest expired one if all have.
  - The text note stays as before.
  - A later renewal adds a new record and never changes the link.
- **Batch page:** the stocking details show "Hatchery BFAR accreditation at stocking" with its number and validity. It says "Expired before stocking" with a warning icon when it had expired, or "None on record when stocked".
- **Trace sheet and Traceability tab:** the origin shows the accreditation at stocking instead of today's number. The completeness check flags a lot whose batch had no accreditation on record, or an expired one, at stocking.
- **Sample data:**
  - the three hatcheries' accreditations are BFAR accreditation records (they were stored as "Other");
  - each has the 2022 renewal before the current one, so the 2024 and 2025 cycles link to the accreditation in force then.

### Consequences
- **Database:** `FpmsBatches.HatcheryAccreditationId` → `FpmsHatcheryCertificates` (restrict). Regenerate the migration and reseed.
- Batches stocked before this have no link. Their text note still shows in the reports.

## Decision DEC-210: Base-[grams] prices and per-sale price terms
Status: Accepted
Date: 2026-12-04
Amends: DEC-80 (base price terms on the sale line), DEC-141 (farm-configured pricing presets), DEC-158 (price source beside the price)

### Context
Buyers quote shrimp as "Base-10 at ₱210": a price per kg for 10 g shrimp, plus an amount for each gram above. The app called this "Base ABW", which is not the trade's word. A sale could only pick one of the farm's presets; when the price was agreed differently for one customer or one harvest, the only way was to type a price per kg on each line. Harvests are not sold below the base: a harvest's ABW is always at or above it. The sample data had harvests below 18 g, which the owner says is not sellable.

### Decision
- **Name:** "Base-[grams]" everywhere: Base-10, Base-12. In code, `BaseGrams`, `PriceMethod.BaseGrams` and `FarmSettings.BaseGramsPricesJson`.
- **Farm settings:** "Base-[grams] prices" with Base (g), price at the base (₱/kg), amount per gram above (₱) and an optional label (for example "Processing plant"). Up to 20. Two prices at the same grams need different labels.
- **Sale form:** a "Price terms" choice above the lines:
  - *Last used with this customer* (the terms on the customer's latest priced sale), the default when there is one;
  - each farm price;
  - *Custom for this sale*, chosen as soon as a number is changed;
  - *No base price*, to type the price per kg on each line.

  The terms apply to every line and are copied onto it. Changing them never changes Farm settings, and changing Farm settings never changes a saved sale.
- **Below the base:** an ABW below the base grams is refused with "The ABW (x g) is below Base-y. Check the harvest ABW or the base grams." There is no below-base price.
- **Sample data:** every harvest is at 18 g or more (the default target is 18 g); Base-10 at ₱210 + ₱5 per gram and Base-12 "Processing plant" at ₱300 + ₱10.

### Consequences
- **Database:** `FpmsFarmSettings.BaseAbwPricingSchemesJson` becomes `BaseGramsPricesJson`; `FpmsSaleLines.BaseAbwG` becomes `BaseGrams`. Regenerate the migration and reseed.
- **API:** `Sale.GetBaseGramsPrices` replaces `GetBaseAbwPricingSchemes`; `Sale.GetBuyerPriceTerms` returns a customer's last terms.

## Decision DEC-211: Short names under Production management
Status: Accepted
Date: 2026-12-05
Amends: DEC-157 (sidebar groups)

### Context
The sidebar items under Production management were "Cycles & batches", "Daily records" and "Harvests & sales" (or "Harvests" for someone who cannot sell). Reports sat on its own below the group. The owner wants short names.

### Decision
- The items are **Cycles**, **Records**, **Harvests** and **Reports**, for everyone.
- Reports is now inside the Production management group, so it folds with the group.
- The breadcrumb uses the same names. The tabs inside each section are unchanged: Cycles still has the Cycles, Batches and Fry deliveries tabs, and Harvests still has Harvests and Sales.

### Consequences
- Labels only; routes and permissions are unchanged.

## Decision DEC-212: Fry deliveries under Cycles for everyone
Status: Accepted
Date: 2026-12-05
Amends: DEC-157 (sidebar groups), DEC-211

### Context
Fry deliveries showed under Cycles only for someone who cannot manage hatcheries; the owner found it under Resource management > Hatcheries. The owner looked for it under Cycles and could not see it.

### Decision
- Fry deliveries is the first tab of Cycles for everyone allowed to see deliveries: Fry deliveries, Cycles, Batches, in the order a cycle runs. The Cycles sidebar item still opens Batches, the page used most each day.
- Hatcheries keeps only the hatchery list, with accreditations and documents.

### Consequences
- Labels and tabs only; routes and permissions are unchanged. A fry delivery page lights Cycles in the sidebar.

## Decision DEC-213: Receive fry offers the waiting orders first
Status: Accepted
Date: 2026-12-05
Amends: DEC-131 (fry logged at the gate or ordered first), DEC-180

### Context
The Fry deliveries list had two buttons: "Record an order" and "Record fry received". An order was received with "Receive fry" on the order's own page. "Record fry received" always made a new delivery and did not know about waiting orders, so fry for an order could be entered twice: the order stayed Ordered and the fry were counted under a second delivery.

### Decision
- The list has **Record an order** and **Receive fry**.
- **Receive fry** asks "Which order arrived?" and lists the orders waiting for fry, soonest first, each with its hatchery, expected date and PL ordered. When only one is waiting, it is chosen already.
  - Choosing an order opens that order's page with its Receive fry form open.
  - **It wasn't ordered** opens the form for fry that came without an order (titled "Receive fry without an order").
  - With no order waiting, the button goes straight to that form.
- Someone who can receive fry but not record deliveries sees only the orders; with none waiting they are told to ask for the order to be recorded first.
- The overview's Receive fry link on an expected delivery opens the receive form on that order too.

### Consequences
- No server change: the waiting orders come from the delivery list filtered to Ordered.

## Decision DEC-214: Customer, not buyer, in the code and database
Status: Accepted
Date: 2026-12-05

### Context
The interface says "customer", but the table was `FpmsBuyers` and the models, API, permissions, routes and many columns still said buyer (`BuyerId`, `BuyerAcceptedKg`, `BuyerAppService`, `Farm.Buyers`). Two words for one thing make the code, the database and the reports harder to read and to search.

### Decision
- Every identifier, table, column, API service, permission, route and file name that said buyer now says customer. For example: `FpmsCustomers`, `CustomerId`, `CustomerAcceptedKg`, `CustomerType`, `WeighedBy.Customer`, `CustomerAppService` (`/api/services/app/Customer/...`), `Farm.Customers`, `/app/resources/customers`, `GetSalesByCustomer`, `ExportReportKind.SalesByCustomerAndPeriod`.
- Text in the interface, messages, sample data and the current docs (`docs/database.md`, `docs/schema.dbml`, `docs/api-and-keys.md`, `docs/reports.md`, `architecture.md` and the others that describe the system now) uses customer too.
- The old page address `/app/resources/buyers` redirects to `/app/resources/customers`.
- Past decision records, the changelog, the planning document and past test reports keep the word they used at the time.

### Consequences
- **Database:** tables and columns are renamed. Regenerate the migration and reseed.
- **Permissions:** `Farm.Buyers` is now `Farm.Customers`; roles get it from the seed. A database kept from before would need the grant renamed.
- **API:** clients calling `Buyer/...` must call `Customer/...`.

## Decision DEC-215: What the printouts take from the farm's documents
Status: Accepted
Date: 2026-12-05
Amends: DEC-55 (BFAR registration on the dispatch receipt)

### Context
The dispatch receipt and the trace sheet printed the farm's BFAR registration number from the current record whose document type was named exactly "BFAR Fishpond / Aquafarm Registration". The owner can rename document types, so renaming that one, even to fix its wording, silently took the number off every printout. No other document could be printed. When the number was missing, the trace sheet's completeness check sent the owner to the farm profile, but the number is entered on Documents.

### Decision
- **Farm registration by role.** Each farm's "BFAR Fishpond / Aquafarm Registration" type is marked as the farm registration when the farm is created (`IsFarmRegistration`). The printouts find the number by that mark, so the type can be renamed. It cannot be removed, nor can its category; the message says to rename it instead. Document types shows it as "Farm registration · prints on receipts and trace sheets", with a printer icon and no Remove button.
- **Show on printouts.** Any other type can be ticked "Show on printed receipts and trace sheets". The current record of each ticked type, with its number, is listed under the farm's details on the dispatch receipt and in the trace sheet's heading, in the Document types order.
- **Which record.** Only current records print: not archived and not expired on the day. With several current records of one type, the latest issued is used. A removed type stops printing.
- **Missing number.** The trace sheet's check for a missing registration now says "Open documents" and goes to Documents.
- **Sample data:** the GAqP certification is ticked, so it shows on the sample receipts and trace sheets.

### Consequences
- **Database:** `FpmsDocumentPresets.IsFarmRegistration` and `ShowOnPrintouts`. Regenerate the migration and reseed; a farm kept from before needs its registration type marked.
- The tally sheet prints no documents, as before.

## Decision DEC-216: Farm administration order and customer pages
Status: Accepted
Date: 2026-12-05
Amends: DEC-157 (sidebar groups), DEC-155 (customer page)

### Context
The owner wanted Farm administration in the order they use it, the customer's sales sortable, and the customer's Details box tidier: its rules did not line up with the panel and it sat lower than the Sales box beside it.

### Decision
- **Farm administration:** Farm, Documents, Ponds, Personnel, Customers.
- **A customer's sales** sort by date, kg, price per kg, amount, balance and payment (overdue first, then unpaid, part paid, paid). Newest first until a column is chosen. A sale now shows its balance and due date. On a phone the same choices are in the Sort box.
- **The Customers list** sorts by name, contact and total sales; by name until a column is chosen.
- **Details boxes** (customer, hatchery) use the ruled rows of DEC-116, one column, rules running edge to edge between rows, with no gap above the first row or rule under the last. The side column of a detail page starts level with the main one.
- **Forms:** fields side by side keep their inputs level. A check of the forms at 1440 and 900 px found two rows out of line: Record harvest's sample fields and Receive fry's counts, where a label wrapped. Those labels are shortened, the detail kept in the hint; the receipt amount field, drawn by a shared component, now takes the same label spacing as other fields.

### Consequences
- `CustomerSaleDto` gains `Balance` and `DueDate`. The lists sort in the browser; they are short and already loaded whole.

## Decision DEC-217: Feeding trays in the batch's Daily record
Status: Accepted
Date: 2026-12-05
Amends: DEC-184 (feed left per tray), DEC-197 (tray checks in the daily records)

### Context
Each feeding has kept the feed left in each tray as a percent since DEC-184, but the batch page's Daily record showed only the kg fed and, where a check was expected, "No tray check". The owner could not see the trays there.

### Decision
- **Day view:** the Feeding table has a "Feed left in trays" column with one tag per tray in tray order: "Tray 1 ✓ 0%" for an empty tray, "Tray 2 15%" in gold for a tray with feed left, and a dashed "Tray 3 —" for a tray not checked. With feed left in two or more trays, "Average 7% left" follows. A feeding with no tray reading says "Not checked"; an entry from before per-tray readings that only said feed was left shows "Feed left".
- **Week grid:** under each feeding's kg, the trays' % left in tray order, for example "▣ 0 · 15 · 5%", with feed left in bold gold; "–" is a tray not checked. A line under the grid explains it.
- The meaning is always in the words and numbers; colour only repeats it. Hover and screen readers get each tray in words ("Tray 2: 15% left").

### Consequences
- Display only: the readings already come with each feeding from `Feeding/GetList`.

## Decision DEC-218: Defense sample database tailored to the current model
Status: Accepted
Date: 2026-12-06
Amends: DEC-200, DEC-201, DEC-210, DEC-215, DEC-217

### Context
The defense sample from `claude/fervent-hopper-7hdrn0` introduced USM Aqua GenSan (`rkabubba-aqua`: Emes Yu, Reteid Ajac, Al Ja) and Sarangani Aqualand (`sarangani-aqualand`: Haraf Ilusyam, Yam Suli) built from one reconciling biological and inventory model, before DEC-201 through DEC-217 landed on `dev`. Applying those accounts to `dev` needs the new customer, preparation-stock, fry-receipt, hatchery-accreditation, Base-[grams] pricing (18 g+ sellable target), printout-document and feeding-tray models, plus live pond preparation, stocking and multi-cycle comparison scenarios.

### Decision
- **Farm 1, USM Aqua GenSan** (`usm-aqua`, Brgy. Siguel, General Santos City): Owner `emesyu`, Technicians `rajac` and `alja`. Six earthen ponds at 80–85 PL/m² (Intensive, PNS/BAFS 197 earthen band 70–90):
  - two 2025 closed cycles (`2025-02-GSH-01` dry, `2025-08-SNA-01` wet) linked to the 2022–2025 BFAR accreditations, and `2026-02-GSH-01` closed under the 2025–2028 renewal, so Compare cycles and the Cycle report have multi-cycle medians;
  - `2026-09-SNA-01` running: `EP-01` has partial harvests at 18–19 g, a partial Emergency harvest with shrimp left after a power-cut morning, and is sampled above its 18 g target (ready to harvest); `EP-02` had a disease Emergency harvest at ~15 g (Base-10 and distress fixed sales, withdrawal warning on lot trace, spoiled and unsold follow-up) and waits in Post-harvest for Close Batch;
  - `2026-11-RDX-01` running in `EP-03` (early culture, blank SFSC, ABW-drop entry flag, open DO alert, feeding gap);
  - `EP-04` Under maintenance after an abandoned May preparation round; `EP-05` Prepared and ready for "Stock a batch" with today's received RDEX delivery; `EP-06` In preparation.
- **Daily records and stock:** four feedings of Uni-President fry mash and Nu Ri N310–N315 (₱185 and ₱108–135/kg, 2-day mixes), a dated culture-plan update at DOC 15 enabling four feeding trays per pond and weekly TAN/NO2/alkalinity, occasional extra 5th feedings (DEC-206), pond preparation stock applications and a post-stocking correction (DEC-201), low N315 stock, expired fry mash lot, and negative dolomite stock flagged for reconciliation.
- **Farm 2, Sarangani Aqualand** (`sarangani-aqualand`, Malapatan): Owner `hilusyam`, Technician `ysuli`. Semi-intensive earthen ponds `EP-01` and `EP-02` (2,500 m², 50 PL/m², within the 40 to 60 band) , feed broadcast to DOC 14 and four trays checked from DOC 15; one Base-10 price; one customer (Sarangani Cold Storage). Its dates count back from the build day: a finished crop stocked 224 days before (both ponds harvested Total, sold, paid, batches and cycle closed), and a running crop stocked 84 days before, with EP-02 harvested at DOC 80 and closed and EP-01 at about 21 g, so the Sarangani Aqualand demo can record its Final harvest, sales and close the cycle on any recording day. The demo adds a second customer and a third pond live. (Changed 2026-12-10 from super-intensive concrete tanks CT-01 to CT-03 at 250 PL/m².)

### Consequences
- Replaces `SimpleSampleDataBuilder.History.cs` with `SimpleSampleDataBuilder.Daily.cs` and `SimpleSampleDataBuilder.Farm2.cs`.
- `SimpleSampleData_Tests` verifies biological, crate, sale, ledger, preparation-stock, dashboard, report and multi-farm invariants.

## Decision DEC-219: Reports filtering, dedicated cycle finance page, table sorting, and trace gaps layout
Status: Accepted
Date: 2026-12-06
Amends: DEC-121, DEC-167, DEC-199, DEC-200

### Context
As a farm accumulates many cycles and pond batches, loading all cycles into one unfiltered Finance summary or Compare cycles view makes KPIs and charts noisy. Clicking a cycle in Finance previously revealed its pond breakdown as a card below the entire cycles table, forcing long scrolling. Report tables in Finance, Compare cycles, and Cycle report also lacked column sorting, and the Trace report's "items not recorded" panel had a leftover `.card.fpms-gaps` selector that lost its padding, warning accent border, and bottom separation from the trace sheet.

### Decision
- **Dedicated cycle finance page (`/app/reports/finance/:cycleId`):** Selecting a cycle in Finance or Compare cycles opens its own printable page showing cycle KPIs, cost breakdown, a link to the Cycle report, and a sortable pond-by-pond financial table where each pond row opens its batch page.
- **Finance → Cycles filtering, sorting, and pagination:** Add cycle search, status filter (`All` / `Closed` / `In culture`), stocking date range (`From` – `To`), dynamic KPI totals, sortable columns, client-side pagination, and a Totals footer row. Upgrade `Unpaid balances by customer` to a sortable table linking to each customer page.
- **Compare cycles filtering and sorting:** Add stocking date range (`From` – `To`), `Finished only` toggle, clickable cycle selection chips, sortable table columns, and dynamic recalculation of the finished-cycles median row and charts.
- **Cycle report tables:** Add column sorting and batch-page row navigation to `Ponds compared`, `Record keeping`, and `Harvest and sales`.
- **Trace report gaps panel:** Update `.card.fpms-gaps` to `.fpms-panel.fpms-gaps`, fix subtext weight for `.fpms-muted`, and add spacing between `.fpms-panel` and `.fpms-paper` so the "items not recorded" panel no longer collides with the trace sheet border.

### Consequences
- `CycleFinanceRowDto` gains `StockingDate` (`DateOnly?`), populated from the earliest batch stocking date in `ReportAppService.GetCycleFinance`.
- New standalone `CycleFinanceDetailComponent` routed at `/app/reports/finance/:cycleId`; `PageHeaderComponent` accepts optional `backQueryParams` for direct-link fallback.

## Decision DEC-220: Scalable Compare cycles toolbar, cycle-picker popover, and pagination
Status: Accepted
Date: 2026-12-06
Amends: DEC-219

### Context
Rendering every cycle as an inline pill chip in `Compare cycles` works for 5 cycles, but once a farm accumulates 15–30+ cycles over several years the chip bar wraps into many rows and crowds the page, and plotting 20+ growth curves becomes unreadable.

### Decision
- Replace the inline chip row with a compact single-row toolbar: a `Show` window selector defaulting to `Last 5 cycles` (`Last 5 cycles`, `Last 10 cycles`, `This year`, `All cycles`), stocking date range, `Finished only` toggle, and a searchable `Cycles (N of M)` multi-select popover using the native Popover API with progressive CSS Anchor Positioning (`@supports (position-area: block-end)`).
- Paginate the Compare cycles table with `fpms-pager` while keeping the `Median` footer row computed across all selected finished cycles.
- Cap the growth-by-DOC chart to the latest 8 selected cycles with a clear note when more than 8 cycles are selected.

### Consequences
- `CycleCompareComponent` stays one toolbar row tall regardless of total cycle count, with zero new dependencies.

---

## Decision DEC-221: Landing page aligned to the shrimp.io palette and Tailwind `tw:` setup
Status: Accepted
Date: 2026-12-08
Related: DEC-151 (shrimp.io palette), DEC-165 (Tailwind CSS beside Bootstrap)

### Context
The public landing page (`/` — `WelcomeComponent`) still used legacy `.fpms-welcome` / `.fw-*` rules in `theme.less` with a pre-palette aqua radial glow (`rgba(222, 244, 244, ...)`), `--fpms-soft-action-hover-bg: #c8ecec`, and outdated `FPMS` branding, while `src/styles/tailwind.css` did not scan `src/welcome` (`@source "../welcome"`) and omitted `_tokens.scss`'s `gray` and `r-sm` tokens.

### Decision
- Add `@source "../welcome"` to `src/styles/tailwind.css` and map the remaining `_tokens.scss` tokens (`--gray`, `--gray-deep`, `--gray-soft`, `--gray-tint`, `--r-sm`) into `@theme inline`, keeping Preflight disabled, the `tw:` prefix mandatory, and Tailwind's default palette switched off so Bootstrap 4 and `fpms-*` styles remain conflict-free.
- Move `welcome.component.html` to `tw:` utilities over `shrimp.io` tokens (warm `--bg` ground, soft `orange-soft` and `blue-soft` ambient glows, `Shrimp.io` wordmark and footer) and shared `.fpms-button` primitives, matching the `/account/*` shell.
- Remove the obsolete `.fpms-welcome` / `.fw-*` rules from `theme.less`, repoint `--fpms-soft-action-hover-bg` to `var(--blue-soft)`, and clear `fpms-shell-active` defensively in `WelcomeComponent.ngOnInit`.

### Consequences
- Landing, sign-in, registration, and in-app pages share one token source (`_tokens.scss`) and button primitive set (`.fpms-button`) with zero CSS collisions across routes.

---

## Decision DEC-222: Farmer-friendly Reports analytics with progressive disclosure and modern `shrimp.io` styling
Status: Accepted
Date: 2026-12-08
Related: DEC-151, DEC-165, DEC-200, DEC-219, DEC-220

### Context
The Reports analytics screens (`Cycle report`, `Cycle finance`, and `Compare cycles`) exposed every diagnostic table, chart, and cost column at once with analyst-oriented terminology (`Provisional`, `Price vs input cost per kg`, `Median of finished cycles`), making the default view feel heavy for farm owners checking routine performance.

### Decision
- **Cycle report:** Present an at-a-glance summary card (`tw:` utilities over `shrimp.io` tokens), plain-English `Key takeaways` pills, and `Ponds compared` upfront. Move deeper diagnostic sections (`Growth and feed`, `Water and health`, `Record keeping`, `Harvest and sales`, `Finance for this cycle`) into collapsible cards with live 1-line status summaries, an `Expand all / Collapse all` control, and automatic expansion when a pH swing alert, high mortality event, or unaccounted harvest weight needs attention.
- **Cycle finance:** Add a visual proportional input-cost bar and default the `By pond` table to 6 core columns (`Pond`, `Harvested`, `Input costs`, `Sales`, `Margin`, `Unpaid`), with a `Show cost breakdown` toggle revealing `Fry`, `Feed`, `Preparation`, and `Other`.
- **Compare cycles:** Add a 4-card `Typical finished cycle` summary strip, keep `Show` and `Finished only` upfront while placing date-range and cycle-picker controls behind `More filters`, make `Trend charts` collapsible, and adopt plain-language labels (`Still running`, `Typical`, `Selling price vs. cost / kg`).

### Consequences
- Farm owners see the headline answer immediately without losing any underlying metric, sort, drill-down link, or printable audit table.

---

## Decision DEC-223: Customers have an optional email address
Status: Accepted
Date: 2026-12-10
Related: DEC-207 (customer names), DEC-214 (customer, not buyer), DEC-216 (customer pages)

### Context
After a consultation, the farm asked to keep each customer's email address beside their phone and address. A customer had a name, contact person, phone and address, and no email.

### Decision
- `Customer.Email` (database column `FpmsCustomers.Email`, at most 256 characters) is optional for both Individual and Company customers.
- The API checks it with `OptionalEmailAddress`, the same check as the farm profile's contact email. A blank value is stored as none, and a value is stored trimmed.
- The New and Edit customer form has an Email field beside Address. The customer page lists it as a link that opens the person's own mail app. The Customers list searches it, and the Customers CSV export has an Email column after Phone.
- The email is stored only. The app sends no email (there are no external services at run time), and dispatch receipts and other printouts do not show it.
- The sale form's quick add of a customer stays short, with name and phone. The email is added on the customer page.
- Email is one of the "contact details" that the Data Privacy Act notice for Individual customers already names, so the notice text is unchanged.

### Consequences
- The schema changes. Migrations are not kept in the repository, so a Codespace that already has a generated `Migrations` folder must delete it and rerun `.devcontainer/start-fpms.sh`. The script then rebuilds and reseeds the FPMS and FPMS_Dev databases.

---

## Decision DEC-224: Searchable dropdowns for the farm's records
Status: Accepted
Date: 2026-12-10
Related: DEC-146 (sizes), DEC-151 (palette), DEC-220 (the Compare cycles picker)

### Context
After a consultation, the farm asked for search in dropdowns whose lists get long, with the list narrowing as the person types. Each picker was a native `<select>`, which on a long list (provinces, cities, barangays, customers, product lots) can only be scrolled.

### Decision
- One shared component, `fpms-select` (`shared/fpms/search-select.component.ts`), replaces the native dropdown wherever the list grows with the farm's records:
  - customers (sale, harvest, harvest containers and the customer filters)
  - ponds and batches (log entry, harvest, feeding sheet, logbook, log drawer, printable sheets, fry allocation)
  - product and feed lots (log entry, pond preparation, feeding sheet)
  - a sale line's harvest
  - inventory items
  - hatcheries
  - cycles (reports, dashboard, daily status)
  - the farm's province, city and barangay
  - farms, for the System Administrator
- Short fixed lists stay native `<select>`: units, reasons, statuses, roles, construction, farming system, sort and window choices.
- **Search field:** shows once a list has 8 or more choices. Below that, the dropdown opens as a plain list.
  - Matching is case- and accent-insensitive ("pinas" finds "Piñas"), and every word typed must appear.
  - Matching also covers a hidden hint, such as the batch code or a hatchery's short code.
  - Grouped lists (lots under their product) keep their headings, and a heading with no match is hidden.
  - With no match, the list says `No match for "…"` and offers Clear.
- **Same rules as the dropdown it replaces:** the same labels, the same disabled choices (a harvest or item already on another line, a removed customer, a reserved pond, a feed receipt that cannot be used now), the same placeholders, `required` and disabled states. It works with `ngModel`, so drafts, the review summary before saving (fpmsReview) and "Show them" in the form hint keep working.
- **Keyboard:** Up and Down skip disabled choices; Home, End, Page Up and Page Down; Enter or Space picks; Escape closes; typing on the closed field starts the search. Without a search field, a letter jumps to the next choice starting with it, as a native dropdown does. The field is a `combobox` with a `listbox`, and the highlighted option is announced.
- **Placement:** the list opens under the field, or above it when there is more room there. It is placed with `position: fixed`, measured against its containing block, so a scrolling table, a dialog or the log drawer does not cut it off. Sizes follow DEC-146: 32px on desktop and the tablet touch height on tablets and phones. Motion is a 160ms fade, and there is none under `prefers-reduced-motion`.

### Consequences
- New pickers of growing lists use `<fpms-select … [options]="list | options: 'name'">`. The `options` pipe works the choices out again only when the list changes.
- The native dropdown's look on each phone is replaced by the same list everywhere. A phone's own picker wheel no longer appears for these fields.

---

## Decision DEC-225: Package units are a farm list
Status: Accepted
Date: 2026-12-10
Related: DEC-179 (item types), DEC-224 (searchable dropdowns). Amends the fixed package-unit list of the item form.

### Context
An item's package unit (how it is bought: sack, bottle, drum…) was chosen from ten words fixed in the code. The farm asked to use other units, without ending up with duplicates. Typing a unit freely on each item would bring near-duplicates ("Sack", "sacks", "sak") into receipts and reports.

### Decision
- **Package units** is a panel on Farm › Settings › Item types, below the item types, with the same Remove (with Undo) and Add unit. It starts with the ten former units: sack, pack, container, bag, pouch, bottle, jug, bucket, drum, box.
- **Server:**
  - The list is kept on the farm settings (`PackageUnitsJson`). `Inventory.GetPackageUnits` reads it, and `Inventory.SavePackageUnits` (inventory managers) replaces it.
  - Names are tidied and stored in lower case, blanks are skipped, a name is at most 20 characters, and there are at most 30 units.
  - A name entered twice is refused, whatever its letter case. At least one unit must stay.
- **Item form:**
  - The package unit is chosen from the farm's list (the searchable dropdown of DEC-224), and the item form links to Package units for adding one.
  - The server refuses a unit that is not on the list, unless it is the item's own current unit, so an item keeps a unit after the farm removes it.
  - A new item starts on sack (Feed Stocks) or pack (Pond Stocks) when the farm still has it, or on the farm's first unit.

### Consequences
- One spelling per unit across items, receipts ("3 drums") and reports.
- A database schema change: one column on the farm settings. Regenerate the migration.

---

## Decision DEC-226: Dependent fields follow the field they depend on
Status: Accepted
Date: 2026-12-10
Related: DEC-179, DEC-224, DEC-225

### Context
The farm asked that when a type, kind or other choice changes, the fields that depend on it are cleared or limited to what still applies. A review of every form found most already did this. Six did not: a hidden or out-of-date value stayed in the form and could be saved.

### Decision
The rule: **a value that still fits the new choice is kept; one that no longer applies is cleared or updated.** Something the person typed by hand is not thrown away while it still fits.
- **Farm settings:** "Also use this plan for the batches in culture" counts only while it is shown, that is, while the plan differs from the saved one. A tick left behind after the plan was changed back is not sent, so it cannot overwrite plans set for single batches. The server is unchanged: an explicit request to apply the saved plan to running batches still works.
- **Inventory item:**
  - Switching to Feed Stocks clears the withdrawal period, which is shown and kept only for Pond Stocks. The server also stores no withdrawal period on a feed.
  - A type that comes from the other category's list is cleared. A type typed by hand is kept.
- **Farm profile address:** another city or province takes its own postal code, unless the code was typed by hand, and drops a barangay that does not belong to the new city.
- **Sale:** "Last used with this customer" always shows the chosen customer's terms. Typed terms are kept when the customer changes.
- **Pond application (log entry):** the withdrawal period filled in from the products is worked out again when a product is changed or removed. A period the person typed is kept.
- **Stock a batch:** choosing another delivery clears "These are the fry from this delivery", so it must be confirmed for the delivery chosen.

### Consequences
- Forms already doing this are unchanged: documents (category → preset), customers, harvests (type, weighing, customer), sales payments, log types, feeding, batch technicians, culture plans, pond entries and fry deliveries.
- New forms follow the same rule, in the parent field's change handler.

---

## Decision DEC-227: Ponds is under Farm administration
Status: Accepted
Date: 2026-12-10
Related: DEC-157, DEC-211; amends where Ponds sits in the sidebar.

### Context
DEC-157 put Ponds under Farm administration, shown only to the Owner. Ponds later moved to the start of Production management, so Farm Technicians could reach it to prepare ponds. The farm wants it back with the farm's set-up: the ponds are part of the farm, not one stage of a cycle.

### Decision
- The Ponds item sits under Farm administration, right after Farm.
- It keeps no Owner-only gate. Anyone with Farm.Ponds sees it, so a Farm Technician still has Farm administration in the sidebar, with Ponds in it.
- The pages, addresses and permissions do not change.

### Consequences
- Production management is Cycles, Records, Harvests and Reports again (DEC-211).
- Farm administration starts folded (DEC-157), so a technician unfolds it once to see Ponds. The open page always unfolds its group, and links from the Overview and a batch still open a pond directly.

---

## Decision DEC-228: Boxes on the dispatch receipt, and the paper tally layout
Status: Accepted
Date: 2026-12-10
Related: DEC-80, DEC-86, DEC-181, DEC-188, DEC-226

### Context
The farm harvests into crates, and customers often take the shrimp repacked into boxes. The farm asked to record the boxes on the dispatch receipt, and asked what happens when a box is not full. A mockup compared two ways: groups of boxes, or every box weighed (`mockups/dispatch-boxes.html`). The farm also asked that tallies follow its paper tally sheet. Customers do not re-weigh at this farm.

### Decision
- **Crates are not converted.** The crate tally stays the harvest's weighed record. The kg sold, and the price, come from the sale lines. Boxes are a record of what the same shrimp was handed over in.
- **Boxes are recorded in groups** (`SaleBox`): a container, how many boxes and the kg in them. A part-full box is a group of its own: 503 kg in 10 kg boxes is 50 boxes of 500 kg and 1 box of 3 kg. Up to 20 groups on a sale.
- **The form does the arithmetic.** Choosing a box and "Pack the kg sold" fills the full boxes and the part-full one from the kg sold. While the person has not changed them, the groups follow the kg sold. A group's kg follows its count (count × the box's usual kg) until a kg is typed.
- **The form checks the boxes against the kg sold** and says it plainly: the same kg, kg not in a box (with "Put the kg in one more box"), or more kg than sold (with "Pack the kg sold again"). It never blocks the save. The server checks the same and keeps a difference on the sale as Check this entry (`BoxTally`, DEC-188) until it is put right.
- **Which boxes:** active containers that are not crates, the farm's and the chosen customer's (`Sale.GetBoxOptions`, read with the sales permission). Choosing another customer drops the previous customer's boxes (DEC-226). A box that was deactivated stays on the sale that uses it.
- **The dispatch receipt** lists the boxes (box, boxes, kg) with their total.
- **Tallies print like the paper sheet:** pairs of columns, "Container no." and "Weight (kg)", numbered down each pair, up to 7 pairs to a page, a total under each weight column, and the grand total below. The caption names the container ("Crate 20 kg tally, net kg"). Used on the blank tally sheet, the harvest tally sheet, the customer tally sheet and the dispatch receipt.
  - **The blank sheet** has the paper's 30 rows by 7 pairs (210 a page; 210 or 420).
  - **A recorded tally shows only the filled cells**, spread across the pairs so it stays wide and short: 17 crates are 3 rows over 6 pairs. It has no empty numbered rows. A receipt that lists some of a harvest's crates shows their own numbers (11, 12, 13).
  - The boxes handed over are listed on the dispatch receipt and the harvest tally sheet (per dispatch receipt).
  - **The customer's tally sheet shows the agreed base-gram terms** under the price (base price at the base grams, the step per gram above, the ABW used), so the customer can check the price. This replaces DEC-85 step 6's "price workings stay on the farm's copy" for the tally sheet; the dispatch receipt's customer copy still shows the price only.
  - **The customer's tally sheet of a sale in boxes is a box tally**, not the harvest's crates: the groups numbered as boxes 1, 2, 3…, each with its kg (a group's kg shared out evenly, any rounding on its last box). The customer receives the boxes; the crates stay on the farm's harvest tally sheet. A sale from several harvests tallies its boxes on the last sheet.
  - On a phone or tablet the sheet scrolls sideways rather than squeezing the weights. On screen the tally sheets are 1040 px wide, the number column is fixed to fit "Container", and the weight columns share the rest; on A4 every column is the same width. A small gap separates each pair.

### Consequences
- A database schema change (a new table, `FpmsSaleBoxes`): regenerate the migration.
- The sample processor's sales have their 10 kg boxes, with a part-full one.
- Saves from older clients that do not send boxes keep the sale's boxes as they are.

---

## Decision DEC-229: Live totals, kg checks and phone steps on the harvest form
Status: Accepted
Date: 2026-12-10
Related: DEC-67, DEC-107, DEC-188, DEC-192, DEC-193, DEC-228

### Context
The farm compared the harvest form with another app's four-step harvest wizard (details, measurements and customer, tally, review). Our one form already holds the same parts, adds a review before saving, and checks the figures. The farm took two ideas from it: totals that update while the tally is written, and steps on a phone.

It decided against three others:
- **A crew list and a time ended:** the harvest's one date and time is enough.
- **A delivery receipt number on the harvest:** the customer is handed the system's dispatch receipt, whose DR number already identifies the hand-off. A harvest split between customers has several of them, so one number on the harvest would not fit. There is no handwritten, pre-numbered receipt pad to match, and no tax receipt in the system yet.

### Decision
- **One form stays the record.** Wider screens keep the single form (DEC-107). The review dialog stays the last step.
- **Live totals** under the Weight section: total kg, containers, average per container, and estimated pieces from the size sample. On a phone they use the compact stat strip (`is-compact`): smaller figures that stay on one line. **No value in pesos is shown:** a harvest has no price. Prices are on the sales, and one harvest can go to several customers at different prices.
- **The kg are checked as they are typed**, by the same rule as the server, sold + not sold ≤ harvested (DEC-67):
  - On a new harvest, the not-sold section shows the kg not sold against the kg harvested and what is left to sell, and flags not-sold kg over the harvest's weight.
  - On a saved harvest, a weight below what is already sold and not sold is flagged under the totals.
  - Save waits until either is put right.
- **Phone steps** (under 768 px, while the harvest can be edited): Harvest details, Weight, Size, Not sold. The steps hide the other sections but keep them in the form, so the review, the draft and the save checks are unchanged. Next checks only the current step's fields and goes to the first that needs attention. Nothing is sticky, so it works in the log drawer.

### Consequences
- No database change.

---

## Decision DEC-230: Print greys as tokens, 12 px minimum text, and Try again on every page that loads
Status: Accepted
Date: 2026-12-10
Related: DEC-85, DEC-146, DEC-151, DEC-152, DEC-228

### Context
A review against CLAUDE.md found four gaps. The tally's column titles and marks were 11 px, set when the "Container no." column was too narrow. Some shell labels were 10 to 11 px. The printed documents used about 40 typed greys. The harvest form and the daily feeding sheet kept spinning when what they load could not be read.

### Decision
- **Print greys are tokens** (`--print-ink`, `--print-ink-2`, `--print-muted`, `--print-rule`, `--print-rule-soft` in `_tokens.scss`, mapped in `tailwind.css`). Printed documents stay grey only, so a photocopy keeps every rule (DEC-85). Near-identical greys were merged into these five. The harvest balance bar uses `--gray` and `--gray-soft`.
- **No screen text under 12 px.** This covers the tally's column titles, marks and container names, which wrap onto two lines where a pair is narrow. It also covers the sidebar group labels, farm ID, tab counts, phone tab bar labels, list filter counts and the notification badge. Printed sizes are unchanged.
- **A page that cannot load says so.** The harvest form and the daily feeding sheet show "… could not be loaded. Check your connection and try again." with Try again, as the other pages do. Typed entries are kept: the harvest form's draft, and the feeding entries kept on the tablet.

### Consequences
- No database change.

---

## Decision DEC-231: A dispatch receipt as simple as the paper tally sheet
Status: Accepted
Date: 2026-12-10
Related: DEC-55, DEC-80, DEC-85, DEC-215, DEC-228

### Context
The farm found the dispatch receipt too crowded and showed its paper harvest tally sheet as the model: name of customer, address, pond no., ABW with its sample, the date, the numbered tally, then total kilos, price per kilo, total amount and the agreed base price.

### Decision
- **The receipt follows the paper.** Letterhead and DR number; name of customer, address, pond no. and ABW with its sample (5.00 kg ÷ 414 pcs); the lot code in its box; the tally; then total kilos, price per kilo and total amount on the left, the agreed base price and one payment line (status, paid, balance, due date) on the right; Released by and Received by.
- **The tally is what the customer received:** the numbered boxes for a sale in boxes (DEC-228), otherwise the crates marked for the sale. A sale from several harvests adds a short table of lot code, pond, kg, price and amount.
- **Kept small:** the farm's registration numbers (BFAR, SFSC and the documents marked "Show on printouts", DEC-215) on one line under the farm's name, and the "not an official receipt" notice.
- **Left off the print, kept in the app:** the list of payments (shown below the receipt on screen, where a payment can be removed), payment terms, who recorded it, the separate boxes table, the Driver signature, and the Customer copy / Farm copy switch. The agreed base price is on every copy, so there is nothing left for a farm copy to add.
- **The customer's tally sheet matches:** name of customer, address, pond no., ABW with its sample, lot code, the tally, then total kilos, price per kilo, total amount and the agreed base price, and two signatures. The summary boxes, the kilos-and-price table and the pond-batch line are gone.
- **Containers that go straight to the customer** (the harvest's own crates, the customer's crates) are the sale's containers. A new sale that takes all of a harvest's kg starts with all its free containers filled in, when their kg is the kg sold, so the receipt and the customer's tally list them without typing; no boxes are needed.
- **The farm's harvest tally sheet is about the harvest only:** pond no., date, ABW with its sample, lot code, the container tally, total kilos and any kg not sold, and two farm signatures. It has no customer, price, boxes or receipt letters; each customer's tally sheet is printed from their sale ("Sheet for <customer>" on screen).
- **The customer is chosen on the sale, not the harvest.** The harvest records what came out of the pond; the sale records who took it, so a harvest split between customers, or a planned buyer who changes, never disagrees with its sales. The harvest form has no Customer field: its container list holds every active container (a customer's container is named for them), the farm's own first; Add sale always asks for the customer. A buyer known before the harvest is entered with Add sale right after saving the harvest. Older harvests keep the customer they were saved with (no database change), and the batch page no longer shows it.
- **Back is easy to reach.** The page header's Back link is button-shaped (32 px, 44 px on touch screens). The top bar's breadcrumbs name the record a sub-page belongs to (Harvest for its tally sheet; Dispatch receipt for the customer's tally sheet and the sale's edit form), so a way back stays on screen however far down the page is scrolled.
- **Short tally counts.** Under a tally: "50 boxes", "25 crates" or "12 containers"; the container's name is in the caption only. A box tally heads its numbers "Box no.".

### Consequences
- Sale lines carry the harvest's ABW sample (`HarvestAbwSampleWeightG`, `HarvestAbwSamplePieces`) for the ABW line. No database change.

## Decision DEC-232: Back and the page after a save go where the person came from
Status: Accepted
Date: 2026-12-10
Related: DEC-133, DEC-158, DEC-231

### Context
After saving a sale from its harvest, the harvest page's Back link pointed to the harvest itself and did nothing, and the browser's or phone's Back seemed to do nothing either. Forms leave with a replaced history entry, and the page trail kept the page they returned to twice (Harvest → Harvest). The same happened after editing a sale (receipt → receipt) and voiding a log entry opened from its batch. Editing a sale also landed on the harvest instead of the receipt, and an Add sale opened from a batch or a customer landed on the harvest.

### Decision
- **The trail never holds a page twice in a row.** A replaced navigation drops the page it replaces, then returns to the earlier entry for its page when there is one (`NavHistory.visit`).
- **Leaving for the page before steps back in the browser.** `NavHistory.returnTo(url)`, used after a save or void and by the Back link: when `url` is the page this one was opened from, the browser goes back, so its history does not hold that page twice and the page returns with its filters; otherwise it navigates.
- **The sale form:** a correction returns to its dispatch receipt (also its Back link). A new sale returns to the page it was added from (the harvest, harvests list, batch or customer); from the Sales list, or when unknown, its new receipt opens to print. Choosing the harvest on Add sale does not add a history entry.
- **Voiding a sale** returns to the page the receipt was opened from (never one of the sale's own pages), else the Sales list. Voiding a log entry returns to its batch the same way.

### Consequences
- A new harvest still opens on its own page (DEC-158), where its sales are added.
- `nav-history.spec.ts` covers the trail after a save, the step back and the fallback navigation.

## Decision DEC-233: Prints at full size, one sheet where the paper is one sheet
Status: Accepted
Date: 2026-12-10
Related: DEC-85, DEC-228, DEC-230, DEC-231

### Context
Checked as PDFs (A4), the dispatch receipt, the tally sheets and the log sheets printed small and with a blank second page. Bootstrap's print styles give the body a 992 px minimum width, wider than A4's printable width, so the browser shrank every sheet to about 70 %. The app frame kept its screen height and top-bar offset, which pushed one-page documents onto a second sheet, and a sheet followed by screen-only parts (the receipt's payments) still forced a page break. The page ground printed off-white, and some greys printed in the screen's blue-grey.

### Decision
- **When printing, the page is only the document** (`shell.less`): no minimum width, no screen height, no top-bar or sidebar offset, no page padding, a white ground.
- **A sheet starts a new page only when another sheet follows it**, so the last sheet never adds a blank page.
- **Print greys come from the print tokens** inside printed documents: muted text, signature lines and the paper log sheets' column titles and rules.
- **The receipt's totals** give the right side (agreed terms, payment) more room, and amounts and the due date do not break across lines.
- **The blank harvest tally sheet matches the recorded farm tally** (DEC-231): pond and batch, date and time, harvest type, ABW sample, the tally, total kilos, Weighed by and Checked by (farm). No customer, address, price or customer signature. Its foot line reads "Count · Empty weight each · Total", and it fits one A4 sheet.

### Consequences
- The dispatch receipt, the customer's tally sheet, the farm's harvest tally sheet and the blank tally sheet each print on one A4 sheet. The log sheets print one sheet per log.

## Decision DEC-234: A sale is handed over one way, and that way gives its kg
Status: Accepted
Date: 2026-12-10
Related: DEC-86, DEC-228, DEC-231

### Context
A sale had three weights that need not agree: the kg sold typed on each line, the kg of the harvest containers on it, and the kg of the boxes on it. Each was checked only against the kg sold. Shrimp repacked from crates (492.3 kg) into boxes (490 kg) could not be saved without a warning and a Check this entry flag, although nothing was entered wrong. The form also started Payment at Paid, so a sale saved without looking recorded a full payment nobody received; the harvest's ABW looked like an empty field to fill in; and Estimated pieces was shown twice.

### Decision
- **The sale form asks "How it was handed over"**: in the harvest's containers, in boxes, or by weight only. Only that way's section is shown, and switching clears the other way's data.
- **That way gives the kg sold.** In containers, a line's kg is the kg of the containers typed for its harvest. In boxes, a one-line sale's kg is the kg in its complete box groups. Kg sold is then read-only, with "From the containers" or "From the boxes" under it. By weight only, the kg is typed.
- **Nothing new is stored.** An existing sale opens in the way its data shows: boxes, else containers, else by weight. A sale saved with both before this opens in boxes, with a note naming the containers that saving frees.
- **The server refuses a save that sends both containers and boxes**: "Hand the sale over in containers or in boxes, not both. Choose one and save again." The kg checks for containers and boxes stay, as a safety net for sales from several harvests.
- **Kg lost in repacking stays on the harvest as not yet sold**, to be recorded there as not sold.
- **A new sale starts with no payment status chosen**; Review sale waits until Unpaid, Partial or Paid is chosen.
- **The harvest's ABW is shown as a worked-out figure**, not an input, and Estimated pieces is shown once, in the Weight totals.

### Consequences
- In the normal flow the container and box warnings no longer appear, because the kg cannot differ from them.
- A sale from several harvests in boxes keeps typed kg per line and the box check.

## Decision DEC-235: A sale is a page with the harvest's tally table; the customer's kg is kept per container
Status: Accepted
Date: 2026-12-10
Related: DEC-86, DEC-228, DEC-231, DEC-232, DEC-234

### Context
Opening a sale showed the dispatch receipt, a page laid out for paper. Its containers could only be changed in the Edit form, as typed numbers, and the tally looked different on the harvest (an editable table) and on the sale (the paper grid). A customer often weighs the containers again at their plant and gets a little less; the farm had no place for that weight except a line total.

### Decision
- **A sale opens on its own page** (`/app/sales/:id`): kg sold, total amount and payment at the top; the **Tally**; the payments, with Add payment and Remove; and the details (customer, receipt, date, harvest, ABW, agreed price, payment terms, recorded by) at the side. Edit, Void, Trace report, **Print customer's tally** and **Print dispatch receipt** are its buttons. The receipt is printed at `/app/sales/:id/receipt`; its Back goes to the sale. A new sale, once saved, opens this page wherever it was added from (amended 2026-12-11, from the MSU demo run: going back to the harvest hid the receipt the buyer was waiting for).
- **One tally table on screen**, `fpms-tally-table`, for the harvest and for each sale: container no., container, kg. On a sale it adds the **customer's kg**; on a harvest, the **sale** each container went to. The printed sheets keep the paper grid (`fpms-crate-grid`) for the same containers.
- **The customer's kg is kept per container** (`HarvestCrate.SaleKg`, null when it is the farm's kg). The harvest tally keeps the farm's kg. On a sale in containers with one line per harvest, the customer's kg can be typed on the sale's page and saved (`Sale/SetContainerKg`). The save goes through the same checks as a correction: the line's kg becomes the sum of its containers' customer kg (DEC-234), so the amount follows, and any difference stays on the harvest as not yet sold.
- **The receipt and the customer's tally sheet list the customer's kg**; the harvest's tally sheet lists the farm's.
- **The sale form keeps a container's customer kg** when it is saved without changing that container; a container taken off the sale loses it.

### Consequences
- New column `FpmsHarvestCrates.SaleKg` (decimal 10,3, > 0 when set). Migrations are generated locally, so delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations` and run `.devcontainer/start-fpms.sh` again; it recreates and reseeds the databases.
- Links to `/app/sales/:id` (the Sales list, the harvest, the customer, the trace report) now open the sale's page instead of the receipt.

## Decision DEC-236: No container setup; a tally is numbered rows of kg
Status: Accepted
Date: 2026-12-10
Related: DEC-86, DEC-192, DEC-193, DEC-208, DEC-228, DEC-231, DEC-234
Supersedes: the Harvest containers list of DEC-208 and DEC-228 (the data stays for older records)

### Context
Before a harvest could be weighed crate by crate with an empty weight, the farm had to set up its containers under Farm settings, Harvest containers (name, kind, usual kg, empty weight, whose), and a sale in boxes needed a box set up the same way. A farm's containers are not all the same, so one setting per kind did not match what is weighed, and the setup was a step people would find before their first harvest, not at the pond. The paper tally sheet is only a container number and a weight.

### Decision
- **No Harvest containers page.** The menu item and the page are removed; their old addresses open Harvests.
- **The harvest tally is numbered rows**, as on the paper sheet: container no. and weight (kg of shrimp), a bin to remove a row, and **Add container**. It starts with one empty row; Enter goes to the next row and on the last one adds another. There is no container type, no usual kg and no empty weight to choose. The totals strip (DEC-229) is unchanged.
- **Weighed by total only** stays: kg per container and the total work out the number of containers, and **Fill in each container** makes the numbered rows (DEC-193).
- **Boxes on a sale are a count and kg.** The person types the kg per box and **Pack the kg sold** makes the full boxes and one part-full box, or types the groups. A box is saved with no container and the name "Box" (`SaleBoxInput.ContainerTypeId` is now optional). "In boxes" is always a way to hand a sale over (DEC-234).
- **Prints**: a recorded tally of one kind of container has no caption over the grid ("Box 10 kg – … tally, kg"); the column says Box no. or Container no. and the line under it gives the count. A tally that mixes named containers, and the blank sheet, keep their caption.

### Consequences
- No database change. `ContainerType` and its API stay, so older harvests and sales keep their container names and empty weights; an older tally shows its names in a read-only column and is saved back unchanged. The sample data still names its crates.
- A reading taken with the crate on the scale is typed as the shrimp's kg; the person takes the crate's weight off, as on the paper sheet.
- The walkthroughs no longer add a container; their harvests fill the tally from the total, then show a row being changed.

## Decision DEC-237: Mark reconciled only after the stock is adjusted
Status: Accepted
Date: 2026-12-10
Related: DEC-49, DEC-183, DEC-187

### Context
A usage that takes a lot below zero saves with a warning and flags the lot for reconciliation. The lot's page offered **Mark reconciled** at once, so the flag could be cleared while the lot still showed less than zero: the shortfall disappeared from the attention list without the stock being counted or corrected.

### Decision
- **Mark reconciled is offered only when the lot is at zero or above.** While it is below zero, the lot's page says that more was used than received and to count the stock and record it with **Adjust stock**.
- **The server refuses** `ClearReconciliationFlag` for a lot below zero, naming the lot and its balance.
- A lot that is back at zero or above (after an adjustment, a late receipt line or a corrected usage) can be marked reconciled after review, as before.

### Consequences
- The attention list's "Below zero" fix now also names counting the stock and recording an adjustment.
- The sample's negative dolomite lot must be adjusted before its flag can be cleared, which the demo can show.

## Decision DEC-238: Accreditation numbers are corrected, never removed
Status: Accepted
Date: 2026-12-10
Related: DEC-161, DEC-162

### Context
The hatchery edit dialog offered **Remove** on every BFAR accreditation number and older health certificate. A stocking records the accreditation it was made under, and the trace report prints it, so removing a number erased part of the record a buyer or BFAR may ask for. The usual reason to remove one was a typing mistake. The dialog also showed the renewal form open and empty, so it reported "Some required fields are empty" before anything was typed, next to the details form's own Save.

### Decision
- **No Remove.** `Hatchery/DeleteCertificate` is gone. A number in the history has **Edit**, which corrects its number or expiry in place (`Hatchery/UpdateCertificate`); a number already in the history is refused. A renewal is still added as a new number.
- **Older health certificates are read-only**, kept for the record.
- **The dialog**: the title is "Edit hatchery" with the name and short code under it; a short code fixed by a cycle shows as text under the name; contact person and phone share a row; the accreditation history is a list (number, status, expiry, who recorded it), and the renewal form opens only from **Add renewal**.

### Consequences
- A correction changes the number shown for stockings made under it, which is the point of correcting a typo; the change stays in the data-change history.
- API clients that called `DeleteCertificate` get a not-found error.

## Decision DEC-239: A page for each farm document and each accreditation number
Status: Accepted
Date: 2026-12-10
Related: DEC-161, DEC-162, DEC-238

### Context
A farm document (a permit, license or certificate on Farm → Documents) opened in a pop-up. Its facts filled the dialog, "Renewal of" was a bare "earlier record" link, and the copy of the paper was pushed below the fold. A hatchery's BFAR accreditation numbers had no place of their own at all: only rows in the hatchery's edit dialog and side card.

### Decision
- **Farm documents** open on a page (`/app/farm/documents/:id`): status, expiry and issue date at the top; **Details** and **Copy of the document** (the photo or PDF, DEC-162); **Renewal history**, every record of the chain by its reference number, newest first. **Edit**, **Renew** and **Archive** / **Restore** are in the header. Renewing opens the new record's page. The list's rows, title and **Open** go to the page; the pop-up is gone. Add, edit and renew share one dialog between the list and the page.
- `Compliance/GetDocument` returns the renewal chain (`History`) and the record that renewed it (`RenewedById`).
- **Accreditation numbers** open on a page (`/app/resources/hatcheries/:id/accreditations/:certId`): status, expiry, issue date, the ponds stocked under the number (the batch keeps the accreditation of its stocking day, AC-08), **Copy of the certificate** (documents of owner type 4), the hatchery's other numbers, **Edit** (a correction, DEC-238) and **Renew** on the latest number. Older health certificates stay read-only.
- An accreditation keeps an optional **issue date** and **notes**. The issue date cannot be in the future, and the expiry cannot be before it. New API: `Hatchery/GetCertificate`.
- A hatchery keeps an optional **email**, checked like a customer's.
- The Edit hatchery dialog stays as it is (DEC-238); its numbers link to their pages.

### Consequences
- Model change: `HatcheryCertificate.IssueDate` and `Notes`, `HatcherySource.Email`. The database is rebuilt as usual (no migrations are kept in git).
- The sample accreditations get issue dates three years before they expire. The sample hatcheries get no email, since they carry real company names.

## Decision DEC-240: A renewal keeps the document's identity
Status: Accepted
Date: 2026-12-10
Related: DEC-139, DEC-239

### Context
Renewing a farm document opened the same dialog as Add and Edit, with every field open: the category and title could be changed, the issuing agency retyped and "No expiry date (perpetual)" ticked. The server saved whatever it was sent. A renewal that changes what the document is would put a different paper into the permit's history. Renewing an older permit whose document type was later removed also failed, because a new record may not use a removed type.

### Decision
- A renewal is the same document with a new validity period. It keeps the earlier record's **category**, **document type**, **title** and **issuing agency**, and always has an **expiry date**. Only the **reference number**, **issue date**, **expiry date** and **notes** are entered.
- `Compliance/RenewDocument` takes those four fields from the earlier record whatever the client sends, so the rule holds for any API client. The new record starts with the earlier record's category and type, so a permit whose type was removed later can still be renewed, as it can still be edited.
- **Renew** has its own small dialog: what stays the same is shown as text at the top (category, document, agency, current number and expiry), then the new number (its year updated), issue date (today), expiry (suggested from the last validity) and notes. It matches the accreditation page, where Edit corrects and Renew adds the next number (DEC-238, DEC-239).
- **Edit** is for a mistake on the record and says so; the Add / Edit dialog no longer has a renew mode.
- A different document is added with **Add document**.

### Consequences
- No model change.

## Decision DEC-241: The remaining growing dropdowns are searchable
Status: Accepted
Date: 2026-12-10
Related: DEC-224 (searchable dropdowns), DEC-210 (price terms), DEC-240

### Context
DEC-224 made the dropdowns of the farm's records searchable. After it, the farm asked for the same in the other dropdowns that can get long. Several native dropdowns were still listing things the farm adds to over time: people, document types, price terms and activity record types. The sign-up page still listed General Santos City's 26 barangays in a plain dropdown, while the farm profile's address was already searchable.

### Decision
These now use `fpms-select`, with the same rules as DEC-224 (search from 8 choices up, case- and accent-insensitive, every word typed must match, Escape closes the list and not the dialog):
- **Documents:** the Category and Document title fields of Add / Edit document, and the Category filter on the list. An inactive type still shows on the record that has it; "Other – type a title" stays last.
- **Sales:** Price terms on a sale: the customer's last terms first, then the farm's prices, then "Custom for this sale" and "No base price".
- **Batches:** Cover for days off (everyone not already assigned).
- **Dashboard:** the Technician filter, with "Everyone" first and "No one named" last.
- **Activity log:** the User filter (it also matches the login name) and the Record filter.
- **Sign-up:** province, city or municipality, and barangay, as on the farm profile. On that page only, the field is as tall as the page's other fields at desktop width; elsewhere it keeps the 32px of DEC-146.
- **Reports and every table:** so a filter bar has one kind of dropdown, the short lists next to searchable ones use it too: Finance **Status**, Compare cycles **Show**, a table's **Per page**, and the phone **Sort** above tables shown as cards (DEC-170). These are short, so they open as a plain list, except the phone Sort, which lists every column twice and gets the search field on a long table.
- **Every other filter** follows the same rule, so no page mixes the two kinds: the Harvests Type filter (with its counts), the Documents Status filter, the Daily status days, the Health job filter, the dashboard Sort, a batch's log type, a pond's history filter, and the list toolbar's filter when it has too many choices to show as chips.

The `options` pipe gains `tail` (choices listed last) and `when` (only the records that pass become choices).

Other short fixed lists in forms stay native, as DEC-224 set: reasons, units, roles, area codes, construction and farming system, date and time formats.

### Consequences
- No model or API change.


---

## Decision DEC-242: Adding a pond offers the farm's name prefixes
Status: Accepted
Date: 2026-12-11
Related: DEC-20 (pond names from prefix plus number), DEC-77 (construction type fixed at creation), DEC-178 (removed prefixes), DEC-241

### Context
DEC-20 lets the farm keep its own list of pond name prefixes (Ponds › Prefixes), and the API's create call takes a chosen prefix. The add-pond form never offered one: it always named the pond from the construction type (Earthen Pond, EP). A prefix the farm added, such as Grow-out Pond (GP), could not be used.

### Decision
- The add-pond form has a **Name prefix** field (searchable, DEC-241) beside Construction. It lists the farm's prefixes that are not removed, in the order set under Ponds › Prefixes, each with its short code ("Grow-out Pond (GP)").
- The first choice, and the default, is "From construction type (…)", which names the pond as before.
- The suggested pond number and the code and name preview follow the chosen prefix. A "Manage prefixes" link opens the prefix list.
- The construction type still cannot change after saving (DEC-77); its warning no longer says it names the pond, since a prefix may.

### Consequences
- No model or API change; the form now sends `prefixId`.
- A prefix removed while the form is open is refused by the API with its existing message.

## Decision DEC-243: Voiding a harvest, and what a harvest or sale correction may not change
Status: Accepted
Date: 2026-12-11
Related: DEC-35 (records are voided, not deleted), DEC-216 (payments), DEC-234 (kg from what was handed over)

### Context
A harvest entered by mistake could not be removed or undone. Corrections to a harvest or a sale could also leave records that disagree: a harvest dated after the sale that sold it, a sale moved to another customer after that customer paid, a total below what was already paid. The edit pages also had loose alignment and no way to leave a sale's edit without the back link.

### Decision
- **Void** on a harvest's page (Owner, reason required) removes a harvest entered by mistake. It is refused while a sale sells from the harvest (the page lists those sales: void them first), on a Closed batch, and for a Final harvest once the pond is being prepared for the next batch. A voided Final harvest returns the batch to Stocked. Its lot code is never reused.
- Harvest corrections:
  - the harvest date cannot move past its first sale's date;
  - a Final harvest stays Final while the pond is being prepared;
  - containers already on a sale are locked, showing the receipt they are on, so their weights and order stay as dispatched;
  - a not-sold outcome can be recorded straight away, up to the unsold kg, apart from Save changes.
- Sale corrections:
  - a sale with payments keeps its customer: to change it, void the sale and record it again;
  - the sale date cannot move past its first payment;
  - the corrected total cannot drop below what was paid; the page says how much is paid and blocks Review when the total is lower.
- The sale edit page has **Cancel**. The price note on each line sits level with the kg and price boxes.

### Consequences
- A wrong customer on a paid sale is fixed by voiding the sale and recording it again for the right customer.

## Decision DEC-244: Personnel profiles for everyone working on the farm
Status: Accepted
Date: 2026-12-11
Related: DEC-35 (records are not deleted), DEC-162 (kept documents), DEC-178 (removed list entries), DEC-239 (documents on their own page)

### Context
"Personnel" held only the sign-in accounts: a name, an email and a role. Caretakers, harvest helpers and guards who never sign in were not recorded anywhere. The farm also had no place for what a DOLE inspection or a buyer's audit asks about the people doing the work: who they are, their age, their schooling, and the licenses and certificates they hold (TESDA Aquaculture NC II, a PRC license, BFAR and safety trainings).

### Decision
- **Everyone working gets a profile**, with or without an account, under **Personnel › People**. Each person has their own page. An account without a profile gets one from its name the first time People or My account is opened; renaming one never renames the other.
- **Fields, the simple ones for now:** first, middle and last name and suffix; birthdate (the age is shown), sex, phone, address; position (free text with suggestions), date hired, status; highest education only (level, school, course or strand, year finished, or "did not finish"); an emergency contact; notes. Only the first and last name are required.
- **Licenses and certificates:** any number per person, each chosen from the **farm's own list** under **Personnel › Licenses and certificates**. The list starts with the common ones (the TESDA Aquaculture NC II qualifications, PRC license, BFAR training certificate, Basic OSH training, first aid training, driver's license), and the farm adds, renames, orders and removes its own. A removed entry is not offered for new records; the people who have it keep it (as DEC-178). The number, issuing body and dates are optional. A photo or PDF of it is kept with the shared documents (owner type 5).
- **Expiry:** a license or certificate of someone still working joins the document expiry notices to the Farm Owner (expired, and expiring within the farm's document window), and the People list marks who has one to renew.
- **Who sees what:** the Farm Owner (new permission `Farm.Personnel`) sees and edits everyone. A person with an account sees their own profile under **My account** and may change only their phone, address and emergency contact; everything else is the Owner's.
- **Age:** a birthdate below 15 is refused (RA 9231: children below 15 may not be employed), and below 18 saves with a warning that a minor may not do hazardous work. The date hired must also be at 15 or older.
- **Leaving:** a person is marked Left with their last day; the page and its records stay (DEC-35), and their credentials are no longer watched for expiry. The Owner cannot mark themself as left. The sign-in account is not changed: it is deactivated under Users.

### Left out for now
Government numbers (SSS, PhilHealth, Pag-IBIG, TIN), pay and rate, contracts, medical examinations, the full education history and work history. They can be added when the farm needs them.

### Consequences
- Birthdate, address and contact details are personal information under the Data Privacy Act (RA 10173). Only the Farm Owner sees everyone's; staff see only their own. People are not deleted, so the record stays for the farm's retention needs.
- New tables FpmsPeople, FpmsPersonCredentials and FpmsCredentialTypes come from the model; the farm's list is made on first use, so no data migration is needed.
- The sample farm has six people, three of them linked to the sample accounts, with one TESDA certificate expired and a first aid training expiring soon.

## Decision DEC-245: Feed and pond stock receipts are separate
Status: Accepted
Date: 2026-12-11
Related: DEC-159 (inventory tabs), DEC-163 (one receipt, one line per item), DEC-189 (two categories)

### Context
One stock receipt took any items, so feed and lime could be on the same receipt. Feeds and pond stocks are bought, stored, used (feeding against pond application) and costed differently, and the farm wants their receipts recorded and looked up apart.

### Decision
- Inventory has **Record feed receipt** and **Record pond stock receipt**. Each form offers only the active items of its category, and says where the other kind goes.
- The API refuses a receipt whose items are of both categories, and one whose items do not match the category it was opened for (`Category` on `RecordReceiptLines`).
- A supplier's paper receipt that lists both is entered as two receipts with the same receipt number; lot numbers are unique per item (DEC-83), so this is allowed.
- The Receipts list filters by **Feed receipts** and **Pond stock receipts**.

### Consequences
- Receipts already saved with both kinds keep their lines; only new receipts are checked.

## Decision DEC-246: A stock receipt is one record
Status: Accepted
Date: 2026-12-11
Related: DEC-163 (one receipt, one line per item), DEC-245 (feed and pond stock receipts apart)

### Context
A receipt with several items was saved as one lot per item and listed one row per item, so a three-item receipt showed as three rows. A wrong number, date or supplier had to be fixed on each item, a receipt entered twice could not be removed, and nothing warned when the same paper receipt was entered again.

### Decision
- Lots saved from one receipt share a `ReceiptId`. Lots saved before this are grouped by category, receipt number, date and supplier.
- **Receipts** shows one row per receipt: date and number, items, supplier, amount, and whether its stock is in use. Each row opens the receipt's page with its items.
- **Edit** on the receipt page changes the number, supplier and note on every item. The date changes only while none of its stock has been used or adjusted, because usage is dated after the stock came in.
- **Void** removes a receipt entered by mistake, with a reason, and only while none of its stock has been used or adjusted. Its lots and receipt entries are soft-deleted with the reason.
- The receipt form looks up the receipt number among receipts of the same category when the number is entered, and again before saving. A match shows a warning naming the supplier, with a link to it; the person can save anyway. Feed and pond stock receipts may share a number (DEC-245), so the other category is not counted.
- Wording: the Items tab's button reads **Receipts of this item**; the Receipts subtitle reads "Feed and pond stock receipts, newest first."

### Consequences
- A quantity or amount on a used receipt is still corrected with Adjust stock on the item's lot; the receipt page says so.

## Decision DEC-247: Suppliers are records on Inventory's Suppliers tab
Status: Accepted
Date: 2026-12-11
Related: DEC-246, DEC-207 (one customer per name)

### Context
The supplier was free text on each receipt, so one supplier could be typed several ways, and there was nowhere to keep a supplier's phone or see what the farm bought from it.

### Decision
- A `StockSupplier` has a name, contact person, phone, address and notes. There is one supplier per name, ignoring case and spacing. Suppliers are never deleted and have no active or inactive state: every supplier is offered on a new receipt and keeps its receipts. (Amended 2026-12-11: the inactive state first planned here was dropped at the farm's request; a supplier no longer used simply has no recent receipts.)
- Inventory gets a **Suppliers** tab listing each supplier with its contact details, what it supplies (feed, pond stock), its last receipt and the amount bought. A supplier's page shows what was bought this year and in all, and its receipts.
- The receipt form, and Edit on a receipt, pick the supplier from the list. **New supplier…** takes a name that is added to Suppliers when the receipt is saved. Through the API, a typed name that matches a supplier ignoring case and spacing uses that supplier.
- A lot keeps the supplier's name as well as `SupplierId`; renaming a supplier renames it on its receipts.
- Receipts saved before this get their supplier the first time Receipts or Suppliers is opened: one supplier per name, spelled the way the farm used most.
- Hatcheries stay under Resources: fry sources carry permits and accreditations that feed suppliers do not.

## Decision DEC-248: Accounts and people stay one-to-one
Status: Accepted
Date: 2026-12-11
Related: DEC-244 (personnel profiles), DEC-35 (people are never deleted), D-25 (accounts are deactivated, not deleted)

### Context
DEC-244 linked a person to at most one sign-in account and gave every account without a person a profile made from its name, the next time People or My account was opened. A farm that first added "Jun, caretaker" under People and later made Jun an account under Users then had two Jun profiles, and could not fix it: the account was already linked to the profile made from it, linking it to the right person was refused, and people are never deleted. Marking a person left also left their account able to sign in, and the account was chosen inside the profile form, where a security link was easy to change by accident.

### Decision
- **Users › Add user** has a **For** field: a new person (the default) or someone on People, still working, with no account. Choosing someone fills the name and adds the account to their profile. A person marked Left is refused. Without a person, the account's profile is made in the same save, from its name and role, so new accounts never wait for the lazy step, which stays for older accounts.
- A profile made from an account is marked as a **placeholder** until someone edits it, adds a license to it, or its owner updates their contact details. One made before the flag counts as a placeholder when it was linked from the start, was never changed and holds nothing but a name and position.
- **Link an existing account** on a person's page offers accounts on no one, or on a placeholder. Linking moves the account to this person and soft-deletes the placeholder, with a note naming the account and the person. An account on a profile someone filled in is refused, and is unlinked there first. A person who already has an account is refused until it is unlinked.
- **Mark as left** has **Also turn off their sign-in**, ticked when the person has an active account. It follows the Users rules: never your own account, never the last active Farm Owner. Undo turns the account back on. Marking someone working again does not turn it on; that stays a step under Users.
- The person's page has a **Sign-in account** panel: username, role and whether sign-in is active, with **Manage under Users** and **Unlink**; or, without an account, **Give a sign-in account** (Users › Add user with the person chosen) and **Link an existing account**. The profile form no longer has the account.

### Consequences
- One profile per person, whichever side the Owner starts from, and an existing duplicate is fixed by linking the account to the right person.
- No database migration is committed (migrations are generated in each checkout); `Person.IsPlaceholder` is a new column defaulting to false.

## Decision DEC-249: Ready to harvest on the Harvests page
Status: Accepted
Date: 2026-12-11
Related: DEC-147 (harvest targets and the Overview's upcoming harvests), DEC-57 (withdrawal periods), I-04 (estimates, never automatic decisions)

### Context
The Harvests page listed only harvests already recorded. Which ponds could be harvested next was on the Overview, limited to the next 30 days, so the owner went back and forth before recording a harvest.

### Decision
- `Harvest/GetReadyToHarvest` returns every batch still stocked: pond, batch, cycle, DOC, the latest ABW and its sample date, the target, estimated biomass and survival, kilos already taken by partial harvests, a readiness and an estimated date.
- Readiness is **Ready** when a growth sample of the last 14 days is at the target, **Withdrawal** when it is but a treatment's withdrawal period still runs, otherwise **Growing**. The date is today when ready, the withdrawal end when later, or the maximum-DOC review date, the same rules as the Overview's upcoming harvests (DEC-147), but with no 30-day limit.
- The Harvests page shows the batches at their target, **Ready** and **Withdrawal**, above the recorded harvests, ready ones first, each with **Record harvest** for that batch (filled for a ready batch, outlined otherwise). **Growing** batches are left out of the table; they stay on Batches. The readiness is a badge whose text says it. The table is hidden when no batch is at its target.
- It is a planning aid: the farm confirms the size with a sample before harvesting.
- Amended 2026-12-11: the title counts the rows ("3 ready, 2 in withdrawal") and the table shows the first three, the most urgent by its order. **Show all N** opens the rest in place and becomes **Show fewer**; a separate page was not used, so the recorded harvests stay a short scroll away.
- Amended 2026-12-11, replacing the fixed table and its Show all: the page opens with three cards, **Ready now**, **In withdrawal** and **Next 30 days** (batches still growing with a review date within 30 days). Each card gives the count and a line (the first ponds, or the earliest date) and opens its list below the cards; one list is open at a time, and none at first, so the recorded harvests stay near the top. The open card is marked by a tint, a bottom bar and its action text (**Hide the list**), not by color alone. `?ready=ready|withdrawal|soon` opens a card.
- The Overview's **Upcoming harvests** table is removed; the Overview keeps one line, "Harvests · 3 ready to harvest · 2 in withdrawal · 1 in the next 30 days", that opens Harvests with the first non-empty card open. It reads `Harvest/GetReadyToHarvest`, so both pages count the same batches. `Dashboard/Get` no longer returns an upcoming harvests list; the date rules of DEC-147 (target reached, maximum-DOC review, never before a withdrawal period ends) are tested on `GetReadyToHarvest`.

---

## Decision DEC-250: The Pond activity form says what each activity covers and what to write for it
Status: Accepted
Date: 2026-12-11
Related: DEC-91 (pond activity log), DEC-106 (Record operations layout)

### Context
The Pond activity form had four small buttons (Water exchange, Aeration, Pond cleaning, Other), one hint under them, and a general Notes box in a separate panel with one example. A caretaker could not tell what Aeration or Pond cleaning was meant for, whether lime counted, or what to write in the notes for anything but a water exchange.

### Decision
- One panel holds the whole entry: a line saying what a pond activity is, and that a product put in the pond (lime, a probiotic) goes under Pond application.
- The activity is a set of tiles, the same as the record types above it, each with an icon and a line on what it covers: water exchange (old water out, new water in), aeration (aerators run outside the usual hours, or added), pond cleaning (sludge, algae or debris taken out; screens and trays cleaned), other (other work, such as fixing a gate or a dike).
- The details field appears once an activity is chosen. Its label, example and hint follow the activity: how much water and why; which aerators and how long; what was cleaned (dead shrimp found go under Mortality); what was done (required for Other, as before).
- The details are still stored in the log's notes; no field or rule changes on the server.
- Amended 2026-12-11: Mortality follows the same pattern. The count comes first, with a hint on what to count, then the cause as tiles that say when each applies (disease signs; after a water-quality swing; birds, molting, handling or another cause). The disease name and the described cause are asked for as before.

### Consequences
Positive:
- The right activity is picked without asking, and the notes carry the amount, the hours or the reason that make the log useful later.

Negative:
- The amounts stay free text in the notes, so they cannot be totalled. Separate fields (water share, aerator hours) would need a schema change.

---

## Decision DEC-251: CSV exports use the words on screen
Status: Accepted
Date: 2026-12-11
Related: AC-27 (CSV for Excel), DEC-91, DEC-250

### Context
The CSV builder wrote a choice by its code name, so the Logs export said `PondActivity`, `ChemicalApplication` and `activity: WaterExchange`, the Harvests export said `Total` for a final harvest, and Ponds said `SemiIntensive`. The owner opens these files in Excel and shares them; the words did not match the pages.

### Decision
- `CsvLabels.Of(value)` (Capstone.Application/Common) gives the words for a choice: the log type as the logbook names it (Pond application, Pond activity), the harvest type Final, the mortality cause Other, the old post-production steps Black soil removal and Sun drying, Semi-intensive, Super-intensive, HDPE-lined and Failed cycle. Any other choice is its name split into sentence case (Water exchange, Water quality, Partial).
- The CSV builder writes every choice cell through it, and the Logs export's details column uses it for the mortality cause and the activity.
- The words are copied from the client's labels (labels.ts); a new label that differs from its name is added to both.

### Consequences
Positive:
- A CSV reads the same as the page it came from.

Negative:
- The words live in two places (labels.ts and CsvLabels), so a rename has to be made in both.

---

## Decision DEC-252: A batch is shown as its pond and cycle; the tally sheet traces back on paper
Status: Accepted
Date: 2026-12-11
Related: DEC-83 (harvest lot code), DEC-84 (lot trace), DEC-82 and DEC-231 (tally sheet), DEC-224

### Context
A batch code is the cycle code and a letter in stocking order (`2026-09-SNA-01-A`). Pages showed it as "Batch A" beside the pond, or the whole code beside the pond and the cycle. The letter only stands for the pond, so it repeated what was on screen and meant nothing to the farm. The owner asked whether the batch should instead come from the harvest lot code; the adviser's lot code format (`YY-A-LL-FF-PP-HH`) is to stay as given.

The printed harvest tally sheet showed the pond and the lot code only, so a paper copy could not be traced to its fry without the system.

### Options considered
1. Build the batch code from the lot code (its first five parts plus a crop number) and make the lot code the batch code plus a harvest number: one more part than the adviser's format.
2. Keep the batch code in the lot code's six slots with a crop marker (`26-1-06-01-02-C1`) and keep the lot code as given: lots share the batch's first five parts.
3. Keep every stored code, and show a batch as its pond and cycle (chosen).

### Decision
- Stored codes do not change: batch codes stay cycle code plus letter, lot codes stay in the adviser's format.
- A batch is shown as its pond and cycle, "EP-01 · 2026-09-SNA-01" (`batchName`, `batchCycle` in labels.ts). Where the pond and the cycle are already on screen the batch code is not repeated: lists show the pond tag and the cycle, column titles read "Pond · cycle", the batch page title is pond · cycle, pickers drop the batch-code hint.
- Traceability rests on the records, not the name: the lot code points to a pond and a harvest; the pond holds one batch at a time, so the lot leads to one batch, its cycle and its fry delivery. The lot trace (DEC-84) walks that chain.
- The interface says so in words: a batch is labelled **Batch (pond · cycle)** in column titles, the tally sheets and the trace report; the batch page's subtitle reads "Batch, traced by its pond and cycle"; the lot trace explains that the lot code gives the pond and its harvest number, and the pond held one batch on the harvest day, so the lot traces to that batch and its fry.
- The harvest tally sheet prints the batch (pond · cycle) and the fry source (hatchery, fry receipt number, SFSC number) beside the lot code, in place of the pond number alone (`TallySheet.GetPrint` returns them), so the paper copy traces to the fry on its own.

### Consequences
Positive:
- Pages name a batch the way the farm does, and the adviser's lot code is unchanged.
- A tally sheet alone answers which crop and which fry a lot came from.

Negative:
- The full batch code is still the key in exports, the trace report and tooltips, so it appears there.

## Decision DEC-253: Deployment safeguards from the pre-release review
Status: Accepted
Date: 2026-12-11
Related: DEC-37, DEC-44, D-24

### Context
A review for deployment found settings that were correct in a Codespace but not on a farm server installed from the runbook:
- Without `SystemAdmin:InitialPassword`, the System Administrator was created with the development password from `docs/dev-accounts.md` and was not asked to change it.
- `ng build` with no configuration built the development client, whose sign-in page offers the development accounts.
- Read-committed snapshot was switched on only by `.devcontainer/start-fpms.sh`, and nothing set the FULL recovery model since migrations stopped being kept in git, so the 30-minute log backups failed on a new install.
- The production log level was DEBUG, and responses carried no hardening headers.

### Decision
- **The development admin password only in development.** The seed refuses to create the System Administrator without `SystemAdmin:InitialPassword` unless the environment is Development or the sample farm is being seeded. The Migrator stops with a message naming the setting, as the API already does for the JWT key.
- **`ng build` builds production.** `production` is the build's default configuration; `ng serve` uses `development`.
- **The Migrator sets the database options** on every run, after the migrations: read-committed snapshot on and the FULL recovery model, each only when it is off. It prints the result.
- **Production logs at INFO.**
- **Every response** carries `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer`.
- The runbook gains the steps for building the release package (client address in `appconfig.production.json`, publish, `wwwroot`, Kestrel endpoint) and a step to turn off farm registration once the farm's account exists.

### Consequences
- A farm install with no initial admin password fails at the Migrator instead of creating a known one. Codespaces are unaffected (`start-fpms.sh` always sets the password).
- Running the Migrator ends every other session on the database for a moment, the first time read-committed snapshot is switched on. The release steps already stop the API first.
- Development databases also use the FULL recovery model, as they did when the migration set it.

## Decision DEC-254: A water-quality alert ends when its batch leaves the pond
Status: Accepted
Date: 2026-12-11
Related: DEC-150, DEC-243

### Context
DEC-150 keeps an out-of-range reading Open until a later in-range reading of the same parameter on the same batch. After a Final harvest, a failure or Close Batch no reading can be recorded on that batch, so an alert still open at that moment stayed Open for good. It stayed on the dashboard until twelve newer alerts pushed it off, and **Record action taken** still wrote to the batch after it was closed, although a closed batch is read-only.

### Decision
- An unresolved alert on a batch that is no longer Stocked is **Ended**. Order of statuses: Voided, Resolved, Ended, Action taken, Open.
- The dashboard lists alerts of Stocked batches only. Daily log status already did.
- **Record action taken** is refused once the batch is not Stocked: "The alerts in this entry ended when the shrimp left pond EP-01, so no action can be recorded on them now."
- The log entry shows Ended alerts as "Ended without a follow-up reading: the shrimp have left this pond." and offers neither the action note nor **Record follow-up reading**.
- Ended is worked out when read, never stored: voiding the Final harvest (DEC-243) returns the batch to Stocked and its alert to Open.

### Consequences
- Action notes recorded before the harvest stay on the entry and in reports.
- Historical out-of-range markers and the water-quality exceptions report are unchanged.

## Decision DEC-255: A stock receipt is reviewed as a table of its items and opens on its own page once saved
Status: Accepted
Date: 2026-12-11
Related: DEC-116, DEC-194, DEC-246

### Context
The review before saving a feed or pond stock receipt (DEC-116) listed every field of every line in one run: Item, Quantity, Counted in, Amount, Expiry date, then Item again for the next line, under no heading. On a three-item receipt nothing showed where one item ended, and the total was not shown. After saving, the page stayed on the Inventory list with a short note, so checking the saved receipt against the paper took a trip to Receipts.

The duplicate-number check (DEC-246) also never ran: the client asked for `FindSameNumber` with GET, and ASP.NET Boilerplate serves only methods named `Get…` as GET, so every receipt number showed "An error has occurred" when its field lost focus.

### Decision
- The review dialog can show a table (`ReviewTable`, given by a form's `fpmsReviewTables`), after the field rows. A dialog with a table is 760px wide; on a phone each row becomes a card, as tables do elsewhere.
- A receipt's review shows **Receipt total** and **Items** at the top, then **Receipt** (number, date, supplier, note), then **Items on the receipt** as a table in the paper's columns: Item, Quantity ("12 bags · 600 kg"), Amount, Unit cost ("₱5.50/kg"), Expiry, with a **Receipt total** row when there is more than one item. Figures and dates stay on one line.
- The Note field moves up to the receipt's details, above the items, so the form reads in the same order as the review.
- Saving opens the receipt's page (DEC-246). In the log drawer the page stays where it is. `RecordReceiptLines` returns each lot's `ReceiptId` for this.
- The duplicate-number check is `StockReceipt.GetSameNumber`.

### The same layout on the other review steps
- Four more forms show their lists as review tables:
  - **Fry order**: planned destination ponds (Pond, Planned PL, and the planned total against PL ordered).
  - **Pond application**: products applied (Product lot, Quantity).
  - **Harvest**: not-sold entries (Reason, Kg, Note, total).
  - **Farm settings**: the Base-[grams] prices. A changed value shows its old value ("₱210.00/kg → ₱215.00/kg"), a Change column reads New, Changed or No change, and the title counts removed prices. Before, removing a price never showed in the review.
- On an existing record a table appears only when its list changed, and then counts as a change, so editing only a list still asks for review.
- Figure columns stay on one line; text columns (item names, notes) wrap.
- The sale's own **Check before saving** panel follows the same layout:
  - figure tiles: Total amount, Kg sold, Payment;
  - a **Sale** section: customer, sale date, what was handed over, the payment made now, and the balance due date;
  - **What was sold**, a table of the lines: harvest and lot, containers, kg, price and its terms, amount, and a total row.

## Decision DEC-256: Fry are counted on arrival as a total or bag by bag

**Status:** Accepted (2026-12-11)

**Context.** The adviser asked for the bags to be recorded when fry arrive. Hatcheries pack PL in oxygenated bags with the count per bag on the label or receipt. Some farms count each bag; others only have one number. A delivery kept only PL counted, so the bags were not on record.

**Decision.**
- A delivery keeps how the fry were counted (`CountMethod`: Total, or PerBag shown as **Count each bag**), and the bags received. Counted bag by bag, it keeps one row per bag (`FryDeliveryBag`: bag number, PL counted) in its own table, so 5 bags and 1,000 bags are the same shape.
- **Total count**: PL counted as typed; bags received is optional, for the record.
- **Count each bag**: the bags received give that many rows, numbered 1, 2, 3… by the app. Each row is typed with the PL counted in it, and PL counted is their sum. The rows start **empty**. They are not filled with the hatchery's count per bag: a form that starts full can be saved without counting, and the count would then be the hatchery's label, not the farm's. PL counted stays empty until every bag has a count.
- The server checks the bags (numbered 1 to the bags received, once each; 1 to 10,000,000 PL each; at most 1,000 bags; the total within 10,000,000), works out PL counted as their sum and ignores a typed figure. To overrule it, the farm chooses Total count.
- The review before saving shows the count as a table (counted as, bags received, PL counted, against the PL ordered) and, counted bag by bag, a second table with one row per bag (bag no., PL counted) and the total under it. A column comparing each bag with the packed count was tried and removed: the farm does not check bags against the label. The PL packed per bag (from the bag label) was taken out for the same reason. On an edit the tables appear only when the count changed.
- The same choice is on Receive fry, a delivery recorded at the gate and the delivery's edit form (one shared component, `fpms-fry-count`). A request without a method (an older client) leaves the bags as they were. Taking back Received clears them. After Finish stocking the count is fixed, as before.
- Not chosen: a sample of bags averaged over the bags received, and bags × PL per bag worked out without counting. Both were tried; three ways to count with editable bag numbers was confusing.

- The delivery page lists the bags on its **Bags** tab (bag no., PL counted, total) (DEC-258).
- Wording on the page: the undo action is named for the step it undoes (**Undo receiving**, **Undo rejection**, **Undo cancellation**) instead of "Take back the last step", and says what it changes. The history note reads "Undone: reason". The Steps panel is **Status** (now a timeline, DEC-257); "PL short" is **PL not stocked**.

**Consequences.** Older deliveries read as Total count with no bags. Reports keep using PL counted; the bags are on the delivery page.

## Decision DEC-257: A fry delivery's status is a vertical timeline with each step's action on it

**Status:** Accepted (2026-12-11)

**Context.** The delivery page showed its steps as a row of dots, with the actions under the row, **Stock a batch from this delivery** far down under the Delivery form, Finish stocking as a separate panel, and a History panel beside the form. The undo action ("Take back the last step") did not say what it undid. Finish stocking, a real step, was not on the row.

**Decision.**
- The **Status** panel is a vertical timeline: **Ordered** (when the delivery was an order), **Received**, **Stocked**, **Stocking finished**. A rejected or cancelled delivery ends at **Rejected** or **Cancelled**, with its reason, and the steps it never reached are left out.
- Each step shows when and by whom it was recorded and what it holds: PL ordered and the expected date; PL counted and the bags; PL stocked and the cycle; what was not stocked and why. Notes recorded with a step are shown under it.
- The next step is marked **Next** and carries the action that completes it: **Receive fry** (with **Cancel order**), **Stock a batch** (with **Reject fry**), **Finish stocking** (with **Stock more ponds** while PL are left). One primary button at a time. The undo action sits on the latest step it would undo, named for it (**Undo receiving**, **Undo rejection**, **Undo cancellation**). The reason form and the Finish stocking form open under their step.
- States are not colour alone: a done step has a green dot with a tick, the next step an outlined blue dot and the word "Next", a step to come a grey outline, an ended delivery a red dot with a cross and its word. Brand colours are not used (DEC-151).
- Beside the timeline (1280 px and wider; below it, under it) is what the delivery holds: its **Bags** (DEC-256) or an order's **Planned destination ponds**. Without either, the timeline takes the width.
- The History panel and the summary's "Stocked into cycle" and "Stocking finished" notices are removed: the timeline shows the same dated steps, people and notes. Documents sit beside the Delivery form.

**Consequences.** The page reads top to bottom as the delivery happened, and the next thing to do is on the step it completes. The panel is taller than the row of dots; removing History and the notices keeps the page about the same length.

## Decision DEC-258: The fry delivery page is in tabs

**Status:** Accepted (2026-12-11)

**Context.** With the timeline (DEC-257), the bags beside it, the Delivery form, Documents and the planned ponds all on one page, a received delivery became a long page of panels side by side. The farm looks at one of them at a time: what happens next, the delivery's details and papers, or the bags.

**Decision.**
- The summary figures stay at the top. Under them the page has tabs: **Status** (the timeline, DEC-257, now left to right from 768 px and top to bottom on a phone; DEC-257's vertical layout on wider screens is replaced), **Delivery and documents** (the Delivery form with Documents beside it from 1280 px), **Bags (N)** when the fry were counted bag by bag (DEC-256), and **Ponds (N)** when ponds were stocked from it or planned for it (DEC-260). A tab with nothing in it is not shown.
- The page opens on **Status**. The open tab is kept in the address (`?tab=delivery`), so a refresh or a shared link opens the same tab; an unknown or empty tab falls back to Status. Receive fry from the list opens on Status.
- The reason form (reject, cancel, undo) and the Finish stocking form open under the timeline, at full width.
- On Stocking finished, what was not stocked is a short list, one line per reason with its PL in bold and its note under it, instead of one run-on line.
- The tab bar's look (`.fpms-tabs > button[role=tab]`) moves to the shared styles, the same as the pond and batch pages: the open tab is underlined and bold, so it does not rest on colour alone.
- DEC-257's "beside the timeline" layout is replaced: the bags and planned ponds have their own tabs.

**Consequences.** Each tab is short and holds one thing. Something on another tab is one tap away, and the tab labels carry the counts (Bags (6)) so nothing is hidden without a sign that it is there.

## Decision DEC-259: Finish stocking records the PL not stocked with a typed reason

**Status:** Accepted (2026-12-11); amends DEC-63

**Context.** Finish stocking (DEC-63) asked the Owner to split the PL not stocked by reason (dead on arrival, discarded, returned, count difference), and the form started with the whole remainder filled in as Dead on arrival. The farm does not count dead or discarded fry: it knows only PL counted and PL stocked. The split was guessed, and the prefilled Dead on arrival put figures nobody counted into the records.

**Decision.**
- The form shows the sum: PL counted − PL stocked = **Not stocked**. The figure is worked out, not typed. "Not stocked" says what happened without claiming the fry died, and is the same word as the delivery's Not stocked figure.
- When some PL were not stocked, a **Reason** is required, typed in the farm's words ("some dead in two warm bags; weak PL discarded"), at least 3 characters. No reason list and no lines to add. When every PL was stocked, the form says so and only asks to confirm.
- It is stored as one FryDeliveryShortfall with the new reason **LeftOver (5)**, shown as Not stocked, and the typed reason as its note. The server refuses a LeftOver line without a reason. Stocked + not stocked = PL counted still holds.
- The timeline's Stocking finished step reads "3,750 PL not stocked" with "Reason: …" under it. Older records split by reason (1 to 4) are still shown as their list.

**Consequences.** The record holds only what the farm knows. The reports cannot split losses by cause; the typed reason keeps the story.

## Decision DEC-260: The fry delivery shows where its fry went

**Status:** Accepted (2026-12-11); amends DEC-258

**Context.** A delivery is often split across several ponds, but its page showed only the PL stocked and a link to the cycle. Which ponds got the fry, the first thing asked when a hatchery batch turns out weak or sick, took a trip to the cycle. The Planned ponds tab showed an order's plan, not what happened.

**Decision.**
- The **Planned ponds** tab becomes **Ponds (N)**: one row per batch stocked from the delivery (pond, batch, stocked on, PL stocked, Stocked), oldest first, then an order's planned ponds not stocked (Reserved or Released). With a plan, a **Planned PL** column sits beside PL stocked, so a pond given a different amount than planned shows. The foot gives the ponds stocked and PL stocked of PL counted. A row opens its batch (or the pond, for a plan not stocked).
- The API's delivery detail returns `StockedBatches` for this.
- While a delivery is partly stocked and not finished, the header carries a gold **"3,855 PL left to stock"** badge beside Delivery and Stocking. The words carry the state, not the colour.

**Consequences.** A delivery's ponds are one tab away from the delivery. The badge flags the open delivery that still needs Stock more ponds or Finish stocking.

## Decision DEC-261: Planned ponds are a guide, not a lock

**Status:** Accepted (2026-12-11); amends DEC-224 and the planned-pond reservation rules

**Context.** An order could reserve destination ponds with a planned PL. A review found: a pond could be planned whatever its readiness; the plan could not be changed after the order was saved, nor at all once the fry were received; while any planned pond was open, stocking any other pond was refused, so a planned pond that was not ready on the day blocked the delivery; Stock a batch ignored the plan; and Finish stocking left planned ponds that were never stocked reserved for good, blocking them for every other delivery.

**Decision.**
- **Who can be planned.** A pond is planned once its preparation has started (being prepared or prepared), it is in use, and it has no open batch. A pond nobody has started preparing is not offered and is refused. Stocking still needs the pond prepared (unchanged). The plan shows each pond's state: Prepared, Being prepared, or Not being prepared (its preparation was removed).
- **Changing the plan.** The delivery's **Ponds** tab has **Plan ponds** / **Change plan** while it is an order or received and stocking is not finished. Ponds already stocked keep their plan; the rest is replaced. The total may not exceed the PL ordered (an order) or the PL left to stock (received). The plan is no longer sent with the Delivery form. API: `UpdatePondPlan` (PUT).
- **Stocking.** Stock a batch starts from the plan: the planned ponds that are prepared come chosen with their planned PL, tagged **Planned · 60,000 PL**, once per delivery so edits survive going back and forth. A planned pond still being prepared is named with what to do. A pond outside the plan can be stocked (noted "Not in this delivery's plan"); a pond planned for another delivery cannot be chosen.
- **Finish stocking** releases the planned ponds not stocked. Cancel and reject release them as before; undo restores them.
- An overdue order keeps its ponds; the overdue reminder (DEC-185) already asks for it to be received or cancelled.

**Consequences.** The reservation still stops two deliveries claiming one pond, but the farm is never stuck because the day went differently from the plan, and no pond stays reserved after its delivery is closed.

## Decision DEC-262: Actions record when they were done

**Status:** Accepted (2026-12-11)

**Context.** Running the MSU demo with past dates showed five actions stamped with the moment the button was pressed: Mark prepared, Finish stocking, Record action taken on a water-quality alert, Close batch and Close cycle. A farm writing up a paper record later, or catching up after a power cut, got today's date on a pond prepared in September, an alert acted on at 03:00 shown at the time of typing, and a cycle closed months after its last harvest. Every other record (entries, stocking, harvests, payments) already takes the time it happened.

**Decision.**
- Each of the five asks for the time: **Prepared on**, **Finished on**, **Action taken at** and **Closed on** (batch and cycle). It starts at now, so the usual case is one tap, and a past time can be typed.
- The time is never in the future (five minutes of clock difference allowed) and never before the record it follows: the last preparation entry, the last stocking from the delivery, the reading the action answers, the batch's last harvest, and the last batch closed in the cycle. The server checks both and says which limit was crossed, with its date.
- The API takes an optional time on each input (`PreparedAt`, `FinishedAt`, `ActedAt`, `ClosedAt`, ISO with offset); left out it is now, so older clients keep working. Mark prepared now takes `MarkPreparedInput` (the pond id and `PreparedAt`).
- Mark prepared asks in the preparation panel, like Reopen and Abandon, instead of a confirm dialog that had no room for the time.
- Who did it is unchanged: the signed-in person.

**Consequences.** Records written up later read in the order the work happened, the demo can be recorded with real past dates, and the days-prepared and closing dates in reports are the farm's, not the typist's.

## Decision DEC-263: A staff account's email is optional

**Status:** Accepted (2026-12-11)

**Context.** Adding Al, a technician, in the MSU demo stopped at a required email address. The app sends no email (the farm network has no Internet, and passwords are reset by the owner), many farm workers have none, and the field was being filled with made-up addresses. ABP's user record still needs a unique email.

**Decision.**
- **Email** on Add account and Edit account is optional, with the hint "Optional. The app sends no email; this is for your records."
- Left empty, the account is stored with a placeholder, `username@<tenant id>.fpms.local`, unique per farm and never delivered anywhere (`FarmProvisioningManager.EmailOrPlaceholder`).
- The account list and the edit form show no email for a placeholder (`ShownEmail`), so it is never mistaken for a real one. Typing an email later replaces it; clearing it brings the placeholder back.

**Consequences.** A farm can add workers without an address, and the records hold only real emails. Nothing depends on the email being reachable.

## Decision DEC-264: The activity log in plain words

**Status:** Accepted (2026-12-11)

**Context.** The owner's activity log showed what the audit system stores: "Log · Create", "Feeding · SaveSheet", and data changes as raw property dumps with GUIDs, `RowVersion`, `TenantId`, audit columns and UTC timestamps. An owner checking who changed a harvest could not read it.

**Decision.**
- `ActivityWording` (Application, ActivityLogs) turns the stored names into words, in one place: the area ("Feeding", "Harvests"), the action as a verb ("Added", "Changed", "Removed", "Saved a feeding sheet"), the record ("Harvest", "Fry delivery") and the change type.
- A data change lists only what a person would recognise: Id, TenantId, RowVersion, the audit fields, ClientRequestId and any property ending in Id that holds a GUID or number are left out. Names lose their "Utc" ending and are split into words; times are shown in farm time ("Sep 13, 2026 7:30 AM"), dates as "Sep 13, 2026", and true/false as Yes/No.
- The record-type filter uses the same words. The stored audit rows are unchanged; only how they are read changes.

**Consequences.** The activity log can be read without knowing the database. New entity or method names read sensibly by default (split into words); a name that reads badly gets a line in `ActivityWording`.

## Decision DEC-265: A fry delivery's farm reference

**Status:** Accepted (2026-12-11)

**Context.** A fry delivery was known only by the hatchery's receipt number ("DR-260914", "SNA-DR-0912"). Each hatchery numbers its receipts its own way, so the numbers did not say where the fry came from or when, and they were hard to remember when picking a delivery to stock from or tracing a batch back to it. The receipt number is the hatchery's document and has to stay as printed.

**Decision.**
- When the fry arrive (Receive fry, or a delivery recorded at the gate), the delivery gets a **farm reference**: the hatchery's short code and the arrival's farm date as YYMMDD, `SNA-260913`. A second delivery from the same hatchery that day is `SNA-260913-2`, and so on (`FryReference.For`).
- An order has no reference until its fry arrive. Undo receiving clears it. Correcting the hatchery or the arrival date gives the delivery the reference for the new ones; a correction that keeps both keeps it.
- The hatchery's receipt number is kept as typed and shown beside the reference: "SNA-260913 · receipt SNA-DR-0912".
- The reference leads where a delivery is named or picked: the deliveries list (with the arrival date and time), the delivery page's title, Stock a batch's delivery choice ("arrived Sep 13, 2026 5:30 AM"), the cycle and batch pages, the Overview's Finish stocking row and the trace report's fry source. The list's search finds it.
- Deliveries recorded before this have no reference and are shown by their receipt number, as before.

**Consequences.** A delivery reads as where and when the fry came from, without opening it. The reference is unique per hatchery and day, not a document number; nothing printed for the hatchery changes.

## Decision DEC-266: References as reference chips

**Status:** Accepted (2026-12-11)

**Context.** Identifiers were shown in several ways: links, bold text, a monospace line, a pond-style tag, or text with non-breaking hyphens that broke search after copy and paste (finding 56 of the MSU demo run). People could not tell at a glance which text was a code they could look up or open.

**Decision.**
- `<fpms-ref [text] [link] [queryParams] [title]>` (`shared/fpms/ref.component.ts`, in `FPMS_IMPORTS`) shows a reference as a **reference chip**: monospace, a light tint with a hairline border, on one line, with the hyphens as typed. With a link it opens the record (a cycle, a sale, a lot's trace, a fry delivery); without one it is plain text. An empty reference shows a dash.
- Styles are `.fpms-ref` in `pages/_shared.less`, from the design tokens only. Hover and focus follow the link styles; motion respects reduced motion.
- Used first for cycle codes (cycles, batches, harvests and deliveries lists), lot codes (harvests and sales lists), dispatch receipt numbers (sales list) and fry delivery references. Pond codes keep their pond tag (`.fpms-pond-tag`), which is a place, not a record number. Printed sheets keep their own type.

**Consequences.** A code looks the same wherever it appears, can be copied into search, and opens its record where it has one. New screens use `<fpms-ref>` for references instead of their own styling.

## Decision DEC-267: A customer's price terms for new sales

**Status:** Accepted (2026-12-12)

**Context.** A new sale started with the terms last used with the customer, else the farm's first Base-[grams] price. A customer's first sale, and a customer who always buys on one price (a processor on the Processing plant price), started at the farm's first price, Base-10, and the price had to be changed by hand each time (MSU demo run, finding 47).

**Decision.**
- The customer's form has **Price terms for new sales**: one of the farm's active Base-[grams] prices from Farm settings, or **None**. The customer's page shows it.
- A new sale for the customer starts with that price. Without one, it starts as before: the terms last used with the customer, else the farm's first price. Each sale can still change its terms; nothing already sold changes.
- The customer keeps the price's id. A price that is taken out of Farm settings or switched off is no longer offered; the customer's page says "No longer in Farm settings" until another is chosen. Saving a price that is not one of the farm's is refused.
- `GetCustomerPriceTerms` returns the chosen price's id (`DefaultPriceTermsId`) beside the last terms.

**Consequences.** A regular customer's sales start on their agreed price, including the first one. The choice is per customer, set by the Owner on the customer page.

## Decision DEC-268: Tabs on the person, sale and hatchery pages

**Status:** Accepted (2026-12-12)

**Context.** The batch, fry delivery and pond pages show one thing at a time in tabs (DEC-258). Three more pages stacked several sections that serve different jobs. The person page had eight panels, with licenses beside the personal details. On the sale page a long tally pushed the payments down. On the hatchery page the deliveries sat beside the accreditation history and its papers.

**Decision.**
- **Person:** Details (personal, work, highest education, emergency contact and notes, in two columns), Licenses and certificates (with their number), and Sign-in account. The license expiry alert opens the Licenses and certificates tab.
- **Sale:** Tally (with the number of containers or boxes) and Payments (with their number). The figures stay above the tabs and the details stay beside them.
- **Hatchery:** Fry deliveries (with their number) and Accreditation and documents. The figures stay above the tabs and the details stay beside them. The deliveries show the farm reference (DEC-265).
- As on the other tabbed pages, the open tab is kept in the address as `?tab=`, so a refresh or a shared link opens the same tab. The first tab opens by default. The "Mark as left" form and the left-farm notice stay above the person's tabs.
- **The cycle page is not tabbed.** Its batches table, fry delivery facts and reopen history are short, and the batch pages already hold each batch's harvests and sales. Tabs are added when the cycle page gathers the whole cycle's harvests, sales and finance in one place.
- Panels stacked in a side column are spaced by the column's gap only; the stacked-panel margin (DEC-180) no longer adds to it there.

**Consequences.** Each of these pages opens on its main content, and the rest is one click away at the top. Information that was visible at a glance, such as a person's licenses next to their details, now takes a click.

## Decision DEC-269: The cycle page links to Cycle finance

**Status:** Accepted (2026-12-12)

**Context.** DEC-268 kept the cycle page as one page. A cycle-wide view of harvests and sales would repeat each batch page's Harvests tab and the Finance report's page for the cycle (`/app/reports/finance/:cycleId`, DEC-167). Nothing on the cycle page led to that Finance page.

**Decision.**
- The cycle page's header has a **Cycle finance** button for anyone who can see reports (`Farm.Reports`). It opens the Finance page for that cycle: its sales, direct costs, margin, cost per kg, what is collected and still owed, and the breakdown by batch. A running cycle's figures are provisional there, as in the Finance report.
- Opened this way (`?from=cycle`), the Finance page's back link returns to the cycle. Opened from Reports, it still leads back to Finance.

**Consequences.** The whole cycle's money is one click from the cycle without a second copy of those figures to keep in step. Farm technicians, who cannot see reports, do not get the button.

## Decision DEC-270: Only a Farm owner or Farm technician signs in

**Status:** Accepted (2026-12-12). Extends DEC-248.

**Context.** The app has two account roles, Farm Owner and Farm Technician. A person's page still offered **Give a sign-in account** to anyone on People, such as a harvest helper, a caretaker or a guard. Users › Add user also listed everyone without an account, and its role was chosen apart from the person's position, so a Caretaker could become a Farm Owner.

**Decision.**
- Only a person whose position is **Farm owner** or **Farm technician** can have a sign-in account. The position is free text, so it is matched trimmed and ignoring case. The rule is in `AccountPosition` (Core).
- The role follows the position: Farm owner gives Farm Owner, Farm technician gives Farm Technician.
  - **Users › Add user** lists under **For** only people with one of those positions. When one is chosen, the role is shown as their position's and cannot be picked. The server refuses anyone else and ignores any other role sent.
  - **A new person** keeps the Role choice; their profile's position follows it (as in DEC-248).
- **Changing the role under Users** changes the person's position to match.
- **For someone with an account, the position is fixed.** The person form shows it read-only ("Follows their sign-in role. Change it under Users."). The server refuses a position that would not give their role.
- **Link an existing account** offers only accounts with the role the person's position gives. The server refuses a person who cannot sign in, and an account of the other role. Unlinking is always allowed.
- **The person's Sign-in account tab:**
  - For someone who cannot sign in, it says why ("Marites is a Harvest helper. Only a Farm owner or Farm technician has a sign-in account. To give one, change the position with Edit.") and offers no button.
  - For someone who can, it names the role they would get.
- `PersonDto` and `PersonListDto` carry `SignInRole` (null when the person cannot sign in), and `AccountChoiceDto` carries `RoleName`. The client never repeats the text match.

**Consequences.**
- Accounts that exist are kept. The rule applies to new accounts, links and position changes.
- The sample farms' account holders are already Farm owners and Farm technicians.
- A Farm manager who should sign in is recorded as a Farm owner or Farm technician.

## Decision DEC-271: A fry delivery on one line where another record mentions it

**Status:** Accepted (2026-12-12). Builds on DEC-265.

**Context.** Hatchery names can be long, for example "Gensan Shrimp Hatchery (Charoen Pokphand Foods Philippines Corporation)". Where a batch or the Overview mentioned a fry delivery, the name took more room than the reference, which already starts with the hatchery's code.

**Decision.**
- **Batch page (Fry delivery row) and the Overview's "Fry delivery with PL not stocked":** the delivery reads `SNA-260914 · Sep 14, 2026 5:00 AM · receipt DR-260914`. The hatchery's full name shows when the reference is pointed at.
  - A delivery without a reference starts the line with the hatchery's code.
  - Each part stays on one line when the text wraps.
- **Cycles list:** the reference alone, without the code repeated before it.
- **Stock a batch keeps its layout:** the reference with how long ago it arrived, then the hatchery's name, arrival time and receipt, then the PL left. The person choosing a delivery reads the name there.
- **The full name also stays** on the delivery's page, the fry deliveries list, the hatchery page and the printed and trace documents.
- `fryDeliveryText` and `fryDeliveryParts` in `labels.ts` build the line. `BatchDetailDto` adds `HatcheryShortCode`, `FryReceivedAtUtc` and `FryDeliveryDate`; `OpenDeliveryDto` adds `HatcheryShortCode` and `ReceivedAtUtc`.

**Consequences.** One way of writing a delivery across these places, and no long hatchery names in them.

## Decision DEC-272: A person and their sign-in account agree

**Status.** Accepted (2026-12-12). Extends DEC-248 and DEC-270.

**Context.** DEC-270 lets only a Farm owner or Farm technician sign in, and reads that from the position, which was free text with suggestions. A typo ("Farm techician") quietly took away the right to sign in, and "caretaker" and "Caretaker" showed as two positions. A review of other places where a person and their account hold the same fact found two more:
- The name is kept twice: People shows the person's name, while batches, logs and Users show the account's. Renaming one never renamed the other (DEC-248).
- Users could turn on the account of someone People marks Left.

Checked and left as they are:
- Batch technicians are chosen from active accounts only (DEC-127), so someone whose account is off is not offered.
- Inventory units, lot-code places and hatchery codes are already chosen from lists or validated.
- A sale payment's method is free text, but no rule reads it.
- The farm profile's country decides whether the Philippine postal-code check runs. It is matched ignoring case; a farm writing "PH" skips the check. This is minor and unchanged.

**Decision.**
- **Position is a list** (`fpms-select`) on the person form:
  - first, under "Can have a sign-in account", Farm owner and Farm technician;
  - then the farm's other positions and the suggestions, once each ignoring case, in alphabetical order;
  - then **Other…**, which shows a text box for a new position.
  - A stored position that matches an entry ignoring case selects it. The list stays locked for someone with an account (DEC-270).
  - `Personnel/GetPositions` returns the list in that order.
- **One spelling.** `Personnel/Save` stores a position that gives a role as "Farm owner" or "Farm technician". Any other position keeps the spelling already used on the farm, or that of a suggestion, when it matches ignoring case.
- **One name.** Saving a person, or linking an account to them, sets the account's first name and surname to theirs. `FarmUser/Update` sets the linked person's first and last name to the account's. Middle name and suffix are on People only.
- **Left means off.** `FarmUser/SetActive` refuses to turn on the account of a person marked Left: "Jun Dela Cruz is marked Left on People. Mark them Active on their page first, then turn the account on." Marking someone Active still never turns their account on (DEC-248). Undo after marking someone left now restores the person first, then the account.
- `fpms-select` gains a `describedBy` input, so a hint is read out with the trigger.

**Consequences.**
- Existing data is not rewritten. A misspelled position stays until the person is next saved, and names that differ now agree after the next save on either side.
- Platform account recovery (System admin) can still turn an owner's account on. That path is for a locked-out owner, not for people who left.

## Decision DEC-273: Stock application is the one name for applying Pond Stocks

**Status:** Superseded by DEC-276 (2026-12-15). Originally accepted the same day. Renames the label chosen in DEC-189; DEC-57 and DEC-251 otherwise stand.

**Context.** DEC-189 split inventory into Feed Stocks and Pond Stocks and called the log of Pond Stocks put into a pond **Pond application**, while the log type, the table and the code kept the manuscript's name, Chemical and Supplement Application (`ChemicalApplication`, `FpmsChemicalApplicationDetails`). The farm will call this record a **Stock application** from now on. The two names were one record: a reason, the treatment details (dosage, method, end date, withdrawal days, prescription) and one or more Pond Stocks lots with quantities, whose usage movements carry the quantity. Nothing else is called a chemical application.

**Decision.**
- **On screen and in exports:** "Stock application" wherever "Pond application" was: the logbook's type list and panel, the batch calendar key, daily log status, the daily record, the Overview key, the printable log sheets, the trace report ("Stock applications"), CSV exports and the stock ledger's source. Pond Stocks keeps its name as the inventory category.
- **In the database:** the table is `FpmsStockApplicationDetails`, and its check constraints `CK_FpmsStockApplication_Dosage` and `CK_FpmsStockApplication_Withdrawal`. Its columns are unchanged (none was named after chemicals).
- **In the code:** `LogType.StockApplication` (still value 6), `StockApplicationDetail`, `ProductionLog.StockApplication`, `StockApplicationInput`, `StockApplicationRowDto` and `CycleComplianceDto.StockApplications`; the calendar flags are `HasStockApplication`, `StockApplication` and `DaysSinceStockApplication`. The API's JSON names follow (`stockApplication`, `stockApplications`, `hasStockApplication`, `daysSinceStockApplication`).
- Feeding a Pond Stock is refused with "It is a Pond Stock: record it as a Stock application", and a Feed Stock on a stock application with "Choose a Pond Stocks lot".
- The report label "Margin over feed, chemicals and PL" is about costs, not this record, and is unchanged.

**Consequences.**
- The migrations are generated, not committed: a database created before this change is recreated (README, "If the data model changes"), as for DEC-208. The stored log type value 6 is unchanged, so data loaded from a backup keeps its meaning once the table is renamed.
- Pond preparation entries that apply Pond Stocks (DEC-201) and grow-out stock applications now share one word.

## Decision DEC-274: The System Administrator can switch off backup checks and the Owners' alert banner

**Status:** Accepted (2026-12-15). Extends DEC-36 and AC-26.

**Context.** The health page raises a Critical alert whenever no transaction-log or full backup has run recently, and every Farm Owner then sees a red banner asking them to tell the System Administrator. On a server whose backup jobs are not set up yet (a demo, a new installation), or whose backups are run and watched by other means, the banner never goes away, and Owners learn to ignore it. There was no way to quiet it short of faking backup rows.

**Decision.**
- **System health › Alert settings** has two switches, each shown as a badge (On or Off) with one button, as farm registration is (DEC-122). Both are host (application) settings, on by default.
  - **Backup checks** (`Fpms.Health.BackupChecksEnabled`). When off, no backup or maintenance job raises an alert: none for the log or full backup, the integrity check, the off-site copy, or a failed run. Database size, disk space, the certificate and server errors still alert. While off, the health page keeps a Warning, "Backup checks are off…", so the switch is never forgotten, and the "No alerts" line cannot appear. The backup history still lists every run.
  - **Alerts for Farm Owners** (`Fpms.Health.OwnerAlertsEnabled`). When off, Farm Owners do not see the banner. The System Administrator still sees every alert and their own banner.
- Turning either switch off asks first (red button); turning it on does not. The save is `SystemHealth/SetSettings` (System.Health), recorded in the audit log and the server log. The admin banner refreshes at once instead of at its next 5-minute check.
- The Owners' banner names what needs attention: "The system's backups need attention", "storage needs", "security certificate needs", or a list of them, followed by "Tell the System Administrator."

**Consequences.**
- A System Administrator can silence backups by mistake; the standing warning and the confirmation are the guard.
- `HealthFacts.BackupChecksEnabled` defaults to true, so the AC-26 rules and their tests are unchanged when the switch is on.

## Decision DEC-275: System Administrator review

**Status:** Proposed (2026-12-15); built. Closes the gap DEC-272 left open.

**Context.** A review of the System Administrator role and its five pages (Farms, Account recovery, Reference data, Security and error logs, System health) against the farm-side rules found:
1. **Account recovery turned accounts back on.** Issuing a temporary password set the account active. An account that a Farm Owner turned off, including someone marked Left on People (DEC-272), could sign in again through the host, against the farm's own decision. Unlocking a turned-off account told the administrator "The account can sign in again", which was not true.
2. **Reference data could stop all stocking.** Removing DO, temperature, pH or salinity made the parameter unavailable for readings (DEC-178), while Stock a batch still requires a baseline of all four, so no farm could stock a batch.
3. **Pages without load states.** Farms, Account recovery, Reference data and System health showed a spinner forever if the first request failed; Security logs showed "No sign-in attempts in this range" while still loading; Account recovery showed nothing while a farm's users loaded and an empty table for a farm with no accounts.

Checked and left as they are: host code reads farm data only as each service documents (the Farm ID digits and whether a harvest has a lot code, for Farm ID correction); every action asks first (DEC-122); permissions are granted in code to the System Administrator role only; the phone tab bar and menu offer only System pages.

**Decision.**
- **Recovery is for a locked-out or forgotten sign-in.** `AccountRecovery/Unlock` and `IssueTemporaryPassword` refuse a turned-off account: "…'s account was turned off by the farm. A Farm Owner turns it back on under Users; recover it here afterwards if they still cannot sign in." Issuing a password no longer changes whether the account is on. A farm always keeps one active Farm Owner (`FarmUser/SetActive` refuses to turn off the last), so there is always someone to turn an account back on. The page says why on the selected account and disables both buttons, and warns when the chosen farm is deactivated.
- **The four stocking parameters stay.** `SystemReferenceData/UpdateParameter` refuses to remove a parameter that is required at stocking ("… is required at stocking, so it cannot be removed. Edit its ranges instead."), and the page offers no Remove button for them. Their ranges can still be edited.
- **Load states.** Each system page shows a loading state until its first answer, and a sentence saying what failed and what to do if it fails.

**Consequences.**
- A person who left the farm can return only through the farm's own Owner.
- Removing one of the stocking parameters, if ever needed, is a code change to `ParameterCodes.RequiredAtStocking`.

## Decision DEC-276: Pond application is the one name for applying Pond Stocks

**Status:** Accepted (2026-12-15). Supersedes DEC-273; keeps DEC-189's label.

**Context.** DEC-273 renamed the record of Pond Stocks put into a pond to **Stock application** everywhere. The farm prefers the name it already used on screen, **Pond application**, and wants the database to use it too instead of the manuscript's ChemicalApplication.

**Decision.**
- **On screen and in exports:** "Pond application", as before DEC-273 (DEC-189, DEC-251).
- **In the database:** the table is `FpmsPondApplicationDetails`, with check constraints `CK_FpmsPondApplication_Dosage` and `CK_FpmsPondApplication_Withdrawal`. The columns are unchanged.
- **In the code:** `LogType.PondApplication` (still value 6), `PondApplicationDetail`, `ProductionLog.PondApplication`, `PondApplicationInput`, `PondApplicationRowDto`, `CycleComplianceDto.PondApplications`, and the calendar flags `HasPondApplication`, `PondApplication` and `DaysSincePondApplication`. The API's JSON names follow (`pondApplication`, `pondApplications`, `hasPondApplication`, `daysSincePondApplication`).
- The messages read "It is a Pond Stock: record it as a Pond application" and "Choose a Pond Stocks lot".

**Consequences.**
- As with DEC-273, a database created before this change is recreated (README, "If the data model changes"). The stored log type value 6 is unchanged.
- The screen, the code and the database now use one name.

## Decision DEC-277: The sample farm's running crops count back from the build day

**Status:** Accepted (2026-12-16).

**Context.** The first sample farm (`SimpleSampleDataBuilder`) stocked its running crop on a fixed date, 14 Sep 2026, and its early crop in EP-03 on 9 Nov 2026, while logging both up to yesterday. A crop stops at DOC 89, so from about 12 Dec 2026 EP-01's power-cut morning stayed on 8 Dec and moved out of the dashboard's 7-day high-mortality window. The sample test then failed in CI on every branch, and a demo database built later showed neither the power cut nor a crop near harvest. The second sample farm (Sarangani Aqualand) already counts back from the build day.

**Decision.**
- The running crop is stocked 85 days before the build day (EP-01 at DOC 84 yesterday, the power cut 5 days ago) and the early crop in EP-03 35 days before it.
- Everything named after those dates follows them: the cycle codes (`[yyyy-MM]-SNA-01`, `[yyyy-MM]-RDX-01`) and their number sequences, the delivery receipts and SFSC numbers, and the preparation, probiotic and dolomite lot numbers. The closed 2025 and early-2026 cycles keep their fixed dates.
- The tests read the codes from the builder (`RunningCycleCode`, `EarlyCycleCode`, `RunningDolomiteLot`) instead of typing them.

**Consequences.**
- The sample shows the same story whenever it is built; only the dates and codes change. Written walkthroughs name the codes as examples.
- A database built on another day has other cycle codes for the running crops.

## Decision DEC-278: The harvest names its container; only the name is kept

**Status:** Accepted (2026-12-17). Takes back part of DEC-236 (no container type on a tally); keeps the rest of it.

**Context.** DEC-236 removed the Harvest containers setup (name, kind, usual kg, empty weight, whose) because a farm had to set it up before its first harvest, and one setting per kind did not match what was weighed. Later the unused table and the container name on each weighed row were dropped. The farm still wants the tally to say what the shrimp were weighed in (banyera, tub, crate), as the paper sheet does, without the setup.

**Decision.**
- **On the harvest form**, in the Weight step: an optional **Container** field, pick or type (Banyera, Crate, Tub, Styro box to start). It applies to every container of the harvest, and to a harvest weighed by total only.
- **Mixed containers**: a tick that adds a Container column to the tally rows. A row left blank takes the harvest's container, so only the rows in another kind are filled in.
- **Only the name is kept**: `Harvest.ContainerName` and a copy on each `HarvestCrate.ContainerName` (40 characters). No usual kg and no empty weight; the tally stays net kg of shrimp, as DEC-236 has it.
- **The farm's list grows by itself**: a name typed on a harvest that is not on the list is added (up to 30), spelled as typed with a capital first letter; a name already on the list is saved in the list's spelling. `FarmSettings.HarvestContainersJson` holds it. **Farm › Settings › Harvest containers** shows the list to everyone who sees harvests; the Farm Owner (`Farm.Harvests.EditAny`) adds and removes names there. A removed name stays on the harvests that have it.
- **Where it shows**: the harvest's tally heads its number column "Banyera no." when one kind is used and adds a Container column when kinds are mixed (on a phone the kind shows under the number instead); the sale's tally and the printed tallies, receipts and customer tally carry the name; a printed tally of one kind says it in its count ("17 containers (Banyera)"), and a mixed one keeps its caption and breakdown.
- Sale boxes stay "Box" (DEC-236).

**Consequences.**
- New columns `FpmsHarvests.ContainerName`, `FpmsHarvestCrates.ContainerName` and `FpmsFarmSettings.HarvestContainersJson`. A development database is recreated after this change (README, "If the data model changes").
- API: `Harvest/GetContainerNames`, `Harvest/SaveContainerNames`; `containerName` on the harvest save, each crate, the harvest and crate DTOs and the sale's crates.
- The sample farms weigh in banyeras; the soft shrimp set aside go in a tub, so those tallies show a mixed tally.
