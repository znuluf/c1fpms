# Needs attention: what each item means and how to clear it

Needs attention is the farm's to-do list. It lives in the **bell** at the top right of every page: tap the bell and a panel opens on the right with **Needs attention** first and **Messages** under it. The Overview's figures *Water-quality alerts*, *Ready to harvest* and *Documents / stock flags* open the same panel.

Every item has the same parts:

- **What**: the line in bold.
- **Where**: the pond, harvest, Inventory or Documents, as a link.
- **When**: when it was tested, sampled, received or is due.
- **Buttons**: the main one does the next step; the second one, when shown, is the other way to deal with it.

An item leaves the list by itself once the farm's records show it is dealt with. There is no "dismiss" button: the list shows only what is still true.

Items are in four groups:

| Group | What is in it | Who sees it |
|---|---|---|
| **Act today** | Water-quality alerts, ponds ready to harvest, high mortality | Everyone with the Overview |
| **Catch up on entry** | Ponds with missing daily records | Everyone with the Overview |
| **Check entries** | Saved entries with a number that looks like a mistake | Logs and feedings: anyone with Logbooks. Harvests and sales: anyone with those pages |
| **Admin and supply** | Stock, unsold shrimp, overdue fry orders, fry not fully stocked, documents | Stock and unsold shrimp: everyone. Overdue fry orders: anyone with fry deliveries. Finishing stocking and documents: the Owner (marked **Owner**) |

The group that has something to act on today opens by itself. A closed group shows its first item and how many more there are.

**The bell's number** is how many items are in *Act today*. When nothing is in Act today, it shows the number of unread messages instead. The two are not added together, because a message usually repeats an item already in the list.

---

## Act today

### 1. A water-quality reading is out of range

**When it appears.** A water-quality entry (or a pre-stocking one) has a reading outside the farm's range in Farm Standards, for example *Dissolved oxygen 3.1 mg/L, below 4*. Readings from the same pond on the same day are one item.

**What to do.** There are two steps:

1. **Record action** opens the log entry at its *Action taken* box. Write what was done (for example *Turned on aerators 2 and 3*) and save. The item stays, now reading **Action taken**.
2. **Record new reading** opens a new water-quality entry for that pond. Test again and enter it.

The two buttons swap places after step 1: an alert with its action recorded leads with **Record new reading**, and **Open log** moves to second.

**When it clears.** When a later reading of the same parameter in that pond is back in range. Recording the action alone does not clear it, because the water is not confirmed fixed yet.

**Without permission to record.** People who can only view see **Open log**.

### 2. A pond is ready to harvest

**When it appears.** A stocked batch has a growth sample from the last 7 days whose ABW (average body weight) is at or above the batch's target harvest ABW. If a treatment's withdrawal period has not ended, the item says when it ends.

**What to do.**

- **Open batch** shows its figures, growth and upcoming harvest date.
- **Record harvest** opens the harvest form for that batch, for people who can record harvests. Harvesting before the withdrawal date is allowed, but the harvest is saved with a warning not to sell the shrimp for food before then.

**When it clears.** When the batch's **Final** harvest is recorded (the batch is no longer stocked), or 7 days after the sample, whichever comes first. A **Partial** harvest does not clear it: shrimp are still in the pond and still at target.

### 3. High mortality

**When it appears.** One mortality entry recorded more than 1% of the pond's estimated population, in the last 7 days.

**What to do.** The second button follows the cause recorded on the entry:

- **Open log** shows the entry: the count, the cause and the symptoms.
- **Record water quality**, when the cause is water quality or another cause: a new water-quality entry for the pond. Sudden deaths in numbers most often come from the water (low dissolved oxygen at dawn, high ammonia), so testing it is the first check.
- **Record treatment**, when the cause is a disease: a new chemical or supplement application for the pond, to record the treatment given (its withdrawal period then counts toward the safe harvest date).

**When it clears.** After 7 days. It reminds; it does not wait for an answer.

---

## Catch up on entry

### 4. A pond has days with missing entries

**When it appears.** A stocked pond, in the last 7 days before today, has a day with a scheduled feeding not entered, or (when the farm tests water daily) no water-quality reading. *Not fed* counts as entered. Today never counts, because the day is not over.

**What to do.**

- **Open daily record** opens the pond's Daily record on the first missing day. It lists every feeding and the water quality for that day, each with **Record** beside what is missing.
- **Feeding sheet** opens the feeding sheet on that day, for entering several ponds' feedings at once. It records feedings only, not water quality.

**When it clears.** When every scheduled feeding of each listed day has an entry (Fed or Not fed) and, if required, a water-quality reading. A day also drops off when it is more than 7 days old; Daily log status (Overview › Daily log status) shows up to 31 days.

**Without permission to record.** **See daily status** opens Daily log status.

---

## Check entries

### 4a. An entry has a number to check

**When it appears.** Saving an entry found something unusual that may be a typing mistake:

| Entry | Check |
|---|---|
| Growth sample | ABW more than the farm's limit below the previous sample, or survival estimate higher than before |
| Mortality | More dead than the shrimp estimated to be left |
| Feeding | More than the farm's multiple of the batch's average feeding over the last 7 days |
| Harvest | Dead at harvest more than the pieces harvested |
| Sale | The customer's weight differs from the farm's, a price differs from the pricing scheme or is ₱0, crate weights do not match the kg sold |

