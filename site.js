'use strict';
const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const nav = $('#nav');
const menu = $('#menu');
const theme = $('#theme');
theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
theme.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  try { localStorage.setItem('theme', root.dataset.theme) } catch {}
});

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => {
  const opening = !nav.classList.contains('open');
  setMenu(opening);
  if (opening) nav.querySelector('a').focus({preventScroll: true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) setMenu(false);
});
const links = Array.from(nav.querySelectorAll('a'));
const sections = links.map(link => $(link.hash));
function highlightNav() {
  const end = scrollY > 0 && innerHeight + scrollY >= root.scrollHeight - 2;
  const current = end ? sections.length - 1 :
    Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= 130));
  links.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
let scheduled = false;
function scheduleHighlight() {
  if (!scheduled) requestAnimationFrame(() => {
    highlightNav();
    scheduled = false;
  });
  scheduled = true;
}
window.addEventListener('scroll', scheduleHighlight, {passive: true});
window.addEventListener('resize', scheduleHighlight);
window.addEventListener('load', highlightNav);

// Keep the complete, linkable bibliography in HTML even without JavaScript.
const query = $('#query');
const year = $('#year');
const papers = Array.from(document.querySelectorAll('.paper'));
const show = $('#show-papers');
const limit = 6;
const normalize = text => text.toLowerCase().replace(/[\s:.,–—-]+/g, ' ').trim();
const index = papers.map(p => {
  const authors = p.querySelector('p').cloneNode(true);
  authors.querySelector('button')?.remove();
  const text = normalize([p.querySelector('.venue').textContent,
    p.querySelector('h3').textContent, authors.textContent, p.id].join(' '));
  return text + ' ' + text.replaceAll(' ', '');
});
let expanded = papers.some(p => '#' + p.id === location.hash);
function filterPapers() {
  const words = normalize(query.value).split(' ');
  const filtering = !!(query.value.trim() || year.value);
  let count = 0;
  papers.forEach((paper, i) => {
    const matches = (!year.value || year.value === paper.dataset.year) &&
      words.every(word => index[i].includes(word));
    if (matches) count++;
    paper.hidden = !matches || (!expanded && !filtering && count > limit);
  });
  $('#total').textContent = (expanded || filtering ? count : Math.min(limit, count)) + ' of ' + papers.length + ' papers';
  $('#empty').hidden = count > 0;
  show.hidden = filtering || papers.length <= limit;
  show.setAttribute('aria-expanded', String(expanded));
  show.querySelector('span').textContent = expanded ? 'Show fewer papers' : 'Show all ' + papers.length + ' papers';
  scheduleHighlight();
}
query.addEventListener('input', filterPapers);
year.addEventListener('change', filterPapers);
function clearFilters() {
  year.value = query.value = '';
  filterPapers();
}
$('#reset').addEventListener('click', () => {
  clearFilters();
  query.focus();
});
$('#all-pubs').addEventListener('click', () => {
  expanded = true;
  clearFilters();
});
show.addEventListener('click', () => {
  expanded = !expanded;
  filterPapers();
  if (!expanded) $('#publications').scrollIntoView();
});
document.querySelectorAll('.byline-switch').forEach(button => {
  button.dataset.label = button.textContent;
  button.addEventListener('click', () => {
    const open = button.previousElementSibling.classList.toggle('expanded');
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Show fewer' : button.dataset.label;
  });
});
const dialog = $('dialog');
if (dialog.showModal) {
  document.querySelectorAll('.figure-link, .project-figure').forEach(link => {
    const entry = link.dataset.paper ? document.getElementById(link.dataset.paper) : link.closest('.paper');
    const paper = entry?.querySelector('h3 a');
    if (!paper) return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      $('#figure-heading').textContent = paper.textContent.trim();
      $('#read-paper').href = paper.href;
      $('#original').href = $('#full-size').href = link.href;
      $('#original img').alt = 'Research figure from ' + paper.textContent.trim();
      $('#original img').src = link.href;
      dialog.showModal();
    });
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}
filterPapers();
root.classList.add('js');
