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
   'Toutes les planètes du système solaire tournent autour du Soleil.', 2),
  ('00000000-0000-4000-8000-000000000d02', '00000000-0000-4000-8000-000000000d00',
   'Quelle planète est la plus proche du Soleil ?',
   array['Vénus', 'Mercure', 'Mars', 'La Terre'], 1,
   'Mercure orbite à environ 58 millions de kilomètres du Soleil.', 2),
  ('00000000-0000-4000-8000-000000000d03', '00000000-0000-4000-8000-000000000d00',
   'Quelle planète est surnommée la planète rouge ?',
   array['Jupiter', 'Saturne', 'Mars', 'Neptune'], 2,
   'L''oxyde de fer de son sol donne à Mars sa couleur rouge.', 2),
  ('00000000-0000-4000-8000-000000000d04', '00000000-0000-4000-8000-000000000d00',
   'Combien de planètes compte le système solaire ?',
   array['7', '8', '9', '10'], 1,
   'Depuis 2006, Pluton est classée planète naine : il reste 8 planètes.', 2),
  ('00000000-0000-4000-8000-000000000d05', '00000000-0000-4000-8000-000000000d00',
   'Quelle est la plus grande planète du système solaire ?',
   array['Saturne', 'La Terre', 'Uranus', 'Jupiter'], 3,
   'Jupiter est une géante gazeuse plus de 300 fois plus massive que la Terre.', 5),
  ('00000000-0000-4000-8000-000000000d06', '00000000-0000-4000-8000-000000000d00',
   'Combien de temps la lumière du Soleil met-elle environ pour atteindre la Terre ?',
   array['8 secondes', '8 minutes', '8 heures', '8 jours'], 1,
   'À 150 millions de kilomètres, la lumière met environ 8 minutes et 20 secondes.', 5),
  ('00000000-0000-4000-8000-000000000d07', '00000000-0000-4000-8000-000000000d00',
   'Quelle planète possède les anneaux les plus visibles ?',
   array['Saturne', 'Mars', 'Vénus', 'Mercure'], 0,
   'Les anneaux de Saturne, faits de glace et de roche, se voient au petit télescope.', 5),
  ('00000000-0000-4000-8000-000000000d08', '00000000-0000-4000-8000-000000000d00',
   'Pourquoi Vénus est-elle la planète la plus chaude ?',
   array['Elle est la plus proche du Soleil', 'Son noyau est en fusion',
         'Son atmosphère épaisse produit un fort effet de serre', 'Elle tourne très vite'], 2,
   'Son atmosphère riche en CO2 retient la chaleur : plus de 460 °C en surface.', 5),
  ('00000000-0000-4000-8000-000000000d09', '00000000-0000-4000-8000-000000000d00',
   'Qu''est-ce qu''une unité astronomique (UA) ?',
   array['La distance moyenne Terre-Soleil', 'La distance parcourue par la lumière en un an',
         'Le diamètre de la Terre', 'La distance Terre-Lune'], 0,
   'Une UA vaut environ 150 millions de kilomètres.', 8),
  ('00000000-0000-4000-8000-000000000d10', '00000000-0000-4000-8000-000000000d00',
   'Où se trouve la ceinture principale d''astéroïdes ?',
   array['Entre la Terre et Mars', 'Entre Mars et Jupiter',
         'Entre Jupiter et Saturne', 'Au-delà de Neptune'], 1,
   'La ceinture principale orbite entre Mars et Jupiter ; Cérès en est le plus gros objet.', 8),
  ('00000000-0000-4000-8000-000000000d11', '00000000-0000-4000-8000-000000000d00',
   'Quelle loi relie la période d''une planète à la taille de son orbite ?',
   array['La loi de Hubble', 'La troisième loi de Kepler',
         'La loi d''Ohm', 'Le principe d''Archimède'], 1,
   'Kepler : le carré de la période est proportionnel au cube du demi-grand axe.', 8),
  ('00000000-0000-4000-8000-000000000d12', '00000000-0000-4000-8000-000000000d00',
   'Pourquoi Pluton n''est-elle plus considérée comme une planète ?',
   array['Elle est trop loin du Soleil', 'Elle n''a pas d''atmosphère',
         'Elle n''a pas fait place nette autour de son orbite', 'Elle n''est pas ronde'], 2,
   'En 2006, l''UAI a exigé qu''une planète domine son voisinage orbital, ce que Pluton ne fait pas.', 8)
on conflict (id) do nothing;

-- Course menu of the demo (needs migration 20261206090000_course_lessons):
-- overview, five lessons, and each question's lesson and choice explanations.
-- Updates and upserts keep the file safe to re-run.

update courses
set overview = 'Le système solaire réunit le Soleil, une étoile, et tout ce qui tourne autour de lui : '
  || 'huit planètes, leurs lunes et une foule de petits corps. On commence par l''ordre des '
  || 'planètes, puis on distingue les planètes rocheuses des géantes, avant de mesurer les '
  || 'distances et de découvrir les lois qui règlent les orbites.'
