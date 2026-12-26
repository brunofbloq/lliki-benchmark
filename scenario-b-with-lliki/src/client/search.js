(() => {
  'use strict';

  const main = document.querySelector('[data-content]');
  const nav = document.querySelector('[data-toc]');
  const toggle = document.querySelector('[data-search-toggle]');
  const panel = document.querySelector('[data-search-panel]');
  const input = panel.querySelector('[data-search-input]');
  const count = panel.querySelector('[data-search-count]');
  const position = panel.querySelector('[data-search-position]');
  const empty = panel.querySelector('[data-search-empty]');
  const prev = panel.querySelector('[data-search-prev]');
  const next = panel.querySelector('[data-search-next]');
  const close = panel.querySelector('[data-search-close]');
  const links = new Map([...nav.querySelectorAll('a')].map(a => [a.getAttribute('href').slice(1), a]));

  // Text is joined within a block, so a match can cross inline elements but not blocks.
  const BLOCKS = new Set(('ARTICLE ASIDE BLOCKQUOTE DD DIV DL DT FIGURE H1 H2 H3 H4 H5 H6 ' +
    'HR LI MAIN OL P PRE SECTION TABLE TBODY TD TFOOT TH THEAD TR UL').split(' '));

  let matches = []; // one array of <mark> elements per match
  let selected = -1;

  /** Runs of text nodes per block, in document order. A <br> counts as a line break. */
  function segments() {
    const out = [];
    let run = [];
    const flush = () => {
      if (run.length) out.push(run);
      run = [];
    };
    (function walk(element) {
      for (const node of element.childNodes) {
        if (node.nodeType === 3) run.push({ node, text: node.data });
        else if (node.nodeType !== 1 || node.hasAttribute('data-search-skip')) continue;
        else if (node.tagName === 'BR') run.push({ node: null, text: '\n' });
        else {
          const block = BLOCKS.has(node.tagName);
          if (block) flush();
          walk(node);
          if (block) flush();
        }
      }
    })(main);
    flush();
    return out;
  }

  /** Wrap every occurrence of the pattern in mark[data-match]. */
  function highlight(pattern) {
    for (const run of segments()) {
      const found = [...run.map(part => part.text).join('').matchAll(pattern)];
      if (!found.length) continue;
      const first = matches.length;
      for (let i = 0; i < found.length; i += 1) matches.push([]);
      let offset = 0;
      let index = 0;
      for (const { node, text } of run) {
        const start = offset;
        const end = offset += text.length;
        while (index < found.length && found[index].index + found[index][0].length <= start) index += 1;
        if (!node || index === found.length || found[index].index >= end) continue;
        const pieces = document.createDocumentFragment();
        let used = 0;
        for (let i = index; i < found.length && found[i].index < end; i += 1) {
          const from = Math.max(0, found[i].index - start);
          const to = Math.min(text.length, found[i].index + found[i][0].length - start);
          if (from > used) pieces.append(text.slice(used, from));
          const mark = document.createElement('mark');
          mark.setAttribute('data-match', String(first + i));
          mark.textContent = text.slice(from, to);
          pieces.append(mark);
          matches[first + i].push(mark);
          used = to;
        }
        if (used < text.length) pieces.append(text.slice(used));
        node.replaceWith(pieces);
      }
    }
  }

  function unhighlight() {
    const parents = new Set();
    for (const mark of matches.flat()) {
      parents.add(mark.parentNode);
      mark.replaceWith(...mark.childNodes);
    }
    // Rejoin the split text nodes, leaving the content as it was rendered.
    for (const parent of parents) parent.normalize();
    matches = [];
    selected = -1;
  }

  /** Flag the TOC links of matching sections: "own" text, or only a subsection's. */
  function flagContents() {
    for (const link of links.values()) link.removeAttribute('data-has-match');
    const own = new Set();
    for (const [mark] of matches) {
      const section = mark.closest('section[data-section]');
      if (section) own.add(section);
    }
    for (const section of own) {
      for (let s = section; s; s = s.parentElement.closest('section[data-section]')) {
        const link = links.get(s.firstElementChild.id);
        if (!link) continue;
        if (s === section) link.setAttribute('data-has-match', 'own');
        else if (!link.hasAttribute('data-has-match')) link.setAttribute('data-has-match', 'child');
      }
    }
  }

  function select(index) {
    if (!matches.length) return;
    for (const mark of matches[selected] || []) mark.removeAttribute('data-current');
    selected = (index + matches.length) % matches.length; // wraps in both directions
    for (const mark of matches[selected]) mark.setAttribute('data-current', 'true');
    position.textContent = `${selected + 1} of ${matches.length}`;
    matches[selected][0].scrollIntoView({ block: 'center', inline: 'nearest' });
  }

  function search() {
    const query = input.value.normalize('NFC').trim();
    unhighlight();
    if (query) {
      const source = query.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/\s+/g, '\\s+');
      highlight(new RegExp(source, 'giu'));
    }
    const total = matches.length;
    count.textContent = query ? `${total} ${total === 1 ? 'match' : 'matches'}` : '';
    position.textContent = '';
    empty.hidden = !query || total > 0;
    prev.disabled = next.disabled = !total;
    flagContents();
    // toc.js expands flagged branches, and restores the earlier state when inactive.
    nav.dispatchEvent(new CustomEvent('wiki:search', { detail: { active: Boolean(query) } }));
    select(0);
  }

  function open() {
    panel.hidden = false;
    document.documentElement.classList.add('searching');
    toggle.setAttribute('aria-expanded', 'true');
    input.focus();
    input.select();
  }

  function dismiss() {
    input.value = '';
    search();
    panel.hidden = true;
    document.documentElement.classList.remove('searching');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus({ preventScroll: true });
  }

  toggle.hidden = false;
  toggle.addEventListener('click', open);
  close.addEventListener('click', dismiss);
  input.addEventListener('input', search);
  for (const [button, step] of [[prev, -1], [next, 1]]) {
    button.addEventListener('mousedown', event => event.preventDefault()); // keep focus in the input
    button.addEventListener('click', () => select(selected + step));
  }

  document.addEventListener('keydown', event => {
    const key = event.key;
    if ((event.ctrlKey || event.metaKey) && !event.altKey && key.toLowerCase() === 'k') {
      event.preventDefault();
      open();
    } else if (panel.hidden || event.defaultPrevented || event.isComposing) {
      // Closed, already handled (the contents drawer took Escape), or an IME is composing.
    } else if (key === 'Escape') {
      event.preventDefault();
      dismiss();
    } else if (key === 'Enter' && (event.target === input || event.target === document.body)) {
      // Focused links and buttons keep their own Enter behaviour.
      event.preventDefault();
      select(selected + (event.shiftKey ? -1 : 1));
    }
  });
})();
