import { Injectable } from '@angular/core';
import { marked, type MarkedOptions } from 'marked';
import { CLASS_PREFIX, MARKDOWN_TAGS_TO_CLASS_ALIAS, MARKDOWN_WHOLE_TAGS_TO_CLASS_ALIAS } from './markdown.values';

/**
 * Service for converting Markdown into HTML.
 *
 * @docs-private
 */
@Injectable({ providedIn: 'root' })
export class KbqMarkdownService {
    /**
     * Converts a given Markdown string into HTML.
     * NOTE! Method does not sanitize the output HTML string.
     *
     * @param markdown - The Markdown string to be converted.
     * @param options - Optional MarkedOptions to customize the parsing behavior.
     * @returns The transformed HTML string.
     */
    parseToHtml(markdown: string, options?: MarkedOptions): string {
        return this.transform(<string>marked.parse(markdown, options));
    }

    private transform(htmlContent: string): string {
        // Match complete HTML tokens so a quoted attribute cannot be mistaken for a table boundary.
        return htmlContent.replace(
            /<!--[\s\S]*?-->|<(script|style)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<\/?[a-z][\w:-]*(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi,
            (token: string) => {
                const tag = /^<(\/?)([\w:-]+)/.exec(token);

                if (!tag || /^(script|style)$/i.test(tag[2]!)) {
                    return token;
                }

                const name = tag[2]!.toLowerCase();

                if (tag[1]) {
                    return name === 'table' ? `${token}</div>` : token;
                }

                const attributes = token
                    .slice(tag[0].length)
                    .matchAll(/\s+([^\s=/>]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g);
                const hasTabindex = [...attributes].some((attribute) => attribute[1]!.toLowerCase() === 'tabindex');
                const wholeAlias = MARKDOWN_WHOLE_TAGS_TO_CLASS_ALIAS.includes(name) && /^<\w+\s*>$/.test(token);
                let result = wholeAlias
                    ? `<${name} class="${CLASS_PREFIX}__${name}">`
                    : MARKDOWN_TAGS_TO_CLASS_ALIAS.includes(name)
                      ? token.replace(/^<[\w:-]+/, `$& class="${CLASS_PREFIX}__${name}"`)
                      : token;

                if (name === 'pre' && !hasTabindex) {
                    result = result.replace(/>$/, ' tabindex="0">');
                }

                return name === 'table' ? `<div class="${CLASS_PREFIX}__table-scroll" tabindex="0">${result}` : result;
            }
        );
    }
}
