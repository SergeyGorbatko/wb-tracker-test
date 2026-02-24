import { migrate, seed } from "#postgres/knex.js";
import { CronJob } from "cron";
import { runTariffJob } from "#services/tariff-service.js";

await migrate.latest();
await seed.run();

console.log("All migrations and seeds have been run");

const job = new CronJob("* * * * *", async () => {
    try {
        const result = await runTariffJob();
        console.log(`Job completed: saved ${result.savedCount} tariffs, exported to ${result.exportedSpreadsheets.length} spreadsheets`);
        if (result.failedSpreadsheets.length > 0) {
            console.error(`Failed to export to ${result.failedSpreadsheets.length} spreadsheets`);
        }
    } catch (error) {
        console.error("Job failed:", error);
    }
});

job.start();
