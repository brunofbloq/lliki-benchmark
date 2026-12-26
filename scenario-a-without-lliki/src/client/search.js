'use strict';

// In-page search (architecture §5.3). Walks the rendered DOM, so there is no
// index and nothing leaves the browser. Contents expansion belongs to app.js:
// this file only flags the matching links and announces `search:change`.

(() => {
  const $ = selector => document.querySelector(selector);
  const main = $('[data-content]');
  const toggle = $('[data-search-toggle]');
  const panel = $('[data-search-panel]');
  const input = $('[data-search-input]');
  const count = $('[data-search-count]');
  const empty = $('[data-search-empty]');
  const prev = $('[data-search-prev]');
  const next = $('[data-search-next]');
  const links = new Map(Array.from(document.querySelectorAll('[data-toc] a'),
    link => [link.getAttribute('href').slice(1), link]));
  // Text is matched per block, so a match may cross inline formatting (I-03)
  // but never two paragraphs, list items or cells.
  const BLOCKS = 'p,li,h1,h2,h3,h4,h5,h6,td,th,pre,blockquote,' +
    'ul,ol,table,thead,tbody,tr,section,article,main';

  let matches = []; // One array of <mark> segments per match, in page order.
  let current = -1;
  let query = '';
  let timer;

  function textRuns() {
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    const runs = [];
    let run;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const block = node.parentElement.closest(BLOCKS);
      if (block !== run?.block) runs.push(run = { block, nodes: [] });
      run.nodes.push(node);
    }
    return runs;
  }

  // Wrap every match of one run. `spans` are sorted and do not overlap.
  function wrap(nodes, spans) {
    let offset = 0;
    let first = 0;
    for (const node of nodes) {
      const start = offset;
      const end = offset += node.data.length;
      while (first < spans.length && spans[first].end <= start) first += 1;
      let last = first;
      while (last < spans.length && spans[last].start < end) last += 1;
      // Split from the back so that earlier offsets stay valid.
      for (let i = last - 1; i >= first; i -= 1) {
        const from = Math.max(spans[i].start - start, 0);
        const to = spans[i].end - start;
        if (to < node.data.length) node.splitText(to);
        const piece = from > 0 ? node.splitText(from) : node;
        const mark = document.createElement('mark');
        piece.replaceWith(mark);
        mark.append(piece);
        spans[i].marks.push(mark);
      }
    }
  }

  function markAll(value) {
    const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Regex case folding keeps string lengths, unlike toLowerCase().
    const literal = new RegExp(escape(value), 'giu');
    // Outside code blocks a space also matches a source line break.
    const flexible = new RegExp(value.split(/\s+/).map(escape).join('\\s+'), 'giu');
    for (const { block, nodes } of textRuns()) {
      const text = nodes.map(node => node.data).join('');
      if (!text.trim()) continue;
      const pattern = block.closest('pre') ? literal : flexible;
      const spans = Array.from(text.matchAll(pattern),
        found => ({ start: found.index, end: found.index + found[0].length, marks: [] }));
      if (!spans.length) continue;
      wrap(nodes, spans);
      for (const { marks } of spans) {
        marks.forEach((mark, i) => mark.setAttribute(i ? 'data-match-part' : 'data-match', ''));
        matches.push(marks);
      }
    }
  }

  function unmarkAll() {
    const parents = new Set();
    for (const mark of main.querySelectorAll('mark[data-match], mark[data-match-part]')) {
      parents.add(mark.parentNode);
      mark.replaceWith(...mark.childNodes);
    }
    for (const parent of parents) parent.normalize();
    matches = [];
    current = -1;
  }

  // `data-has-match`: the section's own content matches.
  // `data-has-child-match`: a subsection matches.
  function markContents() {
    for (const link of links.values()) {
      link.removeAttribute('data-has-match');
      link.removeAttribute('data-has-child-match');
    }
    const ids = new Set(matches.map(marks => marks[0].closest('section[data-section]')?.dataset.id));
    for (const id of ids) {
      const link = links.get(id);
      if (!link) continue;
      link.setAttribute('data-has-match', '');
      const parentItem = item => item.parentElement.closest('li');
      for (let item = parentItem(link.closest('li')); item; item = parentItem(item)) {
        item.querySelector('a').setAttribute('data-has-child-match', '');
      }
    }
    document.dispatchEvent(new CustomEvent('search:change'));
  }

  function select(index) {
    if (!matches.length) return;
    matches[current]?.forEach(mark => {
      mark.classList.remove('current');
      mark.removeAttribute('data-current');
    });
    current = (index + matches.length) % matches.length;
    matches[current].forEach(mark => mark.classList.add('current'));
    matches[current][0].setAttribute('data-current', 'true');
    matches[current][0].scrollIntoView({ block: 'center', inline: 'nearest' });
  }

  function search() {
    clearTimeout(timer);
    const value = input.value.normalize('NFC').trim();
    if (value === query) return;
    query = value;
    unmarkAll();
    if (query) markAll(query);
    const total = matches.length;
    count.textContent = query ? `${total} ${total === 1 ? 'match' : 'matches'}` : '';
    empty.hidden = !query || total > 0;
    prev.disabled = next.disabled = !total;
    markContents();
    select(0);
  }

  function step(delta) {
    search(); // Apply input that is still waiting for the debounce.
    select(current + delta);
  }

  function show(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('search-open', open);
  }

  function openSearch() {
    show(true);
    input.focus();
    input.select();
  }

  function closeSearch() {
    input.value = '';
    search();
    show(false);
    toggle.focus({ preventScroll: true });
  }

  input.addEventListener('input', () => {
    clearTimeout(timer);
    // Clearing restores the page at once; typing is debounced.
    if (input.value.trim()) timer = setTimeout(search, 80);
    else search();
  });
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    step(event.shiftKey ? -1 : 1);
  });
  toggle.addEventListener('click', () => (panel.hidden ? openSearch() : closeSearch()));
  $('[data-search-close]').addEventListener('click', closeSearch);
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey &&
        event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    } else if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing &&
        !panel.hidden) {
      // app.js runs first and claims Escape while the contents drawer is open.
      event.preventDefault();
      closeSearch();
    }
  });

  toggle.hidden = false; // Without JavaScript there is no dead search button.
})();
