/**
 * Strict allowlist HTML sanitizer using native browser DOMParser.
 * Strips scripts, iframes, styles, event handlers, and unsafe URL protocols.
 */
const ALLOWED_TAGS = new Set([
  'a', 'abbr', 'b', 'blockquote', 'br', 'caption', 'code', 'dd', 'del', 'div',
  'dl', 'dt', 'em', 'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'hr', 'i', 'img', 'li', 'main', 'mark', 'ol', 'p', 'pre', 's', 'section',
  'small', 'span', 'strong', 'sub', 'sup', 'table', 'tbody', 'td', 'tfoot',
  'th', 'thead', 'tr', 'u', 'ul', 'article', 'header', 'footer',
]);

const ALLOWED_ATTRS = new Set([
  'href', 'src', 'alt', 'title', 'id', 'class', 'width', 'height', 'align',
  'valign', 'colspan', 'rowspan', 'cellpadding', 'cellspacing', 'border',
  'role', 'aria-label', 'rel', 'target', 'style',
]);

const SAFE_URL = /^(https?:|mailto:|tel:|#|\/)/i;
const SAFE_IMG_SRC = /^(https?:|data:image\/(png|jpeg|jpg|webp|gif);base64,|\/)/i;

function sanitizeStyleValue(raw: string): string {
  const lower = raw.toLowerCase();
  if (
    lower.includes('expression(') ||
    lower.includes('javascript:') ||
    lower.includes('url(') ||
    lower.includes('@import')
  ) {
    return '';
  }
  return raw;
}

export function sanitizeHtml(input: string, allowInlineStyle = false): string {
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return '';
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(input || '', 'text/html');

  const walk = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.COMMENT_NODE) {
        node.removeChild(child);
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const el = child as Element;
      const tag = el.tagName.toLowerCase();

      if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed' || tag === 'svg' || tag === 'form' || tag === 'input' || tag === 'button') {
        node.removeChild(el);
        continue;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        // Unwrap disallowed element while sanitizing descendants
        walk(el);
        while (el.firstChild) node.insertBefore(el.firstChild, el);
        node.removeChild(el);
        continue;
      }

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || !ALLOWED_ATTRS.has(name)) {
          el.removeAttribute(attr.name);
          continue;
        }
        if (name === 'style') {
          if (!allowInlineStyle) {
            el.removeAttribute(attr.name);
          } else {
            const safe = sanitizeStyleValue(attr.value);
            if (!safe) el.removeAttribute(attr.name);
            else el.setAttribute('style', safe);
          }
        } else if (name === 'href') {
          const val = attr.value.trim();
          if (val && !SAFE_URL.test(val)) {
            el.removeAttribute('href');
          }
        } else if (name === 'src') {
          const val = attr.value.trim();
          if (val && !SAFE_IMG_SRC.test(val)) {
            el.removeAttribute('src');
          }
        } else if (name === 'target' && attr.value === '_blank') {
          el.setAttribute('rel', 'noopener noreferrer');
        }
      }
      walk(el);
    }
  };

  walk(doc.body);
  return doc.body.innerHTML;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
