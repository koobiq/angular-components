import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Clipboard } from '@angular/cdk/clipboard';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import { Platform } from '@angular/cdk/platform';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    type DebugElement,
    type Provider,
    type Type
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { HLJSApi } from 'highlight.js';
import { type Observable, Subject } from 'rxjs';
import type { Mock } from 'vitest';
import {
    enUSLocaleData,
    KBQ_DEFAULT_LOCALE_DATA_FACTORY,
    type KbqCodeBlockLocaleConfiguration,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqTabNavBar } from '@koobiq/components/tabs';
import {
    KBQ_CODE_BLOCK_FALLBACK_FILE_NAME,
    KBQ_CODE_BLOCK_LOCALE_CONFIGURATION,
    KbqCodeBlock,
    kbqCodeBlockDefaultOptionsProvider,
    kbqCodeBlockLocaleConfigurationProvider
} from './code-block';
import { KbqCodeBlockModule } from './code-block.module';
import {
    KBQ_CODE_BLOCK_FALLBACK_FILE_LANGUAGE,
    KbqCodeBlockHighlight,
    kbqCodeBlockHighlightJsConfigProvider
} from './code-block-highlight';
import type { KbqCodeBlockFile, KbqCodeBlockLineSelection } from './types';

const HOVER_DEBOUNCE_TIME = 100;

class MockSharedResizeObserver {
    private readonly subject = new Subject<ResizeObserverEntry[]>();

    observe(_element: Element): Observable<ResizeObserverEntry[]> {
        return this.subject.asObservable();
    }

    triggerResize(): void {
        this.subject.next([]);
    }
}

// The languages of the files below: the default core has none.
const HIGHLIGHT_JS_LANGUAGES = kbqCodeBlockHighlightJsConfigProvider({
    languages: {
        html: () => import('highlight.js/lib/languages/xml'),
        typescript: () => import('highlight.js/lib/languages/typescript'),
        css: () => import('highlight.js/lib/languages/css')
    }
});

const createComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({ imports: [component], providers: [HIGHLIGHT_JS_LANGUAGES, ...providers] });
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

// By.directive would find the tab nav bar's viewport first; the code content is the one these want.
const getScrollbarViewport = (fixture: ComponentFixture<unknown>): KbqScrollbarViewport =>
    fixture.debugElement.query(By.css('.kbq-code-block__main')).injector.get(KbqScrollbarViewport);

const geCodeBlockDebugElement = (debugElement: DebugElement): DebugElement => {
    return debugElement.query(By.directive(KbqCodeBlock));
};

const geCodeBlockHighlightDebugElement = (debugElement: DebugElement): DebugElement => {
    return debugElement.query(By.directive(KbqCodeBlockHighlight));
};

const getTabNavBarDebugElement = (debugElement: DebugElement): DebugElement => {
    return debugElement.query(By.directive(KbqTabNavBar));
};

const getTabLinkElements = (debugElement: DebugElement): HTMLAnchorElement[] => {
    return debugElement.nativeElement.querySelectorAll('.kbq-tab-link');
};

const getToggleSoftWrapButtonElement = (debugElement: DebugElement): HTMLButtonElement => {
    return debugElement.nativeElement.querySelector('.kbq-code-block__actionbar__soft-wrap-button');
};

const getDownloadButtonElement = (debugElement: DebugElement): HTMLButtonElement => {
    return debugElement.nativeElement.querySelector('.kbq-code-block__actionbar__download-button');
};

const getCopyButtonElement = (debugElement: DebugElement): HTMLButtonElement => {
    return debugElement.nativeElement.querySelector('.kbq-code-block__actionbar__copy-button');
};

const getLinkButtonElement = (debugElement: DebugElement): HTMLButtonElement => {
    return debugElement.nativeElement.querySelector('.kbq-code-block__actionbar__link-button');
};

const getViewAllButtonElement = (debugElement: DebugElement): HTMLButtonElement => {
    return debugElement.nativeElement.querySelector('.kbq-code-block__view-all__button');
};

const getCodeElement = (debugElement: DebugElement): HTMLElement => {
    return debugElement.nativeElement.querySelector('.kbq-code-block__code');
};

const mockPreHeight = (debugElement: DebugElement, height: number): void => {
    const pre: HTMLElement = debugElement.nativeElement.querySelector('.kbq-code-block__pre');

    Object.defineProperty(pre, 'offsetHeight', { get: () => height, configurable: true });
};

// jsdom applies no stylesheet, so the padding the component reads from the computed style is set inline.
const mockCodePaddingBottom = (debugElement: DebugElement, padding: number): void => {
    getCodeElement(debugElement).style.paddingBottom = `${padding}px`;
};

const mockHorizontalScroll = (content: HTMLElement): void => {
    Object.defineProperties(content, { scrollWidth: { value: 200 }, clientWidth: { value: 100 } });
};

