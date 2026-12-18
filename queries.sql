-- Monthly 30MC review: paste into the D1 console (Cloudflare dashboard > Storage & Databases > D1 > workout-plan-generator > Console).
-- Change the date to the first day of last month.
SELECT client, COUNT(*) AS plans FROM plans WHERE day >= '2027-01-01' GROUP BY client;
SELECT minutes, days, place, level, goal, COUNT(*) AS n FROM plans WHERE day >= '2027-01-01' GROUP BY 1,2,3,4,5 ORDER BY n DESC LIMIT 25;
SELECT equipment, COUNT(*) AS n FROM plans WHERE day >= '2027-01-01' GROUP BY 1 ORDER BY n DESC LIMIT 15;
SELECT styles, COUNT(*) AS n FROM plans WHERE day >= '2027-01-01' GROUP BY 1 ORDER BY n DESC LIMIT 15;
SELECT p.minutes, p.days, p.level, p.goal, f.rating, COUNT(*) AS n, ROUND(AVG(f.weeks_completed), 1) AS avg_weeks
  FROM feedback f JOIN plans p ON p.id = f.plan_id WHERE f.day >= '2027-01-01' GROUP BY 1,2,3,4,5 ORDER BY n DESC LIMIT 40;
