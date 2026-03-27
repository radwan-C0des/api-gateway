import {Queue} from "bullmq"
import {redis} from "../config/redis"


const connection = {
    host: process.env.REDIS_HOST || 'localhost',
    post: Number(process.env.REDIS_PORT) || 6379,
};

export const invoiceQueue = new Queue("invoice", {
    connection, 
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 2000,
        },
        removeOnComplete: 100,
        removeOnFail: 500,
    },
});

export const alertQueue = new Queue("alert", {
    connection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 1000,
        },
        removeOnComplete: 100,
        removeOnFail: 500,
    },
});

export const analyticsQueue = new Queue("analytics", {
    connection, 
    defaultJobOptions: {
        attempts: 3,
        backoff: {
             type: "exponential", 
             delay: 2000,
        },
        removeOnComplete: 50,
        removeOnFail: 200,
    }
});

console.log('Queues initialized')