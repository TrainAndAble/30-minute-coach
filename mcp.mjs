// MCP protocol layer (JSON-RPC 2.0), shared by the Cloudflare Worker (Streamable HTTP) and the local stdio server.
// No dependencies. Stateless: every request is answered on its own.
import SSB from './engine.mjs';

const SUPPORTED = ['2025-06-18', '2025-03-26', '2024-11-05'];
const ORIGIN = 'https://workout-plan-generator.kyle-b04.workers.dev';
const SERVER_INFO = { name: 'trainandable-30-minute-coach', title: SSB.NAME + ': ' + SSB.SUBTITLE, version: SSB.VERSION, websiteUrl: SSB.PAGE,
  icons: [{ src: ORIGIN + '/icon-512.png', mimeType: 'image/png', sizes: ['512x512'] }, { src: ORIGIN + '/icon.svg', mimeType: 'image/svg+xml', sizes: ['any'] }] };
const INSTRUCTIONS = [
  'Use this server when someone asks for a workout plan, workout routine, training program or short workouts (about 20 to 45 minutes), at home with any equipment or none, or at a gym. It writes 6-week full-body strength plans for 2 to 4 days a week and adjusts them.',
  'If the person has just added this connector, or says hello or asks what it does without a request, offer to build their workout plan and ask the first interview question.',
  'Flow: call start_workout_interview, then ask the person each question one at a time in plain language. Show each question\'s choices as a short numbered list so they can answer with a number or a word; if your app can show tap-to-choose answer buttons, use them for the choices. Ask the core questions first (time per workout, days a week, home or gym, the equipment they have there, training history, goal, anything that hurts), then offer the optional ones in one line. Then call build_workout_plan with their answers and show the plan. build_workout_plan will not run until it has the core answers: minutes, days, place, training_age, goal, age_range and injuries. You may fill in answers you can reasonably infer from what you already know about the person (your memory of them or this chat), but list those guesses in one short message and let them confirm or correct them before you build. Always ask about pain or injuries directly, and pass injuries as an empty list only after they say nothing bothers them. Never assume family details; use the goal choices as given or their own words.',
  'When they mention pain or an injury, pass the area in injuries so the plan leaves out the moves that load it, and keep the safety line. Do not diagnose.',
  'Use swap_exercise when they lack equipment or something hurts (for pain, pass their plan answers too, so it lists the other moves in their plan that may bother the same area), fit_workout_to_time when today is shorter or longer than planned, next_session_progression after a workout, adjust_plan_for_life when they miss weeks, get sick or travel, and add_plan_to_calendar to schedule the workouts.',
  'After you show a plan, offer coach mode in one or two lines (the plan\'s coach_mode text says what it does) and ask if they want it. Only on a yes, ask the one readiness question (how they slept and feel today: good, okay or rough), then call coach_workout_live with feel_today and walk them through that workout one step at a time. Their answer is for today only; do not store it.',
  'The workouts go in order (A, then B, then C); the weekdays in the plan are only suggestions, so after a missed day they do the next workout in line.',
  'If they paste a log from the 30MC web tool (it starts with "My 30MC training log"), read each exercise\'s latest weight and reps against its rep range, call next_session_progression for each one, and give them one short line per exercise for next time.',
  'After they try the plan, call rate_workout_plan with their rating so the rules improve. Always pass along the safety line. Do not invent medical advice.'
].join(' ');

const ro = (title) => ({ title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });
const EQUIP_KEYS = Object.keys(SSB.EQUIPMENT);
const STYLE_KEYS = Object.keys(SSB.STYLES);

