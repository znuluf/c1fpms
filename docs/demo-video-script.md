# Demo video script: from pond to customer

A recording plan for the Farm Production Management System. It covers pond preparation, fry from the hatchery, supplies from a supplier, feeding, harvesting and delivery to a customer. It then shows how one trace report ties them all together.

**Length:** about 12 to 15 minutes. Each scene lists **where to go**, **what to click and type**, and **what to say**. Scene 8 is the data-flow summary: don't skip it.

**Two ponds tell one story.** A real crop takes about 100 days. The sample farm has a pond at each end of the cycle:
- **EP-06** is being prepared, and a fry delivery for it arrives today. It's used for scenes 1 to 5: preparation, fry, supplies and feeding.
- **EP-01** has been growing for about 70 days and is ready to harvest. It's used for scenes 6 and 7: harvest and delivery.

Say this once at the start, so viewers know why the pond changes.

---

## Before you record

1. **Start from fresh sample data,** so "today" in the sample matches the day you record. In the Codespace, delete `aspnet-core/src/Capstone.EntityFrameworkCore/Migrations/` and run `.devcontainer/start-fpms.sh`.
2. **Sign in:** farm code `usm-aqua`, user `emesyu`, password `Fpms@2026` (the Farm Owner).
3. **Browser:** desktop width (about 1440 px), zoom 100%. Close other tabs, and turn off notifications on your computer.
4. **Do a dry run once.** The sample data has real limits: for example, a pond can only be stocked once it's Prepared. A dry run shows you where the screens differ from this script. If you're unsure about a step, try it in the dry run first, rebuild the sample data, then record.
5. **Optional:** open Overview and leave it on screen as the opening shot.

---

## Scene 0: Opening (Overview) · about 30 s

**Where:** sidebar → **Overview**.

**Say:**
> "This is the Farm Production Management System for a shrimp farm. I'll follow the farm's work in order: preparing a pond, receiving fry from the hatchery, receiving feed from a supplier, feeding, harvesting, and delivering to a customer. Each step uses what the step before it recorded. At the end, one report shows the whole chain."
>
> "A crop takes about 100 days, so I'll start a new crop in pond EP-06 and finish with pond EP-01, which is ready to harvest."

Point at the Overview's pond list and alerts. That's where a farmer starts the day.

---

## Scene 1: Pond preparation (EP-06) · about 2 min

**Where:** sidebar → **Farm administration** → **Ponds** → open **EP-06** → **Preparation** tab.

**Show first:** EP-06's status is **Under preparation**, and the entries already recorded (liming, filling) are listed.

**Do:**
1. Click **Add an entry**.
2. **What kind of entry:** choose the kind for applying something (the time field then reads "Applied at").
3. **Applied at:** today, e.g. 07:30.
4. **Pond stock used:** choose a lot of **Agricultural lime (CaCO₃)** or **Dolomite lime**. Quantity **50** (kg).
5. **Note:** `Lime broadcast on the dry bottom, then tilled`.
6. Click **Add entry**.
7. Click **Mark prepared**.

**Say:**
> "Preparation is recorded as entries. This one used 50 kg of lime from a stock lot, so the lime leaves inventory now, and its cost will go to the batch stocked in this pond."
>
> "When the pond is ready, I mark it prepared. The status changes to Prepared, and only a Prepared pond can be stocked."

**Data link to point out:** the lot you chose came from Inventory, and the badge now says **Prepared · ready to stock**.

---

## Scene 2: Fry from the hatchery (receive the delivery) · about 2 min

**Where:** sidebar → **Cycles** → **Fry deliveries** tab.

**Show first:** today's delivery from **Sto. Niño Aquaculture Corporation (SNA)**, ordered for EP-06 (96,000 PL ordered).

**Do:**
1. Open the delivery, then click **Receive fry**.
2. Fill in the arrival:
   - **Arrived:** today, e.g. 06:00.
   - **PL counted (pcs):** `95,500`. This is a little under the 96,000 ordered, which is realistic.
   - **PL age (days):** `12`.
   - **Shrimp Fry Source Certificate no.:** e.g. `SFSC-2026-1210`.
3. Click **Save arrival**.

**Say:**
> "The hatchery is set up once under Hatcheries, with its accreditation number. This delivery was ordered for EP-06. On arrival we count the fry and record the hatchery's fry certificate number. The certificate is what lets us trace these shrimp back to the hatchery later."

**Data link:** the delivery is now **Received** and waiting to be stocked. One delivery starts one production cycle.

---

## Scene 3: Stock the pond (cycle and batch begin) · about 2 min

