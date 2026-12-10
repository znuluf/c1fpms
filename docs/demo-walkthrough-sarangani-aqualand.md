# Demo walkthrough on the sample farm Sarangani Aqualand

The script for the resubmitted video, run on the sample farm **Sarangani Aqualand** (farm code `sarangani-aqualand`), a **semi-intensive** farm with earthen ponds. The panel asked for:

> "A recorded video simulating the entire process, including pond preparation, receipt of shrimp stocks from the hatchery, receipt of supplies from suppliers, distribution of feeds, shrimp harvesting, and delivery to customers. The simulation should clearly demonstrate how these activities are interconnected and how data flows across the entire process."

**Why this farm.** Its two ponds, EP-01 and EP-02, were stocked on 12 Oct 2026 and have a full logbook up to yesterday: every feeding with its lot, tray checks from day 15, daily water tests, growth samples, mortality, molts, rain days and pond applications. The video:
- **adds, with the app's own add forms,** everything a crop needs that the farm doesn't have yet: a technician, a document, a hatchery, a customer, a harvest container, an item type and an inventory item, and a third pond, **EP-03**;
- **records live the start of a crop on EP-03**: supplier receipt, pond preparation, fry order and receipt from the hatchery, stocking, finish stocking and the first feeding;
- **uses EP-01's logbook** to show two months of daily records, then harvests part of EP-01 and delivers it to the customer at the farm's one price, **Base-10** (₱210 per kg for 10 g shrimp, plus ₱5 for each gram above).

The other script, `docs/demo-full-walkthrough.md`, registers a new farm and runs one crop with a few entries in the past. Use it if the video must show a farm registered live.

Plan **70 to 80 minutes**. Every part says **where to go**, **what to type**, and **what to point out**. The **Data link** lines are the point of the video.

---

## What the panel asked for, and where the video shows it

| Asked for | Part | The link the video shows |
|---|---|---|
| The farm, from registration | 1, 2 | The farm's code, Farm ID and address appear on lot codes and receipts |
| (Add forms) the farm's people, documents, hatchery, customer, containers, items and pond | 2, 3 | Each is added once and picked from a list in every later step |
| Receipt of supplies from suppliers | 4 | Each line of the supplier's receipt becomes a lot with its own cost |
| Pond preparation | 5 | Lime, chlorine and probiotic leave those lots and are charged to the batch stocked there |
| Receipt of shrimp stocks from the hatchery | 6.1, 6.2 | The order names the hatchery and the pond; the receipt keeps the count, cost and SFSC number |
| Stocking | 6.3, 6.4 | Prepared pond + received fry = a new cycle and batch; Finish stocking accounts for every PL |
| Distribution of feeds | 7 | Each feeding takes kg from a named lot; EP-01's logbook shows two months of it |
| Shrimp harvesting | 8 | The harvest's size is checked against the logbook's growth samples; it gets a lot code |
| Delivery to customers | 9, 10 | Dispatch receipt at the Base-10 price, the customer's weighing, payments |
| How it all connects | 11, 12 | The trace report runs from the customer back to the hatchery, the preparation and every feed lot |

---

## The farm and the values

| What | Value |
|---|---|
| Farm | **Sarangani Aqualand**, Purok 5, Brgy. Lun Padidu, Malapatan, Sarangani. Farm ID **1-06-01** |
| Farming system | **Semi-intensive**: 40 to 60 PL/m² (PNS/BAFS 197), paddlewheels, feed broadcast for two weeks, then checked on four trays |
| Owner | **Haraf Ilusyam**, `hilusyam`, password `Fpms@2026` |
| Technician | **Yam Suli**, `ysuli`, password `Fpms@2026` |
| Ponds in culture | **EP-01** and **EP-02**: earthen, 50 m × 50 m = 2,500 m², 125,000 PL each (**50 PL/m²**), stocked 12 Oct 2026 |
| Running crop | Cycle **2026-10-SNA-01**, from Sto. Niño (DR-SNA-1012, SFSC-2026-SNA-1012), 250,000 PL, ₱90,000.00 |
| Supplier | **Feed dealer, National Highway, GenSan** |
| Price | **Base-10**: ₱210/kg at 10 g + ₱5 per g above |

### Values typed in the video

