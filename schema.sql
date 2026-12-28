-- Anonymous usage, for the monthly rules review. No names, emails, IP addresses, injuries, body size, lifestyle or health answers.
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY, day TEXT NOT NULL, client TEXT, version TEXT,
  minutes INTEGER, days INTEGER, place TEXT, level TEXT, training_age TEXT, current_sessions INTEGER, goal TEXT, equipment TEXT, styles TEXT,
  pace TEXT -- 12/28: start pace the person picked (slower, standard, faster); the Worker adds this column itself on older databases
);
CREATE TABLE IF NOT EXISTS feedback (
  plan_id TEXT NOT NULL, day TEXT NOT NULL, client TEXT, rating TEXT NOT NULL, weeks_completed INTEGER
);
CREATE INDEX IF NOT EXISTS plans_day ON plans(day);
CREATE INDEX IF NOT EXISTS feedback_day ON feedback(day);
-- Return visits (added 12/18): plan id, day and what they came back for, so the monthly review can see who comes back. Nothing about the person.
CREATE TABLE IF NOT EXISTS events (
  plan_id TEXT NOT NULL, day TEXT NOT NULL, client TEXT, kind TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS events_day ON events(day);
-- 12/21: the Worker also makes these on first use (CREATE IF NOT EXISTS), so no console step is needed.
-- Step counts: what people do after the plan. n is one small number (question, session number, test week, day count). Nothing about the person.
CREATE TABLE IF NOT EXISTS steps (plan_id TEXT NOT NULL, day TEXT NOT NULL, client TEXT, kind TEXT NOT NULL, n INTEGER);
CREATE INDEX IF NOT EXISTS steps_day ON steps(day);
-- Opt-in shared logs: only when someone taps Share my log. Coarse plan answers plus dates, done, weights, reps and test numbers. No notes.
-- Not sold, not used to train AI models, only used to improve 30MC. Deleted by the person's own Delete button, or after 24 months.
CREATE TABLE IF NOT EXISTS shared_logs (id TEXT PRIMARY KEY, plan_id TEXT, day TEXT NOT NULL, client TEXT, version TEXT, plan TEXT, entries TEXT);
