import { FastifyRequest, FastifyReply } from "fastify";

import {redis} from "../config/redis"

const PLAN_LIMITS: Record<string, number> ={
  free: 100,
  pro: 10_000,
  enterPrise: Infinity,  
};

export async function rateLimiterMiddleware(
    req: FastifyRequest,
    reply:FastifyReply,
) {
    //only rate limit authenticated requests
    if (!req.tenant) return;
    const tenant = req.tenant;
    const limit = PLAN_LIMITS[tenant.plan] ?? 100;

    //enterprise - no limit
    if (limit === Infinity) return;

    //key = rate:{tennantId}: {currennt minute window}
    const window = Math.floor(Date.now() / 60_000);
    const key = `rate:${tenant.id}:${window}`;

    //atomic increment
    const count = await redis.incr(key);

    //set expiry on first request of this window
    if (count === 1){
        await redis.expire(key, 60);
    }

    //asways send rate limit headers
    reply.headers({
        'X-RateLimit-Limit':     limit,
    'X-RateLimit-Remaining': Math.max(0, limit - count),
    'X-RateLimit-Reset':     (window + 1) * 60,
    'X-RateLimit-Policy':    `${limit};w=60`,
    });

    if(count > limit) {
        const retryAfter = Math.ceil(60 - (Date.now() % 60_000) / 1000);
        return reply.code(429).send({
            error: "too many requests",
            message: `${tenant.plan} plan allows ${limit} requests per minute`, retryAfter,
            upgradeUrl: "/billing/upgrade"
        });
    }
}