| What | Value | Where it shows up again |
|---|---|---|
| New technician | **Liza Mendoza**, `lmendoza`, temporary password `Liza2026tech` | EP-03's stocking, Activity log |
| New document | **Water Permit**, `NWRB-WP-SAMPLE-1210` | Documents, Overview |
| New hatchery | **Glan Bay Hatchery (sample)**, short code `GBH`, BFAR accredited | Fry order, cycle code 2026-12-GBH-01, trace |
| New customer | **Sarangani Cold Storage & Marine Corp. (sample)**, company, Alabel | Sale, receipt, trace |
| New container | **Crate 20 kg**, the farm's, empty 1.6 kg | Harvest tally |
| New item type and item | Pond Stock type **Lime**; item **Agricultural lime**, bag of 25 kg | Supplier receipt, EP-03's preparation |
| New pond | **EP-03**: earthen, 50 m × 50 m = **2,500 m²**, max depth 1.4 m, 4 paddlewheels | Preparation, fry order, stocking |
| Supplier receipt | `SI-20451`, 13 days ago: Agricultural lime 24 bags (600 kg) ₱7,200.00; calcium hypochlorite 1 drum (45 kg) ₱6,300.00; Fry mash 30 packs ₱5,550.00 | EP-03's preparation and first feeding, trace |
| **Fry order** | **Glan Bay Hatchery**, expected **today**, **PL ordered 125,000**, planned for **EP-03: 125,000** | Receive fry |
| **Fry received** | Receipt `GBH-DR-1210`, arrived **now**, **PL counted 125,500**, **PL12**, **₱45,180.00** (₱0.36 per PL), SFSC `SFSC-2026-GBH-1210` | Stocking, cycle finance, trace |
| **Stocking EP-03** | **125,000 PL** on 2,500 m² = **50.0 PL/m²**, within 40 to 60. DO 5.8, 28.5 °C, pH 8.0, 22 ppt. Acclimation 45 min, initial survival 90% | New cycle 2026-12-GBH-01 |
| **Finish stocking** | **500 PL** not stocked, **Dead on arrival** | 125,000 + 500 = 125,500 counted |
| EP-01 partial harvest | 25 crates of Crate 20 kg, net **492.3 kg**; sample **4.2 kg ÷ 300 pcs = 14.00 g** | Sale, receipt, trace |
| Price | Base-10 at 14.00 g: ₱210 + 4 × ₱5 = **₱230.00/kg** | Sale line |
| Sale | 492.3 kg × ₱230.00 = **₱113,229.00** | Receipt, customer, reports |
| Customer's weighing | Crate 25 at **12.0 kg** (farm 12.4) → 491.9 kg, **₱113,137.00** | 0.4 kg stays on the harvest |
| Payments | ₱50,000.00 at the sale, ₱63,137.00 later | Balance, finance |

**The harvest's size comes from the logbook.** Before recording, open **Records** → **Logbooks**, filter **Pond** EP-01, and read the latest **Growth sampling** ABW. If it is close to 14 g, use the values above. If not, keep 4.2 kg and set **Pieces in the sample** to 4,200 ÷ that ABW, rounded (for example 13.0 g → 323 pieces). The price is then ₱210 + ₱5 × (ABW − 10), and the totals follow from it.

---

## Before you start

