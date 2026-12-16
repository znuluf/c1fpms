# Demo walkthrough: MSU Aqua GenSan, the sample farm built again from the start

This script registers a **new farm, MSU Aqua GenSan**, live on the sample database. It has the same people, places, hatcheries, customers, feeds and prices as the sample farm **USM Aqua GenSan** (`USM-AQUA`), then takes one whole crop through the app:
- supplies bought from the farm's suppliers;
- two ponds prepared;
- fry received from Sto. Niño Aquaculture and stocked;
- the shrimp fed and recorded;
- the ponds harvested, sold to the processor and a trader, and paid for;
- the crop closed, traced and reported.

**Why a new farm on the sample database?** `USM-AQUA` stays on screen beside it. The panel sees the finished sample farm (three crops of history) and then watches the same farm being built from nothing. Each farm is its own tenant, so MSU starts empty: nothing typed for MSU is mixed with USM's records, and nothing of USM's shows in MSU.

The panel asked for:

> "A recorded video simulating the entire process, including pond preparation, receipt of shrimp stocks from the hatchery, receipt of supplies from suppliers, distribution of feeds, shrimp harvesting, and delivery to customers. The simulation should clearly demonstrate how these activities are interconnected and how data flows across the entire process."

Every part says **where to go**, **what to type**, and **what to point out**. The **Data link** lines show where a value typed in one place turns up in another. Plan **75 to 90 minutes**; Parts 2.6 (personnel) and 4 (supplies) are the longest, and can be cut as noted.

---

## What the panel asked for, and where the video shows it

| Asked for | Part | The link the video shows |
|---|---|---|
| (Start) Registering the farm | 1, 2 | The farm's code, name, address and Farm ID print on every receipt and lot code |
| Receipt of supplies from suppliers | 4, and again in 7.1 | Each line of a supplier's receipt becomes a stock lot with its cost per kg |
| Pond preparation | 5 | Lime, chlorine and probiotic leave those lots; their cost goes to the batch stocked there |
| Receipt of shrimp stocks from the hatchery | 6.1 | The fry delivery keeps the hatchery's accreditation, the counts and the SFSC number |
| Stocking | 6.2, 6.3 | Two prepared ponds + one fry delivery = one cycle with two batches; Finish stocking accounts for every PL |
| Distribution of feeds | 7 | Each feeding takes kg from a named supplier lot and charges that pond's batch |
| Shrimp harvesting | 8 | Weighed crate by crate; each harvest gets a lot code from the Farm ID |
| Delivery to customers | 9, 10 | Two sales, two dispatch receipts, the customer's weighing and payments, then closing |
| How it all connects | 11, 12 | The trace report runs from each customer back to the hatchery and the suppliers; the reports add up every step |

---

## The story and the values

**MSU Aqua GenSan** is the sample farm again: owner **Emes Yu**, technicians **Reteid Ajac** and **Al Ja**, caretaker **Jun Dela Cruz**, at Brgy. Siguel, General Santos City. Only the name and code change (MSU for USM). The crop uses the farm's two biggest ponds, **EP-01** (2,000 m²) and **EP-02** (1,500 m²), stocked at the sample's 85 PL/m².

A real crop takes about 90 days, so the records are entered **with their real dates in the past**. The app accepts any past date and checks the order of events: no stocking before the fry arrived, no feeding before stocking, no harvest in the future. Today, the day you record, is **D**. Fill in the "Your date" column before you start. The example dates are for D = 11 Dec 2026.

| Day | Example (D = 11 Dec 2026) | What happens | Part | Your date |
|---|---|---|---|---|
| D−100 | 2 Sep 2026 | Pond stock receipts from three suppliers; feed receipt for fry mash | 4 | |
| D−99 | 3 Sep | EP-01 and EP-02 drained, dried and tilled | 5 | |
| D−97 | 5 Sep | Agricultural lime applied | 5 | |
| D−96 | 6 Sep | Filled with filtered seawater | 5 | |
| D−95 | 7 Sep | Calcium hypochlorite applied | 5 | |
| D−92 | 10 Sep | Probiotic applied; both ponds marked prepared | 5 | |
| D−90 | 12 Sep | Fry arrive 05:30; EP-01 and EP-02 stocked 07:30; fry mash at 14:00 | 6, 7 | |
| D−50 | 22 Oct | Feed receipt: Nu Ri N313 grower | 7.1 | |
| D−45 | 27 Oct | Grower feedings | 7.2 | |
| D−30 | 11 Nov | Probiotic treatment on EP-02 | 7.3 | |
| D−25 | 16 Nov | Feed receipt: Nu Ri N315 finisher | 7.1 | |
| D−20 | 21 Nov | Power cut: low DO on EP-01 at 04:30, action taken, back in range at 07:00; dead shrimp counted | 7.3 | |
| D−2 | 9 Dec | Growth samples: EP-01 20.2 g, EP-02 19.3 g | 7.3 | |
| D−1 | 10 Dec | Last feedings before harvest | 7.2 | |
| **D** | 11 Dec | Harvest both ponds, sales, payments, closing | 8 to 12 | |

