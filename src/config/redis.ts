import Redis from "ioredis"
export const redis = new Redis ({
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT) || 6329,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
});

redis.on("connect", () => console.log("Redis connected"));
redis.on("error", (err) =>console.log("Redis error:", err));

export async function connectRedis() {
    try {
        await redis.ping();
        console.log("Reids ready");
    } catch (error) {
        console.error("Redis connection failed:", error)
        process.exit(1);
    }
}