-- Anonymous usage, for the monthly rules review. No names, emails, IP addresses, injuries, body size, lifestyle or health answers.
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY, day TEXT NOT NULL, client TEXT, version TEXT,
  minutes INTEGER, days INTEGER, place TEXT, level TEXT, training_age TEXT, current_sessions INTEGER, goal TEXT, equipment TEXT, styles TEXT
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
