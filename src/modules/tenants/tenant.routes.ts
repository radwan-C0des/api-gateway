 import {FastifyInstance} from "fastify"
 import {randomBytes, createHash} from "crypto"
 import {eq} from "drizzle-orm"
 import {db} from "../../config/db";
 import { tenants } from "../../config/schema";
 import {z} from "zod"


 const createTenantSchema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    plan: z.enum(["free", "pro", "enterprise"]).default("free")
 });

 export async function tenantRoutes(fastify: FastifyInstance) {
    //post /tenants
    fastify.post("/tenants", async (req, reply) => {
        const body = createTenantSchema.parse(req.body);

        const rawKey = randomBytes(32).toString('hex');
        const keyHash = createHash("sha256").update(rawKey).digest("hex")

        const result = await db.insert(tenants).values({
            name:body.name,
            email:body.email,
            plan:body.plan,
            apiKeyHash: keyHash,
        }).returning({
            id: tenants.id,
            name: tenants.name,
            email:tenants.email,
            plan:tenants.plan,
            createdAt: tenants.createdAt,
        });
        return reply.code(201).send({
            tenant: result[0],
            apiKey: rawKey,
            warning:"Save this key now.It will never be shown again"
        })
    });

    //get/tenants

    fastify.get("/tenants", async() => {
        const result = await db.select({
            id:tenants.id,
            name:tenants.name,
            email:tenants.email,
            plan:tenants.plan,
            isActive: tenants.isActive,
            createdAAt: tenants.createdAt,
        }).from(tenants).orderBy(tenants.createdAt);
        return { tenants: result };
    });
    // get /tenants/:id
    fastify.get("/tenants/:id", async(req, reply) => {
        const {id} =req.params as {id: string};
        const result = await db.select().from(tenants).where(eq(tenants.id, id)).limit(1);

        if (!result[0]) {
            return reply.code(404).send({error: "Tenant not found"})
        }
        return { tenant: result[0]}
    });

    fastify.post("/tenants/:id/rotate-key", async (req, reply) => {
        const {id} = req.params as {id: string};

        const rawkey = randomBytes(32).toString("hex");
        const keyHash = createHash("she256").update(rawkey).digest("hex");

        const result = await db.update(tenants).set({ apiKeyHash: keyHash, updatedAt: new Date()}).where(eq(tenants.id, id)).returning({id:tenants.id});

        if(!result[0]) {
            return reply.code(404).send({ error: "Tenant not found"})
        }

        return {
            apiKey: rawkey,
            warning: "old key is now invalid"
        }
    });

    fastify.delete("/tenants/:id", async(req, reply) => {
        const {id} = req.params as {id: string}

        await db.update(tenants).set({isActive: false})
        .where(eq(tenants.id, id));

        return reply.code(204).send({message: "Tenant Delete Successfull"});
    })
 }