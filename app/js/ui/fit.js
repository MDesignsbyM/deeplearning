// The big word stays on one line: when it is wider than its box, its size shrinks just enough to fit.
// Call it once the word is laid out (it reads two widths, and writes a size only when the word overflows).
export function fitBig(big) {
  for (let i = 0; i < 3 && big && big.scrollWidth > big.clientWidth + 1; i++) {
    const size = parseFloat(getComputedStyle(big).fontSize);
    big.style.fontSize = `${Math.floor((size * big.clientWidth) / big.scrollWidth * 10) / 10}px`;
  }
}
