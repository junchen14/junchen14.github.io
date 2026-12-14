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
  // A tall viewport can show both closing sections at the same scroll position.
  const keepExperience = location.hash === '#experience' && $('#experience').getBoundingClientRect().top >= 0;
  const current = end ? sections.indexOf(keepExperience ? $('#experience') : $('#news')) :
    Math.max(0, sections.filter(section => section.getBoundingClientRect().top <= 135).length - 1);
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
window.addEventListener('hashchange', scheduleHighlight);

// The DOM keeps all publication data and links available without JavaScript.
const papers = Array.from(document.querySelectorAll('.paper'));
const featured = papers.filter(p => p.hasAttribute('data-selected'))
  .sort((a, b) => Number(a.dataset.selected) - Number(b.dataset.selected));
const list = $('#papers');
const query = $('#query');
const year = $('#year');
const search = $('#search-button');
const filters = $('#filters');
const selected = $('#selected');
const all = $('#all-pubs');
const show = $('#show-papers');
const normalize = value => value.toLowerCase().replace(/[\s:.,–—-]+/g, ' ').trim();
const index = new Map(papers.map(p => {
  const authors = p.querySelector('p').cloneNode(true);
  authors.querySelector('button')?.remove();
  const text = normalize([p.querySelector('.venue').textContent,
    p.querySelector('h3').textContent, authors.textContent, p.id].join(' '));
  return [p, text + ' ' + text.replaceAll(' ', '')];
}));
let fullList = false;
let beforeSearch = false;
function filterPapers() {
  const words = normalize(query.value).split(' ');
  let count = 0;
  for (const p of papers) {
    const visible = fullList
      ? (!year.value || p.dataset.year === year.value) && words.every(w => index.get(p).includes(w))
      : featured.includes(p);
    p.hidden = !visible;
    if (visible) count++;
  }
  $('#total').textContent = count + (count === 1 ? ' paper' : ' papers');
  $('#empty').hidden = count > 0;
  show.hidden = !filters.hidden;
  scheduleHighlight();
}
function displayPapers(allPapers, searching = false) {
  fullList = allPapers;
  for (const p of fullList ? papers : featured) list.append(p);
  selected.setAttribute('aria-pressed', String(!fullList));
  all.setAttribute('aria-pressed', String(fullList));
  show.querySelector('span').textContent = fullList ? 'Show selected papers' : 'View all publications';
  show.classList.toggle('reverse', fullList);
  search.setAttribute('aria-expanded', String(searching));
  search.setAttribute('aria-label', searching ? 'Close search' : 'Search publications');
  filters.hidden = !searching;
  query.value = year.value = '';
  filterPapers();
  if (searching) query.focus({preventScroll:true});
}
function endSearch() {
  displayPapers(beforeSearch);
  search.focus({preventScroll:true});
}
selected.addEventListener('click', () => displayPapers(false));
all.addEventListener('click', () => displayPapers(true));
search.addEventListener('click', () => {
  if (!filters.hidden) return endSearch();
  beforeSearch = fullList;
  displayPapers(true, true);
});
filters.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !query.value) endSearch();
});
query.addEventListener('input', filterPapers);
year.addEventListener('change', filterPapers);
$('#reset').addEventListener('click', () => {
  year.value = query.value = '';
  filterPapers();
  query.focus();
});
show.addEventListener('click', () => {
  displayPapers(!fullList);
  (fullList ? all : selected).focus({preventScroll:true});
  $('#publications').scrollIntoView();
});
function showLinkedPaper() {
  const target = papers.find(p => '#' + p.id === location.hash);
  if (!target) return;
  if (target.hidden) displayPapers(true);
  target.scrollIntoView();
}
window.addEventListener('hashchange', showLinkedPaper);
for (const link of document.querySelectorAll('#about a[href^="#"]')) {
  link.addEventListener('click', () => {
    const target = $(link.hash);
    if (target?.hidden) displayPapers(false);
  });
}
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
  document.querySelectorAll('.figure-link').forEach(link => {
    const entry = link.closest('.paper');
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
      $('#description').textContent = link.dataset.caption;
      $('#description').hidden = !link.dataset.caption;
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
root.classList.add('js');
displayPapers(false);
showLinkedPaper();
