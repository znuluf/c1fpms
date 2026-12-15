# Full demo walkthrough: from registering the farm to the customer

The script for the resubmitted video. The panel asked for:

> "A recorded video simulating the entire process, including pond preparation, receipt of shrimp stocks from the hatchery, receipt of supplies from suppliers, distribution of feeds, shrimp harvesting, and delivery to customers. The simulation should clearly demonstrate how these activities are interconnected and how data flows across the entire process."

This walkthrough starts from an **empty system**. A new farm is registered, set up, and taken through **one whole crop**: supplies bought, a pond prepared, fry received and stocked, fed, harvested, sold and paid for, then closed. Nothing on screen comes from sample data, so every figure in the reports at the end was typed during the video.

Every part says **where to go**, **what to type**, and **what to point out**. The **Data link** lines are the point of the video: each shows where a value typed in one place turns up in another. Plan **60 to 75 minutes** of recording; Parts 2 and 12 can be run quickly.

---

## What the panel asked for, and where the video shows it

| Asked for | Part | The link the video shows |
|---|---|---|
| (Start) Registering the farm | 1, 2 | The farm's code, name, address and Farm ID print on every receipt and lot code |
| Receipt of supplies from suppliers | 4, and again in 7.1 | Each line of the supplier's receipt becomes a stock lot with its cost per kg |
| Pond preparation | 5 | Lime, chlorine and probiotic leave those lots; their cost goes to the batch |
| Receipt of shrimp stocks from the hatchery | 6.1 | The fry delivery keeps the hatchery's accreditation and the SFSC number |
| Stocking (joins the two above) | 6.2 | Prepared pond + received fry = a new cycle and batch |
| Distribution of feeds | 7 | Each feeding takes kg from a named supplier lot and charges the batch |
| Shrimp harvesting | 8 | Weighed crate by crate; gets a lot code from the Farm ID |
| Delivery to customers | 9, 10 | The sale hands over those crates, prints the dispatch receipt and records payment |
| How it all connects | 11, 12 | One trace report links the customer back to the hatchery and the supplier; the cycle report and finance add up every step |

---

## The story and the values

**Bayside Shrimp Farm** (a made-up farm), owned by **Ana Reyes**, with one earthen pond, **EP-01**, 2,000 m². A real crop takes about 90 days, so the records are entered **with their real dates in the past**. The app accepts any past date for an entry and checks the order of events: no stocking before the fry arrived, no feeding before stocking, no harvest in the future. Today, the day you record, is called **D**. Fill in the "Your date" column before you start.

| Day | Example (D = 15 Dec 2026) | What happens | Part | Your date |
|---|---|---|---|---|
| D−100 | 6 Sep 2026 | Supplier receipt SI-20451: lime, chlorine, probiotic, fry mash | 4 | |
| D−99 | 7 Sep | EP-01 drained, dried and tilled | 5 | |
| D−97 | 9 Sep | 150 kg lime applied | 5 | |
| D−96 | 10 Sep | Filled with filtered seawater | 5 | |
| D−95 | 11 Sep | 30 kg calcium hypochlorite applied | 5 | |
| D−92 | 14 Sep | 1 kg probiotic applied | 5 | |
| D−90 | 16 Sep | Fry arrive 05:45; EP-01 stocked 08:00; first feeding 14:00 | 6, 7 | |
| D−60 | 16 Oct | 300 dead shrimp found (birds) | 7.3 | |
| D−50 | 26 Oct | Supplier receipt SI-20890: grower feed | 7.1 | |
| D−45 | 31 Oct | Liza feeds grower pellets | 7.2 | |
| D−30 | 15 Nov | Low DO reading, action taken | 7.3 | |
| D−20 | 25 Nov | Probiotic applied | 7.3 | |
| D−7 | 8 Dec | Growth sample 18.2 g | 7.3 | |
| D−1 | 14 Dec | Last feeding before harvest | 7.2 | |
| **D** | 15 Dec | Harvest, sale, payments, closing | 8 to 12 | |

