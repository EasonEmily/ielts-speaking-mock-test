CREATE TABLE IF NOT EXISTS preview_orders (
 ref TEXT PRIMARY KEY, project TEXT NOT NULL, store TEXT NOT NULL,
 mode TEXT NOT NULL CHECK(mode='test'), buyer TEXT NOT NULL,
 tier TEXT NOT NULL, period TEXT NOT NULL, product TEXT NOT NULL,
 cents INTEGER NOT NULL, currency TEXT NOT NULL, session TEXT UNIQUE,
 provider_order TEXT, valid_until INTEGER, created INTEGER NOT NULL,
 UNIQUE(store,mode,provider_order)
);
CREATE INDEX IF NOT EXISTS preview_buyer ON preview_orders(project,store,buyer,created);
