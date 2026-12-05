# Development accounts

In a Codespace the development database is `FPMS_Simple`, which holds the sample farm below (the default; `SEED_SAMPLE_DATA=0` starts the clean `FPMS` database instead). The `admin` password is your `ADMIN_INITIAL_PASSWORD` secret. Never use these accounts in a shared or production environment; the farm's System Administrator password comes from `SystemAdmin:InitialPassword` there.

| Farm code | Username | Role | Password |
| :---- | :---- | :---- | :---- |
| (blank) | `admin` | System Administrator | your `ADMIN_INITIAL_PASSWORD` secret |

The older `pilot-farm` and `test-farm-b` development farms are gone from the app; they now exist only as a test fixture (`aspnet-core/test/Capstone.Tests/TestData`).

## Codespace sample database (FPMS_Simple)

Started by default with `bash .devcontainer/start-fpms.sh`. It is the only sample database on this branch. One small test farm, all passwords `Fpms@2026`. Built by `SimpleSampleDataBuilder`; fixed dates.

| Farm code | User | Role |
|---|---|---|
| `rkabubba-aqua` | `arkabubba` (Abi Rkabubba) | Farm Owner |
| `rkabubba-aqua` | `samsedel` (Sam Amsedel) | Farm Owner |
| `rkabubba-aqua` | `konacsus` (Kim Onacsus) | Farm Technician |
| `rkabubba-aqua` | `filusyam` (Far Ilusyam) | Farm Technician; looks after CP-01 (Kim covers for three days) and shares HP-01 with Kim |

Rkabubba Aqua Farm (test), Barangay Tambler, General Santos City; farming system Intensive. Three ponds in the first cycle, one per construction type, each stocked inside its intensive density band: EP-01 earthen 50 × 40 m (2,000 m²) at 85 PL/m², CP-01 concrete 30 × 20 m (600 m²) at 130 PL/m², HP-01 HDPE-lined 40 × 25 m (1,000 m²) at 130 PL/m² (inside the PNS/BAFS 197:2025 intensive bands, 70–90 earthen and 100–140 lined).

One finished 75-day cycle, `2026-02-GSH-01`, with CP fry from Gensan Shrimp Hatchery (Charoen Pokphand Foods Philippines Corporation, Brgy. Tinoto, Maasim) at ₱0.36 per piece, the CP price quoted in the farm interviews: ponds prepared 20 to 30 Jan 2026, stocked 2 Feb, daily AM and PM feeding, weekly water quality, growth samples every 14 days, probiotic every 14 days and two mortality entries, plus two problems farmers named in the interviews: a power interruption on DOC 40 (aerators off, DO 2.8 at dawn, a mortality entry) and heavy rain on DOC 52 (PM feeding skipped, salinity down to 11 ppt). Total harvest on 18 Apr (DOC 75, about 16 g, graded 60/70 and 50/60); the 60/70 from EP-01 and CP-01 went to the local processing plant (re-weighed, paid in 7 days), the 60/70 from HP-01 to a Manila customer (closed van to Makar Wharf, then ferry; paid in 10 days), and the 50/60 to a market customer for cash. Ponds cleaned and left to dry, batches closed 28 Apr, cycle closed 30 Apr. The ponds stood idle through the lean season, May to June. Hatcheries: the three BFAR-accredited P. vannamei hatcheries of Region XII, from the BFAR list as of 30 Nov 2025, with their accreditation numbers and expiry dates (recorded as certificates): Gensan Shrimp Hatchery (CP) `HA01-R12SAR-02092013-RNW101725` and Sto. Niño Aquaculture Corporation `HA02-R12SAR-02092013-RNW101725`, both to 17 Oct 2028, and RDEX Food International Philippines, Inc. (Bawing, General Santos) `HA03-R12-GSC-080718-RNW111521`, to 15 Aug 2027. Permits on file, all current: BFAR fishpond registration, BFAR GAqP farm certification, Mayor's permit, barangay clearance, ECC and BIR registration (test numbers).

