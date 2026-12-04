# Personlighetstest

Buildless, browser-local module integrated into the homepage's `#personlighet` tab.
The same application is available at `personlighet/` for a focused standalone view.
No dependencies, server, account, tracking, or response collection are required.

## Instruments and limitations

- **Short:** 30 newly worded Norwegian self-report statements, one per facet supplied
  by Ole, six per domain. This is a custom reflection inventory, **not** a validated
  short IPIP form. No facet estimates or normative z scores are reported.
- **Long:** all 120 items in the public-domain IPIP-NEO-120 key, newly translated
  into Norwegian, four per facet and 24 per domain. There are 55 reversed items.
  The Norwegian adaptation has **not** been validated. Changing from five to seven
  response categories and changing administration order also require validation.

Items are interleaved by domain and facet. Each page has five statements, with no
preselected response. All items must be answered before a result is calculated.
For reversed items, `keyed = 8 - answer`. Domain and facet values are keyed item
means on 1–7. There is no overall personality total. Feedback uses explicit
pedagogical raw-scale bands (<3, 3–5, >5), not population cutoffs or clinical ones.

## Reference z calculation

The default result uses **raw means**, not population rankings. Long-form users
can opt into an explicitly exploratory calculation using the US volunteer adult
sample in Kajonius & Johnson (2019), Appendix A1 (N = 320,128, ages 19–69).
It is **not** a validated Norwegian norm comparison. No percentiles are computed.

The reference's domain units are averages of six four-item facet **sums**, so they
range from 4 to 20. They are neither 24-item totals nor item means. We first map a
seven-point domain mean `x` to `4 * (1 + (x - 1) * 4 / 6)` and then calculate
`z = (mappedValue - referenceMean) / referenceSD`. Mapping endpoints does not
establish equivalence between the instruments. Do not remove this qualification,
silently apply these norms to the short form, or label z positions as Norwegian
population ranks. The chart clamps the marker at ±3, while retaining the true
computed number and noting values outside the chart.

Original-instrument internal consistency estimates are contextual research
figures, not accuracy percentages for this adaptation. No SEM confidence bands
are fabricated from those coefficients.

## Sources and permissions

- Johnson (2014), development of the IPIP-NEO-120:
  https://doi.org/10.1016/j.jrp.2014.05.003
- Original item text and polarity (public domain):
  https://ipip.ori.org/30FacetNEO-PI-RItems.htm
- Kajonius & Johnson (2019), reference values in Table A1 (CC BY 4.0):
  https://doi.org/10.5964/ejop.v15i2.1671
  Values are reproduced with attribution; translations and scale mapping here
  are new adaptations. The source instrument is distinct from the licensed NEO.
- Norm interpretation cautions: https://ipip.ori.org/newNorms.htm
- Soto (2019), replication of trait–outcome associations:
  https://doi.org/10.1177/0956797619831612
- Wilmot & Ones (2019), conscientiousness at work:
  https://doi.org/10.1073/pnas.1908430116
- Anglim et al. (2020), personality and well-being:
  https://doi.org/10.1037/bul0000226
- Malouff et al. (2010), relationship satisfaction:
  https://doi.org/10.1016/j.jrp.2009.09.004
- Bleidorn et al. (2022), personality stability and change:
  https://doi.org/10.1037/bul0000365

Reviewed 2026-12-04. Research summaries express associations and scope limits,
not individualized predictions, diagnoses, treatment advice, or job matching.

## Privacy

Answers remain in page memory unless a visitor explicitly enables local saving.
Opt-in saving uses only the `oa-personlighet-v1` localStorage key. Reloading offers
validated draft restoration; malformed or incompatible drafts are ignored. A
visitor can delete the data without touching other site storage. No answer is
placed in a URL or sent by this module. A downloaded text report includes
aggregate results, interpretation and caveats, not item-level responses.

## Validation

Run scoring checks with Node 22+:

```sh
node --test --test-isolation=none personlighet/scoring.test.mjs
```

The non-isolated option avoids restricted-environment child-process requirements.
Browser QA should exercise both full questionnaires, backwards navigation,
unanswered validation, opt-in storage/reload/deletion, raw and optional z results,
30 facet rows, report download, printing, mobile widths and the homepage tab.
Serve over HTTP; browser ES modules do not work reliably through `file://` URLs.
