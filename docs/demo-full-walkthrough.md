# Full demo walkthrough: setting up the farm, then pond to customer

A step-by-step simulation of the whole Farm Production Management System on the sample farm. It covers:
- setting up the farm: profile, settings, standards, the lists the farm uses, and its people;
- pond preparation;
- receiving fry from the hatchery and stocking it;
- receiving supplies from a supplier;
- feeding and the other daily records;
- harvesting;
- delivering to the customer and getting paid;
- the reports that show how every step feeds the next.

Every part says **where to go**, **what to type**, and **what to point out**. The "Data link" lines are the point of the demo: each shows where a value typed in one place turns up in another.

The shorter recording plan is `docs/demo-video-script.md`. This walkthrough visits every page and its main fields, so plan **60 to 75 minutes**, or run Parts 1 and 10 quickly when time is short.

---

## The story

The sample farm is **USM Aqua GenSan** in Brgy. Siguel, General Santos City: six earthen ponds and three crops already finished. A real crop takes about 100 days, so the walkthrough follows two ponds:

| Pond | Where it is today | Used in |
|---|---|---|
| **EP-06** (1,200 m²) | Under preparation: drained, limed 3 days ago | Parts 2 to 5: preparation, fry, supplies, feeding |
| **EP-01** (2,000 m²) | Stocked 14 Sep 2026, about 87 days of culture, sampled above its 18 g target | Parts 6 to 8: harvest, sale, payment |
| EP-03 | Early culture, stocked 9 Nov 2026 | Part 5: the other daily records |

Say this once at the start, so viewers know why the pond changes halfway.

### The values used throughout

Keep this table at hand. Each value is typed once and checked again later.

| What | Value | Where it shows up again |
|---|---|---|
| New technician | **Liza Mendoza**, username `lmendoza` | Stocking EP-06, her feeding, the Activity log |
| DO farm minimum | **4.5 ppm** (standard is 4.0) | EP-03's water reading is flagged and shows on Overview |
| Fry from Sto. Niño (SNA) | **96,500 PL** counted, PL12, receipt `SNA-DR-1210`, ₱34,740.00, SFSC `SFSC-2026-SNA-1210` | Stocking, the batch, the trace report, cycle finance |
| EP-06 stocking | 96,500 PL on 1,200 m² = **80.4 PL/m²** | Within the 70 to 90 band in Farm standards |
| Supplier receipt | `SI-20451`, **Feed dealer, National Highway, GenSan** | Feeding sheet, the lot's ledger, the trace report |
| Fry mash on SI-20451 | 30 packs (30 kg), ₱5,550.00 | EP-06's first feeding |
| N315 finisher on SI-20451 | 10 sacks (200 kg), ₱21,600.00 | Clears the Low stock alert |
| EP-01 harvest | 25 crates of Crate 20 kg; net **492.3 kg**; sample **5 kg ÷ 262 pcs = 19.08 g** | Sale, receipt, tallies, trace report |
| Price | **Processing plant** price, Base-12: ₱300/kg at 12 g + ₱10 per g above → **₱370.80/kg** at 19.08 g | Sale line, receipt, cycle finance |
| Sale | Calumpang Shrimp Processing Corp. (sample), 492.3 kg → **₱182,544.84** | Receipt, customer page, reports |
| Customer's re-weigh | Container 25 at **12.0 kg** (farm: 12.4) → 491.9 kg, **₱182,396.52** | Harvest keeps 0.4 kg unsold |
| Payments | ₱100,000.00 cash with the sale, ₱82,396.52 later | Balance, Unpaid by customer report |

---

## Before you start

