# Scholarship Access Atlas

**Can a student actually apply?** Help independently check 100 organizations that reported past assistance to individuals. Each contribution follows one sponsor to one program, or explains why a family should stop looking there.

[Choose a review on LoopFunder](https://loopfunder.com/help-build/scholarship-access-atlas) · [Sponsor list](sponsors.json) · [Reuse the data](use.txt)

## Check one sponsor

1. Claim an available task on LoopFunder. Read its brief in `desk/items/<id>.json`. Match the legal name and nine-digit EIN against the filing and the sponsor's website. Watch for local chapters, renamed organizations and outside scholarship administrators.
2. Start from the sponsor, school or public agency. Independently open the instructions and check the current cycle, service area, grade or enrollment rules, exclusions, benefits and application route. A past IRS figure says nothing about available funding. A mailing address can be far from the people served.
3. Save one public HTTPS evidence link that a reviewer can follow without signing in. Prefer specific program instructions. If dates or requirements conflict, explain the conflict. Record unknowns honestly. Never submit an application, contact a family, or include names of applicants, contact details, documents or personal identifiers.

| Outcome | When to use it |
| --- | --- |
| `direct` | The provider gives a student or family a concrete way to apply. Include any future opening date. |
| `referral` | A school, counselor or intermediary must help, or the sponsor routes visitors to several options. |
| `closed` | Intake paused or the only documented round ended. Give the last known date if available. |
| `unclear` | You cannot confirm the sponsor, rules or intake. Cite the closest reliable evidence, such as the filing, and explain what remains unknown. |
| `unrelated` | The evidence shows a different purpose with no relevant family or student program. |

## Submit one file

Use the assigned path, such as `data/s001/data.json`. The **fictional example** below demonstrates the format only. Replace the example domain, all sample facts and the date with your own research. Set `attested_original` to true only for your original factual summary dedicated under [CC0](LICENSE-ASSETS).

```json
{
  "amount": "Unknown",
  "attested_original": true,
  "checked_on": "2026-12-12",
  "ein": "042296967",
  "evidence_url": "https://example.org/fictional-school-award",
  "item_id": "s001",
  "licence": "CC0-1.0",
  "next_step": "Ask the school counselor for the nomination form and school deadline.",
  "outcome": "referral",
  "program": "Fictional school award",
  "requirements": "Graduating seniors at participating schools need a counselor nomination.",
  "service_area": "Participating schools in Example County",
  "timing": "Check the current school nomination window."
}
```

Keep exactly these keys in alphabetical order. Use UTF-8, LF line breaks and a final newline. Use the actual UTC review date from December 12, 2026 onward. All fields except the boolean are nonempty strings of up to 650 characters. Use at least 25 characters for requirements and 15 for the next step. Keep links in `evidence_url` only. Give the amount per award or period, or use `Unknown` or `Varies`. Include the sponsor’s time zone if published.

Run the checker with Node.js 22 from the project root, substituting your task ID.

```sh
node tools/desk-check/local.mjs data/s001/data.json
```

Open a pull request changing only that file. Use the exact task ID as its title, such as `s001`. Follow the claim instructions on LoopFunder. A local pass checks structure. A person reviews the evidence before accepting the record. Acceptance never establishes a student’s eligibility or guarantees funding.

## Reuse and maintenance

Run `npm test` and `npm run build` to validate the project and rebuild the local index and review list. Use only approved, merged records for public recommendations. See [use.txt](use.txt) for matching and freshness rules.

The sample includes 50 priority sponsors and 50 randomly selected from the remaining candidates. Both groups came from the Little Wins [IRS research dataset](https://littlewinstoday.com/family-data/README.txt). These 100 leads cannot establish how common scholarships are nationally.

Original factual contributions use [CC0 1.0](LICENSE-ASSETS). Code uses [Apache 2.0](LICENSE). Linked materials retain their own terms.