| What | Value | Where it shows up again |
|---|---|---|
| Farm | **MSU Aqua GenSan**, code `MSU-AQUA`, Purok 4, coastal road, Brgy. Siguel, General Santos City, 9500 | Sign-in, receipts, lot codes |
| Farm ID | **0-22-02**: area 0 (General Santos City), place 22 (Siguel), farm **02**, because USM Aqua is farm 01 in Siguel | Every harvest lot code |
| Owner | **Emes Yu**, `emesyu`, password `Fpms@2026` | The Owner for the whole video |
| Technicians | **Reteid Ajac** `rajac` (EP-01), **Al Ja** `alja` (EP-02), temporary password `Fpms@2026` | Stocking, feeding, Activity log |
| Ponds | **EP-01** 50 × 40 m = 2,000 m²; **EP-02** 50 × 30 m = 1,500 m²; earthen, intensive | Every part |
| Fry | **Sto. Niño Aquaculture (SNA)**, receipt `SNA-DR-0912`, PL12, **300,000 ordered, 301,250 counted**, **₱108,450.00** (₱0.36 per PL), SFSC `SFSC-2026-SNA-0912` | Stocking, finance, trace |
| Stocking | EP-01 **170,000** and EP-02 **127,500** = **85 PL/m²** each, inside the earthen intensive 70 to 90 | Cycle **2026-09-SNA-01** |
| Finish stocking | **3,750 PL not stocked**, with the reason typed: dead in the bags and weak PL removed | 297,500 + 3,750 = 301,250 |
| EP-01 harvest | **143 crates**: 142 × 20.0 kg + 1 × 6.4 kg = **2,846.4 kg**; sample **5 kg ÷ 245 pcs = 20.41 g** | Sale 1, trace |
| Sale 1 | **Calumpang Shrimp Processing Corp. (sample)**, Base-12 **Processing plant**: ₱300 + 8.41 × ₱10 = **₱384.10/kg** → **₱1,093,302.24** | Dispatch receipt 1 |
| Customer's weighing | Crate 143 at **6.0 kg** (farm 6.4) → 2,846.0 kg, **₱1,093,148.60** | 0.4 kg stays on the harvest |
| Payments | **₱600,000.00** by bank at the sale, **₱493,148.60** later | Sale 1 Paid |
| EP-02 harvest | **100 crates**: 99 × 20.0 kg + 1 × 16.0 kg = **1,996.0 kg**; sample **5 kg ÷ 255 pcs = 19.61 g** | Sale 2, trace |
| Sale 2 | **Bawing Bay Seafood Trading (sample)**, Base-10: ₱210 + 9.61 × ₱5 = **₱258.05/kg** → **₱515,067.80**, cash, paid | Dispatch receipt 2 |

The figures fit the sample's dry-season crop: EP-01 about 139,500 shrimp left of 170,000 (82%), EP-02 about 101,800 of 127,500 (80%).

---

## Before you start