| What | Value | Where it shows up again |
|---|---|---|
| Farm | **Bayside Shrimp Farm**, code `BAYSIDE`, Brgy. Siguel, General Santos City | Sign-in, receipts, lot codes |
| Owner | **Ana Reyes**, username `areyes`, password `Bayside2026` | The Owner for the whole video |
| Technician | **Liza Mendoza**, username `lmendoza`, temporary password `Liza2026tech` | Stocking, feeding, the Activity log |
| Pond | **EP-01**, earthen, 50 m × 40 m = 2,000 m², intensive | Every part |
| Supplier | **Feed dealer, National Highway, GenSan**, Mr. Danilo Uy, 0917 123 4501 | Suppliers tab, receipts, lots, trace report |
| Hatchery | **Sarangani Bay Hatchery (sample)**, short code `SBH`, BFAR accredited | Fry delivery, cycle code, trace report |
| Fry | Receipt `SBH-DR-0916`, **160,000 PL**, PL12, ₱57,600.00, SFSC `SFSC-2026-SBH-0916` | Stocking, cycle finance, trace |
| Density | 160,000 PL ÷ 2,000 m² = **80 PL/m²** | Within the 70 to 90 band in Farm standards |
| Harvest | 120 crates: 119 of 20.0 kg and 1 of 12.4 kg = **2,392.4 kg**; sample **5 kg ÷ 262 pcs = 19.08 g** | Sale, receipt, trace |
| Price | Base-12 **Processing plant**: ₱300/kg at 12 g + ₱10 per g above → **₱370.80/kg** | Sale line |
| Sale | **GenSan Shrimp Processing (sample)**, 2,392.4 kg → **₱887,101.92** | Receipt, customer, reports |
| Customer's weighing | Crate 120 at **12.0 kg** (farm 12.4) → 2,392.0 kg, **₱886,953.60** | 0.4 kg stays on the harvest |
| Payments | ₱500,000.00 at the sale, ₱386,953.60 later | Balance, finance |

---

## Before you start

