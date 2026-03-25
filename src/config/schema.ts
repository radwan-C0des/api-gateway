import {
    pgTable,
    uuid,
    text,
    boolean,
    timestamp,
    integer,
    pgEnum,
    index
} from "drizzle-orm/pg-core"


export const planEnum = pgEnum("plan", ["free", "pro", "enterprise"]);

export const tenants = pgTable("tenants", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    plan: planEnum("plan").notNull().default("free"),
    apiKeyHash: text("api_key_hash").unique(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),

});

export const routes = pgTable("routes", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
    path: text("path").notNull(),
    targetUrl: text("target_url").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow()
}, (table) => ({
    tenantIds: index("idx_routes_tenant").on(table.tenantId)
}));

export const requestLogs = pgTable("request_logs", {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
    endpoint: text("endpoint").notNull(),
    method: text("method").notNull(),
    statusCode: integer("status_code").notNull(),
    responseTime: integer("response_time").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),

}, (table) => ({
    tenantidx: index("idx_request_logs_tenant").on(table.tenantId),
    createdIdx: index("idx_request_logs_created").on(table.createdAt),
}));

//invoices - monthly billing per tenant

export const invoices = pgTable("invoices", {
    id:uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
    month: text("month").notNull(),
    requestCount: integer("request_count").notNull().default(0),
    amount: integer("amount").notNull().default(0),
    paid: boolean("paid").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),

}, (table) => ({
    tenantIdx: index("idx_invoices_tenant").on(table.tenantId),
}));

export const alerts = pgTable("alerts", {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
    type: text("type").notNull(),
    message: text("message").notNull(),
    severity: text("severity").notNull().default("medium"),
    resolved: boolean("resolved").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
    tenantIdx: index("idx_alerts_tenant").on(table.tenantId)
}));

export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferSelect;
export type RequestLog = typeof requestLogs.$inferSelect;
export type Alert =typeof alerts.$inferSelect; 
