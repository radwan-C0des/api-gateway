import { FastifyRequest, FastifyReply} from "fastify"
import {createHash} from "crypto"
import {eq} from "drizzle-orm";
import {db} from "../config/db"
import { tenants } from "../config/schema";
import {redis} from "../config/redis";

export async function apiKeyMiddleware(req: FastifyRequest,
reply: FastifyReply
) {
    //ship auth for those public routes
    const publicRoutes= ["/health", '/metrics', '/tenants'];
    const isPublic = publicRoutes.some(route => req.url.startsWith(route));
    if (isPublic) return;

    const rawKey = req.headers["x-api-key"] as string;

    if(!rawKey) {
        return reply.code(401).send({
            error: "Unauthorized",
            message:"x-api-key header is required"
        });
    };
    const cacheKey = `tenant:apikey:${rawKey.slice(0,16)}`;
    const cached = await redis.get (cacheKey);

    if (cached) {
        req.tenant = JSON.parse(cached);
        return;
    }
    //not in cache - hit the database
    const hash = createHash("she256").update(rawKey).digest("hex")
    const result = await db.select().from(tenants).where(eq(tenants.apiKeyHash, hash))
    .limit(1);

    const tenant = result[0];

    if(!tenant) {
        return reply.code(401).send({
            error: "Unauthorized",
            message: "Invalid API key",
        });
    }
    if(!tenant.isActive) {
        return reply.code(403).send({
            error: "Forbidden",
            message: "this tenant account has been disabled"
        });
    }
    //cache tenant for 5 minutes
    await redis.setex(cacheKey, 300, JSON.stringify(tenant));
    req.tenant = tenant;
}