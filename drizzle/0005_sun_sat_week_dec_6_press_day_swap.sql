-- User-requested fix (2026-12-06): weeks run Sunday to Saturday, and
-- Week 1 is Sun Dec 6 – Sat Dec 12 with Press Day on Sunday Dec 6 and
-- Monday Dec 7 as the rest/buffer day (the two days swap templates:
-- Dec 6 takes template 0, Press; Dec 7 takes template 6, rest).
-- Tue–Fri are untouched. Idempotent upserts so the desired state holds
-- whatever partial state the rows were in.
INSERT INTO settings (id, start_date) VALUES (1, '2026-12-06')
ON CONFLICT(id) DO UPDATE SET start_date = excluded.start_date;
--> statement-breakpoint
INSERT INTO day_assignments (date, day_index) VALUES ('2026-12-06', 0), ('2026-12-07', 6)
ON CONFLICT(date) DO UPDATE SET day_index = excluded.day_index;
--> statement-breakpoint
UPDATE sessions SET day_index = 0, title = 'Press Day' WHERE date = '2026-12-06';
--> statement-breakpoint
UPDATE sessions SET day_index = 6, title = 'Mobility & Recovery' WHERE date = '2026-12-07';
