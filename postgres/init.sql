-- Sample ecommerce schema for monitoring demo
-- This runs automatically when PostgreSQL container first starts

CREATE TABLE IF NOT EXISTS products (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    price       DECIMAL(10, 2) NOT NULL,
    stock       INTEGER DEFAULT 0,
    created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
    id          SERIAL PRIMARY KEY,
    product_id  INTEGER REFERENCES products(id),
    quantity    INTEGER NOT NULL DEFAULT 1,
    status      VARCHAR(20) DEFAULT 'pending',
    created_at  TIMESTAMP DEFAULT NOW()
);

-- Seed sample data
INSERT INTO products (name, price, stock) VALUES
    ('Running Shoes', 89.99, 150),
    ('Sports T-Shirt', 29.99, 300),
    ('Training Shorts', 39.99, 200),
    ('Water Bottle', 19.99, 500),
    ('Gym Bag', 59.99, 100),
    ('Yoga Mat', 34.99, 75),
    ('Resistance Bands', 24.99, 250),
    ('Jump Rope', 14.99, 400),
    ('Dumbbell Set', 149.99, 50),
    ('Protein Powder', 49.99, 180)
ON CONFLICT DO NOTHING;

INSERT INTO orders (product_id, quantity, status) VALUES
    (1, 2, 'completed'),
    (3, 1, 'completed'),
    (5, 1, 'pending'),
    (2, 3, 'completed'),
    (7, 2, 'shipped'),
    (4, 1, 'completed'),
    (9, 1, 'pending'),
    (6, 2, 'completed')
ON CONFLICT DO NOTHING;

-- Enable pg_stat_statements for query monitoring
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
