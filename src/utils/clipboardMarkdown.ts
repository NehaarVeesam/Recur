import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

const converter = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
}).use(gfm);

const FORMATTING = 'a[href], b, blockquote, br, code, del, em, h1, h2, h3, h4, h5, h6, hr, i, ol, pre, s, strong, table, ul';

export function clipboardMarkdown(clipboard: DataTransfer): string {
  const html = clipboard.getData('text/html');
  if (!html) return '';

  // Clipboard markup stays in an inert fragment and is converted to Markdown.
  const template = document.createElement('template');
  template.innerHTML = html;
  template.content.querySelectorAll('script, style, noscript, template, iframe, object, button').forEach(node => node.remove());

  if (clipboard.getData('text/plain') && !template.content.querySelector(FORMATTING)) return '';

  template.content.querySelectorAll('pre').forEach(pre => {
    if (pre.firstChild?.nodeName === 'CODE') return;
    const code = pre.querySelector('code') ?? document.createElement('code');
    if (!code.parentNode) code.textContent = pre.textContent;
    pre.replaceChildren(code);
  });

  try {
    return converter.turndown(template.content);
  } catch {
    // Allow the textarea's native plain-text paste if the markup cannot be converted.
    return '';
  }
}
