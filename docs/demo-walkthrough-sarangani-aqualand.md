# Demo walkthrough on the sample farm Sarangani Aqualand

The script for the resubmitted video, run on the sample farm **Sarangani Aqualand** (farm code `sarangani-aqualand`), a **semi-intensive** farm with earthen ponds. The panel asked for:

> "A recorded video simulating the entire process, including pond preparation, receipt of shrimp stocks from the hatchery, receipt of supplies from suppliers, distribution of feeds, shrimp harvesting, and delivery to customers. The simulation should clearly demonstrate how these activities are interconnected and how data flows across the entire process."

**Why this farm.** The sample data gives it a history and a crop that is ready today:
- **A finished crop**, stocked about seven months ago and harvested in July: both ponds stocked, logged, harvested at market size, sold to the cold storage, paid and closed.
- **The running crop**, stocked 84 days before the databases are built, with a full logbook up to yesterday. EP-02 was harvested four days ago, sold, paid and closed. **EP-01 is at about 21 g**, past its 18 g target, and is harvested in the video.

The video then:
- **uses the app's add forms** for everything the next steps need: a technician with her sign-in account, a caretaker who never signs in, a document, a hatchery, a second customer, an item type and an item, a supplier, and a third pond, **EP-03**;
- **records live the start of a crop on EP-03**: two supplier receipts, pond preparation, fry order and receipt from the hatchery, stocking, finish stocking and the first feeding;
- **harvests the whole of EP-01** and delivers it to two customers at the farm's one price, **Base-10** (₱210 per kg for 10 g shrimp, plus ₱5 for each gram above);
- **collects payment, closes EP-01's batch and the cycle**, then traces and reports on it.

The other script, `docs/demo-full-walkthrough.md`, registers a new farm and runs one crop with a few entries in the past. Use it if the video must show a farm registered live.

Plan **80 to 90 minutes**. Every part says **where to go**, **what to type**, and **what to point out**. The **Data link** lines are the point of the video.

---

## What the panel asked for, and where the video shows it

| Asked for | Part | The link the video shows |
|---|---|---|
| The farm, from registration | 1, 2 | The farm's code, Farm ID and address appear on lot codes and receipts |
| (Add forms) the farm's people, documents, hatchery, customer, items, supplier and pond | 2, 3, 4 | Each is added once and picked from a list in every later step |
| Receipt of supplies from suppliers | 4 | Each supplier is a record with its contacts; each receipt is one record, and each of its lines becomes a lot with its own cost |
| Pond preparation | 5 | Lime, chlorine and probiotic leave those lots and are charged to the batch stocked there |
| Receipt of shrimp stocks from the hatchery | 6.1, 6.2 | The order names the hatchery and the pond; the receipt keeps the count, cost and SFSC number |
| Stocking | 6.3, 6.4 | Prepared pond + received fry = a new cycle and batch; Finish stocking accounts for every PL |
| Distribution of feeds | 7 | Each feeding takes kg from a named lot; EP-01's logbook shows 83 days of it |
| Shrimp harvesting | 8 | The whole pond, crate by crate; its size checked against the logbook; a lot code |
| Delivery to customers | 9, 10 | Two sales at the Base-10 price, dispatch receipts, the customer's weighing, payments, then closing the batch and cycle |
| How it all connects | 11, 12 | The trace report runs from the customers back to the hatchery, the preparation and every feed lot; the reports compare two crops |

---

## The farm and the values

The sample's dates count back from the day the databases are built. The example dates and cycle codes below are for a build on **10 Dec 2026**; another day shifts them.

| What | Value |
|---|---|
| Farm | **Sarangani Aqualand**, Purok 5, Brgy. Lun Padidu, Malapatan, Sarangani. Farm ID **1-06-01** |
| Farming system | **Semi-intensive**: 40 to 60 PL/m² (PNS/BAFS 197), paddlewheels, feed broadcast for two weeks, then checked on four trays |
| Owner | **Haraf Ilusyam**, `hilusyam`, password `Fpms@2026` |
| Technician | **Yam Suli**, `ysuli`, password `Fpms@2026` |
| Ponds | **EP-01** and **EP-02**: earthen, 50 m × 50 m = 2,500 m², 125,000 PL per crop (**50 PL/m²**) |
| Finished crop | Cycle **2026-04-SNA-01** (stocked 30 Apr 2026, harvested late July): both ponds harvested at about 21–22 g, sold to the cold storage, paid, closed |
| Running crop | Cycle **2026-09-SNA-01** (stocked 17 Sep 2026), 250,000 PL from Sto. Niño, ₱90,000.00. **EP-02** harvested at DOC 80 and closed. **EP-01** at DOC 84, about 21 g |
| Hatchery | **Sto. Niño Aquaculture Corporation** (SNA), BFAR accredited |
| Customer | **Sarangani Cold Storage & Marine Corp. (sample)**, Alabel |
| Suppliers | **Feed dealer, National Highway, GenSan** (Mr. Danilo Uy, 0917 123 4501): every feed so far. **AquaBac distributor, GenSan**, **Aqua vet supply, GenSan** and **Agri supply, Alabel**: probiotic, chlorine and dolomite |
| People | **Haraf Ilusyam** and **Yam Suli**, each with a profile made from their account and nothing filled in yet |
| Price | **Base-10**: ₱210/kg at 10 g + ₱5 per g above |

### Values typed in the video

