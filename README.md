# 30-Minute Coach (30MC) by Train & Able: free short workout plan generator (MCP server)

Built by Kyle Krancher, strength coach and founder of [Train & Able](https://www.trainandable.net).

30MC is a free MCP server that interviews you and writes a realistic strength plan for a busy week: **20, 30 or 45 minute workouts (60 once you have trained for a year), 2 to 4 days a week (5 or 6 with easy days), at home with whatever you have (or nothing) or at a gym.** Built for busy people, especially parents, from the coaching rules of strength coach Kyle Krancher ([Train & Able](https://www.trainandable.net)) and current ACSM resistance training guidance.

No sign-in. No API key. Nothing personal stored. Most exercises link to a demo video, and each plan teaches the why in plain words.

## What it does

Ask your AI assistant for things like:
- "Build me a 30 minute workout plan I can do at home with dumbbells, 3 days a week."
- "I'm a busy mom with 20 minutes during naptime. Give me a strength routine."
- "Lunges hurt my knees. What can I do instead?"
- "I got 12, 12 and 11 reps on goblet squats. What do I do next time?"
- "I missed two weeks. How do I get back on track?"

## Tools

| Tool | What it does |
|---|---|
| `start_workout_interview` | The quick interview: time (per workout if you like), days, home or gym, equipment, training history, goal, age range (and, at 60 plus, whether getting down to the floor is easy), styles you enjoy, injuries, optional height and weight, optional lifestyle, two safety questions |
| `build_workout_plan` | Runs only once the core interview answers are in. A full 6-week plan: warm-up, supersets with sets, reps and rest, optional cardio finisher, cooldown, week-by-week effort guide, baseline test, progression rules |
| `swap_exercise` | Same-pattern swaps for your equipment, easier or harder versions, joint-friendly picks for knees, back or hips |
| `fit_workout_to_time` | Resizes today's workout to the minutes you have, 10 to 60, with the same moves |
| `add_plan_to_calendar` | Puts each workout on your calendar weekly for 6 weeks at the time you pick, with a reminder and the workout in the event (.ics file and Google Calendar links; nothing saved) |
| `next_session_progression` | What to do next time from the reps you got: smallest weight jump, more reps, slower lowering, hold, or back off |
| `adjust_plan_for_life` | Missed weeks, back after time off, sore, sick, 10 minutes only, traveling, pain, stalls |
| `get_training_principles` | The coach's principles and the research behind the plans |
| `coach_workout_live` | Coach mode: walks you through one workout live. It calls each set, you say done, it gives the rest and calls the next, through the cooldown. Offered after the plan, only on a yes |
| `rate_workout_plan` | Anonymous "too easy, just right, too hard" feedback that tunes the rules each month |

Prompt: `workout_plan_interview` runs the interview for you.

## How the plans are built

- Full body, one move from each main pattern (squat, hinge, push, pull, lunge, core), paired as supersets that don't compete, so short sessions still cover everything.
- Every muscle group at least twice a week, 2 to 3 sets per exercise (ACSM 2026).
- Effort by reps in reserve, easing in for the first two weeks, a lighter week 6 with a retest.
- Progress by the smallest possible weight jump, or by slowing the lowering when you have no heavier weight at home.
- 80 exercises tagged by equipment: dumbbells or kettlebells, bench or chair, pull-up bar, bands, barbell, machines, suspension trainer, jump rope, cardio machine.

## Connect

Full setup and help page: https://workout-plan-generator.kyle-b04.workers.dev/docs

Server URL (remote, no sign-in):

```
https://workout-plan-generator.kyle-b04.workers.dev/mcp
```

**Claude:** open Settings > Connectors, choose Add custom connector, name it 30-Minute Coach and paste the URL above. Then start a new chat and type: **Use 30-Minute Coach to build me a workout plan.** Adding the connector on its own does nothing until you ask. On Team and Enterprise plans an Owner may need to add it first.

**ChatGPT and other MCP apps:** add the same URL wherever the app takes a remote MCP server.

**Local (stdio), Node 18 or newer:**

```json
{ "mcpServers": { "30-minute-coach": { "command": "npx", "args": ["-y", "github:TrainAndAble/30-minute-coach"] } } }
```

## Try these

1. Build me a 30 minute workout plan for 3 days a week at home with just dumbbells.
2. I only have 15 minutes today. Shrink today's workout.
3. My knee hurts on lunges. Swap it for something else.
4. Put my workouts on my calendar at 6 AM starting Monday.
5. I missed two weeks. How do I get back on track?

## Troubleshooting

- **Claude doesn't use the tools:** check the connector is turned on for the chat (the tools menu in the message box), or name it: "Use 30-Minute Coach to build my plan."
- **A tool returns "was not run. Fix these":** an answer was outside the allowed values (for example 25 minutes; the options are 20, 30, 45 or 60). The message names the field; the AI fixes it and calls again.
- **"Too many requests":** the server limits bursts from one connection. Wait a minute and try again.
- **Something else:** email kyle@trainandable.net with what you asked and what came back. Don't send health details.

## Security and privacy

- No sign-in, no API keys, no cookies. The server reads nothing private and can't change anything outside its own anonymous stats table.
- Every input is checked against a fixed list or a short length limit; requests are size-capped and rate-limited.
- Zero runtime dependencies.

Only coarse plan answers (minutes, days, place, level, training history, goal, equipment, styles), ratings, return visits (the random plan id, the day, and whether they came back to resize a workout, progress, swap a move, change the schedule, coach a workout or add it to a calendar, never why they swapped or changed it), the start pace if the person picked one, and, on the web, anonymous step counts (which question the interview reached, which session number was logged, whether the plan was finished, the day someone came back, and which log tools were used) and whether weeks 2 to 6 were opened are logged, to improve the rules. On the web the training log stays in the browser. It is sent only if the person taps Share my log, which sends their plan choices, training dates, finished or not, and the weights, reps and test numbers they wrote (never notes, injuries, age, sleep or health answers); one tap deletes it again. Shared logs are not sold or used to train AI models; they are only used to improve 30MC. Calendar times are never sent to the server from the web tool. No names, emails, IP addresses or health answers are stored. The local stdio version logs nothing. The anonymous counts sit in a Cloudflare D1 database, are never sold or shared, and are used only for the monthly rules review, and are deleted after 24 months (a monthly cleanup on the server). If you have a plan id and want its rows deleted, email kyle@trainandable.net. Full policy: https://www.trainandable.net/privacy-policy

## Safety

General coaching education, not medical advice. Stop for sharp pain, chest pain, dizziness or unusual breathlessness and see a doctor or physical therapist.

## Develop

```
npm test        # syncs the shared engine and runs local tests (no dependencies)
npx wrangler deploy
```

Made by Kyle Krancher, USA Weightlifting Sports Performance Coach and OPEX CCP, nearly 15 years coaching. Web version with printable plans: https://www.trainandable.net/workout-plan-generator