1. **Start the sample database**, the one with `USM-AQUA`:
   ```bash
   bash .devcontainer/start-fpms.sh
   ```
   If MSU from an earlier take is still there, rebuild the database before the next take (delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/` and run the script again). A farm code can be registered only once.
2. **The System Administrator** signs in with the farm code blank, user `admin`, and the password in your `ADMIN_INITIAL_PASSWORD` Codespace secret. On a fresh database the app asks for a new password at this first sign-in: set it before the take and note it.
3. **Browser** at about 1440 px wide, zoom 100%. Keep a private window ready for Reteid in Part 7.
4. **Do one dry run.** If a step differs from the screen, follow the screen; the message on screen says what to change.
5. **Every form asks before it saves.** Save opens a **Check before saving** step that lists what was typed (lists as tables). Read it out once, then click **Save** in it; the script does not repeat this on each form.
6. **Dates.** D is the stocking day. The script's dates are counted from it (D−100, D+88); type the real calendar dates of your take, all in the past, and keep their order. A record cannot be dated after the time it is saved.

---

## Part 0: The sample farm we are about to rebuild · 3 min

**Where:** sign in with farm code `USM-AQUA`, `emesyu`, `Fpms@2026`.

**Show, briefly:**
- **Overview**: six ponds, a running cycle, and EP-01 in **Ready to harvest**.
- **Personnel** → **People**: Emes, Reteid, Al, Jun, Marites and Romy.
- **Farm** → **Profile**: Farm ID **0-22-01**.

Sign out.

**Say:**
> "This is USM Aqua, the sample farm, with three crops of history. Now we build the same farm from nothing, under the name MSU Aqua, with the same people. Everything you will see in MSU is typed during this video."

---

## Part 1: Registering the farm · 5 min

### 1.1 The System Administrator

**Where:** sign in as `admin` (farm code blank). Sidebar → **System** → **Farms**.

**Show:**
- The two sample farms: **USM-AQUA · USM Aqua GenSan** and **SARANGANI-AQUALAND · Sarangani Aqualand**, each **Active**.
- **Farm registration**. On the development database it reads **Open**; on a farm's own install it is **Closed**, and the administrator opens it for the one farm being set up.
- The System Administrator looks after the installation but never sees a farm's production, stock or sales.

Sign out.

### 1.2 Emes registers MSU Aqua

**Where:** the sign-in page → **Register a new farm**.

**Step 1, Farm:**
- **Farm name** `MSU Aqua GenSan`. **Farm code** is suggested from the name; type `MSU-AQUA`.
- **Where is the farm?**: **Street, purok or sitio** `Purok 4, coastal road`, **Province** South Cotabato, **City / Municipality** General Santos City, **Barangay** Siguel (type `sig`), **Postal code** `9500`, **Country** Philippines.
- Click **Next**.

**Step 2, Owner account:**
- **First name** `Emes`, **Surname** `Yu`. **Username** is suggested; type `emesyu`.
- **Email** `emes.yu@msu-aqua.example.com`, **Password** `Fpms@2026`.
- Click **Review**.

**Step 3, Review:** point at **Change farm details** and **Change owner details**, then click **Create farm account**.

**Show:** the app signs Emes in and opens the **Overview**. It is empty, apart from **Set up your farm**.

**Say:**
> "One form creates the farm, its owner, the roles and the farm's starting lists. Either all of it is saved, or none of it. MSU's records are its own: USM's six ponds and three crops are not here."

**Data link:** `MSU-AQUA` is what every MSU user types at sign-in. Signing in to `USM-AQUA` with the same username `emesyu` still opens USM: the same name on two farms is two separate accounts.

---

## Part 2: Setting up the farm · 15 min

### 2.1 Farm profile and Farm ID

**Where:** **Overview** → **Set up your farm** → **Complete the farm profile** (or **Farm administration** → **Farm** → **Profile**).

1. **Farm details**: the farm gets its **Farm ID**, **0-22-02**. Point out the **02**: Siguel already has one farm on this system, USM Aqua (0-22-01). **Total farm area (hectares)** `1.1`.
2. **Address**: filled in from registration.
3. **Contact**: **Contact person** `Emes Yu`, **Phone** `0917 000 1111`.
4. Click **Save profile**.

**Data link:** the name, address and phone print at the top of the dispatch receipts (Part 9). The Farm ID begins every harvest lot code (Part 8) and locks once the first lot code is issued.

### 2.2 Farm settings

**Where:** **Farm** → **Settings** → **General**.

1. **Production settings**: **Default farming system** Intensive, **Default target harvest ABW (g)** `18`, **Maximum days of culture (DOC)** `90`, **Harvest weights in** Kilograms.
2. **Culture plan for new batches**: **Feeding times** 06:00, 10:00, 14:00, 18:00. Feeding trays off. **Water test reminders**: **DO** and **Salinity**, **1 time a day** each; the rest stay **Not scheduled**.
3. **Base-[grams] prices**: **Add a price** twice:
   - **Base (g)** `10`, **Price at base (₱/kg)** `210`, **Per gram above (₱)** `5`, no label;
   - **Base (g)** `12`, **Price at base (₱/kg)** `300`, **Per gram above (₱)** `10`, **Label** `Processing plant`.
4. **System preferences**: **Follow up unsold shrimp after (days)** `7`.
5. Click **Save settings**.

**Data link:** the feeding times and daily tests become each batch's plan at stocking (Part 6). Base-12 prices sale 1, Base-10 sale 2 (Part 9).

### 2.3 Farm standards

**Where:** **Farm** → **Standards**. Walk through, without changing anything:
- **Water-quality ranges** from PNS/BAFS 197: DO 4.0 ppm or more, temperature 25 to 30 °C, pH 7.5 to 9.0, salinity 15 to 25 ppt.
- **Stocking density ranges**: earthen intensive, **70 to 90 PL/m²**.
- **Warning thresholds**: PL age 10 to 20 days, daily mortality 1%, customer's kg differing by 10%.

Click **I have reviewed these standards**.

**Data link:** the DO minimum flags the power-cut reading (Part 7.3); the density band checks the 85 PL/m² (Part 6.2); the PL age range checks the PL12 fry (Part 6.1).

### 2.4 The farm's lists

1. **Farm** → **Settings** → **Item types**:
   - Feed Stocks start with Starter, Grower and Finisher. Add `Fry mash`.
   - Under Pond Stocks, add `Probiotic`, `Lime` and `Disinfectant`.
2. **Farm administration** → **Ponds** → **Prefixes**: **Earthen Pond**, short code **EP**, made at registration.

### 2.5 Documents

**Where:** **Farm administration** → **Documents** → **Add document**. Add two (the sample has six; the rest can be shown on USM):

| Category | Document title | Reference number | Issued | Expires |
|---|---|---|---|---|
| Fisheries (BFAR) | BFAR Fishpond / Aquafarm Registration | `BFAR-R12-FP-MSU-0107` | 2025-11-20 | 2028-11-19 |
| Fisheries (BFAR) | BFAR Shrimp Grow-out Farm Certification (GAqP) | `BFAR-GAQP-MSU-0031` | 2025-12-10 | 2028-12-09 |

Then **Farm** → **Settings** → **Document types**: on **BFAR Shrimp Grow-out Farm Certification (GAqP)**, tick **Show on printouts**.

**Data link:** both print on the dispatch receipts (Part 9).

### 2.6 Personnel: the same people

**Where:** **Farm administration** → **Personnel** → **People**. Emes's own profile is already there, made from his account. Open it and fill in: **Birthdate** `1978-03-14`, **Sex** Male, **Date hired** `2015-01-05`, **Highest education** College, **Mindanao State University – General Santos**, **BS Fisheries**, `1999`. Save.

Then **Add a person** for each:

| | Reteid Ajac | Al Ja | Jun Dela Cruz |
|---|---|---|---|
| Birthdate · Sex | 1994-08-02 · Male | 1998-11-20 · Male | 1985-05-09 · Male |
| Position | Farm technician | Farm technician | Caretaker |
| Date hired | 2019-06-01 | 2022-02-14 | 2017-03-01 |
| Education | College, MSU – General Santos, BS Fisheries, 2016 | Vocational, TESDA Provincial Training Center – South Cotabato, Aquaculture NC II, 2021 | High school, Siguel National High School, 2002 |
| Phone | 0918 222 3333 | 0920 666 7777 | 0921 888 9999 |
| Address | Purok 4, Siguel, General Santos City | the same | the same |

On Reteid, the emergency contact **Lorna Ajac**, mother, 0919 444 5555.

**Position** is a list. Farm owner and Farm technician are at the top, under "Can have a sign-in account"; Caretaker is with the farm's other positions. A job that isn't listed goes under **Other…**, which opens a box to type it in.

Each person's page has three tabs: **Details**, **Licenses and certificates** and **Sign-in account**.

On the **Licenses and certificates** tab → **Add**:
- Reteid: **PRC license**, **Number** `0012345`, issued by the Professional Regulation Commission, **Issued** 2017-02-10, **Expires** 2027-08-02.
- Al: **TESDA Aquaculture NC II**, `21126301020345`, **Issued** 2021-10-08, **Expires** 2026-10-07. Point out that it shows as **expired**, and that the Overview warns the owner. In the sample, Al's certificate has the same date.

**Sign-in accounts.** Only a Farm owner or a Farm technician can have one, and the role follows the position. On Reteid's **Sign-in account** tab, **Give a sign-in account**: the **Role** shows Farm Technician, from his position, **Username** `rajac` (suggested, check it), **Temporary password** `Fpms@2026`. Save. Do the same for Al: type **Username** `alja`, because the suggestion is `aja`. Jun gets no account: he works the ponds but does not record. His **Sign-in account** tab says why: he is a Caretaker, and only a Farm owner or Farm technician has an account. Under **Users** → **Add user**, the **For** list doesn't offer him either.

To match the sample fully, also add **Marites Lumbay** (harvest helper) and **Romy Sabado** (security guard), with no accounts. Skip this for time.

**Say:**
> "The same people, the same usernames. They're separate accounts from the ones on USM Aqua: Reteid signs in to MSU with the farm code MSU-AQUA. A technician records the daily work, and sees the prices and receipt amounts on the records he works with, but not the farm's settings, reports or payments. He must change the temporary password at first sign-in."

**Data link:** Reteid is assigned to EP-01 and Al to EP-02 at stocking (Part 6); their feedings carry their names (Part 7).

### 2.7 Hatcheries and customers

**Resource management** → **Hatcheries** → **Add hatchery**. Add the three accredited hatcheries the sample buys from:

| Hatchery name | Short code | Address | BFAR accreditation no. | Expires | Phone |
|---|---|---|---|---|---|
| `Gensan Shrimp Hatchery (Charoen Pokphand Foods Philippines Corporation)` | `GSH` | Brgy. Tinoto, Maasim, Sarangani Province | `HA01-R12SAR-02092013-RNW101725` | 2028-10-17 | 0917 000 2001 |
| `Sto. Niño Aquaculture Corporation (larval rearing facility)` | `SNA` | Brgy. Tuyan, Malapatan, Sarangani Province | `HA02-R12SAR-02092013-RNW101725` | 2028-10-17 | 0917 000 2002 |
| `RDEX Food International Philippines, Inc.` | `RDX` | Bawing, General Santos City | `HA03-R12-GSC-080718-RNW111521` | 2027-08-15 | 0917 000 2003 |

For time, add only **SNA** on camera and say the other two are added the same way.

**Farm administration** → **Customers** → **Add customer**:

| Type | Customer name | Contact person | Phone | Address |
|---|---|---|---|---|
| Company | `Calumpang Shrimp Processing Corp. (sample)` | Q. Alvarez | 0920 777 8888 | Calumpang Industrial Area, General Santos City |
| Company | `Bawing Bay Seafood Trading (sample)` | M. Lagura | 0918 444 2020 | Purok 2, Brgy. Siguel, General Santos City |

On Calumpang, set **Price terms for new sales** to **Base-12 · ₱300.00/kg · +₱10.00/g · Processing plant** (the price added in Part 2.2). Leave Bawing Bay on **None**.

Rosa Villanueva (individual, Dadiangas public market, stall 14) and Nestor Galo (viajero, Brgy. Labangal) are in the sample too; add them only if time allows.

**Show:** SNA's page: its **Fry deliveries** tab (none yet) and **Accreditation and documents** tab, with the details beside them.

**Data link:** SNA's short code becomes part of the cycle code and the fry delivery's reference (Part 6), and its accreditation prints on the trace report (Part 11). Both customers are chosen on the sales (Part 9); Calumpang's sale starts with the Processing plant price.

---

## Part 3: The ponds · 4 min

**Where:** **Farm administration** → **Ponds** → **Add pond**. Add two:

| | EP-01 | EP-02 |
|---|---|---|
| Construction | Earthen | Earthen |
| Pond number | `1` | `2` |
| Length × width (m) | `50` × `40` → 2,000 m² | `50` × `30` → 1,500 m² |
| Maximum depth (m) | `1.4` | `1.4` |
| Inlet type | PVC pipe with 300-micron filter bag | the same |
| Outlet type | Monk with gate boards | the same |
| Aeration system | Paddlewheel x4, 1 hp each | the same |

Inlet, outlet and aeration are under **More details**; open it to type them. Click **Save pond** after each. Both are **Available**. The sample's EP-03 to EP-06 are added the same way; skip them here.

---

## Part 4: Supplies from the suppliers · 10 min

### 4.1 The items

**Where:** **Resource management** → **Inventory** → **Add item**. Add the six items the crop uses. **Stock** is chosen as **Feed Stocks** or **Pond Stocks**; **Brand** is under **More details**:

| Stock | Brand | Product name | Code | Type | Unit | Package · size |
|---|---|---|---|---|---|---|
| Pond Stock | Local | `Agricultural lime (CaCO₃)` | `AL` | Lime | kg | bag · 50 |
| Pond Stock | Local | `Calcium hypochlorite 70%` | `CL` | Disinfectant | kg | drum · 45 |
| Pond Stock | AquaBac | `Bacillus probiotic` | `PB` | Probiotic | kg | pack · 1 |
| Feed Stock | Uni-President | `Fry mash` | `FM` | Fry mash | kg | pack · 1 |
| Feed Stock | Uni-President | `Nu Ri N313` | `N313` | Grower | kg | sack · 20 |
| Feed Stock | Uni-President | `Nu Ri N315` | `N315` | Finisher | kg | sack · 20 |

The sample also stocks N310, N311, N312, N314, dolomite and povidone-iodine. The crop here skips them to keep the video short.

### 4.2 The suppliers

**Where:** **Inventory** → **Suppliers** → **Add supplier**:

| Supplier name | Contact person | Phone | Notes |
|---|---|---|---|
| `Feed dealer, National Highway, GenSan` | Mr. Danilo Uy | 0917 123 4501 | Delivers feed on Tuesdays and Fridays. Pay within 30 days. |
| `Agri supply, Bula` | Ms. Rhea Santos | 0918 123 4502 | Lime and dolomite by the 50 kg sack. |
| `AquaBac distributor, GenSan` | | 0919 123 4503 | Probiotics; order three days ahead. |
| `Aqua vet supply, GenSan` | | | |

### 4.3 The receipts, D−100

**Record pond stock receipt**, three times (one per supplier):

| Receipt number | Supplier | Item | Quantity | Amount (₱) | Unit cost |
|---|---|---|---|---|---|
| `ASB-0902` | Agri supply, Bula | Agricultural lime | 12 bags (600 kg) | 3,300 | ₱5.50/kg |
| `AVS-0902` | Aqua vet supply, GenSan | Calcium hypochlorite 70% | 2 drums (90 kg) | 12,600 | ₱140.00/kg |
| `AQB-0902` | AquaBac distributor, GenSan | Bacillus probiotic | 5 packs (5 kg) | 5,750 | ₱1,150.00/kg |

Then **Record feed receipt**: `SI-30112`, the feed dealer, **Fry mash** 30 packs (30 kg), **₱5,550** (₱185.00/kg), expiry six months after D.

**Show:**
- **Inventory** → **Receipts**: four rows, **Not used yet**: ₱21,650 of pond stock and ₱5,550 of feed.
- Open the lime receipt and its lot: **Movement ledger** has one row, the receipt.
- **Suppliers**: each supplier with **Bought this year**.

**Say:**
> "These are the same suppliers USM Aqua buys from, at the same prices. Each line of a receipt becomes a lot with its own cost. Whenever the stock is used, the lot is named, so we always know where it came from and what it cost."

---

## Part 5: Pond preparation · 6 min

**Where:** **Ponds** → **EP-01** → **Preparation** → **Add an entry**. Enter each with its date, then **Add entry**:

| Done at | What kind of entry | EP-01 | EP-02 |
|---|---|---|---|
| D−99 07:00 | Work done | `Drained, sun-dried and tilled the bottom` | the same |
| D−97 07:00 | Pond stock applied | Agricultural lime **300** | Agricultural lime **250** |
| D−96 06:00 | Work done | `Filled to 1.2 m through 300-micron filter bags` | the same |
| D−95 17:00 | Pond stock applied | Calcium hypochlorite **40** | Calcium hypochlorite **30** |
| D−92 06:30 | Pond stock applied | Bacillus probiotic **2** | Bacillus probiotic **2** |

Do EP-01 in full on camera, then EP-02 more quickly. On each, click **Mark prepared**: it asks **Prepared on**; type D−92 08:00 (it cannot be before the last entry or later than now), then confirm. Both ponds are **Prepared**.

**Data link:** **Inventory** → the lime lot → **Movement ledger**: 300 kg to EP-01, 250 kg to EP-02, **50 kg on hand**. Chlorine: 20 kg left. Probiotic: 1 kg left, used again in Part 7.3.

**Say:**
> "The lime, chlorine and probiotic left the supplier lots. Their cost waits on each pond and goes to the batch stocked there."

---

## Part 6: Fry from the hatchery, then stocking · 10 min

### 6.1 Receive the fry

**Where:** **Production management** → **Cycles** → **Fry deliveries** → **Receive fry** → **Receive fry without an order**. (An order can be recorded ahead with **Record an order**; USM's sample has two waiting.)

- **Hatchery** Sto. Niño Aquaculture Corporation (larval rearing facility).
- **Receipt number** `SNA-DR-0912`. **Arrived** D−90 05:30.
- **PL ordered (pcs)** `300,000`, as on the hatchery's papers.
- **How the fry were counted**: **Total count**. **Bags received** `40`, for the record.
- **PL counted (pcs)** `301,250`, the farm's own count. (Point out the other way, **Count each bag**: 40 rows numbered 1 to 40, each typed with the PL counted in that bag, and the review lists every bag.)
- **PL age (days)** `12`.
- **Amount on the receipt (₱)** `108,450`: the guide shows ₱0.36 per PL counted.
- **Shrimp Fry Source Certificate no.** `SFSC-2026-SNA-0912`.
- **Notes** `Stress test done; weak PL taken out`.
- Save.

**Show:** the delivery page. Its title is the farm's reference, **Fry delivery SNA-YYMMDD** (the hatchery's code and the arrival date; a second delivery from Sto. Niño that day would be `-2`). The hatchery's receipt **SNA-DR-0912** is kept as typed, in the subtitle with the arrival time. The figures on top: **PL counted** against **PL ordered** (+1,250), **Bags** 40 and the fry cost. Under them, the tabs:
- **Status**: the timeline, left to right. This delivery came without an order, so it starts at **Received** (when, who, 301,250 PL counted, 40 bags), then **Stocked**, marked **Next** with its **Stock a batch** button, then **Stocking finished**.
- **Delivery and documents**: the details as entered, with the hatchery's BFAR accreditation copied onto it; the SFSC photo can be added here.

### 6.2 Stock both ponds

On the delivery's **Status** tab, click **Stock a batch** on the Stocked step.

1. **Fry source**: the delivery by its reference, **SNA-YYMMDD**, arrived D−90 05:30, receipt SNA-DR-0912, 301,250 PL left. **Next: ponds**.
2. **Ponds and PL allocation**: only Prepared ponds are offered. Tick **EP-01** `170,000` and **EP-02** `127,500`. Each shows **85.0 PL/m²**, within 70 to 90. **Next: pond details**.
3. **Pond details**, for each pond:

   | | EP-01 | EP-02 |
   |---|---|---|
   | Stocking date and time | D−90 07:30 | D−90 07:30 |
   | Assigned technician(s) | **Reteid Ajac** | **Al Ja** |
   | DO · Temperature · pH · Salinity | 5.4 · 28.5 · 8.0 · 22 | 5.3 · 28.6 · 8.0 · 22 |
   | Acclimation (minutes), under **More details** | 45 | 45 |
   | Initial survival estimate (%), under **More details** | 90 | 90 |

4. **Culture plan**: 18 g, 90 days, four feedings, from Farm settings. **Next: review**.
5. **Review**: total **297,500**, **PL left after this: 3,750**, each pond's stocking time as the farm reads it. Click **Create 2 batches**.

### 6.3 Finish stocking

Back on the delivery, the header says **3,750 PL left to stock**, and the Status tab's **Stocking finished** step is **Next**. Click **Finish stocking** on it. The form works the figure out: 301,250 PL counted − 297,500 stocked = **3,750 PL not stocked**.
- **Reason** `Some dead in the bags; weak PL removed after the stress test` (the farm does not count the dead, so it types why instead of splitting a number).
- **Finished on** D−90 10:00: when stocking ended, not when it is typed.

Click **Finish stocking**. The step shows **3,750 PL not stocked** with the reason.

**Show:**
- The delivery's **Ponds** tab: **EP-01** 170,000 and **EP-02** 127,500, each with its batch and date: where this delivery's fry went.
- **Cycles**: the new cycle **2026-09-SNA-01** with two batches. (USM's sample farm may have a cycle with the same code. Each farm numbers its own.)
- **Batches** → **EP-01**: Reteid assigned; **Stocking details** with the fry delivery on one line (**SNA-YYMMDD** · arrival date and time · receipt SNA-DR-0912), the SFSC and **Water at stocking** (DO 5.4, temperature 28.5, pH 8, salinity 22).
- **Ponds**: both **In production**.

**Say:**
> "One delivery stocked two ponds. Every PL the farm counted is accounted for: in a pond, or not stocked with the farm's reason. These are the same counts as the sample's running crop."

---

## Part 7: Grow-out: feeding and the daily records · 12 min

### 7.1 More feed arrives

**Record feed receipt**, the feed dealer:
- `SI-30588`, D−50: **Nu Ri N313**, 50 sacks (1,000 kg), **₱115,000** (₱115.00/kg).
- `SI-30907`, D−25: **Nu Ri N315**, 50 sacks (1,000 kg), **₱108,000** (₱108.00/kg).

### 7.2 Feeding, as the technician

In the private window, sign in with farm code `MSU-AQUA`, `rajac`, `Fpms@2026`, and set a new password. Reteid sees his pond and the record pages, with the prices on the stock he uses; no settings, reports or payments.

**Records** → **Record** → **Feeding sheet**. For each row, set **Date**, then **Record Feeding n** on the pond:

| Date | Pond | Feeding | Time fed | Lot | Kg |
|---|---|---|---|---|---|
| D−90 | EP-01 | Feeding 3 | 14:00 | SI-30112 · Fry mash | `2` |
| D−45 | EP-01 | Feeding 1 | 06:00 | SI-30588 · Nu Ri N313 | `9` |
| D−1 | EP-01 | Feeding 1 | 06:00 | SI-30907 · Nu Ri N315 | `14` |

**Save 1 feeding** after each. Sign out, and sign in as `alja` to record EP-02 the same way: **1.5**, **7** and **10** kg. Or record EP-02's as Emes, to save time.

**Data link:** as Emes, **Inventory** → Fry mash lot → **Movement ledger**: 2 kg to EP-01, 1.5 kg to EP-02. **Personnel** → **Activity log** → **User actions**: each feeding under the technician who recorded it, as "Saved a feeding sheet".

**Note on the figures:** the video types three feedings a pond, not the ninety days of them. FCR and the daily record count only the feed recorded, so this crop's FCR reads near 0.01 and the batch's day strip shows most days with no feeding. Say so when the figures appear (Parts 10 and 12): on USM's sample, where the whole crop is recorded, FCR is about 1.2.

### 7.3 The other records

As Emes, **Records** → **Record** → **Other operations**:

1. **Pond application**, EP-02, D−30 07:00: Bacillus probiotic **0.5**, **Reason for treatment** `probiotic schedule`, **Method** `broadcast`.
2. **Water quality**, EP-01, D−20 04:30: **DO** `3.6`, **Temperature** `28`, **pH** `7.8`, **Salinity** `21`. It is **flagged**: under the 4.0 minimum (Part 2.3). In **Water-quality alert status**, **Action taken** `Power cut at 03:00; generator started, all paddlewheels on`, then **Record action taken**.
3. **Water quality**, EP-01, D−20 07:00: **DO** `4.8`, with the same other values. Open the 04:30 entry: the alert is **Resolved** by this reading.
4. **Mortality**, EP-01, D−20 07:30: **Dead shrimp counted (pcs)** `1,550`, **Cause** Water quality, **Action taken** `Dead shrimp removed; feeding cut by half today`.
5. **Growth sampling**, D−2 07:00: EP-01 **50** pcs, **1,010 g** → **20.2 g**, **Estimated survival (%)** `82`; EP-02 **50** pcs, **965 g** → **19.3 g**, `80`.

**Show:**
- **Records** → **Logbooks**: set the start date back to D−90 (the list opens on the last 14 days), then **Out of range only**: the 3.6 reading, its alert **Resolved**.
- **Harvests** → **Ready to harvest**: EP-01 and EP-02, both **Ready: target reached** (past the 18 g target), with their estimated biomass. The **Overview**'s **Ready to harvest** tile shows them too.

**Say:**
> "The power cut is the same night USM's sample has. Low oxygen is flagged against the farm's standard; the action is recorded, and the next reading in range closes the alert. Had the shrimp been harvested before a follow-up reading, the alert would show as Ended, not left open."

---

## Part 8: Harvesting both ponds · 8 min

**Where:** **Harvests** → **Ready to harvest** → EP-01's **Record harvest**.

1. **Harvest type** **Final**. **Harvest date and time** today, 05:00. It must be earlier than the time you save; if you record before 05:00, use yesterday. A time later than now is said under the field.
2. **Weight**: **How it was weighed** **Total weight only**, **Kg per container** `20`, **Total weight** `2846.4`. **Number of containers** reads **143**. Click **Fill in each container**: the form switches to **By container**, with rows 1 to 142 at 20 kg and row 143 at 6.4 kg.
3. **Size**: **Sample weight (kg)** `5`, **Pieces in the sample** `245`. **ABW** **20.41 g**. **Estimated pieces** about 139,500.
4. **Save harvest**, answer that no shrimp are left, confirm.

Then EP-02, the same way: today 08:00, `1996` kg in 20 kg crates (**100** containers, the last 16.0 kg), sample `5` kg ÷ `255` pcs = **19.61 g**.

**Show** each harvest page: total, ABW, **Unsold**, the **lot code**, here **26-0-22-02-01-01**: the year first, then the Farm ID **0-22-02** from Part 2.1, and the tally. The details are read-only; **Edit** opens them for a correction. **Ponds**: both **Post-harvest**.

---

## Part 9: Delivering to the customers · 10 min

### 9.1 Sale 1: the processor

On EP-01's harvest, **Sales** → **Add sale**:
1. **Customer** Calumpang Shrimp Processing Corp. (sample). **Sale date** today.
2. **Price terms** start at **Processing plant** (Base-12), Calumpang's own (Part 2.7): **₱384.10/kg** from 20.41 g.
3. **How it was handed over** **In the harvest's containers**, **Containers** `1-143`. **Kg sold** 2,846.4.
4. **Payment** **Partial**, `600,000`, **Bank transfer**, **Due date** a week from today.
5. **Review sale**, **Save sale**. Total **₱1,093,302.24**. The new sale's page opens, where its receipt is printed and its payments recorded; the harvest is linked from it.

The sale's page has two tabs under its figures, **Tally** and **Payments**, with the details beside them.

**The customer's weighing:** on the **Tally** tab, crate 143 **Customer's kg** `6`, then **Save customer's kg**. **Kg sold** 2,846.00, **Total amount** **₱1,093,148.60**, balance ₱493,148.60. 0.4 kg is under the 10% threshold, so no warning.

**Print dispatch receipt**: MSU's name, address, BFAR registration and GAqP (Part 2.5), the lot code with the SFSC no. under it, the 143 containers, price and payment.

### 9.2 Sale 2: the trader

On EP-02's harvest, **Add sale**: **Bawing Bay Seafood Trading (sample)**, today, **Price terms** Base-10 → **₱258.05/kg** from 19.61 g, containers `1-100` = 1,996.0 kg, **Payment** **Paid**, **Cash**. Total **₱515,067.80**.

**Say:**
> "The price comes from the size: ₱300 at 12 grams plus ₱10 per gram above for the processor, ₱210 at 10 grams plus ₱5 for the trader. Nobody types a price per kilo."

---

## Part 10: Payment and closing the crop · 6 min

1. **Second payment.** Sale 1 → **Payments** tab → **Add payment**: today, **₱493,148.60**, Bank transfer. **Payment** turns **Paid**.
2. **The 0.4 kg.** EP-01's harvest: **Unsold** 0.40 kg. **Record what was not sold**: `0.4`, **Spoiled or lost**, `water loss between scales`. **Unsold** 0.00 kg.
3. **Close both batches.** **Batches** → EP-01 → **Close batch**. The check lists the days with no record; that is expected, since the video does not enter every day. It also confirms every kg is accounted for. **Closed on** starts at now; it cannot be before the last harvest. Tick the confirmation and **Close batch**. Then EP-02. Both ponds are **Available**.
4. **Close the cycle.** **Cycles** → **2026-09-SNA-01** → **Close production cycle**, **Completed**, **Closed on** now. The cycle shows one badge, **Closed · Completed**, and each batch its final days of culture. Its **Cycle finance** button opens the crop's money, shown in Part 12.

---

## Part 11: Traceability · 6 min

**Reports** → **Traceability**: type EP-01's lot code, **Find**, **Full trace report**:
1. **01 Origin**: Sto. Niño Aquaculture with its accreditation; SNA-DR-0912, SFSC, 301,250 PL at PL12; EP-01's preparation with the lime, chlorine and probiotic and their three supplier receipts.
2. **02 Grow-out**: fry mash, N313 and N315, each with its lot and the feed dealer; the low DO reading and its action.
3. **03 Harvest**: 2,846.4 kg.
4. **04 Where it went**: Calumpang Processing, **Farm kg** 2,846.4, **Customer kg** 2,846.0.

Show **Customer copy** (no costs).

**Trace forward:** search `SI-30907` (the N315 receipt) and open the **Recall list**: both ponds' batches, both lots, and **both customers** to contact. Then `SNA-DR-0912`: the same two batches, from one delivery.

**Say:**
> "One fry delivery and one feed receipt reached two ponds and two customers. From either end we can follow the chain to the other."

---

## Part 12: Reports, cost and return · 6 min

1. **Reports** → **Cycle report** → 2026-09-SNA-01: EP-01 and EP-02 side by side: density, final ABW, survival, FCR, kg/m² and margin. **Detailed breakdown** → **Water and health**: the power-cut reading.
2. **Finance** → 2026-09-SNA-01 (or **Cycle finance** on the cycle's page, whose back link returns to the cycle) → **By pond**:
   - **Fry** ₱108,450.00, split between the ponds by PL stocked;
   - **Preparation** each pond's lime, chlorine and probiotic;
   - **Feed** each pond's feedings;
   - **Sales** ₱1,093,148.60 (EP-01) and ₱515,067.80 (EP-02), together **₱1,608,216.40**, and the margin.
3. **Compare cycles**, on USM if time allows: MSU's single crop can't be compared yet; USM's three crops can. This is what MSU's history becomes.

**Say:**
> "None of these figures were typed into a report. The cost is the fry receipt, the preparation stock and every feed lot each pond ate. The return is the sales and payments."

The video records only a few feeding days, so FCR counts only the feed entered. Say so if the panel asks.

---

## Part 12b (optional): Planning the next crop's fry · 3 min

The crop is closed, so EP-01 is empty. The farm starts preparing it and orders the next fry ahead, naming the ponds.

1. **Ponds** → **EP-01** → **Preparation** → **Add an entry**: today, **Work done**, `Drained and drying for the next crop`. EP-01 is **Under preparation**.
2. **Fry deliveries** → **Record an order**: Sto. Niño Aquaculture, **Expected delivery date** D+14, **PL ordered** `170,000`, PL age `12`. Under **Planned destination ponds**, **EP-01** `170,000`; the list shows it as *being prepared*. Only ponds being prepared or prepared are offered. Save.
3. On the order: the **Status** tab shows **Ordered** done and **Received** as **Next** with **Receive fry**. The **Ponds** tab shows **EP-01** Reserved, *Being prepared*, and **Change plan**.

**Say:**
> "The plan reserves EP-01 for this order, so no other delivery takes it. It is a guide: when the fry come, Stock a batch starts from it, and if EP-01 is not ready we can stock another pond. Ponds planned but not stocked are freed when stocking is finished."

---

## Closing · 1 min

> "We rebuilt the sample farm from nothing: registered it, set it up with the same people, suppliers, hatcheries and prices, and ran a crop through two ponds. The suppliers' receipts put stock on hand; the ponds were prepared with it; one hatchery delivery stocked both; feed went from named lots to each pond; each harvest was weighed crate by crate and given a lot code from the Farm ID; the sales handed those crates to two customers and the payments closed them. Every record links to the next, and every figure in the reports was typed once, where the work happened."

---

## If something differs on screen

- **"That farm code is already in use":** MSU is still there from an earlier take. Rebuild the database (Before you start, step 1).
- **No "Register a new farm":** registration is closed. Sign in as `admin` → **Farms** → **Open registration**.
- **The Farm ID is not 0-22-02:** another farm in Siguel was registered first, or USM Aqua isn't on the database. Say what the number means and carry on.
- **A username is taken:** usernames are per farm, so `rajac` on MSU doesn't clash with USM's. If it says taken, it is on MSU already.
- **A position isn't in the list:** choose **Other…** and type it; the farm keeps its own list.
- **A license name isn't in the list:** type it; the farm keeps its own list.
- **A pond isn't offered for an order's plan:** its preparation hasn't started. Add a preparation entry first.
- **A button isn't there:** the step before it isn't done. **Mark prepared** needs an entry; **Stock a batch** needs a Prepared pond and a received delivery; **Close batch** needs every kg sold or recorded as not sold.
- **A date is refused:** the order of events is checked. Stocking is on the fry's arrival day or the next; feedings and records fall between stocking and harvest; nothing is in the future.
- **A mistake:** keep going and use **Correct** or **Void** with a reason. The Activity log shows it.
- **A backup warning banner:** it reports this computer's database backups. On a development or Codespace database it can say no backup has run; that is about the demo machine, not the app. Check backups on the farm's real server.
