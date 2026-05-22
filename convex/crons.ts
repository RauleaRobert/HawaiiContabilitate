import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

// Monthly accountant report generator (placeholder — wires up the cron;
// PDF generation will be added in EPIC 4).
export const buildMonthlyReports = internalAction({
  args: {},
  handler: async (ctx) => {
    // TODO: iterate over clients, build PDF, store, email via Resend.
    return null;
  },
});

// Reminder action on the 25th of each month — creates a notification per client.
export const remindUndocumented = internalAction({
  args: {},
  handler: async (ctx) => {
    // TODO: count expenses without documentRef this month, push notifications.
    return null;
  },
});

const crons = cronJobs();

// 1st of every month at 06:00 UTC — build & email monthly reports.
crons.cron(
  "monthly accountant report",
  "0 6 1 * *",
  internal.crons.buildMonthlyReports,
  {}
);

// 25th of every month at 09:00 UTC — reminder.
crons.cron(
  "monthly reminder",
  "0 9 25 * *",
  internal.crons.remindUndocumented,
  {}
);

// Daily ANAF / Monitorul Oficial scrape at 05:00 UTC.
crons.cron("legal scrape", "0 5 * * *", internal.legal.scrape, {});

export default crons;
