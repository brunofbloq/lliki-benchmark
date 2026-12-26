(() => {
  'use strict';

  const nav = document.querySelector('[data-toc]');
  const menu = document.querySelector('[data-menu]');
  const header = menu.closest('header');
  const links = [...nav.querySelectorAll('a')];
  const headings = links.map(link => document.getElementById(link.getAttribute('href').slice(1)));
  const branches = [...nav.querySelectorAll('button')].map(button => ({
    button,
    link: button.nextElementSibling,
    list: button.parentElement.lastElementChild,
    pinned: false,
    collapsed: false,
  }));
  let current;
  let saved; // manual expansion state from before the current search

  function expand(branch) {
    const { button, link, list } = branch;
    const automatic = link === current || link.parentElement.classList.contains('path') ||
      Boolean(list.querySelector?.('[data-has-match]'));
    if (!automatic) branch.collapsed = false;
    const open = branch.pinned || (automatic && !branch.collapsed);
    list.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  }

  for (const branch of branches) {
    branch.button.hidden = false;
    branch.button.addEventListener('click', () => {
      branch.pinned = branch.list.hidden;
      branch.collapsed = !branch.pinned;
      expand(branch);
    });
  }

  nav.addEventListener('wiki:search', ({ detail: { active } }) => {
    if (active) saved ||= branches.map(({ pinned, collapsed }) => ({ pinned, collapsed }));
    else if (saved) {
      branches.forEach((branch, i) => Object.assign(branch, saved[i]));
      saved = undefined;
    }
    for (const branch of branches) {
      // New results outrank an earlier collapse, so matching subsections show.
      if (branch.list.querySelector('[data-has-match]')) branch.collapsed = false;
      expand(branch);
    }
  });

  function reveal() {
    if (!current || !current.getClientRects().length) return;
    const box = current.getBoundingClientRect();
    const frame = nav.getBoundingClientRect();
    if (box.top < frame.top || box.bottom > frame.bottom) {
      // Only scroll the rail; scrollIntoView could also move the reader.
      nav.scrollTop += box.top - frame.top - frame.height / 3;
    }
  }

  function update() {
    if (!links.length) return;
    const line = header.getBoundingClientRect().bottom + 32;
    // Heading positions are ordered. Read live geometry so reflow needs no cache rebuild.
    let low = 0;
    let high = headings.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (headings[mid].getBoundingClientRect().top <= line) low = mid + 1;
      else high = mid;
    }
    const next = links[Math.max(0, low - 1)];
    if (next === current) return;
    current?.removeAttribute('aria-current');
    current = next;
    current.setAttribute('aria-current', 'true');
    for (const branch of branches) {
      const item = branch.link.parentElement;
      item.classList.toggle('path', branch.link !== current && item.contains(current));
      expand(branch);
    }
    reveal();
  }

  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      update();
    });
  }

  function drawer(open) {
    menu.setAttribute('aria-expanded', String(open));
    if (open) reveal();
  }

  menu.addEventListener('click', () => drawer(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-menu]') &&
        (!nav.contains(event.target) || event.target.closest('a'))) drawer(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      drawer(false);
      menu.focus();
    }
  });
  matchMedia('(max-width: 899px)').addEventListener('change', () => drawer(false));
  document.documentElement.classList.add('enhanced');
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('load', () => {
    // Native fragments handle history and decoding; account for late image sizing.
    document.querySelector('main :target')?.scrollIntoView();
    schedule();
  });
  update();
})();