1. **Fresh sample data,** so "today" in the sample is the day you demo. In the Codespace, delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/` and run `.devcontainer/start-fpms.sh`. The script rebuilds the databases, so do it before every run.
2. **Sign in** as the Farm Owner: farm code `usm-aqua`, user `emesyu`, password `Fpms@2026`.
3. **Browser** at about 1440 px wide, zoom 100%. For the technician part, have a second browser window (or a private window) ready.
4. **Do a dry run once.** If a step differs from the screen, follow the screen; the message on screen always says what to change. Rebuild the sample data before recording.

---

## Part 0: Overview (the farm today) · 3 min

**Where:** sidebar → **Overview**.

**Show:**
- **Farm at a glance** tiles: **Stocked ponds**, **Water-quality alerts**, **Ready to harvest**, **Low stock items**, **Documents / stock flags**. Click a tile: it filters or opens the matching list.
- **Upcoming harvests**: EP-01 with its estimated date, DOC, ABW and estimated biomass.
- **Fry expected**: today's Sto. Niño order for EP-06. Its **Receive fry** button is used in Part 3.
- **Ponds**: the active batches, with **Sort** (Needs attention first, DOC, FCR), **Cycle** and **Technician** filters, and the **Alerts** button.
- **Recent entries**: the latest records from anyone on the farm.
- **Daily log status** (the link above the pond list): every open batch, day by day, with gaps and water alerts.

**Say:**
> "The Overview is where the day starts. Every tile here is worked out from records made elsewhere: a pond's alert comes from a water reading, Low stock from receipts and feedings, Ready to harvest from a growth sample. Nothing on this page is typed in by hand."

---

## Part 1: Setting up the farm · 15 min

Everything set up here is used later in the demo. Name the later part each time.

### 1.1 Farm profile

**Where:** sidebar → **Farm administration** → **Farm** → **Profile**.

**Show and edit:**
1. **Farm details**: **Farm ID** (click **Edit Farm ID**: **Area code** `0 — General Santos City`, **Place code** `22`, **Farm number** `1`, then **Cancel**), **Farm code** `usm-aqua` (**Change code** exists; don't use it now), **Farm name**, **Total farm area (hectares)** `1.1`.
2. **Address**: **Street, purok or sitio**, **Barangay** `Siguel`, **Province** South Cotabato, **City or municipality** General Santos City, **Postal code** `9500`, **Country**, **Latitude**, **Longitude**.
3. **Contact**: **Contact person** `Emes Yu`, **Phone** change to `0917 000 1112`, **Email**.
4. Click **Save profile**.

**Data link:** the farm name, address and phone print at the top of the dispatch receipt and tally sheets (Part 7). The Farm ID's area, place and farm numbers make up every harvest's lot code (Part 6).

### 1.2 Farm settings

**Where:** **Farm** → **Settings** → **General**.

**Show and edit:**
1. **Production settings**:
   - **Default farming system**: Intensive.
   - **Default target harvest ABW (g)**: `18`.
   - **Maximum days of culture (DOC)**: `90`.
   - **Harvest weights in**: Kilograms (kg).
2. **Culture plan for new batches**:
   - **Feeding times**: 06:00, 10:00, 14:00 and 18:00 (four feedings).
   - **Feeding trays are checked after every feeding**: off. The sample farm broadcasts feed for the first two weeks.
   - **Water test reminders (optional)**: dissolved oxygen and salinity, once a day. **Use the PNS guide** fills in the Philippine National Standard's schedule; don't click it now.
   - Leave **Also use this plan for the … batches in culture, from tomorrow** unticked.
3. **Base-[grams] prices**: the two prices the farm sells at.
   - Base 10 g: ₱210.00/kg, + ₱5.00 per g above.
   - Base 12 g: ₱300.00/kg, + ₱10.00 per g above, labelled **Processing plant**.
   - Show **Add a price** and **Remove**, but don't change these.
4. **System preferences**: **Document expiry reminder**, **Follow up unsold shrimp after (days)** `7`, **Date display**, **Time display**.
5. Click **Save settings**.

**Data link:**
- The culture plan becomes EP-06's own plan when it is stocked (Part 3), so its feeding sheet has four feedings (Part 5).
- The target ABW and maximum DOC are filled into the stocking wizard.
- The **Processing plant** price is offered on the sale (Part 7). There the price per kg is worked out from the harvest's ABW.
- The 7-day follow-up puts unsold harvests on the Overview.

### 1.3 Farm standards

**Where:** **Farm** → **Standards**.

**Show and edit:**
1. **Water-quality ranges**: each **Parameter** with its **Standard**, **Farm min.** and **Farm max.**:
   - Dissolved oxygen (DO): 4.0 ppm or more.
   - Temperature: 25 to 30 °C.
   - pH: 7.5 to 9.0.
   - Salinity: 15 to 25 ppt.
   - Total ammonia nitrogen (TAN): up to 1.0 ppm.
   - Nitrite: up to 0.5 ppm.
   - Alkalinity: 100 to 200 ppm CaCO₃.
   - Nitrate: up to 1.2 ppm.

   **Edit:** on **Dissolved oxygen (DO)**, set **Farm min.** to `4.5` and click **Save**. Point at **Reset to standard**, which brings back the standard's value.
2. **Stocking density ranges (PL/m²)**: the band for each **System**. Earthen intensive is 70 to 90 PL/m², the PNS/BAFS 197 band.
3. **Warning thresholds** (**Warn when**, **Standard**, **Farm value**):
   - youngest and oldest PL age for stocking: 10 and 20 days;
   - feeding session above the 7-day average: 3×;
   - daily mortality above 1% of the estimated population;
   - ABW drop from the previous sample above 20%;
   - customer's accepted kg differing from the farm kg by more than 10%.
4. Click **I have reviewed these standards**.

**Data link:**
- The DO minimum of 4.5 ppm flags EP-03's reading in Part 5.
- The density band checks EP-06's 80.4 PL/m² in Part 3.
- The PL age range checks the PL12 fry in Part 3.
- The 10% customer-weight threshold is checked on the sale in Part 7.

### 1.4 The lists the farm uses

Four short pages. Show each one, and add only where noted.

1. **Farm** → **Settings** → **Item types**: the Feed Stock types (Fry mash, Starter, Grower, Finisher), the Pond Stock types (Probiotic, Lime, Disinfectant) and **Package units** (pack, sack, bag, drum, bottle).
   - **Add:** in **New Pond Stock type** type `Mineral`, then click **Add type**.
   - **Data link:** these types are offered when adding an inventory item (Part 4).
2. **Farm** → **Settings** → **Harvest containers**:
   - **Crate 20 kg**: the farm's own, usual 20 kg, empty 1.6 kg.
   - **Crate 25 kg – Calumpang Processing**: the customer's crate.
   - **Box 10 kg – Calumpang Processing**: the customer's box.
   - Open **Edit** on Crate 20 kg to show **Kind**, **Whose**, **Name**, **Usual shrimp (kg)**, **Empty weight (kg)** and **Order in the list**, then click **Cancel**.
   - **Data link:** the crate's 1.6 kg empty weight is taken off each scale reading in Part 6. The customer's box is offered on their sale in Part 7.
3. **Farm** → **Settings** → **Document types**: the categories and titles, with **The farm must keep this document** and **Show on printed receipts and trace sheets**.
4. **Farm administration** → **Ponds** → **Prefixes**: **Earthen Pond** with short code **EP**, which gives codes like EP-06.

### 1.5 Documents

**Where:** sidebar → **Farm administration** → **Documents**.

**Show:**
- The status tiles. **Required documents** lists what is missing.
- The **Category**, **Status** and **Show archived** filters.
- The Mayor's / Business Permit expiring soon, and the Barangay Business Clearance expired.

**Do:**
1. On the **Barangay Business Clearance**, click **Renew**.
2. **Reference number** `BBC-2026-0977`, **Issue date** today, **Expiry date** a year from today, **Notes or location** `hard copy in binder 2 at the farm office`.
3. Click **Save renewal**.

**Data link:** the expired count on Overview's **Documents / stock flags** tile drops by one. A document type marked "Show on printed receipts" prints its number under the farm's name on the dispatch receipt.

### 1.6 Personnel: users and the activity log

**Where:** sidebar → **Farm administration** → **Personnel** → **Users**.

**Show:** the farm's accounts: **Emes Yu** (Farm Owner), **Reteid Ajac** and **Al Ja** (Farm Technicians), each with **Role**, **Status** and the **Edit**, **Reset password** and **Deactivate** actions.

**Do: add a technician.**
1. Click **Add user**.
2. **First name** `Liza`, **Surname** `Mendoza`, **Role** **Farm Technician**, **Username** `lmendoza`, **Email** `liza.mendoza@usm-aqua.example.com`.
3. **Temporary password** `Liza2026tech`. It needs at least 8 characters, with a capital letter, a small letter and a number.
4. Click **Save**.

**Say:**
> "The owner sets up each person once. A Farm Technician records the daily work but can't see money, settings or reports. A new account starts with a temporary password, which the person changes at first sign-in."

**Then:** open **Personnel** → **Activity log**. Choose **User** Emes Yu and click **Apply**.
- **Data changes** lists what you've done so far: the profile, the settings, the DO standard, the document renewal and the new user.
- **User actions** lists sign-ins.

**Data link:**
- Liza is offered as **Assigned technician(s)** when EP-06 is stocked (Part 3).
- She records a feeding there in Part 5, under her own name.
- The Activity log then shows her entries.

### 1.7 Customers and hatcheries

1. **Farm administration** → **Customers**:
   - The four customers: the processor, the trader, the market vendor and the viajero.
   - Click **Edit** on **Calumpang Shrimp Processing Corp. (sample)** to show **Customer type**, **Contact person**, **Phone**, **Email** and **Address**. For a person (Individual), there is also the Data Privacy Act consent tick. Click **Cancel**.
   - Click the customer's name. The customer page shows **Total sales**, **Kg sold**, **Sales** and **Overdue**, with their sales list and details.
2. **Resource management** → **Hatcheries**:
   - Three BFAR-accredited hatcheries and one Pending.
   - Open **Sto. Niño Aquaculture Corporation**: its **BFAR accreditation** number and expiry, its **Fry deliveries**, and the **BFAR accreditation history**.
   - Click **Edit** to show **Add renewal**, then click **Cancel**.

**Data link:**
- The customer is chosen on the sale (Part 7), and the customer page then lists that sale.
- The hatchery's accreditation is copied onto each fry delivery and printed on the trace report (Part 9).

---

## Part 2: Pond preparation (EP-06) · 5 min

**Where:** **Farm administration** → **Ponds**.

**Show the Ponds page:**
- The tiles: **Ponds on record**, **In production**, **Ready to stock**, **Total pond area**.
- The **Table** and **Tiles** views, and the search.
- EP-04 is **Under maintenance**, EP-05 is **Prepared**, EP-06 is **Under preparation**.

Open **EP-06**. Show its tabs: **Overview**, **Preparation**, **Details**, **Batches**, **History**.

**Do, on the Preparation tab (Current preparation):**
1. Point at **What was done**: drained and dried 8 days ago; 150 kg of agricultural lime 3 days ago.
2. **Add an entry**, a fill entry:
   - **What kind of entry** **Work done**;
   - **Done at** today 05:30;
   - **What was done** `Filled to 1.2 m with seawater through 300-micron filter bags`.

   Click **Add entry**.
3. **Add an entry**, the disinfection:
   - **What kind of entry** **Pond stock applied**;
   - **Applied at** today 06:00;
   - **Pond stock used**: the **Calcium hypochlorite 70%** lot (CL-…), **Quantity** `10` kg;
   - **Note** `Chlorinated the filled water; paddlewheels on`.

   Click **Add entry**.
4. **Add an entry**, the probiotic:
   - **Pond stock applied**, **Applied at** today 06:30;
   - **Pond stock used**: the **Bacillus probiotic** lot (PB-…), **Quantity** `1` kg;
   - **Note** `Probiotic for water color`.

   Click **Add another lot** to show that one entry can use several lots, then remove the empty row. Click **Add entry**.
5. Click **Mark prepared**. Point at **Reopen** and **Abandon**, which take a reason.

**Then:**
- **Details** tab: **Pond master data**: construction Earthen, 40 m × 30 m, 1,200 m², maximum depth, inlet, outlet and aeration. **Edit** asks for a **Change note** when the infrastructure changes.
- **History** tab: the status change to Prepared.

**Say:**
> "Preparation is recorded as entries. The chlorine and the probiotic came from stock lots, so they leave inventory now, and their cost will be charged to the batch stocked here. Only a Prepared pond can be stocked."

**Data link:**
- **Inventory** → **Items** → **Calcium hypochlorite 70%** → **Receipts**: open the CL lot. Its **Movement ledger** shows the 10 kg used on EP-06.
- On the **Ponds** page, **Ready to stock** went up by one.

---

## Part 3: Fry from the hatchery, then stocking EP-06 · 8 min

### 3.1 Receive the fry

**Where:** **Production management** → **Cycles** → **Fry deliveries**.

**Show:** the deliveries at every step: **Ordered** (SNA due today for EP-06, SNA in 14 days), **Received** (today's RDEX delivery for EP-05), **Cancelled**, and **Rejected** (from the pending hatchery, PL9). The **Record an order** button records an order before the fry arrive.

**Do:**
1. Click **Receive fry**. Under **Which order arrived?**, choose **Sto. Niño Aquaculture Corporation · Expected today · 96,000 PL ordered**, then **Continue**. (**It wasn't ordered** is for fry that came without an order.)
2. Fill in:
   - **Receipt number** `SNA-DR-1210`;
   - **Arrived** today 05:45;
   - **PL counted (pcs)** `96,500`;
   - **PL age (days)** `12`;
   - **Amount on the receipt (₱)** `34,740`: the guide below it shows ₱0.36 per PL counted;
   - **Shrimp Fry Source Certificate no.** `SFSC-2026-SNA-1210`;
   - **Note** `Bags in good condition; stress test passed`.
3. Click **Save arrival**.

**Show on the delivery page:**
- **Steps** with the status history.
- **Planned destination ponds**: EP-06 with 96,000 planned.
- The **Delivery** figures, including **Fry cost**.
- **Take back the last step** undoes a wrong status.

**Data link:**
- PL12 is within the 10 to 20 day range in Farm standards (Part 1.3).
- The SFSC number is what traces the shrimp back to the hatchery (Part 9).
- The ₱34,740 is charged to the cycle as fry cost (Part 10).

### 3.2 Stock a batch

**Where:** on the delivery, click **Stock a batch from this delivery**. Or use **Cycles** → **Stock a batch**.

The wizard has 5 steps. Nothing is saved until the last one.

1. **Fry source**: SNA-DR-1210, "96,500 PL left of 96,500". Click **Next: ponds**.
2. **Ponds and PL allocation**: only Prepared ponds are listed (EP-05 and EP-06). Tick **EP-06** and give it `96,500`. The **Density** column shows 80.4 PL/m², within range. Click **Next: pond details**.
3. **EP-06 · 96,500 PL · 80.4 PL/m²**:
   - **Stocking date and time** today 08:00.
   - **Assigned technician(s)**: tick **Liza Mendoza** (added in Part 1.6).
   - **Pond water before stocking**: **Dissolved oxygen (DO)** `5.2`, **Temperature** `28.5`, **pH** `7.9`, **Salinity** `20`.
   - **Acclimation (minutes)** `45`.
   - **Initial survival estimate (%)** `90`.

   Click **Next: culture plan**.
4. **Culture plan**: **Target harvest ABW (g)** `18` and **Maximum days of culture (DOC)** `90`, both from Farm settings. **Daily records** shows the four feeding times and the DO and salinity reminders. **Use Farm settings again** brings them back if changed. Click **Next: review**.
5. **Review**: **Pond · stocked**, **Culture plan**, **PL · PL/m²**, the water readings, **Total allocated** 96,500 and **PL left after this: 0**. Click **Create batch**.

**Show the result:**
- **Cycles** → **Cycles**: a new cycle **2026-12-SNA-01**, started today, 96,500 PL stocked. Open it to see its **Batches** and **Fry delivery**.
- **Cycles** → **Batches**: open **EP-06**. Its sections:
  - **Stocking details**: **Fry** (hatchery, receipt, SFSC), **Stocking**, **Harvest targets** and **Pond at stocking**;
  - **Culture plan**, with **Change plan** and **Plan history**;
  - **Daily record**, **Log calendar**, **Feeding**, **Logs** and **Harvests**.
- **Who looks after EP-06** names Liza. Click **Change** to show **Cover for days off**, then **Cancel**.

**Say:**
> "Stocking joins three records: the pond we prepared, the fry we received and a new batch in a new cycle. From now on, every record in EP-06 belongs to this batch: the preparation's lime, chlorine and probiotic, the fry and their cost, and the plan from Farm settings."

**Data link:** on **Fry deliveries**, the delivery shows **Stocked** with no PL left, and EP-06 is **In production** on the Ponds page.

---

## Part 4: Supplies from a supplier · 5 min

**Where:** **Resource management** → **Inventory** → **Items**.

**Show:**
- The tiles: **Active items**, **Feed on hand**, **Low stock** (N315 finisher is under its 60 kg reorder level), **To reconcile** (the dolomite lot).
- **Stock on hand**, with each item's **Receipts** and **Edit**.
- **Add item** shows the item fields: **Stock** (Feed or Pond Stock), **Unit**, **Product code**, **Product name**, **Feed type**, **Package unit**, **Size**, **Withdrawal period (days)**, **Brand** and **Reorder level**. Click **Cancel**.

**Do:**
1. Click **Record stock receipt**.
2. **Receipt number** `SI-20451`, **Date received** today, **Supplier** `Feed dealer, National Highway, GenSan`.
3. **Items on the receipt**:
   - **Item**: the **Fry mash** feed (code FM, Uni-President): **Quantity** `30` packs (the form shows 30 kg), **Amount (₱)** `5,550`, **Expiry date** six months from today.
   - Click **Add item**. **Item**: the **N315** finisher (Uni-President Nu Ri): **Quantity** `10` sacks (200 kg), **Amount (₱)** `21,600`, **Expiry date** six months from today.
4. **Note** `Manufacturer batch 2611-07`.
5. Click **Save receipt**.

**Show:**
- **Inventory** → **Receipts**: SI-20451 is listed twice, once per item, each with **Received**, **On hand** and **Unit cost**: ₱185.00/kg and ₱108.00/kg.
- Open the fry mash line. Its **Movement ledger** has one row: the receipt.
- **Adjust stock** (quantity change, date, reason) and **Mark reconciled** correct a count. Show them; don't save.
- Back on **Items**: **Low stock** dropped by one, because N315 is above its reorder level now.
- The expired May fry mash lot is still listed but won't be offered for feeding.

**Say:**
> "Supplies come in on a receipt. Each line becomes a lot, with its own expiry date and cost per kg. When the pond is fed or treated, the lot is chosen, so we always know which delivery it came from and what it cost."

---

## Part 5: Feeding and the daily records · 10 min

### 5.1 Feeding sheet (as the technician)

**Where:** in the second browser window, sign in with farm code `usm-aqua`, user `lmendoza`, password `Liza2026tech`. Set the new password she is asked for, e.g. `Liza2026pond`. A technician sees **Your pond**, EP-06, and fewer menus: no settings, money or reports.

Go to **Records** → **Record** → **Feeding sheet** (today).

**Show:** each stocked pond on one day, with its feedings: **Feeding 1** to **Feeding 4**, at the times from Farm settings. Use the **Pond** and **Date** filters. EP-06 starts from the feeding after its 08:00 stocking.

**Do, on EP-06:**
1. **Record Feeding 3**: **Fed**. **Time fed** 14:00.
2. **Choose a receipt**: **SI-20451 · Fry mash**, the receipt from Part 4. Type `0.5` kg. The expired May lot isn't offered.
3. **Feeding tray check**: leave it. It isn't expected at this feeding.
4. Show **Not fed** (it asks why) and **Another feed** (for a second lot), without saving them.
5. Click **Save 1 feeding** and confirm. The saved card reads "Saved 1 feeding · 0.5 kg from stock".

**Show:** **Correct** and **Void** on the saved feeding. A voided feeding asks for a reason, and its kg goes back to stock. **Add an extra feeding** records a feeding outside the schedule. **Print log sheet** prints a sheet to fill in at the pond.

**Say:**
> "Feeds are recorded per pond and per feeding, from a specific receipt. Saving takes the feed out of that receipt's stock and adds its cost to the batch. If the network drops at the pond, the entries are kept on the tablet and sent later."

**Data link:**
- Back in the Owner's window: **Inventory** → **Receipts** → the fry mash on SI-20451 → **Movement ledger**. A new row shows 0.5 kg used by the EP-06 batch, and **On hand** is 29.5 kg.
- **Personnel** → **Activity log**: Liza's feeding is there under her name.

Sign out of Liza's window. The rest is done as the Owner.

### 5.2 Other operations

**Where:** **Records** → **Record** → **Other operations**. **What are you recording?** offers each kind of entry. Record these four:

1. **Water quality**, EP-03, now:
   - **Dissolved oxygen (DO)** `4.3`, **Salinity** `21`, **Temperature** `29`, **pH** `8.1`.
   - Click **Save**. The reading is flagged below range: 4.3 ppm is under the farm's 4.5 minimum from Part 1.3, though above the standard's 4.0.
   - In **Water-quality alert status**, type **Action taken** `Second paddlewheel switched on at 06:30` and click **Record action taken**. Show **Record follow-up reading**.
2. **Growth sampling**, EP-01:
   - **Shrimp counted (pcs)** `50`, **Sample weight (g)** `955`. **Average body weight (ABW, g)** shows 19.1 g.
   - **Estimated survival (%)** `80`.
   - Click **Save**.
3. **Mortality**, EP-03:
   - **Dead shrimp counted (pcs)** `35`, **Cause** **Other**, **Describe the cause** `predation by birds at dawn`.
   - **Action taken** `Bird netting repaired over the north dike`.
   - Click **Save**.
4. **Pond application**, EP-01:
   - **Product lot**: the **Bacillus probiotic** lot, **Quantity** `0.5`.
   - **Reason for treatment** `probiotic schedule`, **Method** `broadcast`.
   - Point at **Withdrawal period (days)** and **Last treatment day**. A disinfectant such as povidone-iodine fills in a withdrawal period, which the harvest is checked against.
   - Click **Save**.

Also show **Pond activity** (**Water exchange**, **Aeration**, **Pond cleaning**, **Other**) and **General note**. After each save, the confirmation offers **Record another …** or **Record something else**, and **Correct it**.

### 5.3 Where the records land

- **Records** → **Logbooks**: every entry, with the **Pond**, **Out of range only** and **Show voided** filters, **Correct**, **Void** and **Export CSV**.
- **Overview** → **Daily log status**: each open batch, day by day. Click **With gaps** and **Water alerts**.
- **Records** → **Printable log sheets**: one sheet per pond, with **All sheets** and **Print**.
- **Cycles** → **Batches** → **EP-06** → **Daily record**: today's feeding with its lot. Switch to **Week** to see the week's grid, and open **Log calendar**.
- **Overview**: the EP-03 water alert now shows the action taken.

**Data link:**
- The EP-01 sample (19.1 g) moves EP-01 further into **Ready to harvest** and updates its estimated biomass.
- The EP-03 mortality lowers EP-03's estimated survival.
- The probiotic's cost is charged to EP-01's batch.

---

## Part 6: Harvesting EP-01 · 7 min

**Say first:**
> "Now the end of a crop. EP-01 was stocked in September and recorded every day the same way. Its sample is above the 18 g target, so it's ready to harvest."

**Where:** **Cycles** → **Batches** → **EP-01** → **Record harvest**. Or use **Harvests** → **Record harvest**.

**Optional first:** **Harvests** → **Blank harvest tally sheet**: **Pond** EP-01, **Container** Crate 20 kg, **Number of containers** 210 (one page), then **Print**. It's the paper the crew writes on at the pond.

**Do:**
1. **Batch** EP-01. **Harvest type** **Partial**: some shrimp stay in the pond. **Final** would make the batch Harvested. **Emergency** asks for a reason and whether shrimp are left.
2. **Harvest date and time**: today, 05:00.
3. **Weight** → **How it was weighed** **By container**:
   - **Container** **Crate 20 kg**. **Scale kg per container (with the container)** `21.6` (20 kg of shrimp + the 1.6 kg crate).
   - **Number of containers** `25`. One row per crate appears, at 21.6 kg gross each.
   - Change three rows' **Gross (kg)**: crate 4 `21.2`, crate 9 `21.9`, crate 25 `14`.
   - Point at the totals: **Total weight** 492.3 kg, **Containers** 25, **Average per container**, and 532.3 kg on the scale less 40 kg of crates. **Running total** follows the paper sheet.
   - **Total weight only** is the other way, for shrimp weighed as one total.
4. **Size**: **Sample weight (kg)** `5`, **Pieces in the sample** `262`. **ABW** is worked out (19.08 g), and **Estimated pieces** appears in the Weight totals. Leave **Total shrimp counted (pcs)** empty. Point at **Use this harvest ABW for the pond's remaining-biomass estimate**.
5. **Record what was not sold (optional)**: leave it empty. It's for shrimp kept, given away or spoiled.
6. Click **Save harvest**, read the review, and confirm.

**Show the harvest page:**
- **Harvest type**, **Total harvested** 492.3 kg, **ABW** 19.08 g, **Unsold** 492.30 kg.
- **Sales**: none yet, with **Add sale**.
- **Tally**: the 25 containers, each "Not on a sale" for now.
- The lot code in the subtitle. It's built from the Farm ID (Part 1.1), the year, the pond and the harvest number.
- **Tally sheet**: the farm's copy, with pond, ABW and its sample, date, lot code, the crates in numbered pairs and the total kilos. No customer and no price.
- **Trace this lot** opens the lot trace (Part 9).

**Say:**
> "The harvest records only what came out of the pond: the weight, crate by crate, and the size. Who buys it is recorded on the sale, so one harvest can go to one customer or to several."

---

## Part 7: Delivering to the customer · 8 min

**Where:** on the harvest page, **Sales** → **Add sale**.

**Do:**
1. **Customer** **Calumpang Shrimp Processing Corp. (sample)**. **Sale date** today. **New customer** adds a customer here without leaving the form.
2. **What was sold**:
   - **Harvest**: this harvest is already chosen. **Kg sold** is filled in.
   - **Price terms**: choose the **Processing plant** price (Base-12: ₱300.00/kg at 12 g, + ₱10.00 per g above). The line's **Price per kg (₱)** is worked out from the 19.08 g ABW: **₱370.80**.
   - Point at the other choices: **Last used with this customer**, **Custom for this sale** (**Base (g)**, **₱/kg at base**, **₱ per g above**) and **No base price (type the price per kg)**.
3. **How it was handed over**: **In the harvest's containers**.
   - **Containers for this customer** is already `1-25`, the whole harvest.
   - **Kg sold** reads 492.3, "From the containers", and can't be typed over.
   - Point at the other two ways: **In boxes** and **By weight only**.
4. **Payment**: no status is chosen yet, so **Review sale** waits.
   - Choose **Partial**: **Amount paid (₱)** `100,000`, **Payment date** today, **Paid by** `Cash`, **Due date** a week from today.
5. Click **Review sale**, check **Check before saving**, then click **Save sale**. The sale gets its dispatch receipt number, DR-2026-….

**Show the sale page** (click the sale in the harvest's **Sales** list):
- **Kg sold** 492.30 kg, "In 25 of the harvest's containers"; **Total amount** ₱182,544.84 at ₱370.80 per kg; **Payment** Partial, with the balance and due date.
- **Tally**: each container's **Harvest kg** and **Customer's kg**.
- **Payments**: the ₱100,000 cash.
- **Details**: customer, dispatch receipt, sale date, the harvest link, ABW, agreed base price, payment terms and recorded by.

**Do: the customer's own weighing.**
1. The processor weighed container 25 at their plant and got 12.0 kg.
2. In the **Tally**, type `12` in container 25's **Customer's kg**. "−0.400 kg" shows under it, and the total reads 491.900 kg.
3. Click **Save customer's kg**.
   - **Kg sold**: 491.90 kg.
   - **Total amount**: ₱182,396.52.
   - The 0.4 kg is under the 10% threshold in Farm standards, so there's no warning.

**Print:**
1. **Print dispatch receipt**:
   - the farm's name and address from Part 1.1;
   - the DR number, customer, address, pond no., ABW and its sample, lot code;
   - the crate tally in numbered pairs (container 25 at 12.00);
   - total kilos, price per kilo, total amount, agreed base price and the payment line;
   - Released by and Received by.

   Click **Print**, then **Back to Sale**.
2. **Print customer's tally**: the customer's copy lists the same containers and kg, with the agreed terms.

**Say:**
> "The sale takes its kg from the way it was handed over, so the containers and the kg sold always agree. The harvest keeps the farm's weighing, and the customer's weighing is kept on the sale. Their 0.4 kg difference stays on the harvest as not yet sold."

**Optional variants** (in a dry run, or after rebuilding the data):
- **In boxes**: choose **Box 10 kg – Calumpang Processing** and click **Pack the 492.3 kg sold**. You get 49 boxes of 10 kg and one of 2.3 kg. Change the last box to `2`: Kg sold follows (492.0 kg) and 0.3 kg stays on the harvest.
- **Split harvest**: set the containers to `1-20`. Kg sold follows (399.9 kg), and the harvest keeps 92.4 kg for a second sale, e.g. to **Rosa Villanueva** at a fixed price.

---

## Part 8: Payment and closing the loop on the harvest · 4 min

1. **Second payment.** Two days later, the processor pays the rest. On the sale page, click **Add payment**:
   - **Paid on** today, **Amount (₱)** `82,396.52`, **Method** `Bank transfer`.
   - Click **Save payment**. **Payment** turns **Paid**, and the balance is nothing owed.
2. **The 0.4 kg on the harvest.** Open the harvest (the **Harvest** link under the sale's **Details**):
   - **Unsold** reads 0.40 kg. The **Tally** names DR-2026-… for every container, with "Customer's kg 12.000" under container 25.
   - Under **Record what was not sold**, record **Kg to record** `0.4`, **Outcome** **Spoiled or lost**, **Note** `water loss between scales`.
   - Click **Record outcome**. **Unsold** is now 0.00 kg, and the harvest is **Sold**.
3. **Harvests** → **Harvests**: the list shows the harvest's **Sales · where it went**. Use the **Type** and **Customer** filters and **Export CSV**.
4. **Harvests** → **Sales**:
   - The tiles: **Sales**, **Kg sold**, **Paid**, **Still owed**.
   - The payment chips (All, Unpaid, Partial, Paid, Overdue). The seeded overdue sales show here.
   - **Payment** on a row records a payment from the list.
5. **Customers** → **Calumpang Shrimp Processing Corp. (sample)**: the new sale is at the top of their **Sales**, and **Total sales** and **Kg sold** include it.

---

## Part 9: Traceability, the whole chain · 6 min

**This is the part that shows how the data connects. Take your time.**

**Where:** sidebar → **Reports** → **Traceability**. In **Lot code, dispatch receipt, feed or treatment lot, hatchery receipt, or pond**, type the lot code from Part 6, then click **Find**. Open **Full trace report**.

**Walk down the report and name each link:**
1. **01 Origin**:
   - the hatchery, Sto. Niño, with its BFAR accreditation (Part 1.7);
   - the fry receipt, the SFSC number, the PL count and age;
   - **Pond preparation · before stocking**: the lime and other pond stock that went in, and the receipts they came from.

   For EP-01 these are the September fry and preparation. Each lot traces to its own batch's delivery.
2. **02 Grow-out**:
   - the feed used up to the harvest day, by **Product**, **Lot and supplier**, **Fed** and **Kg**;
   - treatments with their **Withdrawal** period and whether it had ended **At harvest**.

   The probiotic recorded in Part 5 is listed.
3. **03 Harvest**: the lot code, harvested date and kg.
4. **04 Where it went**: the dispatch receipt, date, **Farm kg** 492.3 and **Customer kg** 491.9.

Show **Internal copy** and **Customer copy**, with **Prepared for**, and **Print**. The customer copy leaves out the farm's costs.

**Now trace forward from a supply.** Back in **Traceability**, search `SI-20451` and open the fry mash's **Recall list**:
- **Pond batches that received it**: EP-06, from Liza's feeding.
- **Harvest lots that can contain it**: none yet, because EP-06 hasn't been harvested.
- **Customers to contact**: none yet.

Repeat with an older feed lot used in EP-01 (pick one from the EP-01 trace report's grow-out list). Its recall list reaches the harvest lot and **Calumpang Shrimp Processing Corp. (sample)** under **Customers to contact**.

Repeat with `SNA-DR-1210`: the recall list shows the new EP-06 batch.

**Say:**
> "From one lot code we go back to the hatchery's certificate, the pond's preparation, every feed lot and its supplier, and every treatment. From one supplier's receipt we go forward to the ponds that ate it and the customers who bought from those ponds. Each step was recorded once, where the work happened, and the next step reused it."

---

## Part 10: Reports, cost and return · 6 min

**Where:** sidebar → **Reports**. The tabs: **Cycle report**, **Compare cycles**, **Finance**, **Traceability**.

1. **Cycle report**:
   - Choose **Cycle** **2026-09-SNA-01** (EP-01's cycle), then **Full cycle report**.
   - **Ponds compared**: density, final ABW, survival, FCR, harvest kg/m², feed used and margin.
   - Then **Detailed breakdown**:
     - **Growth and feed**, which includes today's 19.1 g sample;
     - **Water and health**, with morning against afternoon readings;
     - **Record keeping**: feedings logged, days with water tests complete, tray checks, days with a gap;
     - **Harvest and sales**: harvested, sold, not sold (the 0.4 kg), unaccounted, average price and customers;
     - **Finance for this cycle**;
     - **Compliance record**.
   - Show **Sales by customer**, with **Customer** and **Run**.
2. **Compare cycles**: the three finished cycles and the two running ones, side by side. The table shows days, density, harvested, survival, FCR, final ABW, margin, and selling price against cost per kg, with the **Typical** row. Open **Trend charts**.
3. **Finance**:
   - **Sales revenue**, **Input costs**, **Margin over input costs** and **Unpaid** for each cycle.
   - **Unpaid balances by customer**: the processor's older overdue sale, but not today's sale, which is paid in full.
   - Open **2026-09-SNA-01**. The cycle finance page shows **By pond**, with **Fry**, **Feed**, **Preparation** and **Other** input costs, **Sales**, **Margin** and **Unpaid**. Click **Show cost breakdown**.
   - Then open the new cycle **2026-12-SNA-01**. The fry cost ₱34,740.00 (Part 3), the preparation's chlorine and probiotic (Part 2) and the 0.5 kg of fry mash at ₱185.00/kg (Parts 4 and 5) are already charged to EP-06, with no sales yet.
4. **Inventory** → **Usage**: choose a date range and click **Show**. **Summary by item** shows each item's opening, in, used, adjusted and closing stock, with its cost. **Movements** lists today's receipt, the chlorine, the probiotic and the fry mash. Click **Export CSV**.

**Say:**
> "The reports aren't typed in. The cost of a crop is the fry receipt, the preparation stock and every feed lot it ate. Its return is every sale and payment. The same records that run the farm day to day give the owner the margin of each pond and each crop."

---

## Closing · 1 min

**Say:**
> "To recap:
> - The farm is set up once: its profile, settings, standards, containers, prices and people.
> - A pond is prepared with stock from inventory.
> - Fry from an accredited hatchery are received and stocked into a new batch, checked against the farm's standards.
> - Feed comes in on a supplier's receipt and is fed from that receipt.
> - The harvest is weighed crate by crate and gets a lot code.
> - The sale hands those crates to the customer with a dispatch receipt and records their payments.
>
> Each record links to the next, so the farm can trace any delivery back to the pond and the hatchery, and see the cost and return of every crop."

---

## One-page flow (for a slide)

```
Farm setup: profile · settings (feeding times, prices) · standards (water, density, PL age) · containers · users
     │ used by every step below
     ▼
