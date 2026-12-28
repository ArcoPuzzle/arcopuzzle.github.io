# Redirect for the old address

These files send every old Arco link to the same place at https://arcopuzzle.github.io/. The game does not use them.

Once the game's repo has moved, make a new repo named `Arco` on the KenChollacoop2005 account, put `index.html` and `404.html` at its top level, and turn on Pages (branch `main`, folder `/ (root)`).

- `index.html` answers https://kenchollacoop2005.github.io/Arco/.
- `404.html` is the same page. GitHub shows it for every other path under `/Arco/`, so `/Arco/admin.html` goes to `/admin.html`. The part after `?` and `#` is kept.
- A browser that was signed in at the old address arrives with `?moved=1`. The game then shows one line about the move and removes the mark.

Keep the repo for as long as old links are around.