| What | Value | Where it shows up again |
|---|---|---|
| New person and account | **Liza Mendoza**, Farm technician, born 14 Mar 2001, TESDA Aquaculture NC II; account `lmendoza`, temporary password `Liza2026tech` | EP-03's stocking, Activity log |
| New person, no account | **Nonoy Bautista**, Caretaker, hired 2 Jun 2025 | People |
| New document | **Water Permit**, `NWRB-WP-SAMPLE-1210` | Documents |
| New hatchery | **Glan Bay Hatchery (sample)**, short code `GBH`, BFAR accredited | Fry order, cycle code 2026-12-GBH-01, trace |
| New customer | **Malapatan Seafood Trading (sample)**, company, Malapatan public market; contact `R. Dalanon` added from its page | Second sale, trace |
| New item type and item | Pond Stock type **Lime**; item **Agricultural lime**, bag of 25 kg | Supplier receipt, EP-03's preparation |
| New pond | **EP-03**: earthen, 50 m × 50 m = **2,500 m²**, max depth 1.4 m, 4 paddlewheels | Preparation, fry order, stocking |
| New supplier | **Malapatan Agri-Aqua Supply (sample)**, `Ms. Joy Basco`, `0918 456 1210`, Poblacion, Malapatan | Pond stock receipt, trace |
| Pond stock receipt | `MAS-0451` from Malapatan Agri-Aqua Supply, 13 days ago: Agricultural lime 24 bags (600 kg) ₱7,200.00; calcium hypochlorite 70% 1 drum (45 kg) ₱6,300.00 → **₱13,500.00** | EP-03's preparation, trace |
| Feed receipt | `SI-20451` from the feed dealer, 13 days ago: Fry mash 30 packs (30 kg) **₱5,550.00** | EP-03's first feeding, trace |
| Fry order | **Glan Bay Hatchery**, expected **today**, **PL ordered 125,000**, planned for **EP-03: 125,000** | Receive fry |
| Fry received | Receipt `GBH-DR-1210`, arrived **now**, **PL counted 125,500**, **PL12**, **₱45,180.00** (₱0.36 per PL), SFSC `SFSC-2026-GBH-1210` | Stocking, cycle finance, trace |
| Stocking EP-03 | **125,000 PL** on 2,500 m² = **50.0 PL/m²**, within 40 to 60. DO 5.8, 28.5 °C, pH 8.0, 22 ppt. Acclimation 45 min, initial survival 90% | New cycle 2026-12-GBH-01 |
| Finish stocking | **500 PL**, **Dead on arrival** | 125,000 + 500 = 125,500 counted |
| **EP-01 Final harvest** | **84 crates**: 83 of **25.0 kg** of shrimp and the last of **14.4 kg** → **2,089.4 kg**. Sample **4.2 kg ÷ 200 pcs = 21.00 g** | Sales, receipts, trace, close |
| **Price** | Base-10 at 21.00 g: ₱210 + 11 × ₱5 = **₱265.00/kg** | Both sale lines |
| **Sale 1: cold storage** | Crates **1-70** = 1,750.0 kg → **₱463,750.00**. Paid **₱200,000.00** by bank at the sale | Dispatch receipt 1 |
| **Customer's weighing** | Crate 70 at **24.6 kg** (farm 25.0) → 1,749.6 kg, **₱463,644.00** | 0.4 kg stays on the harvest |
| **Sale 2: trader** | Crates **71-84** = 339.4 kg → **₱89,941.00**, **cash**, paid | Dispatch receipt 2 |
| **Second payment** | Cold storage, **₱263,644.00**, bank transfer | Sale 1 Paid |
| **Not sold** | **0.4 kg**, Spoiled or lost | Harvest fully accounted for, so Close batch is allowed |

**The harvest's size comes from the logbook.** Before recording, open **Records** → **Logbooks**, filter **Pond** EP-01, and read **yesterday's Growth sampling** ABW. If it is close to 21 g, use the values above. If not, keep 4.2 kg and set **Pieces in the sample** to 4,200 ÷ that ABW, rounded (for example 20.6 g → 204 pieces). The price is then ₱210 + ₱5 × (ABW − 10), and the totals follow from it.

---

## Before you start

