-- Las fotos están en public/people/<slug>.webp y se sirven desde /people/<slug>.webp.
UPDATE people SET photo_url = '/people/' || slug || '.webp' WHERE photo_url IS NULL;
