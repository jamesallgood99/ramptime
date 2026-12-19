// The RampTime agent: four jobs, each one Claude call from the browser.
// 1. Ask: answer a new hire's question from the curriculum only, or log a gap.
// 2. Practice: play the buyer in a role-play.
// 3. Grade: score a role-play transcript against the rubric and the approved claims.
// 4. Review: read a launch and propose edits to every module it makes out of date.

import { callClaude, toolInput, text } from './anthropic.js';

const lessonText = (m) => [
  `## ${m.title} [${m.id}] (owner: ${m.owner}, ${m.version})`,
  m.summary,
  ...m.lessons.map((l, i) => `Lesson ${i + 1}, ${l.title}: ${l.body}`),
  ...(m.video ? m.video.transcript.map((t) => `${m.video.who} video at ${t.t}: "${t.text}"`) : []),
].join('\n');

/** The curriculum a person may see: core modules plus their role's track. Restricted modules only for their roles. */
export function curriculumFor(data, role) {
  return data.modules.filter((m) => m.roles.includes('all') || m.roles.includes(role));
}

export async function runAsk({ settings, data, role, question, signal, name = 'RampTime', history = [] }) {
  const mods = curriculumFor(data, role);
  const system = `You are ${name}, the onboarding assistant at ${data.meta.company}${name === 'RampTime' ? '' : ', writing in a Slack DM. Be warm and brief, like a helpful colleague'}. You answer new hires' questions using ONLY the curriculum below. It is the approved source of truth.

Rules:
- If the curriculum answers the question, answer in 2 to 4 plain sentences and cite the module ids you used.
- If it doesn't, say so plainly, don't guess, and set answered to false. A wrong answer from onboarding becomes a wrong answer in front of a customer.
- Never invent numbers, customers, dates or roadmap commitments.
- Comp, benefits and HR policy questions go to the People team.

Curriculum for a ${role} hire:
${mods.map(lessonText).join('\n\n')}`;
  const res = await callClaude({
    apiKey: settings.apiKey, model: settings.model, system, signal, maxTokens: 800,
    messages: [...history, { role: 'user', content: question }],
    tools: [{
      name: 'answer',
      description: 'Return the answer to the new hire.',
      input_schema: {
        type: 'object',
        properties: {
          answered: { type: 'boolean', description: 'True only if the curriculum supports the answer.' },
          answer: { type: 'string' },
          cites: { type: 'array', items: { type: 'string' }, description: 'Module ids used.' },
          suggested_module: { type: 'string', description: 'If not answered: the module id where the answer should live.' },
        },
        required: ['answered', 'answer', 'cites'],
      },
    }],
    toolChoice: { type: 'tool', name: 'answer' },
  });
  return toolInput(res, 'answer');
}

const traitWord = (v) => (v >= 75 ? 'very high' : v >= 55 ? 'fairly high' : v >= 35 ? 'moderate' : 'low');

function buyerSystem(data, buyer, scenario, level) {
  const persona = data.personas?.[buyer.persona];
  const lvl = data.difficulty.find((l) => l.level === level) ?? data.difficulty[0];
  const traits = data.traits.map((t) => `- ${t.label}: ${traitWord(buyer.traits[t.id])} (${buyer.traits[t.id]}/100; low = ${t.low.toLowerCase()}, high = ${t.high.toLowerCase()})`).join('\n');
  return `You are playing a buyer in a sales training role-play. Stay in character. Never mention that this is training or that you are an AI.

You are ${buyer.name}, ${buyer.title} at ${buyer.company} (${buyer.about}).
Situation: ${scenario.setup}
What you won't volunteer unless the rep asks a good question: ${scenario.hidden}

Your personality:
${traits}
Quirks: ${buyer.quirks}
${persona ? `What your role cares about: ${persona.pains.join('; ')}. You buy on: ${persona.criteria.join(', ')}.` : ''}

Difficulty level ${lvl.level} of 5, "${lvl.name}": ${lvl.behavior}

Keep replies to 1 to 3 sentences, in your own voice. Reward good discovery with real information. If the rep earns it, agree to a concrete next step; if not, don't.`;
}