**What to do.** **Check entry** opens the entry, where a **Check this entry** box gives three answers:

- **Correct it**: goes to the entry's form. Fix the number and save; the check runs again and clears if the number is now usual.
- **It's right**: the number is real. Say why (for example *Recounted after the storm: 1,200 dead*) and Confirm. Only the person who saved it or the Owner can do this.
- **Void it**: the entry should not exist (wrong pond, entered twice). Give the reason, as with any void.

**When it clears.** When the entry is corrected, confirmed or voided. The answer stays on the entry under *Checks on this entry*, with who answered and when.

**Without permission to edit.** The box shows the check and says who can answer it.

---

## Admin and supply

### 5. Stock needs a look

All stock items are **one line** in the list, because the farm buys per cycle and several low lots are one task. With one item, the line names it. With several, it names the first three and what each needs.

| Kind | What it means | What to do | When it clears |
|---|---|---|---|
| **Low stock** | The item is at or below its reorder level | Record a stock receipt when it comes in | When stock is above the reorder level |
| **Below zero** | More was used than received (a receipt not recorded, or a usage typed wrong) | Record the missing receipt, or correct the usage | When the receipt's stock is zero or more |
| **Count again** | A receipt was flagged for a recount | Count it and record an adjustment, or clear the flag if the record is right | When the flag is cleared |

**Open inventory** goes to the stock list. Low and below-zero items carry a **Low** or **Negative** badge; the *To reconcile* figure at the top counts receipts flagged for a recount, and each receipt's page has the adjustment and the flag.

### 6. Shrimp not yet sold or accounted for

**When it appears.** A harvest still has kilograms neither sold nor recorded as not sold, after its follow-up day. The follow-up day is set on the harvest, or by default comes from Farm settings (*days after harvest*).

**What to do.** **Open harvest** opens it. Then either:

- **Add sale** when the shrimp were sold, or
- under *Record what was not sold*, enter the kilograms and the outcome (staff or home use, given away, spoiled, or another reason).

**When it clears.** When every kilogram of the harvest is sold or recorded as not sold, or when the batch is closed. Nothing is marked sold for you; it only reminds.

### 7. A fry order is overdue

**When it appears.** A fry order (Ordered, not yet received) has passed its expected delivery date. Orders still to come show on the Overview under **Fry expected**, soonest first, with the hatchery, the PL ordered and the ponds planned for them.

**What to do.** **Open order** opens the delivery. Then, depending on what happened:

- the fry came but were not entered: **Receive fry** (with the count, and the packing time so the time on the road is known);
- the fry came and failed the gate check: **Reject fry**, with the reason;
- the hatchery is late: change the **Expected** date;
- the order fell through: **Cancel order**, with the reason.

**When it clears.** When the order is received, rejected or cancelled, or its expected date is moved to today or later.

### 8. Fry delivery not fully stocked (Owner)

**When it appears.** Fry were received and some stocked, but the delivery still has PL (post-larvae) left and **Finish stocking** was not done.

**What to do.** **Finish stocking** opens the delivery. Stock the remaining PL into ponds, or record what was not stocked (dead on arrival, count difference), then press **Finish stocking**.

**When it clears.** When stocking is finished for that delivery.

### 9. A required document has no current record (Owner)

**When it appears.** A document type marked *The farm must keep this document* (Farm › Settings › Document types) has no current record, for example *No active record for Environmental Compliance Certificate*.

**What to do.** **Add document** opens the Documents page with the Add form open and that document type already chosen. Enter the reference number and dates, and attach a photo or PDF if you have one.

**When it clears.** When a current record of that type exists. To stop asking for a document the farm does not need, untick *The farm must keep this document* on its type.

### 10. A document is expiring or expired (Owner)

**When it appears.** A document's expiry date is within the reminder period (Farm settings, *Document expiry reminder*) or has passed.

**What to do.** **Renew document** opens the Documents page with the Renew form open for that document. Enter the new paper's details. Saving archives the old record.

**When it clears.** When the renewal is saved: the old record is archived and the new one is current.

---

## Messages

Under Needs attention, **Messages** lists the farm's notifications: documents expiring or expired, water-quality readings out of range, low or negative stock, and high mortality. They are a log of what happened, newest first. Unread ones have a blue edge and bold text. **Mark all as read** clears the blue marks.

Reading or clearing a message does not clear the item in Needs attention. Only the step in the farm's records does.

---

## What was changed in this review (DEC-183)

The review found these conflicts and fixed them:

1. **Missing entries opened the wrong page.** A missing day can be a water-quality reading, but the button opened the feeding sheet, which cannot record water quality. It now opens the pond's Daily record on that day; the feeding sheet is the second button.
2. **A water-quality alert with its action recorded offered "Review alert"**, which only reopened the log, although what closes it is a new reading. It now leads with **Record new reading**.
3. **"Count again" stock showed as "Low stock".** Each kind is now named as itself, with what to do.
4. **The bell counted an alert twice:** once as an item and once as its unread message. It now shows the Act today count, or the unread messages when Act today is empty.
5. **Add document and Renew document opened the Documents page only.** They now open the Add form (with the document type chosen) or the Renew form for that document.
6. **Ready to harvest** gained **Record harvest**, and **High mortality** gained **Record water quality**, so the next step is one tap away.
