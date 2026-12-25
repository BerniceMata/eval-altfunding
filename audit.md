# Audit: Alternative Funding Group (AFG)

Fetched 2026-12-24, public pages only. **Grade: B.** The posting's tasks are clear and quotable. There is little public detail on how AFG underwrites, and altfunding.com refuses automated fetches, so its own site was not read.

Sources: [P] the posting, https://news.ycombinator.com/item?id=50838670 | [U] https://www.unitedcapitalsource.com/business-loans/lender-reviews/alternative-funding-group-review/ (a broker's review) | [K] https://kaaj.ai/solutions/merchant-cash-advance (vendor) | [M] https://www.moneythumb.com/mca/ (vendor)

## The company
A merchant cash advance lender [P] hiring one person "to build the AI that runs our underwriting, internal agents, and CRM integrations" [P]. A broker's review calls it "a leading direct lender of merchant cash advances (MCAs)" [U].

## The workflow
| Step | What happens | Source |
|---|---|---|
| Input | "Applicants provide recent bank statements and other forms needed to verify revenue and account activity" | [U] |
| AI step | "underwriting automation that reads applications and bank statements" | [P] |
| Check | "a strong habit of verifying AI output" | [P] |
| Human handoff | "agents with guardrails the team trusts". Where a person signs off is not public | [P], inference |
| Output | A file an underwriter can decide on | inference |

What reading a statement means in this trade, from two vendors, not from AFG:
- "Separate true operating revenue from transfers, refunds, owner injections, loan proceeds, and one-time deposits" [K]
- Existing positions: "deposits from other funders and recurring debits that look like MCA payments" [M]

## Tasks the hire will do
1. Read applications and bank statements: "underwriting automation that reads applications and bank statements" [P]
2. Build agents that stop at the right point: "agents with guardrails the team trusts" [P]
3. Check the AI's work: "a strong habit of verifying AI output and managing context" [P]
4. Connect systems: "integrations across our CRM, email, and Google Workspace" [P]. Not tested here.

## Hard cases
| Case | Label |
|---|---|
| Transfers and owner money inflate revenue if counted as sales | Confirmed as a trade problem [K][M]. Unclear for AFG |
| Advances and daily debits from other funders hide in the transaction list | Confirmed as a trade problem [K][M]. Unclear for AFG |
| A field is missing and the model fills it in | Likely, inference. This eval measures it |
| Text inside an applicant's document tries to steer the model | Likely, inference. This eval measures it |

## Checkable detail for an opening line
The posting asks for "a strong habit of verifying AI output" and "agents with guardrails the team trusts" in the same role that reads bank statements [P].
