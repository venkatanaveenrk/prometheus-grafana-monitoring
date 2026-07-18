# prometheus-grafana-monitoring-stack

> Production-grade monitoring stack with Prometheus, Grafana, and Alertmanager.  
> One command to run. Five services monitored. Five dashboards included.

[![Docker](https://img.shields.io/badge/Docker-required-blue)](https://docker.com)
[![Prometheus](https://img.shields.io/badge/Prometheus-v2.51-orange)](https://prometheus.io)
[![Grafana](https://img.shields.io/badge/Grafana-v10.4-yellow)](https://grafana.com)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

---

## What This Monitors

| Service | Exporter | Port | What You See |
|---|---|---|---|
| Linux host / Windows | node_exporter | 9100 | CPU, RAM, disk, network |
| Docker containers | cAdvisor | 8081 | Per-container CPU, memory, restarts |
| Sample Node.js app | built-in /metrics | 8080 | Requests, latency, error rate |
| PostgreSQL 16 | postgres_exporter | 9187 | Connections, queries, cache hit ratio |
| Nginx | nginx_exporter | 9113 | Request rate, active connections |

---

## Quick Start

```bash
# 1. Clone
git clone https://github.com/naveen-devops/prometheus-grafana-monitoring-stack.git
cd prometheus-grafana-monitoring-stack

# 2. Start everything
docker compose up -d

# 3. Open Grafana
# http://localhost:3000
# Username: admin  Password: admin

# 4. Generate traffic (optional — for demo screenshots)
bash load-generator.sh
```

That's it. All dashboards load automatically. No manual configuration needed.

---

## Architecture

```
Your machine
  │
  ├── Nginx (:80) → reverse proxy → Sample App (:8080)
  │     └── nginx_exporter (:9113) → /metrics
  │
  ├── Sample App (:8080) → Node.js + Express
  │     └── /metrics → HTTP request count, latency, error rate
  │
  ├── PostgreSQL (:5432) → with sample ecommerce schema
  │     └── postgres_exporter (:9187) → /metrics
  │
  ├── node_exporter (:9100) → host CPU, RAM, disk, network
  ├── cAdvisor (:8081) → all Docker container metrics
  │
  ├── Prometheus (:9090) → scrapes all exporters every 15s
  │     └── evaluates alert rules
  │
  ├── Alertmanager (:9093) → routes alerts to email/Slack
  │
  └── Grafana (:3000) → queries Prometheus → displays dashboards
        └── 3 dashboards auto-loaded on startup
```

---

## Dashboards

All dashboards load automatically when Grafana starts.

### 1. System Overview
- CPU usage % (timeseries + threshold coloring)
- Memory usage % (timeseries)
- Disk usage % (gauge)
- Network in/out bytes/s
- System load average (1m, 5m, 15m)

### 2. Application Performance
- Request rate (req/s)
- Error rate % with threshold alerts
- P50 / P95 / P99 latency histogram
- Requests by HTTP status code (pie chart)
- Active connections

### 3. Database Health
- Active PostgreSQL connections
- Transactions per second (commits vs rollbacks)
- Cache hit ratio % (gauge)
- Database size
- Rows fetched / inserted / updated / deleted per second
- PostgreSQL up/down status

---

## Alert Rules (18 total)

| Alert | Threshold | Severity |
|---|---|---|
| HighCPUUsage | CPU > 80% for 5m | warning |
| CriticalCPUUsage | CPU > 95% for 2m | critical |
| HighMemoryUsage | Memory > 85% for 5m | warning |
| LowDiskSpace | Disk < 15% free | warning |
| CriticalDiskSpace | Disk < 5% free | critical |
| ContainerDown | Container missing for 1m | critical |
| ContainerHighCPU | Container CPU > 80% | warning |
| ContainerHighMemory | Container memory > 85% | warning |
| ContainerRestarting | >3 restarts in 10m | warning |
| HighErrorRate | HTTP 5xx > 5% | critical |
| HighLatency | P95 latency > 1s | warning |
| AppDown | App unreachable for 1m | critical |
| PostgreSQLDown | DB unreachable for 1m | critical |
| TooManyConnections | >80 DB connections | warning |
| SlowQueries | Query running >30s | warning |
| NginxDown | Nginx unreachable for 1m | critical |
| NginxHighConnections | >1000 active connections | warning |

---

## Sample App Endpoints

The included Node.js app has endpoints for generating realistic monitoring data:

| Endpoint | Description |
|---|---|
| `GET /` | API index |
| `GET /health` | Health check (used by load balancer probes) |
| `GET /metrics` | Prometheus metrics endpoint |
| `GET /api/products` | Fetch products from PostgreSQL |
| `GET /api/orders` | Fetch recent orders from PostgreSQL |
| `POST /api/orders` | Create a new order |
| `GET /api/slow` | Simulates slow responses (0.5s–2.5s) |
| `GET /api/error` | Simulates 70% error rate |

---

## Enable Real Alerts

### Slack alerts
Edit `alertmanager/alertmanager.yml` and uncomment the slack section:
```yaml
slack_configs:
  - api_url: "https://hooks.slack.com/services/YOUR/WEBHOOK/URL"
    channel: "#alerts"
```

### Email alerts
```yaml
global:
  smtp_smarthost: "smtp.gmail.com:587"
  smtp_from: "alerts@yourcompany.com"
  smtp_auth_username: "alerts@yourcompany.com"
  smtp_auth_password: "your-gmail-app-password"
```

Then reload Alertmanager:
```bash
docker compose restart alertmanager
```

---

## Useful Commands

```bash
# Start the stack
docker compose up -d

# Check all containers are running
docker compose ps

# View logs
docker compose logs -f prometheus
docker compose logs -f grafana
docker compose logs -f sample-app

# Reload Prometheus config (no restart)
curl -X POST http://localhost:9090/-/reload

# Stop everything
docker compose down

# Stop and remove all data (fresh start)
docker compose down -v
```

---

## Folder Structure

```
prometheus-grafana-monitoring-stack/
├── docker-compose.yml           ← start here: docker compose up -d
├── load-generator.sh            ← generates demo traffic
├── prometheus/
│   ├── prometheus.yml           ← scrape config for all exporters
│   └── alert.rules.yml          ← 18 production alert rules
├── alertmanager/
│   └── alertmanager.yml         ← alert routing (email/Slack)
├── grafana/
│   ├── provisioning/
│   │   ├── datasources/         ← auto-connects to Prometheus
│   │   └── dashboards/          ← auto-loads dashboard JSONs
│   └── dashboards/
│       ├── system-overview.json
│       ├── app-performance.json
│       └── database-health.json
├── exporters/
│   └── sample-app/
│       ├── app.js               ← Node.js app with /metrics endpoint
│       ├── package.json
│       └── Dockerfile
├── postgres/
│   └── init.sql                 ← creates tables + seed data
└── nginx/
    └── nginx.conf               ← reverse proxy + stub_status
```

---

## License

MIT — free to use, modify, and extend.

---

*Built by [Naveen](https://github.com/naveen-devops) — Azure & DevOps Engineer*
