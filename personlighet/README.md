# Personlighetstest

Buildless browser-local application in the homepage `#personlighet` tab and at
`personlighet/`. No backend, tracking, response collection or dependencies.

## Version 2026-12-04.2

The short version now contains 30 specific IPIP-NEO-120 items, one per supplied
facet, with 3 positive and 3 reverse-keyed items per domain. It is a newly composed
subset, **not** a published or separately validated IPIP-30. The references use
exactly these original items and their own subset SDs. Do not apply 120-item SDs
to 30-item scores. The long version's 120 items and scoring are unchanged.

The earlier custom short version had different wording and no matching reference.
Old saved short results remain downloadable; they must never be reinterpreted as
answers to the new items. Old long drafts are compatible and can be restored.

All administered responses are 1–7; negative items are reversed with `8-answer`.
Domain values are means of 6 or 24 keyed items; long-form facets use 4 items.
All answers are required. There is no total personality score.

## Reference data and reproducibility

`build-references.mjs` generates `references.json` (readable audit data) and
`references.mjs` (the same aggregate data for browser import) from Johnson's
public `IPIP120.dat`. Raw rows are **not** stored in this repository or published.

Input: https://osf.io/download/q9jrh/

Codebook: https://osf.io/download/hgm7n/

Project: https://osf.io/wxvth/

SHA-256: `526daf7ebe7d480ba71258cd20f0fc3b37ab3a43a2e4191c19a49e185a1df53b`

The corresponding dataset package at PsychArchives identifies its licence as
CC BY 4.0: https://doi.org/10.23668/psycharchives.2448 . Attribution:
Kajonius, P. J., & Johnson, J. A. (2019), supplementary materials. Calculations,
selection of rows/items, translations, and scale conversions here are adaptations.

Reproduce with Node 22+:

```sh
node personlighet/build-references.mjs /absolute/path/to/IPIP120.dat
node --test --test-isolation=none personlighet/scoring.test.mjs
```

The generator verifies the input hash and row counts. Fixed-width fields follow
DAT120.doc: sex column 7; age 8–9; year 20–22 (years since 1900); country 23–31;
I1–I120 columns 32–151. **Negative items in the source file are already reversed.**
Do not reverse them again. Questionnaire item numbers are explicitly mapped: the
facet key's order differs from administration order for C4 (both pairs) and A3
(first pair). `sourceItemNumber` handles these exceptions.

Included: complete 120-item protocols, age 18–80. All-identical raw response
categories are checked after undoing the stored polarity; this excludes zero
additional records in this file. Of 619,150 rows, 208,774 have missing item(s),
70,588 further rows are outside the adult age range; 339,788 remain. There is no
imputation, deduplication, sex/age weighting or claimed representativeness.

| Group | N | Available forms |
| --- | ---: | --- |
| Self-reported Norway | 748 | 30 and 120 |
| Nordic countries pooled | 4,197 | 30 and 120 |
| USA | 243,249 | 30 and 120 |
| UK | 16,439 | 30 and 120 |
| All included protocols | 339,788 | 30 and 120 |

All groups took the **English** test in 2001–2011. Nordic means Norway, Sweden,
Denmark, Finland and Iceland; it is not population weighted. The total sample is
dominated by the USA and includes a small number with country missing. Groups
overlap and must not be described as independent replications or national norms.
Sample SD uses N−1. Alpha is computed from the variance of keyed item sums and
the sum of keyed item variances. The short selection was chosen for coverage and
balance, not optimized on these data. Its total-sample alpha is only ~.45–.67,
versus ~.82–.90 for the full inventory. Do not present this as a validated short
test or as a reliability estimate of independent Norwegian administration.

Additional long-only comparisons in `comparison.mjs`:

- Kajonius & Johnson (2019), Table A1, N=320,128, ages 19–69:
  https://doi.org/10.5964/ejop.v15i2.1671 . Published factor units are averages
  of four-item facet sums (4–20); divide M and SD by 4 for item-mean units.
  This overlaps Johnson's raw data and is not independent evidence.
- Vedel, Gøtzsche-Astrup & Holm (2019), Table 4, N=525:
  https://doi.org/10.1080/19012276.2018.1470553 . Danish veterinary students
  and recent graduates, ages 20–56, 91% women. Independent data collection,
  not a Danish population sample. Reported 24-item factor sums and SDs are
  divided by 24. No matching 30-item statistics are available.

## Meaning of the comparison

Map a participant mean x from 1–7 onto original item-mean units with
`1 + (x - 1) * 4 / 6`. Calculate `z = (mappedMean - referenceMean) / referenceSD`.
For the raw-scale chart, map the reference mean back with `1 + (mean - 1) * 6 / 4`.
Changing group must not change the participant's raw scores.

Endpoint conversion does **not** establish language/response equivalence or
measurement invariance. References for the 30-item subset were calculated from
items answered as part of the 120-item test, so administration context differs.
All z comparisons are explicitly exploratory; no percentiles or confidence
intervals are fabricated. ±0.5 SD is a pedagogical reading band, not a significance
test. Feedback paragraphs still describe raw answer patterns (<3, 3–5, >5).

## Personal and owner profiles

Visitors can enter five means (1–7) from the same form/version as a private
comparison profile. This remains only in page memory and is not persisted even
when answer saving is enabled. Only point differences are shown; one person's
profile has no population SD or normative z score.

`owner-profile.mjs` deliberately exports null profiles for both forms. The Ole
option is visible but disabled. No owner scores have been supplied for public
sharing. When Ole explicitly supplies scores for publication, add one entry per
form with `{version: '2026-12-04.2', factors: {E, N, C, O, A}}`; use real numeric
means from this exact test. The UI validates version and range. Never insert mock
scores as Ole's results. Version changes require reviewing compatibility.

No AI estimate of the average Norwegian is used as reference data.

## Norwegian research located, but not mixed into these norms

- Føllesdal & Soto (2022), Norwegian BFI-2, two convenience samples:
  https://doi.org/10.3389/fpsyg.2022.858920 . Different inventory; valid evidence
  for the Norwegian BFI-2 does not validate this IPIP adaptation.
- Engvik & Clausen (2011), Norwegian BFI-20:
  https://www.psykologtidsskriftet.no/artikkel/2011as09ae-Norsk-kortversjon-av-Big-Five-Inventory-BFI-20-
- Pran, Gustavson & Grønnerød (2022), IPIP-NEO-120 pilot, N=298, conference
  abstract in the SPA program, PDF page 102. No auditable norm table located:
  https://spa-convention.org/wp-content/uploads/2022/03/Conv-22-Book-3-02-22.pdf

Core item/scoring source (public domain):
https://ipip.ori.org/30FacetNEO-PI-RItems.htm

Original development: https://doi.org/10.1016/j.jrp.2014.05.003

Norm cautions: https://ipip.ori.org/newNorms.htm

Outcome research remains cited in the landing page: Soto (2019), Wilmot & Ones
(2019), Anglim et al. (2020), Malouff et al. (2010), and Bleidorn et al. (2022).

## Privacy and delivery

Optional answer saving uses only `oa-personlighet-v1` in localStorage; all
processing stays in the browser. Reports include aggregate scores, the chosen
reference and caveats. Personal profiles are included in a report only when
selected by the visitor. Deleting removes the module's saved data, not other site
storage. New modules and styles use versioned URLs to avoid mixing cached v1 and
v2 scoring. Browser QA must cover full short/long flows, reference selection,
private comparisons, null owner profiles, storage/deletion, v1 migration,
downloads/printing, mobile widths, and homepage tab integration.
