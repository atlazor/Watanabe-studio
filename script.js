const hero = document.querySelector('.hero');
const sculpture = hero.querySelector('.figure');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let x = 0;
let y = 0;
let targetX = 0;
let targetY = 0;
hero.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
  const bounds = hero.getBoundingClientRect();
  targetX = (event.clientX - bounds.left) / bounds.width - 0.5;
  targetY = (event.clientY - bounds.top) / bounds.height - 0.5;
});

hero.addEventListener('pointerleave', () => {
  targetX = 0;
  targetY = 0;
});

let heroFrame = 0;
function renderParallax() {
  x += (targetX - x) * 0.075;
  y += (targetY - y) * 0.075;
  const progress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight));
  const reduce = reducedMotion.matches;
  hero.style.setProperty('--px', (reduce ? 0 : x * 34) + 'px');
  hero.style.setProperty('--py', (reduce ? 0 : y * 22) + 'px');
  hero.style.setProperty('--tx', (reduce ? 0 : -x * 16) + 'px');
  hero.style.setProperty('--ty', (reduce ? 0 : -y * 12) + 'px');
  hero.style.setProperty('--sy', (reduce ? 0 : progress * 100) + 'px');
  hero.style.setProperty('--exit', reduce ? 0 : progress * progress);
  hero.style.setProperty('--scale', reduce ? 1 : 1 - progress * 0.12);
  heroFrame = reduce ? 0 : requestAnimationFrame(renderParallax);
}

renderParallax();

reducedMotion.addEventListener('change', () => {
  cancelAnimationFrame(heroFrame);
  renderParallax();
});

// Read the shared timing settings once. Scene geometry is sampled only on input or resize.
const motionSettings = getComputedStyle(document.documentElement);
const followMs = parseFloat(motionSettings.getPropertyValue('--motion-follow'));
const cues = [...document.querySelectorAll('#about .split, .service, .project, .process-grid, #contact')]
  .map(element => ({
    element,
    tracksScroll: element.matches('.project, .process-grid'),
    entered: false,
    current: 0,
    target: 0
  }));

let sceneFrame = 0;
let measure = true;
let previousTime = null;
function paintScenes(time) {
  sceneFrame = 0;
  const dt = previousTime === null ? 0 : time - previousTime;
  const blend = -Math.expm1(-dt / followMs);
  previousTime = time;
  const viewport = document.documentElement.clientHeight;
  const scroll = window.scrollY;
  const limit = document.documentElement.scrollHeight - viewport;
  if (measure) {
    for (const cue of cues) {
      const bounds = cue.element.getBoundingClientRect();
      cue.enter = bounds.top <= viewport * 0.98;
      if (cue.tracksScroll) {
        const from = scroll + bounds.top - viewport * 0.96;
        const to = Math.min(limit, from + viewport * 0.88);
        cue.target = Math.min(1, Math.max(0, (scroll - from) / Math.max(1, to - from)));
      }
    }
    measure = false;
  }
  let following = false;
  for (const cue of cues) {
    if (!cue.entered && (cue.enter || reducedMotion.matches)) {
      cue.entered = true;
      cue.element.classList.add('entered');
    }
    if (!cue.tracksScroll || cue.current === cue.target) continue;
    const gap = cue.target - cue.current;
    cue.current = reducedMotion.matches || Math.abs(gap) < 0.0005
      ? cue.target : cue.current + gap * blend;
    cue.element.style.setProperty('--travel', cue.current.toFixed(5));
    if (cue.current !== cue.target) following = true;
  }
  if (following) sceneFrame = requestAnimationFrame(paintScenes);
  else previousTime = null;
}

function scheduleScenes() {
  measure = true;
  if (!sceneFrame) sceneFrame = requestAnimationFrame(paintScenes);
}
window.addEventListener('scroll', scheduleScenes, {passive: true});
window.addEventListener('resize', scheduleScenes);
window.addEventListener('pageshow', scheduleScenes);
reducedMotion.addEventListener('change', scheduleScenes);
if ('ResizeObserver' in window) new ResizeObserver(scheduleScenes).observe(document.body);
document.documentElement.classList.add('motion-ready');
// Flush initial styles once so deeper scenes never animate backwards on startup.
document.querySelector('#contact .copy').getBoundingClientRect();
document.documentElement.classList.add('motion-armed');
scheduleScenes();


const languageButton = document.querySelector('#lang');
const translated = document.querySelectorAll('[data-en]');
translated.forEach(element => { element.dataset.ru = element.textContent; });
const russianAlt = sculpture.alt;
const russianHeroLabel = hero.getAttribute('aria-label');

function setLanguage(language) {
  const english = language === 'en';
  document.documentElement.lang = language;
  languageButton.textContent = english ? 'RU' : 'EN';
  languageButton.setAttribute('aria-label', english ? 'Switch to Russian' : 'Переключить на английский');
  sculpture.alt = english ? 'Black stone sculpture with gold veins' : russianAlt;
  hero.setAttribute('aria-label', english ? 'Watanabe Studio home' : russianHeroLabel);
  translated.forEach(element => { element.textContent = element.dataset[language]; });
}

let initialLanguage = 'ru';
try {
  if (localStorage.getItem('watanabe-language') === 'en') initialLanguage = 'en';
} catch {
  // The switch also works when browser storage is unavailable.
}
setLanguage(initialLanguage);
languageButton.addEventListener('click', () => {
  const language = document.documentElement.lang === 'ru' ? 'en' : 'ru';
  setLanguage(language);
  try {
    localStorage.setItem('watanabe-language', language);
  } catch {
    // Keep the selected language for this visit.
  }
});
