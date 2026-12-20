-- Corrección de nombres: Guasones Barcelona -> Indar Barcelona y Whiteness -> Whitenesh.
-- Actualizamos primero las tablas que referencian people.id y luego people.
UPDATE tierlist_entries SET person_id = 'indar-barcelona' WHERE person_id = 'guasones-barcelona';
UPDATE tierlist_entries SET person_id = 'whitenesh' WHERE person_id = 'whiteness';

UPDATE teams SET top = 'indar-barcelona' WHERE top = 'guasones-barcelona';
UPDATE teams SET top = 'whitenesh' WHERE top = 'whiteness';
UPDATE teams SET jg = 'indar-barcelona' WHERE jg = 'guasones-barcelona';
UPDATE teams SET jg = 'whitenesh' WHERE jg = 'whiteness';
UPDATE teams SET mid = 'indar-barcelona' WHERE mid = 'guasones-barcelona';
UPDATE teams SET mid = 'whitenesh' WHERE mid = 'whiteness';
UPDATE teams SET adc = 'indar-barcelona' WHERE adc = 'guasones-barcelona';
UPDATE teams SET adc = 'whitenesh' WHERE adc = 'whiteness';
UPDATE teams SET support = 'indar-barcelona' WHERE support = 'guasones-barcelona';
UPDATE teams SET support = 'whitenesh' WHERE support = 'whiteness';
UPDATE teams SET head_coach = 'indar-barcelona' WHERE head_coach = 'guasones-barcelona';
UPDATE teams SET head_coach = 'whitenesh' WHERE head_coach = 'whiteness';
UPDATE teams SET assistant_coach = 'indar-barcelona' WHERE assistant_coach = 'guasones-barcelona';
UPDATE teams SET assistant_coach = 'whitenesh' WHERE assistant_coach = 'whiteness';

-- Si un votante tenía votos a ambos nombres, conservamos el más reciente para no
-- violar UNIQUE (voter_id, target_type, target_id) al fusionar los IDs.
DELETE FROM votes
WHERE target_type = 'person'
  AND target_id = 'guasones-barcelona'
  AND EXISTS (
    SELECT 1 FROM votes newer
    WHERE newer.voter_id = votes.voter_id
      AND newer.target_type = 'person'
      AND newer.target_id = 'whitenesh'
  );
DELETE FROM votes
WHERE target_type = 'person'
  AND target_id = 'whiteness'
  AND EXISTS (
    SELECT 1 FROM votes newer
    WHERE newer.voter_id = votes.voter_id
      AND newer.target_type = 'person'
      AND newer.target_id = 'indar-barcelona'
  );
UPDATE votes SET target_id = 'indar-barcelona' WHERE target_type = 'person' AND target_id = 'guasones-barcelona';
UPDATE votes SET target_id = 'whitenesh' WHERE target_type = 'person' AND target_id = 'whiteness';

UPDATE people SET id = 'indar-barcelona', slug = 'indar-barcelona', name = 'Indar Barcelona' WHERE id = 'guasones-barcelona';
UPDATE people SET id = 'whitenesh', slug = 'whitenesh', name = 'Whitenesh' WHERE id = 'whiteness';