where id = '00000000-0000-4000-8000-000000000d00';

insert into lessons (id, course_id, title, summary, key_points, example, pitfall, position)
values
  ('00000000-0000-4000-8000-000000000d21', '00000000-0000-4000-8000-000000000d00',
   'Le Soleil et l''ordre des planètes',
   'Le Soleil est l''étoile au centre du système solaire. Huit planètes tournent autour de lui, '
   || 'toujours dans le même ordre en partant du Soleil.',
   array['Le Soleil est une étoile : il produit sa propre lumière.',
         'Ordre des planètes : Mercure, Vénus, la Terre, Mars, Jupiter, Saturne, Uranus, Neptune.',
         'Mercure est la plus proche du Soleil, Neptune la plus lointaine.',
         'Depuis 2006, on compte 8 planètes : Pluton est une planète naine.'],
   'Moyen mnémotechnique : « Me Voici Tout Mouillé, J''ai Suivi Un Nuage ».',
   'Sirius ou l''étoile Polaire sont des étoiles bien plus lointaines : elles ne font pas partie du système solaire.',
   0),
  ('00000000-0000-4000-8000-000000000d22', '00000000-0000-4000-8000-000000000d00',
   'Les planètes rocheuses',
   'Mercure, Vénus, la Terre et Mars sont des planètes telluriques : petites, rocheuses et '
   || 'proches du Soleil. Leur atmosphère, quand elles en ont une, change beaucoup leur climat.',
   array['Les quatre planètes les plus proches du Soleil sont rocheuses.',
         'Mars est rouge à cause de l''oxyde de fer (la rouille) de son sol.',
         'Vénus est la plus chaude (plus de 460 °C) à cause de l''effet de serre de son atmosphère de CO2.'],
   'Mercure est plus proche du Soleil que Vénus, mais beaucoup moins chaude : elle n''a presque pas d''atmosphère pour retenir la chaleur.',
   'La planète la plus chaude n''est pas la plus proche du Soleil : c''est l''atmosphère qui compte.',
   1),
  ('00000000-0000-4000-8000-000000000d23', '00000000-0000-4000-8000-000000000d00',
   'Les planètes géantes',
   'Jupiter, Saturne, Uranus et Neptune sont des géantes, faites surtout de gaz et de glaces. '
   || 'Elles sont bien plus grosses que les planètes rocheuses et ont toutes des anneaux.',
   array['Jupiter est la plus grande planète : plus de 300 fois la masse de la Terre.',
         'Saturne a les anneaux les plus visibles, faits de glace et de roche.',
         'Uranus et Neptune ont aussi des anneaux, mais très fins.'],
   'Au petit télescope, on distingue les anneaux de Saturne et les quatre grandes lunes de Jupiter.',
   'Saturne n''est pas la seule planète à anneaux : c''est juste celle où on les voit le mieux.',
   2),
  ('00000000-0000-4000-8000-000000000d24', '00000000-0000-4000-8000-000000000d00',
   'Mesurer les distances dans l''espace',
   'Les distances du système solaire sont immenses. On les exprime en unités astronomiques (UA) '
   || 'ou en temps de trajet de la lumière.',
   array['1 UA = la distance moyenne Terre-Soleil, environ 150 millions de km.',
         'La lumière va à environ 300 000 km/s.',
         'La lumière du Soleil met environ 8 minutes pour atteindre la Terre.'],
   'Jupiter est à environ 5 UA du Soleil : 5 fois plus loin que la Terre.',
   'Ne pas confondre l''UA avec l''année-lumière, la distance parcourue par la lumière en un an, bien plus grande.',
   3),
  ('00000000-0000-4000-8000-000000000d25', '00000000-0000-4000-8000-000000000d00',
   'Petits corps et lois des orbites',
   'Autour du Soleil tournent aussi des astéroïdes, des comètes et des planètes naines. Toutes '
   || 'ces orbites obéissent aux lois de Kepler.',
   array['La ceinture principale d''astéroïdes se trouve entre Mars et Jupiter.',
         'Une planète doit avoir fait place nette autour de son orbite : Pluton ne le fait pas.',
         '3e loi de Kepler : plus une planète est loin du Soleil, plus sa période de révolution est longue.'],
   'Cérès, le plus gros objet de la ceinture d''astéroïdes, est aussi une planète naine.',
   'Pluton n''a pas été déclassée parce qu''elle est loin ou petite, mais parce qu''elle partage son orbite avec d''autres objets.',
   4)
on conflict (id) do update
set title = excluded.title,
    summary = excluded.summary,
    key_points = excluded.key_points,
    example = excluded.example,
    pitfall = excluded.pitfall,
    position = excluded.position;

update questions as q
set lesson_id = v.lesson_id::uuid,
    choice_explanations = v.choice_explanations