@Component({
    imports: [KbqCodeBlockModule],
    template: `
        <kbq-code-block [files]="files" />
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class PlainCodeBlock {
    files: KbqCodeBlockFile[] = [{ language: 'html', filename: 'index.html', content: '<div>koobiq</div>' }];
}

@Component({
    imports: [KbqCodeBlockModule],
    template: `
        <kbq-code-block softWrap canDownload [files]="files" />
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class ValuelessAttributesCodeBlock {
    files: KbqCodeBlockFile[] = [{ content: 'koobiq', filename: 'index.html' }];
}

@Component({
    imports: [KbqCodeBlockModule],
    template: `
        <kbq-code-block [files]="files" (hideTabsChange)="emissions.push($event)" />
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class HideTabsCodeBlock {
    files: KbqCodeBlockFile[] = [{ content: 'one' }];
    readonly emissions: boolean[] = [];
}

@Component({
    imports: [KbqCodeBlockModule],
    template: `
        <kbq-code-block [files]="files" [(activeFileIndex)]="index" />
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class TwoWayCodeBlock {
    files: KbqCodeBlockFile[] = [
        { language: 'html', filename: 'a.html', content: '<div>a</div>' },
        { language: 'html', filename: 'b.html', content: '<div>b</div>' },
        { language: 'html', filename: 'c.html', content: '<div>c</div>' }
    ];
    index = 2;
}

@Component({
    imports: [KbqCodeBlockModule],
    template: `
        <kbq-code-block
            [files]="files"
            [filled]="filled"
            [lineNumbers]="lineNumbers"
            [canToggleSoftWrap]="canToggleSoftWrap"
            [canDownload]="canDownload"
            [noBorder]="noBorder"
            [hideTabs]="hideTabs"
            [alwaysShowActionbar]="alwaysShowActionbar"
            [canCopy]="canCopy"
            [maxHeight]="maxHeight"
            [(activeFileIndex)]="activeFileIndex"
            [(softWrap)]="softWrap"
        />
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class BaseCodeBlock {
    files: KbqCodeBlockFile[] = [
        {
            language: 'html',
            filename: 'index.html',
            content: `<!DOCTYPE html>\n<html lang="en">\n\t<head>\n\t\t<title>Koobiq</title>\n\t\t<meta charset="UTF-8" />\n\t\t<base href="/">\n\t</head>\n\t<body>\n\t\t<app-root>Loading...</app-root>\n\t</body>\n</html>`
        },
        {
            language: 'typescript',
            filename: 'main.ts',
            content: `import { ChangeDetectionStrategy, Component } from '@angular/core';\nimport { bootstrapApplication } from '@angular/platform-browser';\n\n@Component({\n\tstandalone: true,\n\timports: [],\n\tselector: 'app-root',\n\ttemplate: \`<a target="_blank" href="https://koobiq.io/">Koobiq</a>\`,\n\tchangeDetection: ChangeDetectionStrategy.OnPush\n})\nexport class App {}\n\nbootstrapApplication(App).catch((error) => console.error(error));`
        },
        {
            language: 'css',
            filename: 'main.css',
            content: `body {\n\tfont-family: Inter, Arial, sans-serif;\n\tmargin: 0;\n}\n\na {\n\tcolor: var(--kbq-link-text);\n}`
        }
    ];
    lineNumbers: boolean = false;
    filled: boolean = false;
    canToggleSoftWrap: boolean = false;
    canDownload: boolean = false;
    canCopy: boolean = false;
    activeFileIndex: number = 0;
    noBorder: boolean = false;
    hideTabs: boolean = false;
    alwaysShowActionbar: boolean = false;
    softWrap: boolean = false;
    maxHeight: number | undefined = undefined;
}

@Component({
    imports: [KbqCodeBlockModule],
    template: `
        <kbq-code-block hideTabs [files]="files" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class CodeBlockWithDefaultOptions {
    readonly files: KbqCodeBlockFile[] = [{ language: 'typescript', filename: 'main.ts', content: 'const value = 1;' }];
}

@Component({
    imports: [KbqCodeBlockModule],
    template: `
        <kbq-code-block [files]="files">
            <ng-template kbqCodeBlockTabLinkContent>
                {{ customFileName }}
            </ng-template>
        </kbq-code-block>
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
export class TestCodeBlockWithTemplateTabLink {
    customFileName = 'TEST';
    files: KbqCodeBlockFile[] = [
        {
            language: 'html',
            filename: 'index.html',
            content: `<!DOCTYPE html>\n<html lang="en">\n\t<head>\n\t\t<title>Koobiq</title>\n\t\t<meta charset="UTF-8" />\n\t\t<base href="/">\n\t</head>\n\t<body>\n\t\t<app-root>Loading...</app-root>\n\t</body>\n</html>`
        }
    ];
}

@Component({
    imports: [KbqCodeBlockModule],
    template: `
        <kbq-code-block
            [canSelectLines]="canSelectLines"
            [lineNumbers]="lineNumbers"
            [files]="files"
            [lineLink]="lineLink"
            [(activeFileIndex)]="activeFileIndex"
            [(selectedLines)]="selectedLines"
        />
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class LineSelectionCodeBlock {
    selectedLines: KbqCodeBlockLineSelection | null = null;
    lineLink?: (selection: KbqCodeBlockLineSelection) => string;
    canSelectLines = true;
    lineNumbers = true;
    activeFileIndex = 0;
    files: KbqCodeBlockFile[] = [
        {
            language: 'typescript',
            filename: 'a.ts',
            content: 'const a = 1;\nconst b = 2;\nconst c = 3;\nconst d = 4;',
            markedLines: [[2, 3]],
            markedText: ['b']
        },
        { language: 'typescript', filename: 'b.ts', content: 'const e = 5;\nconst f = 6;' }
    ];
}

// jsdom lays nothing out: the text of a line is given a start 40px from the start of the line, after the numbers.
const LINE_START = 100;
const NUMBER_X = LINE_START + 30;
const TEXT_X = LINE_START + 50;

const layOutLines = (code: HTMLElement, direction: 'ltr' | 'rtl' = 'ltr'): void => {
    for (const line of Array.from(code.children) as HTMLElement[]) {
        line.style.direction = direction;
        line.style[direction === 'ltr' ? 'paddingLeft' : 'paddingRight'] = '40px';
        line.getBoundingClientRect = () =>
            line.isConnected ? DOMRect.fromRect({ x: LINE_START, width: 200 }) : new DOMRect();
    }
};

const pressLine = (code: HTMLElement, line: number, init: MouseEventInit = {}): MouseEvent[] => {
    const target = code.children[line - 1]!;
    const events = ['mousedown', 'click'].map(
        (type) => new MouseEvent(type, { bubbles: true, cancelable: true, clientX: NUMBER_X, detail: 1, ...init })
    );

    events.forEach((event) => target.dispatchEvent(event));

    return events;
};

@Component({
    imports: [KbqCodeBlockModule],
    template: `
        <kbq-code-block [files]="files" [maxHeight]="maxHeight" />
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class MaxHeightCodeBlock {
    maxHeight = 200;
    files: KbqCodeBlockFile[] = [
        {
            language: 'html',
            filename: 'index.html',
            content: `<!DOCTYPE html>\n<html lang="en">\n\t<head>\n\t\t<title>Koobiq</title>\n\t</head>\n\t<body>\n\t\t<app-root>Loading...</app-root>\n\t</body>\n</html>`
        }
    ];
}

describe(KbqCodeBlock.name, () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('should hide lineNumbers', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        componentInstance.lineNumbers = false;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_hide-line-numbers']).toBeTruthy();
    });

    it('should display lineNumbers', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.classes['kbq-code-block_hide-line-numbers']).toBeTruthy();
        componentInstance.lineNumbers = true;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_hide-line-numbers']).toBeFalsy();
    });

    it('should use lineNumbers from default options', () => {
        const { debugElement } = createComponent(CodeBlockWithDefaultOptions, [
            kbqCodeBlockDefaultOptionsProvider({ lineNumbers: true })
        ]);
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.componentInstance.lineNumbers()).toBe(true);
        expect(codeBlock.classes['kbq-code-block_hide-line-numbers']).toBeFalsy();
    });

    it('should override lineNumbers from default options with input', () => {
        const { debugElement } = createComponent(BaseCodeBlock, [
            kbqCodeBlockDefaultOptionsProvider({ lineNumbers: true })
        ]);

        expect(geCodeBlockDebugElement(debugElement).classes['kbq-code-block_hide-line-numbers']).toBeTruthy();
    });

    // Highlighting flashes the scrollbar of the code content, which starts a hide timer (1s by default, against a
    // 2s test timeout); `fixture.whenStable()` waits for pending tasks rather than timers, so it settles first.
    it('should wrap every line of the highlighted code, keeping the text of the file', async () => {
        const fixture = createComponent(BaseCodeBlock);
        const code: HTMLElement = geCodeBlockHighlightDebugElement(fixture.debugElement).nativeElement;

        await fixture.whenStable();

        expect(code.querySelectorAll(':scope > .kbq-code-block__line')).toHaveLength(11);
        expect(code.textContent).toBe(fixture.componentInstance.files[0].content);
    });

    it('should fill the code block', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.classes['kbq-code-block_filled']).toBeFalsy();
        componentInstance.filled = true;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_filled']).toBeTruthy();
    });

    it('should outline the code block', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        componentInstance.filled = false;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_outline']).toBeTruthy();
    });

    it('should hide the code block border', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.classes['kbq-code-block_no-border']).toBeFalsy();
        componentInstance.noBorder = true;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_no-border']).toBeTruthy();
    });

    it('should hide the code block border when filled', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.classes['kbq-code-block_no-border']).toBeFalsy();
        componentInstance.filled = true;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_no-border']).toBeTruthy();
    });

    it('should hide tabs', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.classes['kbq-code-block_hide-tabs']).toBeFalsy();
        expect(getTabNavBarDebugElement(debugElement)).toBeTruthy();
        componentInstance.hideTabs = true;
        fixture.detectChanges();
        expect(getTabNavBarDebugElement(debugElement)).toBeFalsy();
        expect(codeBlock.classes['kbq-code-block_hide-tabs']).toBeTruthy();
    });

    it('should hide tabs for single file without filename', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.classes['kbq-code-block_hide-tabs']).toBeFalsy();
        expect(getTabNavBarDebugElement(debugElement)).toBeTruthy();
        componentInstance.files = [{ content: 'koobiq' }];
        fixture.detectChanges();
        expect(getTabNavBarDebugElement(debugElement)).toBeFalsy();
        expect(codeBlock.classes['kbq-code-block_hide-tabs']).toBeTruthy();
    });

    it('should keep tabs hidden for a single file without filename whatever hideTabs is bound to', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        componentInstance.files = [{ content: '<div>koobiq</div>', language: 'html' }];
        componentInstance.hideTabs = false;
        fixture.detectChanges();

        // The rule is derived, so it no longer depends on whether `[files]` or `[hideTabs]` is written
        // first - the order the two attributes happen to sit in the consumer's template used to decide it.
        expect(getTabNavBarDebugElement(debugElement)).toBeFalsy();
        expect(codeBlock.classes['kbq-code-block_hide-tabs']).toBeTruthy();
    });

    it('should bring the tabs back once the files are named', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;

        componentInstance.files = [{ content: '<div>koobiq</div>', language: 'html' }];
        fixture.detectChanges();

        expect(getTabNavBarDebugElement(debugElement)).toBeFalsy();

        // Writing the rule into `hideTabs` latched it: naming the files never brought the bar back, and
        // every file past the first stayed unreachable.
        componentInstance.files = [
            { content: '<div>a</div>', filename: 'a.html' },
            { content: '<div>b</div>', filename: 'b.html' }
        ];
        fixture.detectChanges();

        expect(getTabNavBarDebugElement(debugElement)).toBeTruthy();
    });

    it('should not re-emit hideTabsChange on every files assignment', () => {
        const fixture = createComponent(HideTabsCodeBlock);
        const { componentInstance } = fixture;

        fixture.detectChanges();

        componentInstance.files = [{ content: 'one' }];
        fixture.detectChanges();

        componentInstance.files = [{ content: 'two' }];
        fixture.detectChanges();

        expect(componentInstance.emissions).toEqual([]);
    });

    it('should set activeFileIndex', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const tabLinks = getTabLinkElements(debugElement);

        expect(tabLinks[1].classList.contains('kbq-selected')).toBeFalsy();
        componentInstance.activeFileIndex = 1;
        fixture.detectChanges();
        expect(tabLinks[1].classList.contains('kbq-selected')).toBeTruthy();
    });

    it('should set fallback file name if not provided', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;

        componentInstance.files = [{ content: 'koobiq' }, { filename: 'koobiq', content: 'koobiq' }];
        fixture.detectChanges();
        const tabLinks = getTabLinkElements(debugElement);

        expect(tabLinks[0].textContent?.trim()).toBe(TestBed.inject(KBQ_CODE_BLOCK_FALLBACK_FILE_NAME));
        expect(tabLinks[1].textContent?.trim()).toBe('koobiq');
    });

    it('should enable softWrap', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.classes['kbq-code-block_soft-wrap']).toBeFalsy();
        componentInstance.softWrap = true;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_soft-wrap']).toBeTruthy();
    });

    it('should set fallback file content language if not provided', async () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;

        await fixture.whenStable();

        componentInstance.files = [{ content: 'koobiq' }];
        fixture.detectChanges();

        expect(geCodeBlockHighlightDebugElement(debugElement).attributes['data-language']).toBe(
            TestBed.inject(KBQ_CODE_BLOCK_FALLBACK_FILE_LANGUAGE)
        );
    });

    it('should set fallback file content language if is invalid', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;

        await fixture.whenStable();

        componentInstance.files = [{ content: 'koobiq', language: 'invalid_file_language' }];
        fixture.detectChanges();

        expect(geCodeBlockHighlightDebugElement(debugElement).attributes['data-language']).toBe(
            TestBed.inject(KBQ_CODE_BLOCK_FALLBACK_FILE_LANGUAGE)
        );
        expect(warn).toHaveBeenCalledWith(
            expect.stringContaining('Unknown file language: "invalid_file_language"'),
            expect.objectContaining({ language: 'invalid_file_language' })
        );
    });

    it('should provide custom locale configuration', () => {
        const { debugElement } = createComponent(BaseCodeBlock, [
            kbqCodeBlockLocaleConfigurationProvider({
                softWrapOnTooltip: '*unit_test* Enable word wrap',
                softWrapOffTooltip: '*unit_test* Disable word wrap',
                downloadTooltip: '*unit_test* Download',
                copiedTooltip: '*unit_test* ✓ Copied',
                copyTooltip: '*unit_test* Copy',
                viewAllText: '*unit_test* Show all',
                viewLessText: '*unit_test* Show less',
                copyLineLinkTooltip: '*unit_test* Copy link',
                lineNavigationStartHint: '*unit_test* Press Enter to navigate lines',
                lineNavigationHint: '*unit_test* Use the arrow keys to navigate lines',
                lineSelectionHint: '*unit_test* Press Space to select a line',
                copyLineLinkHint: '*unit_test* Press Enter to copy a link',
                lineLabel: '*unit_test* Line',
                markedLineLabel: '*unit_test* Marked by author',
                selectedLineCountLabel: '*unit_test* Lines selected',
                openExternalSystemTooltip: '*unit_test* Open in the external system'
            })
        ]);

        expect(geCodeBlockDebugElement(debugElement).componentInstance.localeConfiguration()).toMatchSnapshot();
    });

    it('should highlight code', async () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const code = geCodeBlockHighlightDebugElement(debugElement);

        await fixture.whenStable();

        componentInstance.activeFileIndex = 0;
        fixture.detectChanges();
        expect(code.classes['hljs']).toBe(true);
        expect(code.attributes['data-language']).toBe('html');
        componentInstance.activeFileIndex = 1;
        fixture.detectChanges();
        expect(code.classes['hljs']).toBe(true);
        expect(code.attributes['data-language']).toBe('typescript');
        componentInstance.activeFileIndex = 2;
        fixture.detectChanges();
        expect(code.classes['hljs']).toBe(true);
        expect(code.attributes['data-language']).toBe('css');
    });

    it('should display toggle soft wrap button', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;

        expect(getToggleSoftWrapButtonElement(debugElement)).toBeFalsy();
        componentInstance.canToggleSoftWrap = true;
        fixture.detectChanges();
        expect(getToggleSoftWrapButtonElement(debugElement)).toBeTruthy();
    });

    it('should toggle softWrap property by click', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const toggleSoftWrapSpy = vi.spyOn(geCodeBlockDebugElement(debugElement).componentInstance, 'toggleSoftWrap');

        componentInstance.canToggleSoftWrap = true;
        fixture.detectChanges();
        getToggleSoftWrapButtonElement(debugElement).click();
        getToggleSoftWrapButtonElement(debugElement).click();
        expect(toggleSoftWrapSpy).toHaveBeenCalledTimes(2);
    });

    it('should display copy button', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;

        expect(getCopyButtonElement(debugElement)).toBeFalsy();
        componentInstance.canCopy = true;
        fixture.detectChanges();
        expect(getCopyButtonElement(debugElement)).toBeTruthy();
    });

    it('should copy code content by click', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const copyCodeSpy = vi.spyOn(geCodeBlockDebugElement(debugElement).componentInstance, 'copyCode');

        componentInstance.canCopy = true;
        fixture.detectChanges();
        getCopyButtonElement(debugElement).click();
        expect(copyCodeSpy).toHaveBeenCalledTimes(1);
    });

    it('should display download button', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;

        expect(getDownloadButtonElement(debugElement)).toBeFalsy();
        componentInstance.canDownload = true;
        fixture.detectChanges();
        expect(getDownloadButtonElement(debugElement)).toBeTruthy();
    });

    it('should download code content by click', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const downloadCodeSpy = vi.spyOn(geCodeBlockDebugElement(debugElement).componentInstance, 'downloadCode');
        // Following the blob link is a navigation jsdom does not implement, and it reports that from a timer
        // that fires in whichever test runs next.
        const linkClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

        try {
            componentInstance.canDownload = true;
            fixture.detectChanges();
            getDownloadButtonElement(debugElement).click();
            expect(downloadCodeSpy).toHaveBeenCalledTimes(1);
            expect(linkClick).toHaveBeenCalledTimes(1);
        } finally {
            linkClick.mockRestore();
        }
    });

    it('should display link button', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;

        expect(getLinkButtonElement(debugElement)).toBeFalsy();
        componentInstance.files = [{ content: 'koobiq', link: 'https://koobiq.io' }];
        fixture.detectChanges();
        expect(getLinkButtonElement(debugElement)).toBeTruthy();
    });

    it('should open link by click', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const openLinkSpy = vi.spyOn(geCodeBlockDebugElement(debugElement).componentInstance, 'openLink');

        componentInstance.files = [{ content: 'koobiq', link: 'https://koobiq.io' }];
        fixture.detectChanges();
        getLinkButtonElement(debugElement).click();
        expect(openLinkSpy).toHaveBeenCalledTimes(1);
    });

    it('should show actionbar on mobile devices', () => {
        const { debugElement } = createComponent(BaseCodeBlock, [
            {
                provide: Platform,
                useValue: {
                    IOS: true,
                    ANDROID: true
                } satisfies Partial<Platform>
            }
        ]);
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();
    });

    it('should leave the code content focusable when rendered on the server', () => {
        const { nativeElement } = createComponent(BaseCodeBlock, [
            { provide: Platform, useValue: { isBrowser: false } satisfies Partial<Platform> }
        ]);

        expect(nativeElement.querySelector('.kbq-code-block__main').tabIndex).toBe(0);
    });

    it('should not let the code content be focused in the browser when nothing overflows', () => {
        const { nativeElement } = createComponent(BaseCodeBlock);

        expect(nativeElement.querySelector('.kbq-code-block__main').tabIndex).toBe(-1);
    });

    it('should let the code content be focused once a render finds it overflowing', () => {
        const fixture = createComponent(BaseCodeBlock);
        const content: HTMLElement = fixture.nativeElement.querySelector('.kbq-code-block__main');

        Object.defineProperties(content, { scrollWidth: { value: 200 }, clientWidth: { value: 100 } });
        fixture.detectChanges();

        expect(content.tabIndex).toBe(0);
    });

    it('should let the code content be focused when it scrolls sideways under a maxHeight it fits', async () => {
        const fixture = createComponent(MaxHeightCodeBlock, [
            { provide: SharedResizeObserver, useValue: new MockSharedResizeObserver() }
        ]);
        const content: HTMLElement = fixture.nativeElement.querySelector('.kbq-code-block__main');

        // The code is shorter than the limit (jsdom measures it at 0), so no "view all" button leads in.
        mockHorizontalScroll(content);
        fixture.detectChanges();

        expect(getViewAllButtonElement(fixture.debugElement)).toBeNull();
        expect(content.tabIndex).toBe(0);
        await expect(fixture.nativeElement).toHaveNoViolations();
    });

    it('should not let the code content be focused while maxHeight collapses it', () => {
        const mockResizeObserver = new MockSharedResizeObserver();
        const fixture = createComponent(MaxHeightCodeBlock, [
            { provide: SharedResizeObserver, useValue: mockResizeObserver }
        ]);
        const { debugElement } = fixture;
        const content: HTMLElement = fixture.nativeElement.querySelector('.kbq-code-block__main');

        mockHorizontalScroll(content);
        mockPreHeight(debugElement, 500);
        mockResizeObserver.triggerResize();
        fixture.detectChanges();

        expect(getViewAllButtonElement(debugElement)).toBeInstanceOf(HTMLButtonElement);
        expect(content.tabIndex).toBe(-1);

        geCodeBlockDebugElement(debugElement).componentInstance.toggleViewAll();
        fixture.detectChanges();

        expect(content.tabIndex).toBe(0);
    });

    // A binding would only reach the element a round of change detection later, after the hooks of the render.
    it('should give the hooks later in the render the tab index it measured', () => {
        const fixture = createComponent(BaseCodeBlock);
        const content: HTMLElement = fixture.nativeElement.querySelector('.kbq-code-block__main');
        let tabIndexInHook: number | undefined;

        Object.defineProperties(content, { scrollWidth: { value: 200 }, clientWidth: { value: 100 } });
        afterNextRender(() => (tabIndexInHook = content.tabIndex), { injector: fixture.componentRef.injector });
        fixture.detectChanges();

        expect(tabIndexInHook).toBe(0);
    });

    it('should show actionbar when tabs are visible', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        componentInstance.hideTabs = false;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();
    });

    it('should show actionbar on hover when tabs are hidden', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        componentInstance.hideTabs = true;
        fixture.detectChanges();
        codeBlock.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
        await vi.advanceTimersByTimeAsync(HOVER_DEBOUNCE_TIME);
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();
        codeBlock.nativeElement.dispatchEvent(new MouseEvent('mouseleave'));
        await vi.advanceTimersByTimeAsync(HOVER_DEBOUNCE_TIME);
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeFalsy();
    });

    it('should show actionbar for a block that comes to life under the pointer', () => {
        const originalMatches = Element.prototype.matches;
        // jsdom keeps no pointer: `:hover` stands for one resting over the code block, which sees no `mouseenter`.
        const matches = vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
            this: Element,
            selectors: string
        ) {
            return selectors === ':hover'
                ? this.classList.contains('kbq-code-block')
                : originalMatches.call(this, selectors);
        });

        try {
            const { debugElement } = createComponent(CodeBlockWithDefaultOptions);

            expect(geCodeBlockDebugElement(debugElement).classes['kbq-code-block_show-actionbar']).toBeTruthy();
        } finally {
            matches.mockRestore();
        }
    });

    it('should always show actionbar when alwaysShowActionbar is enabled', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        componentInstance.hideTabs = true;
        componentInstance.alwaysShowActionbar = true;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();

        codeBlock.nativeElement.dispatchEvent(new MouseEvent('mouseleave'));
        await vi.advanceTimersByTimeAsync(HOVER_DEBOUNCE_TIME);
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();
    });

    it('should use alwaysShowActionbar from default options', () => {
        const { debugElement } = createComponent(CodeBlockWithDefaultOptions, [
            kbqCodeBlockDefaultOptionsProvider({ alwaysShowActionbar: true })
        ]);
        const codeBlock = geCodeBlockDebugElement(debugElement);

        expect(codeBlock.componentInstance.alwaysShowActionbar()).toBeTruthy();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();
    });

    it('should override alwaysShowActionbar from default options with input', () => {
        const fixture = createComponent(BaseCodeBlock, [
            kbqCodeBlockDefaultOptionsProvider({ alwaysShowActionbar: true })
        ]);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        componentInstance.hideTabs = true;
        fixture.detectChanges();

        expect(codeBlock.componentInstance.alwaysShowActionbar()).toBeFalsy();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeFalsy();
    });

    it('should not track hover when alwaysShowActionbar is enabled', () => {
        const addEventListenerSpy = vi.spyOn(HTMLElement.prototype, 'addEventListener');

        try {
            TestBed.configureTestingModule({ imports: [BaseCodeBlock], providers: [HIGHLIGHT_JS_LANGUAGES] });
            const fixture = TestBed.createComponent(BaseCodeBlock);

            fixture.componentInstance.hideTabs = true;
            fixture.componentInstance.alwaysShowActionbar = true;
            fixture.detectChanges();

            const codeBlockElement = geCodeBlockDebugElement(fixture.debugElement).nativeElement;
            const hostHoverListeners = addEventListenerSpy.mock.calls.filter(
                ([eventName], index) =>
                    addEventListenerSpy.mock.contexts[index] === codeBlockElement &&
                    (eventName === 'mouseenter' || eventName === 'mouseleave')
            );

            expect(hostHoverListeners).toHaveLength(0);
        } finally {
            addEventListenerSpy.mockRestore();
        }
    });

    it('should start tracking hover when alwaysShowActionbar is disabled', async () => {
        vi.useFakeTimers();

        TestBed.configureTestingModule({ imports: [BaseCodeBlock], providers: [HIGHLIGHT_JS_LANGUAGES] });
        const fixture = TestBed.createComponent(BaseCodeBlock);

        fixture.componentInstance.hideTabs = true;
        fixture.componentInstance.alwaysShowActionbar = true;
        fixture.detectChanges();

        fixture.componentInstance.alwaysShowActionbar = false;
        fixture.detectChanges();

        const codeBlock = geCodeBlockDebugElement(fixture.debugElement);

        codeBlock.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
        await vi.advanceTimersByTimeAsync(HOVER_DEBOUNCE_TIME);
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();
    });

    it('should restore hover behavior when alwaysShowActionbar is disabled', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        componentInstance.hideTabs = true;
        componentInstance.alwaysShowActionbar = true;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();

        componentInstance.alwaysShowActionbar = false;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeFalsy();

        codeBlock.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
        await vi.advanceTimersByTimeAsync(HOVER_DEBOUNCE_TIME);
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();
    });

    it('should stop tracking hover when hideTabs changes to false', async () => {
        vi.useFakeTimers();

        const fixture = createComponent(BaseCodeBlock);
        const { debugElement, componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(debugElement);

        componentInstance.hideTabs = true;
        fixture.detectChanges();

        codeBlock.nativeElement.dispatchEvent(new MouseEvent('mouseleave'));
        await vi.advanceTimersByTimeAsync(HOVER_DEBOUNCE_TIME);
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeFalsy();

        componentInstance.hideTabs = false;
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();

        codeBlock.nativeElement.dispatchEvent(new MouseEvent('mouseleave'));
        await vi.advanceTimersByTimeAsync(HOVER_DEBOUNCE_TIME);
        fixture.detectChanges();
        expect(codeBlock.classes['kbq-code-block_show-actionbar']).toBeTruthy();
    });

    it('should show viewAll button when content overflows maxHeight', () => {
        const mockResizeObserver = new MockSharedResizeObserver();
        const fixture = createComponent(MaxHeightCodeBlock, [
            { provide: SharedResizeObserver, useValue: mockResizeObserver }
        ]);
        const { debugElement } = fixture;

        expect(getViewAllButtonElement(debugElement)).toBeNull();

        mockPreHeight(debugElement, 500);
        mockResizeObserver.triggerResize();
        fixture.detectChanges();

        expect(getViewAllButtonElement(debugElement)).toBeInstanceOf(HTMLButtonElement);
    });

    it('should toggle viewAll property by click', () => {
        const mockResizeObserver = new MockSharedResizeObserver();
        const fixture = createComponent(MaxHeightCodeBlock, [
            { provide: SharedResizeObserver, useValue: mockResizeObserver }
        ]);
        const { debugElement } = fixture;
        const spy = vi.spyOn(geCodeBlockDebugElement(debugElement).componentInstance, 'toggleViewAll');

        mockPreHeight(debugElement, 500);
        mockResizeObserver.triggerResize();
        fixture.detectChanges();

        getViewAllButtonElement(debugElement).click();

        expect(spy).toHaveBeenCalledTimes(1);
    });

    it('should toggle viewAll property by ENTER keydown', () => {
        const mockResizeObserver = new MockSharedResizeObserver();
        const fixture = createComponent(MaxHeightCodeBlock, [
            { provide: SharedResizeObserver, useValue: mockResizeObserver }
        ]);
        const { debugElement } = fixture;
        const spy = vi.spyOn(geCodeBlockDebugElement(debugElement).componentInstance, 'toggleViewAll');

        mockPreHeight(debugElement, 500);
        mockResizeObserver.triggerResize();
        fixture.detectChanges();

        getViewAllButtonElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

        expect(spy).toHaveBeenCalledTimes(1);
    });

    describe('viewAll button visibility', () => {
        it('should not show viewAll button when content fits within maxHeight', () => {
            const fixture = createComponent(MaxHeightCodeBlock, [
                { provide: SharedResizeObserver, useValue: new MockSharedResizeObserver() }
            ]);

            // jsdom returns offsetHeight = 0 by default, which is less than maxHeight = 200
            expect(getViewAllButtonElement(fixture.debugElement)).toBeNull();
        });

        it('should show viewAll button when content overflows maxHeight', () => {
            const mockResizeObserver = new MockSharedResizeObserver();
            const fixture = createComponent(MaxHeightCodeBlock, [
                { provide: SharedResizeObserver, useValue: mockResizeObserver }
            ]);
            const { debugElement } = fixture;

            mockPreHeight(debugElement, 500);
            mockResizeObserver.triggerResize();
            fixture.detectChanges();

            expect(getViewAllButtonElement(debugElement)).toBeInstanceOf(HTMLButtonElement);
        });

        it('should not show viewAll button when only the bottom padding of the code runs past maxHeight', () => {
            const mockResizeObserver = new MockSharedResizeObserver();
            const fixture = createComponent(MaxHeightCodeBlock, [
                { provide: SharedResizeObserver, useValue: mockResizeObserver }
            ]);
            const { debugElement } = fixture;

            // The last line ends at 196px: the 6px that the limit clips are padding, and clipped padding
            // hides no code. Measured at the element, the padding used to earn a button that revealed nothing.
            mockCodePaddingBottom(debugElement, 14);
            mockPreHeight(debugElement, 210);
            mockResizeObserver.triggerResize();
            fixture.detectChanges();

            expect(getViewAllButtonElement(debugElement)).toBeNull();
        });

        it('should keep viewAll button whatever padding the button itself adds below the code', () => {
            const mockResizeObserver = new MockSharedResizeObserver();
            const fixture = createComponent(MaxHeightCodeBlock, [
                { provide: SharedResizeObserver, useValue: mockResizeObserver }
            ]);
            const { debugElement } = fixture;

            mockCodePaddingBottom(debugElement, 14);
            mockPreHeight(debugElement, 230);
            mockResizeObserver.triggerResize();
            fixture.detectChanges();

            expect(getViewAllButtonElement(debugElement)).toBeInstanceOf(HTMLButtonElement);

            // The button deepens the padding, and the deeper element must not count as taller code.
            mockCodePaddingBottom(debugElement, 32);
            mockPreHeight(debugElement, 248);
            mockResizeObserver.triggerResize();
            fixture.detectChanges();

            expect(getViewAllButtonElement(debugElement)).toBeInstanceOf(HTMLButtonElement);

            mockPreHeight(debugElement, 230);
            mockResizeObserver.triggerResize();
            fixture.detectChanges();

            expect(getViewAllButtonElement(debugElement)).toBeNull();
        });

        it('should hide viewAll button when content shrinks below maxHeight', () => {
            const mockResizeObserver = new MockSharedResizeObserver();
            const fixture = createComponent(MaxHeightCodeBlock, [
                { provide: SharedResizeObserver, useValue: mockResizeObserver }
            ]);
            const { debugElement } = fixture;

            mockPreHeight(debugElement, 500);
            mockResizeObserver.triggerResize();
            fixture.detectChanges();
            expect(getViewAllButtonElement(debugElement)).toBeInstanceOf(HTMLButtonElement);

            mockPreHeight(debugElement, 100);
            mockResizeObserver.triggerResize();
            fixture.detectChanges();
            expect(getViewAllButtonElement(debugElement)).toBeNull();
        });
    });

    it('keeps a custom tab with its file when the previous file is removed', async () => {
        const fixture = createComponent(TestCodeBlockWithTemplateTabLink);
        const { componentInstance, debugElement } = fixture;

        componentInstance.files = [
            ...componentInstance.files,
            { filename: 'next.ts', content: 'next' },
            { filename: 'last.ts', content: 'last' }
        ];
        fixture.detectChanges();
        await fixture.whenStable();
        const [, next, last] = getTabLinkElements(debugElement);

        componentInstance.files = componentInstance.files.slice(1);
        fixture.detectChanges();
        const tabs = getTabLinkElements(debugElement);

        expect(tabs[0]).toBe(next);
        expect(tabs[1]).toBe(last);
    });

    it('should use template for tabLink when provided', () => {
        const fixture = createComponent(TestCodeBlockWithTemplateTabLink);
        const { debugElement, componentInstance } = fixture;
        const textContent = getTabLinkElements(debugElement)[0].textContent?.trim();

        expect(componentInstance.files[0].filename).toBeTruthy();
        expect(textContent).not.toBe(componentInstance.files[0].filename);
        expect(textContent).toBe(componentInstance.customFileName);
    });

    describe('with core (async highlight.js loading)', () => {
        const buildMockCore = () =>
            ({
                getLanguage: vi.fn().mockReturnValue({}),
                highlight: vi.fn().mockImplementation((_content: string, { language }: { language: string }) => ({
                    value: `<span class="hljs-keyword">code</span>`,
                    language,
                    illegal: false,
                    relevance: 10
                })),
                registerLanguage: vi.fn()
            }) as unknown as HLJSApi;

        it('should defer highlighting until hljs core is loaded', async () => {
            const mockCore = buildMockCore();
            const fixture = createComponent(BaseCodeBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () => Promise.resolve({ default: mockCore })
                })
            ]);
            const code = geCodeBlockHighlightDebugElement(fixture.debugElement);

            expect(code.attributes['data-language']).toBeUndefined();

            await fixture.whenStable();

            expect(code.attributes['data-language']).toBe('html');
            expect(mockCore.highlight).toHaveBeenCalled();
        });

        it('should clear pending when the hljs core fails to load', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                const fixture = createComponent(BaseCodeBlock, [
                    kbqCodeBlockHighlightJsConfigProvider({
                        core: async () => {
                            throw new Error('offline');
                        }
                    })
                ]);
                const highlight = fixture.debugElement
                    .query(By.directive(KbqCodeBlockHighlight))
                    .injector.get(KbqCodeBlockHighlight);

                await fixture.whenStable();

                // Only `highlight()` used to clear it, and that never runs when the load fails: everything
                // waiting on `pending` - `scrollTo`, the overflow gate - stalled for the rest of the page.
                expect(highlight.pending()).toBe(false);
                expect(warn).toHaveBeenCalled();
            } finally {
                warn.mockRestore();
            }
        });

        it('should call registerLanguage for each provided language', async () => {
            const mockCore = buildMockCore();
            const typescriptLoader = vi.fn().mockResolvedValue({ default: vi.fn() });
            const cssLoader = vi.fn().mockResolvedValue({ default: vi.fn() });

            const fixture = createComponent(BaseCodeBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () => Promise.resolve({ default: mockCore as any }),
                    languages: {
                        typescript: typescriptLoader,
                        css: cssLoader
                    }
                })
            ]);

            await fixture.whenStable();

            expect(typescriptLoader).toHaveBeenCalledTimes(1);
            expect(cssLoader).toHaveBeenCalledTimes(1);
            expect(mockCore.registerLanguage).toHaveBeenCalledTimes(2);
        });

        it('should apply the pending file after hljs loads', async () => {
            const mockCore = buildMockCore();
            const fixture = createComponent(BaseCodeBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () => Promise.resolve({ default: mockCore })
                })
            ]);
            const code = geCodeBlockHighlightDebugElement(fixture.debugElement);

            expect(mockCore.highlight).not.toHaveBeenCalled();

            await fixture.whenStable();

            expect(mockCore.highlight).toHaveBeenCalled();
            expect(code.attributes['data-language']).toBeDefined();
        });

        it('should fall back to fallback language for unknown languages (async path)', async () => {
            const mockCore = buildMockCore();

            (mockCore.getLanguage as Mock).mockReturnValue(undefined);
            (mockCore.highlight as Mock).mockImplementation(
                (_content: string, { language: _lang }: { language: string }) => ({
                    value: `<span>code</span>`,
                    language: 'plaintext',
                    illegal: false,
                    relevance: 0
                })
            );

            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const fixture = createComponent(BaseCodeBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () => Promise.resolve({ default: mockCore })
                })
            ]);

            await fixture.whenStable();

            expect(geCodeBlockHighlightDebugElement(fixture.debugElement).attributes['data-language']).toBe(
                TestBed.inject(KBQ_CODE_BLOCK_FALLBACK_FILE_LANGUAGE)
            );
            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining('Unknown file language: "html"'),
                expect.objectContaining({ language: 'html' })
            );
        });

        it('should set pending to true while hljs is loading', () => {
            const fixture = createComponent(BaseCodeBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () =>
                        new Promise<{ default: HLJSApi }>(() => {
                            /* never resolves within this synchronous test */
                        })
                })
            ]);
            const highlight = geCodeBlockHighlightDebugElement(fixture.debugElement).injector.get(
                KbqCodeBlockHighlight
            );

            expect(highlight.pending()).toBe(true);
        });

        it('should set pending to false after hljs has loaded', async () => {
            const fixture = createComponent(BaseCodeBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () => Promise.resolve({ default: buildMockCore() })
                })
            ]);
            const highlight = geCodeBlockHighlightDebugElement(fixture.debugElement).injector.get(
                KbqCodeBlockHighlight
            );

            await fixture.whenStable();

            expect(highlight.pending()).toBe(false);
        });
    });

    describe('scrollTo', () => {
        const createMockCore = () =>
            ({
                getLanguage: vi.fn().mockReturnValue({}),
                highlight: vi.fn().mockImplementation((_content: string, { language }: { language: string }) => ({
                    value: `<span class="hljs-keyword">code</span>`,
                    language,
                    illegal: false,
                    relevance: 10
                })),
                registerLanguage: vi.fn()
            }) as unknown as HLJSApi;

        it('should keep the margin opaque only while the viewport is scrolled horizontally', async () => {
            const fixture = createComponent(BaseCodeBlock);

            await fixture.whenStable();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const block = geCodeBlockDebugElement(fixture.debugElement).nativeElement;

            viewport.scrollTop = 50;

            for (const left of [0, 10, 20, 0, -10, 0]) {
                viewport.scrollLeft = left;
                viewport.dispatchEvent(new Event('scroll'));
                await fixture.whenStable();
                expect(block.classList.contains('kbq-code-block_scrolled')).toBe(left !== 0);
            }
        });

        it('should scroll immediately when highlighting is complete', async () => {
            const fixture = createComponent(BaseCodeBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () => Promise.resolve({ default: createMockCore() })
                })
            ]);

            await fixture.whenStable();

            const codeBlock = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;
            const scrollSpy = vi.spyOn(getScrollbarViewport(fixture), 'scrollTo').mockImplementation(() => {});

            codeBlock.scrollTo({ top: 50 });

            expect(scrollSpy).toHaveBeenCalledWith({ top: 50 });
        });

        it('should defer scroll until highlighting completes when pending', async () => {
            let resolveCore!: (value: { default: HLJSApi }) => void;

            const fixture = createComponent(BaseCodeBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () =>
                        new Promise<{ default: HLJSApi }>((resolve) => {
                            resolveCore = resolve;
                        })
                })
            ]);

            const codeBlock = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;
            const scrollSpy = vi.spyOn(getScrollbarViewport(fixture), 'scrollTo').mockImplementation(() => {});

            codeBlock.scrollTo({ top: 100 });
            expect(scrollSpy).not.toHaveBeenCalled();

            resolveCore({ default: createMockCore() });
            await fixture.whenStable();

            expect(scrollSpy).toHaveBeenCalledWith({ top: 100 });
        });

        it('reveals the scrollbar once highlighting settles, so an arriving block advertises its scroll', async () => {
            let resolveCore!: (value: { default: HLJSApi }) => void;
            // Installed on the prototype, before the component exists: a spy taken off the instance
            // afterwards could not have recorded a premature flash, which is half of what this asserts.
            const flashSpy = vi.spyOn(KbqScrollbarViewport.prototype, 'flashScrollIndicators');

            try {
                const fixture = createComponent(BaseCodeBlock, [
                    kbqCodeBlockHighlightJsConfigProvider({
                        core: () =>
                            new Promise<{ default: HLJSApi }>((resolve) => {
                                resolveCore = resolve;
                            })
                    })
                ]);

                expect(flashSpy).not.toHaveBeenCalled();

                resolveCore({ default: createMockCore() });
                await fixture.whenStable();

                expect(flashSpy).toHaveBeenCalled();
            } finally {
                flashSpy.mockRestore();
            }
        });
    });
    it('should report undefined for a maxHeight bound to undefined', () => {
        const fixture = createComponent(BaseCodeBlock);
        const codeBlock = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;

        fixture.detectChanges();

        // The binding runs the transform over `undefined`, which `numberAttribute` alone turns into NaN.
        expect(codeBlock.maxHeight()).toBeUndefined();
    });

    it('should report undefined for a maxHeight that is never bound', () => {
        const fixture = createComponent(PlainCodeBlock);
        const codeBlock = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;

        fixture.detectChanges();

        expect(codeBlock.maxHeight()).toBeUndefined();
    });

    it('should report undefined for a maxHeight that is not a number', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;

        componentInstance.maxHeight = '200px' as never;
        fixture.detectChanges();

        expect(codeBlock.maxHeight()).toBeUndefined();
    });

    it('should leave code that fits maxHeight at its natural height', () => {
        const fixture = createComponent(MaxHeightCodeBlock, [
            { provide: SharedResizeObserver, useValue: new MockSharedResizeObserver() }
        ]);
        const main = fixture.nativeElement.querySelector('.kbq-code-block__main') as HTMLElement;

        // Clipped at the limit, code that fits would still scroll by its own bottom padding, with no
        // button to expand it; jsdom measures the code at 0, which fits.
        expect(main.style.maxHeight).toBe('');
    });

    it('should keep the max height on the server, where nothing measures the code', () => {
        const fixture = createComponent(MaxHeightCodeBlock, [
            { provide: Platform, useValue: { isBrowser: false } satisfies Partial<Platform> }
        ]);
        const main = fixture.nativeElement.querySelector('.kbq-code-block__main') as HTMLElement;

        expect(main.style.maxHeight).toBe('200px');
    });

    it('should drop the calculated max height once viewAll is on', () => {
        const mockResizeObserver = new MockSharedResizeObserver();
        const fixture = createComponent(BaseCodeBlock, [
            { provide: SharedResizeObserver, useValue: mockResizeObserver }
        ]);
        const { componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;

        mockPreHeight(fixture.debugElement, 500);
        componentInstance.maxHeight = 200;
        fixture.detectChanges();

        const main = fixture.nativeElement.querySelector('.kbq-code-block__main') as HTMLElement;

        expect(codeBlock.maxHeight()).toBe(200);
        expect(main.style.maxHeight).toBe('200px');

        codeBlock.toggleViewAll();
        fixture.detectChanges();

        expect(main.style.maxHeight).toBe('');
    });

    it('should expose the highlighted file on the highlight directive', () => {
        const fixture = createComponent(BaseCodeBlock);

        fixture.detectChanges();

        const highlight = fixture.debugElement
            .query(By.directive(KbqCodeBlockHighlight))
            .injector.get(KbqCodeBlockHighlight);

        expect(highlight.file().filename).toBe('index.html');

        fixture.componentInstance.activeFileIndex = 1;
        fixture.detectChanges();

        expect(highlight.file().filename).toBe('main.ts');
    });
    it('should arm the overflow gate for a maxHeight that arrives after init', () => {
        const mockResizeObserver = new MockSharedResizeObserver();
        const fixture = createComponent(BaseCodeBlock, [
            { provide: SharedResizeObserver, useValue: mockResizeObserver }
        ]);
        const { componentInstance, debugElement } = fixture;

        fixture.detectChanges();
        mockPreHeight(debugElement, 500);

        expect(getViewAllButtonElement(debugElement)).toBeNull();

        // The gate used to be armed once, from `ngAfterViewInit`, so a limit bound later clipped the
        // content with no way to expand it and no way in from the keyboard.
        componentInstance.maxHeight = 200;
        fixture.detectChanges();

        expect(getViewAllButtonElement(debugElement)).toBeInstanceOf(HTMLButtonElement);

        componentInstance.maxHeight = 1000;
        fixture.detectChanges();

        expect(getViewAllButtonElement(debugElement)).toBeNull();
    });

    it('should render the first file when the active index falls outside the file list', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;

        componentInstance.activeFileIndex = 2;
        fixture.detectChanges();

        expect(codeBlock.activeFileIndex()).toBe(2);

        componentInstance.files = componentInstance.files.slice(0, 2);
        fixture.detectChanges();

        // The render falls back rather than writing the index back: resetting it from inside the `files`
        // setter clobbered whatever the parent had put into `[(activeFileIndex)]` in the same tick.
        expect(codeBlock.activeFileIndex()).toBe(2);
        expect(getCodeElement(fixture.debugElement).textContent).toContain(componentInstance.files[0].content);
    });

    it('should not write the active index back while the parent is updating', () => {
        const fixture = createComponent(TwoWayCodeBlock);
        const { componentInstance } = fixture;

        fixture.detectChanges();

        expect(componentInstance.index).toBe(2);

        componentInstance.files = componentInstance.files.slice(0, 2);
        componentInstance.index = 1;
        fixture.detectChanges();

        expect(componentInstance.index).toBe(1);
        expect(getCodeElement(fixture.debugElement).textContent).toContain(componentInstance.files[1].content);
    });

    it('should treat a valueless boolean attribute as true', () => {
        const fixture = createComponent(ValuelessAttributesCodeBlock);
        const codeBlock = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;

        fixture.detectChanges();

        // The whole point of the backing input: `booleanAttribute` turns the empty string a valueless
        // attribute passes into `true`, which a `model()` could not do.
        expect(codeBlock.softWrap()).toBe(true);
        expect(codeBlock.canDownload()).toBe(true);
    });

    it('should render nothing rather than crash on an empty file list', () => {
        const fixture = createComponent(PlainCodeBlock);

        fixture.componentInstance.files = [];

        expect(() => fixture.detectChanges()).not.toThrow();
        expect(fixture.nativeElement.querySelector('.kbq-code-block__pre')).toBeNull();
    });

    it('should fall back to the first file for an active index that is not a number', () => {
        const fixture = createComponent(BaseCodeBlock);
        const { componentInstance } = fixture;
        const codeBlock = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;

        // `numberAttribute` turns an unset `index?: number` into NaN, which walked past every range guard.
        componentInstance.activeFileIndex = undefined as never;

        expect(() => fixture.detectChanges()).not.toThrow();
        expect(codeBlock.activeFileIndex()).toBe(0);
    });

    describe('line selection', () => {
        const setUp = async () => {
            const fixture = createComponent(LineSelectionCodeBlock);

            await fixture.whenStable();

            const code = getCodeElement(fixture.debugElement);

            layOutLines(code);

            return { fixture, host: fixture.componentInstance, code };
        };

        const getSelectedLines = (code: HTMLElement): boolean[] =>
            Array.from(code.children).map((line) => line.classList.contains('kbq-code-block__line_selected'));

        it('should select without replacing the file, its author marks or highlighted markup', async () => {
            const { fixture, host, code } = await setUp();
            const files = host.files;
            const firstLine = code.firstElementChild;

            pressLine(code, 4);
            await fixture.whenStable();

            expect(host.files).toBe(files);
            expect(host.files[0].markedLines).toEqual([[2, 3]]);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 4, end: 4 });
            expect(code.firstElementChild).toBe(firstLine);
            expect(code.querySelectorAll('.kbq-code-block__line_marked')).toHaveLength(2);
            expect(getSelectedLines(code)).toEqual([false, false, false, true]);
        });

        it('should take a click anywhere before the text of a line for a click on its number', async () => {
            const { fixture, host, code } = await setUp();

            pressLine(code, 2, { clientX: LINE_START + 1 });
            await fixture.whenStable();

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 2 });
        });

        it('should deselect the line when its number is clicked again', async () => {
            const { fixture, host, code } = await setUp();

            pressLine(code, 4);
            await fixture.whenStable();
            pressLine(code, 4);
            await fixture.whenStable();

            expect(host.selectedLines).toBeNull();
            expect(getSelectedLines(code)).toEqual([false, false, false, false]);
        });

        it('should select the lines from the one clicked before when a number is clicked with Shift', async () => {
            const { fixture, host, code } = await setUp();

            pressLine(code, 4);
            pressLine(code, 1, { shiftKey: true });
            await fixture.whenStable();

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 4 });
            expect(getSelectedLines(code)).toEqual([true, true, true, true]);

            pressLine(code, 3, { shiftKey: true });
            await fixture.whenStable();

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 3, end: 4 });
        });

        it('should take a click with Shift and no line clicked before for a click without it', async () => {
            const { fixture, host, code } = await setUp();

            pressLine(code, 1, { shiftKey: true });
            await fixture.whenStable();

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 1 });
        });

        it('should leave a press on the text of a line to text selection', async () => {
            const { fixture, host, code } = await setUp();
            const { files } = host;
            const [textPress] = pressLine(code, 2, { clientX: TEXT_X });

            await fixture.whenStable();

            expect(textPress?.defaultPrevented).toBe(false);
            expect(host.selectedLines).toBeNull();
            expect(host.files).toBe(files);

            const [numberPress] = pressLine(code, 2);

            expect(numberPress?.defaultPrevented).toBe(true);
        });

        it('keeps the selected line and arrow navigation after a double click', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();

            pressLine(code, 4);
            pressLine(code, 4, { detail: 2 });
            await fixture.whenStable();

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 4, end: 4 });
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true }));
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 3, end: 4 });
        });

        it('should select in the margin without numbers and respect canSelectLines', async () => {
            const { fixture, host, code } = await setUp();
            const codeBlock: HTMLElement = geCodeBlockDebugElement(fixture.debugElement).nativeElement;
            const { files } = host;

            expect(codeBlock.classList).toContain('kbq-code-block_can-select-lines');

            host.lineNumbers = false;
            fixture.detectChanges();
            pressLine(code, 4);

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 4, end: 4 });

            host.lineNumbers = true;
            host.canSelectLines = false;
            fixture.detectChanges();
            pressLine(code, 4);
            await fixture.whenStable();

            expect(codeBlock.classList).not.toContain('kbq-code-block_can-select-lines');
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 4, end: 4 });
            expect(host.files).toBe(files);
        });

        it('keeps an external selection when opening its tab and clears it when leaving that tab', async () => {
            const { fixture, host, code } = await setUp();

            host.canSelectLines = false;
            host.selectedLines = { fileIndex: 1, start: 1, end: 2 };
            fixture.detectChanges();
            const tabs = getTabLinkElements(fixture.debugElement);

            tabs[1].click();
            await fixture.whenStable();
            expect(host.selectedLines).toEqual({ fileIndex: 1, start: 1, end: 2 });
            expect(getSelectedLines(code)).toEqual([true, true]);

            tabs[0].click();
            await fixture.whenStable();
            expect(host.selectedLines).toBeNull();
        });

        it('keeps the selection when a click corrects an out-of-range tab index', async () => {
            const { fixture, host, code } = await setUp();

            host.activeFileIndex = 99;
            host.selectedLines = { fileIndex: 0, start: 2, end: 3 };
            fixture.detectChanges();
            getTabLinkElements(fixture.debugElement)[0].click();
            await fixture.whenStable();

            expect(host.activeFileIndex).toBe(0);
            expect(getSelectedLines(code)).toEqual([false, true, true, false]);
        });

        it('should select the lines of the active file, and start the lines with Shift anew in it', async () => {
            const { fixture, host, code } = await setUp();

            pressLine(code, 1);
            host.activeFileIndex = 1;
            fixture.detectChanges();
            await fixture.whenStable();
            layOutLines(code);
            pressLine(code, 2, { shiftKey: true });
            await fixture.whenStable();

            expect(host.selectedLines).toEqual({ fileIndex: 1, start: 2, end: 2 });
        });

        it('should apply and clear an external selection without changing overlapping marks', async () => {
            const { fixture, host, code } = await setUp();

            host.selectedLines = { fileIndex: 0, start: 2, end: 4 };
            fixture.detectChanges();

            expect(getSelectedLines(code)).toEqual([false, true, true, true]);
            expect(code.querySelectorAll('.kbq-code-block__line_selected.kbq-code-block__line_marked')).toHaveLength(2);
            expect(code.querySelector('mark')?.textContent).toBe('b');

            host.selectedLines = null;
            fixture.detectChanges();
            expect(getSelectedLines(code)).toEqual([false, false, false, false]);
            expect(code.querySelectorAll('.kbq-code-block__line_marked')).toHaveLength(2);
        });

        it('ignores a range beyond the file for copying, announcements and Shift selection', async () => {
            const { fixture, host, code } = await setUp();
            const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);
            const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
            const viewport = getScrollbarViewport(fixture).getNativeElement();

            host.lineLink = ({ start, end }) => `#L${start}-L${end}`;
            host.selectedLines = { fileIndex: 0, start: 2, end: 99 };
            fixture.detectChanges();
            expect(getSelectedLines(code)).toEqual([false, false, false, false]);
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            expect(announce.mock.calls[0]?.[0]).toMatch(/1\. const a = 1;.* 0$/);

            fixture.detectChanges();
            code.children[2].dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
            fixture.detectChanges();
            fixture.nativeElement.querySelector('.kbq-code-block__line-link').click();
            expect(copy).toHaveBeenCalledWith('#L3-L3');

            host.selectedLines = { fileIndex: 0, start: 99, end: 99 };
            fixture.detectChanges();
            pressLine(code, 2, { shiftKey: true });
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 2 });
        });

        it('explains movement, exit and copying without offering disabled selection', async () => {
            const { fixture, host } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();

            host.canSelectLines = false;
            host.lineLink = ({ start }) => '#L' + start;
            fixture.detectChanges();
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            fixture.detectChanges();

            const hint = viewport.getAttribute('aria-description');

            expect(hint).toMatch(/стрелки/i);
            expect(hint).toContain('Esc');
            expect(hint).toContain('Enter');
            expect(hint).not.toContain('Shift');
            host.canSelectLines = true;
            fixture.detectChanges();
            expect(viewport.getAttribute('aria-description')).toContain('Shift');
        });

        it('ignores pointerover from focus scrolling before the first navigation render', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();

            host.lineLink = ({ start }) => `#L${start}`;
            fixture.detectChanges();
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            code.children[2].dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 1 });
        });

        it('uses the default link label when an optional translation is undefined', async () => {
            const locale: KbqCodeBlockLocaleConfiguration = {
                ...enUSLocaleData.codeBlock,
                copyLineLinkTooltip: undefined
            };
            const locales = KBQ_DEFAULT_LOCALE_DATA_FACTORY();

            locales['en-US'].codeBlock = locale;
            const fixture = createComponent(LineSelectionCodeBlock, [
                { provide: KBQ_CODE_BLOCK_LOCALE_CONFIGURATION, useValue: locales['en-US'].codeBlock }
            ]);

            fixture.componentInstance.lineLink = ({ start }) => '#L' + start;
            fixture.detectChanges();
            await fixture.whenStable();

            const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

            expect(button.getAttribute('aria-label')).toBe('Скопировать ссылку');
            expect(getScrollbarViewport(fixture).getNativeElement().getAttribute('aria-description')).toBe(
                enUSLocaleData.codeBlock.lineNavigationStartHint
            );
        });

        it('keeps the link label when a shared locale section loses an optional translation', async () => {
            const locale = ruRULocaleData.codeBlock;
            const label = locale.copyLineLinkTooltip;

            try {
                delete locale.copyLineLinkTooltip;
                const fixture = createComponent(LineSelectionCodeBlock, [
                    { provide: KBQ_CODE_BLOCK_LOCALE_CONFIGURATION, useValue: locale }
                ]);

                fixture.componentInstance.lineLink = ({ start }) => '#L' + start;
                fixture.detectChanges();
                await fixture.whenStable();

                const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

                expect(button.getAttribute('aria-label')).toBe('Скопировать ссылку');
            } finally {
                locale.copyLineLinkTooltip = label;
            }
        });

        it('accepts a selection with values exposed by getters', async () => {
            const { fixture, host, code } = await setUp();

            class Selection {
                fileIndex = 0;
                start = 2;

                get end() {
                    return 3;
                }
            }

            host.selectedLines = new Selection();
            fixture.detectChanges();
            expect(getSelectedLines(code)).toEqual([false, true, true, false]);
        });

        it('restores the link on movement within the same row after Escape', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const row = code.children[1];

            host.lineLink = ({ start }) => '#L' + start;
            fixture.detectChanges();
            row.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
            fixture.detectChanges();
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            fixture.detectChanges();
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            fixture.detectChanges();
            expect(row.classList).not.toContain('kbq-code-block__line_hovered');
            row.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
            fixture.detectChanges();
            expect(row.classList).toContain('kbq-code-block__line_hovered');
        });

        it('updates the rendered range when the parent edits a selection before copying it', async () => {
            const { fixture, host, code } = await setUp();
            const range = { fileIndex: 0, start: 1, end: 3 };

            host.selectedLines = range;
            fixture.detectChanges();
            expect(getSelectedLines(code)).toEqual([true, true, true, false]);

            range.end = 2;
            host.selectedLines = { ...range };
            fixture.detectChanges();
            expect(getSelectedLines(code)).toEqual([true, true, false, false]);
        });

        it('keeps the link under a stationary pointer when only the marked lines change', async () => {
            const { fixture, host, code } = await setUp();
            const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);

            host.lineLink = ({ start }) => '#L' + start;
            fixture.detectChanges();
            code.children[1].dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
            fixture.detectChanges();
            const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

            expect(button.hidden).toBe(false);
            host.files = [{ ...host.files[0], markedLines: [3] }];
            fixture.detectChanges();
            expect(button.hidden).toBe(false);
            button.click();
            expect(copy).toHaveBeenCalledWith('#L2');
        });

        it('keeps navigating when the parent replaces just the author marks', async () => {
            const { fixture, host } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const extend = () =>
                viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true }));

            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            extend();
            host.files = [{ ...host.files[0], markedLines: [3] }];
            fixture.detectChanges();
            extend();
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 3 });
        });

        it('hides the link when new text marks replace the hovered row', async () => {
            const { fixture, host, code } = await setUp();

            host.lineLink = ({ start }) => '#L' + start;
            fixture.detectChanges();
            code.children[1].dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
            await fixture.whenStable();
            const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

            expect(button.hidden).toBe(false);
            host.files = [{ ...host.files[0], markedText: ['const'] }];
            fixture.detectChanges();
            await fixture.whenStable();
            expect(button.hidden).toBe(true);
        });

        it('resolves a hovered server row again after highlighting replaces it', async () => {
            let resolveCore!: (value: { default: HLJSApi }) => void;
            const fixture = createComponent(LineSelectionCodeBlock, [
                kbqCodeBlockHighlightJsConfigProvider({
                    core: () => new Promise<{ default: HLJSApi }>((resolve) => (resolveCore = resolve)),
                    languages: { typescript: () => import('highlight.js/lib/languages/typescript') }
                })
            ]);
            const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);
            const code = getCodeElement(fixture.debugElement);

            fixture.componentInstance.lineLink = ({ start }) => `#L${start}`;
            fixture.detectChanges();
            // The hydrated view still contains the server rows while the language chunk loads.
            code.innerHTML = '<span class="kbq-code-block__line">a</span><span class="kbq-code-block__line">b</span>';
            const rows = Array.from(code.children);
            const row = rows[1];
            const children = vi.spyOn(code, 'children', 'get');

            for (const target of [...rows, ...rows]) {
                target.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
            }

            expect(children.mock.calls.length).toBeLessThanOrEqual(1);
            children.mockRestore();
            fixture.detectChanges();
            const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

            expect(button.hidden).toBe(false);
            resolveCore({ default: (await import('highlight.js/lib/core')).default.newInstance() });
            await fixture.whenStable();
            expect(row.isConnected).toBe(false);
            button.click();
            expect(copy).toHaveBeenCalledWith('#L2');
        });

        it('reuses the row index for repeated clicks and rebuilds it after highlighting replaces rows', async () => {
            const { fixture, host, code } = await setUp();

            pressLine(code, 4);
            const row = code.children[2];
            const children = vi.spyOn(code, 'children', 'get');

            row.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: NUMBER_X }));
            expect(children).not.toHaveBeenCalled();
            children.mockRestore();
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 3, end: 3 });

            host.files = [{ ...host.files[0], markedText: ['const'] }];
            fixture.detectChanges();
            layOutLines(code);
            expect(row.isConnected).toBe(false);
            pressLine(code, 2);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 2 });
        });

        it('observes the same pre once and repositions the link on the current row after resize', async () => {
            const observer = new MockSharedResizeObserver();
            const observe = vi.spyOn(observer, 'observe');
            const fixture = createComponent(LineSelectionCodeBlock, [
                { provide: SharedResizeObserver, useValue: observer }
            ]);

            fixture.componentInstance.lineLink = ({ start }) => '#L' + start;
            fixture.detectChanges();
            await fixture.whenStable();
            const code = getCodeElement(fixture.debugElement);
            const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

            for (const row of Array.from(code.children)) {
                row.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
                fixture.detectChanges();
            }

            expect(observe.mock.calls.filter(([target]) => target === code.parentElement)).toHaveLength(1);
            Object.defineProperty(code.lastElementChild, 'offsetTop', { value: 120 });
            observer.triggerResize();
            expect(button.style.top).toBe('120px');
        });

        it('should touch only the new row when extending a large selection', async () => {
            const { fixture, host, code } = await setUp();

            host.files = [{ content: 'line\n'.repeat(1000) }];
            host.lineLink = ({ start }) => `#L${start}`;
            host.selectedLines = { fileIndex: 0, start: 1, end: 999 };
            fixture.detectChanges();
            await fixture.whenStable();

            const observer = new MutationObserver(() => {});

            observer.observe(code, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
            host.selectedLines = { fileIndex: 0, start: 1, end: 1000 };
            fixture.detectChanges();

            const changes = observer.takeRecords();

            observer.disconnect();
            expect(changes).toHaveLength(1);
            expect(changes[0].target).toBe(code.lastElementChild);
            expect(fixture.nativeElement.querySelectorAll('.kbq-code-block__line-link')).toHaveLength(1);
        });

        it('starts Shift selection at the new line when the parent edits and copies the emitted range', async () => {
            const { fixture, host, code } = await setUp();

            pressLine(code, 4);
            await fixture.whenStable();
            const range = host.selectedLines!;

            range.start = 2;
            range.end = 2;
            host.selectedLines = { ...range };
            fixture.detectChanges();
            pressLine(code, 3, { shiftKey: true });

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 3 });
        });

        it('anchors Shift at the value a parent synchronously writes back during selectedLinesChange', async () => {
            const { fixture, host, code } = await setUp();
            const block = geCodeBlockDebugElement(fixture.debugElement).componentInstance as KbqCodeBlock;
            const subscription = block.selectedLines.subscribe((range) => {
                if (!range) return;
                range.start = range.end = 2;
                host.selectedLines = { ...range };
            });

            pressLine(code, 4);
            subscription.unsubscribe();
            fixture.detectChanges();
            pressLine(code, 3, { shiftKey: true });

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 3 });
        });

        it('should keep the anchor when the application passes the same selection back', async () => {
            const { fixture, host, code } = await setUp();

            pressLine(code, 4);
            pressLine(code, 2, { shiftKey: true });
            host.selectedLines = { fileIndex: 0, start: 2, end: 4 };
            fixture.detectChanges();
            pressLine(code, 3, { shiftKey: true });
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 3, end: 4 });
        });

        it.each([false, true])('preserves the Shift-click anchor after Enter with Escape: %s', async (escape) => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();

            pressLine(code, 4);
            pressLine(code, 2, { shiftKey: true });
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            if (escape) viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            pressLine(code, 3, { shiftKey: true });

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 3, end: 4 });
        });

        it('starts on line one without changing a selection elsewhere and anchors a new range there', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();

            host.selectedLines = { fileIndex: 0, start: 3, end: 4 };
            fixture.detectChanges();
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            fixture.detectChanges();

            expect(code.querySelector('.kbq-code-block__line_active')).toBe(code.children[0]);
            expect(getSelectedLines(code)).toEqual([false, false, true, true]);
            expect(announce.mock.calls.at(-1)?.[0]).toContain('1. const a = 1;');

            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true }));
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 2 });
        });

        it('moves only the first boundary when resuming a range starting on line one and announces both ends', async () => {
            const { fixture, host } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
            const press = (key: string, shiftKey = false) =>
                viewport.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey }));

            press('Enter');
            press('End', true);
            press('Escape');
            press('Enter');
            expect(announce.mock.calls.at(-1)?.[0]).toContain('4 (1–4)');
            press('ArrowDown', true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 4 });
            expect(announce.mock.calls.at(-1)?.[0]).toContain('3 (2–4)');
            press('ArrowUp', true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 4 });
        });

        it('keeps the opposite boundary when the parent extends the range during navigation', async () => {
            const { fixture, host } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();

            host.selectedLines = { fileIndex: 0, start: 1, end: 3 };
            fixture.detectChanges();
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            host.selectedLines = { fileIndex: 0, start: 1, end: 4 };
            fixture.detectChanges();
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true }));
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 4 });
        });

        it.each([false, true])(
            'keeps the replacement anchor on Shift-click with line links enabled: %s',
            async (links) => {
                const { fixture, host, code } = await setUp();
                const viewport = getScrollbarViewport(fixture).getNativeElement();

                if (links) host.lineLink = ({ start }) => '#L' + start;
                host.selectedLines = { fileIndex: 0, start: 1, end: 3 };
                fixture.detectChanges();
                viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
                host.selectedLines = { fileIndex: 0, start: 1, end: 4 };
                fixture.detectChanges();
                code.children[1].dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
                fixture.detectChanges();
                expect(code.querySelector('.kbq-code-block__line_hovered')).toBe(links ? code.children[1] : null);
                expect(code.querySelector('.kbq-code-block__line_active')).toBe(links ? null : code.children[0]);
                pressLine(code, 2, { shiftKey: true });

                expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 4 });
            }
        );

        it('keeps the replacement anchor when appending text resets keyboard navigation', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();

            host.selectedLines = { fileIndex: 0, start: 1, end: 3 };
            fixture.detectChanges();
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            host.selectedLines = { fileIndex: 0, start: 1, end: 4 };
            fixture.detectChanges();
            host.files = [{ ...host.files[0], content: host.files[0].content + '\nconst e = 5;' }];
            fixture.detectChanges();
            await fixture.whenStable();
            layOutLines(code);
            pressLine(code, 2, { shiftKey: true });

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 4 });
        });

        it('keeps the anchor of a replacement range when moving before Shift+Space', async () => {
            const { fixture, host } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const press = (key: string, shiftKey = false) =>
                viewport.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey }));

            press('Enter');
            press(' ');
            press('End');
            host.selectedLines = { fileIndex: 0, start: 1, end: 4 };
            fixture.detectChanges();
            press('Home');
            press(' ', true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 1 });
        });

        it('repeats movement without repeating copy, selection or unchanged ranges at the boundary', async () => {
            const { fixture, host } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);
            const press = (key: string, repeat = false, shiftKey = false) =>
                viewport.dispatchEvent(new KeyboardEvent('keydown', { key, repeat, shiftKey, cancelable: true }));

            host.lineLink = ({ start }) => '#L' + start;
            fixture.detectChanges();
            press('Enter');
            expect(press('Enter', true)).toBe(false);
            expect(copy).not.toHaveBeenCalled();
            expect(host.selectedLines).toBeNull();
            press(' ');
            expect(press(' ', true)).toBe(false);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 1 });
            press('ArrowDown', true, true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 2 });
            press('End', false, true);
            const selection = host.selectedLines;

            press('ArrowDown', true, true);
            expect(host.selectedLines).toBe(selection);
        });

        it('pages by the visible height of the scrolling article across wrapped rows', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const article = fixture.nativeElement as HTMLElement;

            article.style.overflowY = 'auto';
            Object.defineProperty(article, 'clientHeight', { get: () => (article.isConnected ? 100 : 0) });
            Object.defineProperty(viewport, 'clientHeight', { get: () => (viewport.isConnected ? 260 : 0) });
            [0, 20, 220, 240].forEach((top, index) => {
                const row = code.children[index];

                Object.defineProperty(row, 'offsetTop', { get: () => (row.isConnected ? top : 0) });
            });
            const press = (key: string, shiftKey = false) =>
                viewport.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey }));

            press('Enter');
            press('PageDown', true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 2 });
            press('PageDown', true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 3 });
            press('PageUp', true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 2 });
        });

        it('moves from the last clicked line when shrinking a backwards selection', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();

            pressLine(code, 4);
            pressLine(code, 1, { shiftKey: true });
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true }));
            fixture.detectChanges();

            expect(code.querySelector('.kbq-code-block__line_active')).toBe(code.children[1]);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 2, end: 4 });
        });

        it('extends from the last clicked number and restores scrolling on Escape', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const press = (key: string, shiftKey = false) => {
                const event = new KeyboardEvent('keydown', { key, shiftKey, cancelable: true });

                viewport.dispatchEvent(event);

                return event.defaultPrevented;
            };

            pressLine(code, 1);
            expect(press('ArrowDown')).toBe(true);
            pressLine(code, 4, { shiftKey: true });
            expect(press('ArrowUp', true)).toBe(true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 3 });
            press('Escape');
            expect(press('ArrowDown')).toBe(false);

            pressLine(code, 2);
            press('Escape');
            expect(press('ArrowDown')).toBe(false);
        });

        it('should keep keyboard focus on the viewport and extend a range repeatedly', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = code.closest<HTMLElement>('.kbq-code-block__main')!;
            const press = (key: string, shiftKey = false) => {
                const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });

                viewport.dispatchEvent(event);
                fixture.detectChanges();

                return event.defaultPrevented;
            };

            viewport.focus();
            expect(press('ArrowDown')).toBe(false);
            expect(press('Enter')).toBe(true);
            press('ArrowDown', true);
            press('ArrowDown', true);
            expect(document.activeElement).toBe(viewport);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 3 });
            press('End');
            press(' ');
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 4, end: 4 });
            press('Home', true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 4 });
            expect(press('ArrowLeft')).toBe(false);
            expect(press('Escape')).toBe(true);
            expect(press('ArrowDown')).toBe(false);
            expect(code.querySelector('.kbq-code-block__line_active')).toBeNull();
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 4 });
            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('keeps the range on Enter without a line link and replaces it on Space', async () => {
            const { fixture, host, code } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const press = (key: string, shiftKey = false) =>
                viewport.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey }));

            host.files = [{ content: 'line\n'.repeat(8) }];
            fixture.detectChanges();
            await fixture.whenStable();

            press('Enter');
            for (let i = 0; i < 4; i++) press('ArrowDown', true);
            await fixture.whenStable();
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 5 });

            press('ArrowDown');
            press('ArrowDown');
            press('Enter');
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 5 });

            press(' ');
            await fixture.whenStable();
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 7, end: 7 });
            expect(getSelectedLines(code)).toEqual([false, false, false, false, false, false, true, false]);

            press(' ');
            expect(host.selectedLines).toBeNull();
        });

        it('extends from the anchor with Shift+Space and clears a single line with a second Space', async () => {
            const { fixture, host } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const press = (key: string, shiftKey = false) =>
                viewport.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey }));

            press('Enter');
            press(' ');
            press('End');
            press(' ', true);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 4 });
            press(' ');
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 4, end: 4 });
            press(' ');
            expect(host.selectedLines).toBeNull();
        });

        it('preserves the hovered link and copy confirmation when the link factory changes', async () => {
            const { fixture, host, code } = await setUp();
            const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);

            host.lineLink = ({ start }) => `#L${start}`;
            fixture.detectChanges();
            code.children[0].dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
            fixture.detectChanges();
            const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

            button.click();
            fixture.detectChanges();
            host.lineLink = ({ start }) => `#line-${start}`;
            fixture.detectChanges();

            expect(button.hidden).toBe(false);
            expect(button.querySelector('.kbq-check_16')).not.toBeNull();
            button.click();
            expect(copy).toHaveBeenLastCalledWith('#line-1');
        });

        it('keeps the confirmation for two seconds after the last successful copy of the same link', async () => {
            const { fixture, host, code } = await setUp();

            vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);
            host.lineLink = ({ start }) => '#L' + start;
            fixture.detectChanges();
            code.children[0].dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
            fixture.detectChanges();
            const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

            vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

            try {
                button.click();
                fixture.detectChanges();
                vi.advanceTimersByTime(1900);
                button.click();
                fixture.detectChanges();
                vi.advanceTimersByTime(100);
                fixture.detectChanges();
                expect(button.querySelector('.kbq-check_16')).not.toBeNull();
                vi.advanceTimersByTime(1900);
                fixture.detectChanges();
                expect(button.querySelector('.kbq-check_16')).toBeNull();
            } finally {
                vi.useRealTimers();
            }
        });

        it('announces author marks separately from the reader selection', async () => {
            const { fixture } = await setUp();
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();

            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            expect(announce.mock.calls.at(-1)?.[0]).not.toContain('Отмечено автором');
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
            expect(announce.mock.calls.at(-1)?.[0]).toContain('Отмечено автором');
            viewport.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
            expect(announce.mock.calls.at(-1)?.[0]).toMatch(/Отмечено автором.*1 \(2\)/);
        });

        it('resets copy feedback when Space changes the range on the same line', async () => {
            const { fixture, host } = await setUp();
            const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);
            const viewport = getScrollbarViewport(fixture).getNativeElement();
            const press = (key: string) => viewport.dispatchEvent(new KeyboardEvent('keydown', { key }));

            host.lineLink = ({ start, end }) => '#L' + start + '-L' + end;
            host.selectedLines = { fileIndex: 0, start: 1, end: 3 };
            fixture.detectChanges();
            const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

            press('Enter');
            press('Enter');
            await fixture.whenStable();
            expect(copy).toHaveBeenCalledWith('#L1-L3');
            expect(button.querySelector('.kbq-check_16')).not.toBeNull();

            host.selectedLines = { ...host.selectedLines };
            fixture.detectChanges();
            expect(button.querySelector('.kbq-check_16')).not.toBeNull();

            press(' ');
            await fixture.whenStable();
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 1, end: 1 });
            expect(button.querySelector('.kbq-check_16')).toBeNull();
            expect(button.getAttribute('aria-label')).toBe('Скопировать ссылку');
        });

        it('should reuse one link button and confirm only successful copies', async () => {
            const { fixture, host, code } = await setUp();
            const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);
            const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
            const buttons = () => fixture.nativeElement.querySelectorAll('.kbq-code-block__line-link');
            const hover = (index: number) => {
                code.children[index].dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
                fixture.detectChanges();
            };

            expect(buttons()).toHaveLength(0);
            host.lineLink = ({ start, end }) => `#L${start}-L${end}`;
            host.selectedLines = { fileIndex: 0, start: 1, end: 3 };
            fixture.detectChanges();
            hover(1);
            const button: HTMLButtonElement = buttons()[0];

            button.click();
            fixture.detectChanges();
            expect(copy).toHaveBeenCalledWith('#L1-L3');
            expect(announce).toHaveBeenCalledTimes(1);
            expect(button.querySelector('.kbq-check_16')).not.toBeNull();

            copy.mockReturnValueOnce(false);
            button.click();
            fixture.detectChanges();
            expect(button.querySelector('.kbq-check_16')).toBeNull();

            hover(3);
            expect(buttons()).toHaveLength(1);
            expect(buttons()[0]).toBe(button);
            expect(button.querySelector('.kbq-check_16')).toBeNull();
            copy.mockReturnValue(false);
            button.click();
            fixture.detectChanges();
            expect(copy).toHaveBeenLastCalledWith('#L4-L4');
            expect(announce).toHaveBeenCalledTimes(1);
            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 4, end: 4 });
            expect(button.querySelector('.kbq-check_16')).toBeNull();
            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('should find the numbers at the start of a right-to-left line', async () => {
            const { fixture, host, code } = await setUp();

            layOutLines(code, 'rtl');
            pressLine(code, 3, { clientX: LINE_START + 200 - (NUMBER_X - LINE_START) });
            await fixture.whenStable();

            expect(host.selectedLines).toEqual({ fileIndex: 0, start: 3, end: 3 });
        });
    });
});
