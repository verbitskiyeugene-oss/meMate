// Demo data. The first six rows match the mockup, the rest are there to have something to scroll.
const TEXT = 'Start your first project and begin tracking progress.';
const LB = ['Lifestyle brokers', 'company'], JD = ['John Doe', 'person'];
const TASKS = [
  ['overdue', 'call', 'Call the client', TEXT, LB, 'Feb 24, Tue'],
  ['today', 'timer', 'Clothing store website', TEXT, JD, 'Jan 28, Wed'],
  ['upcoming', 'team', 'Team sync at 3 PM', TEXT, JD, 'Jan 28, Wed'],
  ['upcoming', 'sms', 'Set Up Your Company Profile', TEXT, LB, 'Jan 28, Wed'],
  ['upcoming', 'sms', 'Follow up on a quote', TEXT, LB, 'Jan 29, Thu'],
  ['today', 'timer', 'Prepare site visit', TEXT, JD, 'Jan 28, Wed'],
  ['overdue', 'sms', 'Chase an unpaid invoice', 'Second reminder, payment is a week late.', ['Harbour Cafe', 'company'], 'Jan 26, Mon'],
  ['upcoming', 'call', 'Confirm the install date', 'Ask about parking and lift access.', ['Emma Wilson', 'person'], 'Jan 30, Fri'],
  ['upcoming', 'timer', 'Order vinyl for the van wrap', 'Matte white, two rolls.', ['North Shore Plumbing', 'company'], 'Jan 30, Fri'],
  ['upcoming', 'team', 'Brief the install crew', 'Share the site map and safety notes.', ['Harbour Cafe', 'company'], 'Feb 2, Mon'],
  ['upcoming', 'sms', 'Send the revised quote', 'Add the second sign and update the total.', ['Liam Carter', 'person'], 'Feb 3, Tue'],
  ['upcoming', 'timer', 'Check print proofs', 'Compare colours with the brand guide.', LB, 'Feb 4, Wed'],
  ['upcoming', 'call', 'Ask for feedback', 'The project closed last week.', ['Olivia Brown', 'person'], 'Feb 5, Thu'],
  ['upcoming', 'team', 'Plan the February schedule', 'Match jobs with crew availability.', JD, 'Feb 6, Fri'],
  ['upcoming', 'sms', 'Approve supplier expenses', 'Three receipts are waiting for review.', ['North Shore Plumbing', 'company'], 'Feb 9, Mon'],
];
const WEEKS = {
  45: [['256', 20], ['32', 20], ['15', -20]],
  44: [['213', 8], ['27', -5], ['19', 12]],
  43: [['197', -4], ['28', 10], ['17', 6]],
};

const $ = s => document.querySelector(s);
const icon = (n, w = 16) => `<svg width="${w}" height="${w}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

mountWritingMatrix($('#matrix'), { size: 49, grid: 5 });

/* Tasks */
const list = $('#tasks'), box = list.parentElement, bar = $('#scrollbar'), thumb = bar.firstElementChild;
list.innerHTML = TASKS.map(([state, type, title, text, [client, kind], date]) => `
  <li class="task ${state}" data-state="${state}">
    <div class="task-type"><span>${icon(state)}</span>${icon(type)}</div>
    <div class="task-text"><b>${title}</b><small>${text}</small></div>
    <a class="client" href="#"><i class="${kind === 'person' ? 'round' : ''}">${icon(kind, 24)}</i>${client}</a>
    <span class="date">${date}</span>
    <button class="complete" aria-label="Mark ${title} complete"><span>Mark Complete</span>${icon('check')}</button>
  </li>`).join('');

function count() {
  for (const el of document.querySelectorAll('[data-count]'))
    el.textContent = list.querySelectorAll(`.task:not(.done)[data-state=${el.dataset.count}]`).length;
}
list.addEventListener('click', e => {
  const btn = e.target.closest('.complete');
  if (!btn) return;
  const row = btn.closest('.task');
  row.classList.add('done');
  count();
  setTimeout(() => {
    row.remove();
    showAll();
    if (!list.children.length) list.innerHTML = '<li class="empty">All done for now. Reload the page to bring the tasks back.</li>';
    sync();
  }, 420);
});

/* Scrollbar: a thin thumb in the gutter between the rows and the tile border */
let hide;
function sync() {
  const max = list.scrollHeight - list.clientHeight, track = bar.clientHeight;
  bar.hidden = max < 2;
  const h = Math.max(40, track * list.clientHeight / list.scrollHeight);
  thumb.style.height = h + 'px';
  thumb.style.transform = `translateY(${max > 0 ? (track - h) * list.scrollTop / max : 0}px)`;
  list.style.setProperty('--top', Math.min(28, list.scrollTop) + 'px');
  list.style.setProperty('--bottom', Math.min(52, Math.max(0, max - list.scrollTop)) + 'px');
}
list.addEventListener('scroll', () => {
  sync();
  box.classList.add('scrolling');
  clearTimeout(hide);
  hide = setTimeout(() => box.classList.remove('scrolling'), 900);
}, { passive: true });
bar.addEventListener('pointerdown', e => {
  e.preventDefault();
  const max = list.scrollHeight - list.clientHeight, free = bar.clientHeight - thumb.offsetHeight;
  if (e.target !== thumb) list.scrollTop = (e.clientY - bar.getBoundingClientRect().top - thumb.offsetHeight / 2) / free * max;
  const y = e.clientY, from = list.scrollTop;
  bar.setPointerCapture(e.pointerId);
  bar.classList.add('drag');
  const move = ev => { list.scrollTop = from + (ev.clientY - y) / free * max; };
  const stop = () => { bar.classList.remove('drag'); bar.removeEventListener('pointermove', move); };
  bar.addEventListener('pointermove', move);
  bar.addEventListener('pointerup', stop, { once: true });
  bar.addEventListener('pointercancel', stop, { once: true });
});
addEventListener('resize', sync);

/* Phone: the page scrolls, not the list. Four tasks are visible, the button opens the rest */
const more = $('#show-all');
function showAll() {
  const n = list.querySelectorAll('.task').length;
  more.hidden = n <= 4;
  more.textContent = box.classList.contains('all') ? 'Show less' : `Show all ${n} tasks`;
}
more.onclick = () => {
  box.classList.toggle('all');
  showAll();
  if (!box.classList.contains('all')) document.querySelector('.tasks').scrollIntoView({ block: 'start' });
};
showAll();
count();
sync();

/* Weekly activity */
let week = 45;
function showWeek() {
  $('#week').textContent = 'Week ' + week;
  WEEKS[week].forEach(([n, d], i) => {
    $(`[data-stat="${i}"]`).innerHTML = `${n}<span class="${d < 0 ? 'down' : ''}">${icon(d < 0 ? 'down' : 'up')}${Math.abs(d)}%</span>`;
  });
  $('#prev').disabled = !WEEKS[week - 1];
  $('#next').disabled = !WEEKS[week + 1];
}
$('#prev').onclick = () => { week--; showWeek(); };
$('#next').onclick = () => { week++; showWeek(); };
showWeek();

/* It is a demo: links do not lead anywhere */
document.addEventListener('click', e => { if (e.target.closest('a[href="#"]')) e.preventDefault(); });
