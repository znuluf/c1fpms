# Demo walkthrough on the sample farm Sarangani Aqualand

The script for the resubmitted video, run on the sample farm **Sarangani Aqualand** (farm code `sarangani-aqualand`). The panel asked for:

> "A recorded video simulating the entire process, including pond preparation, receipt of shrimp stocks from the hatchery, receipt of supplies from suppliers, distribution of feeds, shrimp harvesting, and delivery to customers. The simulation should clearly demonstrate how these activities are interconnected and how data flows across the entire process."

**Why this farm.** Its two tanks, CT-01 and CT-02, were stocked on 12 Oct 2026 and have a full logbook up to yesterday: every feeding with its lot and tray check, daily water tests, growth samples, mortality, molts and pond applications. Its third tank, CT-03, is empty. So the video can:
- **record live** the start of a crop on CT-03: supplies, pond preparation, fry from the hatchery, stocking and the first feeding;
- **use the logbook** of CT-01 to show what two months of daily records look like, then harvest CT-01 and deliver it to the customer.

The farm sells at one price only, **Base-10** (₱210 per kg for 10 g shrimp, plus ₱5 for each gram above).

The other script, `docs/demo-full-walkthrough.md`, registers a new farm and runs one crop with a few entries in the past. Use it if the video must show a farm registered live.

Plan **60 to 70 minutes**. Every part says **where to go**, **what to type**, and **what to point out**. The **Data link** lines are the point of the video.

---

## What the panel asked for, and where the video shows it

| Asked for | Part | The link the video shows |
|---|---|---|
| The farm, from registration | 1, 2 | The farm's code, Farm ID and address appear on lot codes and receipts |
| Receipt of supplies from suppliers | 3 | Each line of the supplier's receipt becomes a lot with its own cost |
| Pond preparation | 4 | Chlorine and probiotic leave those lots and are charged to the batch stocked there |
| Receipt of shrimp stocks from the hatchery | 5.1 | The delivery keeps the hatchery's accreditation and the SFSC number |
| Stocking | 5.2 | Prepared tank + received fry = a new cycle and batch |
| Distribution of feeds | 6 | Each feeding takes kg from a named lot; CT-01's logbook shows two months of it |
| Shrimp harvesting | 7 | The harvest's size is checked against the logbook's growth samples; it gets a lot code |
| Delivery to customers | 8, 9 | Dispatch receipt at the Base-10 price, the customer's weighing, payments |
| How it all connects | 10, 11 | The trace report runs from the customer back to the hatchery, the preparation and every feed lot |

---

## The farm and the values

| What | Value |
|---|---|
| Farm | **Sarangani Aqualand**, Purok 5, Brgy. Lun Padidu, Malapatan, Sarangani. Farm ID **1-06-01** |
| Owner | **Haraf Ilusyam**, `hilusyam`, password `Fpms@2026` |
| Technician | **Yam Suli**, `ysuli`, password `Fpms@2026` |
| New technician (added in Part 2) | **Liza Mendoza**, `lmendoza`, temporary password `Liza2026tech` |
| Tanks | CT-01, CT-02, CT-03: round concrete, 20 m across, 314 m², super-intensive, root blowers with diffusers |
| Running crop | Cycle **2026-10-SNA-01**: CT-01 and CT-02, 78,500 PL each (250 PL/m²), stocked 12 Oct 2026 from Sto. Niño (DR-SNA-1012, SFSC-2026-SNA-1012) |
| Hatchery | **Sto. Niño Aquaculture Corporation** (SNA), BFAR accredited |
| Customer | **Sarangani Cold Storage & Marine Corp. (sample)**, Alabel |
| Supplier | **Feed dealer, National Highway, GenSan** |
| Price | **Base-10**: ₱210/kg at 10 g + ₱5 per g above |

### Values typed in the video

