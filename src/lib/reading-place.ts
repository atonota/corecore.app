// The main content holds the focus after a cookie choice and after the link to the content, while the page may
// stand anywhere. The browser would then go on from the first link of the main content and jump back to the
// start. So the focus first moves, unseen, to the element right before the first control on the screen (it
// shows half of itself or fills half of the screen; a list that sticks beside the text does not count, unless the
// press was in it). The browser does the rest itself: Tab and Alt+Tab keep their meaning in Safari. After a press the reading goes on from there while that place is on the screen: from the pressed
// letter, or from the pressed element where there is no text.
const main = document.querySelector<HTMLElement>('#main');
const CONTROLS = 'a[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]';
const rendered = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible' && !el.closest('[inert], details:not([open]) > :not(summary)');
let pressed: Element | null = null;
let pressedAt = 0;
/** Remembers a press on the main content until the focus goes to a control. */
export function follow(event: Event) {
  const { type, target } = event;
  if (type === 'mousedown') {
    pressed = main?.contains(target as Node) ? (target as Element) : null;
    pressedAt = (event as MouseEvent).pageY;
  } else if (target !== main) pressed = null;
}
document.addEventListener('mousedown', follow, true);
document.addEventListener('focusin', follow);
/**
 * The pressed letter. A press leaves the start of the selection there: in the pressed element, or in a link of it that
 * stands right before the place. A press beside the text gives the letter on the same line. On other empty room it would
 * lie far away, or in a list that sticks beside the text, so the element counts.
 * A press left of a line that begins with a link or a question gives its first letter, or the unseen space before it.
 * That control (`ahead`) is still to be read, and its box is the place.
 */
function pressedLetter() {
  const { anchorNode: text, anchorOffset: at } = getSelection() ?? {};
  if (!pressed?.contains(text!) || !(text instanceof Text)) return null;
  for (let part = text.parentElement!; part !== pressed; part = part.parentElement!) if (getComputedStyle(part).position === 'sticky') return null;
  const letter = document.createRange();
  letter.setStart(text, Math.max(0, Math.min(at!, text.length - 1)));
  letter.setEnd(text, Math.min(text.length, letter.startOffset + 1));
  const control = text.parentElement!.closest(CONTROLS);
  const read = document.createRange();
  if (control && control !== main) {
    read.setStart(control, 0);
    read.setEnd(text, at!);
  }
  // A line of text is a little higher than its letters. A press below that is past the control.
  const beside = !!control && pressedAt <= control.getBoundingClientRect().bottom + scrollY + 4;
  const ahead = beside && control !== main && !read.toString().trim() ? control : null;
  const box = ahead?.getBoundingClientRect() ?? letter.getClientRects()[0] ?? pressed.getBoundingClientRect();
  const sameLine = Math.abs(box.top + box.height / 2 + scrollY - pressedAt) <= box.height;
  return sameLine || text.parentElement === pressed || text.parentElement!.parentElement === pressed ? { letter, ahead, box } : null;
}
main?.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab' || event.target !== main || event.ctrlKey || event.metaKey) return;
  const header = Math.max(0, document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0);
  // The browser keeps the page's scroll padding free: a control inside it would be moved to the middle of the screen.
  const line = Math.max(header, parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
  const seen = ({ top, bottom }: DOMRect) => top < innerHeight && bottom > line;
  const onScreen = (el: Element) => seen(el.getBoundingClientRect());
  const place = pressedLetter();
  const point = place && seen(place.box) ? place.letter : null;
  const from = !place && pressed && onScreen(pressed) ? pressed : main;
  if (!point && from === main && main.getBoundingClientRect().top >= header) return;
  const next = Array.from(document.querySelectorAll<HTMLElement>(CONTROLS)).filter((el) => {
    if (el.tabIndex < 0 || el.matches(':disabled')) return false;
    if (point) return (el === place!.ahead || point.comparePoint(el, 0) > 0) && rendered(el);
    if (!(from.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
    const box = el.getBoundingClientRect();
    // On empty room the reading goes on below the press.
    if (from === pressed && box.bottom + scrollY < pressedAt) return false;
    if (box.bottom <= line || box.bottom - line < Math.min(box.height, innerHeight - line) / 2 || !rendered(el)) return false;
    for (let part: Element | null = el; part && part !== main; part = part.parentElement) {
      if (getComputedStyle(part).position === 'sticky' && !part.contains(from)) return false;
    }
    return true;
  });
  const target = (!point && next.find(onScreen)) || next[0];
  if (!target) return;
  if (event.shiftKey) {
    target.focus({ preventScroll: true });
    return;
  }
  const walker = document.createTreeWalker(main.parentElement!, NodeFilter.SHOW_ELEMENT);
  walker.currentNode = target;
  for (let el = walker.previousNode() as HTMLElement | null; el && el !== main; el = walker.previousNode() as HTMLElement | null) {
    // Safari takes <details> as a unit and passes its question over, so the focus never goes to <details> itself. From
    // a part of a control Safari may step back to that control, so the control itself takes the focus.
    if (!rendered(el) || el.localName === 'details') continue;
    const spot = el.closest<HTMLElement>('a[href], button, summary') ?? el;
    const lent = spot.tabIndex < 0 && !spot.hasAttribute('tabindex');
    if (lent) {
      spot.setAttribute('tabindex', '-1');
      spot.addEventListener('blur', () => spot.removeAttribute('tabindex'), { once: true });
    }
    spot.focus({ preventScroll: true });
    if (document.activeElement === spot) return;
    if (lent) spot.removeAttribute('tabindex');
  }
});
