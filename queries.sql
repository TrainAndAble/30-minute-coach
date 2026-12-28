-- Monthly 30MC review: paste into the D1 console (Cloudflare dashboard > Storage & Databases > D1 > workout-plan-generator > Console).
-- Change the date to the first day of last month.
SELECT client, COUNT(*) AS plans FROM plans WHERE day >= '2027-01-01' GROUP BY client;
SELECT minutes, days, place, level, goal, COUNT(*) AS n FROM plans WHERE day >= '2027-01-01' GROUP BY 1,2,3,4,5 ORDER BY n DESC LIMIT 25;
SELECT equipment, COUNT(*) AS n FROM plans WHERE day >= '2027-01-01' GROUP BY 1 ORDER BY n DESC LIMIT 15;
SELECT styles, COUNT(*) AS n FROM plans WHERE day >= '2027-01-01' GROUP BY 1 ORDER BY n DESC LIMIT 15;
-- Ratings: only the latest pick per plan counts (12/20: people can change their answer, and every tap is a row).
SELECT p.minutes, p.days, p.level, p.goal, f.rating, COUNT(*) AS n, ROUND(AVG(f.weeks_completed), 1) AS avg_weeks
  FROM feedback f JOIN plans p ON p.id = f.plan_id WHERE f.rowid IN (SELECT MAX(rowid) FROM feedback GROUP BY plan_id) AND f.day >= '2027-01-01' GROUP BY 1,2,3,4,5 ORDER BY n DESC LIMIT 40;
SELECT rating, COUNT(*) AS plans FROM feedback WHERE rowid IN (SELECT MAX(rowid) FROM feedback GROUP BY plan_id) AND day >= '2027-01-01' GROUP BY 1;
-- The v2 question (would a text or calendar version earn its cost?): do people come back, and do they finish weeks?
SELECT client, COUNT(DISTINCT plan_id) AS plans_with_a_return FROM events WHERE day >= '2027-01-01' GROUP BY client;
SELECT kind, COUNT(*) AS n, COUNT(DISTINCT plan_id) AS plans FROM events WHERE day >= '2027-01-01' GROUP BY kind;
SELECT ROUND(100.0 * COUNT(DISTINCT e.plan_id) / (SELECT COUNT(*) FROM plans WHERE day >= '2027-01-01'), 1) AS pct_plans_came_back
  FROM events e JOIN plans p ON p.id = e.plan_id WHERE p.day >= '2027-01-01' AND e.day > p.day;
SELECT weeks_completed, COUNT(*) AS n FROM feedback WHERE rowid IN (SELECT MAX(rowid) FROM feedback GROUP BY plan_id) AND day >= '2027-01-01' GROUP BY 1 ORDER BY 1;

-- Web plans: week 1 only vs opened with an email (unlock), for the v2 decision.
SELECT COUNT(*) AS web_plans, SUM(CASE WHEN EXISTS (SELECT 1 FROM events e WHERE e.plan_id = p.id AND e.kind = 'unlock') THEN 1 ELSE 0 END) AS unlocked FROM plans p WHERE p.client = 'web' AND p.day >= '2027-01-01';

-- 12/21 step counts (steps table): where people stop and what they use. n = question number, session number, test week or day count.
SELECT kind, client, COUNT(*) AS n, COUNT(DISTINCT plan_id) AS plans FROM steps WHERE day >= '2027-01-01' GROUP BY 1, 2 ORDER BY n DESC;
-- Interview drop-off: the furthest question each web visit reached, for visits that never made a plan.
SELECT last_q, COUNT(*) AS visits FROM (SELECT plan_id, MAX(n) AS last_q FROM steps WHERE kind = 'q' AND day >= '2027-01-01' GROUP BY plan_id) q WHERE plan_id NOT IN (SELECT id FROM plans) GROUP BY 1 ORDER BY 1;
-- Retention: the furthest session number logged per plan (web log), and how many finished.
SELECT best, COUNT(*) AS plans FROM (SELECT plan_id, MAX(n) AS best FROM steps WHERE kind = 'log' AND day >= '2027-01-01' GROUP BY plan_id) GROUP BY 1 ORDER BY 1;
SELECT COUNT(DISTINCT plan_id) AS finished FROM steps WHERE kind = 'finish' AND day >= '2027-01-01';
-- Came back on day N after making the plan (web).
SELECT CASE WHEN n <= 7 THEN '1 week' WHEN n <= 14 THEN '2 weeks' WHEN n <= 28 THEN '3 to 4 weeks' WHEN n <= 42 THEN '5 to 6 weeks' ELSE 'later' END AS came_back, COUNT(DISTINCT plan_id) AS plans FROM steps WHERE kind = 'back' AND day >= '2027-01-01' GROUP BY 1;
-- Opt-in shared logs (only from people who tapped Share my log). Never sell these or paste them into an AI tool that trains on chats.
SELECT COUNT(*) AS shared_logs, ROUND(AVG(json_array_length(entries)), 1) AS avg_entries FROM shared_logs WHERE day >= '2027-01-01';
-- 12/28: start pace the person picked (blank = they skipped the question or the tool set it), by where the plan was made.
SELECT client, COALESCE(pace, 'not picked') AS pace, COUNT(*) AS plans FROM plans WHERE day >= '2027-01-01' GROUP BY 1, 2 ORDER BY 1, 3 DESC;
-- Swaps and schedule changes (connector, when a plan id is passed). Never why.
SELECT kind, client, COUNT(*) AS n, COUNT(DISTINCT plan_id) AS plans FROM steps WHERE kind IN ('swap', 'adjust') AND day >= '2027-01-01' GROUP BY 1, 2;
-- Leave test plans out of every count: AND plan_id NOT IN ('p_485f7b423f34', 'p_14c1d692a045', 'p_f122d013ade4') (use id for the plans table).
