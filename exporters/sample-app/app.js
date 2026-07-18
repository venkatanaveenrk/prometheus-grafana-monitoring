const express = require("express");
const promClient = require("prom-client");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 8080;

// ── PostgreSQL connection pool ─────────────────────────────────────────────
const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "monitor",
  password: process.env.DB_PASSWORD || "monitor123",
  database: process.env.DB_NAME || "appdb",
  max: 10,
});

// ── Prometheus metrics setup ───────────────────────────────────────────────
const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });

// HTTP request counter
const httpRequestsTotal = new promClient.Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status"],
  registers: [register],
});

// HTTP request duration histogram
const httpRequestDuration = new promClient.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route", "status"],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  registers: [register],
});

// Active connections gauge
const activeConnections = new promClient.Gauge({
  name: "http_active_connections",
  help: "Number of active HTTP connections",
  registers: [register],
});

// DB query duration histogram
const dbQueryDuration = new promClient.Histogram({
  name: "db_query_duration_seconds",
  help: "Database query duration in seconds",
  labelNames: ["query"],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
  registers: [register],
});

// ── Middleware: track every request ───────────────────────────────────────
app.use((req, res, next) => {
  activeConnections.inc();
  const end = httpRequestDuration.startTimer();
  res.on("finish", () => {
    const route = req.route ? req.route.path : req.path;
    httpRequestsTotal.inc({
      method: req.method,
      route,
      status: res.statusCode,
    });
    end({ method: req.method, route, status: res.statusCode });
    activeConnections.dec();
  });
  next();
});

// ── Routes ─────────────────────────────────────────────────────────────────

// Health check for App Gateway / load balancer probes
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Prometheus metrics endpoint
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

// Home page
app.get("/", (req, res) => {
  res.json({
    message: "Monitoring Stack Sample App",
    endpoints: {
      health: "/health",
      metrics: "/metrics",
      products: "/api/products",
      orders: "/api/orders",
      slow: "/api/slow",
      error: "/api/error",
    },
  });
});

// Products endpoint (queries DB)
app.get("/api/products", async (req, res) => {
  const end = dbQueryDuration.startTimer({ query: "select_products" });
  try {
    const result = await pool.query("SELECT * FROM products LIMIT 10");
    end();
    res.json({ products: result.rows, count: result.rowCount });
  } catch (err) {
    end();
    res.status(500).json({ error: err.message });
  }
});

// Orders endpoint
app.get("/api/orders", async (req, res) => {
  const end = dbQueryDuration.startTimer({ query: "select_orders" });
  try {
    const result = await pool.query(
      "SELECT * FROM orders ORDER BY created_at DESC LIMIT 20"
    );
    end();
    res.json({ orders: result.rows, count: result.rowCount });
  } catch (err) {
    end();
    res.status(500).json({ error: err.message });
  }
});

// Simulate slow endpoint (for latency alerting demo)
app.get("/api/slow", async (req, res) => {
  const delay = Math.random() * 2000 + 500; // 0.5s - 2.5s
  await new Promise((resolve) => setTimeout(resolve, delay));
  res.json({ message: "Slow response", delay_ms: Math.round(delay) });
});

// Simulate error endpoint (for error rate alerting demo)
app.get("/api/error", (req, res) => {
  if (Math.random() < 0.7) {
    res.status(500).json({ error: "Simulated server error (70% chance)" });
  } else {
    res.json({ message: "Lucky! No error this time." });
  }
});

// Create a sample order (write to DB)
app.post("/api/orders", express.json(), async (req, res) => {
  const end = dbQueryDuration.startTimer({ query: "insert_order" });
  try {
    const { product_id, quantity } = req.body;
    const result = await pool.query(
      "INSERT INTO orders (product_id, quantity, created_at) VALUES ($1, $2, NOW()) RETURNING *",
      [product_id || 1, quantity || 1]
    );
    end();
    res.status(201).json({ order: result.rows[0] });
  } catch (err) {
    end();
    res.status(500).json({ error: err.message });
  }
});

// ── Start server ───────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Sample app running on port ${PORT}`);
  console.log(`Metrics available at http://localhost:${PORT}/metrics`);
  console.log(`Health check at http://localhost:${PORT}/health`);
});
