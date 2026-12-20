# RampTime PRD

Status: v1 demo built · Owner: James Allgood · Last updated: Dec 19, 2026

## Summary

RampTime is the onboarding agent for the Product Marketing OS. Chloe, its onboarding assistant, delivers the course in Slack, and new hires practice on synthetic buyers that get harder as they progress. It teaches every new hire the company, the market and their role, from the same Hivemind sources that feed the Competitive Intel Tracker, Pricing Lab, GTM Simulator and the rest. After every launch, it checks the whole curriculum against what changed, drafts the edits for each module's owner, and sends a "what changed" lesson to everyone already on the team.

## Problem

Onboarding content is written once and goes stale. The pitch deck changes, a persona is revised, pricing moves, and the onboarding course keeps teaching last quarter's story. New hires learn the old version, then unlearn it on live calls.

1. **Onboarding drifts from the field.** Courses live in an LMS or a shared drive with no link to the sources they were built from. Nobody knows which lessons a launch made wrong.
2. **Reviews run on a calendar, not on change.** A twice-yearly review is too slow when product ships monthly. A launch on day 2 of a six-month cycle stays wrong for 178 days.
3. **Exec videos are the hardest to update.** A CEO saying "our number one promise is X" outlives the positioning that made it true.
4. **Current staff never hear about it.** Only new hires take the course, so the people already selling keep the old story.
5. **There's no signal back.** The questions new hires can't get answered are the same questions prospects ask, and nobody collects them.

## Goals and non-goals

**Goals**

- Cut time to productivity for SDR, AE, AM and CS hires, measured in days to first meeting, first opportunity, certification and first deal.
- Keep the curriculum true after every launch. A launch isn't done until its curriculum is.
- Make every module traceable to its Hivemind sources and its owner.
- Turn unanswered questions into a routed content backlog.

**Non-goals**

- Replacing the LMS for compliance training, HR policy or benefits enrollment. RampTime points to People for those.
- Writing positioning. RampTime teaches what Hivemind and PMM approved. It proposes edits; owners approve them.
- Scoring people for performance reviews. Certification gates readiness, not compensation.

## Success metrics

| Metric | Definition | Target |
| --- | --- | --- |
| Days to first meeting | SDR and AE, median from start date | -50% vs the last cohort before RampTime |
| Days to role certification | All roles, median | Under 30 |
| Days to first closed deal | AE, median | -40% |
| Launch-to-current | Days from a launch to all its curriculum edits approved | Under 5 business days |
| Stale exposure | New-hire module views on a module with a pending review | Under 10% |
| Gap closure | Share of logged gaps answered in the curriculum within 30 days | Over 70% |
| Answer precision | Share of Ask answers that a PMM spot-check marks correct | Over 95% |

## Users and jobs to be done

| User | Job |
| --- | --- |
| New hire (SDR, AE, AM, CS) | Learn what I need for my role, in order, and know when I'm ready to talk to customers. |
| Hiring manager | See where each hire is, who's stuck, and who passed the gates. |
| Module owner (PMM, enablement, CS, People) | Know when a launch made my module wrong, and approve the fix in minutes. |
| PMM lead | Keep one story across the company after every launch, and see what the field can't get answered. |
| Current staff | Hear what changed without retaking the course. |

## Curriculum model

Every module is a record with:

| Field | Purpose |
| --- | --- |
| `id`, `title`, `section` | Company, Market, Product, How we market, How we sell, Role track |
| `roles` | `all` for core, or the role tracks that take it (`sdr`, `ae`, `am`, `cs`) |
| `format`, `minutes` | Video, Read, Demo, Role-play |
| `owner` | The person or team who approves edits |
| `version`, `approved` | When the current text was last approved |
| `sources` | Hivemind docs, claims and tools the module depends on. This is how a launch maps to modules. |
| `lessons` | Short, plain lessons |
| `video` | Optional exec video with a timestamped transcript, so lines can be checked against launches |
| `quiz` | Questions with the answer and the reason, used for certification |
| `restricted` | Limits a module to named roles (roadmap, comp, HR) |

The demo ships 19 modules:

- **Core (everyone):** founder story (CEO video), mission and how we work (Head of People video), history of the industry, what we do and don't, the four personas, product/market fit, pillars and proof, claims we can and can't make, product walkthrough (CTO video and sandbox demo), competitive landscape and battlecards, proof library, the customer journey and handoffs.
- **Sales roles:** pricing, packaging and discount rules; roadmap and what you can say (restricted).
- **SDR / BDR:** prospecting by persona.
- **AE:** discovery, demo and the ROI case; negotiation and deal desk.
- **AM:** expansion and upsell.
- **CS:** customer onboarding and renewal risk.

