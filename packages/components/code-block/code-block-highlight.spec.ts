import {
    ApplicationRef,
    ChangeDetectionStrategy,
    Component,
    PLATFORM_ID,
    type Provider,
    signal,
    type Type
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { HLJSApi } from 'highlight.js';
import { firstValueFrom } from 'rxjs';
import {
    kbqCodeBlockFallbackFileLanguageProvider,
    KbqCodeBlockHighlight,
    type KbqCodeBlockHighlightJsConfig,
    kbqCodeBlockHighlightJsConfigProvider
} from './code-block-highlight';
import type { KbqCodeBlockFile, KbqCodeBlockLineSelection } from './types';

const buildMockCore = (): HLJSApi =>
    ({
        getLanguage: vi.fn().mockReturnValue({}),
        highlight: vi.fn().mockImplementation((content: string, { language }: { language: string }) => ({
            // Empty for empty content, as highlight.js has it.
            value: content && `<span class="hljs-keyword">${content}</span>`,
            language,
            illegal: false,
            relevance: 10
        })),
        registerLanguage: vi.fn()
    }) as unknown as HLJSApi;

const coreLoader = (core: HLJSApi) => vi.fn(() => Promise.resolve({ default: core }));

// A core load that settles only when the test says so.
const deferredCoreLoader = (core: HLJSApi) => {
    let settle!: () => void;
    const load = vi.fn(
        () => new Promise<{ default: HLJSApi }>((resolve) => (settle = () => resolve({ default: core })))
    );

    return { load, resolve: () => settle() };
};

const FILE: KbqCodeBlockFile = { content: 'one', language: 'typescript' };

const createComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({ imports: [component], providers });
    const fixture = TestBed.createComponent(component);

    fixture.autoDetectChanges();

    return fixture;
};

// A block that keeps the markup rendered on the server holds no pending task, so `whenStable()` alone does not wait for
// its load: a macrotask starts once every promise of the load has settled.
const settle = async (fixture: ComponentFixture<unknown>): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
};

const getCodeElements = (fixture: ComponentFixture<unknown>): HTMLElement[] =>
    fixture.debugElement.queryAll(By.directive(KbqCodeBlockHighlight)).map(({ nativeElement }) => nativeElement);

const getHighlight = (fixture: ComponentFixture<unknown>): KbqCodeBlockHighlight =>
    fixture.debugElement.query(By.directive(KbqCodeBlockHighlight)).injector.get(KbqCodeBlockHighlight);

const getLines = (code: HTMLElement): HTMLElement[] =>
    Array.from(code.querySelectorAll<HTMLElement>(':scope > .kbq-code-block__line'));

const getMarkedLines = (code: HTMLElement): boolean[] =>
    getLines(code).map((line) => line.classList.contains('kbq-code-block__line_marked'));

const getMarks = (code: HTMLElement): HTMLElement[] =>
    Array.from(code.querySelectorAll<HTMLElement>('mark.kbq-code-block__mark'));