1. **Fresh sample data**, built on the day you record, so EP-01 is at DOC 84 and the logbook runs to yesterday. In the Codespace, delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/`, then run:
   ```bash
   bash .devcontainer/start-fpms.sh
   ```
   This builds `FPMS_Dev` with the sample farms. Run it again before every take: the video adds records that a second take would otherwise find already there.
2. **Sign-ins**:
   - System Administrator: farm code blank, `admin`, your `ADMIN_INITIAL_PASSWORD` secret.
   - Owner: farm code `sarangani-aqualand`, `hilusyam`, `Fpms@2026`.
   - Technician: `ysuli`, `Fpms@2026`, in a private window.
3. **Browser** at about 1440 px, zoom 100%.
4. **Do one dry run.** If a step differs from the screen, follow the screen.

---

## Part 0: The farm today · 4 min

**Where:** sign in as the Owner. **Overview**.

**Show:**
- **Ponds**: **EP-01** at DOC 84, with ABW, FCR to date and survival, each worked out from the logbook. The last 7 days are all filled in. **EP-02** is Available, emptied four days ago.
- **Upcoming harvests**: EP-01 **ready to harvest**. Yesterday's sample is past the 18 g target.
- **Recent entries**: Yam Suli's feedings and water tests from yesterday.

Then **Harvests** → **Harvests**. **Ready to harvest** at the top lists **EP-01**, **Ready: target reached**, with its DOC, yesterday's ABW against the 18 g target and about two tonnes in the pond. Under **Harvests recorded**: the earlier crop's two harvests and EP-02's harvest four days ago. **Sales**: each sold to the cold storage and paid.

**Say:**
> "Sarangani Aqualand is a semi-intensive farm: two earthen ponds of a quarter hectare, stocked at 50 shrimp per square metre. This is its second crop of the year. EP-02 was harvested this week; EP-01 is ready today. The farm also adds a third pond and starts a new crop in it. Nothing on the Overview is typed in: it is all worked out from the records."

---

## Part 1: How the farm was registered · 4 min

**Where:** sign out. Sign in as `admin` (farm code blank). Sidebar → **System** → **Farms**.

**Show:**
- **Sarangani Aqualand**: farm code, **Farm ID** 1-06-01, registration date, **2** accounts, **Active**.
- **Farm registration** is **Closed**. The System Administrator looks after the installation but never sees a farm's production, stock or sales.

**Do:**
1. Click **Open registration** and confirm. Sign out.
2. On the sign-in page, click **Register a new farm**. Walk through the three steps with Sarangani Aqualand's details:
   - **Farm**: name, farm code, address (Sarangani, Malapatan, Lun Padidu, postal code 9516). Province, City / Municipality and Barangay can be searched: in **Barangay**, type `lun` to find Lun Padidu instead of scrolling.
   - **Owner account**: Haraf Ilusyam, username, email, password.
   - **Review**.

   Stop at **Review**: the farm is already registered, so don't click **Create farm account**.
3. Sign in as `admin` again, click **Close registration**, and sign out.

**Say:**
> "This is the form Sarangani Aqualand was registered with. One step creates the farm, its owner, its two roles and its starting lists, such as document types and pond name prefixes. The administrator opens registration only while a farm is signing up."

---

## Part 2: The farm's setup, with the add forms · 15 min

Sign in as the Owner. Everything added here is picked from a list later. Name the later part each time.

### 2.1 Profile

**Farm administration** → **Farm** → **Profile**:
- **Farm ID** 1-06-01: area 1 (Sarangani), place 06 (Malapatan), farm 01. It starts every harvest lot code (Part 8).
- The address and contact print on the dispatch receipt (Part 9).

### 2.2 Settings

**Farm** → **Settings** → **General**:
- **Production settings**: **Default farming system** **Semi-intensive**, target ABW 18 g, maximum 90 days.
- **Culture plan for new batches**:
  - four feedings: 06:00, 10:00, 14:00, 18:00;
  - **feeding trays checked after every feeding** off, because the first two weeks' feed is broadcast;
  - daily DO and salinity tests.
- **Base-[grams] prices**: one price, **Base-10**: ₱210.00/kg at 10 g, + ₱5.00 per g above.

**Data link:**
- The culture plan becomes EP-03's plan at stocking (Part 6).
- EP-01's own plan was changed on day 15, when trays started; its **Plan history** shows it (Part 7).
- The Base-10 price works out the sale price from the harvest's size (Part 9).

### 2.3 Standards

**Farm** → **Standards**:
- **Water-quality ranges** from PNS/BAFS 197. **Edit:** set **Dissolved oxygen (DO)** **Farm min.** to `4.5` and click **Save**. Point at **Reset to standard**.
- **Stocking density ranges**: **Semi-intensive** earthen, **40 to 60 PL/m²**.
- **Warning thresholds**: PL age 10 to 20 days, feeding 3× the 7-day average, mortality 1% a day, ABW drop 20%, customer's kg 10%.

**Data link:**
- The density band checks EP-03's 50 PL/m² in Part 6.3.
- The PL age range checks the PL12 fry in Part 6.2.
- The DO minimum flags this morning's reading in Part 7.3.
- The ABW-drop threshold checks the harvest size in Part 8.
- The customer's-kg threshold checks the cold storage's weighing in Part 9.

### 2.4 Item types

**Farm** → **Settings** → **Item types**: Feed Stocks (Fry mash, Starter, Grower, Finisher) and Pond Stocks (Probiotic, Mineral, Disinfectant).

**Add:** in the new Pond Stock type field, type `Lime`, then click **Add type**.

Harvest containers need no setup: at harvest, each container is a numbered row with its kg (Part 8).

### 2.5 Documents

**Farm administration** → **Documents**: the BFAR registration, the **GAqP certification** (shown on printouts) and the **Mayor's / Business Permit**, which expires on 31 Dec. **Required documents** lists what is still missing.

**Do:** click **Add document**:
- open **Category** and type `nwrb`: the list narrows to **Water Rights (NWRB)**. Choose it, then **Water Permit** under **Document title** (the agency fills in: National Water Resources Board);
- **Reference number** `NWRB-WP-SAMPLE-1210`;
- **Issue date** today, **Expiry date** five years from today;
- **Notes or location** `hard copy in the farm office`.

Save.

**Then** click the **Mayor's / Business Permit** row. It opens on its own page:
- the status, expiry ("in N days"), issue date and agency at the top;
- **Details**, and **Copy of the document**, where a photo or PDF of the permit is kept (**Add document**);
- **Renewal history** at the side, listing every record of this permit.

Click **Renew**. The dialog shows the category, document, issuing agency and current number under **Stays the same**: a renewal cannot change them. Only the new number (its year already updated), issue date, expiry date (suggested from the last permit's validity) and notes are entered. **Cancel**; renewing would archive this record and open the new one's page. (Compare **Edit**, which is for fixing a mistake on this record.)

**Data link:** the GAqP number prints on the dispatch receipts (Part 9).

### 2.6 Personnel

Everyone working on the farm is on **People**, with or without a sign-in account. Only those who record data in the app sign in.

**Where:** **Farm administration** → **Personnel** → **People**.

**Show:** **Haraf Ilusyam** (Farm owner) and **Yam Suli** (Farm technician), each with **Signs in as** under the name. Their profiles were made from their accounts the first time People was opened; nothing else is filled in yet. Open Yam's page: the **Sign-in account** panel reads `ysuli`, Farm Technician, **Active**.

**Do: a technician, from People to her account.**
1. Back on **People**, click **Add a person**:
   - **First name** `Liza`, **Last name** `Mendoza`, **Birthdate** `2001-03-14`, **Sex** Female, **Phone** `0917 210 1210`;
   - **Position** Farm technician, **Date hired** today;
   - under **Highest education**: **Level** College, **School** `Mindanao State University – General Santos`, **Course or strand** `BS Fisheries`, **Year finished** `2022`;
   - **Emergency contact**: `Rosa Mendoza`, `Mother`, `0918 210 1210`.

   Save. Her page opens.
2. Under **Licenses and certificates**, click **Add**: **TESDA Aquaculture NC II**, **Number** `15-1263-0042`, **Issued by** `TESDA`, **Expires on** a date next month. Save. Her row on People now warns that it expires soon.
3. **Sign-in account** reads "No sign-in account". Click **Give a sign-in account**. **Users** opens **New account** with **For** set to **Liza Mendoza**, her name filled in and **Username** suggested as `lmendoza`:
   - **Role** Farm Technician;
   - **Email** `liza@saranganiaqualand.example.com`;
   - **Temporary password** `Liza2026tech`.

   Save. The message shows the username and temporary password to hand over.
4. **People** → **Liza Mendoza**: **Sign-in account** reads `lmendoza`, Farm Technician, **Active**, with **Manage under Users**.

**Do: a caretaker who never signs in.** **People** → **Add a person**: **First name** `Nonoy`, **Last name** `Bautista`, **Position** Caretaker, **Date hired** `2025-06-02`. Save. On People his row reads **No sign-in**.

**Point out, without clicking:**
- **Mark as left** on a person's page has **Also turn off their sign-in**, ticked, so someone who leaves can no longer sign in. Their page and records stay.
- Had Liza's account been made under **Users** with **For: A new person**, People would list her twice. **Link an existing account** on her page moves the account and removes the profile made from it, as long as nobody filled that one in.

**Say:**
> "Everyone working here has a page, even the caretaker who never signs in: age, schooling, licenses, whom to call. The farm keeps its own list of license names and is told before one expires. Liza gets her sign-in account from her own page, so she is one person with one account. A technician records the daily work but can't see money, settings or reports, and must change the temporary password at first sign-in."

Then **Personnel** → **Activity log**, **User** Yam Suli: months of entries under his name.

### 2.7 Hatchery

**Resource management** → **Hatcheries**: **Sto. Niño Aquaculture Corporation**, the source of both crops so far.

**Do:** click **Add hatchery**:
- **Hatchery name** `Glan Bay Hatchery (sample)`, **Short code** `GBH`;
- **Address** `Glan, Sarangani`, **Contact person** `Hatchery manager`, **Phone** `0917 000 1210`, **Email** `hatchery@glanbay.example.com`;
- **BFAR accreditation no.** `HA-R12-SAMPLE-1210`, **Accreditation expires** two years from today.

Save. Open it: **Fry deliveries** is empty, and **BFAR accreditation history** has one entry.

**Then** click **Edit** on the hatchery:
- The dialog reads **Edit hatchery**, with the name and code under it.
- **BFAR accreditation** lists HA-R12-SAMPLE-1210 as **Current**, with its expiry and who recorded it.
- The entry has **Edit**, not Remove. Click it to show that a number typed wrong is corrected in place, then **Cancel**.
- Click **Add renewal** to show where next year's number goes, then **Cancel**.
- Click the number **HA-R12-SAMPLE-1210**. Its own page opens: status, expiry, **Stockings made under this accreditation** (none yet; after Part 6 it lists EP-03), **Copy of the certificate** for the BFAR paper, and **Edit** (to add the issue date and a note) and **Renew**.

**Say:**
> "An accreditation number is never deleted, because fry deliveries and the trace report name the one they came under. A typo is corrected; a renewal is added as a new number, and the old one stays in the history."

**Data link:** the short code GBH names the new cycle (Part 6), and the accreditation prints on the trace report.

### 2.8 Customers

**Farm administration** → **Customers**: **Sarangani Cold Storage & Marine Corp. (sample)**. Click it: **Total sales**, **Kg sold** and the three earlier sales.

**Do:** back on **Customers**, click **Add customer**:
- **Company**, **Customer name** `Malapatan Seafood Trading (sample)`;
- **Phone** `0918 330 1210`;
- **Address** `Malapatan public market, Sarangani`.

Save. The trader is listed with **₱0.00** and **0 sales**.

**Then edit it on its own page.** Click the trader. Its page shows **Total sales** ₱0.00 and **No sales to this customer yet**. Click **Edit**: the customer form opens over the page. Type **Contact person** `R. Dalanon` and click **Save**. **Details** now lists the contact, and the page stays open. Point at **Remove** beside **Edit**: a customer is never deleted, only removed from the sale pickers, with **Undo**.

**Data link:** the trader buys the end of EP-01's harvest (Part 9), and their page then lists that sale.

---

## Part 3: Add pond EP-03 · 3 min

**Where:** **Farm administration** → **Ponds**. Point at **Prefixes**: **Earthen Pond**, short code **EP**. Click **Add pond**.

- **Construction (pond type)** Earthen. **Pond number** `3`: the code is **EP-03**.
- **Length (m)** `50`, **Width (m)** `50`: **Area (m²)** shows 2,500.
- **Maximum depth (m)** `1.4`.
- **Farming system**: from the farm setting, **Semi-intensive**.
- **Inlet type** `PVC pipe with 300-micron filter bag`, **Outlet type** `Monk with gate boards`, **Aeration system** `Paddlewheel x4, 1 hp each`.
- Click **Save pond**.

**Show:** EP-03 is **Available**. Its tabs: **Overview**, **Preparation**, **Details**, **Batches**, **History** (created).

---

## Part 4: Supplies from the suppliers · 9 min

**Where:** **Resource management** → **Inventory**.

**Show:**
- **Stock on hand**: each feed (Fry mash, Nu Ri N310 to N315), probiotic, dolomite and chlorine has its lots, one set per crop.
- Open the N315 lot. Its **Movement ledger** lists the receipt, then one row for each EP-01 and EP-02 feeding that used it. **Open the whole receipt** and the supplier's name are links.
- The **Suppliers** tab: the four suppliers the farm has bought from, each with its contact, **Supplies** (Feed or Pond stock, from its receipts), its last receipt and how much was bought. Open **Feed dealer, National Highway, GenSan**: Mr. Danilo Uy, his phone and notes, **Bought this year**, and every feed receipt of both crops.

### 4.1 Add the item

On the **Items** tab, click **Add item**:
- **Stock** Pond Stock, **Unit** kg;
- **Product name** `Agricultural lime`, **Type** `Lime` (added in Part 2.4);
- **Package unit** bag, **Size** `25`;
- **Reorder level** `100`.

Click **Save item**.

### 4.2 Add the supplier

The lime and chlorine come from a supplier the farm hasn't used before. **Suppliers** → **Add supplier**:
- **Supplier name** `Malapatan Agri-Aqua Supply (sample)`;
- **Contact person** `Ms. Joy Basco`, **Phone** `0918 456 1210`;
- **Address** `Poblacion, Malapatan, Sarangani`;
- **Notes** `Lime and chlorine; delivers on Mondays`.

Click **Save**. It is listed with **No receipts yet**.

Point out: a supplier can also be added from the receipt form with **New supplier…**, and its phone and address filled in here later. Hatcheries are kept apart, under Resources (Part 2.7), because fry sources carry permits and accreditations.

### 4.3 Record the receipts

Feeds and pond stocks go on separate receipts.

1. Click **Record pond stock receipt**:
   - **Receipt number** `MAS-0451`, **Date received** 13 days ago;
   - **Supplier**: choose **Malapatan Agri-Aqua Supply (sample)** from the list (type `mal`);
   - **Items on the receipt** (**Add item** for each line):

   | Item | Quantity | Amount (₱) | Expiry date |
   |---|---|---|---|
   | Agricultural lime | 24 bags (600 kg) | 7,200 | none |
   | Calcium hypochlorite 70% | 1 drum (45 kg) | 6,300 | a year from today |

   The **Receipt total** reads ₱13,500.00. Click **Save receipt**.
2. Click **Record feed receipt**: **Receipt number** `SI-20451`, the same date, **Supplier** **Feed dealer, National Highway, GenSan**, **Fry mash (FM)** 30 packs (30 kg), ₱5,550, expiry 6 months from today. Save.

**Show:**
- **Receipts**: one row per receipt. **MAS-0451**, **Pond stock receipt · 2 items**, ₱13,500.00, and **SI-20451**, **Feed receipt · 1 item**, ₱5,550.00, both **Not used yet**. The chips filter **Feed receipts** and **Pond stock receipts**.
- Open **MAS-0451**. **Items on the receipt** lists each line with **Received**, **On hand**, **Unit cost** and **Amount**: lime ₱12.00 per kg, chlorine ₱140.00 per kg. **Details** names the supplier, with a link, and who recorded it. **Edit** corrects the number, supplier or note, and the date while none of it is used; **Void** removes a receipt entered by mistake, with a reason.
- **Suppliers**: Malapatan Agri-Aqua Supply now shows **Pond stock**, its last receipt 13 days ago and ₱13,500.00 bought. Its page lists MAS-0451.

**Do (optional, about 30 s): a receipt entered twice.** Click **Record pond stock receipt** again and type `MAS-0451`, then move to the next field. A warning says a pond stock receipt with that number from Malapatan Agri-Aqua Supply is already recorded, with a link to it. Click **Cancel**.

**Say:**
> "Each supplier is set up once, with a contact, and every receipt picks it from the list, so it is never spelled two ways. Each receipt is one record, and each of its lines becomes a lot with its own cost and expiry. When a pond is prepared, fed or treated, the lot is named, so we know which supplier it came from and what it cost."

---

## Part 5: Pond preparation of EP-03 · 6 min

**Where:** **Ponds** → **EP-03** → **Preparation** → **Add an entry**. Enter each one, then click **Add entry**:

| Done at | What kind of entry | Details |
|---|---|---|
| 12 days ago, 07:00 | Work done | `Drained; bottom sun-dried until it cracked, then tilled` |
| 6 days ago, 08:00 | Pond stock applied | **Agricultural lime**, the MAS-0451 lot, `500` kg; `Broadcast on the dry bottom and dikes; soil pH 6.8` |
| 5 days ago, 06:00 | Work done | `Filled to 1.2 m with seawater through 300-micron filter bags; 22 ppt` |
| 4 days ago, 17:00 | Pond stock applied | **Calcium hypochlorite 70%**, the MAS-0451 lot, `30` kg; `30 ppm disinfection; paddlewheels on after 48 hours` |
| yesterday, 07:00 | Pond stock applied | **Bacillus probiotic**, `1` kg; `Activated with molasses for the plankton bloom` |

EP-03 turns **Under preparation** after the first entry. Click **Mark prepared**: EP-03 is **Prepared**.

**Data link:** **Inventory** → the Agricultural lime lot → **Movement ledger**: 500 kg used on EP-03, 100 kg on hand. The MAS-0451 chlorine lot has 15 kg left. On **Receipts**, MAS-0451 now reads as used, so its date can no longer be changed.

**Say:**
> "These entries follow EP-01's own preparation before this crop, which is on its page under Earlier preparations. The lime, chlorine and probiotic came from stock lots, and their cost waits on EP-03 until a batch is stocked there."

---

## Part 6: Fry from the hatchery, then stocking EP-03 · 10 min

### 6.1 Record an order

**Where:** **Production management** → **Cycles** → **Fry deliveries**. The two earlier Sto. Niño deliveries are **Stocked**.

Click **Record an order**:
- **Hatchery** **Glan Bay Hatchery (sample)**;
- **Expected delivery date** today;
- **PL ordered (pcs)** `125,000`;
- **Planned destination ponds**: click **Add destination pond**, then **Destination pond** **EP-03**, **Planned PL** `125,000`;
- **Notes** `PL12; collect at 05:00 in oxygenated bags`.

Click **Save order**. The delivery is **Ordered**, and the Overview's **Fry expected** lists it.

**Say:**
> "We order 125,000 PL for EP-03's 2,500 m²: 50 per square metre, the middle of the semi-intensive range, the same as EP-01 and EP-02."

### 6.2 Receive the fry

The fry arrive. Click **Receive fry**. Under **Which order arrived?**, choose **Glan Bay Hatchery (sample) · Expected today · 125,000 PL ordered**, then click **Continue**. Fill in:
- **Receipt number** `GBH-DR-1210`;
- **Arrived**: leave it at now (it can't be earlier than the order);
- **PL counted (pcs)** `125,500`: the hatchery adds a few extra;
- **PL age (days)** `12`;
- **Amount on the receipt (₱)** `45,180`: ₱0.36 per PL counted;
- **Shrimp Fry Source Certificate no.** `SFSC-2026-GBH-1210`;
- **Note** `Stress test passed; bags in good condition`.

Click **Save arrival**.

**Show** the delivery page:
- **Steps**: Ordered, then Received, each with its time and who recorded it.
- The hatchery's BFAR accreditation, copied onto the delivery.
- **PL counted** against **PL ordered** (+500).
- The fry cost.

**Data link:** PL12 is inside the 10 to 20 day range (Part 2.3). The SFSC number traces the shrimp back to the hatchery (Part 11).

### 6.3 Stock a batch

On the delivery, click **Stock a batch from this delivery**.

1. **Fry source**: GBH-DR-1210, 125,500 PL left. Click **Next: ponds**.
2. **Ponds and PL allocation**: only Prepared ponds are offered, so only **EP-03**.
   - Tick it and give it `125,000`.
   - **Density** reads **50.0 PL/m²**, within the semi-intensive 40 to 60.

   Click **Next: pond details**.
3. **EP-03**:
   - **Stocking date and time**: now;
   - **Assigned technician(s)**: **Yam Suli** and **Liza Mendoza** (Part 2.6);
   - **Pond water before stocking**: **DO** `5.8`, **Temperature** `28.5`, **pH** `8.0`, **Salinity** `22`;
   - **Acclimation (minutes)** `45`;
   - **Initial survival estimate (%)** `90`.

   Click **Next: culture plan**.
4. **Culture plan**: target 18 g and 90 days, four feedings and no trays yet, all from Farm settings (Part 2.2). Click **Next: review**.
5. **Review**: EP-03 · 125,000 PL · 50.0 PL/m², **Total allocated** 125,000, **PL left after this: 500**. Click **Create batch**.

### 6.4 Finish stocking

Back on the delivery, 500 PL are left. **Finish stocking**:
- **Reason** **Dead on arrival**, **PL short (pcs)** `500`;
- **Note** `Weak and dead fry at the bottom of the bags`.

Click **Finish stocking**. The delivery is closed: 125,000 stocked + 500 not stocked = 125,500 counted.

**Show:**
- **Cycles**: the new cycle **2026-12-GBH-01** (the month stocked and the hatchery's short code; a January take reads 2027-01-GBH-01), beside the running **2026-09-SNA-01** and the closed **2026-04-SNA-01**.
- **Batches** → **EP-03**: **Stocking details** with the fry, SFSC, density and pond water.
- **Ponds**: EP-03 is **In production**.

**Say:**
> "Stocking joins the prepared pond, the hatchery's fry and a new batch. Finish stocking accounts for every PL counted. EP-03 now starts the same logbook EP-01 has kept for 83 days."

---

## Part 7: Distribution of feeds and the daily records · 12 min

### 7.1 What a crop's records look like (EP-01)

**Where:** **Records** → **Logbooks**, **Pond** EP-01.

**Show, from the logbook:**
- **Feeding**: four feedings a day for 83 days.
  - Each names its lot. The feed moved from Fry mash to N310, N311, N312, N313, N314 and N315 as the shrimp grew, mixed half and half for two days at each change.
  - Broadcast for the first 14 days; from day 15, four tray checks per feeding.
- **Water quality**: dawn DO and salinity every day, and weekly TAN, nitrite and alkalinity.
  - Point at the salinity drops after the rain days.
  - Use **Out of range only** to show the flagged readings and the action taken.
- **Growth sampling**: about every 7 to 10 days, and **yesterday**, ahead of the harvest. Read yesterday's **ABW** aloud: it is the size used at harvest (Part 8).
- **Mortality**, **molts**, and **stock applications**: probiotic, and dolomite weekly to keep the alkalinity up.
- Click **Export CSV**.

Then open **Batches** → **EP-01**:
- **Culture plan** → **Plan history**: the change on day 15, when trays started.
- **Daily record** in **Week** view, and **Log calendar**: every day filled.
- The figures worked out from the logbook: **DOC**, **ABW**, **FCR to date**, **estimated survival** and **estimated biomass** (about two tonnes).

**Say:**
> "Eighty-three days of feeding, water and growth records, each entered once by the technician. The batch's FCR, survival and biomass are worked out from them, and so is the feed taken from each supplier's lot."

### 7.2 Today's feeding, as the technician

**Where:** in the private window, sign in as `ysuli`. **Records** → **Record** → **Feeding sheet** (today).

**Show:** EP-01 and EP-03 on one sheet. EP-01 is not fed today: it is harvested at dawn.

**Do:** **EP-03, Feeding 3** (14:00):
- **Fed**, lot **SI-20451 · Fry mash**, `1.5` kg.
- No tray check: it is broadcast.
- Save.

**Data link:**
- In the Owner's window, **Inventory** → the SI-20451 fry mash lot → **Movement ledger**: 1.5 kg used by EP-03.
- **Activity log**: Yam's feeding from today.

Sign out of Yam's window.

### 7.3 The dawn water reading before harvest

As the Owner, go to **Records** → **Record** → **Other operations** → **Water quality**, EP-01, today 04:00:
1. **DO** `4.3`, **Salinity** `22`, **Temperature** `28`, **pH** `7.9`. Save.
2. The reading is flagged under the farm's 4.5 minimum (Part 2.3), with a recommendation.
3. **Action taken** `All paddlewheels on; harvest starts at 05:00`, then **Record action taken**.

**Data link:** the reading appears in EP-01's logbook and in the cycle report's **Water and health**.

---

## Part 8: Harvesting EP-01 (Final) · 8 min

**Say first:**
> "EP-01 is at day 84 and about 21 grams, past its 18 gram target. A semi-intensive pond is harvested in one go, so today we drain it and take everything."

**Where:** **Harvests** → **Ready to harvest** → EP-01's **Record harvest**. (The same button is on **Batches** → **EP-01**.) EP-03, stocked in Part 6, is not listed: it is still growing, so it shows on **Batches** and joins this table once a sample reaches its target.

1. **Harvest type** **Final**: the pond is emptied. **Harvest date and time** today, 05:00.
2. **Weight**: the tally is a numbered row per crate with its kg of shrimp. Typing each row is how it's done from the paper tally sheet; for the video, fill it from the total:
   - **How it was weighed** **Total weight only**. **Kg per container** `25`, **Total weight** `2089.4`. **Number of containers** reads **84**: 83 × 25 kg and 1 × 14.4 kg.
   - Click **Fill in each container**. The form goes back to **By container** with 84 numbered rows: 1 to 83 at 25.0 kg, 84 at 14.4 kg.
   - Show that a row can be changed, and that **Add container** adds row 85 (then remove it with its bin icon).
   - The totals read **Total weight** **2,089.4 kg**, **Containers** **84**.
3. **Size**: **Sample weight (kg)** `4.2`, **Pieces in the sample** `200` (or your count from the logbook). **ABW** **21.00 g**.
   - It matches yesterday's growth sample in the logbook. Had it been more than 20% below, the form would warn (Part 2.3).
   - **Estimated pieces** is about 99,500 out of 125,000 stocked: about 80% survival.
4. **Save harvest**. Answer that no shrimp are left. Confirm.

**Show:**
- **Total harvested** 2,089.4 kg, **ABW** 21.00 g, **Unsold** 2,089.40 kg.
- The **lot code**, which starts with the Farm ID 1-06-01.
- **Tally**: 84 crates, "Not on a sale".
- **Tally sheet**: the farm's copy.
- **Batches**: EP-01 is **Harvested**. **Ponds**: EP-01 is **Post-harvest**.

---

## Part 9: Delivering to the customers · 10 min

### 9.1 Sale 1: the cold storage

**Where:** on the harvest, **Sales** → **Add sale**.

1. **Customer** **Sarangani Cold Storage & Marine Corp. (sample)**. **Sale date** today.
2. **Price terms** **Base-10**, the farm's only price. **Price per kg (₱)** is worked out from the 21.00 g ABW: ₱210 + 11 × ₱5 = **₱265.00**.
3. **How it was handed over**: **In the harvest's containers**, `1-70`. **Kg sold** reads **1,750.0**, "From the containers".
4. **Payment** **Partial**: **Amount paid (₱)** `200,000`, **Paid by** `Bank transfer`, **Due date** a week from today.
5. Click **Review sale**, then **Save sale**. It gets a dispatch receipt number, DR-2026-….

**Show the sale page:** **Kg sold** 1,750.00 kg, **Total amount** ₱463,750.00, **Payment** Partial with the balance, and the **Tally**, **Payments** and **Details**.

**Do: the customer's weighing.** At its plant the cold storage weighed crate 70 at 24.6 kg.
1. In the **Tally**, type `24.6` in crate 70's **Customer's kg**.
2. Click **Save customer's kg**: **Kg sold** 1,749.60 kg, **Total amount** **₱463,644.00**. The 0.4 kg is under the 10% threshold (Part 2.3), so there's no warning.

**Print dispatch receipt**:
- the farm's name, address and GAqP number (Part 2);
- the DR number, the customer, EP-01, the ABW and its sample, the lot code;
- crates 1 to 70 and their kilos, the price, the amount and the payment;
- **Released by** and **Received by**.

Then **Print customer's tally**.

### 9.2 Sale 2: the trader

Back on the harvest, **Unsold** reads 339.80 kg: crates 71 to 84, and the 0.4 kg. **Sales** → **Add sale**:
1. **Customer** **Malapatan Seafood Trading (sample)** (added in Part 2.8). **Sale date** today.
2. **Price terms** **Base-10**: **₱265.00** per kg.
3. **In the harvest's containers**, `71-84`: **Kg sold** **339.4**.
4. **Payment** **Paid**: **Paid by** `Cash`.
5. **Review sale**, **Save sale**: **Total amount** **₱89,941.00**, paid.

Print its dispatch receipt.

**Show:** the harvest's **Tally**. Crates 1 to 70 name the cold storage's DR, crates 71 to 84 the trader's.

**Say:**
> "One harvest, two customers. Each sale hands over the harvest's own crates, so the kilos come from the harvest and nothing is sold twice. The price comes from the farm's Base-10 terms and the size measured at harvest."

---

## Part 10: Payment, then closing the batch and the cycle · 6 min

1. **Second payment.** Open the cold storage's sale. Click **Add payment**: **Paid on** today, **Amount (₱)** `263,644`, **Method** `Bank transfer`. Click **Save payment**. **Payment** turns **Paid**.
2. **The 0.4 kg.** Open the harvest. **Unsold** reads 0.40 kg. Under **Record what was not sold**:
   - **Kg to record** `0.4`;
   - **Outcome** Spoiled or lost;
   - **Note** `water loss between scales`.

   Click **Record outcome**. **Unsold** is 0.00 kg.
3. **Close the batch.** **Batches** → **EP-01** → **Close batch**.
   - The check finds no blank days, and every kg sold or accounted for.
   - Tick **I understand this batch's records will become read-only**, then click **Close batch**.
   - EP-01's final **FCR**, **survival** and **ABW** are fixed. **Ponds**: EP-01 is **Available**.
4. **Close the cycle.** **Cycles** → **2026-09-SNA-01**. Both batches are now Closed (EP-02 earlier this week).
   - Click **Close production cycle**, **Outcome** **Completed**, and confirm.
   - The cycle is read-only. Payments could still be recorded.
5. **Customers**: each customer's page lists its sale; the trader's now reads ₱89,941.00 and **1 sale**. **Harvests** → **Sales**: the tiles and the payment chips.

**Say:**
> "When the money is in and every kilo is accounted for, the owner closes the batch and the cycle. Their figures can't change after that, unless the owner reopens them with a reason."

---

## Part 11: Traceability, the whole chain · 6 min

**Take your time here: this is how the data connects.**

**Where:** **Reports** → **Traceability**. Type the lot code from Part 8, click **Find**, then **Full trace report**.

1. **01 Origin**:
   - Sto. Niño with its BFAR accreditation;
   - the delivery's receipt, its SFSC, the PL count and age;
   - **Pond preparation · before stocking**: the dolomite, chlorine and probiotic lots and their suppliers.
2. **02 Grow-out**:
   - every feed lot EP-01 ate, from Fry mash to N315, each with its supplier and kg;
   - the probiotic and dolomite applications, and their withdrawal status at harvest.
3. **03 Harvest**: the lot code, date and 2,089.4 kg.
4. **04 Where it went**:
   - the cold storage's DR, **Farm kg** 1,750.0, **Customer kg** 1,749.6;
   - the trader's DR, 339.4 kg.

Show **Internal copy** and **Customer copy**, then **Print**.

**Trace forward from a supply:**
- Search the N315 lot (from the report's grow-out list) and open its **Recall list**:
  - **Pond batches**: EP-01 and EP-02;
  - **Harvest lots**: today's lot and EP-02's lot from this week;
  - **Customers to contact**: Sarangani Cold Storage and Malapatan Seafood Trading.
- Search `MAS-0451` (the lime) or `SI-20451` (the fry mash): **Pond batches** EP-03, no harvests yet. The supplier is named on each.
- Search `GBH-DR-1210`: EP-03's new batch, from Glan Bay Hatchery.

**Say:**
> "From the lot code on a customer's receipt we go back to the hatchery's certificate, the pond's preparation and every feed lot with its supplier. From a supplier's lot we go forward to the ponds that ate it and every customer who bought from them."

---

## Part 12: Reports, cost and return · 6 min

**Where:** **Reports**.

1. **Cycle report**, **Cycle** 2026-09-SNA-01:
   - **Ponds compared**: EP-01 against EP-02, from the same delivery, both at 50 PL/m².
   - **Detailed breakdown**:
     - **Growth and feed**;
     - **Water and health** (the rain days, this morning's DO);
     - **Record keeping**: no gaps;
     - **Harvest and sales**: harvested, sold, not sold (0.4 kg), average price and customers.
2. **Compare cycles**: **Show** chooses which cycles are compared (Last 5 cycles, Last 10, This year, All cycles). **2026-04-SNA-01** against **2026-09-SNA-01**, side by side:
   - days, density, harvested, survival, FCR, final ABW and margin;
   - selling price against cost per kg.

   Open **Trend charts**.
3. **Finance**: **Status** filters the list (All cycles, Closed, Still running). Open **2026-09-SNA-01**, **By pond**:
   - **Fry**: 250,000 PL × ₱0.36 = ₱90,000.00, shared by the two ponds;
   - **Feed**: each lot at its own cost;
   - **Preparation**: dolomite, chlorine and probiotic;
   - **Sales**: EP-02's sale, and EP-01's ₱463,644.00 + ₱89,941.00;
   - **Margin**, and **Unpaid**: nothing.

   **Show cost breakdown** names each lot.

   Then open **2026-12-GBH-01**. EP-03's costs are already charged:
   - fry: ₱45,180.00;
   - preparation: 500 kg of lime at ₱12.00, chlorine and probiotic;
   - feed: the first 1.5 kg of fry mash.
4. **Inventory** → **Usage**, this month, then **Show**:
   - **Summary by item**;
   - **Movements**: MAS-0451 and SI-20451, EP-03's preparation, today's feeding;
   - **Export CSV**.

**Say:**
> "None of these figures were typed into a report. The cost of a crop is its fry, its preparation and every feed lot it ate. Its return is every sale and payment. And with two crops on record, the owner can compare them. Every dropdown that grows with the farm, such as customers, ponds, lots, cycles and document types, can be searched by typing."

---

## Closing · 1 min

> "To recap:
> - The farm was registered and set up once, and each person, document, hatchery, customer, item, supplier and pond was added through its own form.
> - Supplies arrived on two suppliers' receipts and became lots.
> - The new pond was prepared with stock from those lots.
> - Fry were ordered from the hatchery for that pond, received, stocked at 50 per square metre, and every PL was accounted for.
> - Feed went from the lots to the ponds, feeding by feeding, as EP-01's logbook shows.
> - EP-01 was harvested whole at market size, crate by crate, and its size matched the logbook's samples.
> - Two customers took its crates at the farm's Base-10 price, with dispatch receipts and payments. The batch and the cycle were then closed.
>
> Each record links to the next, so any delivery traces back to the pond, the hatchery and the supplier."

---

## One-page flow (for a slide)

```
Farm registered (System Administrator) → setup: profile + Farm ID · settings (semi-intensive, feeding times, Base-10) · standards (40–60 PL/m²)
     │   add forms: person + sign-in · document · hatchery · customer · item type · item · supplier · pond EP-03
     ▼