1. **Fresh sample data**, so the logbook runs to yesterday. In the Codespace, delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/`, then run:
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

## Part 0: The farm today · 3 min

**Where:** sign in as the Owner. **Overview**.

**Show:**
- **Ponds**: EP-01 and EP-02 with DOC, ABW, FCR to date and survival, each worked out from the logbook. The last 7 days are all filled in.
- **Upcoming harvests**: the estimated date for each pond.
- **Recent entries**: Yam Suli's feedings and water tests from yesterday.

**Say:**
> "Sarangani Aqualand is a semi-intensive farm: two earthen ponds of a quarter hectare, stocked at 50 shrimp per square metre and recorded every day since October. Today the farm adds a third pond and starts a new crop in it, and harvests part of EP-01 for a new customer. Nothing on the Overview is typed in: it is all worked out from the records."

---

## Part 1: How the farm was registered · 4 min

**Where:** sign out. Sign in as `admin` (farm code blank). Sidebar → **System** → **Farms**.

**Show:**
- **Sarangani Aqualand**: farm code, **Farm ID** 1-06-01, registration date, **2** accounts, **Active**.
- **Farm registration** is **Closed**. The System Administrator looks after the installation but never sees a farm's production, stock or sales.

**Do:**
1. Click **Open registration** and confirm. Sign out.
2. On the sign-in page, click **Register a new farm**. Walk through the three steps with Sarangani Aqualand's details:
   - **Farm**: name, farm code, address (Sarangani, Malapatan, Lun Padidu, postal code 9516).
   - **Owner account**: Haraf Ilusyam, username, email, password.
   - **Review**.

   Stop at **Review**: the farm is already registered, so don't click **Create farm account**.
3. Sign in as `admin` again, click **Close registration**, and sign out.

**Say:**
> "This is the form Sarangani Aqualand was registered with. One step creates the farm, its owner, its two roles and its starting lists, such as document types and pond name prefixes. The administrator opens registration only while a farm is signing up."

---

## Part 2: The farm's setup, with the add forms · 14 min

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
- The DO minimum flags today's reading in Part 7.3.
- The ABW-drop threshold checks the harvest size in Part 8.

### 2.4 Item types and harvest containers

1. **Farm** → **Settings** → **Item types**: Feed Stocks (Fry mash, Starter, Grower, Finisher) and Pond Stocks (Probiotic, Mineral, Disinfectant).

   **Add:** in the new Pond Stock type field, type `Lime`, then click **Add type**.
2. **Farm** → **Settings** → **Harvest containers**: the farm has none yet. Fill in the form, then click **Add container**:
   - **Kind** Crate, **Whose** the farm;
   - **Name** `Crate 20 kg`;
   - **Usual shrimp (kg)** `20`, **Empty weight (kg)** `1.6`.

   **Data link:** the 1.6 kg is taken off each scale reading at harvest (Part 8).

### 2.5 Documents

**Farm administration** → **Documents**: the BFAR registration, the **GAqP certification** (shown on printouts) and the **Mayor's / Business Permit**, which expires on 31 Dec. **Required documents** lists what is still missing.

**Do:** click **Add document**:
- **Water Permit** (National Water Resources Board);
- **Reference number** `NWRB-WP-SAMPLE-1210`;
- **Issue date** today, **Expiry date** five years from today;
- **Notes or location** `hard copy in the farm office`.

Save.

**Data link:**
- The GAqP number prints on the dispatch receipt (Part 9).
- The permit expiring on 31 Dec shows on the Overview's documents tile.

### 2.6 Personnel

**Farm administration** → **Personnel** → **Users**: Haraf Ilusyam (Farm Owner) and Yam Suli (Farm Technician).

**Do:** click **Add user**:
- **First name** `Liza`, **Surname** `Mendoza`;
- **Role** Farm Technician;
- **Username** `lmendoza`, **Email** `liza@saranganiaqualand.example.com`;
- **Temporary password** `Liza2026tech`.

Save.

**Say:**
> "A technician records the daily work but can't see money, settings or reports. A new account must change its temporary password at first sign-in."

Then **Personnel** → **Activity log**, **User** Yam Suli: two months of entries under his name.

### 2.7 Hatchery

**Resource management** → **Hatcheries**: **Sto. Niño Aquaculture Corporation**, the source of EP-01 and EP-02's fry (DR-SNA-1012).

**Do:** click **Add hatchery**:
- **Hatchery name** `Glan Bay Hatchery (sample)`, **Short code** `GBH`;
- **Address** `Glan, Sarangani`, **Contact person** `Hatchery manager`, **Phone** `0917 000 1210`;
- **BFAR accreditation no.** `HA-R12-SAMPLE-1210`, **Accreditation expires** two years from today.

Save. Open it: **Fry deliveries** is empty, and **BFAR accreditation history** has one entry.

**Data link:** the short code GBH names the new cycle (Part 6), and the accreditation prints on the trace report.

### 2.8 Customer

**Farm administration** → **Customers**: none yet.

**Do:** click **Add customer**:
- **Company**, **Customer name** `Sarangani Cold Storage & Marine Corp. (sample)`;
- **Contact person** `D. Manansala`, **Phone** `0917 880 3400`;
- **Address** `Alabel, Sarangani Province`.

Save.

**Data link:** the customer is chosen on the sale (Part 9), and their page then lists it.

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

## Part 4: Supplies from the supplier · 6 min

**Where:** **Resource management** → **Inventory**.

**Show:**
- **Stock on hand**: each feed (Fry mash, Nu Ri N310 to N315), probiotic, dolomite and chlorine has its lots, received since September.
- Open an N314 lot. Its **Movement ledger** lists the receipt, then one row for each EP-01 and EP-02 feeding that used it.

### 4.1 Add item

Click **Add item**:
- **Stock** Pond Stock, **Unit** kg;
- **Product name** `Agricultural lime`, **Type** `Lime` (added in Part 2.4);
- **Package unit** bag, **Size** `25`;
- **Reorder level** `100`.

Click **Save item**.

### 4.2 Record stock receipt

Click **Record stock receipt**:
- **Receipt number** `SI-20451`, **Date received** 13 days ago;
- **Supplier** `Feed dealer, National Highway, GenSan`;
- **Items on the receipt** (**Add item** for each line):

| Item | Quantity | Amount (₱) | Expiry date |
|---|---|---|---|
| Agricultural lime | 24 bags (600 kg) | 7,200 | none |
| Calcium hypochlorite 70% | 1 drum (45 kg) | 6,300 | a year from today |
| Fry mash (FM) | 30 packs (30 kg) | 5,550 | 6 months from today |

Click **Save receipt**.

**Show:** **Receipts**: SI-20451 on three lines, at ₱12.00, ₱140.00 and ₱185.00 per kg.

**Say:**
> "Each line of the supplier's receipt becomes a lot with its own cost and expiry. When a pond is prepared, fed or treated, the lot is named, so we know which supplier it came from and what it cost."

---

## Part 5: Pond preparation of EP-03 · 6 min

**Where:** **Ponds** → **EP-03** → **Preparation** → **Add an entry**. Enter each one, then click **Add entry**:

| Done at | What kind of entry | Details |
|---|---|---|
| 12 days ago, 07:00 | Work done | `Drained; bottom sun-dried until it cracked, then tilled` |
| 6 days ago, 08:00 | Pond stock applied | **Agricultural lime**, the SI-20451 lot, `500` kg; `Broadcast on the dry bottom and dikes; soil pH 6.8` |
| 5 days ago, 06:00 | Work done | `Filled to 1.2 m with seawater through 300-micron filter bags; 22 ppt` |
| 4 days ago, 17:00 | Pond stock applied | **Calcium hypochlorite 70%**, the SI-20451 lot, `30` kg; `30 ppm disinfection; paddlewheels on after 48 hours` |
| yesterday, 07:00 | Pond stock applied | **Bacillus probiotic**, `1` kg; `Activated with molasses for the plankton bloom` |

EP-03 turns **Under preparation** after the first entry. Click **Mark prepared**: EP-03 is **Prepared**.

**Data link:** **Inventory** → the Agricultural lime lot → **Movement ledger**: 500 kg used on EP-03, 100 kg on hand. The chlorine lot has 15 kg left.

**Say:**
> "These entries follow EP-01's own preparation in September, which is on its page under Earlier preparations. The lime, chlorine and probiotic came from stock lots, and their cost waits on EP-03 until a batch is stocked there."

---

## Part 6: Fry from the hatchery, then stocking EP-03 · 10 min

### 6.1 Record an order

**Where:** **Production management** → **Cycles** → **Fry deliveries**. October's **DR-SNA-1012** is **Stocked**.

Click **Record an order**:
- **Hatchery** **Glan Bay Hatchery (sample)**;
- **Expected delivery date** today;
- **PL ordered (pcs)** `125,000`;
- **Planned destination ponds**: click **Add destination pond**, then **Destination pond** **EP-03**, **Planned PL** `125,000`;
- **Notes** `PL12; collect at 05:00 in oxygenated bags`.

Click **Save order**. The delivery is **Ordered**, and the Overview's **Fry expected** lists it.

**Say:**
> "We order 125,000 PL for EP-03's 2,500 m²: 50 per square metre, the middle of the semi-intensive range."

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
- **Cycles**: the new cycle **2026-12-GBH-01** (the month stocked and the hatchery's short code; a January take reads 2027-01-GBH-01), beside **2026-10-SNA-01**.
- **Batches** → **EP-03**: **Stocking details** with the fry, SFSC, density and pond water.
- **Ponds**: EP-03 is **In production**. **Overview**: three ponds.

**Say:**
> "Stocking joins the prepared pond, the hatchery's fry and a new batch. Finish stocking accounts for every PL counted. EP-03 now starts the same logbook EP-01 has kept since October."

---

## Part 7: Distribution of feeds and the daily records · 12 min

### 7.1 What two months of records look like (EP-01)

**Where:** **Records** → **Logbooks**, **Pond** EP-01.

**Show, from the logbook:**
- **Feeding**: four feedings a day since 12 Oct.
  - Each names its lot. The feed moved from Fry mash to N310, N311, N312, N313 and N314 as the shrimp grew, mixed half and half for two days at each change.
  - Broadcast for the first 14 days; from day 15, four tray checks per feeding.
- **Water quality**: dawn DO and salinity every day, and weekly TAN, nitrite and alkalinity.
  - Point at the salinity drops after the rain days.
  - Use **Out of range only** to show the flagged readings and the action taken.
- **Growth sampling**: about every 7 to 10 days, 100 pieces weighed. Read the **latest ABW** aloud: it is the size used at harvest (Part 8).
- **Mortality**, **molts**, and **pond applications**: probiotic, and dolomite weekly to keep the alkalinity up.
- Click **Export CSV**.

Then open **Batches** → **EP-01**:
- **Culture plan** → **Plan history**: the change on day 15, when trays started.
- **Daily record** in **Week** view, and **Log calendar**: every day filled.
- The figures worked out from the logbook: **DOC**, **ABW**, **FCR to date**, **estimated survival** and **estimated biomass**.

**Say:**
> "Two months of feeding, water and growth records, each entered once by the technician. The batch's FCR, survival and biomass are worked out from them, and so is the feed taken from each supplier's lot."

### 7.2 Today's feeding, as the technician

**Where:** in the private window, sign in as `ysuli`. **Records** → **Record** → **Feeding sheet** (today).

**Show:** EP-01, EP-02 and EP-03 on one sheet, each with Feeding 1 to 4.

**Do:**
1. **EP-03, Feeding 3** (14:00):
   - **Fed**, lot **SI-20451 · Fry mash**, `1.5` kg.
   - No tray check: it is broadcast.
   - Save.
2. **EP-01, Feeding 1** (06:00):
   - **Fed**. The earliest-expiring lot is pre-selected.
   - For the kg, read yesterday's Feeding 1 for EP-01 in the logbook and type about the same.
   - Fill in the four tray checks, then save.

**Data link:**
- In the Owner's window, **Inventory** → the SI-20451 fry mash lot → **Movement ledger**: 1.5 kg used by EP-03.
- **Activity log**: Yam's feedings from today.

Sign out of Yam's window.

### 7.3 A water reading

As the Owner, go to **Records** → **Record** → **Other operations** → **Water quality**, EP-01, today 05:30:
1. **DO** `4.3`, **Salinity** `22`, **Temperature** `28`, **pH** `7.9`. Save.
2. The reading is flagged under the farm's 4.5 minimum (Part 2.3), with a recommendation.
3. **Action taken** `Two more paddlewheels switched on at 05:40`, then **Record action taken**.

**Data link:** the alert shows on the Overview and in **Daily log status** until a reading in range is recorded.

---

## Part 8: Harvesting EP-01 (partial) · 7 min

**Say first:**
> "EP-01 holds well over a tonne of shrimp. The cold storage wants about half a tonne now, so we take a partial harvest and leave the rest to grow."

**Where:** **Batches** → **EP-01** → **Record harvest**.

1. **Harvest type** **Partial**. **Harvest date and time** today, 05:00.
2. **Weight** → **By container**:
   - **Container** Crate 20 kg (Part 2.4), **Scale kg per container (with the container)** `21.6`, **Number of containers** `25`.
   - Change crate 4 to `21.2`, crate 9 to `21.9` and crate 25 to `14`.
   - **Total weight** reads 492.3 kg: 532.3 kg on the scale, less 40 kg of crates.
3. **Size**: **Sample weight (kg)** `4.2`, **Pieces in the sample** `300` (or your count from the logbook). **ABW** 14.00 g.
   - It is close to the latest growth sample in the logbook. Had it been more than 20% below, the form would warn (Part 2.3).
4. Tick **Use this harvest ABW for the pond's remaining-biomass estimate**.
5. **Save harvest**, read the review, and confirm.

**Show:**
- **Total harvested** 492.3 kg and **ABW** 14.00 g.
- The **lot code**, which starts with the Farm ID 1-06-01.
- **Remaining in pond**: the shrimp left in EP-01.
- **Tally**: 25 crates, "Not on a sale".
- **Tally sheet**: the farm's copy.

---

## Part 9: Delivering to the customer · 8 min

**Where:** on the harvest, **Sales** → **Add sale**.

1. **Customer** **Sarangani Cold Storage & Marine Corp. (sample)** (added in Part 2.8). **Sale date** today.
2. **Price terms** **Base-10**, the farm's only price. **Price per kg (₱)** is worked out from the 14.00 g ABW: ₱210 + 4 × ₱5 = **₱230.00**.
3. **How it was handed over**: **In the harvest's containers**, `1-25`. **Kg sold** reads 492.3, "From the containers".
4. **Payment** **Partial**: **Amount paid (₱)** `50,000`, **Paid by** `Cash`, **Due date** a week from today.
5. Click **Review sale**, then **Save sale**. It gets dispatch receipt number DR-2026-….

**Show the sale page:** **Kg sold** 492.30 kg, **Total amount** ₱113,229.00, **Payment** Partial, and the **Tally**, **Payments** and **Details**.

**Do: the customer's weighing.** The cold storage weighed crate 25 at 12.0 kg.
1. In the **Tally**, type `12` in crate 25's **Customer's kg**.
2. Click **Save customer's kg**: **Kg sold** 491.90 kg, **Total amount** ₱113,137.00.

**Print:**
- **Print dispatch receipt**:
  - the farm's name, address and GAqP number (Part 2);
  - the DR number, the customer, EP-01, the ABW and its sample, the lot code;
  - the crates and kilos, the price, the amount and the payment;
  - **Released by** and **Received by**.
- **Print customer's tally**.

**Say:**
> "The sale hands over the harvest's own crates, so the kilos come from the harvest. The price comes from the farm's Base-10 terms and the size measured at harvest."

---

## Part 10: Payment and the rest of the harvest · 4 min

1. **Second payment.** On the sale page, click **Add payment**: **Paid on** today, **Amount (₱)** `63,137`, **Method** `Bank transfer`. Click **Save payment**. **Payment** turns **Paid**.
2. **The 0.4 kg.** Open the harvest. **Unsold** reads 0.40 kg. Under **Record what was not sold**:
   - **Kg to record** `0.4`;
   - **Outcome** Spoiled or lost;
   - **Note** `water loss between scales`.

   Click **Record outcome**. **Unsold** is 0.00 kg.
3. **Harvests** → **Sales**: the tiles and the payment chips. **Customers** → Sarangani Cold Storage: the sale and its total.
4. **Batches** → **EP-01**: still **Stocked**, with its remaining biomass.

**Say:**
> "EP-01's final harvest, at about day 88, closes the batch the same way. Close batch then fixes the FCR, survival and ABW, and closing the cycle locks its records."

---

## Part 11: Traceability, the whole chain · 6 min

**Take your time here: this is how the data connects.**

**Where:** **Reports** → **Traceability**. Type the lot code from Part 8, click **Find**, then **Full trace report**.

1. **01 Origin**:
   - Sto. Niño with its BFAR accreditation;
   - DR-SNA-1012, SFSC-2026-SNA-1012, the PL count and age;
   - **Pond preparation · before stocking**: the September dolomite, chlorine and probiotic lots and their suppliers.
2. **02 Grow-out**:
   - every feed lot EP-01 ate, from Fry mash to N314, each with its supplier and kg;
   - the probiotic and dolomite applications, and their withdrawal status at harvest.
3. **03 Harvest**: the lot code, date and 492.3 kg.
4. **04 Where it went**: DR-2026-…, Sarangani Cold Storage, **Farm kg** 492.3, **Customer kg** 491.9.

Show **Internal copy** and **Customer copy**, then **Print**.

**Trace forward from a supply:**
- Search an N314 lot (from the report's grow-out list) and open its **Recall list**:
  - **Pond batches**: EP-01 and EP-02;
  - **Harvest lots**: today's lot;
  - **Customers to contact**: Sarangani Cold Storage.
- Search `SI-20451`, then the lime or the fry mash: **Pond batches** EP-03, no harvests yet.
- Search `GBH-DR-1210`: EP-03's new batch, from Glan Bay Hatchery.

**Say:**
> "From the lot code on the customer's receipt we go back to the hatchery's certificate, the pond's preparation and every feed lot with its supplier. From a supplier's lot we go forward to the ponds that ate it and the customer who bought from them."

---

## Part 12: Reports, cost and return · 6 min

**Where:** **Reports**.

1. **Cycle report**, **Cycle** 2026-10-SNA-01:
   - **Ponds compared**: EP-01 against EP-02, from the same delivery, both at 50 PL/m².
   - **Detailed breakdown**:
     - **Growth and feed**;
     - **Water and health** (the rain days);
     - **Record keeping**: no gaps;
     - **Harvest and sales**: today's harvest and sale.
2. **Finance** → **2026-10-SNA-01**, **By pond**:
   - **Fry**: 250,000 PL × ₱0.36 = ₱90,000.00, shared by the two ponds;
   - **Feed**: each lot at its own cost;
   - **Preparation**: dolomite, chlorine and probiotic;
   - **Sales**: ₱113,137.00, on EP-01;
   - **Margin**.

   **Show cost breakdown** names each lot.

   Then open **2026-12-GBH-01**. EP-03's costs are already charged:
   - fry: ₱45,180.00;
   - preparation: 500 kg of lime at ₱12.00, chlorine and probiotic;
   - feed: the first 1.5 kg of fry mash.
3. **Inventory** → **Usage**, this month, then **Show**:
   - **Summary by item**;
   - **Movements**: SI-20451, EP-03's preparation, today's feedings;
   - **Export CSV**.

**Say:**
> "None of these figures were typed into a report. The cost of a crop is its fry, its preparation and every feed lot it ate. Its return is every sale and payment."

---

## Closing · 1 min

> "To recap:
> - The farm was registered and set up once, and each person, document, hatchery, customer, container, item and pond was added through its own form.
> - Supplies arrived on a supplier's receipt and became lots.
> - The new pond was prepared with stock from those lots.
> - Fry were ordered from the hatchery for that pond, received, stocked at 50 per square metre, and every PL was accounted for.
> - Feed went from the lots to the ponds, feeding by feeding, as EP-01's two-month logbook shows.
> - The harvest was weighed crate by crate, and its size matched the logbook's samples.
> - The sale delivered those crates to the customer at the farm's Base-10 price, with a dispatch receipt and payments.
>
> Each record links to the next, so any delivery traces back to the pond, the hatchery and the supplier."

---

## One-page flow (for a slide)

```
Farm registered (System Administrator) → setup: profile + Farm ID · settings (semi-intensive, feeding times, Base-10) · standards (40–60 PL/m²)
     │   add forms: user · document · hatchery · customer · container · item type · item · pond EP-03
     ▼
