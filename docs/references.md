# References and values used in the system

One place to cross-check every standard, rule and default value in FPMS against its source.
Keep this file in step with the code: if a value changes, change it here and in `decisions.md`.

Status key: **Verified** = checked against the source document. **To verify** = taken from the source as read, not yet re-checked line by line. **Team default †** = chosen by the Capstone team, no external source; confirm with the adviser or partner farm.

## 1. Source documents

| Short name | Document | Used for | Where decided |
|---|---|---|---|
| PNS/BAFS 197:2025 | Philippine National Standard, Code of Good Aquaculture Practices (shrimp), Annex B (water quality) and Annex C (stocking density). Replaces PNS/BAFS 197:2017. | Water-quality ranges, density bands | DEC-56, DEC-65 |
| PNS/BAFS 197:2017 | Earlier GAqP code (superseded). Cited in the Capstone 1 manuscript. | Original water ranges in the old spec (D-09, now removed) | DEC-12 (superseded by DEC-56) |
| PNS/BAFS 135:2025 | Aquaculture standard, clauses 9.12, 9.13, 8.4.2.6, Annex A | Treatment records, withdrawal, transport permit | DEC-55, DEC-57 |
| PNS/BAFS 338:2022 | Traceability standard, Annex B records | Trace report, feeding time, transport details | DEC-55, DEC-71, DEC-72 |
| BFAR FAO 225-1, s. 2007 | Fisheries Administrative Order on vannamei: farm accreditation (3 years), Shrimp Fry Source Certification (SFSC), nine records per pond per cycle | SFSC field, Farm Certification preset, record checklist | DEC-70, DEC-74 |
| Draft BFAR Administrative Circular (2026, "draft for pubcon") | Not in force. Farm Certification via GAqP (3 years, yearly monitoring), SFSC Sec. 10(g), DTP Sec. 9(h), Annex A diseases, Annex B certification | Context for DEC-70, DEC-74; watch for the final text | DEC-70, DEC-74 |
| Shrimp Farmers' Manual | Stocking and harvest forms | Dead-at-stocking, dead-at-harvest | DEC-55, DEC-59 |
| Capstone 1 manuscript | Objectives, Tables 3 to 6, definition of terms (e.g. final FCR) | Scope, pond master data, indicator definitions | spec v2.6 |
| Data Privacy Act of 2012 (RA 10173) | Personal data handling | Account retention | D-25 |
| BIR books-of-accounts preservation rule | Financial record retention (at least 5 years) | Retention | D-25 |

Technology links (moved here from the removed `docs/fpms.md`):
- ASP.NET Boilerplate: https://github.com/aspnetboilerplate/aspnetboilerplate
- Angular startup template: https://aspnetboilerplate.com/Pages/Documents/Zero/Startup-Template-Angular
- Multi-tenancy and IMustHaveTenant: https://aspnetboilerplate.com/Pages/Documents/Multi-Tenancy
- .NET 8 and 9 end of support (10 Nov 2026): https://devblogs.microsoft.com/dotnet/dotnet-8-9-end-of-support/
- Microsoft .NET lifecycle: https://learn.microsoft.com/en-us/lifecycle/products/microsoft-net-and-net-core

## 2. Water-quality ranges (PNS/BAFS 197:2025 Annex B, P. vannamei)

Code: `ParameterDefinitionCreator.cs`. Status: **Verified** against the official PNS/BAFS 197:2025 PDF (DEC-56 / V-01). Farms override in Farm Standards (DEC-58).

| Parameter | Unit | Optimal range in system | Flags | Monitoring (guidance) |
|---|---|---|---|---|
| Dissolved oxygen | ppm | 4.0 or more | low | 2x daily (AM, PM) |
| Temperature | °C | 25 to 30 | low and high | 2x daily |
| pH | pH | 7.5 to 9.0 | low and high | 2x daily |
| Salinity | ppt | 15 to 25 | low and high | 1x daily |
| Total ammonia nitrogen (TAN) | ppm | up to 1.0 (source range 0.1 to 1.0) | high only | Weekly |
| Nitrite | ppm | up to 0.5 | high only | Weekly |
| Alkalinity | ppm CaCO₃ | 100 to 200 | low and high | Weekly |
| Nitrate | ppm | up to 1.2 (source 0.6 to 1.2) | high only | As needed |

Not coded as a parameter: unionized ammonia up to 0.2 ppm (DEC-56 lists it; the system records TAN). High-nitrate readings carry a seeded recommendation (`DefaultRecommendations.cs`, I-11).
Physical limits (entry-error bounds, not biology): DO 0 to 20, temperature 0 to 45, pH 0 to 14, salinity 0 to 60, TAN 0 to 100, nitrite 0 to 100, alkalinity 0 to 500, nitrate 0 to 500.


## 3. Stocking density bands (PNS/BAFS 197:2025 Annex C), PL per m²

Code: `DensityBandCreator.cs`. Status: **Verified** against the official PNS/BAFS 197:2025 PDF (V-02). Outside the band: warns and stores a flag, never blocks.