## Certification

Each role has gates: the core certification (quizzes on the core modules) and a role certification (the role's modules plus, for customer-facing roles, a graded role-play). Pass marks are set per certification. A new hire doesn't take live calls until the role certification passes.

When a launch changes a module someone has already passed, they get a refresher and a re-take of the affected quiz questions. Their certification stays valid in the meantime.

## Launch-triggered review

This replaces calendar reviews. There is no six-month review cycle.

1. **A launch is logged in Hivemind.** Product, pricing, positioning, persona or partner launch, with its changed docs and claims.
2. **RampTime maps it to modules.** Any module whose `sources` include a changed doc or claim is in scope. Claude also reads the full curriculum against the launch notes to catch modules whose sources don't name the change but whose text contradicts it.
3. **Claude drafts edits.** For each affected lesson, quiz answer or exec video line: where it is, what's wrong, the current text and the proposed text. Exec videos get an on-screen note or a re-record request, never a rewritten quote.
4. **Owners approve or reject.** Each edit goes to the module's owner. Until approved, new hires see the current text with the proposed change beside it.
5. **The ready check closes the launch.** A launch is done only when every edit is approved or rejected.
6. **Current staff get a "what changed" lesson.** Two to four bullets, sent to the affected roles, with re-takes of affected quiz questions.

Scheduled launches are mapped ahead of time, so owners know which modules will open for review on launch day.

## Hivemind integration

RampTime is a Hivemind consumer with its own context pack:

```json
{
  "id": "ramptime",
  "name": "RampTime",
  "types": ["message", "positioning", "persona_pain", "objection", "win_reason", "loss_reason", "pricing", "packaging", "feature", "finding"],
  "includes": ["companies", "personas", "plans", "features", "messages", "documents"],
  "writes": "Curriculum edits per launch, unanswered questions, certification results"
}
```

It reads personas (which also define the role-play buyers), messaging pillars, pricing, competitors, win/loss findings and documents. It writes back two signals: unanswered questions, as candidate objections or gaps, and role-play findings, such as which openers fail with which persona.

## Onboarding paths and the path builder

A path is an ordered list of steps for one group of hires. There are three groups, each with one path: non-sales; AEs, CSMs and AMs; and SDRs and BDRs. On the AE, CSM and AM path, a step can be limited to some of those roles.

**Step types**

| Type | Fields |
| --- | --- |
| Content | Title, lesson text, or a linked curriculum module |
| Video | Vimeo, Google Drive, YouTube or Loom link (detected and embedded), presenter, length, what to watch for, optional transcript from the curriculum |
| Document | Google Drive link (Docs, Sheets, Slides or any file), instructions |
| Quiz | Questions, answers, the right answer, an explanation, a pass mark |
| Persona pitch | Buyer, difficulty level, pass mark, goal, instructions for the buyer, instructions for the new hire |

**Triggers.** Each step goes out either a set number of days after the hire's start date, or when an earlier step is done, plus an optional number of days. A step can only wait on an earlier step; moving or deleting steps re-points anything waiting on them. If a step waits on a step the hire's role skips, it waits on the nearest earlier step instead.

**Persona pitches have two briefs.** The buyer's instructions (what they're trying to do, what they know, what they'll only reveal to good questions) go to the model and are never rendered in any new hire view, in the app or in Slack. The new hire sees only their own brief and the goal. Grading uses both.

**Demo paths.** Non-sales, SDRs and BDRs, and AEs, CSMs and AMs, the last with role-only steps and a certification call per role.

## Chloe, the onboarding assistant

Chloe delivers the curriculum where new hires already work: a Slack DM.

- **Welcome.** On day one she introduces herself, the path, the manager and the buddy.
- **Steps as they unlock.** She sends each step on the hire's path when its trigger fires. Reading comes as a card, videos with a player, documents with an Open in Google Drive button, and persona pitches with the new hire's brief and a Start the call button.
- **Quizzes in the thread.** After each module she asks its quiz questions as buttons. A wrong answer shows a retry; passing marks the module done, which updates the homepage, the manager's view and certification.
- **Nudges.** After three days on one module she offers a five-minute version or the buddy. After five, she tells the manager.
- **Launch heads-ups.** The day after a launch, anyone who had already finished an affected module gets what's changing, a refresher question, and the edits highlighted in each module until the owners approve them.
- **Questions.** New hires ask her anything. She answers only from the approved curriculum for their role, cites the modules, and logs what she can't answer as a gap.

Chloe's schedule and rules are set by PMM. In production she runs as a Slack app: scheduled messages, Block Kit buttons for quizzes, and an events endpoint for replies.

## New hire homepage

Each new hire gets a homepage with their progress, the next module, the latest from Chloe, their certification gates, their buyer difficulty level, every module on their path grouped by section, and their manager, buddy and Chloe. Everything Chloe sends is also here, so nothing lives only in Slack.

## Synthetic buyers

Buyers are the people new hires practice on.

- **Built on personas.** Each buyer is tied to a Hivemind persona, so pains and buying criteria update when the persona does.
- **Personality.** PMM sets four sliders (patience, skepticism, talkativeness, warmth), a few lines of quirks, the buyer's situation and their first line on the call.
- **Difficulty ladder.** Five levels: Warm-up, Realistic, Skeptical, Competitive, Boardroom. PMM sets what each level does and when it unlocks: at a share of the path, or after the core or role certification. New hires can call any unlocked level; certification calls need level 3 or higher.
- **Scenarios.** Each buyer has an open call with a goal set by the caller's role, and some have a certification scenario with hidden information that good discovery uncovers.
- **Grading** scores the rep's skill against the current curriculum and tells the grader the difficulty level, so a good rep isn't failed for a level-5 buyer who said no.

## Ask and gaps

New hires ask anything. RampTime answers only from the approved curriculum for their role, cites the modules, and says plainly when it doesn't know. Unanswered questions become gaps: counted, deduplicated, and routed to the owner of the module where the answer belongs. Closing a gap means adding the answer to the curriculum.

## Practice

Role-plays use buyers built from the Hivemind personas, with a scenario, a goal and something the buyer won't volunteer without good discovery. Grading scores five rubric items (discovery, persona fit, objection handling, approved claims only, next step) against the current curriculum, so a rep who learned the old story loses points for it.

## Access

- HR, comp and benefits content is visible only to the person and People.
- Restricted modules (roadmap) are limited to the roles listed.
- Managers see their own team's progress. PMM sees curriculum and gap data across the company.

## Analytics

The demo loads Google Analytics (measurement ID G-BYF2QH090L) and sends events for tab views, Ask questions, role-play grades and launch reviews. In production, ramp metrics come from the CRM (first meeting, first opportunity, first deal) joined to start dates from the HRIS.

## Architecture

- **Demo:** a React app (Vite) on GitHub Pages, with a "Viewing as" switch between the PMM lead and each new hire, sharing the GTM Simulator's design system and the project ribbon. Data lives in `app/public/data/ramptime.json`, and Acme Corp matches the Hivemind demo.
- **Live mode:** the browser calls the Claude API with the user's own key for Chloe's answers, buyer replies, grading and launch reviews. The key never leaves the browser except to api.anthropic.com.
- **Production:** modules as Markdown with frontmatter in a repo or CMS, the Hivemind MCP server for context packs and launch events, CRM and HRIS connectors for ramp metrics, and Slack for "what changed" lessons and owner approvals.

## Roadmap

1. **v1 (this demo):** curriculum, the path builder, certification, Chloe in Slack, the new hire homepage, synthetic buyers with personalities and difficulty, Ask, launch reviews, gaps.
2. **v2:** Chloe as a real Slack app; subscribe to Hivemind launch events; Slack approvals for module owners.
3. **v3:** CRM-linked ramp metrics; manager digests; gaps pushed back to Hivemind as objections.
4. **v4:** call review: grade real recorded calls against the curriculum, not just role-plays.

## Risks and open questions

- **Owner bandwidth.** A big launch can produce dozens of edits. Batch them by owner and default low-risk edits (a number update) to auto-approve after 48 hours?
- **Over-flagging.** Model-proposed edits can be wrong. Owners reject freely, and rejected edits teach the review prompt what to skip.
- **Exec video churn.** Re-recording is expensive. Short clips per topic make a stale clip cheap to replace.
- **Competitor launches.** Should a competitor's launch (a price change, a new module) also trigger a review of the battlecard modules? Probably yes, scoped to competitive modules.
- **Grading fairness.** Role-play grades are a readiness signal, not a performance score. Keep a human in the loop for the final certification call.
