'use strict';

(() => {
  const toc = document.querySelector('[data-toc]');
  const toggle = document.querySelector('[data-toc-toggle]');
  const header = document.querySelector('.site-header');
  const searchPanel = document.querySelector('[data-search-panel]');
  const links = Array.from(toc.querySelectorAll('a'));
  const headings = links.map(link => document.getElementById(link.getAttribute('href').slice(1)));
  const pinned = new Set();
  const closed = new Set();
  let active;
  let started = Boolean(location.hash || scrollY);

  function expand(button, open) {
    button.setAttribute('aria-expanded', String(open));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  }

  function reveal() {
    if (!active || !active.getClientRects().length) return;
    const rect = active.getBoundingClientRect();
    const box = toc.getBoundingClientRect();
    if (rect.top < box.top || rect.bottom > box.bottom) {
      toc.scrollTop += rect.top - box.top - box.height / 2;
    }
  }

  function update(link) {
    const previous = active;
    active?.removeAttribute('aria-current');
    active = link;
    active.setAttribute('aria-current', 'true');
    for (const button of toc.querySelectorAll('button')) {
      const row = button.parentElement;
      const onPath = row.parentElement.contains(active);
      row.firstElementChild.toggleAttribute('data-active-ancestor', onPath && !row.contains(active));
      // A closed branch stays closed until the reader leaves it (or the query changes).
      if (!onPath && row.parentElement.contains(previous)) closed.delete(button);
      const wanted = (started && onPath) ||
        row.firstElementChild.hasAttribute('data-has-child-match');
      expand(button, pinned.has(button) || (wanted && !closed.has(button)));
    }
    reveal();
  }

  // Heading positions are ordered. Read only log(n) rectangles per frame,
  // using live layout so image loading and text reflow need no offset cache.
  function track(force = false) {
    if (!links.length) return;
    // On small screens the open search bar hangs below the header.
    const covered = searchPanel.hidden ? 0 : searchPanel.getBoundingClientRect().bottom;
    const line = Math.max(header.getBoundingClientRect().bottom, covered) + 32;
    let low = 0;
    let high = headings.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (headings[mid].getBoundingClientRect().top <= line) low = mid + 1;
      else high = mid;
    }
    const link = links[Math.max(0, low - 1)];
    if (force || link !== active) update(link);
  }

  let pending = false;
  window.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const first = !started;
      started = true;
      track(first);
    });
  });
  window.addEventListener('resize', () => track(true));
  document.addEventListener('search:change', () => {
    closed.clear();
    if (active) update(active);
  });

  function followHash() {
    const target = document.querySelector('main :target');
    if (target) {
      started = true;
      target.scrollIntoView();
    }
    track(true);
  }
  window.addEventListener('hashchange', followHash);
  window.addEventListener('load', followHash);
  track();

  function drawer(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toc.toggleAttribute('data-open', open);
    if (open) reveal();
  }

  toggle.addEventListener('click', () => drawer(!toc.hasAttribute('data-open')));
  window.matchMedia('(min-width: 900px)').addEventListener('change', () => drawer(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toc.hasAttribute('data-open')) {
      event.preventDefault();
      drawer(false);
      toggle.focus();
    }
  });
  function dismiss(event) {
    if (!toc.contains(event.target) && !toggle.contains(event.target)) drawer(false);
  }
  document.addEventListener('click', dismiss);
  document.addEventListener('focusin', dismiss);

  toc.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) {
      const open = button.getAttribute('aria-expanded') === 'false';
      if (open) {
        pinned.add(button);
        closed.delete(button);
      } else {
        pinned.delete(button);
        closed.add(button);
      }
      expand(button, open);
      return;
    }
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    started = true;
    closed.delete(link.nextElementSibling);
    drawer(false);
    update(link); // Also handles clicking the same hash without a scroll.
  });
})();
