#!/bin/bash
# =============================================================================
#  load-generator.sh
#  Generates realistic traffic to the sample app so Grafana dashboards
#  show interesting data for screenshots and demos.
#  Run: bash load-generator.sh
#  Stop: Ctrl+C
# =============================================================================

BASE_URL="http://localhost:8080"
echo "Starting load generator → $BASE_URL"
echo "Press Ctrl+C to stop"
echo ""

REQUEST_COUNT=0

while true; do
  # 60% normal product browsing
  curl -s "$BASE_URL/api/products" > /dev/null &

  # 20% order listing
  curl -s "$BASE_URL/api/orders" > /dev/null &

  # 10% slow endpoint (generates latency metrics)
  if (( RANDOM % 10 == 0 )); then
    curl -s "$BASE_URL/api/slow" > /dev/null &
  fi

  # 10% error endpoint (generates error rate metrics)
  if (( RANDOM % 10 == 0 )); then
    curl -s "$BASE_URL/api/error" > /dev/null &
  fi

  # 5% order creation (POST)
  if (( RANDOM % 20 == 0 )); then
    curl -s -X POST "$BASE_URL/api/orders" \
      -H "Content-Type: application/json" \
      -d "{\"product_id\": $((RANDOM % 10 + 1)), \"quantity\": $((RANDOM % 5 + 1))}" > /dev/null &
  fi

  REQUEST_COUNT=$((REQUEST_COUNT + 1))

  if (( REQUEST_COUNT % 20 == 0 )); then
    echo "[$(date +%H:%M:%S)] Sent $REQUEST_COUNT request batches — check Grafana at http://localhost:3000"
  fi

  sleep 0.5
done