1. **Start the clean database** (no sample farms). In the Codespace, delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/`, then run:
   ```bash
   SEED_SAMPLE_DATA=0 bash .devcontainer/start-fpms.sh
   ```
   It holds only the System Administrator account and the reference data. Run it again before every take.
2. **The System Administrator** signs in with the farm code left blank, user `admin`, and the password in your `ADMIN_INITIAL_PASSWORD` Codespace secret.
3. **Browser** at about 1440 px wide, zoom 100%. Keep a private window ready for Liza in Part 7.
4. **Do one dry run.** If a step differs from the screen, follow the screen; the message on screen says what to change.

---

## Part 1: Registering the farm · 6 min

### 1.1 The System Administrator opens registration

**Where:** sign in as `admin` (farm code blank). Sidebar → **System** → **Farms**.

**Show:**
- The farm list is empty: "No farms registered."
- **Farm registration** reads **Closed**. The System Administrator looks after the installation but never sees a farm's production, stock or sales.

**Do:** click **Open registration** and confirm. Sign out.

**Say:**
> "The system runs on one computer at the farm. Registration stays closed, so only the farm we are onboarding can sign up. The administrator opens it for this one farm."

### 1.2 The Owner registers the farm

**Where:** the sign-in page now shows **Register a new farm**. Click it.

**Step 1, Farm:**
- **Farm name** `Bayside Shrimp Farm`. **Farm code** is suggested from the name; type `BAYSIDE`.
- **Where is the farm?**: **Street, purok or sitio** `Purok 5, coastal road`, **Province** South Cotabato, **City / Municipality** General Santos City, **Barangay** Siguel (type `sig` in the list), **Postal code** `9500`, **Country** Philippines.
- Click **Next**.

**Step 2, Owner account:**
- **First name** `Ana`, **Surname** `Reyes`. **Username** is suggested (`areyes`).
- **Email** `ana.reyes@bayside.example.com`, **Password** `Bayside2026`. The strength meter fills; a weak password is stopped here.
- Click **Review**.

**Step 3, Review:** point at **Change farm details** and **Change owner details**, then click **Create farm account**.

**Show:** the app signs Ana in and opens the **Overview**. It is empty, apart from **Set up your farm**: **Complete the farm profile** and **Add ponds**.

**Say:**
> "One form creates the farm, its owner, the two roles and the farm's starting lists, such as the document types and pond name prefixes. Either all of it is saved, or none of it is."

### 1.3 The administrator closes registration

Sign in as `admin` again (or do it at the end). **Farms** now lists **BAYSIDE · Bayside Shrimp Farm**, registered today, **1** account, **Active**. Click **Close registration**. Sign out, and sign in as `areyes` with farm code `BAYSIDE`.

**Data link:** the farm code is what every user of this farm types at sign-in.

---

## Part 2: Setting up the farm · 12 min

Everything set up here is used later. Name the later part each time.

### 2.1 Farm profile and Farm ID

**Where:** **Overview** → **Set up your farm** → **Complete the farm profile**, or **Farm administration** → **Farm** → **Profile**.

**Show and do:**
1. **Farm details**: opening the profile gives the farm its **Farm ID**, made of the area (0, General Santos City), the place code and a farm number. **Total farm area (hectares)** `0.5`.
2. **Address**: already filled in from registration.
3. **Contact**: **Contact person** `Ana Reyes`, **Phone** `0917 000 2026`.
4. Click **Save profile**.

**Data link:** the farm's name, address and phone print at the top of the dispatch receipt (Part 9). The Farm ID begins every harvest lot code (Part 8) and locks once the first lot code is issued.

### 2.2 Farm settings

**Where:** **Farm** → **Settings** → **General**.

1. **Production settings**: **Default farming system** Intensive, **Default target harvest ABW (g)** `18`, **Maximum days of culture (DOC)** `90`, **Harvest weights in** Kilograms.
2. **Culture plan for new batches**: **Feeding times** 06:00, 10:00, 14:00, 18:00 (four feedings).
3. **Base-[grams] prices**: click **Add a price**. **Base (g)** `12`, **Price at base (₱/kg)** `300`, **Per gram above (₱)** `10`, **Label** `Processing plant`.
4. **System preferences**: **Follow up unsold shrimp after (days)** `7`.
5. Click **Save settings**.

**Data link:** the feeding times become EP-01's plan when it is stocked (Part 6), so its feeding sheet has four feedings (Part 7). The Processing plant price works out the sale price from the harvest's size (Part 9).

### 2.3 Farm standards

**Where:** **Farm** → **Standards**.

1. **Water-quality ranges**: the Philippine standard (PNS/BAFS 197) for each parameter: DO 4.0 ppm or more, temperature 25 to 30 °C, pH 7.5 to 9.0, salinity 15 to 25 ppt, and so on.

   **Edit:** on **Dissolved oxygen (DO)**, set **Farm min.** to `4.5` and click **Save**. The row shows that it differs from the standard; point at **Reset to standard**.
2. **Stocking density ranges**: earthen intensive, 70 to 90 PL/m².
3. **Warning thresholds**: PL age 10 to 20 days, feeding 3× the 7-day average, daily mortality 1%, ABW drop 20%, customer's kg differing by 10%.
4. Click **I have reviewed these standards**.

**Data link:** the DO minimum flags the reading in Part 7.3; the density band checks EP-01 in Part 6.2; the PL age range checks the PL12 fry in Part 6.1.

### 2.4 The farm's lists

1. **Farm** → **Settings** → **Item types**. Feed Stocks start with starter, grower and finisher. Under Pond Stocks, add `Lime`, `Disinfectant` and `Probiotic` (**Add type** after each). Point at **Package units** (sack, pack, drum…).

   **Data link:** these types are offered when the supplies are added (Part 4).
2. Harvest containers need no setup: at harvest, each container is a numbered row with its kg (Part 8).
3. **Farm administration** → **Ponds** → **Prefixes**: **Earthen Pond**, short code **EP**, created at registration.

### 2.5 Documents

**Where:** **Farm administration** → **Documents**. **Required documents** lists what the farm must keep.

**Do:** **Add document**: in **Category**, type `bfar` to narrow the list and choose **Fisheries (BFAR)**, then **Document title** **BFAR Fishpond / Aquafarm Registration**, **Reference number** `BFAR-R12-FP-DEMO-001`, **Issue date** a year ago, **Expiry date** two years from today, **Notes or location** `hard copy in the office binder`. Save.

Click the new row: the document opens on its own page, with its status and dates, **Copy of the document** (add a photo or PDF of the paper here), and **Renewal history**. **Renew** is on the page too: its dialog keeps the category, title and agency fixed and asks only for the new number, dates and notes, while **Edit** fixes a mistake on this record.

**Data link:** the BFAR registration number prints on the dispatch receipt (Part 9).

### 2.6 Personnel

Everyone working on the farm is on **People**, and only those who record data get a sign-in account. Start with the person, then give the account from their page.

**Where:** **Farm administration** → **Personnel** → **People**. The owner's own profile is there, made from the owner's account.

1. Click **Add a person**: **First name** `Liza`, **Last name** `Mendoza`, **Birthdate** `2001-03-14`, **Sex** Female, **Position** Farm technician, **Date hired** today, under **Highest education** **Level** College, **School** `Mindanao State University – General Santos`, **Course or strand** `BS Fisheries`, **Year finished** `2022`, and an emergency contact. Save. Her page opens.
2. Under **Licenses and certificates**, click **Add**: **TESDA Aquaculture NC II**, **Number** `15-1263-0042` (optional), an expiry date next month. Save, then add a photo of it.
3. **Sign-in account** reads "No sign-in account". Click **Give a sign-in account**. **Users** opens **New account** with **For** set to Liza Mendoza and her name filled in: **Role** Farm Technician, **Username** `lmendoza` (suggested), **Email** `liza@bayside.example.com`, **Temporary password** `Liza2026tech`. Save.
4. Back on her page (**People** → Liza Mendoza), **Sign-in account** shows `lmendoza`, Farm Technician, **Active**.

Point out:
- **Mark as left** on a person's page also turns off their sign-in, so someone who leaves cannot sign in. Don't click it now.
- An account added under **Users** for **A new person** gets its profile on People at once. **Link an existing account** on a person's page moves an account off a profile made from it, if that profile was never filled in, so nobody is listed twice.

**Say:**
> "Everyone working here has a page, even the caretaker who never signs in: age, schooling, licenses. The farm keeps its own list of license names, and the owner is told before one expires. A technician gets a sign-in account from their page. They record the daily work but can't see money, settings or reports, and must change the temporary password at first sign-in. Liza sees her own profile and can update her phone and emergency contact; the rest is the owner's."

**Data link:** Liza is assigned to EP-01 at stocking (Part 6) and records feedings under her own name (Part 7).

### 2.7 Hatchery and customer

1. **Resource management** → **Hatcheries** → **Add hatchery**:
   - **Hatchery name** `Sarangani Bay Hatchery (sample)`, **Short code** `SBH`, **Address** `Glan, Sarangani`, **Contact person**, **Phone**.
   - **BFAR accreditation no.** `HA-R12-SAMPLE-0916`, **Accreditation expires** a year from today. Save.
   - Open the hatchery and click **Edit**. Under **BFAR accreditation**, the number has **Edit** (to correct a typo) and the panel has **Add renewal**; there is no Remove, because deliveries and the trace report name the accreditation. **Cancel**.
   - Click the number to open its page: its dates, the stockings made under it (filled in after Part 6), **Copy of the certificate**, **Edit** and **Renew**.
2. **Farm administration** → **Customers** → **Add customer**:
   - **Company**, **Customer name** `GenSan Shrimp Processing (sample)`, **Contact person** `Plant receiving`, **Phone**, **Address** `Calumpang, General Santos City`. Save.

**Data link:** the hatchery's short code becomes part of the cycle code (Part 6), and its accreditation prints on the trace report (Part 11). The customer is chosen on the sale (Part 9).

---

## Part 3: The pond · 3 min

**Where:** **Farm administration** → **Ponds** → **Add pond**.

- **Construction (pond type)** Earthen. **Pond number** `1`, so the code is **EP-01**.
- **Length (m)** `50`, **Width (m)** `40`: **Area (m²)** shows 2,000.
- **Maximum depth (m)** `1.5`. **Farming system** follows the farm setting (Intensive).
- **Inlet type**, **Outlet type**, **Aeration system** (e.g. 4 paddlewheels).
- Click **Save pond**.

**Show:** EP-01 is **Available**. Its tabs: **Overview**, **Preparation**, **Details**, **Batches**, **History**. On the **Overview**, **Set up your farm** is now done.

---

## Part 4: Supplies from the supplier · 8 min

The pond needs lime, chlorine and probiotic before it can be stocked, and the fry need feed. They come first: the items, the supplier who sells them, then the supplier's receipt.

### 4.1 Add the items

**Where:** **Resource management** → **Inventory** → **Add item**. Add four items, each with **Save item**:

| Stock | Product name | Type | Unit | Package unit · size |
|---|---|---|---|---|
| Pond Stock | `Agricultural lime` | Lime | kg | sack · 25 |
| Pond Stock | `Calcium hypochlorite 70%` | Disinfectant | kg | drum · 45 |
| Pond Stock | `Bacillus probiotic` | Probiotic | kg | pack · 1 |
| Feed Stock | `Fry mash` (code `FM`) | Starter | kg | pack · 1 |

Set **Reorder level** on the fry mash to `5`. Point at **Withdrawal period (days)**: a treatment with one is checked against the harvest date.

### 4.2 Add the supplier

**Where:** **Inventory** → **Suppliers** tab → **Add supplier**.

- **Supplier name** `Feed dealer, National Highway, GenSan`, **Contact person** `Mr. Danilo Uy`, **Phone** `0917 123 4501`.
- **Address** `National Highway, General Santos City`, **Notes** `Delivers feed on Tuesdays and Fridays. Pay within 30 days.`
- Click **Save**. The supplier is listed with **No receipts yet**.

Point out: a supplier can also be added from the receipt form with **New supplier…**; its phone and address are filled in here later. Hatcheries are kept apart, under Resources (Part 2.7), because fry sources carry permits and accreditations.

### 4.3 Record the receipt

Feeds and pond stocks go on separate receipts; the supplier's one paper receipt is entered twice with the same number.

**Where:** **Inventory** → **Record pond stock receipt**.

- **Receipt number** `SI-20451`, **Date received** D−100, **Supplier**: choose `Feed dealer, National Highway, GenSan` from the list.
- **Items on the receipt** (click **Add item** for each line):

| Item | Quantity | Amount (₱) | Expiry date |
|---|---|---|---|
| Agricultural lime | 8 sacks (200 kg) | 2,400 | none |
| Calcium hypochlorite 70% | 1 drum (45 kg) | 9,450 | a year after D |
| Bacillus probiotic | 5 packs (5 kg) | 4,250 | a year after D |

- The **Receipt total** reads ₱16,100.00. Click **Save receipt**.
- Then **Record feed receipt**: the same receipt number, date and supplier, with **Fry mash** 30 packs (30 kg), ₱5,550, expiry 6 months after D. Save. No warning appears, because a feed receipt and a pond stock receipt may share the supplier's number.

**Show:**
- **Inventory** → **Receipts**: one row per receipt. Two rows for SI-20451, **Pond stock receipt · 3 items** ₱16,100.00 and **Feed receipt · 1 item** ₱5,550.00, both **Not used yet**. The chips filter **Feed receipts** and **Pond stock receipts**.
- Open the pond stock receipt. **Items on the receipt** lists each line with **Received**, **On hand**, **Unit cost** and **Amount**: lime ₱12.00/kg, chlorine ₱210.00/kg, probiotic ₱850.00/kg. **Details** names the supplier and who recorded it.
- Open the lime line. Its **Movement ledger** has one row: the receipt. **Open the whole receipt** goes back.
- **Suppliers** → the feed dealer: **Bought this year** ₱21,650.00, **Receipts** 2 (1 feed · 1 pond stock), and both receipts listed.

**Do (optional, about 30 s): a receipt entered twice.** Click **Record pond stock receipt** again and type `SI-20451`. A warning says a pond stock receipt with that number from the feed dealer is already recorded, with a link to it. Click **Cancel**. Had it been saved by mistake, the receipt's page has **Void**, with a reason, while none of its stock has been used.

**Say:**
> "The supplier is set up once, with a contact, and every receipt picks it from the list, so it is never spelled two ways. Each receipt is one record: its lines become lots, each with its own cost and expiry. Whenever this stock is used, on the pond or in feeding, the lot is named, so we always know which supplier it came from and what it cost."

---

## Part 5: Pond preparation · 6 min

**Where:** **Ponds** → **EP-01** → **Preparation** → **Add an entry**. Enter each one with its date, then click **Add entry**:

| Done at | What kind of entry | Details |
|---|---|---|
| D−99 07:00 | Work done | `Drained, sun-dried and tilled the bottom` |
| D−97 07:00 | Pond stock applied | **Agricultural lime** lot, **Quantity** `150`; **Note** `Lime on the wet bottom` |
| D−96 06:00 | Work done | `Filled to 1.2 m with seawater through 300-micron filter bags` |
| D−95 17:00 | Pond stock applied | **Calcium hypochlorite 70%** lot, `30`; `Chlorinated the water; paddlewheels on` |
| D−92 06:30 | Pond stock applied | **Bacillus probiotic** lot, `1`; `Probiotic for water color` |

After the first entry, EP-01 turns **Under preparation**. Then click **Mark prepared**. EP-01 is **Prepared**.

**Show:** **History** tab: Available → Under preparation → Prepared.

**Data link:** **Inventory** → the lime lot → **Movement ledger**: 150 kg used on EP-01, 50 kg on hand. The same for the chlorine (15 kg left) and probiotic (4 kg left).

**Say:**
> "The lime, chlorine and probiotic came out of the supplier's lots. Their cost is now waiting on EP-01, and it will be charged to the batch stocked here. Only a Prepared pond can be stocked."

---

## Part 6: Fry from the hatchery, then stocking · 8 min

### 6.1 Receive the fry

**Where:** **Production management** → **Cycles** → **Fry deliveries** → **Receive fry**. With no orders waiting, the form opens straight away (**Receive fry without an order**). An order can also be recorded ahead with **Record an order**.

- **Hatchery** Sarangani Bay Hatchery (sample).
- **Receipt number** `SBH-DR-0916`. **Arrived** D−90 05:45.
- **PL counted (pcs)** `160,000`. **PL age (days)** `12`.
- **Amount on the receipt (₱)** `57,600`: the guide shows ₱0.36 per PL.
- **Shrimp Fry Source Certificate no.** `SFSC-2026-SBH-0916`.
- **Notes** `Bags in good condition; stress test passed`.
- Save.

**Show:** the delivery page: **Steps** (Received), the hatchery's BFAR accreditation copied onto it, and the fry cost.

**Data link:** PL12 is inside the 10 to 20 day range (Part 2.3). The SFSC number traces the shrimp back to the hatchery (Part 11). The ₱57,600 becomes the cycle's fry cost (Part 12).

### 6.2 Stock a batch

**Where:** on the delivery, click **Stock a batch from this delivery**. (From **Cycles** → **Stock a batch**, the delivery is under **Show older deliveries**, because its arrival day is past.)

1. **Fry source**: SBH-DR-0916, 160,000 PL left. **Next: ponds**.
2. **Ponds and PL allocation**: only Prepared ponds appear. Tick **EP-01**, `160,000`. **Density** 80 PL/m², within range. **Next: pond details**.
3. **EP-01**:
   - **Stocking date and time** D−90 08:00. It must be on the day the fry arrived, or the next day.
   - **Assigned technician(s)**: **Liza Mendoza**.
   - **Pond water before stocking**: **DO** `5.2`, **Temperature** `28.5`, **pH** `7.9`, **Salinity** `20`.
   - **Acclimation (minutes)** `45`, **Initial survival estimate (%)** `90`.
4. **Culture plan**: target ABW 18 g and 90 days, and the four feeding times, from Farm settings (Part 2.2). **Next: review**.
5. **Review**: total allocated 160,000, **PL left after this: 0**. Click **Create batch**.

**Show:**
- **Cycles** → **Cycles**: a new cycle **2026-09-SBH-01** (the month stocked and the hatchery's short code).
- **Batches** → **EP-01**: **Stocking details** (the fry, SFSC, stocking, pond water), **Culture plan**, **Daily record**, **Feeding**, **Logs**, **Harvests**. DOC is about 90.
- **Fry deliveries**: SBH-DR-0916 is **Stocked**. **Ponds**: EP-01 is **In production**. **Overview**: EP-01 appears with its DOC.

**Say:**
> "Stocking joins three records: the prepared pond, the hatchery's fry and a new batch in a new cycle. From here on, everything recorded on EP-01 belongs to this batch."

---

## Part 7: Grow-out: feeding and the daily records · 12 min

### 7.1 More supplies arrive

**Where:** **Inventory** → **Add item**: Feed Stock, **Product name** `Grower pellet`, code `GP2`, **Feed type** Grower, sack · 20 kg, **Reorder level** `100`. Save.

**Record feed receipt**: `SI-20890`, **Date received** D−50, **Supplier** the feed dealer from the list, **Grower pellet** 50 sacks (1,000 kg), **Amount (₱)** `102,000`, expiry 6 months after D. Save. The unit cost is ₱102.00/kg. Under **Suppliers**, the feed dealer now shows 3 receipts and ₱123,650.00 bought.

### 7.2 Feeding, as the technician

**Where:** in the private window, sign in with farm code `BAYSIDE`, `lmendoza`, `Liza2026tech`. Set her new password, e.g. `Liza2026pond`. A technician sees her pond and the record pages, and no settings, money or reports.

**Records** → **Record** → **Feeding sheet**. Record three days. For each one, set **Date**, then click **Record Feeding n** on EP-01:

| Date | Feeding | Time fed | Lot | Kg |
|---|---|---|---|---|
| D−90 | Feeding 3 | 14:00 | **SI-20451 · Fry mash** | `1.5` |
| D−45 | Feeding 1 | 06:00 | **SI-20890 · Grower pellet** | `9` |
| D−1 | Feeding 1 | 06:00 | **SI-20890 · Grower pellet** | `18` |

Click **Save 1 feeding** after each one. On D−45, also show **Not fed** (it asks why) and **Another feed** (a second lot mixed in), without saving them.

**Say:**
> "For the video we record a few days. On the farm, the technician records every feeding, every day. Each feeding names the lot, so the feed leaves that supplier's stock and its cost goes to this pond's batch."

**Data link:** in the Owner's window, **Inventory** → the fry mash lot → **Movement ledger**: 1.5 kg used by EP-01, 28.5 kg on hand. **Personnel** → **Activity log**: Liza's feedings, under her name. Sign out of Liza's window.

### 7.3 The other records

**Where:** as the Owner, **Records** → **Record** → **Other operations**. For each one, choose EP-01, set its date and time, then click **Save**:

1. **Mortality**, D−60 06:00: **Dead shrimp counted (pcs)** `300`, **Cause** Other, `birds at dawn`; **Action taken** `Bird netting repaired`.
2. **Water quality**, D−30 05:30: **DO** `4.3`, **Temperature** `29`, **pH** `8.1`, **Salinity** `21`. It is **flagged**: 4.3 is under the farm's 4.5 minimum (Part 2.3), and a recommendation is shown. In **Water-quality alert status**, **Action taken** `Second paddlewheel switched on`, then **Record action taken**.
3. **Stock application**, D−20 07:00: the **Bacillus probiotic** lot, `0.5`, **Reason for treatment** `probiotic schedule`, **Method** `broadcast`.
4. **Growth sampling**, D−7 07:00: **Shrimp counted (pcs)** `50`, **Sample weight (g)** `910`. **ABW** shows 18.2 g. **Estimated survival (%)** `80`.

**Show where they land:**
- **Records** → **Logbooks**: every entry, with **Out of range only** and **Export CSV**.
- **Overview** → **Daily log status**: the days recorded, and the days left blank (shown as gaps, not overdue).
- **Batches** → **EP-01**: the growth sample puts EP-01 in **Ready to harvest** (18.2 g is past the 18 g target), with its estimated biomass. **Overview**'s **Upcoming harvests** shows it too.

---

## Part 8: Harvesting EP-01 · 7 min

**Where:** **Batches** → **EP-01** → **Record harvest**.

1. **Harvest type** **Final**: the pond is emptied.
2. **Harvest date and time**: today, 05:00.
3. **Weight**: the tally is a numbered row per crate with its kg of shrimp. From the paper tally sheet each row is typed; for the video, fill it from the total:
   - **How it was weighed** **Total weight only**. **Kg per container** `20`, **Total weight** `2392.4`. **Number of containers** reads **120**: 119 × 20 kg and 1 × 12.4 kg.
   - Click **Fill in each container**. The form goes back to **By container** with 120 numbered rows: 1 to 119 at 20.0 kg, 120 at 12.4 kg.
   - The totals read **Total weight** 2,392.4 kg, **Containers** 120.
4. **Size**: **Sample weight (kg)** `5`, **Pieces in the sample** `262`. **ABW** is worked out: **19.08 g**. **Estimated pieces** shows about 125,400.
5. Click **Save harvest**. Answer that no shrimp are left. Confirm.

**Show the harvest page:**
- **Total harvested** 2,392.4 kg, **ABW** 19.08 g, **Unsold** 2,392.40 kg.
- The **lot code** in the subtitle: the Farm ID (Part 2.1), the year, the pond and the harvest number.
- **Tally**: the 120 crates, each "Not on a sale".
- **Tally sheet** prints the farm's copy.
- **Batches**: EP-01 is **Harvested**. **Ponds**: EP-01 is **Post-harvest**.

**Say:**
> "The harvest records what came out of the pond, crate by crate, and how big the shrimp are. It gets a lot code that the customer can trace."

---

## Part 9: Delivering to the customer · 8 min

**Where:** on the harvest page, **Sales** → **Add sale**.

1. **Customer** GenSan Shrimp Processing (sample). **Sale date** today.
2. **What was sold**: the harvest is chosen. **Price terms** **Processing plant** (Base-12, Part 2.2). **Price per kg (₱)** is worked out from 19.08 g: **₱370.80**.
3. **How it was handed over** **In the harvest's containers**: **Containers for this customer** `1-120`. **Kg sold** reads 2,392.4, "From the containers".
4. **Payment** **Partial**: **Amount paid (₱)** `500,000`, **Paid by** `Bank transfer`, **Due date** a week from today.
5. **Review sale**, then **Save sale**. It gets dispatch receipt number DR-2026-….

**Show the sale page:** **Kg sold** 2,392.40 kg, **Total amount** ₱887,101.92, **Payment** Partial with the balance; the **Tally** of 120 crates; **Payments**; **Details** with the harvest link.

**Do: the customer's weighing.** At their plant the processor weighed crate 120 at 12.0 kg. In the **Tally**, type `12` in crate 120's **Customer's kg**, then click **Save customer's kg**. **Kg sold** becomes 2,392.00 kg and **Total amount** ₱886,953.60. A 0.4 kg difference is under the 10% threshold (Part 2.3), so there's no warning.

**Print:**
- **Print dispatch receipt**: the farm's name, address and BFAR registration (Parts 2.1, 2.5); the DR number, customer, pond, ABW, lot code; the 120 crates; the total kilos, price, amount and payment. **Released by** and **Received by** are signed at the truck.
- **Print customer's tally**: the customer's copy of the crates and kg.

**Say:**
> "The sale hands over the harvest's own crates, so its kilos come from the harvest. The farm's weighing stays on the harvest; the customer's weighing is kept on the sale."

---

## Part 10: Payment and closing the crop · 6 min

1. **Second payment.** On the sale page, **Add payment**: **Paid on** today, **Amount (₱)** `386,953.60`, **Method** `Bank transfer`. **Save payment**. **Payment** turns **Paid**.
2. **The 0.4 kg.** Open the harvest (the **Harvest** link in **Details**). **Unsold** reads 0.40 kg. Under **Record what was not sold**: **Kg to record** `0.4`, **Outcome** Spoiled or lost, **Note** `water loss between scales`. **Record outcome**. **Unsold** is 0.00 kg.
3. **Close the batch.** **Batches** → EP-01 → **Close batch**. The check lists the days with no feeding or water record (the days not entered for the video) and confirms that every kg is sold or accounted for. Tick **I understand this batch's records will become read-only** and click **Close batch**. The final FCR, survival and ABW are fixed. EP-01 is **Available** again.
4. **Close the cycle.** **Cycles** → **2026-09-SBH-01** → **Close production cycle**, **Outcome** Completed. Confirm. The cycle's records are read-only; payments could still be recorded.

**Say:**
> "When the money is in and every kilo is accounted for, the owner closes the batch and the cycle. Their figures can't change after that, unless the owner reopens them with a reason."

---

## Part 11: Traceability, the whole chain · 6 min

**Take your time here: this is how the data connects.**

**Where:** **Reports** → **Traceability**. Type the lot code from Part 8, click **Find**, then **Full trace report**. Walk down it:

1. **01 Origin**: Sarangani Bay Hatchery with its BFAR accreditation (Part 2.7); receipt SBH-DR-0916, SFSC-2026-SBH-0916, 160,000 PL at PL12 (Part 6.1); **Pond preparation · before stocking**: the lime, chlorine and probiotic, and their supplier receipt SI-20451 (Parts 4, 5).
2. **02 Grow-out**: the fry mash and grower pellet, each with its lot and supplier (Parts 4, 7); the probiotic treatment and its withdrawal status at harvest.
3. **03 Harvest**: the lot code, date and 2,392.4 kg.
4. **04 Where it went**: DR-2026-…, GenSan Shrimp Processing, **Farm kg** 2,392.4, **Customer kg** 2,392.0.

Show **Internal copy** and **Customer copy** (no costs), then **Print**.

**Now trace forward from a supply.** Search `SI-20890` and open the grower pellet's **Recall list**:
- **Pond batches that received it**: EP-01.
- **Harvest lots that can contain it**: the lot from Part 8.
- **Customers to contact**: GenSan Shrimp Processing.

Repeat with `SBH-DR-0916`: the same batch, lot and customer.

**Say:**
> "From the lot code on the customer's receipt we go back to the hatchery's certificate, the pond's preparation and every feed lot with its supplier. From a supplier's receipt we go forward to the pond that ate it and the customer who bought from that pond. Each record was typed once, where the work happened, and every later step reused it."

---

## Part 12: Reports, cost and return · 6 min

**Where:** **Reports**.

1. **Cycle report**: **Cycle** 2026-09-SBH-01 → **Full cycle report**. It shows EP-01's density, final ABW, survival, FCR, harvest kg/m² and margin. Open the **Detailed breakdown**:
   - **Growth and feed**;
   - **Water and health**: the low DO reading and its action;
   - **Record keeping**: the gaps;
   - **Harvest and sales**: sold, not sold (0.4 kg), average price and customer;
   - **Finance for this cycle**.
2. **Finance**: **Status** filters the list (All cycles, Closed, Still running). Open **2026-09-SBH-01**: **By pond** shows:
   - **Fry**: ₱57,600.00 (Part 6);
   - **Feed**: fry mash at ₱185/kg and grower at ₱102/kg (Part 7);
   - **Preparation**: lime, chlorine and probiotic (Part 5);
   - **Sales** ₱886,953.60, and **Margin**.

   **Show cost breakdown** names each lot.
3. **Inventory** → **Usage**: from D−100 to today, then **Show**.
   - **Summary by item**: each item's received, used and on hand.
   - **Movements**: the two receipts, the preparation, the feedings and the treatment.
   - **Export CSV**.

**Say:**
> "None of these figures were typed into a report. The cost of the crop is the fry receipt, the preparation stock and every feed lot it ate. Its return is the sale and its payments."

The video records only a few feeding days, so the FCR here counts only the feed entered. Say so if the panel asks.

---

## Closing · 1 min

> "To recap: the farm was registered and set up once. The supplier's receipt put stock on hand. The pond was prepared with that stock. The hatchery's fry were received and stocked into a batch, checked against the farm's standards. Feed went from the supplier's lots to the pond, feeding by feeding. The harvest was weighed crate by crate and given a lot code. The sale handed those crates to the customer with a dispatch receipt, and the payments closed it. Each record links to the next, so any delivery traces back to the pond, the hatchery and the supplier, and every crop shows its cost and return."

---

## One-page flow (for a slide)

```
Register the farm (System Administrator opens registration → Owner signs up)
     │
     ▼
