// Gives the consent banner's text enough room on small screens. The banner may cover 45 % of the screen;
// when the buttons leave the text less than --consent-text-min, it may grow up to the whole screen. If even
// that is too little, or without this file, it scrolls as one piece (no [data-pinned]). CSS cannot know how
// high the wrapped buttons are, so this file measures them. Consent.astro loads it when the banner opens: a
// visitor who has decided never fetches it.
const banner = document.querySelector('[data-consent]');
const [inner, body, actions] = ['.consent-inner', '.consent-body', '.consent-actions'].map((s) => banner.querySelector(s));
const toggle = banner.querySelector('[data-consent-action="settings"]');
const root = document.documentElement;

// Keeps the page's last lines and any focused control clear of the banner.
const reserve = () => {
  const room = banner.hidden ? '' : `${banner.offsetHeight}px`;
  document.body.style.paddingBlockEnd = room;
  root.style.scrollPaddingBlockEnd = room;
};

// The banner opened before this file arrived: its layout stays as it is, so no button moves under a finger.
// It is measured once the visitor opens the settings, or at the next opening.
let late = getComputedStyle(banner).visibility === 'visible';

const fit = () => {
  if (banner.hidden || late) return;
  // Measured in the pinned layout: a scroll bar of the whole banner would narrow the buttons.
  const scrolled = banner.scrollTop;
  banner.setAttribute('data-pinned', '');
  // Wide screens with closed settings: text and buttons share one grid, and that grid scrolls.
  if (!body.getClientRects().length) {
    banner.style.removeProperty('--consent-chrome');
    return;
  }
  // Everything but the text: the buttons and the space around the content.
  const { paddingBlockStart, paddingBlockEnd, rowGap } = getComputedStyle(inner);
  const chrome = [paddingBlockStart, paddingBlockEnd, rowGap].reduce((sum, v) => sum + (parseFloat(v) || 0), actions.getBoundingClientRect().height);
  banner.style.setProperty('--consent-chrome', `${chrome}px`);
  const limits = getComputedStyle(banner);
  const room = parseFloat(limits.getPropertyValue('--consent-text-min')) * parseFloat(getComputedStyle(root).fontSize);
  if (chrome + Math.min(room, body.scrollHeight) <= parseFloat(limits.maxHeight) + 1) return;
  banner.removeAttribute('data-pinned');
  banner.scrollTop = scrolled;
};

// Scrolls the banner, never the page. Opened settings: the first optional choice comes into view with a
// whole group at the upper edge, so no line is cut there. Closed settings: the button is in view again.
const reveal = () => {
  const scroller = banner.hasAttribute('data-pinned') ? body : banner;
  const box = scroller.getBoundingClientRect();
  const at = (el, side) => el.getBoundingClientRect()[side] - box.top + scroller.scrollTop;
  if (toggle.getAttribute('aria-expanded') !== 'true') {
    if (scroller === banner) scroller.scrollTop = Math.ceil(at(toggle, 'bottom') - box.height);
    return;
  }
  const choice = banner.querySelector('[data-consent-category]').closest('.consent-category');
  const groups = [...choice.parentElement.children];
  const starts = groups.slice(0, groups.indexOf(choice) + 1).map((el) => at(el, 'top'));
  const least = at(choice, 'bottom') - box.height;
  scroller.scrollTop = least > 0 ? Math.floor(starts.find((top) => top >= least) ?? starts.at(-1)) : 0;
};

// The settings button, or the footer link while the banner is open or closing. The banner's own script has
// already shown or hidden the settings when this runs.
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-consent-action="settings"], [data-consent-open]')) return;
  late = false;
  fit();
  reveal();
  reserve();
});
// The banner opens, closes or changes its height; larger text and longer labels change the buttons.
// The footer link opens it with the settings, so their first choice comes into view then too.
let shown = !banner.hidden;
new ResizeObserver(() => {
  const opened = !shown && !banner.hidden;
  shown = !banner.hidden;
  if (banner.hidden) late = false;
  reserve();
  requestAnimationFrame(() => {
    fit();
    if (opened && toggle.getAttribute('aria-expanded') === 'true') reveal();
  });
}).observe(banner);
new ResizeObserver(() => requestAnimationFrame(fit)).observe(actions);
addEventListener('resize', fit);
fit();
if (!late && toggle.getAttribute('aria-expanded') === 'true') reveal();
reserve();
