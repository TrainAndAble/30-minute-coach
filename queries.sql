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
