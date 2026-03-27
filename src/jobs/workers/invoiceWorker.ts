import {Worker,Job} from "bullmq"
import {eq, and, gte, lt, count} from "drizzle-orm"

import {db} from "../../config/db";
import {requestLogs, invoices, tenants} from "../../config/schema"


const connection = {
    host: process.env.REDIS_HOST || 'localhost',
    port:Number(process.env.REDIS_PORT) || 6379,
};

const PLAN_PRICES: Record<string, number> = {
    free: 0,
    pro: 2900, //$ 29.00 in cents
    enterprise: 29900, // $299.00 in cents
};

async function processInvoiceJob(job: Job) {
    const {tenantId, month, year} = job.data;

    if(!tenantId) throw new Error("Job missiong tenantId");

    console.log(`Generateing invoice for tenant ${tenantId} - ${month}/${year} `);

    //get tenant info
    const tenantResult = await db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1);

    const tenant = tenantResult[0];
    if(!tenant) throw new Error(`Tenant ${tenantId} not found`);

    //count rrequest for this month
    const startDate = new Date(`${year} -${String(month).padStart(2, '0')}-01`)
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 1);

    const usageResult = await db.select({total: count()}).from(requestLogs).where(and(
        eq(requestLogs.tenantId, tenantId),
        gte(requestLogs.createdAt, startDate),
        lt(requestLogs.createdAt, endDate)
    ));
     const requestCount = usageResult[0]?.total ?? 0;
     const amount = PLAN_PRICES[tenant.plan] ?? 0;
     const monthStr = `${year}-${String(month).padStart(2,"0")}`;

     //insert invoice record
    await db.insert(invoices).values({
        tenantId,
        month: monthStr,
        requestCount: Number(requestCount),
        amount,
        paid: false,
    });

    console.log(`Invoice created - tenant: ${tenant.name} |requests: ${requestCount} | amount: $${amount / 100}`);

    return { tenantId, requestCount, amount};

}

export const invoiceWorker = new Worker(
    "invoice",
    processInvoiceJob,
    {
        connection,
        concurrency: 5,
    }
);

invoiceWorker.on("completed", (job) => {
    console.log(`Inboice job ${job.id} completed`);
});

invoiceWorker.on("failed", (job, err) => {
    console.error(`Invoice job ${job?.id} failed:` , err.message);
})