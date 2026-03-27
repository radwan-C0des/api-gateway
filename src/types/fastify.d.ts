import {Tenant} from "../config/schema";

declare module "fastify" {
    interface FastifyRequest {
        tenant?: Tenant;
        startTime: number;
        routerPath: string;
    }
}