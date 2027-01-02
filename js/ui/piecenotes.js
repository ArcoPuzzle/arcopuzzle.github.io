// Short notes drawn over placed pieces while a trait is hovered
// screenAbove(id): the screen point at a piece's top as [x, y], or null
export function createPieceNotes(screenAbove) {
  const notes = new Map();
  function follow() {
    for (const [id, note] of notes) {
      const point = screenAbove(id);
      note.hidden = !point;
      if (point) Object.assign(note.style, { left: `${Math.round(point[0])}px`, top: `${Math.round(point[1])}px` });
    }
  }
  return {
    follow,
    show(ids, text) {
      for (const note of notes.values()) note.remove();
      notes.clear();
      for (const id of ids) {
        const note = document.createElement('div');
        note.className = 'tag-tooltip piece-note';
        note.textContent = text;
        document.body.append(note);
        notes.set(id, note);
      }
      follow();
    },
  };
}