Supplier receipt (SI-20451) ──► stock lots ──┬──► Pond preparation (chlorine, probiotic) ──► EP-06 Prepared
                                             └──► Feeding sheet (fry mash lot) ─────────────┐
Hatchery (BFAR accredited) ──► Fry delivery (received, SFSC) ──► Stock a batch: cycle + batch ◄┘
                                                                     │  daily records: water, growth,
                                                                     │  mortality, applications
                                                                     ▼
                                         Harvest (crate tally, ABW, lot code from the Farm ID)
                                                                     │
                                                                     ▼
                       Sale (customer, price from ABW, containers, customer's kg) ──► dispatch receipt
                                                                     │                customer's tally
                                                                     ▼
                                                      Payments ──► balance, unpaid report
                                                                     │
                                                                     ▼
              Traceability (lot ⇄ supplier receipt ⇄ hatchery receipt) · Cycle report · Finance
```

## If something differs on screen

- **A button isn't there:** the step before it isn't done. **Mark prepared** needs at least one entry. **Stock a batch** needs a Prepared pond and a received delivery. A technician doesn't see settings, money or reports.
- **The app refuses a value:** read the message. It says what to change, such as a time later than now or more kg than were harvested.
- **A warning appears** (density, PL age, a water reading out of range): it comes from Farm standards (Part 1.3). Say so: it's the setup at work.
- **You made a mistake while recording:** keep going and use **Correct** or **Void** with a reason. A correction shows in the Activity log, which is also worth showing.
