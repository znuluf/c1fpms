# Development accounts

In a Codespace the development database is `FPMS_Dev`, which holds the sample farms below (the default; `SEED_SAMPLE_DATA=0` starts the clean `FPMS` database instead). The `admin` password is your `ADMIN_INITIAL_PASSWORD` secret. Never use these accounts in a shared or production environment; the farm's System Administrator password comes from `SystemAdmin:InitialPassword` there.

| Farm code | Username | Role | Password |
| :---- | :---- | :---- | :---- |
| (blank) | `admin` | System Administrator | your `ADMIN_INITIAL_PASSWORD` secret |

The older `pilot-farm` and `test-farm-b` development farms are gone from the app; they now exist only as a test fixture (`aspnet-core/test/Capstone.Tests/TestData`).

## Codespace sample database (FPMS_Dev)

Started by default with `bash .devcontainer/start-fpms.sh`. It is the capstone defense sample (DEC-218): two farms, all passwords `Fpms@2026`. Built by `SimpleSampleDataBuilder`; fixed random seed, so every reseed gives the same numbers. People and companies are fictional; the hatcheries are from BFAR's list of accredited *P. vannamei* hatcheries.

| Farm code | User | Role |
|---|---|---|
| `usm-aqua` | `emesyu` (Emes Yu) | Farm Owner |
| `usm-aqua` | `rajac` (Reteid Ajac) | Farm Technician; EP-01 and EP-02 (Jun covers EP-01 until two days after the seed), shares EP-03 |
| `usm-aqua` | `alja` (Al Ja) | Farm Technician; shares EP-03, covers EP-01, prepares EP-05 and EP-06 |
| `sarangani-aqualand` | `hilusyam` (Haraf Ilusyam) | Farm Owner |
| `sarangani-aqualand` | `ysuli` (Yam Suli) | Farm Technician |

### Farm 1: USM Aqua GenSan (Brgy. Siguel, General Santos City)
Farming system Intensive; six earthen ponds, stocked inside the PNS/BAFS 197 earthen intensive band (70–90 PL/m²): EP-01 50 × 40 m (2,000 m², 170,000 PL, 85/m²), EP-02 and EP-05 50 × 30 m (1,500 m², 127,500 PL, 85/m²), EP-03, EP-04 and EP-06 40 × 30 m (1,200 m², 96,000 PL, 80/m²). Farm settings: harvest target 18 g, 90 days at most, unsold kg followed up after 7 days, DO and salinity tested every day, Base-10 (₱210 at 10 g, ₱5 per gram above) and Base-12 "Processing plant" (₱300 at 12 g, ₱10 per gram above).