| Farming system | Earthen | Concrete | HDPE-lined |
|---|---|---|---|
| Extensive | 1 to 30 | 1 to 30 | 1 to 30 |
| Semi-intensive | 40 to 60 | 40 to 60 | 40 to 60 |
| Intensive | 70 to 90 | 100 to 140 | 100 to 140 |

Concrete takes the lined values (source gives earthen and lined only). Extensive in a concrete or lined pond raises a pond warning (DEC-65). Super-intensive (`FarmingSystem = 4`) is supported in the database and application (`I-01`); farms using it may define custom density bands in Farm Standards. New farms default to **Intensive** (`C-10`) and **weekly** water-quality logging (`C-11`), with construction-based pond prefixes **EP / CP / HP** (`C-14`).

## 4. Team defaults (no external source) †

Code: `FarmStandards.cs`. All editable by the Owner in Farm Standards. Confirm with the partner farm.

| Setting | Default | Range allowed |
|---|---|---|
| Youngest PL age for stocking | 10 days | 1 to 60 |
| Oldest PL age for stocking | 20 days | 1 to 60 |
| Feeding session above 7-day average by | 3x | 1.5 to 10 |
| Daily mortality above (share of estimated population) | 1 % | 0.1 to 50 |
| ABW drop from previous sample above | 20 % | 1 to 90 |
| Customer accepted kg differs from farm kg by more than | 10 % | 1 to 50 |
| Stocking window | 1 day (max 3) | DEC-63 |

## 5. Permits and licenses presets

Code: `FarmDefaults.cs`. All 15 permit presets default to **optional** (`IsRequired = false`, V-09). The Farm Owner can mark any preset as required; required presets only show a dashboard reminder and never block operations (DEC-18).

| Preset | Agency | Default Required | Basis |
|---|---|---|---|
| Mayor's / Business Permit | Municipal / City BPLO | No (Owner configurable) | General business law |
| BFAR Fishpond / Aquafarm Registration | BFAR RO XII | No (Owner configurable) | BFAR registration |
| BFAR Shrimp Grow-out Farm Certification (GAqP) | BFAR RO XII | No (Owner configurable) | FAO 225-1 s.2007 (3-year validity); draft circular (DEC-74) |
| Environmental Compliance Certificate (ECC) | DENR-EMB RO XII | No (Owner configurable) | DENR rules |
| Others (Barangay clearance, DTI, Fish Health Certificate, CNC, Wastewater, BIR 2303, Water Permit, FLA, Sanitary, SEC, CDA) | various | No (Owner configurable) | Optional presets |

## 6. Traceability and records: where each requirement is in the system

| Requirement | Source | System location | Decision |
|---|---|---|---|
| SFSC number (optional field, enforcement on hold) | FAO 225-1 | Fry delivery `SfscNo` | DEC-70 |
| Time of feeding & feeding tray status (optional) | PNS/BAFS 338:2022 Annex B & partner logbook | Feeding session `FedAtTime`, `TrayStatus` | DEC-71, C-04 |
| One-step-back, one-step-forward batch trace | PNS/BAFS 338:2022 | Trace report `reports/trace/:id` | DEC-72 |
| Flagged stock receipts shown at Close Batch | Inventory rule | Close check `FlaggedLots` | DEC-73 |
| Transport details, Local Transport Permit, dead at harvest | 135:2025 (8.4.2.6), 338:2022, Manual | Sale and harvest fields | DEC-55 |
| Dosage, duration, withdrawal days, prescription ref | 135:2025 (9.12, 9.13), 338:2022 | Chemical application, inventory item | DEC-57 |
| PL health certificate, dead at stocking | Manual | Fry delivery, batch | DEC-59 |
| Dike-jumping & DOST lab water-sample events | Partner farm logbook | Logbook `PondActivity` / `WaterQuality` (with lab note) | C-05 |

Full gap list: `docs/gap-analysis.md`.

## 7. Formulas and rules

| Item | Definition | Source |
|---|---|---|
| Final FCR | Total feed ÷ total harvested kg (`null` when total feed = 0, I-12) | Manuscript definition |
| ABW precision | Rounded to 2 decimal places (`MidpointRounding.AwayFromZero`, I-04) | Partner tally sheet & I-04 |
| Upcoming harvest dates | Based on Target ABW reached or Review by maximum DOC + withdrawal floor; no linear growth-rate date projection (I-04) | I-04 |
| Base-[grams] pricing | Applies when harvest ABW ≥ base grams; below the base needs a typed price (C-09, DEC-210). New sales offer Fixed and Base ABW only (I-09) | C-09, I-09 |
| Harvest types | Partial, **Final**, and Emergency (C-13) | C-13 |
| Batch production cost | Usage quantity × moving-average unit cost + linked expenses + share of shared costs | spec v2.6 |
| Retention | Financial records 5 years or more; compliance documents while valid plus 5 years; production records life of the system; accounts deactivated, not deleted | D-25 |
| Hand-checked example | `docs/reference-batch.md` | Reference batch B-2026-01-P01 |

## 8. Open items

- Add page or clause numbers for each PNS/BAFS 197:2025 value if requested by the capstone panel.
- Re-check the draft BFAR Administrative Circular when finalized.
