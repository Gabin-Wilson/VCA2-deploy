-- Demo course for the hackathon pitch: published, playable at /c/DEMO2026.
-- Its admin_token_hash is not a SHA-256 digest, so no admin link can match it:
-- the demo course cannot be edited or deleted from the app.
-- Run once in the Supabase SQL editor after the migrations; safe to re-run.

insert into courses (id, title, share_code, admin_token_hash, status)
values (
  '00000000-0000-4000-8000-000000000d00',
  'Démo : le système solaire',
  'DEMO2026',
  'demo-course-without-admin-access',
  'published'
)
on conflict (id) do nothing;

insert into questions (id, course_id, prompt, choices, correct_index, explanation, difficulty)
values
  ('00000000-0000-4000-8000-000000000d01', '00000000-0000-4000-8000-000000000d00',
   'Quelle est l''étoile au centre du système solaire ?',
   array['Le Soleil', 'Sirius', 'L''étoile Polaire', 'Bételgeuse'], 0,
   'Toutes les planètes du système solaire tournent autour du Soleil.', 1),
  ('00000000-0000-4000-8000-000000000d02', '00000000-0000-4000-8000-000000000d00',
   'Quelle planète est la plus proche du Soleil ?',
   array['Vénus', 'Mercure', 'Mars', 'La Terre'], 1,
   'Mercure orbite à environ 58 millions de kilomètres du Soleil.', 1),
  ('00000000-0000-4000-8000-000000000d03', '00000000-0000-4000-8000-000000000d00',
   'Quelle planète est surnommée la planète rouge ?',
   array['Jupiter', 'Saturne', 'Mars', 'Neptune'], 2,
   'L''oxyde de fer de son sol donne à Mars sa couleur rouge.', 1),
  ('00000000-0000-4000-8000-000000000d04', '00000000-0000-4000-8000-000000000d00',
   'Combien de planètes compte le système solaire ?',
   array['7', '8', '9', '10'], 1,
   'Depuis 2006, Pluton est classée planète naine : il reste 8 planètes.', 1),
  ('00000000-0000-4000-8000-000000000d05', '00000000-0000-4000-8000-000000000d00',
   'Quelle est la plus grande planète du système solaire ?',
   array['Saturne', 'La Terre', 'Uranus', 'Jupiter'], 3,
   'Jupiter est une géante gazeuse plus de 300 fois plus massive que la Terre.', 2),
  ('00000000-0000-4000-8000-000000000d06', '00000000-0000-4000-8000-000000000d00',
   'Combien de temps la lumière du Soleil met-elle environ pour atteindre la Terre ?',
   array['8 secondes', '8 minutes', '8 heures', '8 jours'], 1,
   'À 150 millions de kilomètres, la lumière met environ 8 minutes et 20 secondes.', 2),
  ('00000000-0000-4000-8000-000000000d07', '00000000-0000-4000-8000-000000000d00',
   'Quelle planète possède les anneaux les plus visibles ?',
   array['Saturne', 'Mars', 'Vénus', 'Mercure'], 0,
   'Les anneaux de Saturne, faits de glace et de roche, se voient au petit télescope.', 2),
  ('00000000-0000-4000-8000-000000000d08', '00000000-0000-4000-8000-000000000d00',
   'Pourquoi Vénus est-elle la planète la plus chaude ?',
   array['Elle est la plus proche du Soleil', 'Son noyau est en fusion',
         'Son atmosphère épaisse produit un fort effet de serre', 'Elle tourne très vite'], 2,
   'Son atmosphère riche en CO2 retient la chaleur : plus de 460 °C en surface.', 2),
  ('00000000-0000-4000-8000-000000000d09', '00000000-0000-4000-8000-000000000d00',
   'Qu''est-ce qu''une unité astronomique (UA) ?',
   array['La distance moyenne Terre-Soleil', 'La distance parcourue par la lumière en un an',
         'Le diamètre de la Terre', 'La distance Terre-Lune'], 0,
   'Une UA vaut environ 150 millions de kilomètres.', 3),
  ('00000000-0000-4000-8000-000000000d10', '00000000-0000-4000-8000-000000000d00',
   'Où se trouve la ceinture principale d''astéroïdes ?',
   array['Entre la Terre et Mars', 'Entre Mars et Jupiter',
         'Entre Jupiter et Saturne', 'Au-delà de Neptune'], 1,
   'La ceinture principale orbite entre Mars et Jupiter ; Cérès en est le plus gros objet.', 3),
  ('00000000-0000-4000-8000-000000000d11', '00000000-0000-4000-8000-000000000d00',
   'Quelle loi relie la période d''une planète à la taille de son orbite ?',
   array['La loi de Hubble', 'La troisième loi de Kepler',
         'La loi d''Ohm', 'Le principe d''Archimède'], 1,
   'Kepler : le carré de la période est proportionnel au cube du demi-grand axe.', 3),
  ('00000000-0000-4000-8000-000000000d12', '00000000-0000-4000-8000-000000000d00',
   'Pourquoi Pluton n''est-elle plus considérée comme une planète ?',
   array['Elle est trop loin du Soleil', 'Elle n''a pas d''atmosphère',
         'Elle n''a pas fait place nette autour de son orbite', 'Elle n''est pas ronde'], 2,
   'En 2006, l''UAI a exigé qu''une planète domine son voisinage orbital, ce que Pluton ne fait pas.', 3)
on conflict (id) do nothing;
