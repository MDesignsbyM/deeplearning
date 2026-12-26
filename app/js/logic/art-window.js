// Which cards get their art drawn: the card on screen and NEAR cards each side.
// Art stays until a card is more than FAR cards away (design 7.4).
export const NEAR = 2, FAR = 4;

export function artWindow(current, total, drawn) {
  const add = [], remove = [];
  for (let i = Math.max(0, current - NEAR); i <= Math.min(total - 1, current + NEAR); i++) if (!drawn.has(i)) add.push(i);
  for (const i of [...drawn].sort((a, b) => a - b)) if (i >= total || Math.abs(i - current) > FAR) remove.push(i);
  return { add, remove };
}
