import {Worker,Job} from "bullmq";
import {db} from "../../config/db";
import { alerts } from "../../config/schema";


const connection = {
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT) || 6379,
};

async function processAlertJob(job: Job) {
    const { tenantId, type, message, severity} = job.data;

    console.log(`Processing alert - tenant: ${tenantId} \ type: ${type} | severity: ${severity}`);

    await db.insert(alerts).values({
        tenantId,
        type,
        message,
        severity: severity || "medium",
        resolved: false,
    })
     console.log(`Alert saved - ${type}: ${message}`);

     return {tenantId, type, severity};
}

export const alertWorker = new Worker(
  'alert',
  processAlertJob,
  {
    connection,
    concurrency: 10,
  }
);

alertWorker.on('completed', (job) => {
  console.log(`Alert job ${job.id} completed`);
});

alertWorker.on('failed', (job, err) => {
  console.error(`Alert job ${job?.id} failed:`, err.message);
});