**Where:** on the same delivery, click **Stock a batch from this delivery**. Or go to **Cycles** → **Batches** → **Stock a batch**.

The wizard has 5 steps: **Fry delivery → Ponds → Pond details → Culture plan → Review**.

**Do:**
1. **Fry delivery:** this delivery is already chosen (another delivery, for EP-05, is also waiting; leave it). Click **Next: ponds**.
2. **Ponds:** tick **EP-06** and give it all **95,500** PL. Click **Next: pond details**.
3. **Pond details:**
   - **Stocking date and time:** today, 08:00.
   - **Assigned technician(s):** choose one.
   - **Acclimation (minutes):** `45`.
   - **Initial survival estimate (%):** `90`.
   - If water readings are asked for (they're required at stocking), enter values in range, e.g. pH 7.8, salinity 20, temperature 28.
   - Click **Next: culture plan**.
4. **Culture plan:** **Target harvest ABW (g):** `20`. **Maximum days of culture (DOC):** `110`. Click **Next: review**.
5. Check the review, then save. Use the final button, e.g. **Finish stocking**.

**Say:**
> "Stocking links three things: the pond we prepared, the fry we received, and a new batch. The batch now carries the fry count, the hatchery, the preparation and its cost, and a culture plan. Everything recorded in this pond from now on belongs to this batch."

**Data link:** open the new batch (**Cycles** → **Batches** → EP-06). It shows the delivery, the hatchery and the preparation.

---

## Scene 4: Supplies from a supplier (feed receipt) · about 1.5 min

**Where:** sidebar → **Resource management** → **Inventory** → **Items**. Then click **Record stock receipt**.

**Do:**
1. **Receipt number:** `SI-20451` (the supplier's invoice or delivery receipt number).
2. **Date received:** today.
3. **Supplier:** `Agri supply, Bula`.
4. **Item:** a feed, e.g. **Starter**.
5. **Quantity:** `20` sacks. The form shows the kg.
6. **Amount (₱):** e.g. `28,000`. The unit cost is worked out from this.
7. **Expiry date:** e.g. 6 months from today.
8. Click **Save receipt**.

**Say:**
> "Supplies come in through a stock receipt. Each receipt becomes a lot, with its own expiry date and cost per kg. When we feed or treat a pond, we choose the lot. So we always know which delivery the feed came from and what it cost."

**Data link:** open the item. The new lot is there, and the stock on hand has gone up.

---

## Scene 5: Feeding (distribution of feeds) · about 2 min

**Where:** sidebar → **Records** → **Feeding sheet** (today's date).

**Do:**
1. Find **EP-06** on the sheet, and the current feeding session.
2. Set it to **Fed**, and choose the time fed.
3. **Feed:** choose the **Starter** receipt from Scene 4, and enter the kg (e.g. `2.5`).
4. **Feeding tray check:** e.g. `10` (% left).
5. Optional: show **Another feed** or **Not fed** with a reason, to show that skipped feeds are recorded too.
6. Click **Save 1 feeding**, then confirm.

**Say:**
> "Feeds are recorded per pond and per session, from a specific feed lot. Saving takes the feed out of that lot's stock and adds its cost to the batch. The tray check helps adjust tomorrow's ration. If the network drops at the pond, the entries are kept on the tablet and sent later."

**Data link:** go to **Inventory** → **Usage**, or open the Starter lot. Show that the feed just used came out of the receipt from Scene 4.

---

## Scene 6: Harvesting (EP-01) · about 2.5 min

**Say first:**
> "Now to the end of a crop. Pond EP-01 was stocked about 70 days ago and has been fed and recorded the same way. It's ready to harvest."

**Where:** sidebar → **Harvests** → **Record harvest**. Or open the EP-01 batch and click **Record harvest**.

**Do:**
1. **Batch:** EP-01. **Harvest type:** **Partial**. Partial keeps the batch open; Final would close it.
2. **Customer:** **Calumpang Shrimp Processing Corp. (sample)**.
3. **Harvest date and time:** today, e.g. 05:00.
4. **Weight:** **Container by container**.
   - **Container:** **Crate 20 kg**.
   - **Number of containers:** `25`. One row per crate appears.
   - Change two or three crates, e.g. `19.6`, `20.3`, and the last one `12.4`.
   - **Point at the live totals:** total kg, containers, average per container. They update as you type.
5. **Size:** **Sample weight (kg)** `5`, **Pieces in the sample** `414`. The ABW (12.08 g) is worked out, and **Estimated pieces** appears in the totals.
6. Click **Save harvest**. Read the review, then confirm.

**Say:**
> "We weigh crate by crate, as on the paper tally. The totals and the size sample give the kg, the average weight and the number of pieces. On saving, the harvest gets a lot code. The lot code is printed on the tally sheet and links every crate back to this pond and batch."

**Then:** on the harvest page, click **Tally sheet** to show the printable tally ("Container no." and "Weight (kg)" in pairs, as on the farm's paper sheet).

---

## Scene 7: Delivery to the customer (dispatch receipt) · about 2 min

**Where:** on the harvest page just saved, in the **Sales** panel, click **Add sale**.

**Do:**
1. **Customer:** Calumpang Shrimp Processing Corp. **Sale date:** today.
2. **Harvest:** this harvest is already chosen. **Kg sold:** e.g. `400`. Leave some kg unsold, to show the follow-up.
3. **Price terms:** the processor's base-grams pricing (base price per kg plus ₱ per gram above). Or a fixed **Price per kg (₱)**, e.g. `385`.
4. **Containers for this customer:** type `1-20`. The kg from those containers is checked against the kg sold.
5. **Boxes:** choose **Box 10 kg – Calumpang Processing**, then click **Pack the kg sold**. Full boxes plus one part-full box are filled in, and the check shows the boxes hold the kg sold.
6. **Payment:** e.g. **Payment status** Paid, or a part payment with a due date.
7. Click **Review sale**, check it, then click **Save sale**.
8. Saving brings you back to the harvest page. In its **Sales** panel, click the sale (its DR number is under the date) to open the dispatch receipt, then click **Print**. Show the DR number, the customer, pond and ABW, the box tally, and the totals with the agreed base price. Then click **Customer's tally sheet**: the customer's copy tallies the boxes, numbered 1, 2, 3… with each box's kg.

**Say:**
> "The sale takes its kg from the harvest, so we can't sell more than was harvested. The containers and boxes go on the dispatch receipt, and the receipt gets its own number. The kg not sold stays on the harvest as a balance with a follow-up date."

**Data link:** go back to the harvest. It now shows the kg sold and the kg still available.

---

## Scene 8: How the data connects (traceability) · about 2 min

**This is the scene that shows the flow. Take your time.**

**Where:** sidebar → **Reports** → **Traceability**. Type the lot code from Scene 6, or the DR number from Scene 7, and search. Then open **Full trace report**.

**Walk down the report and name each link:**
1. **Customer and dispatch receipt.** Who received the shrimp, and how much.
2. **Harvest and lot code.** When, how much, the size.
3. **Pond and batch.** EP-01, its stocking date and days of culture.
4. **Fry.** The hatchery, its accreditation, the delivery and the fry certificate number.
5. **Pond preparation.** What was applied before stocking.
6. **Feeds and treatments.** Which feed lots were used, from which supplier receipts. Any treatment, with its withdrawal period checked against the harvest date.

**Say:**
> "From one lot code, or one receipt number, the system traces back through the harvest, the pond, the feed lots and their suppliers, the preparation, and the hatchery's fry. Nothing here was typed twice: each step was recorded once, where the work happened, and the next step reused it."

**Optional, about 30 s:** **Reports** → **Cycle report** or **Finance** for the batch. The costs (preparation stock, fry, feed) sit against the sales, giving the crop's margin.

---

## Closing · about 20 s

**Say:**
> "To recap: the pond is prepared and its supplies are drawn from inventory. The fry are received from an accredited hatchery and stocked into a batch. Feed comes from supplier receipts and is fed from specific lots. The harvest is weighed crate by crate and gets a lot code. The sale delivers it to the customer with a dispatch receipt. Each record links to the next, so the farm can trace any delivery back to the pond and see the cost and return of every crop."

---

## One-page flow (for a slide or the video description)

```
Inventory receipt (supplier) ──► stock lot ──┬──► Pond preparation (lime, etc.) ──► Pond: Prepared
                                             └──► Feeding sheet (feed lots) ──────┐
Hatchery ──► Fry delivery (received, SFSC) ──► Stock a batch (cycle + batch) ◄────┘
                                                      │
                                                      ▼
                                   Harvest (crate tally, ABW, lot code)
                                                      │
                                                      ▼
                         Sale / dispatch receipt (customer, containers, boxes, payment)
                                                      │
                                                      ▼
                 Traceability report: lot code or DR number → every link above
```

## If something differs on screen
- **A button isn't there:** the step before it isn't done. For example, **Mark prepared** needs at least one preparation entry. **Stock a batch** needs a Prepared pond and a received delivery.
- **The app refuses a value:** read the message. It says what to change, such as a time later than now or kg more than harvested.
- **You made a mistake while recording:** keep going and use **Correct** or edit the record. Showing a correction is also a good demonstration.
