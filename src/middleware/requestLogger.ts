import { FastifyRequest, FastifyReply } from "fastify";
import {db} from "../config/db";
import { requestLogs } from "../config/schema";

export async function requestLoggerHook(
    req: FastifyRequest,
    reply: FastifyReply,
) {
    //skip logging for internal routes
    const skipRoutes = ["/health", "/metrics"];
    if (skipRoutes.includes(req.url)) return;

    //only log authenticated tenant requests
    if(!req.tenant) return;

    const responseTime = Date.now() - req.startTime;

    //fire and forget - never block the response
    db.insert(requestLogs).values({
    tenantId:     req.tenant.id,
    endpoint:     req.routerPath || req.url,
    method:       req.method,
    statusCode:   reply.statusCode,
    responseTime: responseTime,
  }).catch(err => {
    req.log.error({ err }, 'Failed to log request');
  });
}