from (values
  ('00000000-0000-4000-8000-000000000d01', '00000000-0000-4000-8000-000000000d21',
   array['Oui : le Soleil est l''étoile autour de laquelle tout tourne.',
         'Sirius est une autre étoile, à plus de 8 années-lumière.',
         'L''étoile Polaire est très lointaine ; elle indique seulement le nord.',
         'Bételgeuse est une étoile géante d''une autre constellation, Orion.']),
  ('00000000-0000-4000-8000-000000000d02', '00000000-0000-4000-8000-000000000d21',
   array['Vénus est la deuxième planète en partant du Soleil.',
         'Oui : Mercure est la première planète.',
         'Mars est la quatrième planète, après la Terre.',
         'La Terre est la troisième planète.']),
  ('00000000-0000-4000-8000-000000000d03', '00000000-0000-4000-8000-000000000d22',
   array['Jupiter est une géante gazeuse aux bandes beiges et brunes.',
         'Saturne est jaune pâle et connue pour ses anneaux.',
         'Oui : l''oxyde de fer de son sol la rend rouge.',
         'Neptune est bleue à cause du méthane de son atmosphère.']),
  ('00000000-0000-4000-8000-000000000d04', '00000000-0000-4000-8000-000000000d21',
   array['Il en manque une : on en compte huit.',
         'Oui : huit planètes depuis 2006.',
         'C''était le compte avant 2006, quand Pluton était encore une planète.',
         'Aucune classification n''a jamais compté dix planètes.']),
  ('00000000-0000-4000-8000-000000000d05', '00000000-0000-4000-8000-000000000d23',
   array['Saturne est la deuxième plus grande, derrière Jupiter.',
         'La Terre est une petite planète rocheuse.',
         'Uranus est une géante, mais bien plus petite que Jupiter.',
         'Oui : Jupiter est la plus grande et la plus massive.']),
  ('00000000-0000-4000-8000-000000000d06', '00000000-0000-4000-8000-000000000d24',
   array['Bien trop court : en 8 secondes la lumière ne fait que 2,4 millions de km.',
         'Oui : 150 millions de km à 300 000 km/s, environ 8 minutes.',
         'Bien trop long : en 8 heures la lumière dépasse Neptune.',
         'Bien trop long : en 8 jours la lumière sort largement du système solaire.']),
  ('00000000-0000-4000-8000-000000000d07', '00000000-0000-4000-8000-000000000d23',
   array['Oui : ses anneaux de glace se voient au petit télescope.',
         'Mars n''a pas d''anneaux, seulement deux petites lunes.',
         'Vénus n''a ni anneaux ni lune.',
         'Mercure n''a ni anneaux ni lune.']),
  ('00000000-0000-4000-8000-000000000d08', '00000000-0000-4000-8000-000000000d22',
   array['Faux : Mercure est plus proche du Soleil, mais moins chaude.',
         'Le noyau ne chauffe pas la surface à ce point.',
         'Oui : son atmosphère de CO2 retient la chaleur.',
         'Vénus tourne au contraire très lentement sur elle-même.']),
  ('00000000-0000-4000-8000-000000000d09', '00000000-0000-4000-8000-000000000d24',
   array['Oui : 1 UA vaut environ 150 millions de km.',
         'Ça, c''est l''année-lumière, une unité bien plus grande.',
         'Le diamètre de la Terre fait environ 12 700 km, bien moins qu''une UA.',
         'La distance Terre-Lune fait environ 384 000 km, bien moins qu''une UA.']),
  ('00000000-0000-4000-8000-000000000d10', '00000000-0000-4000-8000-000000000d25',
   array['Entre la Terre et Mars, il n''y a pas de ceinture d''astéroïdes.',
         'Oui : la ceinture principale est entre Mars et Jupiter.',
         'Entre Jupiter et Saturne, il n''y a pas de ceinture.',
         'Au-delà de Neptune se trouve la ceinture de Kuiper, pas la ceinture principale.']),
  ('00000000-0000-4000-8000-000000000d11', '00000000-0000-4000-8000-000000000d25',
   array['La loi de Hubble décrit l''expansion de l''Univers, pas les orbites.',
         'Oui : elle relie la période au demi-grand axe de l''orbite.',
         'La loi d''Ohm concerne l''électricité.',
         'Le principe d''Archimède concerne les objets plongés dans un fluide.']),
  ('00000000-0000-4000-8000-000000000d12', '00000000-0000-4000-8000-000000000d25',
   array['La distance ne compte pas dans la définition d''une planète.',
         'Pluton a une atmosphère très fine, et ce n''est pas un critère.',
         'Oui : elle partage son orbite avec d''autres objets de la ceinture de Kuiper.',
         'Pluton est ronde : c''est justement pour ça qu''elle est une planète naine.'])
) as v(id, lesson_id, choice_explanations)
where q.id = v.id::uuid;
