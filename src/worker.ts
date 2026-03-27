import {invoiceWorker} from "./jobs/workers/invoiceWorker"
import { alertWorker } from "./jobs/workers/alertWorker"
import { analyticsWorker } from "./jobs/workers/analyticsWorker"
import { analyticsQueue } from "./jobs/queues"
import {connectDB} from "./config/db";
import {connectRedis} from "./config/redis";

async function startWorkers() {
    await connectDB();
    await connectRedis();


    console.log("All workers started")
    console.log("  - Invoice worker  (queue: invoice)");
    console.log("  -Alert worker  (queue: alert)");
    console.log("  -Analytics worker (queue: analytics)");

    //schedule analytics job to run every hour
    await analyticsQueue.add(
        "aggregate-houly",
        {},
        {
            repeat: { pattern: "0 * * * *" },
        }
    );

    console.log("Analytics cron scheduled - runs every hour");

    //greaceful shutdown
    process.on("SIGTERM" , async () => {
        console.log("shutting down workers gracefully...");
        await invoiceWorker.close();
        await alertWorker.close();
        await analyticsWorker.close();
        process.exit(0);
    })


}

startWorkers().catch((err) => {
    console.log("Worker startup failed:", err);
    process.exit(1);
})