| What | Value | Where it shows up again |
|---|---|---|
| Supplier receipt | `SI-20451`: Fry mash 30 packs ₱5,550.00; N315 finisher 10 sacks (200 kg) ₱21,600.00; calcium hypochlorite 1 drum (45 kg) ₱6,300.00 | CT-03's preparation and feeding, CT-01's feeding, trace |
| CT-03 fry | Receipt `DR-SNA-1210`, **78,500 PL** counted, PL12, ₱28,260.00, SFSC `SFSC-2026-SNA-1210` | Stocking, new cycle, trace |
| CT-01 partial harvest | 25 crates of Crate 20 kg, net **492.3 kg**; sample **4.2 kg ÷ 300 pcs = 14.00 g** | Sale, receipt, trace |
| Price | Base-10 at 14.00 g: ₱210 + 4 × ₱5 = **₱230.00/kg** | Sale line |
| Sale | 492.3 kg × ₱230.00 = **₱113,229.00** | Receipt, customer, reports |
| Customer's weighing | Crate 25 at **12.0 kg** (farm 12.4) → 491.9 kg, **₱113,137.00** | 0.4 kg stays on the harvest |
| Payments | ₱50,000.00 at the sale, ₱63,137.00 later | Balance, finance |

**The harvest's size comes from the logbook.** Before recording, open **Records** → **Logbooks**, filter **Pond** CT-01, and read the latest **Growth sampling** ABW. If it is close to 14 g, use the values above. If not, keep 4.2 kg and change **Pieces in the sample** to 4,200 ÷ that ABW, rounded (for example 13.0 g → 323 pieces). The price is then ₱210 + ₱5 × (ABW − 10), and the totals follow from it.

---

## Before you start

