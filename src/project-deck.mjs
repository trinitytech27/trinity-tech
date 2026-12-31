// Pure geometry: card below moves from the bottom edge towards its sticky top.
export const deckProgress = (cardTop, cardHeight, nextTop, nextPinnedTop) => {
  const start = cardTop + cardHeight;
  const range = Math.max(1, start - nextPinnedTop);
  return Math.max(0, Math.min(1, (start - nextTop) / range));
};
export const deckDepth = (active, index, nextProgress) => {
  if (index > active) return 0;
  return Math.min(3, Math.max(0, active - index, nextProgress));
};

// Follow raw document travel from a card's sticky arrival, not only the
// moment its successor overlaps. This is continuous and exactly reversible.
export const deckHandoff = (markerTop, pinnedTop, interval) =>
  Math.max(0, Math.min(1, (pinnedTop - markerTop) / Math.max(1, interval)));

// The final card stops at the same sticky target; a short reading beat
// replaces a completely stationary full preceding interval.
export const deckTerminalDwell = (interval) => Math.round(Math.max(96, Math.min(156, interval * .26)));