Farm setup: profile + Farm ID · settings (feeding times, price) · standards · containers · users · hatchery · customer
     │ used by every step below
     ▼
Supplier receipt SI-20451 ──► stock lots ──┬──► Pond preparation (lime, chlorine, probiotic) ──► EP-01 Prepared ─┐
                                           │                                                                    │
Hatchery (BFAR) ──► Fry delivery SBH-DR-0916 (received, SFSC) ──────────────────► Stock a batch: cycle + batch ◄─┘
                                           │                                                │
Supplier receipt SI-20890 ──► stock lot ───┴──► Feeding sheet (lot per feeding) ───────────►│ daily records: water,
                                                                                            │ mortality, growth, treatment
                                                                                            ▼
                                                 Harvest (crate tally, ABW, lot code from the Farm ID)
                                                                                            │
                                                                                            ▼
                               Sale (customer, price from ABW, crates, customer's kg) ──► dispatch receipt
                                                                                            │
                                                                                            ▼
                                              Payments ──► not sold ──► Close batch ──► Close cycle
                                                                                            │
                                                                                            ▼
                         Traceability (lot ⇄ supplier receipt ⇄ hatchery receipt) · Cycle report · Finance
```

## If something differs on screen

- **No "Register a new farm" on the sign-in page:** registration is closed. Do Part 1.1.
- **A button isn't there:** the step before it isn't done. **Mark prepared** needs an entry. **Stock a batch** needs a Prepared pond and a received delivery. **Close batch** needs every kg sold or recorded as not sold. A technician doesn't see settings, money or reports.
- **A dropdown has no search field:** it shows one from 8 choices up; a shorter list opens as a plain list. Type in it either way: a letter jumps to the first choice starting with it.
- **A date is refused:** the order of events is checked. Stocking must be on the fry's arrival day or the next day. Feedings and records must fall between stocking and the harvest. Nothing can be in the future.
- **A warning appears** (density, PL age, water out of range): it comes from Farm standards (Part 2.3). Say so: it's the setup at work.
- **A mistake while recording:** keep going and use **Correct** or **Void** with a reason. The Activity log shows the correction.
- **A stock receipt with a wrong number, date or supplier:** open it under **Inventory** → **Receipts** and click **Edit**. The date changes only while none of its stock is used; a receipt entered twice is voided there.
