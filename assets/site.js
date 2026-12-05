/* Specimen documentation: mobile menu, search, "On this page" highlight and support form labels. */
(() => {
  const base = document.body.dataset.base || '';

  // Mobile menu
  const rail = document.getElementById('rail');
  const toggle = document.querySelector('[data-nav-toggle]');
  if (toggle && rail) {
    toggle.addEventListener('click', () => {
      const open = rail.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('.rail__toggle-text').textContent = open ? 'Close' : 'Menu';
    });
  }

  // Search
  const input = document.querySelector('[data-search-input]');
  const results = document.querySelector('[data-search-results]');
  const status = document.querySelector('[data-search-status]');
  let index = null;

  async function loadIndex() {
    if (index) return index;
    try {
      const response = await fetch(`${base}/assets/search.json`);
      index = await response.json();
    } catch (error) {
      index = [];
    }
    return index;
  }

  function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value;
    return div.innerHTML;
  }

  function snippet(text, term) {
    const position = text.toLowerCase().indexOf(term);
    if (position < 0) return text.slice(0, 110) + '…';
    const start = Math.max(0, position - 50);
    return (start > 0 ? '…' : '') + text.slice(start, position + 80) + '…';
  }

  async function runSearch() {
    const term = input.value.trim().toLowerCase();
    if (term.length < 2) {
      results.hidden = true;
      results.innerHTML = '';
      status.textContent = '';
      return;
    }
    const pages = await loadIndex();
    const matches = pages
      .map((page) => {
        const inTitle = page.title.toLowerCase().includes(term);
        const count = page.text.toLowerCase().split(term).length - 1;
        return { page, score: (inTitle ? 100 : 0) + count };
      })
      .filter((match) => match.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    results.innerHTML = matches.length
      ? matches
          .map(
            ({ page }) =>
              `<li><a href="${page.url}"><span class="search__title">${escapeHtml(page.title)}</span>` +
              `<span class="search__snippet">${escapeHtml(snippet(page.text, term))}</span></a></li>`
          )
          .join('')
      : '<li class="search__empty">No results</li>';
    results.hidden = false;
    status.textContent = matches.length ? `${matches.length} results` : 'No results';
  }

  if (input && results) {
    let timer = null;
    input.addEventListener('input', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(runSearch, 150);
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        input.value = '';
        runSearch();
      }
    });
  }

  // "On this page": mark the section in view
  const tocLinks = Array.from(document.querySelectorAll('.toc__list a'));
  const headings = tocLinks
    .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
    .filter(Boolean);

  function updateToc() {
    let current = headings[0];
    headings.forEach((heading) => {
      if (heading.getBoundingClientRect().top < window.innerHeight * 0.3) current = heading;
    });
    tocLinks.forEach((link) => {
      if (link.hash.slice(1) === (current && current.id)) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  if (headings.length) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        updateToc();
      });
    }, { passive: true });
    updateToc();
  }

  // Support form: give Zoho's fields real labels and show the store URL hint as text.
  const form = document.querySelector('#zohoSupportWebToCase form');
  if (form) {
    form.querySelectorAll('tr').forEach((row, rowIndex) => {
      const cells = row.querySelectorAll('td');
      if (cells.length < 2) return;
      const labelText = cells[0].textContent.replace(/ /g, ' ').trim();
      const field = cells[1].querySelector('input[type="text"], textarea');
      if (!labelText || !field) return;
      const id = field.id || `support-field-${rowIndex}`;
      field.id = id;
      const label = document.createElement('label');
      label.htmlFor = id;
      label.textContent = labelText;
      cells[0].textContent = '';
      cells[0].appendChild(label);
      if (field.name === 'Store URL') {
        field.placeholder = 'yourstore.myshopify.com';
        const hint = document.createElement('span');
        hint.className = 'support-form__hint';
        hint.textContent = 'The address of the store where you see the problem.';
        field.insertAdjacentElement('afterend', hint);
      }
      if (field.name === 'Description') field.placeholder = 'What happened, on which page, and what you expected to happen.';
    });
    const captcha = form.querySelector('input[name="zsWebFormCaptchaWord"]');
    if (captcha) {
      captcha.setAttribute('aria-label', 'Type the characters shown in the image');
      captcha.placeholder = 'Type the characters above';
    }
    const attach = form.querySelector('#zsattachment_1');
    if (attach) attach.setAttribute('aria-label', 'Attach files');
  }
})();