Supplier receipt SI-20451 ──► lots ──┬──► Pond preparation (lime, chlorine, probiotic) ──► EP-03 Prepared ─┐
                                     │                                                                    │
Hatchery (BFAR) ──► Fry order (EP-03) ──► Received (count, cost, SFSC) ──► Stock a batch: cycle + batch ◄──┘
                                     │                                          └► Finish stocking (every PL accounted for)
                                     └──► Feeding sheet (lot per feeding, trays from day 15) ──► logbook: water, growth,
                                                                                                mortality, applications
                                                                                           │
                                                                                           ▼
                                     Harvest EP-01 (crate tally, ABW checked against the logbook, lot code)
                                                                                           │
                                                                                           ▼
                                     Sale (Base-10 price from ABW, crates, customer's kg) ──► dispatch receipt
                                                                                           │
                                                                                           ▼
                                                       Payments ──► not sold ──► (final harvest → close)
                                                                                           │
                                                                                           ▼
                        Traceability (lot ⇄ supplier lot ⇄ hatchery receipt) · Cycle report · Finance
```

## If something differs on screen

- **The logbook stops before yesterday:** the sample data was built on an earlier day. Rebuild it (Before you start, step 1).
- **EP-03, the customer or the crate already exist:** this is a second take on the same data. Rebuild it.
- **The arrival time is refused:** it can't be earlier than the order's step. Leave **Arrived** at now.
- **The harvest warns about the ABW:** the pieces don't match the latest growth sample. Recount them as in "The harvest's size comes from the logbook".
- **A button isn't there:** the step before it isn't done.
  - **Mark prepared** needs an entry.
  - **Stock a batch** needs a Prepared pond and a received delivery.
  - **Finish stocking** needs the PL left to be given a reason.
  - A technician doesn't see settings, money or reports.
- **A warning appears** (density, PL age, water out of range): it comes from Farm standards (Part 2.3). Say so: it's the setup at work.
- **A mistake while recording:** use **Correct** or **Void** with a reason. The Activity log shows the correction.
