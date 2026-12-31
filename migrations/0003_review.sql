CREATE TABLE IF NOT EXISTS review_orders (
 ref TEXT PRIMARY KEY, project TEXT NOT NULL, store TEXT NOT NULL,
 mode TEXT NOT NULL CHECK(mode IN ('live','test')), buyer TEXT NOT NULL,
 tier TEXT NOT NULL, period TEXT NOT NULL, product TEXT NOT NULL,
 cents INTEGER NOT NULL, currency TEXT NOT NULL, session TEXT UNIQUE,
 period_no INTEGER DEFAULT 0, stopped INTEGER DEFAULT 0, provider_order TEXT, valid_until INTEGER, created INTEGER NOT NULL,
 UNIQUE(store,mode,provider_order)
);
CREATE INDEX IF NOT EXISTS review_buyer ON review_orders(project,store,buyer,created);
CREATE TABLE review_usage (buyer TEXT NOT NULL, month TEXT NOT NULL, action TEXT NOT NULL, operation TEXT NOT NULL, PRIMARY KEY(buyer,action,operation));
CREATE INDEX usage_month ON review_usage(buyer,action,month);
