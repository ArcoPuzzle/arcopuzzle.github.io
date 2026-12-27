// Usernames the filter refuses and ordinary ones it must let through (Run M14), read by tests/namefilter.test.js and server/tests/namefilter.test.js
export const REFUSED = [
  // from the Worker's earlier list test
  'Fuck_you', 'FUCK', 'sh1t', 'sh1t_head', 'N1GGER', 'b1tch', '5lut', 'fuuuuck', 'kkk_fan', 'h1tl3r', 'w4nk3r', 'a_s_s', 'xX_c0ck_Xx',
  'f.u.c.k', 'a-s-s', 'sh!t', '$lut', 'c.o.c.k',
  // slurs and hate, with swaps
  'n1gga', 'NiGGeR_99', 'f4gg0t', 'fag', 'k1ke', 'sp1c', 'ch1nk', 'g00k', 'r3tard', 'tr4nny', 'nazi', 'N4Z1', 'neonazi_x', 'heilhitler', 'white_power', 'kkk', '1488', 'wetback', 'raghead',
  // sexual
  'p0rn', 'pussy_slayer', 'p3n1s', 'd1ld0', 'blowjob', 'cumshot', 'milf_hunter', 'h3ntai', 'boobs', 'sexy', 's3x', 'naked', 'horny_guy', 'creampie', 'rapist', 'pedo', 'molester', 'jizz', 'tits',
  // abuse
  'kill_yourself', 'kys', 'cunt', 'twat', 'wanker', 'bastard', 'asshole', 'dickhead', 'motherfucker', 'bitch_please', 'jackass', 'stfu',
  // marks for letters and spaced out letters
  'bi+ch', 'sh|t', 'f_u_c_k', 'n.i.g.g.e.r', 'p_o_r_n', 'c-u-n-t', 'fuuuuuuck', 'shiiiit', 'f u c k', 's h i t',
];
export const ALLOWED = [
  // from the Worker's earlier list test
  'Dick', 'Dick_Tracy', // Run FL2: a given name
  'classic_grass', 'grape_drape', 'document', 'Brutalist_01', 'peacock', 'Dickens', 'as_good', 'analysis', 'sussex', 'kenK', 'Kiki', 'cumulus', 'raptor', 'Assembly_7', ':D', '<3', 'a.s.good', 'class.act', 'p.e.n.c.i.l',
  // places and words that hold a refused word inside them
  'Scunthorpe', 'Penistone', 'Essex', 'Middlesex', 'Sussex_Lad', 'Hancock', 'Cockburn', 'Hitchcock', 'cocktail', 'cockpit', 'shiitake', 'therapist', 'snigger', 'niggardly', 'retardant', 'swanky', 'Wankel', 'pussycat', 'Milford',
  'assassin', 'bass_player', 'passion', 'grasshopper', 'compass', 'embassy', 'Cassandra', 'Massachusetts', 'harass_no', 'cumbersome', 'Cumbria', 'cucumber', 'scum', 'document_7', 'circumference',
  'analog', 'canal', 'banal', 'Janus', 'manuscript', 'arsenal', 'sextant', 'sexton', 'Essex_88', 'Titan', 'titanic', 'Clitheroe', 'Semenov', 'thorny', 'Spice', 'spicy', 'raccoon', 'cocoon', 'tycoon', 'Japan', 'Pakistan', 'Niger', 'Nigeria',
  'Nazir', 'Nazira', 'Ashkenazi', 'grape', 'drape', 'scrape', 'skyscraper', 'shift', 'shiver', 'Dickinson', 'Dickson', 'Hitchens', 'butter', 'button', 'class', 'glass', 'brass', 'mass', 'pass',
  'Sandra', 'Kyle', 'Pippa', 'Uranus_fan', 'cocoa', 'Cockney', 'Peniston', 'Bob', 'Bobby', 'boo', 'Hugh', 'Ann', 'Annie', 'Anastasia', 'Shilpa', 'Kevin', 'Pat', 'Willy', 'Hoang', 'Dong', 'Phuc_2', 'Fanny',
  'concrete_99', 'Brutalist', 'Arcology_fan', 'slab_king', 'pencil', 'architect', 'Le_Corbusier', 'Tadao', 'Ken', 'Mira',
];