Receipts MAS-0451 + SI-20451 ──► lots ┬──► Pond preparation (lime, chlorine, probiotic) ──► EP-03 Prepared ─┐
                                     │                                                                    │
Hatchery (BFAR) ──► Fry order (EP-03) ──► Received (count, cost, SFSC) ──► Stock a batch: cycle + batch ◄──┘
                                     │                                          └► Finish stocking (every PL accounted for)
                                     └──► Feeding sheet (lot per feeding, trays from day 15) ──► logbook: water, growth,
                                                                                                mortality, applications
                                                                                           │
                                                                                           ▼
                                  Final harvest EP-01 (84 crates, ABW checked against the logbook, lot code)
                                                                                           │
                                                                                           ▼
                     Sale 1: cold storage, crates 1–70 ──► DR · customer's kg      Sale 2: trader, crates 71–84 ──► DR
                                                                                           │
                                                                                           ▼
                                 Payments ──► not sold 0.4 kg ──► Close batch ──► Close cycle
                                                                                           │
                                                                                           ▼
         Traceability (lot ⇄ supplier lot ⇄ hatchery receipt) · Cycle report · Compare cycles · Finance
```

## If something differs on screen
- **A hatchery won't save** and says a required field is empty: the phone is required. The sample hatchery has a placeholder number (0917 000 2002) once the data is rebuilt; a hatchery you add needs one.

- **A dropdown has no search field:** it shows one from 8 choices up; a shorter list opens as a plain list. Type in it either way: a letter jumps to the first choice starting with it.
- **EP-01 isn't at DOC 84 or ready to harvest:** the sample data was built on an earlier day. Rebuild it on the recording day (Before you start, step 1).
- **EP-03, the trader, the supplier or Liza already exist:** this is a second take on the same data. Rebuild it.
- **Liza is on People twice:** her account was made under **Users** with **For: A new person**. Open the Liza you added, **Link an existing account**, choose `lmendoza` and **Link**: the account moves to her and the profile made from it is removed.
- **For doesn't list Liza:** she already has an account, or she is marked Left.
- **The receipt number warning appears on the feed receipt:** it only counts receipts of the same kind. A feed receipt and a pond stock receipt may share a number.
- **The arrival time is refused:** it can't be earlier than the order's step. Leave **Arrived** at now.
- **The harvest warns about the ABW:** the pieces don't match yesterday's growth sample. Recount them as in "The harvest's size comes from the logbook".
- **Close batch lists today as blank:** today is the harvest day, with no feeding after the dawn harvest. Confirm and close.
- **A button isn't there:** the step before it isn't done.
  - **Mark prepared** needs an entry.
  - **Stock a batch** needs a Prepared pond and a received delivery.
  - **Finish stocking** needs the PL left to be given a reason.
  - **Close batch** needs every kg sold or recorded as not sold.
  - **Close production cycle** needs every batch closed.
  - A technician doesn't see settings, money or reports.
- **A warning appears** (density, PL age, water out of range): it comes from Farm standards (Part 2.3). Say so: it's the setup at work.
- **A mistake while recording:** use **Correct** or **Void** with a reason. The Activity log shows the correction.
  - A receipt can be voided, or its date changed, only while none of its stock is used.
  - A harvest can be voided only while no sale sells from it; crates already on a sale can't be changed.
  - A sale with payments keeps its customer, its date can't move after the first payment, and its total can't go below what is paid.