@Component({
    imports: [KbqCodeBlockHighlight],
    template: `
        <code kbqCodeBlockHighlight [file]="file()"></code>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class SingleBlock {
    readonly file = signal(FILE);
}

@Component({
    imports: [KbqCodeBlockHighlight],
    template: `
        @for (file of files; track $index) {
            <code kbqCodeBlockHighlight [file]="file"></code>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ThreeBlocks {
    readonly files: KbqCodeBlockFile[] = [
        { content: 'one', language: 'typescript' },
        { content: 'two', language: 'css' },
        { content: 'three', language: 'xml' }
    ];
}

const scopedCore = buildMockCore();
const scopedConfig: KbqCodeBlockHighlightJsConfig = { core: coreLoader(scopedCore) };

@Component({
    selector: 'test-scoped-block',
    imports: [KbqCodeBlockHighlight],
    template: `
        <code kbqCodeBlockHighlight [file]="file"></code>
    `,
    providers: [kbqCodeBlockHighlightJsConfigProvider(scopedConfig)],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ScopedBlock {
    readonly file: KbqCodeBlockFile = { content: 'scoped', language: 'css' };
}

@Component({
    imports: [KbqCodeBlockHighlight, ScopedBlock],
    template: `
        <code kbqCodeBlockHighlight [file]="file"></code>
        <test-scoped-block />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class RootAndScopedBlocks {
    readonly file: KbqCodeBlockFile = { content: 'root', language: 'typescript' };
}

@Component({
    imports: [KbqCodeBlockHighlight],
    template: `
        <code kbqCodeBlockHighlight [file]="file()" [startFrom]="startFrom()" [singleLine]="singleLine()"></code>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class NumberedBlock {
    readonly file = signal<KbqCodeBlockFile>({ content: 'one\ntwo', language: 'typescript' });
    readonly startFrom = signal<unknown>(1);
    readonly singleLine = signal(false);
}

// Markup as the server leaves it, marked as highlighted, which is what the browser finds inside `<code>` on hydration.
@Component({
    imports: [KbqCodeBlockHighlight],
    template: `
        <code
            kbqCodeBlockHighlight
            data-highlighted-markup
            data-language="typescript"
            [file]="file()"
            [selection]="selection()"
        >
            <span class="server-markup kbq-code-block__line kbq-code-block__line_selected">one</span>
        </code>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ServerRenderedBlock {
    readonly selection = signal<KbqCodeBlockLineSelection | null>({ fileIndex: 0, start: 1, end: 1 });
    readonly file = signal(FILE);
}

@Component({
    imports: [KbqCodeBlockHighlight],
    template: `
        <code kbqCodeBlockHighlight [file]="file">
            <span class="foreign-markup">outdated</span>
        </code>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ForeignMarkupBlock {
    readonly file = FILE;
}

const TYPESCRIPT_FILE: KbqCodeBlockFile = { content: 'const value: number = 1;', language: 'typescript' };

@Component({
    selector: 'test-typescript-scope',
    imports: [KbqCodeBlockHighlight],
    template: `
        <code kbqCodeBlockHighlight [file]="file"></code>
    `,
    providers: [
        kbqCodeBlockHighlightJsConfigProvider({
            languages: { typescript: () => import('highlight.js/lib/languages/typescript') }
        })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TypescriptScope {
    readonly file = TYPESCRIPT_FILE;
}

// The scope loads highlight.js before the root block appears, which would find typescript on an instance they shared.
@Component({
    imports: [KbqCodeBlockHighlight, TypescriptScope],
    template: `
        <test-typescript-scope />
        @if (showRootBlock()) {
            <code kbqCodeBlockHighlight [file]="file"></code>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ScopeThenRootBlock {
    readonly showRootBlock = signal(false);
    readonly file = TYPESCRIPT_FILE;
}

describe(KbqCodeBlockHighlight.name, () => {
    it('should show the plain content until highlight.js has loaded', () => {
        const fixture = createComponent(SingleBlock, [
            kbqCodeBlockHighlightJsConfigProvider({ core: () => new Promise<{ default: HLJSApi }>(() => {}) })
        ]);
        const [code] = getCodeElements(fixture);

        expect(code.textContent).toBe('one');
        expect(code.children.length).toBe(0);
        expect(code.hasAttribute('data-highlighted-markup')).toBe(false);
        expect(getHighlight(fixture).pending()).toBe(true);
    });

    it('should load highlight.js once for every block on the page', async () => {
        const core = buildMockCore();
        const load = coreLoader(core);
        const fixture = createComponent(ThreeBlocks, [kbqCodeBlockHighlightJsConfigProvider({ core: load })]);

        await settle(fixture);

        expect(load).toHaveBeenCalledTimes(1);
        expect(core.highlight).toHaveBeenCalledTimes(3);
        expect(getCodeElements(fixture).map((code) => code.getAttribute('data-language'))).toEqual([
            'typescript',
            'css',
            'xml'
        ]);
    });

    it('should load the languages alongside highlight.js', async () => {
        const core = buildMockCore();
        const { load, resolve } = deferredCoreLoader(core);
        const typescript = vi.fn(() => import('highlight.js/lib/languages/typescript'));
        const fixture = createComponent(SingleBlock, [
            kbqCodeBlockHighlightJsConfigProvider({ core: load, languages: { typescript } })
        ]);

        expect(typescript).toHaveBeenCalledTimes(1);

        resolve();
        await settle(fixture);

        expect(core.registerLanguage).toHaveBeenCalledWith('typescript', expect.any(Function));
        expect(getCodeElements(fixture)[0].getAttribute('data-language')).toBe('typescript');
    });

    it('should apply a configuration provided by a component to the blocks inside it only', async () => {
        const rootCore = buildMockCore();
        const rootLoad = coreLoader(rootCore);
        const fixture = createComponent(RootAndScopedBlocks, [
            kbqCodeBlockHighlightJsConfigProvider({ core: rootLoad })
        ]);

        await settle(fixture);

        expect(rootLoad).toHaveBeenCalledTimes(1);
        expect(scopedConfig.core).toHaveBeenCalled();
        expect(rootCore.highlight).toHaveBeenCalledTimes(1);
        expect(rootCore.highlight).toHaveBeenCalledWith('root', { language: 'typescript' });
        expect(scopedCore.highlight).toHaveBeenCalledTimes(1);
        expect(scopedCore.highlight).toHaveBeenCalledWith('scoped', { language: 'css' });
    });

    it('should keep the plain content, clear pending and try again on the next file after a failed load', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            const core = buildMockCore();
            const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ default: core });
            const fixture = createComponent(SingleBlock, [kbqCodeBlockHighlightJsConfigProvider({ core: load })]);
            const [code] = getCodeElements(fixture);

            await settle(fixture);

            expect(getHighlight(fixture).pending()).toBe(false);
            expect(code.textContent).toBe('one');
            expect(warn).toHaveBeenCalledWith('[KbqCodeBlock] Failed to load highlight.js.', expect.any(Error));

            fixture.componentInstance.file.set({ content: 'two', language: 'css' });
            await settle(fixture);

            expect(load).toHaveBeenCalledTimes(2);
            expect(code.getAttribute('data-language')).toBe('css');
        } finally {
            warn.mockRestore();
        }
    });

    it('keeps plain source escaped and marks visible when the core fails to load', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: vi.fn().mockRejectedValue(new Error('offline')) })
            ]);
            const [code] = getCodeElements(fixture);
            const content = '<span>\n&amp;\n</span>';

            fixture.componentInstance.file.set({ content, markedLines: [2], markedText: ['&amp;'] });
            await settle(fixture);

            expect(code.textContent).toBe(content);
            expect(getMarkedLines(code)).toEqual([false, true, false]);
            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['&amp;']);
        } finally {
            warn.mockRestore();
        }
    });

    it('should highlight an empty file', async () => {
        const fixture = createComponent(SingleBlock, [
            kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
        ]);
        const [code] = getCodeElements(fixture);

        fixture.componentInstance.file.set({ content: '', language: 'typescript' });
        await settle(fixture);

        expect(code.textContent).toBe('');
        expect(code.getAttribute('data-language')).toBe('typescript');
        expect(getHighlight(fixture).pending()).toBe(false);
    });

    it('should keep the markup rendered on the server until highlight.js has loaded, then render it again', async () => {
        const core = buildMockCore();
        const { load, resolve } = deferredCoreLoader(core);
        const fixture = createComponent(ServerRenderedBlock, [kbqCodeBlockHighlightJsConfigProvider({ core: load })]);
        const [code] = getCodeElements(fixture);

        expect(load).toHaveBeenCalledTimes(1);
        expect(code.querySelector('.server-markup')).toBeInstanceOf(HTMLSpanElement);
        expect(code.getAttribute('data-language')).toBe('typescript');
        // Taken once: a file that arrives before highlight.js is not the one the markup was rendered for.
        expect(code.hasAttribute('data-highlighted-markup')).toBe(false);
        expect(getHighlight(fixture).pending()).toBe(true);

        resolve();
        await settle(fixture);

        expect(core.highlight).toHaveBeenCalledWith('one', { language: 'typescript' });
        expect(code.querySelector('.server-markup')).toBeNull();
        expect(code.querySelector('.hljs-keyword')?.textContent).toBe('one');
        expect(code.hasAttribute('data-highlighted-markup')).toBe(true);
        expect(getHighlight(fixture).pending()).toBe(false);
    });

    it('should replace markup it has not highlighted itself with the plain content', () => {
        const { load } = deferredCoreLoader(buildMockCore());
        const fixture = createComponent(ForeignMarkupBlock, [kbqCodeBlockHighlightJsConfigProvider({ core: load })]);
        const [code] = getCodeElements(fixture);

        expect(code.querySelector('.foreign-markup')).toBeNull();
        expect(code.textContent).toBe('one');
    });

    it('should show the plain content of a file that replaces the server markup before highlight.js has loaded', async () => {
        const core = buildMockCore();
        const { load, resolve } = deferredCoreLoader(core);
        const fixture = createComponent(ServerRenderedBlock, [kbqCodeBlockHighlightJsConfigProvider({ core: load })]);
        const [code] = getCodeElements(fixture);

        fixture.componentInstance.file.set({ content: 'two', language: 'css' });
        fixture.detectChanges();

        expect(code.textContent).toBe('two');
        expect(code.hasAttribute('data-language')).toBe(false);

        resolve();
        await settle(fixture);

        expect(core.highlight).toHaveBeenCalledTimes(1);
        expect(core.highlight).toHaveBeenCalledWith('two', { language: 'css' });
        expect(code.getAttribute('data-language')).toBe('css');
    });

    it('should hold server rendering until the code is highlighted', async () => {
        const core = buildMockCore();
        const { load, resolve } = deferredCoreLoader(core);
        const fixture = createComponent(SingleBlock, [
            { provide: PLATFORM_ID, useValue: 'server' },
            kbqCodeBlockHighlightJsConfigProvider({ core: load })
        ]);

        expect(await firstValueFrom(TestBed.inject(ApplicationRef).isStable)).toBe(false);

        resolve();
        await fixture.whenStable();

        expect(core.highlight).toHaveBeenCalledWith('one', { language: 'typescript' });
    });

    // Angular replays what a reader did before hydration only once the application is stable.
    it('should leave the application stable while a block keeps the markup rendered on the server', async () => {
        const { load } = deferredCoreLoader(buildMockCore());
        const fixture = createComponent(ServerRenderedBlock, [kbqCodeBlockHighlightJsConfigProvider({ core: load })]);

        await fixture.whenStable();

        expect(await firstValueFrom(TestBed.inject(ApplicationRef).isStable)).toBe(true);
        expect(getHighlight(fixture).pending()).toBe(true);
    });

    it('clears a server selection while loading and keeps it cleared if the load fails', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            let fail!: (reason: Error) => void;
            const fixture = createComponent(ServerRenderedBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () => new Promise<never>((_resolve, reject) => (fail = reject))
                })
            ]);
            const [code] = getCodeElements(fixture);
            const [row] = getLines(code);

            expect(row.classList).toContain('kbq-code-block__line_selected');
            fixture.componentInstance.selection.set(null);
            fixture.detectChanges();
            expect(getHighlight(fixture).pending()).toBe(true);
            expect(row.classList).not.toContain('kbq-code-block__line_selected');
            fail(new Error('offline'));
            await settle(fixture);

            expect(getHighlight(fixture).pending()).toBe(false);
            expect(getLines(code)[0]).toBe(row);
            expect(row.classList).not.toContain('kbq-code-block__line_selected');
        } finally {
            warn.mockRestore();
        }
    });

    it('should keep the markup rendered on the server when highlight.js fails to load', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            const load = vi.fn().mockRejectedValue(new Error('offline'));
            const fixture = createComponent(ServerRenderedBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: load })
            ]);
            const [code] = getCodeElements(fixture);

            await settle(fixture);

            expect(code.querySelector('.server-markup')).toBeInstanceOf(HTMLSpanElement);
            expect(getHighlight(fixture).pending()).toBe(false);
            expect(warn).toHaveBeenCalledWith('[KbqCodeBlock] Failed to load highlight.js.', expect.any(Error));
        } finally {
            warn.mockRestore();
        }
    });

    describe('lines', () => {
        it('should wrap every line, opening the spans a line break crosses again on the next line', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({ content: 'one\n\ntwo', language: 'typescript' });
            await settle(fixture);

            const lines = getLines(code);

            expect(lines.map((line) => line.textContent)).toEqual(['one\n', '\n', 'two']);
            expect(lines.map((line) => line.querySelector('.hljs-keyword')?.textContent)).toEqual(['one', '', 'two']);
        });

        it('should keep the text of the file, with no line after a line break at its end', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    languages: { typescript: () => import('highlight.js/lib/languages/typescript') }
                })
            ]);
            const [code] = getCodeElements(fixture);
            const content = '/**\n * A comment\n */\nconst template = `\n\t<b>${value}</b>\n`;\n';

            fixture.componentInstance.file.set({ content, language: 'typescript' });
            fixture.detectChanges();
            await settle(fixture);

            const lines = getLines(code);

            expect(code.textContent).toBe(content);
            expect(lines).toHaveLength(6);
            expect(lines[1].querySelector('.hljs-comment')?.textContent).toBe(' * A comment');
            expect(lines[4].querySelector('.hljs-string')?.textContent).toBe('\t<b>${value}</b>');
        });

        it('should keep a tag other than a span that a plugin of highlight.js adds', async () => {
            const core = buildMockCore();

            core.highlight = vi.fn().mockReturnValue({
                value: '<a href="#one">one</a>\ntwo',
                language: 'typescript',
                illegal: false,
                relevance: 10
            });

            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(core) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({ content: 'one\ntwo', language: 'typescript' });
            await settle(fixture);

            expect(getLines(code).map((line) => line.textContent)).toEqual(['one\n', 'two']);
            expect(code.querySelector('a')?.textContent).toBe('one');
        });

        it('should break lines at every kind of line break', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({ content: 'one\r\ntwo\rthree', language: 'typescript' });
            await settle(fixture);

            expect(getLines(code).map((line) => line.textContent)).toEqual(['one\n', 'two\n', 'three']);
        });

        it('should number the lines of a file of several lines, from the first number', async () => {
            const fixture = createComponent(NumberedBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            await settle(fixture);

            expect(code.classList).toContain('kbq-code-block__code_line-numbers');
            expect(code.style.getPropertyValue('--kbq-code-block-line-numbers-start')).toBe('0');
            expect(code.style.getPropertyValue('--kbq-code-block-line-numbers-digits')).toBe('1');

            // Its lines run from 99 to 100.
            fixture.componentInstance.startFrom.set(99);
            fixture.detectChanges();

            expect(code.style.getPropertyValue('--kbq-code-block-line-numbers-start')).toBe('98');
            expect(code.style.getPropertyValue('--kbq-code-block-line-numbers-digits')).toBe('3');

            // Not a number: from the first line again.
            fixture.componentInstance.startFrom.set('first');
            fixture.detectChanges();

            expect(code.style.getPropertyValue('--kbq-code-block-line-numbers-start')).toBe('0');
            expect(code.style.getPropertyValue('--kbq-code-block-line-numbers-digits')).toBe('1');
        });

        it('should number a file of one line only when told to', async () => {
            const fixture = createComponent(NumberedBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({ content: 'one\n', language: 'typescript' });
            await settle(fixture);

            expect(code.classList).not.toContain('kbq-code-block__code_line-numbers');

            fixture.componentInstance.singleLine.set(true);
            fixture.detectChanges();

            expect(code.classList).toContain('kbq-code-block__code_line-numbers');
        });
    });

    describe('marks', () => {
        const CONTENT = 'one\ntwo\nthree\nfour\nfive';

        it('should mark lines by number and by range, counted from 1', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({ content: CONTENT, language: 'typescript', markedLines: [1, [3, 4]] });
            await settle(fixture);

            expect(getMarkedLines(code)).toEqual([true, false, true, true, false]);
            expect(getMarks(code)).toHaveLength(0);
        });

        it.each(['\n', '\r', '\r\n'])('marks only visible empty lines before a trailing %j', async (eol) => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({
                content: ['one', '', 'three', ''].join(eol),
                markedLines: [/^$/m]
            });
            await settle(fixture);
            expect(getMarkedLines(code)).toEqual([false, true, false]);
        });

        it('should mark every line that a match of the text reaches', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({
                content: CONTENT,
                language: 'typescript',
                markedLines: ['five', /two\nthree/]
            });
            await settle(fixture);

            expect(getMarkedLines(code)).toEqual([false, true, true, false, true]);
        });

        it('should mark every match of the text, and only what the groups of a regular expression capture', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({
                content: 'one two one three',
                language: 'typescript',
                markedText: ['one', /two one (thr)ee/]
            });
            await settle(fixture);

            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['one', 'one', 'thr']);
            expect(code.textContent).toBe('one two one three');
            expect(getMarkedLines(code)).toEqual([false]);
        });

        it('marks overlapping occurrences of the same literal in text and across lines', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({
                content: 'ababa!\nx\nx\nx',
                markedText: ['aba'],
                markedLines: ['x\nx']
            });
            await settle(fixture);

            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['ababa']);
            expect(getMarkedLines(code)).toEqual([false, true, true, true]);
        });

        it('merges overlapping multiline captures before mapping them to individual rows', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);
            const content = 'x\n'.repeat(250);
            const suffixes = /^(?=([\s\S]+))/m;

            fixture.componentInstance.file.set({ content, markedLines: [suffixes] });
            await settle(fixture);
            expect(getMarkedLines(code)).toEqual(Array(250).fill(true));

            const lineAt = vi.spyOn(getHighlight(fixture) as never, 'lineAt');

            fixture.componentInstance.file.set({ content, markedText: [suffixes] });
            await settle(fixture);

            // All suffixes cover a single span. Mapping each suffix separately visits 31,375 rows.
            expect(lineAt).toHaveBeenCalledTimes(1);
            expect(getMarks(code)).toHaveLength(250);
            expect(code.textContent).toBe(content);
        });

        it('combines overlapping and out-of-order matches across tokens and resets on the next row', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({
                content: 'abc def ghi jkl\n' + 'x'.repeat(10000),
                markedText: ['jkl', 'def ghi', 'f g', 'abc d', 'x']
            });
            await settle(fixture);

            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['abc def ghi', 'jkl', 'x'.repeat(10000)]);
        });

        it('should leave the rows alone for a copy of the same file', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);
            const file = { content: CONTENT };

            fixture.componentInstance.file.set(file);
            await settle(fixture);
            const rows = getLines(code);
            const remove = vi.spyOn(rows[1].classList, 'remove');

            fixture.componentInstance.file.set({ ...file });
            await settle(fixture);
            const current = getLines(code);

            expect(current).toHaveLength(rows.length);
            rows.forEach((row, index) => expect(current[index]).toBe(row));
            expect(remove).not.toHaveBeenCalled();
        });

        it('should mark text across spans and lines piece by piece', async () => {
            const core = buildMockCore();

            core.highlight = vi.fn().mockReturnValue({
                value: '<span class="hljs-keyword">one</span> two\nthree',
                language: 'typescript',
                illegal: false,
                relevance: 10
            });

            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(core) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({
                content: 'one two\nthree',
                language: 'typescript',
                markedText: [/e two\nth/]
            });
            await settle(fixture);

            const marks = getMarks(code);

            expect(marks.map((mark) => mark.textContent)).toEqual(['e', ' two', 'th']);
            expect(marks.map((mark) => mark.childElementCount)).toEqual([0, 0, 0]);
            expect(marks[0].parentElement?.classList).toContain('hljs-keyword');
            expect(getLines(code).map((line) => line.textContent)).toEqual(['one two\n', 'three']);
        });

        it('should count the characters of the file, not those of the escaped markup', async () => {
            const fixture = createComponent(SingleBlock, [kbqCodeBlockHighlightJsConfigProvider({})]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({ content: `a < "b" && 'c'`, markedText: ["'c'"] });
            fixture.detectChanges();
            await settle(fixture);

            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(["'c'"]);
        });

        it.each([/^./, /^.(.)/])('marks the entire emoji when %s matches one surrogate', async (pattern) => {
            const fixture = createComponent(SingleBlock, [kbqCodeBlockHighlightJsConfigProvider({})]);
            const [code] = getCodeElements(fixture);
            const content = '😀 & test';

            fixture.componentInstance.file.set({ content, markedText: [pattern, 'test'] });
            fixture.detectChanges();
            await settle(fixture);

            expect(code.textContent).toBe(content);
            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['😀', 'test']);
        });

        it('should find the lines of a file with every kind of line break', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({
                content: 'one\r\ntwo\rthree\nfour',
                language: 'typescript',
                markedLines: ['three'],
                markedText: ['four']
            });
            await settle(fixture);

            expect(getMarkedLines(code)).toEqual([false, false, true, false]);
            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['four']);
            expect(getMarks(code)[0].closest('.kbq-code-block__line')).toBe(getLines(code)[3]);
        });

        it('should keep the flags of a regular expression and leave the regular expression itself alone', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);
            const regExp = /^O\w+/gim;

            regExp.lastIndex = 5;
            fixture.componentInstance.file.set({
                content: 'one\ntwo\nonce',
                language: 'typescript',
                markedText: [regExp]
            });
            await settle(fixture);

            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['one', 'once']);
            expect(regExp.lastIndex).toBe(5);
        });

        it('should take a mark field set to null, as JSON has it, for no marks', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);
            const file = JSON.parse(`{ "content": "one\\ntwo", "markedLines": null, "markedText": ["two"] }`);

            fixture.componentInstance.file.set(file);
            await settle(fixture);

            expect(getMarkedLines(code)).toEqual([false, false]);
            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['two']);
        });

        it('warns about line marks in an empty file, including zero-width matches', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const file: KbqCodeBlockFile = { content: '', markedLines: [1, /^/] };
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                fixture.componentInstance.file.set(file);
                await settle(fixture);
                expect(getLines(getCodeElements(fixture)[0])).toHaveLength(0);
                expect(warn.mock.calls.map(([, mark]) => mark)).toEqual([1, /^/]);
            } finally {
                warn.mockRestore();
            }
        });

        it('should warn about the marks that mark nothing', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                const fixture = createComponent(SingleBlock, [
                    kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
                ]);
                const [code] = getCodeElements(fixture);
                const file: KbqCodeBlockFile = {
                    content: 'one\ntwo\n',
                    language: 'typescript',
                    markedLines: [2, 3, [0, 0], 'four'],
                    markedText: ['two', '', /four/]
                };

                fixture.componentInstance.file.set(file);
                await settle(fixture);

                expect(getMarkedLines(code)).toEqual([false, true]);
                expect(warn.mock.calls).toEqual([
                    ['[KbqCodeBlock] Line mark does not mark any line of the file.', 3, file],
                    ['[KbqCodeBlock] Line mark does not mark any line of the file.', [0, 0], file],
                    ['[KbqCodeBlock] Line mark does not mark any line of the file.', 'four', file],
                    ['[KbqCodeBlock] Text mark does not mark any text of the file.', '', file],
                    ['[KbqCodeBlock] Text mark does not mark any text of the file.', /four/, file]
                ]);
            } finally {
                warn.mockRestore();
            }
        });

        it('exposes author marks on the rows without changing the source text', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);
            const file = { content: CONTENT, markedLines: [2] };

            fixture.componentInstance.file.set(file);
            await settle(fixture);
            const rows = getLines(code);

            expect(rows[1].getAttribute('role')).toBe('mark');
            fixture.componentInstance.file.set({ ...file, markedLines: [3] });
            await settle(fixture);
            expect(rows[1].hasAttribute('role')).toBe(false);
            expect(rows[2].getAttribute('role')).toBe('mark');
            expect(code.textContent).toBe(CONTENT);
            await expect(code).toHaveNoViolations();
        });

        it('skips indexing unchanged marks and notices a range edited before copying the file', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(buildMockCore()) })
            ]);
            const [code] = getCodeElements(fixture);
            const range: [number, number] = [2, 3];
            const file = { content: CONTENT, markedLines: [1, range, /five/] };

            fixture.componentInstance.file.set(file);
            await settle(fixture);
            const indexLines = vi.spyOn(getHighlight(fixture) as never, 'indexLines');

            fixture.componentInstance.file.set({ ...file, markedLines: [1, [2, 3], /five/] });
            await settle(fixture);
            expect(indexLines).not.toHaveBeenCalled();

            range[1] = 4;
            fixture.componentInstance.file.set({ ...file });
            await settle(fixture);
            expect(getMarkedLines(code)).toEqual([true, true, true, true, true]);

            fixture.componentInstance.file.set({ ...file });
            await settle(fixture);
            expect(indexLines).toHaveBeenCalledTimes(1);
        });

        it('should mark other lines of the same markup when only the marked lines change', async () => {
            const core = buildMockCore();
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(core) })
            ]);
            const [code] = getCodeElements(fixture);
            const file: KbqCodeBlockFile = {
                content: CONTENT,
                language: 'typescript',
                markedLines: [1],
                markedText: [/t(wo)/]
            };

            fixture.componentInstance.file.set(file);
            await settle(fixture);

            const [firstLine] = getLines(code);

            vi.mocked(core.highlight).mockClear();
            // A copy of the text marks, as a parent that builds its files anew passes them.
            fixture.componentInstance.file.set({ ...file, markedLines: [[3, 4]], markedText: [/t(wo)/] });
            await settle(fixture);

            expect(getMarkedLines(code)).toEqual([false, false, true, true, false]);
            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['wo']);
            expect(getLines(code)[0]).toBe(firstLine);
            expect(core.highlight).not.toHaveBeenCalled();
        });

        it('compares a new file with the content and text marks that were rendered', async () => {
            const fixture = createComponent(SingleBlock, [kbqCodeBlockHighlightJsConfigProvider({})]);
            const [code] = getCodeElements(fixture);
            const file = { content: 'one two', markedText: ['one'] };

            fixture.componentInstance.file.set(file);
            fixture.detectChanges();
            await settle(fixture);
            file.content = 'one three';
            fixture.componentInstance.file.set({ ...file });
            await settle(fixture);
            expect(code.textContent).toBe('one three');

            file.markedText[0] = 'three';
            fixture.componentInstance.file.set({ ...file });
            await settle(fixture);
            expect(getMarks(code).map((mark) => mark.textContent)).toEqual(['three']);
        });

        it('should highlight the file anew when its text marks change', async () => {
            const core = buildMockCore();
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({ core: coreLoader(core) })
            ]);
            const file: KbqCodeBlockFile = { content: CONTENT, language: 'typescript', markedText: [/two/] };

            fixture.componentInstance.file.set(file);
            await settle(fixture);

            vi.mocked(core.highlight).mockClear();
            fixture.componentInstance.file.set({ ...file, markedText: [/two/i] });
            await settle(fixture);

            expect(core.highlight).toHaveBeenCalledTimes(1);
        });
    });

    // The mocks above know every language; the core knows none, and throws on a language it has not registered.
    describe('with the highlight.js core', () => {
        it('should load the core, without languages, when nothing is configured', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                const fixture = createComponent(SingleBlock);
                const [code] = getCodeElements(fixture);

                await settle(fixture);

                expect(warn).toHaveBeenCalledWith(
                    '[KbqCodeBlock] Unknown file language: "typescript". Fall back to "plaintext".',
                    FILE
                );
                expect(code.getAttribute('data-language')).toBe('plaintext');
                expect(code.textContent).toBe('one');
            } finally {
                warn.mockRestore();
            }
        });

        it('should highlight a file without a language as plain text', async () => {
            const fixture = createComponent(SingleBlock);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({ content: '<b>plain</b>' });
            fixture.detectChanges();
            await settle(fixture);

            expect(code.getAttribute('data-language')).toBe('plaintext');
            expect(code.textContent).toBe('<b>plain</b>');
            expect(getHighlight(fixture).pending()).toBe(false);
        });

        it.each(['plaintext', 'text', 'txt'])(
            'should not warn that plain text named "%s" does not match its language',
            async (language) => {
                const fixture = createComponent(SingleBlock);
                const [code] = getCodeElements(fixture);

                fixture.componentInstance.file.set({ content: 'plain words', language });
                fixture.detectChanges();
                await settle(fixture);

                expect(code.getAttribute('data-language')).toBe(language);
                expect(code.textContent).toBe('plain words');
            }
        );

        it('should not warn that an empty file does not match its language', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    languages: { typescript: () => import('highlight.js/lib/languages/typescript') }
                })
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({ content: '', language: 'typescript' });
            fixture.detectChanges();
            await settle(fixture);

            expect(code.getAttribute('data-language')).toBe('typescript');
        });

        it('should warn that a file does not match its language', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                const fixture = createComponent(SingleBlock, [
                    kbqCodeBlockHighlightJsConfigProvider({
                        languages: { typescript: () => import('highlight.js/lib/languages/typescript') }
                    })
                ]);
                const file: KbqCodeBlockFile = { content: 'plain words', language: 'typescript' };

                fixture.componentInstance.file.set(file);
                fixture.detectChanges();
                await settle(fixture);

                expect(warn).toHaveBeenCalledWith(
                    '[KbqCodeBlock] File content does not match the specified programming language.',
                    file
                );
            } finally {
                warn.mockRestore();
            }
        });

        it('should fall back to plain text when a highlighted block gets a language the core has not registered', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                const fixture = createComponent(SingleBlock, [
                    kbqCodeBlockHighlightJsConfigProvider({
                        languages: { typescript: () => import('highlight.js/lib/languages/typescript') }
                    })
                ]);
                const [code] = getCodeElements(fixture);

                fixture.componentInstance.file.set({ content: 'const value: number = 1;', language: 'typescript' });
                fixture.detectChanges();
                await settle(fixture);

                expect(code.getAttribute('data-language')).toBe('typescript');
                expect(warn).not.toHaveBeenCalled();

                // highlight.js has loaded by now, so this file is highlighted at once, inside change detection.
                const yamlFile: KbqCodeBlockFile = { content: 'key: value', language: 'yaml' };

                fixture.componentInstance.file.set(yamlFile);
                await settle(fixture);

                expect(warn).toHaveBeenCalledWith(
                    '[KbqCodeBlock] Unknown file language: "yaml". Fall back to "plaintext".',
                    yamlFile
                );
                expect(code.getAttribute('data-language')).toBe('plaintext');
                expect(code.textContent).toBe('key: value');
                expect(getHighlight(fixture).pending()).toBe(false);
            } finally {
                warn.mockRestore();
            }
        });

        it('should fall back to the fallback language when it is registered', async () => {
            const fixture = createComponent(SingleBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    languages: { javascript: () => import('highlight.js/lib/languages/javascript') }
                }),
                kbqCodeBlockFallbackFileLanguageProvider('javascript')
            ]);
            const [code] = getCodeElements(fixture);

            fixture.componentInstance.file.set({ content: 'const value = 1;' });
            fixture.detectChanges();
            await settle(fixture);

            expect(code.getAttribute('data-language')).toBe('javascript');
        });

        it('should fall back to plain text when the fallback language is not registered either', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                const fixture = createComponent(SingleBlock, [kbqCodeBlockFallbackFileLanguageProvider('markdown')]);
                const [code] = getCodeElements(fixture);

                fixture.componentInstance.file.set({ content: '# Title' });
                fixture.detectChanges();
                await settle(fixture);

                expect(warn).toHaveBeenCalledWith(
                    '[KbqCodeBlock] Unknown fallback language: "markdown". Fall back to "plaintext".'
                );
                expect(code.getAttribute('data-language')).toBe('plaintext');
                expect(code.textContent).toBe('# Title');
            } finally {
                warn.mockRestore();
            }
        });

        it('should not share the languages of a configuration with the default one', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                const fixture = createComponent(ScopeThenRootBlock);

                await settle(fixture);
                fixture.componentInstance.showRootBlock.set(true);
                fixture.detectChanges();
                await settle(fixture);

                const [scoped, root] = getCodeElements(fixture);

                expect(scoped.getAttribute('data-language')).toBe('typescript');
                expect(root.getAttribute('data-language')).toBe('plaintext');
                expect(warn).toHaveBeenCalledWith(
                    '[KbqCodeBlock] Unknown file language: "typescript". Fall back to "plaintext".',
                    TYPESCRIPT_FILE
                );
            } finally {
                warn.mockRestore();
            }
        });
    });
});
