import {
    booleanAttribute,
    computed,
    Directive,
    effect,
    inject,
    InjectionToken,
    input,
    isDevMode,
    numberAttribute,
    PendingTasks,
    type Provider,
    Renderer2,
    SecurityContext,
    signal
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import type { HLJSApi, LanguageFn } from 'highlight.js';
import { kbqInjectNativeElement } from '@koobiq/components/core';
import { KbqCodeBlockHighlightJsLoader, PLAIN_TEXT_LANGUAGE } from './code-block-highlight-js-loader';
import { countLines, isValidSelection, LINE_BREAK } from './code-block-lines';
import type { KbqCodeBlockFile, KbqCodeBlockLineMark, KbqCodeBlockLineSelection, KbqCodeBlockTextMark } from './types';

/**
 * Configuration of highlight.js, which highlights the code of a code block: how to load it and which languages to
 * register. Without a configuration, the code block loads the highlight.js core, which has no languages, and shows the
 * code as plain text. Provide it with `kbqCodeBlockHighlightJsConfigProvider`.
 */
export type KbqCodeBlockHighlightJsConfig = Partial<{
    /**
     * Lazy loader for the highlight.js instance. The core has no languages: register the ones the files use in
     * `languages`, or load all of them with `() => import('highlight.js')`, the full bundle of about 1 MB.
     * Defaults to `() => import('highlight.js/lib/core')`.
     */
    core: () => Promise<{ default: HLJSApi }>;

    /**
     * Map of language name to lazy loader for that language's LanguageFn. A language of highlight.js loads from
     * `highlight.js/lib/languages/<name>`, where `<name>` is the name of its file in
     * [src/languages](https://github.com/highlightjs/highlight.js/tree/11-stable/src/languages). Plain text needs no
     * entry: the code block registers it as the fallback language.
     */
    languages: Record<string, () => Promise<{ default: LanguageFn }>>;
}>;

/**
 * Injection token for configuring `KbqCodeBlockHighlightJsConfig`.
 */
export const KBQ_CODE_BLOCK_HIGHLIGHT_JS_CONFIG = new InjectionToken<KbqCodeBlockHighlightJsConfig>(
    'KBQ_CODE_BLOCK_HIGHLIGHT_JS_CONFIG'
);

/**
 * Utility provider for `KBQ_CODE_BLOCK_HIGHLIGHT_JS_CONFIG`.
 *
 * @example
 * ```ts
 * providers: [
 *   kbqCodeBlockHighlightJsConfigProvider({
 *     languages: {
 *       typescript: () => import('highlight.js/lib/languages/typescript'),
 *       css: () => import('highlight.js/lib/languages/css'),
 *       html: () => import('highlight.js/lib/languages/xml')
 *     }
 *   })
 * ]
 * ```
 */
export const kbqCodeBlockHighlightJsConfigProvider = (options: KbqCodeBlockHighlightJsConfig): Provider => ({
    provide: KBQ_CODE_BLOCK_HIGHLIGHT_JS_CONFIG,
    useValue: options
});

/**
 * Fallback language for code block if language is not supported/specified. It has to be registered in `languages` of
 * `KbqCodeBlockHighlightJsConfig`, unless it is plain text or the full bundle of highlight.js is loaded, or the code
 * block falls back to `plaintext`.
 *
 * See the [list of supported languages](https://github.com/highlightjs/highlight.js/blob/11-stable/SUPPORTED_LANGUAGES.md).
 */
export const KBQ_CODE_BLOCK_FALLBACK_FILE_LANGUAGE = new InjectionToken<string>(
    'KBQ_CODE_BLOCK_FALLBACK_FILE_LANGUAGE',
    { factory: () => PLAIN_TEXT_LANGUAGE }
);

/** Utility provider for `KBQ_CODE_BLOCK_FALLBACK_FILE_LANGUAGE`. */
export const kbqCodeBlockFallbackFileLanguageProvider = (language: string): Provider => ({
    provide: KBQ_CODE_BLOCK_FALLBACK_FILE_LANGUAGE,
    useValue: language
});

/**
 * Marks the markup the directive has highlighted. Found while highlight.js has yet to load, it can only have come
 * from the server: once the browser has highlighted a file, highlight.js stays loaded. Not `data-highlighted`, which
 * highlight.js sets on the elements it highlights itself.
 */
const HIGHLIGHTED_MARKUP_ATTRIBUTE = 'data-highlighted-markup';

const MARKED_LINE_CLASS = 'kbq-code-block__line_marked';
const SELECTED_LINE_CLASS = 'kbq-code-block__line_selected';

function sameMarks(previous: KbqCodeBlockLineMark[], current: KbqCodeBlockLineMark[]): boolean {
    return (
        previous.length === current.length &&
        previous.every((mark, index) => {
            const next = current[index];

            if (mark === next) return true;
            if (Array.isArray(mark)) return Array.isArray(next) && mark[0] === next[0] && mark[1] === next[1];

            return (
                mark instanceof RegExp &&
                next instanceof RegExp &&
                mark.source === next.source &&
                mark.flags === next.flags
            );
        })
    );
}

function copyLineMarks(marks: KbqCodeBlockLineMark[]): KbqCodeBlockLineMark[] {
    return marks.map((mark) => (Array.isArray(mark) ? [mark[0], mark[1]] : mark));
}

/** Where every line of a content starts and where it ends, before its line break. */
type CodeBlockLines = [start: number, end: number][];

/** Indices of the lines to mark, and the columns of each line between which its text is marked. */
type CodeBlockMarks = { lines: Set<number>; text: Map<number, [from: number, to: number][]> };

/**
 * Directive which applies syntax highlighting to the code block content.
 *
 * @docs-private
 */
@Directive({
    selector: 'code[kbqCodeBlockHighlight]',
    host: {
        class: 'hljs',
        // Bound to the file rather than to the highlighted markup, so that markup kept from the server is numbered
        // before highlight.js loads again.
        '[class.kbq-code-block__code_line-numbers]': 'lineCount() > 1 || singleLine()',
        '[style.--kbq-code-block-line-numbers-start]': 'startFrom() - 1',
        '[style.--kbq-code-block-line-numbers-digits]': 'lineNumberDigits()'
    },
    exportAs: 'kbqCodeBlockHighlight'
})
export class KbqCodeBlockHighlight {
    private readonly nativeElement = kbqInjectNativeElement();
    private readonly renderer = inject(Renderer2);
    private readonly domSanitizer = inject(DomSanitizer);
    private readonly pendingTasks = inject(PendingTasks);
    private readonly loader = inject(KbqCodeBlockHighlightJsLoader);
    private readonly fallbackFileLanguage = inject(KBQ_CODE_BLOCK_FALLBACK_FILE_LANGUAGE);

    // Read here and handed to the loader: a component or a route may provide a configuration of its own.
    private readonly config = inject(KBQ_CODE_BLOCK_HIGHLIGHT_JS_CONFIG, { optional: true });

    private readonly _pending = signal(false);

    // A caller may edit the file or its marks before passing a new object.
    private highlightedFile: Pick<KbqCodeBlockFile, 'content' | 'language' | 'markedText' | 'markedLines'> | null =
        null;
    private markedRows = new Set<number>();

    /**
     * Whether syntax highlighting is pending.
     *
     * @docs-private
     */
    readonly pending = this._pending.asReadonly();

    /** The code file. */
    readonly file = input.required<KbqCodeBlockFile>();

    /** @docs-private */
    readonly selection = input<KbqCodeBlockLineSelection | null>(null);

    /** The starting line number. */
    readonly startFrom = input<number, unknown>(1, { transform: (value: unknown) => numberAttribute(value, 1) });

    /** Whether to display line numbers for single line code block. */
    readonly singleLine = input<boolean, unknown>(false, { transform: booleanAttribute });

    private readonly content = computed(() => this.file().content);

    /** Number of lines in the file, excluding the trailing line break. */
    protected readonly lineCount = computed(() => countLines(this.content()));

    /** Width of the line numbers column, in digits of its largest number. */
    protected readonly lineNumberDigits = computed(() => String(this.startFrom() + this.lineCount() - 1).length);

    constructor() {
        effect((onCleanup) => {
            const file = this.file();
            const hljs = this.loader.loaded(this.config);

            if (hljs) {
                const previous = this.highlightedFile;

                if (
                    !previous ||
                    previous.content !== file.content ||
                    previous.language !== file.language ||
                    !sameMarks(previous.markedText ?? [], file.markedText ?? [])
                ) {
                    this.highlight(hljs, file);
                } else if (!sameMarks(previous.markedLines ?? [], file.markedLines ?? [])) {
                    this.markLines(file);
                    previous.markedLines = copyLineMarks(file.markedLines ?? []);
                }

                return;
            }

            this.highlightedFile = null;

            // The template leaves `<code>` empty, so that hydration does not look for a text node the highlighted
            // markup has replaced. The plain content stands in until the load settles.
            const keepsServerMarkup = this.nativeElement.hasAttribute(HIGHLIGHTED_MARKUP_ATTRIBUTE);

            if (keepsServerMarkup) {
                // Markup from the server stays instead, rather than flash plain text over code that arrived
                // highlighted. Once: the file of a later run is not the one it was rendered for.
                this.renderer.removeAttribute(this.nativeElement, HIGHLIGHTED_MARKUP_ATTRIBUTE);

                // The selection effect starts from an empty range, even if the server rendered a different one.
                for (const row of this.nativeElement.querySelectorAll('.' + SELECTED_LINE_CLASS)) {
                    this.renderer.removeClass(row, SELECTED_LINE_CLASS);
                }
            } else {
                this.renderer.setProperty(this.nativeElement, 'textContent', file.content);
                this.renderer.removeAttribute(this.nativeElement, 'data-language');
            }

            // A `file` that arrives while highlight.js is still loading must not be overwritten by the previous
            // one, and nothing may be highlighted through a directive that has gone away in the meantime.
            let cancelled = false;

            onCleanup(() => (cancelled = true));

            // `pending` holds the code block until the load settles, failed or not. A block with nothing highlighted to
            // show holds the application as well, so that server rendering and tests wait for the highlighted markup.
            // Markup kept from the server needs no task: it would keep a hydrated page unstable, and Angular replays
            // what a reader did before hydration only once the page is stable.
            this._pending.set(true);
            const removeTask = keepsServerMarkup ? null : this.pendingTasks.add();

            // The load resolves to `null` rather than rejecting
            void this.loader
                .load(this.config)
                .then((loaded) => {
                    if (cancelled) return;

                    if (loaded) {
                        this.highlight(loaded, file);
                    } else if (!keepsServerMarkup) {
                        // Line links, marks and keyboard navigation also work without syntax highlighting.
                        const escaped = file.content
                            .replaceAll('&', '&amp;')
                            .replaceAll('<', '&lt;')
                            .replaceAll('>', '&gt;');

                        this.renderLines(file, escaped);
                    }
                })
                .finally(() => {
                    // A run cancelled by a newer file leaves `pending` to that one.
                    if (!cancelled) this._pending.set(false);

                    removeTask?.();
                });
        });

        // A Shift+Arrow step in a large selection should touch only the row that joined or left it.
        let previous: KbqCodeBlockLineSelection | null = null;
        let firstRow: Element | null = null;

        effect(() => {
            this.file();
            const selection = this.selection();
            const lines = this.nativeElement.children;

            // React to the end of the load, but also update server rows while it is in flight.
            if (this.pending() && !lines.length) return;

            if (firstRow !== this.nativeElement.firstElementChild) previous = null;
            firstRow = this.nativeElement.firstElementChild;
            const next = selection && isValidSelection(selection, lines.length) ? selection : null;

            this.updateSelection(previous, next, false);
            this.updateSelection(next, previous, true);
            previous = next && { fileIndex: next.fileIndex, start: next.start, end: next.end };
        });
    }

    private updateSelection(
        range: KbqCodeBlockLineSelection | null,
        skip: KbqCodeBlockLineSelection | null,
        selected: boolean
    ): void {
        if (!range) return;
        const lines = this.nativeElement.children;

        for (let number = range.start; number <= range.end; number++) {
            if (skip && number >= skip.start && number <= skip.end) {
                number = skip.end;
                continue;
            }

            const line = lines[number - 1];

            if (!line) continue;
            if (selected) this.renderer.addClass(line, SELECTED_LINE_CLASS);
            else this.renderer.removeClass(line, SELECTED_LINE_CLASS);
        }
    }

    private highlight(hljs: HLJSApi, file: KbqCodeBlockFile): void {
        this._pending.set(true);

        let { language } = file;
        const isKnownLanguage = !!language && !!hljs.getLanguage(language);

        if (!language || !isKnownLanguage) {
            const fallbackLanguage = this.fallbackLanguage(hljs);

            // A file without a language is plain text by design; only a language the core lacks is a mistake.
            if (language) {
                this.warn(
                    `[KbqCodeBlock] Unknown file language: "${language}". Fall back to "${fallbackLanguage}".`,
                    file
                );
            }

            language = fallbackLanguage;
        }

        const {
            value: highlightedHTML,
            language: highlightedLanguage,
            illegal,
            relevance
        } = hljs.highlight(file.content, { language });

        if (illegal) {
            this.warn('[KbqCodeBlock] File content contains illegal characters.', file);
        }

        // Plain text and an empty file have no syntax to score, so their relevance is always 0. Plain text is compared by
        // definition: highlight.js returns the name the file gives, which may be an alias such as `text`.
        const isPlainText = hljs.getLanguage(language) === hljs.getLanguage(PLAIN_TEXT_LANGUAGE);

        if (relevance === 0 && isKnownLanguage && !isPlainText && file.content.trim()) {
            this.warn('[KbqCodeBlock] File content does not match the specified programming language.', file);
        }

        this.renderLines(file, highlightedHTML);
        this.renderer.setAttribute(this.nativeElement, 'data-language', highlightedLanguage!);
        this.renderer.setAttribute(this.nativeElement, HIGHLIGHTED_MARKUP_ATTRIBUTE, '');
        this.highlightedFile = {
            content: file.content,
            language: file.language,
            markedText: file.markedText?.slice(),
            markedLines: copyLineMarks(file.markedLines ?? [])
        };

        this._pending.set(false);
    }

    private renderLines(file: KbqCodeBlockFile, html: string): void {
        const marks = this.findMarks(file);
        const safeHTML = this.domSanitizer.sanitize(SecurityContext.HTML, this.splitIntoLines(html, marks)) ?? '';

        this.markedRows = marks.lines;
        this.renderer.setProperty(this.nativeElement, 'innerHTML', safeHTML);
    }

    /** Marks the lines of the highlighted markup anew. */
    private markLines(file: KbqCodeBlockFile): void {
        const marked = this.findMarkedLines(file);
        const rows = this.nativeElement.children;

        for (const index of this.markedRows) {
            const row = rows[index];

            if (row && !marked.has(index)) {
                this.renderer.removeClass(row, MARKED_LINE_CLASS);
                this.renderer.removeAttribute(row, 'role');
            }
        }

        for (const index of marked) {
            const row = rows[index];

            if (row && !this.markedRows.has(index)) {
                this.renderer.addClass(row, MARKED_LINE_CLASS);
                this.renderer.setAttribute(row, 'role', 'mark');
            }
        }

        this.markedRows = marked;
    }

    /**
     * Wraps every line of the highlighted markup in an element of its own, for the line numbers to count. The spans a
     * line break crosses are closed at the end of its line and opened again on the next one. The line break stays
     * inside its line, so that an empty line keeps its height and the text of the code is the text of the file.
     *
     * Marked text is wrapped in marks that hold text only, so that a mark never crosses a tag: text marked across a
     * span or a line break is marked piece by piece.
     */
    private splitIntoLines(html: string, marks: CodeBlockMarks): string {
        const lines: string[] = [];
        const openSpans: string[] = [];
        let line = '';
        let lineHasText = false;
        let markedColumns = marks.text.get(0);
        let interval = 0;
        let column = 0;
        let markOpen = false;

        const closeMark = () => {
            if (markOpen) line += '</mark>';

            markOpen = false;
        };

        // highlight.js emits spans and escaped text. A tag of another kind, which a plugin of highlight.js may add,
        // passes through as it is.
        for (const [token, lineBreak] of html.matchAll(/(\r\n|\r|\n)|<[^>]*>|[^<\r\n]+/g)) {
            if (lineBreak) {
                closeMark();
                lines.push(`${line}${'</span>'.repeat(openSpans.length)}\n`);
                line = openSpans.join('');
                lineHasText = false;
                markedColumns = marks.text.get(lines.length);
                interval = 0;
                column = 0;

                continue;
            }

            if (token.startsWith('<')) {
                closeMark();

                if (token === '</span>') {
                    openSpans.pop();
                } else if (token.startsWith('<span')) {
                    openSpans.push(token);
                }

                line += token;

                continue;
            }

            lineHasText = true;

            if (!markedColumns) {
                line += token;

                continue;
            }

            // Match offsets count UTF-16 units. Keep a code point whole even if only one surrogate matched.
            for (const [character] of token.matchAll(/&[^;]+;|[^&]/gu)) {
                const nextColumn = column + (character.startsWith('&') ? 1 : character.length);

                while (interval < markedColumns.length && markedColumns[interval]![1] <= column) interval++;
                const marked = interval < markedColumns.length && markedColumns[interval]![0] < nextColumn;

                if (marked !== markOpen) {
                    line += marked ? '<mark class="kbq-code-block__mark">' : '</mark>';
                    markOpen = marked;
                }

                line += character;
                column = nextColumn;
            }
        }

        closeMark();

        // A line break at the end of the file starts no line, though the spans it crosses close after it.
        if (lineHasText) lines.push(line);

        return lines
            .map((content, index) => {
                return marks.lines.has(index)
                    ? `<span class="kbq-code-block__line ${MARKED_LINE_CLASS}" role="mark">${content}</span>`
                    : `<span class="kbq-code-block__line">${content}</span>`;
            })
            .join('');
    }

    /**
     * Finds what the marks of the file mark. Text is found in the content and marked by columns of its lines: the
     * highlighted markup escapes characters and may write a line break differently, so its offsets are not the
     * content's.
     */
    private findMarks(file: KbqCodeBlockFile): CodeBlockMarks {
        // A file that comes as JSON may hold `null` for a mark field it does not set.
        const markedText = file.markedText ?? [];
        const lines = markedText.length ? this.indexLines(file.content) : undefined;

        return {
            lines: this.findMarkedLines(file, lines),
            text: lines ? this.findMarkedText(file, markedText, lines) : new Map()
        };
    }

    /** Where every line of the content starts and where it ends, before its line break. */
    private indexLines(content: string): CodeBlockLines {
        const lines: CodeBlockLines = [];
        let start = 0;

        for (const { index, 0: lineBreak } of content.matchAll(LINE_BREAK)) {
            lines.push([start, index]);
            start = index + lineBreak.length;
        }

        // A line break at the end of the file starts no line.
        if (start < content.length) lines.push([start, content.length]);

        return lines;
    }

    /** Index of the line that holds an offset of the content. */
    private lineAt(lines: CodeBlockLines, offset: number): number {
        let low = 0;
        let high = lines.length - 1;

        while (low < high) {
            const middle = Math.ceil((low + high) / 2);

            if (lines[middle]![0] <= offset) {
                low = middle;
            } else {
                high = middle - 1;
            }
        }

        return low;
    }

    private findMarkedLines(file: KbqCodeBlockFile, lines?: CodeBlockLines): CodeBlockMarks['lines'] {
        const marked: CodeBlockMarks['lines'] = new Set();

        if (!file.markedLines?.length) return marked;

        const ranges: [first: number, last: number][] = [];

        const addRange = (first: number, last: number) => {
            if (first === last) marked.add(first - 1);
            else ranges.push([first, last]);
        };

        for (const mark of file.markedLines) {
            let matched = false;

            if (typeof mark === 'number' || Array.isArray(mark)) {
                const [start, end] = typeof mark === 'number' ? [mark, mark] : mark;

                if (Number.isInteger(start) && Number.isInteger(end)) {
                    const first = Math.max(start, 1);
                    const last = Math.min(end, lines?.length ?? this.lineCount());

                    if (first <= last) {
                        addRange(first, last);
                        matched = true;
                    }
                }
            } else {
                lines ??= this.indexLines(file.content);

                for (const [from, to] of this.findMatches(file.content, mark)) {
                    const first = this.lineAt(lines, from);

                    // A zero-width match between CR and LF or after a final line break has no visible row.
                    if (from === to && from > lines[first]![1]) continue;

                    addRange(first + 1, from === to ? first + 1 : this.lineAt(lines, to - 1) + 1);
                    matched = true;
                }
            }

            if (!matched) {
                this.warn('[KbqCodeBlock] Line mark does not mark any line of the file.', mark, file);
            }
        }

        if (!ranges.length) return marked;

        for (const [first, last] of this.mergeRanges(ranges)) {
            for (let line = first; line <= last; line++) marked.add(line - 1);
        }

        return marked;
    }

    private findMarkedText(
        file: KbqCodeBlockFile,
        markedText: KbqCodeBlockTextMark[],
        lines: CodeBlockLines
    ): CodeBlockMarks['text'] {
        const marked: CodeBlockMarks['text'] = new Map();

        const ranges = markedText.flatMap((mark) => {
            const matches = this.findMatches(file.content, mark).filter(([from, to]) => from < to);

            if (!matches.length) {
                this.warn('[KbqCodeBlock] Text mark does not mark any text of the file.', mark, file);
            }

            return matches;
        });

        // A lookahead may capture the rest of the file on every row. Expand each covered span only once.
        for (const [from, to] of this.mergeRanges(ranges)) {
            for (let line = this.lineAt(lines, from); line < lines.length; line++) {
                const [lineStart, lineEnd] = lines[line]!;

                if (lineStart >= to) break;

                const columns: [number, number] = [
                    Math.max(from, lineStart) - lineStart,
                    Math.min(to, lineEnd) - lineStart
                ];

                if (columns[0] >= columns[1]) continue;

                const lineColumns = marked.get(line);

                if (lineColumns) {
                    lineColumns.push(columns);
                } else {
                    marked.set(line, [columns]);
                }
            }
        }

        return marked;
    }

    private mergeRanges(ranges: [number, number][]): [number, number][] {
        const merged: [number, number][] = [];

        for (const range of ranges.sort(([a], [b]) => a - b)) {
            const last = merged.at(-1);

            if (last && range[0] <= last[1]) {
                last[1] = Math.max(last[1], range[1]);
            } else {
                merged.push(range);
            }
        }

        return merged;
    }

    /**
     * Every match of a string or a regular expression in the content, from the offset where it starts to the one
     * where it ends. A regular expression with capturing groups matches what they capture.
     */
    private findMatches(content: string, pattern: string | RegExp): [from: number, to: number][] {
        if (!content) return [];

        if (typeof pattern === 'string') {
            const matches: [number, number][] = [];
            let from = pattern ? content.indexOf(pattern) : -1;

            while (from !== -1) {
                matches.push([from, from + pattern.length]);
                from = content.indexOf(pattern, from + 1);
            }

            return matches;
        }

        // A copy that finds every match and the indices of its groups, whatever the flags of the original.
        const regExp = new RegExp(pattern.source, `${pattern.flags.replace(/[dg]/g, '')}dg`);

        return Array.from(content.matchAll(regExp), ({ indices }) => indices!).flatMap(([match, ...groups]) =>
            groups.length ? groups.filter(Boolean) : [match!]
        );
    }

    /** The fallback language, or plain text, which the loader registers on every instance, if it is unknown too. */
    private fallbackLanguage(hljs: HLJSApi): string {
        if (hljs.getLanguage(this.fallbackFileLanguage)) return this.fallbackFileLanguage;

        this.warn(
            `[KbqCodeBlock] Unknown fallback language: "${this.fallbackFileLanguage}". Fall back to "${PLAIN_TEXT_LANGUAGE}".`
        );

        return PLAIN_TEXT_LANGUAGE;
    }

    private warn(...messages: unknown[]): void {
        if (!isDevMode()) return;

        // eslint-disable-next-line no-console
        console.warn(...messages);
    }
}
