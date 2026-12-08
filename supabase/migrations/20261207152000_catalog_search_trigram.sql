CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "Product_public_searchText_trgm_idx"
  ON "Product" USING GIN (lower("searchText") gin_trgm_ops)
  WHERE "visibility" = 'PUBLIC' AND "status" NOT IN ('DRAFT', 'ARCHIVED');
