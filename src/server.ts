import Fastify from "fastify";

import {connectDB} from "./config/db";
import { tenantRoutes } from "./modules/tenants/tenant.routes";
import {connectRedis} from "./config/redis"
import {runMigrations} from "./config/migrate"
import { apiKeyMiddleware } from "./middleware/apiKey";
import { rateLimiterMiddleware } from "./middleware/rateLimiter";
import { requestLoggerHook

 } from "./middleware/requestLogger";




const fastify = Fastify({logger : true});
fastify.addHook("onRequest", async (req) => {
    req.startTime = Date.now();
})

fastify.addHook("onRequest", apiKeyMiddleware);
fastify.addHook("onRequest", rateLimiterMiddleware);
fastify.addHook("onRequest", requestLoggerHook);


fastify.register(tenantRoutes)

fastify.get("/me", async (req) => ({
    tenant: {
        id: req.tenant?.id,
        name: req.tenant?.name,
        plan: req.tenant?.plan,
        email: req.tenant?.email
    }
}))

fastify.get("/health", async() => {
    return {status: "ok", timeStamp: new Date().toISOString(),
        services: {
            database: "connected",
            redis: "connected"
        }
     }
});

const start= async() => {
    try {
        
        await connectDB()
        await connectRedis();
        await runMigrations();

        await fastify.listen({ port: 3000, host: '0.0.0.0',})
        console.log(`the server is running ${process.env.PORT}`)
    } catch (error) {
        fastify.log.error(error);
        process.exit(1)
        
    }
}
start();