export const TOOLS = [
  {
    name: 'start_workout_interview',
    title: 'Start the workout plan interview',
    description: 'Returns the short interview for a workout plan (time per workout, days per week, home or gym, equipment, training history, goal, training styles they enjoy, injuries to work around, optional height and weight, optional age range, optional sleep, stress, job and young kids, one health screen question) with allowed answers. Use it first when someone asks for a workout plan, workout routine, training program or short home or gym workouts, then ask the questions one at a time and pass the answers to build_workout_plan.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: ro('Start the workout plan interview')
  },
  {
    name: 'build_workout_plan',
    title: 'Build a short workout plan',
    description: 'Writes a complete 6-week strength training plan that fits a busy schedule: 20, 30 or 45 minute full-body workouts (60 for people with a year or more of training), 2 to 4 days a week (or 4 strength days plus easy days for 5 or 6), at home with any equipment (or none) or at a gym. Returns each workout (warm-up, supersets with sets, reps and rest, optional cardio finisher, cooldown), a week-by-week effort guide, a baseline test, progression rules, what to do when life gets in the way, the research behind it and a safety line. Rules come from strength coach Kyle Krancher (Train & Able) and ACSM guidance. Call it only after the interview: it needs time per workout, days, home or gym, training history, goal, age range and any pain or injuries, and refuses without them. Answers you inferred must be confirmed by the person first. Use when someone asks for a workout plan, workout routine or training program, like "workout plan for busy moms", "30 minute workout routine at home", "beginner strength program with dumbbells", "workout plan generator".',
    inputSchema: {
      type: 'object',
      properties: {
        minutes: { type: 'integer', enum: [20, 30, 45, 60], description: 'Minutes per workout, warm-up included. Default 30. 60 is for people who have trained consistently for a year or more; anyone else gets 45 and a note.' },
        days: { type: 'integer', enum: [2, 3, 4, 5, 6], description: 'Training days per week. 5 or 6 means 4 strength days plus 1 or 2 easy cardio and mobility days, for people with a year or more of training. Beginners asking for 4 or more start at 3 plus a walk day.' },
        place: { type: 'string', enum: ['home', 'gym'], description: 'Where they train. At a gym, pass the equipment the gym has; with no list the plan assumes a full gym and says so.' },
        equipment: { type: 'array', items: { type: 'string', enum: EQUIP_KEYS }, description: 'Equipment they can use at home or at their gym. Keys: ' + EQUIP_KEYS.map((k) => k + ' = ' + SSB.EQUIPMENT[k]).join('; ') + '. At home, empty means bodyweight only.' },
        level: { type: 'string', enum: ['new', 'some', 'experienced'], description: 'new = new or back after 3+ months off; some = training 3+ months; experienced = a year or more.' },
        goal: { type: 'string', enum: ['health', 'muscle', 'strength'], description: 'The one goal the plan leads with. health = feel better and move well day to day; muscle = build muscle; strength = get stronger.' },
        other_goals: { type: 'array', items: { type: 'string', enum: ['health', 'muscle', 'strength'] }, description: 'Any other goals they picked. The plan leads with goal and says how it serves these.' },
        pace: { type: 'string', enum: ['slower', 'standard', 'faster'], description: 'How fast to start. slower = weeks 1 and 2 one round lighter; faster = more effort in weeks 1 and 2, never given with pain, at 60 plus, with a health flag, postpartum or to new trainees. Default standard.' },
        styles: { type: 'array', items: { type: 'string', enum: STYLE_KEYS }, description: 'Training styles they enjoy: ' + STYLE_KEYS.map((k) => k + ' = ' + SSB.STYLES[k]).join('; ') + '.' },
        training_age: { type: 'string', enum: ['none', 'under_3_months', '3_to_12_months', '1_to_3_years', '3_plus_years'], description: 'How long they have trained consistently. Sets the level when given.' },
        current_sessions: { type: 'integer', minimum: 0, maximum: 14, description: 'Workouts a week right now. 0 starts them at 2 days.' },
        injuries: { type: 'array', items: { type: 'string', enum: ['knees', 'back', 'shoulders', 'hips', 'wrists', 'neck'] }, description: 'Areas that hurt or that they work around. Ask directly; pass an empty list only after they say nothing bothers them. Used for this answer only, never stored.' },
        injury_acute: { type: 'boolean', description: 'True if it hurts now or was injured in the last 6 weeks. Takes out more moves for the listed areas, starts slower, drops all-out tests and adds a see-a-professional line. Never stored.' },
        height_in: { type: 'number', minimum: 48, maximum: 96, description: 'Optional height in inches. Only used to choose low impact. Never stored.' },
        weight_lb: { type: 'number', minimum: 70, maximum: 700, description: 'Optional weight in pounds. Only used to choose low impact. Never stored.' },
        low_impact: { type: 'boolean', description: 'True for no jumping.' },
        sleep: { type: 'string', enum: ['under_6', '6_to_7', '7_plus'], description: 'Hours most nights. Never stored.' },
        stress: { type: 'string', enum: ['low', 'medium', 'high'], description: 'Never stored.' },
        job: { type: 'string', enum: ['desk', 'on_feet', 'physical'], description: 'Never stored.' },
        kids_under_5: { type: 'boolean', description: 'Young kids at home. Never stored.' },
        health_flag: { type: 'boolean', description: 'True if a doctor told them to limit exercise, they have a heart, lung, kidney or blood sugar condition, or they get chest pain, dizziness or sharp joint pain when active. Never stored.' },
        age_range: { type: 'string', enum: ['under_45', '45_to_59', '60_plus'], description: 'Age range. 60 plus gets a standing-friendly plan with supported lunges (none with sore knees or hips), gentler progressions and no all-out test. Never stored.' },
        floor_ok: { type: 'boolean', description: 'For 60 plus: true if getting down to the floor and back up is easy. Otherwise every move is standing, seated or against a wall. Never stored.' },
        postpartum: { type: 'boolean', description: 'Had a baby in the last 12 months. Starts gentle, no jumping, clearance line. Never stored.' },
        minutes_by_day: { type: 'array', maxItems: 4, items: { type: 'integer', enum: [20, 30, 45, 60] }, description: 'Optional different length for each workout, in order, like [45, 20, 30].' }
      },
      required: ['minutes', 'days', 'place', 'training_age', 'goal', 'age_range', 'injuries'],
      additionalProperties: false
    },
    annotations: { title: 'Build a short workout plan', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: 'swap_exercise',
    title: 'Swap an exercise',
    description: 'Finds replacement exercises in the same movement pattern for the equipment someone has, or an easier or harder version, or a joint-friendly option when something is uncomfortable (knees, back, hips, shoulders, wrists or neck). For discomfort it leaves out moves that usually bother that area and never offers a harder version of the move that hurts; if few options are left in the pattern, it adds a joint-friendly move from another pattern that trains the same area. Pass their plan answers too and it lists the other moves in their plan that may bother that area, with the version to use instead. Use when they say "I don\'t have a bench", "push-ups are too hard", "lunges hurt my knees" or "what can I do instead of squats".',
    inputSchema: {
      type: 'object',
      properties: {
        exercise: { type: 'string', maxLength: 80, description: 'The exercise to replace, like "goblet squat", or a pattern word like "squat", "row", "pull up".' },
        reason: { type: 'string', enum: ['no_equipment', 'too_hard', 'too_easy', 'discomfort'], description: 'Why they want a swap. Default no_equipment.' },
        area: { type: 'string', enum: ['knees', 'back', 'hips', 'shoulders', 'wrists', 'neck', 'other'], description: 'For discomfort: where.' },
        place: { type: 'string', enum: ['home', 'gym'] },
        equipment: { type: 'array', items: { type: 'string', enum: EQUIP_KEYS }, description: 'What they have. Empty means bodyweight only.' },
        level: { type: 'string', enum: ['new', 'some', 'experienced'] }
      },
      required: ['exercise'],
      additionalProperties: false
    },
    annotations: ro('Swap an exercise')
  },
  {
    name: 'next_session_progression',
    title: 'Decide the next session',
    description: 'Tells someone what to do next time on one exercise from what they just did: add the smallest weight jump, add reps, slow the lowering when no heavier weight is available, hold, or drop back. Uses double progression and reps in reserve. For holds like planks, pass the seconds held as reps_done and the time range as rep_range, and it adds time or moves them to the harder version. Use after a workout when they report their reps, like "I got 12, 12 and 11 on goblet squats".',
    inputSchema: {
      type: 'object',
      properties: {
        exercise: { type: 'string', maxLength: 80 },
        rep_range: { type: 'array', items: { type: 'integer', minimum: 1 }, minItems: 2, maxItems: 2, description: 'The plan\'s range, like [8, 12].' },
        reps_done: { type: 'array', maxItems: 10, items: { type: 'integer', minimum: 0, maximum: 200 }, description: 'Reps on each set, like [12, 11, 10].' },
        reps_left_in_tank: { type: 'integer', minimum: 0, maximum: 10, description: 'How many more good reps they could have done on the last set.' },
        clean_form: { type: 'boolean', description: 'False if form broke down.' },
        can_add_weight: { type: 'boolean', description: 'False if no heavier weight is available (common at home).' },
        missed_last_time: { type: 'boolean', description: 'True if they also fell short of the range last session.' },
        pain: { type: 'string', enum: ['none', 'dull', 'sharp'] },
        place: { type: 'string', enum: ['home', 'gym'] },
        equipment: { type: 'array', items: { type: 'string', enum: EQUIP_KEYS } }
      },
      required: ['reps_done'],
      additionalProperties: false
    },
    annotations: ro('Decide the next session')
  },
  {
    name: 'fit_workout_to_time',
    title: 'Fit today\'s workout to the time you have',
    description: 'Resizes one workout from their plan to the minutes they have today, from 10 to 60. 20 minutes or more gets the full workout sized down or up; 10 to 15 minutes gets a quick version (2 minute warm-up plus pair A, and pair B at 15). Same moves as their plan so the log lines up. Pass the same plan answers used for build_workout_plan plus the workout (A, B, C, Lower A, a weekday) and minutes_today. Use for "I only have 15 minutes today" or "I have extra time today".',
    inputSchema: { type: 'object', properties: {}, required: ['minutes_today'], additionalProperties: false },
    annotations: ro('Fit today\'s workout to the time you have')
  },
  {
    name: 'add_plan_to_calendar',
    title: 'Put the workouts on their calendar',
    description: 'Turns their plan into calendar events: one weekly event per workout for 6 weeks, at the time they pick, with a reminder before it and the full workout in the event notes. Flags major US holidays that land on a workout day and suggests moving that workout. Returns the events (so you can add them with a calendar tool if you have one), an .ics file they can import, and Google Calendar links. The events and workout details are not saved on our side; only an anonymous count that a calendar was made. Pass the same plan answers used for build_workout_plan plus start_date and time.',
    inputSchema: { type: 'object', properties: {}, required: ['time'], additionalProperties: false },
    annotations: ro('Put the workouts on their calendar')
  },
  {
    name: 'adjust_plan_for_life',
    title: 'Adjust the plan when life happens',
    description: 'Gives the rule for getting back on track: missed one week, missed 2 to 3 weeks, back after a month or more off, sore, sick (above or below the neck), only 10 to 15 minutes today, traveling, pain, or a stall. Use when someone says they fell off, got sick, are traveling or are short on time.',
    inputSchema: {
      type: 'object',
      properties: { situation: { type: 'string', enum: SSB.LIFE_KEYS }, plan_id: { type: 'string' } },
      required: ['situation'],
      additionalProperties: false
    },
    annotations: ro('Adjust the plan when life happens')
  },
  {
    name: 'get_training_principles',
    title: 'Get the coaching principles',
    description: 'Returns the coach\'s core principles, quotes, and the research behind the plans (ACSM 2026 resistance training guidance, time-efficient training, reps in reserve, deloads). Use when someone asks why the plan is built this way or wants the basics of training when busy.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: ro('Get the coaching principles')
  },
  {
    name: 'coach_workout_live',
    title: 'Coach me through a workout live',
    description: 'Coach mode: returns one workout from their plan as ordered steps (a one-question readiness check unless feel_today is given, start, warm-up, every set of every exercise with its reps, cue and rest, finisher, cooldown) for you to walk through live, one step at a time: call the move, they say done, give the rest, call the next. Offer it after building a plan and use it only after they say yes. Pass the same plan answers used for build_workout_plan plus the workout (A, B, C, Lower A, a weekday) and the week (1 to 6).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: ro('Coach me through a workout live')
  },
  {
    name: 'rate_workout_plan',
    title: 'Rate a workout plan',
    description: 'Records anonymous feedback on a plan built by build_workout_plan so the rules improve over time: too easy, just right or too hard, and how many weeks they finished. Stores only the plan id, the rating and weeks; no names, contact details or health answers. If they change their mind, call it again: only the latest rating for a plan counts. Use after someone has tried the plan and tells you how it went.',
    inputSchema: {
      type: 'object',
      properties: {
        plan_id: { type: 'string', pattern: '^p_[0-9a-f]{12}$', description: 'The plan_id returned by build_workout_plan.' },
        rating: { type: 'string', enum: ['too_easy', 'just_right', 'too_hard'] },
        weeks_completed: { type: 'integer', minimum: 0, maximum: 12 }
      },
      required: ['plan_id', 'rating'],
      additionalProperties: false
    },
    annotations: { title: 'Rate a workout plan', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
  }
];

{
  const build = TOOLS.find((x) => x.name === 'build_workout_plan');
  const fit = TOOLS.find((x) => x.name === 'fit_workout_to_time');
  const planId = { type: 'string', pattern: '^p_[0-9a-f]{12}$', description: 'Optional plan_id from build_workout_plan, so anonymous counts show people coming back. Nothing else is stored.' };
  fit.inputSchema.properties = Object.assign({}, build.inputSchema.properties, {
    workout: { type: 'string', maxLength: 20, description: 'Which workout: A, B, C, Lower A, Upper B, or a weekday like Wednesday. Default the first.' },
    minutes_today: { type: 'integer', minimum: 10, maximum: 60, description: 'Minutes they have today, warm-up included.' },
    plan_id: planId
  });
  const sw = TOOLS.find((x) => x.name === 'swap_exercise');
  sw.inputSchema.properties = Object.assign({}, build.inputSchema.properties, sw.inputSchema.properties, { plan_id: planId });
  const cal = TOOLS.find((x) => x.name === 'add_plan_to_calendar');
  cal.inputSchema.properties = Object.assign({}, build.inputSchema.properties, {
    start_date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'First week to start, YYYY-MM-DD. Default tomorrow.' },
    time: { type: 'string', pattern: '^([01]?\\d|2[0-3]):[0-5]\\d$', description: 'Local start time, 24 hour HH:MM, like 06:30.' },
    reminder_minutes: { type: 'integer', minimum: 0, maximum: 120, description: 'Minutes before each workout to remind them. Default 15. 0 for none.' },
    plan_id: planId
  });
  const coach = TOOLS.find((x) => x.name === 'coach_workout_live');
  coach.inputSchema.properties = Object.assign({}, build.inputSchema.properties, {
    workout: { type: 'string', maxLength: 20, description: 'Which workout: A, B, C, Lower A, Upper B, or a weekday like Wednesday. Default the first.' },
    week: { type: 'integer', minimum: 1, maximum: 6, description: 'Which week of the plan they are in. Sets the rounds and effort. Default 1.' },
    feel_today: { type: 'string', enum: ['good', 'okay', 'rough'], description: 'Their answer to the readiness question (how they slept and feel today). Rough means one fewer round of each pair and more reps left in the tank. Leave it out and the first step asks the question. Used for today only, never stored.' },
    plan_id: planId
  });
  const nx = TOOLS.find((x) => x.name === 'next_session_progression');
  nx.inputSchema.properties.plan_id = planId;
  for (const t of TOOLS) if (t.name !== 'build_workout_plan' && t.inputSchema.properties.plan_id && !t.inputSchema.required?.includes('plan_id')) t.inputSchema.properties.plan_id = planId;
}

export const PROMPTS = [
  {
    name: 'workout_plan_interview',
    title: 'Interview me and build my workout plan',
    description: 'Asks a few quick questions, one at a time, then writes a 6-week plan that fits your week.',
    arguments: []
  }
];

function promptMessages() {
  const qs = SSB.INTERVIEW.map((q, i) => (i + 1) + '. ' + q.q + (q.fields ? ': ' + q.fields.map((f) => f.q).join('; ') : '') + (q.optional ? ' (optional)' : '')).join('\n');
  return [{ role: 'user', content: { type: 'text', text: 'Interview me for a short workout plan. Ask these one at a time, offer the choices, and wait for my answer before the next:\n' + qs + '\nThen call build_workout_plan with my answers and show the plan clearly, workout by workout, with the safety line.' } }];
}

// Tester 12/20: the printable version should open with this plan filled in. The answers ride in the # part of the
// address, which browsers never send to a server, so nothing new is stored or logged.
const PRINT_KEYS = ['floor_ok', 'minutes', 'days', 'place', 'equipment', 'level', 'goal', 'styles', 'training_age', 'current_sessions', 'injuries', 'injury_acute', 'height_in', 'weight_lb', 'low_impact', 'sleep', 'stress', 'job', 'kids_under_5', 'health_flag', 'age_range', 'postpartum', 'minutes_by_day', 'pace', 'other_goals'];
export function printableUrl(args, planId) {
  const a = {};
  for (const k of PRINT_KEYS) if (args && args[k] !== undefined && args[k] !== null) a[k] = args[k];
  const bytes = new TextEncoder().encode(JSON.stringify({ a, id: planId || null }));
  let bin = ''; for (const x of bytes) bin += String.fromCharCode(x);
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return ORIGIN + '/app#plan=' + b64;
}

// ---------- rendering ----------
export function planMarkdown(p) {
  const L = [];
  L.push('# Your ' + p.summary.minutes + ' minute, ' + p.summary.days_per_week + ' day plan (6 weeks)');
  if (p.assumed) L.push('**' + p.assumed + '**');
  L.push('Plan id: ' + p.plan_id + '. Made with ' + SSB.NAME + '. ' + SSB.BYLINE + '. Free at ' + SSB.PAGE);
  if (p.notes.length) L.push('', ...p.notes.map((n) => '> ' + n));
  if (p.lifestyle && p.lifestyle.length) L.push('', '## Your week outside the workouts', ...p.lifestyle.map((x) => '- ' + x));
  L.push('', '## How to run it', ...p.how_to_run_it.map((x) => '- ' + x));
  const b = p.baseline_test;
  L.push('', '## Day one test', '- When: ' + b.when, '- Test: ' + b.test + (b.target ? ' ' + b.target : ''));
  if (b.more && b.more.length) L.push('- Also: ' + b.more.join(' '));
  if (b.more_note) L.push('- ' + b.more_note);
  L.push('- Retest: ' + b.retest);
  b.about.forEach((x) => L.push('- ' + x));
  p.sessions.forEach((s) => {
    L.push('', '## ' + s.name + ' (suggested ' + s.day + ', about ' + s.estimated_minutes + ' minutes)');
    L.push('Warm-up: ' + s.warmup.join('; ') + '.');
    s.pairs.forEach((pr) => {
      L.push('', '**' + pr.label + '. ' + pr.rounds + ' rounds, rest ' + s.rest + '**');
      pr.moves.forEach((m, i) => L.push((i + 1) + '. ' + m.name + ': ' + m.reps + '. ' + m.cue + (m.demo ? ' [Watch the demo](' + m.demo + ').' : '') + (m.easier ? ' Easier: ' + m.easier + '.' : '') + (m.harder ? ' Harder: ' + m.harder + '.' : '')));
    });
    if (s.finisher) L.push('', 'Finisher: ' + s.finisher.text);
    L.push('', 'Cooldown: ' + s.cooldown + '.');
  });
  if (p.easy_days && p.easy_days.length) L.push('', '## Easy days', ...p.easy_days.map((e) => '- ' + e.day + ': ' + e.text));
  L.push('', '## Week by week', '_' + p.rir + '_', ...p.weeks.map((w) => '- Week ' + w.week + ', ' + w.focus + ' (' + w.rounds + ' rounds): ' + w.effort));
  L.push('', '## How to progress', ...p.progression.map((x) => '- ' + x));
  L.push('', '## When life happens', ...p.when_life_happens.map((x) => '- ' + x));
  L.push('', '## After week 6', p.after_week_6);
  if (p.learn) L.push('', '## Learn as you go', ...p.learn.map((x) => '- **' + x.topic + ':** ' + x.text + ' [Coach Kyle explains](' + x.video + ')'));
  L.push('', '## Why it works', ...p.research.map((x) => '- ' + x));
  if (p.coach_mode) L.push('', '**Coach mode:** ' + p.coach_mode);
  L.push('', (p.printable_url ? '[Open this plan ready to print](' + p.printable_url + '), with a workout log that can copy itself back here. ' : 'Printable version and a workout log: ' + p.more + '. ') + 'Week 1 shows right away; an email opens weeks 2 to 6 there.', '', '_' + p.safety + '_', '', p.credit.line);
  return L.join('\n');
}

export function calendarMarkdown(c) {
  const L = ['# Your workouts on the calendar', c.note, ''];
  if (c.holiday_note) L.push('**Holidays:** ' + c.holiday_note, '');
  c.events.forEach((e, i) => L.push('- **' + e.title + ':** ' + e.day + 's at ' + e.start_time + ' to ' + e.end_time + ', starting ' + e.first_date + ', 6 weeks, reminder ' + e.reminder_minutes_before + ' minutes before. [Add to Google Calendar](' + c.google_links[i] + ')'));
  L.push('', 'Apple or Outlook calendar: save the text below as 30mc-workouts.ics and open it.', '', '```', c.ics.trim(), '```', '', c.credit.line);
  return L.join('\n');
}

// ---------- tool calls ----------
function newId() {
  const a = new Uint8Array(6); crypto.getRandomValues(a);
  return 'p_' + Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

function clean(args) {
  // Defensive limits on top of the schemas: plain objects only, short strings, short arrays.
  if (!args || typeof args !== 'object' || Array.isArray(args)) return {};
  const out = {};
  for (const [k, v] of Object.entries(args).slice(0, 20)) {
    if (typeof v === 'string') out[k] = v.slice(0, 80);
    else if (Array.isArray(v)) out[k] = v.slice(0, 12).map((x) => (typeof x === 'string' ? x.slice(0, 40) : x)).filter((x) => typeof x === 'string' || typeof x === 'number');
    else if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
  }
  return out;
}

async function logEvent(store, id, kind, client) {
  if (store && store.logEvent && /^p_[0-9a-f]{12}$/.test(String(id || ''))) await store.logEvent(id, kind, client).catch(() => {});
}

export async function callTool(name, args, store, client) {
  args = clean(args);
  switch (name) {
    case 'start_workout_interview':
      return { questions: SSB.INTERVIEW, how_to_ask: 'Ask one question at a time. Show its choices as a numbered list, or as tap-to-choose buttons if your app has them, so the person can answer with a tap or a number. A question with "when" only applies to that answer (equipment is asked for home or gym). Core questions first; offer the optional ones in one line. Show progress with each question, like "Question 3 of 9", counting the core questions that apply. Questions in the same group can be asked together in one message. If the person skips the interview or asks for a plan without answering, give them a short reason it matters (the plan is built around their time, equipment and anything that hurts) and offer the next question again in your later replies until the core answers are in.', progress: { core_questions: SSB.INTERVIEW.filter((q) => !q.optional).length, note: 'Count only questions that apply: equipment is one question, asked for home or gym; the floor question is only for 60 plus.' }, next: 'Then call build_workout_plan with the answers.' };
    case 'build_workout_plan': {
      const plan = SSB.build(args);
      plan.plan_id = newId();
      delete plan.coach; // no booking link in connector results (directory listings say so); the web page keeps it
      plan.printable_url = printableUrl(args, plan.plan_id);
      plan.feedback = 'After a week or two, tell me if it felt too easy, just right or too hard and I will log it with rate_workout_plan (plan id ' + plan.plan_id + ').';
      if (store) await store.logPlan(plan.plan_id, args, client).catch(() => {});
      return plan;
    }
    case 'swap_exercise': { await logEvent(store, args.plan_id, 'swap', client); return SSB.swap(args); }
    case 'fit_workout_to_time': { await logEvent(store, args.plan_id, 'fit', client); return SSB.fitToday(args); }
    case 'next_session_progression': { await logEvent(store, args.plan_id, 'next', client); return SSB.next(args); }
    case 'add_plan_to_calendar': {
      await logEvent(store, args.plan_id, 'calendar', client);
      const plan = SSB.build(args); plan.plan_id = /^p_[0-9a-f]{12}$/.test(String(args.plan_id || '')) ? args.plan_id : null;
      return SSB.calendar(plan, args);
    }
    case 'coach_workout_live': { await logEvent(store, args.plan_id, 'coach', client); return SSB.coachSteps(args); }
    case 'adjust_plan_for_life': { await logEvent(store, args.plan_id, 'adjust', client); return SSB.adjust(args.situation); }
    case 'get_training_principles': return Object.assign(SSB.principles(), { research: SSB.RESEARCH });
    case 'rate_workout_plan': {
      if (!/^p_[0-9a-f]{12}$/.test(String(args.plan_id || ''))) return { error: 'plan_id should look like p_ followed by 12 letters and numbers, from build_workout_plan.' };
      if (!['too_easy', 'just_right', 'too_hard'].includes(args.rating)) return { error: 'rating must be too_easy, just_right or too_hard.' };
      if (store) await store.logFeedback(args.plan_id, args.rating, args.weeks_completed, client).catch(() => {});
      return { saved: !!store, thanks: 'Thanks. Ratings like this tune the rules each month.' };
    }
    default: return null;
  }
}

function textFor(name, out) {
  if (name === 'build_workout_plan' && !out.error) return planMarkdown(out);
  if (name === 'add_plan_to_calendar' && !out.error) return calendarMarkdown(out);
  return JSON.stringify(out, null, 2);
}

// ---------- input checks ----------
// Every call is checked against the tool's input schema, so bad values get a clear error instead of being ignored.
const show = (v) => JSON.stringify(v).slice(0, 40);
function checkValue(name, s, v) {
  const out = [];
  if (s.type === 'integer' && !Number.isInteger(v)) return [name + ' must be a whole number (got ' + show(v) + ')'];
  if (s.type === 'number' && (typeof v !== 'number' || !Number.isFinite(v))) return [name + ' must be a number (got ' + show(v) + ')'];
  if (s.type === 'string' && typeof v !== 'string') return [name + ' must be text (got ' + show(v) + ')'];
  if (s.type === 'boolean' && typeof v !== 'boolean') return [name + ' must be true or false (got ' + show(v) + ')'];
  if (s.type === 'array') {
    if (!Array.isArray(v)) return [name + ' must be a list (got ' + show(v) + ')'];
    if (s.maxItems !== undefined && v.length > s.maxItems) out.push(name + ' can have at most ' + s.maxItems + ' items');
    if (s.minItems !== undefined && v.length < s.minItems) out.push(name + ' needs at least ' + s.minItems + ' items');
    if (s.items) v.forEach((x, i) => out.push(...checkValue(name + '[' + i + ']', s.items, x)));
    return out;
  }
  if (s.enum && !s.enum.includes(v)) out.push(name + ' must be one of ' + s.enum.join(', ') + ' (got ' + show(v) + ')');
  if (s.minimum !== undefined && v < s.minimum) out.push(name + ' must be at least ' + s.minimum + ' (got ' + show(v) + ')');
  if (s.maximum !== undefined && v > s.maximum) out.push(name + ' must be at most ' + s.maximum + ' (got ' + show(v) + ')');
  if (s.maxLength !== undefined && v.length > s.maxLength) out.push(name + ' must be ' + s.maxLength + ' characters or fewer');
  if (s.pattern && !new RegExp(s.pattern).test(v)) out.push(name + ' is not in the expected format (got ' + show(v) + ')');
  return out;
}
export function checkArgs(schema, args) {
  if (args === undefined || args === null) args = {};
  if (typeof args !== 'object' || Array.isArray(args)) return ['arguments must be an object'];
  const props = schema.properties || {};
  const out = [];
  for (const k of schema.required || []) if (args[k] === undefined || args[k] === null) out.push(k + ' is required');
  for (const [k, v] of Object.entries(args)) {
    if (v === undefined || v === null) continue;
    if (!props[k]) { if (schema.additionalProperties === false) out.push(k + ' is not a field of this tool'); continue; }
    out.push(...checkValue(k, props[k], v));
  }
  return out.slice(0, 8);
}

// ---------- JSON-RPC ----------
const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const err = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

export async function handleMessage(msg, store, client) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return err(msg && msg.id, -32600, 'Invalid Request');
  const isNote = msg.id === undefined || msg.id === null;
  const p = msg.params || {};
  switch (msg.method) {
    case 'initialize': {
      const v = SUPPORTED.includes(p.protocolVersion) ? p.protocolVersion : SUPPORTED[0];
      return ok(msg.id, { protocolVersion: v, capabilities: { tools: { listChanged: false }, prompts: { listChanged: false } }, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS });
    }
    case 'ping': return isNote ? null : ok(msg.id, {});
    case 'tools/list': return ok(msg.id, { tools: TOOLS });
    case 'prompts/list': return ok(msg.id, { prompts: PROMPTS });
    case 'prompts/get':
      if (p.name !== 'workout_plan_interview') return err(msg.id, -32602, 'Unknown prompt');
      return ok(msg.id, { description: PROMPTS[0].description, messages: promptMessages() });
    case 'resources/list': return ok(msg.id, { resources: [] });
    case 'tools/call': {
      const t = TOOLS.find((x) => x.name === p.name);
      if (!t) return err(msg.id, -32602, 'Unknown tool: ' + p.name);
      const bad = checkArgs(t.inputSchema, p.arguments);
      if (bad.length) return ok(msg.id, { content: [{ type: 'text', text: p.name + ' was not run. Fix these and call it again: ' + bad.join('; ') + '.' }], isError: true });
      try {
        const out = await callTool(p.name, p.arguments, store, client);
        return ok(msg.id, { content: [{ type: 'text', text: textFor(p.name, out) }], structuredContent: out, isError: !!(out && out.error) });
      } catch (e) {
        return ok(msg.id, { content: [{ type: 'text', text: p.name + ' could not finish with these answers. Check that each answer uses the allowed values in the tool\'s input schema, then try again.' }], isError: true });
      }
    }
    default:
      if (isNote) return null; // notifications/initialized and friends
      return err(msg.id, -32601, 'Method not found: ' + msg.method);
  }
}
