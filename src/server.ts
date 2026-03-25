import Fastify from "fastify";

import {connectDB} from "./config/db";
import { tenantRoutes } from "./modules/tenants/tenant.routes";


const fastify = Fastify({logger : true})

fastify.register(tenantRoutes)

fastify.get("/health", async() => {
    return {status: "ok", timeStamp: new Date().toISOString() }
});

const start= async() => {
    try {

        await connectDB()

        await fastify.listen({ port: 3000, host: '0.0.0.0',})
        console.log(`the server is running ${process.env.PORT}`)
    } catch (error) {
        fastify.log.error(error);
        process.exit(1)
        
    }
}
start();