export async function runBuyerReply({ settings, data, buyer, scenario, level, transcript, signal }) {
  const messages = transcript.map((t) => ({ role: t.role === 'rep' ? 'user' : 'assistant', content: t.text }));
  if (messages[0]?.role === 'assistant') messages.unshift({ role: 'user', content: '(The call connects.)' });
  const res = await callClaude({ apiKey: settings.apiKey, model: settings.model, system: buyerSystem(data, buyer, scenario, level), messages, maxTokens: 300, signal });
  return text(res);
}

export async function runGrade({ settings, data, scenario, level, transcript, signal }) {
  const claims = data.modules.find((m) => m.id === 'claims-rules');
  const persona = data.modules.find((m) => m.id === 'personas');
  const track = data.modules.filter((m) => m.roles.includes(scenario.role) && m.roles[0] !== 'all');
  const system = `You grade sales role-plays for new hires at ${data.meta.company}. Be fair and specific, like a good sales manager. A typical first attempt scores 55 to 75.

Score each rubric item 0 to 100:
${data.rubric.map((r) => `- ${r.id}: ${r.label}. ${r.what}`).join('\n')}

Grade against the CURRENT curriculum, which beats anything the rep may have learned before:
${[persona, claims, ...track].filter(Boolean).map(lessonText).join('\n\n')}

Scenario: ${scenario.title}. Goal: ${scenario.goal}
The buyer was set to difficulty level ${level} of 5. Grade the rep's skill, not the outcome: a harder buyer can refuse a good rep.`;
  const res = await callClaude({
    apiKey: settings.apiKey, model: settings.model, system, signal, maxTokens: 1200,
    messages: [{ role: 'user', content: `Transcript:\n${transcript.map((t) => `${t.role === 'rep' ? 'REP' : 'BUYER'}: ${t.text}`).join('\n')}` }],
    tools: [{
      name: 'grade',
      description: 'Return the grade.',
      input_schema: {
        type: 'object',
        properties: {
          overall: { type: 'integer' },
          scores: { type: 'object', properties: Object.fromEntries(data.rubric.map((r) => [r.id, { type: 'integer' }])), required: data.rubric.map((r) => r.id) },
          notes: { type: 'array', items: { type: 'object', properties: { kind: { type: 'string', enum: ['good', 'miss'] }, text: { type: 'string' } }, required: ['kind', 'text'] } },
          verdict: { type: 'string', description: 'One sentence: pass or not, and what to do on the next run.' },
        },
        required: ['overall', 'scores', 'notes', 'verdict'],
      },
    }],
    toolChoice: { type: 'tool', name: 'grade' },
  });
  return toolInput(res, 'grade');
}

export async function runLaunchReview({ settings, data, launch, notes, signal }) {
  const system = `You keep ${data.meta.company}'s onboarding curriculum true after every launch. Read the launch, then find every place in the curriculum that the launch makes wrong, out of date or contradictory. Check lessons, quiz answers and exec video transcripts.

For each one, propose a replacement in the curriculum's own plain style. Quote the current text exactly in "before". For exec videos, don't rewrite what the person said: propose an on-screen note or a re-record. Skip anything the launch doesn't affect. Don't invent numbers the launch doesn't give.

Curriculum:
${data.modules.map(lessonText).join('\n\n')}`;
  const res = await callClaude({
    apiKey: settings.apiKey, model: settings.model, system, signal, maxTokens: 3000,
    messages: [{ role: 'user', content: `Launch: ${launch.name} (${launch.date}, ${launch.kind})\n\n${notes || launch.summary}` }],
    tools: [{
      name: 'review',
      description: 'Return proposed curriculum edits.',
      input_schema: {
        type: 'object',
        properties: {
          reviews: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                module: { type: 'string', description: 'Module id' },
                where: { type: 'string', description: 'Lesson, quiz question or video timestamp' },
                issue: { type: 'string' },
                before: { type: 'string' },
                after: { type: 'string' },
              },
              required: ['module', 'where', 'issue', 'before', 'after'],
            },
          },
          what_changed: { type: 'array', items: { type: 'string' }, description: '2 to 4 bullets for the "what changed" lesson sent to current staff.' },
        },
        required: ['reviews', 'what_changed'],
      },
    }],
    toolChoice: { type: 'tool', name: 'review' },
  });
  return toolInput(res, 'review');
}
