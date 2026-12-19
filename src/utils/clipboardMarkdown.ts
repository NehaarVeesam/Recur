import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

const converter = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
}).use(gfm);

// GFM requires each table row on one line, even when copied cells contain paragraphs.
converter.addRule('singleLineTableCells', {
  filter: ['th', 'td'],
  replacement: (content: string, cell: HTMLElement) => {
    const text = content.trim()
      .replace(/\s*\n\s*/g, ' ')
      .replace(/\\*\|/g, pipe => pipe.length % 2 === 0 ? pipe : '\\' + pipe);
    const prefix = cell.previousElementSibling ? ' ' : '| ';
    return prefix + text + ' |';
  },
});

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
