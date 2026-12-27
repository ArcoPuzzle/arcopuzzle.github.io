// Words refused in new usernames, at sign up and rename; never shown in the game
// contains: refused anywhere in the name; whole: refused as the whole name or one part of it
// allow: ordinary words read past before the contains check; raw: refused as typed, before any letter swaps
export const NAME_WORDS = {
  contains: [
    // abuse
    'fuck', 'shit', 'cunt', 'bitch', 'bastard', 'asshole', 'arsehole', 'butthole', 'dickhead', 'cocksuck', 'wank', 'twat', 'bollock', 'skank', 'jackass', 'dumbass', 'douchebag', 'pissoff', 'killyourself', 'killurself', 'gokys',
    // slurs and hate
    'nigger', 'nigga', 'niggr', 'faggot', 'retard', 'tranny', 'shemale', 'wetback', 'raghead', 'towelhead', 'jigaboo', 'porchmonkey', 'sandnig', 'hitler', 'neonazi', 'nazism', 'siegheil', 'heilhit', 'whitepower', 'whitepride', 'kkk', 'killjews', 'hatejews', 'gasjews', 'killgays', 'killblacks', 'killmuslims',
    // sexual
    'whore', 'slut', 'pussy', 'porn', 'penis', 'vagina', 'dildo', 'blowjob', 'handjob', 'rimjob', 'cumshot', 'creampie', 'gangbang', 'bukkake', 'hentai', 'milf', 'orgasm', 'masturbat', 'fetish', 'bdsm', 'titties', 'sperm', 'erotic', 'incest', 'rapist', 'rapeyou', 'molest', 'pedophile', 'paedo', 'bestiality', 'zoophil', 'necrophil',
  ],
  whole: [
    'ass', 'arse', 'piss', 'prick', 'slag', 'douche', 'thot', 'kys', 'stfu', 'gtfo',
    'fag', 'fags', 'spic', 'chink', 'gook', 'coon', 'kike', 'paki', 'jap', 'dyke', 'beaner', 'spaz', 'nazi', 'nazis',
    'rape', 'raped', 'cum', 'dick', 'cock', 'tits', 'boob', 'boobs', 'clit', 'anal', 'anus', 'sex', 'sexy', 'horny', 'nude', 'nudes', 'naked', 'semen', 'jizz', 'fap', 'orgy', 'boner', 'pedo', 'nonce',
  ],
  allow: [
    'scunthorpe', 'peniston', 'shiitake', 'therapist', 'snigger', 'niggard', 'retardant', 'retarder', 'swank', 'wankel', 'pussycat', 'pussywillow', 'sperma', 'spermaceti', 'cockpit', 'hancock', 'peacock', 'shitake', 'milford',
  ],
  raw: ['1488'],
};
