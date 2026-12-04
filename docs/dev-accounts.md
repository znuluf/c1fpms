# Development accounts

In a Codespace the development database is `FPMS_Simple`, which holds the sample farm below (the default; `SEED_SAMPLE_DATA=0` starts the clean `FPMS` database instead). The `admin` password is your `ADMIN_INITIAL_PASSWORD` secret. Never use these accounts in a shared or production environment; the farm's System Administrator password comes from `SystemAdmin:InitialPassword` there.

| Farm code | Username | Role | Password |
| :---- | :---- | :---- | :---- |
| (blank) | `admin` | System Administrator | your `ADMIN_INITIAL_PASSWORD` secret |

The older `pilot-farm` and `test-farm-b` development farms are gone from the app; they now exist only as a test fixture (`aspnet-core/test/Capstone.Tests/TestData`).

## Codespace sample database (FPMS_Simple)

Started by default with `bash .devcontainer/start-fpms.sh`. It is the capstone defense sample (DEC-201): two farms, all passwords `Fpms@2026`. Built by `SimpleSampleDataBuilder`; fixed random seed, so every reseed gives the same numbers. People and companies are fictional; the hatcheries are from BFAR's list of accredited P. vannamei hatcheries.

| Farm code | User | Role |
|---|---|---|
| `rkabubba-aqua` | `emesyu` (Emes Yu) | Farm Owner |
| `rkabubba-aqua` | `rajac` (Reteid Ajac) | Farm Technician; EP-01 and EP-02 (Jun covers EP-01 until two days after the seed) |
| `rkabubba-aqua` | `jdacera` (Jun Dacera) | Farm Technician; EP-03 |
| `sarangani-aqualand` | `hilusyam` (Haraf Ilusyam) | Farm Owner |
| `sarangani-aqualand` | `ysuli` (Yam Suli) | Farm Technician |

### Farm 1: USM Aqua GenSan (Brgy. Siguel, General Santos City)
Farming system Intensive; four earthen ponds, all inside the earthen intensive band (70–90 PL/m²): EP-01 50 × 40 m (2,000 m², 170,000 PL, 85/m²), EP-02 50 × 30 m (1,500 m², 127,500 PL), EP-03 and EP-04 40 × 30 m (1,200 m², 96,000 PL, 80/m²). Farm settings: harvest target 16 g, 90 days at most, unsold kg followed up after 7 days, DO and salinity tested every day, the "Base 10 g" price scheme (₱210 at 10 g, ₱5 per gram).

| Cycle | Ponds | What it shows |
|---|---|---|
| `2026-02-GSH-01`, closed | EP-01 to EP-04, stocked 2 Feb 2026 | Fry from Gensan Shrimp Hatchery: 480,000 on the papers, 489,500 counted (DEC-93), ₱0.36 per PL. Partial harvests at DOC 62, 66 and 70 to local buyers for cash; total harvests 18 to 26 Apr (DOC 75 to 84), mostly to the processor; one buyer-weighed in the processor's tubs. A white-feces cluster in EP-04 at DOC 52 to 54. Post-harvest work, batches closed 29 Apr, cycle 30 Apr. |
| `2026-09-SNA-01`, running | EP-01, EP-02, stocked 14 Sep 2026 | Fry from Sto. Niño Aquaculture: 300,000 on the papers, 301,250 counted, 2,150 dead on arrival and 1,600 discarded. EP-01: partial harvest at DOC 68 (one sale part-paid, one unpaid, both overdue; home use), a power cut four days before the seed date (low DO and a high-mortality morning), sampled the day before the seed date: ready to harvest. EP-02: disease from DOC 59, iodine at DOC 60, Emergency harvest at DOC 66 with no shrimp left (sold, spoiled, and unsold kg due for follow-up); Post-harvest, waiting for Close Batch. |
| `2026-11-RDX-01`, running | EP-03, stocked 9 Nov 2026 | Early culture: fry mash and N310–N313 in grams, an ABW-drop flag on the latest sample, low DO on the last logged day (open alert). SFSC not yet on the delivery. |
| (none) | EP-04 | Under maintenance since 6 May (north dike repair). |

Inventory: Nu Ri N310–N315 and fry mash lots per cycle, with receipts in whole sacks; N315 is low; the dolomite lot is negative (a delivery used before its receipt was entered). Probiotic, dolomite, agricultural lime, calcium hypochlorite and povidone-iodine with usage. Deliveries: one ordered for EP-02's next cycle, and one refused at the gate from Glan Coastal Hatchery (BFAR accreditation pending). Documents: the barangay clearance expired six days before the seed date, the Mayor's permit expires 18 days after it.

### Farm 2: Sarangani Aqualand (Brgy. Lun Padidu, Malapatan, Sarangani)
Farming system Super-intensive (no PNS density band, so densities are not judged). Two round concrete tanks, CT-01 and CT-02, 314 m² each, root blowers and diffusers, 78,500 PL each (250/m²), stocked 12 Oct 2026 from Sto. Niño Aquaculture and logged to the day before the seed.

A database seeded earlier is not updated: recreate it to get these records (see the note in `decisions.md`).

 (development only)

The sign-in page shows one-click buttons for the accounts above when the app runs from `ng serve` / `yarn start` (the development environment). The list is in `angular/src/environments/environment.ts` (`devAccounts`); `environment.prod.ts` leaves it empty, so production builds show no buttons and contain no passwords. A button fills the farm code, username and password and signs in. Only the accounts seeded in the database you are running will work, and `admin` in a Codespace uses your `ADMIN_INITIAL_PASSWORD` secret, so its button only works where the password is still `Fpms@2026`.
