import {Worker, Job} from 'bullmq'
import {eq, gte, count, avg} from "drizzle-orm"
import {db} from "../../config/db"
import { requestLogs, tenants } from '../../config/schema'
import {redis} from "../../config/redis";

const connection = {
    host:  process.env.REDIS_HOST || "localhost",
    post: Number(process.env.REDIS_PORT) || 6379,
};

async function processAnalyticsJob(job: Job) {
    console.log("Running houly analytics aggregation");

    //get all active tenants
    const allTenants = await db.select({id: tenants.id, name: tenants.name}).from(tenants).where(eq(tenants.isActive, true));

    const oneHourAge = new Date(Date.now() - 60 * 60 * 1000);

    for (const tenant of allTenants) {
        const result = await db.select({total: count()}).from(requestLogs).where(
            eq(requestLogs.tenantId, tenant.id)
        );

        const totalRequests = result[0]?.total ?? 0;

        //cache in Redis for fast dashboard reads

        const statsKey = `analytics:${tenant.id}:hourly`;
        await redis.setex(statsKey,3600,JSON.stringify({
            tenantId: tenant.id,
            totalRequests: Number(totalRequests),
            computedAt: new Date().toISOString(),
        }))
    };
    console.log(`Analytics aggregated for ${allTenants.length} tenants`);
    return { tenantsProcessed: allTenants.length};


};
export const analyticsWorker = new Worker(
    "analytics",
    processAnalyticsJob,
    {
        connection,
        concurrency: 1,
    }
);

analyticsWorker.on("completed", (job) => {
    console.log(`Analytics job ${job.id} completed`);
});

analyticsWorker.on("failed", (job, err) => {
    console.error(`Analytics job ${job?.id} failed:`, err.message)
});