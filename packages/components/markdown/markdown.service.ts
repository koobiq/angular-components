import { DOCUMENT, inject, Injectable } from '@angular/core';
import { marked, type MarkedOptions } from 'marked';
import { CLASS_PREFIX, MARKDOWN_TAGS_TO_CLASS_ALIAS, MARKDOWN_WHOLE_TAGS_TO_CLASS_ALIAS } from './markdown.values';
import { recordSanitizedMarkdownHtml, sanitizeMarkdownHtml } from './markdown-sanitizer';

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

const TASK_LIST_BLOCK_TAGS: ReadonlySet<string> = new Set([
    'address',
    'article',
    'aside',
    'blockquote',
    'dd',
    'div',
    'dl',
    'dt',
    'figcaption',
    'figure',
    'footer',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'header',
    'main',
    'nav',
    'p',
    'pre',
    'section',
    'table',
    'td',
    'th',
    'tr'
]);

/**
 * Service for converting Markdown into HTML.
 *
 * @docs-private
 */
@Injectable({ providedIn: 'root' })
export class KbqMarkdownService {
    private readonly document = inject(DOCUMENT);

    /**
     * Converts a given Markdown string into sanitized HTML.
     *
     * @param markdown - The Markdown string to be converted.
     * @param options - Optional MarkedOptions to customize the parsing behavior.
     * @returns The sanitized and transformed HTML string.
     */
    parseToHtml(markdown: string, options?: MarkedOptions): string {
        const parsed = marked.parse(markdown, options);
        const sanitized = sanitizeMarkdownHtml(this.document, parsed, (container) =>
            this.applyArticleMarkup(container)
        );

        recordSanitizedMarkdownHtml(this, sanitized);

        return sanitized;
    }

    private applyArticleMarkup(container: Element): void {
        const elements = container.querySelectorAll('*');

        for (let i = 0; i < elements.length; i++) {
            const element = elements[i]!;
            const name = element.localName;

            if (
                MARKDOWN_TAGS_TO_CLASS_ALIAS.includes(name) ||
                (MARKDOWN_WHOLE_TAGS_TO_CLASS_ALIAS.includes(name) && !element.hasAttributes())
            ) {
                element.classList.add(`${CLASS_PREFIX}__${name}`);
            }

            // CSS :only-child ignores text nodes around an inline image.
            if (
                name === 'img' &&
                element.parentElement?.localName === 'p' &&
                element.parentElement.childElementCount === 1 &&
                element.parentElement.textContent?.trim()
            ) {
                element.classList.add(`${CLASS_PREFIX}__img_inline`);
            }

            if (name === 'pre' && !element.hasAttribute('tabindex')) {
                element.setAttribute('tabindex', '0');
            }

            if (
                name === 'input' &&
                element.getAttribute('type') === 'checkbox' &&
                !element.getAttribute('aria-label')?.trim()
            ) {
                const label = this.getTaskListItemLabel(element);

                if (label) {
                    element.setAttribute('aria-label', label);
                }
            }

            if (name === 'table' && !element.parentElement?.classList.contains('kbq-markdown__table-scroll')) {
                const wrapper = element.ownerDocument.createElement('div');

                wrapper.className = 'kbq-markdown__table-scroll';
                wrapper.tabIndex = 0;
                element.replaceWith(wrapper);
                wrapper.appendChild(element);
            }
        }
    }

    private getTaskListItemLabel(checkbox: Element): string {
        const listItem = checkbox.closest('li');

        if (!listItem) {
            return '';
        }

        const parts: string[] = [];

        this.collectTaskListItemText(listItem, parts);

        return parts.join('').replace(/\s+/g, ' ').trim();
    }

    private collectTaskListItemText(node: Node, parts: string[]): void {
        for (let child = node.firstChild; child; child = child.nextSibling) {
            if (child.nodeType === TEXT_NODE) {
                if (child.nodeValue) {
                    parts.push(child.nodeValue);
                }
            } else if (child.nodeType === ELEMENT_NODE) {
                const element = child as Element;

                if (element.localName === 'ul' || element.localName === 'ol' || element.localName === 'details') {
                    continue;
                }

                if (element.localName === 'br' || element.localName === 'hr') {
                    parts.push(' ');
                    continue;
                }

                if (element.localName === 'img') {
                    const alt = element.getAttribute('alt')?.trim();

                    if (alt) {
                        parts.push(' ', alt, ' ');
                    }

                    continue;
                }

                const isBlock = TASK_LIST_BLOCK_TAGS.has(element.localName);

                if (isBlock) {
                    parts.push(' ');
                }

                this.collectTaskListItemText(element, parts);

                if (isBlock) {
                    parts.push(' ');
                }
            }
        }
    }
}