| Cycle / Pond | Ponds | What it shows |
|---|---|---|
| `2025-02-GSH-01`, closed | EP-01 to EP-04, stocked 3 Feb 2025 | Dry-season cycle from Gensan Shrimp Hatchery under its 2022–2025 BFAR accreditation (DEC-209); partial harvests at 18–19 g, total harvests at 20–22 g, closed 30 Apr 2025. |
| `2025-08-SNA-01`, closed | EP-01 to EP-04, stocked 11 Aug 2025 | Wet-season cycle from Sto. Niño Aquaculture under its 2022–2025 accreditation; higher FCR and rain events for Compare cycles (DEC-200), closed 10 Nov 2025. |
| `2026-02-GSH-01`, closed | EP-01 to EP-04, stocked 2 Feb 2026 | Fry from Gensan Shrimp Hatchery: 480,000 on the papers, 489,500 counted (DEC-93), ₱0.36 per PL. Partial harvests at DOC 70 to 73 (~18–19 g) to local customers for cash; total harvests 20 to 27 Apr (DOC 77 to 84, ~20–22 g), mostly to the processor on Base-12 (EP-01 re-weighed at the plant, EP-03 in the processor's tubs). White-feces cluster in EP-04 at DOC 52 to 54. Closed 30 Apr 2026. |
| `[yyyy-MM]-SNA-01`, running (e.g. `2026-09-SNA-01`) | EP-01, EP-02, stocked 85 days before the seed date (DEC-277) | Fry from Sto. Niño Aquaculture: 300,000 on the papers, 301,250 counted, 2,150 dead on arrival and 1,600 discarded. EP-01: partial harvest at DOC 70 (processor part-paid and overdue, viajero unpaid and overdue, cash market sale, voided duplicate sale, staff use), a second partial at DOC 74 (chosen follow-up day, given away), a power cut four days before the seed date (low DO, high-mortality morning, partial Emergency harvest with shrimp left), sampled yesterday above its 18 g target: ready to harvest. EP-02: disease from DOC 59, iodine at DOC 63 (5-day withdrawal), Emergency harvest at DOC 66 (~15 g, no shrimp left; withdrawal warning on lot trace; sold on Base-10 and distress fixed price, spoiled, unsold kg due for follow-up); Post-harvest, waiting for Close Batch. |
| `[yyyy-MM]-RDX-01`, running (e.g. `2026-11-RDX-01`) | EP-03, stocked 35 days before the seed date | Early culture: fry mash and N310–N313, four feeding trays checked from DOC 15 (dated culture-plan change, DEC-198), ABW-drop flag on a cast-net sample (DEC-188), low DO on the last logged day (Open alert), afternoon feeding gap two days ago. SFSC not yet on the delivery. |
| Preparation & maintenance | EP-04, EP-05, EP-06 | EP-04: abandoned May preparation (north dike seepage) and Under maintenance. EP-05: Prepared with agricultural lime and probiotic applied, ready for "Stock a batch" from today's received RDEX delivery (`128,500` PL counted, blank SFSC). EP-06: In preparation (drained, dried and limed). |

Inventory: Uni-President fry mash and Nu Ri N310–N315 lots per cycle in whole sacks, 2-day mixes at each stage change, and occasional extra 5th feedings (DEC-206); N315 is low; an old fry mash lot (`FM-260504`) is expired with stock left; the running crop's dolomite lot (`DL-` and the date received, 17 days after stocking) is negative and flagged for reconciliation. Pond preparation applications (agricultural lime, calcium hypochlorite, probiotic) are charged to stocked batches, with EP-05 and EP-06 holding stock on ponds waiting to be stocked and EP-04 holding stock on an abandoned preparation (DEC-201). Deliveries cover every step: stocked, received at the gate today (unstocked), two waiting orders (due today and in 14 days, for Receive fry, DEC-213), cancelled, and refused at the gate from Glan Coastal Hatchery (BFAR accreditation pending). Documents: GAqP marked to show on printouts (DEC-215), barangay clearance expired six days before the seed date, Mayor's permit expiring 18 days after it.

### Farm 2: Sarangani Aqualand (Brgy. Lun Padidu, Malapatan, Sarangani)
Farming system Semi-intensive (PNS/BAFS 197 band 40 to 60 PL/m²). Two earthen ponds, EP-01 and EP-02, 50 m × 50 m (2,500 m²) with four paddlewheels each, 125,000 PL each (50/m²) from Sto. Niño Aquaculture, feed broadcast to DOC 14 and four trays checked from DOC 15. One price, Base-10; one customer, Sarangani Cold Storage & Marine Corp. (sample). The dates count back from the day the sample is built:

| Cycle | Ponds | Story |
|---|---|---|
| Finished crop, stocked 224 days before the seed | EP-01, EP-02 | Both ponds harvested whole at DOC 86 and 88 (about 21–22 g), sold to the cold storage at Base-10 and paid by bank, one crate shared with the staff; batches and cycle Closed. |
| Running crop, stocked 84 days before the seed | EP-01, EP-02 | Logged to the day before the seed. EP-02 harvested whole at DOC 80 (four days before the seed), sold, paid and Closed. EP-01 at about 21 g, sampled yesterday: ready for the demo's Final harvest, after which the cycle can be closed. |

`docs/demo-walkthrough-sarangani-aqualand.md` adds a second customer and a third pond, EP-03, live.

A database seeded earlier is not updated: recreate it to get these records (see README, "Reseed the sample before the defense").

## Quick sign-in (development only)

The sign-in page shows one-click buttons for the accounts above when the app runs from `ng serve` / `yarn start` (the development environment). The list is in `angular/src/environments/environment.ts` (`devAccounts`); `environment.prod.ts` leaves it empty, so production builds show no buttons and contain no passwords. A button fills the farm code, username and password and signs in. Only the accounts seeded in the database you are running will work, and `admin` in a Codespace uses your `ADMIN_INITIAL_PASSWORD` secret, so its button only works where the password is still `Fpms@2026`.
