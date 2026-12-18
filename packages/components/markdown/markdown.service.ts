import { DOCUMENT, inject, Injectable } from '@angular/core';
import { marked, type MarkedOptions } from 'marked';
import { CLASS_PREFIX, MARKDOWN_TAGS_TO_CLASS_ALIAS, MARKDOWN_WHOLE_TAGS_TO_CLASS_ALIAS } from './markdown.values';

/**
 * Service for converting Markdown into HTML.
 *
 * @docs-private
 */
@Injectable({ providedIn: 'root' })
export class KbqMarkdownService {
    private readonly document = inject(DOCUMENT);

    /**
     * Converts a given Markdown string into HTML.
     * NOTE! Method does not sanitize the output HTML string.
     *
     * @param markdown - The Markdown string to be converted.
     * @param options - Optional MarkedOptions to customize the parsing behavior.
     * @returns The transformed HTML string.
     */
    parseToHtml(markdown: string, options?: MarkedOptions): string {
        // Parse the complete fragment inertly so Markdown and raw HTML follow the same HTML nesting rules.
        const template = this.document.createElement('template');

        template.innerHTML = marked.parse(markdown, options) as string;

        for (const element of template.content.querySelectorAll('*')) {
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

        return template.innerHTML;
    }
}
