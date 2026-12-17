(() => {
  'use strict';

  const catalog = window.ZoyenLocaleCatalog;
  const attributes = ['alt', 'aria-label', 'placeholder', 'title', 'content'];
  const attributeSelector = '[alt], [aria-label], [placeholder], [title], meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[name="twitter:title"], meta[name="twitter:description"]';
  const excluded = 'script, style, svg, code, template, [data-name-es], [data-lang], [translate="no"], .zoyi-msg.user';
  const originalText = new WeakMap();
  const originalAttributes = new WeakMap();

  function language() {
    return document.documentElement.lang;
  }

  function translate(value, lang = language()) {
    const table = catalog[lang];
    const key = value.trim().replace(/\s+/g, ' ');
    if (!table || !Object.hasOwn(table, key)) return value;
    return value.replace(/\S(?:[\s\S]*\S)?/, () => table[key]);
  }

  function localizeText(node) {
    if (!node.parentElement || node.parentElement.closest(excluded + ', [data-i18n]')) return;
    const previous = originalText.get(node);
    const source = previous?.rendered === node.data ? previous.source : node.data;
    const rendered = translate(source);
    if (rendered !== source || previous) originalText.set(node, {source, rendered});
    if (node.data !== rendered) node.data = rendered;
  }

  function localizeAttributes(element) {
    if (element.closest(excluded)) return;
    let previousValues = originalAttributes.get(element);
    for (const attr of attributes) {
      if (!element.hasAttribute(attr) || element.hasAttribute('data-i18n-' + attr)) continue;
      const value = element.getAttribute(attr);
      const previous = previousValues?.get(attr);
      const source = previous?.rendered === value ? previous.source : value;
      const rendered = translate(source);
      if (rendered !== source || previous) {
        if (!previousValues) {
          previousValues = new Map();
          originalAttributes.set(element, previousValues);
        }
        previousValues.set(attr, {source, rendered});
      }
      if (value !== rendered) element.setAttribute(attr, rendered);
    }
  }

  function localizeTree(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      localizeText(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || root.closest(excluded)) return;
    if (root.matches(attributeSelector)) localizeAttributes(root);
    root.querySelectorAll(attributeSelector).forEach(localizeAttributes);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) localizeText(walker.currentNode);
  }

  function localizePage() {
    localizeTree(document.head);
    localizeTree(document.body);
    document.querySelectorAll('.drawer-lang-btn').forEach(button => {
      button.classList.toggle('active', button.dataset.lang === language());
    });
  }

  window.ZoyenLocale = {translate};
  localizePage();

  new MutationObserver(localizePage).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang']
  });

  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') localizeText(record.target);
      else if (record.type === 'attributes') localizeAttributes(record.target);
      else record.addedNodes.forEach(localizeTree);
    }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: attributes.slice(0, 4)
  });

})();
