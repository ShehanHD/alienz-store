-- Cookieless visitor counter (api/routers/traffic.py).
-- `visitor` is a hash made with a random salt that is deleted after its day,
-- so it cannot be traced to a person or linked across days. No IP is stored.
CREATE TABLE IF NOT EXISTS page_views (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  day DATE NOT NULL DEFAULT CURRENT_DATE,
  visitor TEXT NOT NULL,
  path TEXT NOT NULL,
  referrer_host TEXT,
  device TEXT NOT NULL CHECK (device IN ('desktop', 'mobile', 'tablet'))
);
CREATE INDEX IF NOT EXISTS idx_page_views_day_visitor ON page_views (day, visitor);

CREATE TABLE IF NOT EXISTS visitor_salts (
  day DATE PRIMARY KEY,
  salt TEXT NOT NULL
);
