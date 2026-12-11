# Demo video script: from pond to customer

A recording plan for the Farm Production Management System. It covers pond preparation, fry from the hatchery, supplies from a supplier, feeding, harvesting and delivery to a customer. It then shows how one trace report ties them all together.

For a full walkthrough of every page, including farm setup, standards, users and all the daily records, see `docs/demo-full-walkthrough.md`.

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

**Where:** sidebar → **Resource management** → **Inventory** → **Items**. Then click **Record feed receipt** (pond stocks such as lime go on **Record pond stock receipt**).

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

**Optional (about 40 s): a lot used past what was received.** On **Inventory**, open the **Dolomite lime** lot flagged **Needs reconciliation** (supplier "Agri supply, Bula"; its receipt note says the second delivery of 28 Nov was not entered yet).
1. Its on hand is below zero. The page says more was used than received, and **Mark reconciled** is not offered yet.
2. Click **Adjust stock**. **Quantity change**: the kg you counted minus what it shows. For example, if it shows −20 kg and 30 kg are in the store, type `50`. **Reason** `Counted; second delivery of 28 Nov not entered`. Click **Save adjustment**.
3. The lot is at zero or above, so **Mark reconciled** appears. Click it.

> "If more is used than was received, the system still saves the usage, but flags the lot. The flag clears only after the stock is counted and adjusted, so a shortfall can't just be ticked off."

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
2. **Harvest date and time:** today, e.g. 05:00.
3. **Weight:** **By container**. The tally is the paper tally sheet: one numbered row per crate, with the kg of shrimp in it.
   - Type `20` in row 1 and press Enter: the cursor goes to row 2, and Enter on the last row adds the next one.
   - Type 25 crates: `20` for each, except crate 4 `19.6`, crate 9 `20.3` and the last one (25) `12.4`.
   - **Point at the live totals:** 492.3 kg, 25 containers. They update as you type.
4. **Size:** **Sample weight (kg)** `5`, **Pieces in the sample** `414`. The ABW (12.08 g) is worked out, and **Estimated pieces** appears in the totals.
5. Click **Save harvest**. Read the review, then confirm.

**Say:**
> "We weigh crate by crate, as on the paper tally. The harvest records only what came out of the pond: the kg, the crates and the size. Who buys it is recorded on the sale. On saving, the harvest gets a lot code that links every crate back to this pond and batch."

**Then:** on the harvest page, click **Tally sheet**. This is the farm's copy: pond, ABW, date, lot code, the crates in numbered pairs and the total kilos. No customer and no prices are on it.

---

## Scene 7: Selling to the customer (dispatch receipt) · about 2.5 min

**Say first:**
> "Now the buyer. Even when the buyer was waiting at the pond, the customer is chosen here, on the sale, so the receipt and the customer's tally sheet are made for them."

**Where:** on the harvest page just saved, in the **Sales** panel, click **Add sale**.

**Do:**
1. **Customer:** **Calumpang Shrimp Processing Corp. (sample)**. **Sale date:** today.
2. **Harvest:** this harvest is already chosen. **Kg sold** is already `492.3`, the whole harvest.
3. **Price terms:** choose the processor's base-grams price (the list can be searched by typing once the farm has many prices), or **Custom for this sale** and type **Base (g)** `10`, **₱/kg at base** `250`, **₱ per g above** `10`. Point at the line's price per kg, worked out from the 12.08 g ABW.
4. **How it was handed over:** **In the harvest's containers**. The containers are already `1-25`, because the whole harvest goes to this customer, and **Kg sold** shows "From the containers" (492.3 kg, read-only).
5. **Payment:** no status is chosen yet, so **Review sale** waits. Choose **Partial**, **Amount paid (₱)** `50000`, **Paid by** `Cash`, **Due date** a week from today.
6. Click **Review sale**, check it, then click **Save sale**.
7. Back on the harvest page, in its **Sales** panel, click the sale (its DR number is under the date). The sale's page opens: kg sold, total amount and payment at the top, the **Tally** with each container's harvest kg and customer's kg, the payments, and the details at the side.
8. The customer re-weighed container 25 at their plant and got 12.0 kg. In the **Tally**, type `12` in container 25's **Customer's kg**: "−0.400 kg" shows under it and the total reads 491.900 kg. Click **Save customer's kg**. Kg sold becomes 491.90 kg and the amount follows.
9. Click **Print dispatch receipt**. Show the DR number, customer, pond, ABW, the container tally (container 25 at 12.00), total kilos, price per kilo, total amount, agreed base price and the payment line. Click **Print**, then **Back to Sale**.
10. Click **Print customer's tally**: the customer's copy lists the same containers and kg.

**Say:**
> "The sale takes its kg from the way it was handed over, here the harvest's containers, so the containers and the kg sold always agree. The harvest keeps the farm's weighing; the customer's weighing is on the sale. The 0.4 kg difference stays on the harvest as not yet sold."

**Optional, boxes instead:** in step 4 choose **In boxes**, type **Kg per box** `10` and click **Pack the kg sold**: 49 full boxes and one of 2.3 kg (50 boxes). Change the last box to `2` kg: Kg sold follows (492.0 kg, "From the boxes") and 0.3 kg stays on the harvest. The sale's Tally then lists the 50 boxes.

**Optional, to show a split harvest:** in step 2 type **Kg sold** `400`, then in step 4 change the containers to `1-20`: Kg sold follows the containers (399.9 kg). Save, and the harvest keeps 92.4 kg as a balance for a second sale to another customer.

**Data link:** go back to the harvest (the sale's Harvest link under Details). It shows the kg sold and the kg still unsold, and its **Tally** names the sale each container went to, with the customer's 12.0 kg under container 25.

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
- **Mark reconciled isn't there on a stock lot:** the lot is still below zero. Record **Adjust stock** first.
- **A dropdown has no search field:** it shows one from 8 choices up; a shorter list opens as a plain list. Type in it either way: a letter jumps to the first choice starting with it.
- **The app refuses a value:** read the message. It says what to change, such as a time later than now or kg more than harvested.
- **You made a mistake while recording:** keep going and use **Correct** or edit the record. Showing a correction is also a good demonstration.
