-- Cover images for the home page carousel.
CREATE TABLE IF NOT EXISTS covers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url TEXT NOT NULL,
  headline TEXT,
  link_path TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
