# Reports: what each one shows and how it is worked out

This document explains every report in FPMS (Reports page, Farm Owner only): where its figures come from and how each
figure is calculated. All figures are worked out from the farm's own records when the report is opened; no report stores
results of its own, so a correction to a record shows in every report straight away.

Decisions referred to: DEC-14 (farm time and days of culture), DEC-53 (population and survival), DEC-61 (feeding
schedule), DEC-72 and DEC-84 (trace reports), DEC-154 and DEC-199 (the report tabs), DEC-167 (Finance), DEC-191
(pieces from a harvest), DEC-195 to DEC-198 (water tests, tray checks, culture plans), DEC-200 (Cycle report and Compare
cycles). Source code is named so each figure can be checked.

## Contents

1. [Common rules](#1-common-rules)
2. [Batch figures used everywhere](#2-batch-figures-used-everywhere)
3. [Cycle report](#3-cycle-report)
4. [Compare cycles](#4-compare-cycles)
5. [Finance](#5-finance)
6. [Traceability](#6-traceability)
7. [Full cycle report and CSV exports](#7-full-cycle-report-and-csv-exports)
8. [What the reports do not include](#8-what-the-reports-do-not-include)

---

## 1. Common rules

| Rule | Meaning |
|---|---|
| Farm time | Days are counted in the farm's time zone (Asia/Manila by default), not UTC. A reading at 11 PM belongs to that farm day. |
| Day of culture (DOC) | Days since the stocking day. The stocking day is DOC 0 (DEC-14). |
| Week of culture | Week 1 is DOC 0 to 6, week 2 is DOC 7 to 13, and so on. |
| Voided records | A voided feeding, log, harvest or sale is left out of every figure. |
| Running cycle | A cycle not yet closed is marked **Provisional** (Finance) or **In culture** (Compare cycles). Its figures are "to date" and change until it closes. |
| Weights | Stored in kg. Harvest totals are shown in the farm's unit (kg or tonnes, DEC-195); container and sale weights stay in kg. |
| Money | Philippine pesos, rounded to centavos at the last step. |
| Median | The middle value of a sorted list (the average of the two middle values for an even count). Used for "farm usual" values so one unusual cycle does not pull the comparison. |

## 2. Batch figures used everywhere

These are the figures shown on the batch page, and the Cycle report and Compare cycles build on them
(`Capstone.Core/Production/BatchIndicators.cs`, `IndicatorCalculator`).

| Figure | How it is worked out |
|---|---|
| Stocking density | PL stocked ÷ pond area (m²) at stocking. |
| ABW (average body weight) | From a growth sample: total sample weight (g) ÷ pieces counted. A harvest's ABW comes from its harvest sample the same way. |
| Harvested pieces | A harvest's counted pieces when entered; otherwise round(harvest kg × 1,000 ÷ harvest ABW) (DEC-191). |
| Estimated population | With a survival estimate (latest growth sample with one, else the initial estimate at stocking): PL stocked × estimate % − dead logged after the estimate − pieces harvested after it. Without one: PL stocked − all dead logged − all pieces harvested (DEC-53). Never below 0. |
| Estimated biomass | Estimated population × ABW ÷ 1,000 (kg). |
| FCR to date | Feed fed (kg) ÷ (estimated biomass + kg harvested so far). Used while the shrimp are still in the pond. |
| Final FCR | Feed fed (kg) ÷ total kg harvested. Used once the pond has been emptied. |
| Estimated survival | (Estimated population + pieces harvested) ÷ PL stocked × 100. Used while the batch is in culture. |
| Survival rate | Pieces harvested ÷ PL stocked × 100. Used once the pond has been emptied. |
| Feed fed | Sum of the kg drawn from feed stock by the batch's feeding sessions. |

When a batch is **closed**, its final figures (final ABW, final FCR, survival rate, total harvest kg, total feed kg,
culture days) are saved with the batch at Close Batch, and reports read those saved values.

Which figures a report uses for each batch:

| Batch status | ABW | Survival | FCR |
|---|---|---|---|
| Closed | Saved final ABW | Saved survival rate | Saved final FCR |
| Harvested (pond emptied, waiting for Close Batch) | Final harvest ABW | Survival rate | Final FCR |
| Stocked (in culture) | Latest ABW (sample or harvest) | Estimated survival | FCR to date |

A partial harvest's survival rate and final FCR count only the shrimp already taken out, so they are not used for a
batch still in culture.

## 3. Cycle report

**Where:** Reports › Cycle report. Choose a cycle. Source: `CycleAnalyticsAppService.GetCycleAnalytics`, with
`ReportAppService.GetCyclePerformance` and `GetCycleCompliance`.

### 3.1 Cycle summary

| Figure | How it is worked out |
|---|---|
| Days of culture | The longest culture period among the cycle's ponds. |
| Harvested | Sum of all the cycle's harvests (kg); kg/m² = harvested kg ÷ total pond area at stocking. |
| Survival | Each pond's survival (see section 2), weighted by its PL stocked: Σ(survival × PL) ÷ Σ PL. |
| FCR | Finished cycle: total feed ÷ total harvest kg. Cycle in culture: each pond's FCR to date, weighted by its feed. |
| Final ABW | Each pond's ABW weighted by its harvested kg. |
| Margin over input costs | From Finance (section 5) for this cycle; "% of sales" = margin ÷ sales × 100. |
| Farm usual | The **median** of the same figure over all the farm's earlier **closed** pond batches outside this cycle that have a harvest. The note under the figures says how many batches it is based on. |
| Better / Worse than the usual | Shown when the difference is more than 2% of the usual value. Higher is better for survival, ABW and kg/m²; lower is better for FCR. Always written in words with an arrow, never by colour alone. |

### 3.2 Ponds compared

One row per pond batch with density, final ABW, survival, FCR, harvest kg/m², feed used and margin (from Finance).
"Best FCR", "Best survival", "Highest FCR" and "Lowest survival" mark the pond with the lowest or highest value among the
cycle's ponds (shown only when the cycle has two or more ponds with both figures).

### 3.3 Growth and feed

| Chart | How it is worked out |
|---|---|
| ABW by day of culture | One line per pond, from its growth samples and harvest samples by DOC. Values between samples are read along a straight line between the two samples; there is no line before the first or after the last. **Farm usual** is the median ABW of the earlier closed batches at every 10th DOC, read the same way, shown when at least a third of those batches have samples on both sides of that day. |
| Feed per day, by week | For each week of culture: kg fed in that week ÷ days of that week with records (7, or fewer for the last week). The cycle line adds up its ponds. |
| Tray leftover, by week | For each fed feeding with a tray check: the average % left over the trays checked. For each week: the average over the checked feedings, weighted by how many each pond checked. A dashed line marks 10%. Feedings without a tray check are left out; the summary under the chart says how many feedings had one. |

Each chart has "Show as table" with the same figures, and a one-sentence summary under it.

### 3.4 Water

| Figure | How it is worked out |
|---|---|
| % within range | Readings within the farm's range for that parameter ÷ all readings of it in the cycle × 100. Each reading's in-range flag is decided when it is saved, against the farm's range at that time (Farm standards). |
| Low / high | Readings below / above the range. "Mostly at dawn" when at least 80% of the low readings were taken before noon. "Most in" names the pond with the most readings out of range. |
| Morning against afternoon (DO and pH) | Per pond and day: the average of readings before 12:00 (AM) and from 12:00 (PM). The AM and PM figures are the averages over all such days; the **swing** is the average of each day's PM − AM over days with both. A pH swing over 0.5 a day is flagged, as it can point to an algae bloom. |

### 3.5 Health and losses

| Figure | How it is worked out |
|---|---|
| Dead counted, by cause | Sum of the counts in the cycle's mortality logs, grouped by cause (disease, water quality, other). The share is the cause's count ÷ all counted dead. These are the dead **seen and logged**, not all losses: survival (section 2) covers the rest. |
| High mortality events | Mortality logs marked high mortality, with pond, cause and date. |
| Treatments | Pond applications that are treatments, with the date from which the pond is safe to harvest: (end date, else the application date) + withdrawal days. |

### 3.6 Record keeping

Measured against each pond's **culture plan** (DEC-198) for every day from stocking to the last day records were
expected: the final harvest day, the failure date, or today. Source: `DailyLogStatusService`.

| Column | How it is worked out |
|---|---|
| Feedings logged | Feedings entered (fed or Not fed) ÷ feedings expected. Expected = the plan's feedings per day for each day, plus any extra feeding that was entered. |
| Days with water tests complete | Days with every scheduled water test done ÷ days with a water test due (or tested anyway). A test due "N times a week" is due when the days left in its DOC week are no more than the tests still needed (DEC-196). |
| Tray checks done | Fed feedings with a tray check ÷ (those + fed feedings missing a check on days the plan required one, DEC-197). "Not required" when the plan never asked for tray checks. |
| Days with a gap | Days with any of the above missing. |

Below 90% is shown in gold with the figure.

### 3.7 Harvest and sales

| Column | How it is worked out |
|---|---|
| Harvested | Sum of the pond's harvests (kg), with the number of harvests. |
| Sold | Sum of sale line kg from those harvests. |
| Not sold | Sum of the kg recorded as not sold (staff or home use, given away, spoiled or lost, other). |
| Unaccounted | Harvested − sold − not sold, when above 0. Flagged in gold: shrimp still to sell or to record. |
| Average price | Sales amount ÷ kg paid for. Kg paid for is the buyer's accepted kg when entered, else the kg sold. |
| Customers | The customers of those sales (named when two or fewer). |

### 3.8 Finance for this cycle

The same figures as Finance (section 5) for this cycle: input costs split into feed, fry, pond preparation and other
stock during culture (with each share), sales, margin over input costs, average price against input cost per kg, and unpaid.

### 3.9 Compliance record

Counts of water-quality exceptions, mortality events and treatments. The full list prints with the full cycle report
(section 7).

## 4. Compare cycles

**Where:** Reports › Compare cycles. Source: `CycleAnalyticsAppService.GetCycleComparison`.

One row per cycle, oldest first.

| Column | How it is worked out |
|---|---|
| Days | The longest culture period among the cycle's ponds (to date for a cycle in culture). |
| Density | Total PL stocked ÷ total pond area (PL/m²). |
| Harvested, kg/m² | As in the Cycle report (section 3.1); "so far" for a cycle in culture. |
| Survival, FCR, Final ABW | As in the Cycle report: weighted by PL stocked, feed and harvested kg. A cycle in culture shows its figures to date (estimated survival, FCR to date, latest ABW). |
| Margin | From Finance, with % of sales. Shown only for a finished cycle ("When it closes" otherwise), because a running cycle carries all its costs but only part of its sales. |
| Price vs input cost per kg | Average selling price per kg against input cost ÷ kg harvested. Finished cycles only, for the same reason. |
| Median of finished cycles | The median of each column over the finished (closed) cycles. |
| Best / worst marks | Among the finished cycles, when there are at least three: best FCR, best margin %, highest FCR, lowest survival. |

| Chart | How it is worked out |
|---|---|
| Growth by day of culture | Per cycle: the average ABW of its ponds at every 10th DOC, read along each pond's samples (section 3.3). A cycle in culture is dashed. |
| FCR and survival, finished cycles | FCR as bars, survival as a line. |
| Average price and input cost per kg, finished cycles | Two bars per cycle. The gap between them is the margin on each kg, before farm expenses (section 8). |

## 5. Finance

**Where:** Reports › Finance. Source: `ReportAppService.GetCycleFinance` (cycles) and `GetSalesByBuyer` (sales by
customer).

### 5.1 Cycles

| Figure | How it is worked out |
|---|---|
| Sales revenue | Sum of sale line amounts from the cycle's harvests. A line's amount = (buyer accepted kg, else kg) × price per kg. |
| Fry cost | The amount on the hatchery's receipt for the fry delivery, as typed from the receipt (DEC-202), shared between the cycle's ponds by PL stocked. |
| Feed cost | Kg drawn from feed stock by the batch's feedings × each lot's unit cost. |
| Pond preparation cost | Pond stock applied while preparing the pond the batch was stocked from (lime, chlorine, fertilizer, probiotic), less any reversed by a correction, × each lot's unit cost (DEC-201). Charged to the batch when it is stocked. |
| Other stock cost | Pond stock (probiotics, treatments and the like) drawn by the batch's pond applications during culture × each lot's unit cost. |
| Input costs | Fry + feed + pond preparation + other stock. |
| Margin over input costs | Sales revenue − input costs. **Not profit** (section 8). |
| % of sales | Margin ÷ sales revenue × 100. |
| Cost per kg | Input costs ÷ kg harvested. |
| Collected | Payments received, shared over each sale's lines in proportion to their amounts. |
| Unpaid | Revenue − collected, per batch and cycle. |
| Unpaid by customer | For each customer: sales not fully paid, the amount still owed, and how many are overdue (past their due date and not paid). |
| Provisional | A cycle not yet closed: its figures change as harvests, sales and stock use are recorded. |
| Preparation not in any cycle | Shown under the cycles when above 0: pond stock applied in preparations no pond was stocked from yet (it joins that batch at stocking), and in abandoned preparations (it stays out of every cycle). |

### 5.2 Sales by customer

For a date range of up to 24 months and one or all customers: sales, kg, amount, paid and balance per customer, then
each sale. Day boundaries are farm days.

## 6. Traceability

**Where:** Reports › Traceability. Source: `TraceAppService` (`Search`, `GetLotTrace`, `GetRecall`). Follows the
one-step-back, one-step-forward rule of PNS/BAFS 338:2022.

### 6.1 Search

One box finds, in this order: harvest lot codes, dispatch receipts (each lot on the dispatch), feed and treatment lot
numbers, fry deliveries (hatchery receipt, SFSC or PL health certificate number) and ponds or batches. Up to 25 matches.
A lot code is tidied before the search (spaces, dots and dashes between the parts are all accepted). One match opens
straight away.

### 6.2 A lot's trace

| Part | What it contains |
|---|---|
| Fry source | Hatchery, delivery, SFSC and PL health certificate numbers. |
| Pond batch | Pond, batch, cycle, stocking date and PL stocked. |
| Pond preparation | Pond stock applied while preparing the pond, before stocking: date, days before stocking, product, lot, supplier, the item's type from the farm's presets, and quantity (DEC-201, DEC-205). Always before any harvest, so a lot's trace shows all of it. |
| Feed and treatments up to the harvest | Feed fed **up to the harvest day** (feedings are numbered and often untimed, so the harvest day's feedings are kept), and treatments applied **up to the harvest time**. |
| Harvest and where it went | The harvest, each sale (dispatch receipt, customer, kg, amount) and each not-sold entry. |
| Kg balance | Harvested = sold + not sold + unaccounted. |

Completeness check at the top (problems listed first):

| Check | Passes when |
|---|---|
| Shrimp Fry Source Certificate | The fry delivery has an SFSC number. |
| PL health certificate | The fry delivery has a certificate number. |
| Feed lot numbers | Every feed fed to the lot has a lot number. |
| Withdrawal over at harvest | For every treatment: safe-harvest date (end date, else application date, + withdrawal days) is on or before the harvest date. |
| Water in the week before harvest | No water reading out of range in the 7 days up to the harvest. |
| Harvest quality checks | At least one of shell, appendages and necrosis was recorded on the harvest. |
| Dispatch receipt numbers | Every sale of the lot has a dispatch receipt number. |
| Every kg accounted for | Unaccounted kg is 0. |

### 6.3 Recall list

From a feed or treatment lot, or a fry delivery:

| Part | How it is worked out |
|---|---|
| Pond batches that received it | Feed or treatment lot: every batch with a feeding or pond application that drew from the lot, and every batch stocked from a pond prepared with it ("applied in pond preparation"), with the quantity and the first and last day. A use later reversed by a correction is left out. Fry delivery: every batch stocked from it, with the PL stocked. |
| Harvest lots that can contain it | Feed lot: the batch's harvests on or after the start of the first day it was fed. Treatment lot: the batch's harvests at or after the first application; used in preparation, every harvest of the batch. Fry delivery: every harvest of those batches. |
| Customers to contact | Every sale line from those lots: customer, contact person, phone, dispatch receipt, date, lot code and kg. |
| Totals | Kg harvested, dispatched, not sold and unaccounted over those lots. |

The list prints, and exports as CSV through the server's report export, since it holds customer contact details.

## 7. Full cycle report and CSV exports

"Full cycle report" on the Cycle report tab prints the detailed tables of one cycle: production performance per pond
(feed by product, weekly water-quality averages, growth samples, harvests and finance), harvest and survival,
water-quality exceptions and incidents. Each part can be exported as CSV. CSV files are named
`{FarmCode}_{Report}_{Cycle or dates}.csv` and use farm time.

## 8. What the reports do not include

- **Farm expenses.** Electricity, fuel, wages, lease, permits and other farm expenses are not recorded in FPMS, so no
  report shows profit. "Margin over input costs" is sales minus fry, feed, pond preparation and other stock used (DEC-199, DEC-201). Splitting
  shared costs such as one electricity bill across ponds (by pond area × days in culture, later by sub-meter) is listed
  as future work.
- **Forecasts.** Every figure is from records. A running cycle shows figures to date, marked as such.
- **Losses not seen.** Mortality by cause counts the dead that were logged; survival accounts for all losses.
