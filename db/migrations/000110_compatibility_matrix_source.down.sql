ALTER TABLE compatibility_matrices
    DROP CONSTRAINT IF EXISTS chk_compatibility_matrices_source;
ALTER TABLE compatibility_matrices
    DROP COLUMN IF EXISTS source;
