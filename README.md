# RampTime

**The onboarding agent for the Product Marketing OS.**

RampTime teaches every new hire the company, the market and their role, from the same
[Hivemind](https://github.com/jamesallgood99/hivemind) sources every other tool reads. After every
launch, it checks the whole curriculum against what changed, drafts the edits for each module's owner,
and tells the people already on the team what changed.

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

| View | What it shows |
| --- | --- |
| **Overview** | New hires ramping, modules waiting on a launch review, ramp time before and after, and who needs attention |
| **Curriculum** | 19 modules: founder story, industry history, personas, product/market fit, how we market, product demo, battlecards, pricing, proof, handoffs and roadmap, plus SDR, AE, AM and CS tracks. Exec videos (CEO, CTO, Head of People) come with timestamped transcripts |
| **People** | Each new hire's path, certification gates, role-play score, ramp milestones, and refreshers owed after a launch |
| **Practice** | Role-play against AI buyers built from the Hivemind personas, graded on discovery, persona fit, objections, approved claims and next step |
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

It opens on demo data, so it works without an API key. To run Ask, Practice and launch reviews live,
open **Settings** and paste a [Claude API key](https://console.anthropic.com). The key stays in your
browser and goes only to `api.anthropic.com`.

**Deploy your own copy:** fork the repo, then go to **Settings → Pages** and set the source to
**GitHub Actions**. The included workflow publishes the app on every push to `main`.

The page loads Google Analytics and sends events for tab views, questions asked, role-play grades and
launch reviews. Change or remove the tag in `app/index.html`.

## Make it yours

Everything lives in `app/public/data/ramptime.json`:

- **`modules`**: your curriculum. Give each one an owner and the `sources` it depends on.
- **`certifications`**: the gates for each role, with pass marks and role-play scenarios.
- **`launches`**: your launches, with the docs and claims each one changed.
- **`scenarios`** and **`personas`**: role-play buyers, built from your persona docs.
- **`people`**, **`ramp`**, **`gaps`**: your cohort, ramp metrics and unanswered questions.

## Repo layout

```
docs/PRD.md                 the product requirements
app/                        the React app (Vite)
  public/data/ramptime.json the demo curriculum, launches, people and gaps
  src/lib/agent.js          the prompts: Ask, buyer replies, grading, launch review
  src/lib/model.js          review state, paths, refreshers and progress
  src/components/           one file per view, plus the tour
```

## Let's talk

If launches are outrunning your enablement, or your new hires are learning last quarter's story,
I'd like to hear about it. I'm open to full-time marketing leadership roles and advisory work. Find me
on [LinkedIn](https://www.linkedin.com/in/jamesallgood).

## License

MIT. Use it, fork it, onboard your own team.
