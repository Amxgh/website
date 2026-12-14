/**
 * Build-time enhancements for Markdown content:
 *   - code blocks get a copy control (copies the code exactly as written);
 *   - tables are wrapped so wide ones scroll horizontally;
 *   - h2/h3 headings get stable ids and a "copy link to this section" control;
 *   - external links in prose open in a new tab, with rel="noopener noreferrer".
 * The controls are plain <button data-copy…> elements handled by src/scripts/copy.ts.
 */
import { h } from 'hastscript';
import { visit, SKIP } from 'unist-util-visit';
import GithubSlugger from 'github-slugger';

const SITE_HOST = 'amxgh.com';

/** Plain-text content of a hast node. */
function text(node) {
  if (node.type === 'text') return node.value;
  if ('children' in node) return node.children.map(text).join('');
  return '';
}

const icon = (d) =>
  h(
    'svg',
    {
      class: 'icon',
      width: '0.85em',
      height: '0.85em',
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.35',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    [h('path', { d })],
  );

const LINK = 'M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 0 1 3.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 0 1 4.5 9l1-1';
const CHECK = 'M3.5 8.5l3 3 6-7';
const CROSS = 'M4.5 4.5l7 7M11.5 4.5l-7 7';

const feedback = () => [
  h('span', { class: 'copy-done', 'aria-hidden': 'true' }, 'Copied'),
  h('span', { class: 'copy-fail', 'aria-hidden': 'true' }, 'Couldn’t copy'),
];

export function rehypeEnhance() {
  return (tree) => {
    const slugger = new GithubSlugger();

    visit(tree, 'element', (node, index, parent) => {
      // Code blocks
      if (node.tagName === 'pre' && parent && typeof index === 'number') {
        const code = text(node).replace(/\n$/, '');
        const wrapper = h('div', { class: 'code-block' }, [
          node,
          h(
            'button',
            { type: 'button', class: 'copy copy-swap code-copy', 'data-copy': code, 'data-state': 'idle' },
            [
              h('span', { class: 'copy-stack' }, [
                h('span', { class: 'copy-idle' }, ['Copy', h('span', { class: 'sr-only' }, ' code to clipboard')]),
                ...feedback(),
              ]),
            ],
          ),
        ]);
        parent.children[index] = wrapper;
        return SKIP;
      }

      // Tables scroll inside a wrapper rather than squeezing their columns
      if (node.tagName === 'table' && parent && typeof index === 'number' && parent.properties?.className?.[0] !== 'table-wrap') {
        parent.children[index] = h('div', { class: 'table-wrap' }, [node]);
        return SKIP;
      }

      // Section headings
      if ((node.tagName === 'h2' || node.tagName === 'h3') && !node.properties?.['data-no-anchor']) {
        const label = text(node).trim();
        const id = node.properties.id ? String(node.properties.id) : slugger.slug(label);
        node.properties.id = id;
        node.properties.className = [...(node.properties.className ?? []), 'heading-anchor'];
        node.children.push(
          h(
            'button',
            {
              type: 'button',
              class: 'copy copy-swap anchor-copy',
              'data-copy-fragment': id,
              'data-state': 'idle',
            },
            [
              // The confirmation replaces the link icon in place; the live region says "Copied".
              h('span', { class: 'copy-stack' }, [
                h('span', { class: 'copy-idle' }, [icon(LINK), h('span', { class: 'sr-only' }, `Copy link to section “${label}”`)]),
                h('span', { class: 'copy-done', 'aria-hidden': 'true' }, [icon(CHECK)]),
                h('span', { class: 'copy-fail', 'aria-hidden': 'true' }, [icon(CROSS)]),
              ]),
            ],
          ),
        );
        return SKIP;
      }

      // External links
      if (node.tagName === 'a' && typeof node.properties?.href === 'string') {
        const href = node.properties.href;
        if (/^https?:\/\//.test(href) && !href.includes(SITE_HOST)) {
          // Links that leave the site open in a new tab (and say so to screen readers).
          node.properties.className = [...(node.properties.className ?? []), 'external'];
          node.properties.target = '_blank';
          node.properties.rel = ['noopener', 'noreferrer'];
          node.children.push(h('span', { class: 'sr-only' }, ' (opens in a new tab)'));
        }
      }
    });
  };
}
