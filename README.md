# RampTime

**The onboarding agent for the Product Marketing OS.**

RampTime teaches every new hire the company, the market and their role, from the same
[Hivemind](https://github.com/jamesallgood99/hivemind) sources every other tool reads. Chloe, the
onboarding assistant, runs the course in Slack: she sends each hire what to read and watch next,
quizzes them in the thread, and answers their questions. New hires practice sales calls with synthetic
buyers who have their own personalities and get harder as the course goes on. After every launch,
RampTime checks the whole curriculum against what changed, drafts the edits for each module's owner,
and tells the people already on the team.

**[Open the live demo](https://jamesallgood99.github.io/ramptime/)** · Built by
[James Allgood](https://www.linkedin.com/in/jamesallgood) · [Read the PRD](docs/PRD.md)

![A launch review in RampTime: proposed edits to the personas, messaging, CEO video and ROI case after a CFO repositioning launch](docs/screenshot.png)

> Demo data only. Acme Corp and every person, competitor, customer and figure in this repo are
> fictional, and match the Hivemind demo.

## Why this exists

Onboarding courses are written once and then drift. The persona changes, pricing moves, a launch
reorders the pillars, and the course keeps teaching last quarter's story. New hires learn the old
version, then unlearn it on live calls. And the people already selling never hear about the change at
all.

RampTime ties every module to the sources it was built from. When a launch changes one of those
sources, the module goes into review. A launch isn't done until its curriculum is.

## What's in the demo

Built on the same design system as the [GTM Simulator](https://jamesallgood99.github.io/gtm-simulator/),
with the same project ribbon and a guided tour on first visit.

Use **Viewing as** at the top of the sidebar to switch between the PMM lead's view and any new hire's.

**As a new hire**

| View | What it shows |
| --- | --- |
| **Home** | Progress, what's next, the latest from Chloe, certification gates, buyer difficulty level, and your manager and buddy |
| **Chloe** | The Slack DM with Chloe: welcome, each module as it's sent, videos, quizzes you answer in the thread, a launch heads-up with a refresher question, nudges when you're stuck, and answers to your questions. Pass a quiz and your progress updates everywhere |
| **My path** | Every step on your path, in order, with what's done, what's ready, and when the rest arrives |
| **Buyers** | Sales calls with synthetic buyers. Pick a buyer, a scenario and any difficulty level you've unlocked, then get graded |

Progress you make as a new hire is saved in your browser. **Reset demo progress** clears it.

**As the PMM lead**

| View | What it shows |
| --- | --- |
| **Path builder** | Build an onboarding path for each kind of hire, step by step. See below |
| **Overview** | New hires ramping, modules waiting on a launch review, ramp time before and after, and who needs attention |
| **Curriculum** | 19 modules: founder story, industry history, personas, product/market fit, how we market, product demo, battlecards, pricing, proof, handoffs and roadmap, plus SDR, AE, AM and CS tracks. Exec videos (CEO, CTO, Head of People) come with timestamped transcripts |
| **People** | Each new hire's path, certification gates, role-play score, ramp milestones, and refreshers owed after a launch |
| **Chloe** | Her rules and schedule, and a preview of any new hire's thread |
| **Buyers** | Six synthetic buyers built from the Hivemind personas. Edit each one's personality (patience, skepticism, talkativeness, warmth), quirks and first line, and set the five-level difficulty ladder: what each level does and when it unlocks |
| **Ask** | Answers only from the approved curriculum for your role, with the modules cited. When it doesn't know, it says so and logs a gap |
| **Launches** | The launch-triggered review: proposed edits with before and after, owner approval, a ready check, and the "what changed" lesson for current staff |
| **Gaps** | Every question RampTime couldn't answer, counted and routed to the module's owner |

### The story in the demo

On Dec 12, Acme repositioned for CFOs: Hivemind's CFO persona moved predictable cost ahead of close
speed, the GTM Simulator found "Predictable cost" beat "Close faster" with CFOs by 18 points, and
Prospecting Agents saw CFO replies double with an overage-risk opener.

RampTime found six places in the curriculum the launch made wrong, including the persona lesson, the
pillar order, the ROI case and a line in the CEO's founder video. Two are approved and four are
waiting on their owners, so those modules show the current text with the proposed change beside it.
Five people who were already certified owe a refresher. An SDR's role-play lost points for opening a
CFO call with close speed.

## The path builder

PMM builds one path per kind of hire, and each new hire is assigned a path by role. Every step is one of five types:

| Step | What it holds |
| --- | --- |
| **Content** | A lesson written in the builder, or a module from the curriculum (which brings its lessons, quiz and launch reviews with it) |
| **Video** | A Vimeo, Google Drive, YouTube or Loom link. The builder recognizes the link and previews it; new hires watch it inside RampTime |
| **Document** | A Google Doc, Sheet, Slides deck or Drive file, with instructions on what to do with it |
| **Quiz** | Multiple-choice questions, the right answer, why it's right, and a pass mark |
| **Persona pitch** | A practice call with a synthetic buyer at a set difficulty. Two briefs: one tells the buyer what they're trying to do and what to hold back, the other tells the new hire their situation and goal. **Only the new hire's brief is ever shown to the new hire** |

Each step goes out on a trigger: **a number of days after the hire's start date**, or **when an earlier step is done**, plus an optional delay. Paths are assigned to one of three groups: non-sales, AEs, CSMs and AMs, and SDRs and BDRs. On the AE, CSM and AM path, a step can go to just some of those roles.

The demo has three paths:

- **Non-sales** (10 steps) for non-sales hires in product, engineering, finance, operations and People. It ends with a friendly two-minute pitch to a CFO at a dinner party.
- **SDRs and BDRs** (17 steps): foundations, a certification quiz, pricing, sequence templates, prospecting, a warm-up call and a level-3 certification call.
- **AEs, CSMs and AMs** (25 steps, 19 or 20 for each role): shared foundations and certification, then role-only steps: an ROI calculator and discovery for AEs, expansion for AMs, the implementation runbook for CSMs, and a certification call for each.

Chloe sends each step in Slack when its trigger fires, and the new hire's homepage and path show the same steps. Edits in the builder are saved in your browser.

## Buyers, personalities and difficulty

Every buyer starts from a Hivemind persona (CFO, Controller, AP Manager, CIO), so their pains and
buying criteria stay current. On top of that, each one has a personality: four sliders and a few
lines of quirks, like a CFO who hangs up on vague ROI talk or a Controller burned by a seven-month
implementation.

Difficulty rises as the course goes on:

| Level | Name | Unlocks | How the buyer behaves |
| --- | --- | --- | --- |
| 1 | Warm-up | Day one | Friendly, shares pain when asked, one easy objection |
| 2 | Realistic | 35% of the path | Shares pain only after a good question, one or two objections |
| 3 | Skeptical | 60% of the path | Asks for proof, two or three objections including price |
| 4 | Competitive | Core certification | Quotes a competitor's price, pushes on switching risk |
| 5 | Boardroom | Role certification | Interrupts, raises an internal blocker, wants the economic buyer in the next step |

Certification calls have to be run at level 3 or higher. Grading scores the rep's skill against the
current curriculum, not whether a level-5 buyer said yes.

## How the launch review works

1. **A launch is logged in Hivemind**, with the docs and claims it changed.
2. **RampTime maps it to modules.** Every module lists the Hivemind sources it depends on, and Claude
   also reads the full curriculum against the launch notes.
3. **Claude drafts edits** for every lesson, quiz answer and exec video line the launch made wrong.
   Exec videos get an on-screen note or a re-record request, never a rewritten quote.
4. **Owners approve or reject.** New hires never see the old text without the proposed change beside it.
5. **The launch closes** only when every edit is approved or rejected, and current staff get a
   "what changed" lesson with re-takes of the affected quiz questions.

There's no six-month review cycle. Every launch is the review.

## Run it

```bash
cd app
npm install
npm run dev
```

It opens on demo data, so it works without an API key. To talk to Chloe, call buyers and run launch reviews live,
open **Settings** and paste a [Claude API key](https://console.anthropic.com). The key stays in your
browser and goes only to `api.anthropic.com`.

**Deploy your own copy:** fork the repo, then go to **Settings → Pages** and set the source to
**GitHub Actions**. The included workflow publishes the app on every push to `main`.

The page loads Google Analytics and sends events for tab views, switching views, completed modules,
questions to Chloe, call grades and launch reviews. Change or remove the tag in `app/index.html`.

## Make it yours

Everything lives in `app/public/data/ramptime.json`:

- **`modules`**: your curriculum. Give each one an owner and the `sources` it depends on.
- **`certifications`**: the gates for each role, with pass marks and role-play scenarios.
- **`launches`**: your launches, with the docs and claims each one changed.
- **`buyers`**, **`traits`** and **`difficulty`**: your synthetic buyers, their personalities and the difficulty ladder.
- **`scenarios`** and **`personas`**: certification calls, and the persona data buyers are built on.
- **`paths`**: onboarding paths, their steps and triggers.
- **`chloe`**: her schedule and rules.
- **`people`**, **`ramp`**, **`gaps`**: your cohort, ramp metrics and unanswered questions.

## Repo layout

```
docs/PRD.md                 the product requirements
app/                        the React app (Vite)
  public/data/ramptime.json the demo curriculum, launches, people and gaps
  src/lib/agent.js          the prompts: Chloe and Ask, buyer replies, grading, launch review
  src/lib/paths.js          step types, link detection, triggers and each hire's schedule
  src/lib/chloe.js          builds each new hire's Slack thread from their path and progress
  src/lib/model.js          review state, paths, refreshers and progress
  src/components/           one file per view, plus the tour
```

## Let's talk

If launches are outrunning your enablement, or your new hires are learning last quarter's story,
I'd like to hear about it. I'm open to full-time marketing leadership roles and advisory work. Find me
on [LinkedIn](https://www.linkedin.com/in/jamesallgood).

## License

MIT. Use it, fork it, onboard your own team.
