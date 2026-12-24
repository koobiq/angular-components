import { DOCUMENT, inject, Injectable } from '@angular/core';
import { marked, type MarkedOptions } from 'marked';
import { CLASS_PREFIX, MARKDOWN_TAGS_TO_CLASS_ALIAS, MARKDOWN_WHOLE_TAGS_TO_CLASS_ALIAS } from './markdown.values';
import { recordSanitizedMarkdownHtml, sanitizeMarkdownHtml } from './markdown-sanitizer';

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

            if (name === 'table' && !element.parentElement?.classList.contains('kbq-markdown__table-scroll')) {
                const wrapper = element.ownerDocument.createElement('div');

                wrapper.className = 'kbq-markdown__table-scroll';
                wrapper.tabIndex = 0;
                element.replaceWith(wrapper);
                wrapper.appendChild(element);
            }
        }
    }
}