A second cycle is running: `2026-09-SNA-01`, with fry from Sto. Niño Aquaculture Corporation (Brgy. Tuyan, Malapatan) at ₱0.33 per piece, its SFSC paper not yet in (no SFSC number on the delivery, so the DEC-79 warnings show at Close Batch, on the trace report and on a sale; type the number on the fry delivery to clear them), ponds prepared 1 to 11 Sep 2026 and stocked 14 Sep 2026. Each batch has a maximum culture duration of 90 days and a target harvest ABW (EP-01 15 g, CP-01 19 g, HP-01 15 g, CP-02 16 g). A fourth pond, CP-02 (concrete, 30 × 20 m, looked after by Kim), joins this cycle and is emptied by an Emergency harvest on DOC 63. The logs of the other three run to the day before the database is seeded (at most DOC 89, 12 Dec 2026), so the dashboard looks current. EP-01, CP-01 and HP-01 show In production, CP-02 Post-harvest.

Farm settings used by these records: unsold shrimp followed up after 7 days; new batches default to an 18 g target and 90 days; Base-[grams] prices Base-10 (₱210 per kg at 10 g, ₱5 per gram above) and Base-12 "Processing plant" (₱300 at 12 g, ₱10 per gram above). Every sample harvest is at 18 g or more, so all of it is sellable.

Harvests of the running cycle (each appears only once its day has passed):

| Pond and day | What it shows |
|---|---|
| EP-01 Partial, DOC 52 (5 Nov) | Graded crates split between two customers, one crate kept for staff; processor on the Base 10 scheme, half paid and overdue; market customer from her price table, paid. Sold |
| CP-01 Partial, DOC 55 (8 Nov) | Tubs weighed on the customer's scale, four sold on credit, a duplicate sale voided. Partly sold, 25 kg left, follow-up due |
| HP-01 Partial, DOC 57 (10 Nov) | Total only, ungraded, quality remark, ABW not used for biomass, treatment still withdrawing at harvest (the lot trace warns). Unsold, follow-up due |
| CP-02 Emergency, DOC 63 (16 Nov) | Poor water, no shrimp left: batch Harvested, waiting for Close Batch. Partly sold and paid (overdue), 40 kg spoiled, 50 kg due for follow-up |
| CP-01 Partial, DOC 72 (25 Nov; seeded from 28 Nov) | Sold over two days, 8 kg given away, 22 kg with a follow-up day chosen three days after the seed date |
| HP-01 Emergency, three days before the seed date (seeded from 28 Nov) | Disease concern, shrimp left: batch stays Stocked. 100 kg sold, 50 kg followed up a week after the harvest |

Dashboard, when seeded from 28 Nov: water-quality alerts Open (HP-01, low DO) and Action taken (CP-01, high pH); EP-01's low salinity and the April alerts are resolved by later readings, and EP-01 has a mistyped DO entry voided and recorded again. Upcoming harvests lists EP-01 and HP-01 as having reached their target (HP-01 moved to the end of a withdrawal period) and CP-01 as projected from recent growth (reached too when seeded from 8 Dec). Inventory has an expired feed lot with stock left (`FM-260504`). Seeded after 13 Dec, the cycle stays at DOC 89 and the date-based items age.

Ready to try "Stock a batch": two newer ponds, EP-02 (earthen, 2,000 m²) and HP-02 (HDPE-lined, 1,000 m²), are prepared and marked Prepared, and a fry delivery of 303,000 PL from RDEX Food International Philippines, Inc. (lot `RDX-Bmmdd`) is Received on the seed date and not stocked yet. About 170,000 PL for EP-02 and 130,000 for HP-02 keep both inside the intensive bands. Its Shrimp Fry Source Certificate number is blank, so stocking shows the DEC-79 warning; type it on the delivery first to see the warning go away. The same hatchery also has one delivery at each other step (Ordered, In transit, Cancelled, Rejected); they have no batch number, which is recorded when fry are received.

A database seeded earlier is not updated: recreate it to get these records (see the note in `decisions.md`).

 (development only)

The sign-in page shows one-click buttons for the accounts above when the app runs from `ng serve` / `yarn start` (the development environment). The list is in `angular/src/environments/environment.ts` (`devAccounts`); `environment.prod.ts` leaves it empty, so production builds show no buttons and contain no passwords. A button fills the farm code, username and password and signs in. Only the accounts seeded in the database you are running will work, and `admin` in a Codespace uses your `ADMIN_INITIAL_PASSWORD` secret, so its button only works where the password is still `Fpms@2026`.