1. **Fresh sample data**, so the logbook runs to yesterday. In the Codespace, delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/`, then run:
   ```bash
   bash .devcontainer/start-fpms.sh
   ```
   This builds `FPMS_Dev` with the sample farms. Run it again before every take.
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
- **Farm at a glance**: CT-01 and CT-02 stocked, CT-03 not.
- **Ponds**: CT-01 and CT-02 with DOC, ABW, FCR to date and survival, each worked out from the logbook. The last 7 days are all filled in.
- **Upcoming harvests**: the estimated date for each tank.
- **Recent entries**: Yam Suli's feedings and water tests from yesterday.

**Say:**
> "Sarangani Aqualand has two tanks in culture since October, recorded every day by the technician. Today we start a new crop in the empty tank and harvest part of CT-01 for a customer. Nothing on the Overview is typed in: it is all worked out from the records."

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

## Part 2: The farm's setup · 10 min

Sign in as the Owner. Everything here is used later. Name the later part each time.

### 2.1 Profile

**Farm administration** → **Farm** → **Profile**:
- **Farm ID** 1-06-01: area 1 (Sarangani), place 06 (Malapatan), farm 01. It starts every harvest lot code (Part 7).
- The address and contact print on the dispatch receipt (Part 8).

### 2.2 Settings

**Farm** → **Settings** → **General**:
- **Production settings**: farming system **Super-intensive**, target ABW 18 g, maximum 90 days.
- **Culture plan for new batches**: four feedings (06:00, 10:00, 14:00, 18:00), **feeding trays checked after every feeding**, and daily DO and salinity tests.
- **Base-[grams] prices**: one price, **Base-10**: ₱210.00/kg at 10 g, + ₱5.00 per g above.

**Data link:** the culture plan becomes CT-03's plan at stocking (Part 5), and its feeding sheet asks for tray checks (Part 6). The Base-10 price works out the sale price from the harvest's size (Part 8).

### 2.3 Standards

**Farm** → **Standards**:
- **Water-quality ranges** from PNS/BAFS 197. **Edit:** set **Dissolved oxygen (DO)** **Farm min.** to `4.5` and click **Save**. Point at **Reset to standard**.
- **Stocking density ranges**: there is no band for super-intensive tanks, so their 250 PL/m² is not judged.
- **Warning thresholds**: PL age 10 to 20 days, feeding 3× the 7-day average, mortality 1% a day, ABW drop 20%, customer's kg 10%.

**Data link:** the 4.5 ppm minimum flags today's reading in Part 6.3; the PL age range checks the PL12 fry in Part 5; the ABW-drop threshold checks the harvest size against the logbook in Part 7.

### 2.4 Lists

- **Farm** → **Settings** → **Item types**: Fry mash, Starter, Grower, Finisher; Probiotic, Mineral, Disinfectant.
- **Farm** → **Settings** → **Harvest containers**: the farm has none yet. Add one with **Kind** Crate, **Whose** the farm, **Name** `Crate 20 kg`, **Usual shrimp (kg)** `20`, **Empty weight (kg)** `1.6`, then click **Add container**.

  **Data link:** the 1.6 kg is taken off each scale reading at harvest (Part 7).
- **Ponds** → **Prefixes**: **Concrete Tank**, short code **CT**.

### 2.5 Documents

**Farm administration** → **Documents**:
- **BFAR Fishpond / Aquafarm Registration**, the **GAqP certification** (marked to show on printouts) and the **Mayor's / Business Permit**, which expires on 31 Dec.
- Click **Renew** on the business permit to show the form, then **Cancel**.

**Data link:** the GAqP number prints on the dispatch receipt (Part 8).

### 2.6 Personnel

**Farm administration** → **Personnel** → **Users**: Haraf Ilusyam (Farm Owner) and Yam Suli (Farm Technician).

**Do:** **Add user**: **First name** `Liza`, **Surname** `Mendoza`, **Role** Farm Technician, **Username** `lmendoza`, **Temporary password** `Liza2026tech`. Save.

**Say:**
> "A technician records the daily work but can't see money, settings or reports. A new account must change its temporary password at first sign-in."

Then **Personnel** → **Activity log**, **User** Yam Suli: two months of entries under his name.

### 2.7 Hatchery and customer

- **Resource management** → **Hatcheries** → **Sto. Niño Aquaculture Corporation**: its BFAR accreditation and expiry, and its delivery DR-SNA-1012, the fry in CT-01 and CT-02.
- **Farm administration** → **Customers** → **Sarangani Cold Storage & Marine Corp. (sample)**: no sales yet.

---

## Part 3: Supplies from the supplier · 5 min

**Where:** **Resource management** → **Inventory**.

**Show:** **Stock on hand**. Each feed (Fry mash, Nu Ri N310 to N315), probiotic, sodium bicarbonate and chlorine has its lots, received from suppliers since September. Open an N314 lot. Its **Movement ledger** lists the receipt, then one row for each CT-01 and CT-02 feeding that used it.

**Do:** **Record stock receipt**:
- **Receipt number** `SI-20451`, **Date received** today, **Supplier** `Feed dealer, National Highway, GenSan`.
- **Items on the receipt** (**Add item** for each line):

| Item | Quantity | Amount (₱) | Expiry date |
|---|---|---|---|
| Fry mash (FM) | 30 packs (30 kg) | 5,550 | 6 months from today |
| Nu Ri N315 finisher | 10 sacks (200 kg) | 21,600 | 6 months from today |
| Calcium hypochlorite 70% | 1 drum (45 kg) | 6,300 | a year from today |

- Click **Save receipt**.

**Show:** **Receipts**: SI-20451 on three lines, at ₱185.00, ₱108.00 and ₱140.00 per kg.

**Say:**
> "Each line of the supplier's receipt becomes a lot with its own cost and expiry. When the tanks are fed or treated, the lot is named, so we know which supplier it came from and what it cost."

---

## Part 4: Pond preparation of CT-03 · 5 min

**Where:** **Ponds** → **CT-03** (Available) → **Preparation** → **Add an entry**. Enter each one, then click **Add entry**:

| Done at | What kind of entry | Details |
|---|---|---|
| 10 days ago, 09:00 | Work done | `Drained; walls and floor pressure-washed; epoxy checked` |
| 8 days ago, 09:00 | Work done | `Filled with filtered seawater and well water to 22 ppt` |
| 6 days ago, 09:00 | Pond stock applied | **Calcium hypochlorite 70%**, the **SI-20451** lot, `14` kg; `30 ppm disinfection; rinsed after 48 hours` |
| 2 days ago, 10:00 | Pond stock applied | **Bacillus probiotic** lot, `1` kg; `Activated with molasses to seed the biofloc; blowers on` |

CT-03 turns **Under preparation** after the first entry. Click **Mark prepared**: CT-03 is **Prepared**.

**Data link:** **Inventory** → the SI-20451 chlorine lot → **Movement ledger**: 14 kg used on CT-03, 31 kg left.

**Say:**
> "These entries mirror CT-01's own preparation in September, which is on its page under Earlier preparations. The chlorine and probiotic came from stock lots, and their cost waits on CT-03 until a batch is stocked there."

---

## Part 5: Fry from the hatchery, then stocking CT-03 · 8 min

### 5.1 Receive the fry

**Where:** **Production management** → **Cycles** → **Fry deliveries** → **Receive fry**. No orders are waiting, so the form opens as **Receive fry without an order**.

- **Hatchery** Sto. Niño Aquaculture Corporation.
- **Receipt number** `DR-SNA-1210`. **Arrived** today, 05:45.
- **PL counted (pcs)** `78,500`. **PL age (days)** `12`.
- **Amount on the receipt (₱)** `28,260`: ₱0.36 per PL.
- **Shrimp Fry Source Certificate no.** `SFSC-2026-SNA-1210`.
- **Notes** `Collected from the hatchery in Brgy. Tuyan; oxygenated bags`.
- Save.

**Show:** the list now has two deliveries from SNA: October's DR-SNA-1012 (**Stocked**, in CT-01 and CT-02) and today's DR-SNA-1210 (**Received**).

### 5.2 Stock a batch

On the delivery, click **Stock a batch from this delivery**.

1. **Fry source**: DR-SNA-1210, 78,500 PL left.
2. **Ponds and PL allocation**: only CT-03 is offered (Prepared). Give it `78,500`: 250 PL/m², not judged for super-intensive.
3. **CT-03**:
   - **Stocking date and time** today, 07:30.
   - **Assigned technician(s)**: Yam Suli and Liza Mendoza.
   - **Pond water before stocking**: **DO** `6.0`, **Temperature** `28.0`, **pH** `8.0`, **Salinity** `22`.
   - **Acclimation (minutes)** `45`, **Initial survival estimate (%)** `90`.
4. **Culture plan**: from Farm settings, with four feedings and tray checks.
5. **Review**, then **Create batch**.

**Show:**
- **Cycles**: the new cycle **2026-12-SNA-01** beside **2026-10-SNA-01**.
- **Ponds**: CT-03 **In production**.
- **Overview**: three tanks.

**Say:**
> "Stocking joins the prepared tank, the hatchery's fry and a new batch. CT-03 now starts the same logbook CT-01 has kept since October."

---

## Part 6: Distribution of feeds and the daily records · 12 min

### 6.1 What two months of records look like (CT-01)

**Where:** **Records** → **Logbooks**, **Pond** CT-01.

**Show, from the logbook:**
- **Feeding**: four feedings a day since 12 Oct. Each names its lot, moving from Fry mash to N310, N311, N312, N313 and N314 as the shrimp grew, mixed half and half for two days at each change. Each has two tray checks.
- **Water quality**: dawn DO and salinity every day, and the full set of parameters weekly. Use **Out of range only** to show the readings that were flagged and the action taken.
- **Growth sampling**: about every 7 to 10 days, 100 pieces weighed. Read the **latest ABW** aloud: it is the size used at harvest (Part 7).
- **Mortality**, **molts**, and **pond applications** (probiotic, and sodium bicarbonate to keep the alkalinity up in the biofloc).
- Click **Export CSV**.

Then open **Batches** → **CT-01**:
- **Daily record** in **Week** view.
- **Log calendar**: every day filled.
- The figures worked out from the logbook: **DOC**, **ABW**, **FCR to date**, **estimated survival** and **estimated biomass**.

**Say:**
> "Two months of feeding, water and growth records, each entered once by the technician. The batch's FCR, survival and biomass are worked out from them, and so is the feed taken from each supplier's lot."

### 6.2 Today's feeding, as the technician

**Where:** in the private window, sign in as `ysuli`. **Records** → **Record** → **Feeding sheet** (today).

**Show:** CT-01, CT-02 and CT-03 on one sheet, each with Feeding 1 to 4.

**Do:**
1. **CT-03, Feeding 3** (14:00):
   - **Fed**, lot **SI-20451 · Fry mash**, `1.2` kg.
   - Fill in the **tray checks** it asks for.
   - Save.
2. **CT-01, Feeding 1** (06:00):
   - **Fed**. The earliest-expiring lot is pre-selected.
   - For the kg, read yesterday's Feeding 1 for CT-01 in the logbook and type about the same.
   - Fill in the tray checks, then save.

**Data link:**
- In the Owner's window, **Inventory** → the SI-20451 fry mash lot → **Movement ledger**: 1.2 kg used by CT-03.
- **Activity log**: Yam's feedings from today.

Sign out of Yam's window.

### 6.3 A water reading

As the Owner, **Records** → **Record** → **Other operations** → **Water quality**, CT-01, today 05:30:
- **DO** `4.3`, **Salinity** `22`, **Temperature** `28`, **pH** `7.9`. Save.
- It is flagged under the farm's 4.5 minimum (Part 2.3), with a recommendation.
- **Action taken** `Third diffuser ring opened; blower checked`, then **Record action taken**.

**Data link:** the alert shows on the Overview and in **Daily log status** until a reading in range is recorded.

---

## Part 7: Harvesting CT-01 (partial) · 7 min

**Say first:**
> "CT-01 holds about a tonne of shrimp. The cold storage wants about half a tonne now, so we take a partial harvest and leave the rest to grow."

**Where:** **Batches** → **CT-01** → **Record harvest**.

1. **Harvest type** **Partial**. **Harvest date and time** today, 05:00.
2. **Weight** → **By container**:
   - **Container** Crate 20 kg, **Scale kg per container (with the container)** `21.6`, **Number of containers** `25`.
   - Change crate 4 to `21.2`, crate 9 to `21.9` and crate 25 to `14`.
   - **Total weight** reads 492.3 kg: 532.3 kg on the scale, less 40 kg of crates.
3. **Size**: **Sample weight (kg)** `4.2`, **Pieces in the sample** `300` (or your count from the logbook). **ABW** 14.00 g.
   - It is close to the latest growth sample in the logbook. Had it been more than 20% below, the form would warn (Part 2.3).
4. Tick **Use this harvest ABW for the pond's remaining-biomass estimate**.
5. **Save harvest**, read the review, and confirm.

**Show:**
- **Total harvested** 492.3 kg and **ABW** 14.00 g.
- The **lot code**, which starts with the Farm ID 1-06-01.
- **Remaining in pond**: the shrimp left in CT-01.
- **Tally**: 25 crates, "Not on a sale".
- **Tally sheet**: the farm's copy.

---

## Part 8: Delivering to the customer · 8 min

**Where:** on the harvest, **Sales** → **Add sale**.

1. **Customer** Sarangani Cold Storage & Marine Corp. (sample). **Sale date** today.
2. **Price terms** **Base-10**, the farm's only price. **Price per kg (₱)** is worked out from the 14.00 g ABW: ₱210 + 4 × ₱5 = **₱230.00**.
3. **How it was handed over**: **In the harvest's containers**, `1-25`. **Kg sold** 492.3, "From the containers".
4. **Payment** **Partial**: **Amount paid (₱)** `50,000`, **Paid by** `Cash`, **Due date** a week from today.
5. **Review sale**, then **Save sale**. It gets dispatch receipt number DR-2026-….

**Show the sale page:**
- **Kg sold** 492.30 kg.
- **Total amount** ₱113,229.00.
- **Payment** Partial.
- **Tally**, **Payments** and **Details**.

**Do: the customer's weighing.** The cold storage weighed crate 25 at 12.0 kg.
1. In the **Tally**, type `12` in crate 25's **Customer's kg**.
2. Click **Save customer's kg**: **Kg sold** 491.90 kg, **Total amount** ₱113,137.00.

**Print:**
- **Print dispatch receipt**. It shows:
  - the farm's name, address and GAqP number (Part 2);
  - the DR number, the customer, CT-01, the ABW and its sample, and the lot code;
  - the crates and kilos, the price, the amount and the payment;
  - **Released by** and **Received by**.
- **Print customer's tally**.

**Say:**
> "The sale hands over the harvest's own crates, so the kilos come from the harvest. The price comes from the farm's Base-10 terms and the size measured at harvest."

---

## Part 9: Payment and the rest of the harvest · 4 min

1. **Second payment.** On the sale page, **Add payment**: **Paid on** today, **Amount (₱)** `63,137`, **Method** `Bank transfer`. **Save payment**. **Payment** turns **Paid**.
2. **The 0.4 kg.** Open the harvest. **Unsold** reads 0.40 kg. Under **Record what was not sold**, record:
   - **Kg to record** `0.4`;
   - **Outcome** Spoiled or lost;
   - **Note** `water loss between scales`.

   Click **Record outcome**. **Unsold** is 0.00 kg.
3. **Harvests** → **Sales**: the tiles and the payment chips. **Customers** → Sarangani Cold Storage: the sale and its total.
4. **Batches** → **CT-01**: still **Stocked**, with its remaining biomass.

**Say:**
> "CT-01's final harvest, at about day 88, closes the batch the same way. Close batch then fixes the FCR, survival and ABW, and closing the cycle locks its records."

---

## Part 10: Traceability, the whole chain · 6 min

**Take your time here: this is how the data connects.**

**Where:** **Reports** → **Traceability**. Type the lot code from Part 7, click **Find**, then **Full trace report**:

1. **01 Origin**: Sto. Niño with its BFAR accreditation, DR-SNA-1012, SFSC-2026-SNA-1012, the PL count and age; **Pond preparation · before stocking**: the September chlorine and probiotic lots and their suppliers.
2. **02 Grow-out**: every feed lot CT-01 ate, from Fry mash to N314, each with its supplier and kg; the probiotic and bicarbonate applications and their withdrawal status at harvest.
3. **03 Harvest**: the lot code, date and 492.3 kg.
4. **04 Where it went**: DR-2026-…, Sarangani Cold Storage, **Farm kg** 492.3, **Customer kg** 491.9.

Show **Internal copy** and **Customer copy**, then **Print**.

**Trace forward from a supply:**
- Search an N314 lot (from the report's grow-out list) and open its **Recall list**: **Pond batches** CT-01 and CT-02, **Harvest lots** today's lot, **Customers to contact** Sarangani Cold Storage.
- Search `SI-20451` → the fry mash: **Pond batches** CT-03, no harvests yet.
- Search `DR-SNA-1210`: CT-03's new batch.

**Say:**
> "From the lot code on the customer's receipt we go back to the hatchery's certificate, the tank's preparation and every feed lot with its supplier. From a supplier's lot we go forward to the tanks that ate it and the customer who bought from them."

---

## Part 11: Reports, cost and return · 6 min

**Where:** **Reports**.

1. **Cycle report**, **Cycle** 2026-10-SNA-01:
   - **Ponds compared**: CT-01 against CT-02, both from the same delivery.
   - **Detailed breakdown**:
     - **Growth and feed** (the growth samples);
     - **Water and health**;
     - **Record keeping**: no gaps, because every day was logged;
     - **Harvest and sales**: today's harvest and sale.
2. **Finance** → **2026-10-SNA-01**, **By pond**:
   - **Fry**: 157,000 PL × ₱0.36 = ₱56,520.00, shared by the two tanks;
   - **Feed**: each lot at its own cost;
   - **Preparation**: chlorine and probiotic;
   - **Sales**: ₱113,137.00, on CT-01;
   - **Margin**.

   **Show cost breakdown** names each lot. Then open **2026-12-SNA-01**: CT-03's fry (₱28,260.00), preparation and first fry mash are already there.
3. **Inventory** → **Usage**: this month, **Show**.
   - **Summary by item**.
   - **Movements**: SI-20451, the chlorine and probiotic on CT-03, today's feedings.
   - **Export CSV**.

**Say:**
> "None of these figures were typed into a report. The cost of a crop is its fry, its preparation and every feed lot it ate. Its return is every sale and payment."

---

## Closing · 1 min

> "To recap: the farm was registered and set up once. Supplies arrived on a supplier's receipt and became lots. The tank was prepared with stock from those lots. The hatchery's fry were received and stocked into a new batch. Feed went from the lots to the tanks, feeding by feeding, as CT-01's two-month logbook shows. The harvest was weighed crate by crate, and its size matched the logbook's samples. The sale delivered those crates to the customer at the farm's Base-10 price, with a dispatch receipt and payments. Each record links to the next, so any delivery traces back to the tank, the hatchery and the supplier."

---

## One-page flow (for a slide)

```
Farm registered (System Administrator) → setup: profile + Farm ID · settings (feeding times, trays, Base-10) · standards · containers · users
     │
     ▼
Supplier receipts ──► lots ──┬──► Tank preparation (chlorine, probiotic) ──► CT-03 Prepared ─┐
                             │                                                             │
Hatchery (BFAR) ──► Fry delivery (received, SFSC) ──────────────────► Stock a batch: cycle + batch
                             │                                                             │
                             └──► Feeding sheet (lot per feeding, trays) ──► logbook: water, growth, mortality, applications
                                                                                           │
                                                                                           ▼
                                     Harvest CT-01 (crate tally, ABW checked against the logbook, lot code)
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
- **The harvest warns about the ABW:** the pieces don't match the latest growth sample. Recount them as in "The harvest's size comes from the logbook".
- **A button isn't there:** the step before it isn't done. **Mark prepared** needs an entry. **Stock a batch** needs a Prepared tank and a received delivery. A technician doesn't see settings, money or reports.
- **A warning appears** (PL age, water out of range): it comes from Farm standards (Part 2.3). Say so: it's the setup at work.
- **A mistake while recording:** use **Correct** or **Void** with a reason. The Activity log shows the correction.
