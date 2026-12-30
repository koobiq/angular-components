import { DOCUMENT, Location, NgComponentOutlet } from '@angular/common';
import {
    afterEveryRender,
    afterNextRender,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    effect,
    ElementRef,
    inject,
    Injector,
    input,
    isSignal,
    linkedSignal,
    signal,
    type Type,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, map, type Observable, of, type Subscription } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    type KbqCodeBlockFile,
    type KbqCodeBlockLineSelection,
    KbqCodeBlockModule
} from '@koobiq/components/code-block';
import { kbqInjectNativeElement, KbqStateSavingService } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqLink } from '@koobiq/components/link';
import { KbqModalService } from '@koobiq/components/modal';
import { KbqSidepanelService } from '@koobiq/components/sidepanel';
import { KbqSkeleton } from '@koobiq/components/skeleton';
import { KbqToastService } from '@koobiq/components/toast';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { EXAMPLE_COMPONENTS } from '@koobiq/docs-examples';
import { DocsLocaleState } from 'src/app/services/locale';
import {
    DOCS_CODE_EXAMPLE_PARAM,
    DOCS_CODE_FILE_PARAM,
    DOCS_CODE_LINES_PARAM,
    DOCS_WITHOUT_CODE_LINES
} from '../../constants/code-lines';
import { docsExamplePageUrl } from '../../constants/example-page';
import { DocsDocumentLoader } from '../../services/document-loader';
import { DocsFullscreenService } from '../../services/fullscreen';
import { docsNormalizePath } from '../stackblitz/normalize-path';
import { DocsStackblitzButtonComponent } from '../stackblitz/stackblitz-button';
import { docsLocalizeExampleSource } from './localize-example-source';

/** Preferred order for source tabs of an example displayed in the viewer. */
const preferredExampleFileOrder = ['HTML', 'TS', 'l10n', 'CSS', 'SCSS'];

const l10nImportFileName = 'l10n.ts';

interface ExampleFileData {
    filename: string;
    content: string;
    language: string;
}

/** Lines of the source of an example, from the first to the last. */
type DocsCodeLines = [first: number, last: number];

/** Loads the class of an example that cannot render on the server, so the page does not carry its code. */
export interface DocsExampleLoader {
    load(): Promise<Type<unknown>>;
}

const isLoader = (component: Type<unknown> | DocsExampleLoader): component is DocsExampleLoader =>
    typeof component !== 'function';

@Component({
    selector: 'docs-live-example-viewer',
    imports: [
        DocsStackblitzButtonComponent,
        KbqLink,
        KbqCodeBlockModule,
        NgComponentOutlet,
        KbqButtonModule,
        KbqToolTipModule,
        KbqIconModule,
        KbqSkeleton
    ],
    templateUrl: './docs-live-example-viewer.html',
    styleUrl: './docs-live-example-viewer.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'docs-live-example-viewer kbq-markdown kbq-markdown_size_big kbq-markdown_use-visited'
    }
})
export class DocsLiveExampleViewerComponent extends DocsLocaleState {
    private readonly documentLoader = inject(DocsDocumentLoader);
    private readonly cdr = inject(ChangeDetectorRef);
    private readonly host = kbqInjectNativeElement();
    private readonly fullscreen = inject(DocsFullscreenService);
    private readonly sidepanelService = inject(KbqSidepanelService, { optional: true });
    private readonly modalService = inject(KbqModalService, { optional: true });
    private readonly toastService = inject(KbqToastService, { optional: true });
    private readonly injector = inject(Injector);
    private readonly stateSaving = inject(KbqStateSavingService);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);

    /**
     * Key of the example to display, resolved against `EXAMPLE_COMPONENTS`. Pages pass only keys the catalogue has:
     * their compiler fails the build on any other.
     */
    readonly example = input.required<string>();
    readonly occurrence = input(1);

    /**
     * Class of the example component, or the loader of an example that cannot render on the server. That one is
     * loaded once the page has rendered in the browser; until then a skeleton holds its place, on the server too,
     * so hydration finds the same markup.
     */
    readonly component = input.required<Type<unknown> | DocsExampleLoader>();

    /** Shows authored Markdown only on pages that explicitly request it. */
    readonly showMarkdownSource = input(false);

    /** Code to mark in the source of the example, wherever it occurs: what the section that shows it is about. */
    readonly marks = input<readonly string[]>([]);

    private readonly linkId = computed(() =>
        this.occurrence() === 1 ? this.example() : `${this.example()}:${this.occurrence()}`
    );

    /** The source files of the example, once they have loaded. */
    private readonly sourceFiles = signal<KbqCodeBlockFile[]>([]);
    private sourceRequest?: Subscription;
    private readonly queryParams = toSignal(this.route.queryParamMap, { requireSync: true });

    /** The file, by its tab, and the lines of the source that the address names, when it names this example. */
    private readonly linkedLines = computed(
        () => {
            const params = this.queryParams();

            if (params.get(DOCS_CODE_EXAMPLE_PARAM) !== this.linkId()) return null;

            const lines = this.parseLines(params.get(DOCS_CODE_LINES_PARAM));

            return lines ? { example: this.linkId(), file: params.get(DOCS_CODE_FILE_PARAM), lines } : null;
        },
        {
            // Changing the examples language keeps the same link and must leave the reader where they are.
            equal: (a, b) =>
                a?.example === b?.example &&
                a?.file === b?.file &&
                a?.lines[0] === b?.lines[0] &&
                a?.lines[1] === b?.lines[1]
        }
    );

    /** The source files, with the code of `marks` marked in those that have it. */
    readonly files = computed(() =>
        this.codeFiles().map((file) => {
            const markedText = this.marks().filter((mark) => file.content.includes(mark));

            return markedText.length ? { ...file, markedText } : file;
        })
    );

    /** Index of the source file the address names, or `-1`. */
    private readonly linkedFileIndex = computed(() => {
        const link = this.linkedLines();

        return link ? this.files().findIndex((file) => this.fileKey(file) === link.file) : -1;
    });

    protected readonly isSourceShown = signal(false);
    protected readonly selectedLines = computed<KbqCodeBlockLineSelection | null>(() => {
        const fileIndex = this.linkedFileIndex();
        const lines = this.linkedLines()?.lines;

        return fileIndex >= 0 && lines ? { fileIndex, start: lines[0], end: lines[1] } : null;
    });

    /**
     * The source file on screen: the one the address names, or else the first one with marked code, until the reader
     * picks another.
     */
    protected readonly activeFileIndex = linkedSignal({
        source: () => ({
            linked: this.linkedFileIndex(),
            marked: this.files().findIndex(({ markedText }) => markedText),
            files: this.sourceFiles()
        }),
        computation: ({ linked, marked, files }, previous): number => {
            if (linked >= 0) return linked;

            // An address that stops naming a file leaves the reader on the one they are reading, in the same files.
            if (files === previous?.source.files) return previous.value;

            return Math.max(marked, 0);
        }
    });

    private readonly location = inject(Location);
    private readonly document = inject(DOCUMENT);

    private readonly sourceCode = viewChild<unknown, ElementRef<HTMLElement>>('sourceCode', { read: ElementRef });
    readonly exampleElement = viewChild.required<ElementRef<HTMLElement>>('exampleElement');
    private readonly exampleOutlet = viewChild(NgComponentOutlet);

    /** The lines the reader has selected last: the address that names them next does not scroll to them. */
    private sharedLines: string | null = null;

    /** Set while the source scrolls to the lines the address names once they are marked. */
    private scrollsToLinkedLines = false;

    /** Set to `false` by `reload()` to tear the example down. */
    private readonly isExampleAttached = signal(true);

    /** Class of an example given as a loader, once it has loaded. */
    private readonly loadedComponent = signal<Type<unknown> | null>(null);

    /** Set when the loader rejects, so a chunk that never arrives does not leave the reader waiting. */
    private readonly hasFailedToLoad = signal(false);
    private readonly codeFiles = computed<KbqCodeBlockFile[]>(() => {
        const files = this.sourceFiles();
        const instance = this.exampleOutlet()?.componentInstance;

        if (!this.showMarkdownSource() || !instance || !('markdownSource' in instance)) return files;

        const source = instance.markdownSource;
        const content = isSignal(source) ? source() : null;
        const translations = 't' in instance && isSignal(instance.t) ? instance.t() : null;

        return typeof content === 'string'
            ? [
                  { filename: 'MDX', language: 'markdown', content },
                  ...files.map((file) => ({
                      ...file,
                      content:
                          file.language === 'TS' && translations && typeof translations === 'object'
                              ? docsLocalizeExampleSource(file.content, translations)
                              : file.content
                  }))
              ]
            : files;
    });

    /** Data for the currently selected example: the example-page routes only accept a known example id. */
    readonly exampleData = computed(() => EXAMPLE_COMPONENTS[this.example()]!);
    protected readonly exampleId = computed(() => this.exampleData().selector.replace('-example', ''));

    /**
     * A plain `href` rather than a `routerLink`: the router does not open a new tab, and before hydration event
     * replay would swallow the click on a router link.
     */
    protected readonly examplePageUrl = computed(() => docsExamplePageUrl(this.example()));

    /** Whether the example waits for its class to load, which a skeleton shows. */
    protected readonly isLoading = computed(
        () => isLoader(this.component()) && !this.loadedComponent() && !this.hasFailedToLoad()
    );

    /** Component type for the current example. */
    protected readonly exampleComponentType = computed(() => {
        const component = this.component();

        if (!this.isExampleAttached()) return null;

        return isLoader(component) ? this.loadedComponent() : component;
    });
    protected readonly fullscreenAvailable = this.fullscreen.available;
    protected readonly fullscreenResolved = this.fullscreen.resolved;
    protected readonly isFullscreen = computed(() => this.fullscreen.element() === this.host);

    constructor() {
        super();

        // Render hooks do not run on the server, which leaves an example given as a loader to the browser.
        afterNextRender(() => this.loadComponent());

        // After hydration, which the source shown would not find in the markup of the server.
        afterNextRender(() => this.followLinkedLines());

        afterEveryRender(() => {
            if (!this.scrollsToLinkedLines || !this.files().length) return;

            const selection = this.selectedLines();
            const code = this.sourceCode()?.nativeElement.querySelector('code');

            // Markdown can render before the linked HTML or TypeScript file arrives.
            if (!selection && !this.sourceFiles().length) return;

            // The source is initially plain text. Once rows exist, a missing range will never appear.
            if (selection && !code?.children.length) return;

            this.scrollsToLinkedLines = false;
            const line = selection && code?.children.item(selection.start - 1);

            if (line?.classList.contains('kbq-code-block__line_selected')) {
                line.scrollIntoView({ block: 'center', behavior: 'instant' });
            }
        });

        // A late response for the previous example must not replace or hide the current source.
        effect((onCleanup) => {
            this.example();

            untracked(() => this.resetExample());
            onCleanup(() => this.sourceRequest?.unsubscribe());
        });
    }

    toggleSourceView() {
        this.isSourceShown.update((isShown) => !isShown);

        // On demand rather than with the example: fetched while rendering on the server, the sources
        // would be serialized into the page by the HTTP transfer cache.
        if (this.isSourceShown() && this.sourceFiles().length === 0) {
            this.generateExampleTabs();
        }

        if (!this.isSourceShown() && this.linkedLines()) {
            this.sharedLines = null;
            this.navigateToLines(null);
        }
    }

    protected readonly lineLink = (selection: KbqCodeBlockLineSelection): string => {
        const url = this.router.serializeUrl(this.linesUrl(selection));

        return new URL(this.location.prepareExternalUrl(url), this.document.baseURI).href;
    };

    protected shareLines(selection: KbqCodeBlockLineSelection | null): void {
        if (!selection && !this.linkedLines()) return;

        this.sharedLines =
            selection && this.linkKey(this.files()[selection.fileIndex], [selection.start, selection.end]);
        this.scrollsToLinkedLines = false;
        this.navigateToLines(selection);
    }

    /**
     * Shows the source of the example when the address names lines of it, and scrolls to them, unless the reader has
     * just selected them.
     */
    private followLinkedLines(): void {
        effect(
            () => {
                const link = this.linkedLines();

                const shared = this.sharedLines;

                this.sharedLines = null;
                this.scrollsToLinkedLines = false;
                if (!link) return;

                untracked(() => {
                    const file = this.files()[this.linkedFileIndex()];

                    if (this.linkKey(file, link.lines) === shared) return;

                    this.scrollsToLinkedLines = true;

                    if (!this.isSourceShown()) this.toggleSourceView();
                    else if (!this.sourceFiles().length) this.generateExampleTabs();
                });
            },
            { injector: this.injector }
        );
    }

    private navigateToLines(selection: KbqCodeBlockLineSelection | null): void {
        void this.router.navigateByUrl(this.linesUrl(selection), { replaceUrl: true });
    }

    private linesUrl(selection: KbqCodeBlockLineSelection | null) {
        return this.router.createUrlTree([], {
            relativeTo: this.route,
            queryParams: selection
                ? {
                      [DOCS_CODE_EXAMPLE_PARAM]: this.linkId(),
                      [DOCS_CODE_FILE_PARAM]: this.fileKey(this.files()[selection.fileIndex]),
                      [DOCS_CODE_LINES_PARAM]: this.formatLines([selection.start, selection.end])
                  }
                : DOCS_WITHOUT_CODE_LINES,
            queryParamsHandling: 'merge'
        });
    }

    /** Lines as the address names them: `12` or `12-14`. */
    private parseLines(value: string | null): DocsCodeLines | null {
        const match = value?.match(/^([1-9]\d*)(?:-([1-9]\d*))?$/);

        if (!match) return null;

        const first = Number(match[1]);
        const last = Number(match[2] ?? match[1]);

        return [Math.min(first, last), Math.max(first, last)];
    }

    private formatLines([first, last]: DocsCodeLines): string {
        return first === last ? `${first}` : `${first}-${last}`;
    }

    // TS and l10n both contain TypeScript. Use the tab label unless the single file has no tab.
    private fileKey(file: KbqCodeBlockFile | undefined): string | undefined {
        return (file?.filename || file?.language)?.toLowerCase();
    }

    private linkKey(file: KbqCodeBlockFile | undefined, lines: DocsCodeLines): string {
        return `${this.linkId()}:${this.fileKey(file)}:${this.formatLines(lines)}`;
    }

    protected toggleFullscreen(): Promise<void> {
        return this.fullscreen.toggle(this.host);
    }

    protected reload(): void {
        // Before the example is torn down, because destroying it unregisters the components below. A
        // component that persists would otherwise restore the state this button just promised to reset.
        this.clearPersistedExampleState(this.exampleElement().nativeElement);

        // Checking the view in between destroys the example, so attaching it again creates a new instance.
        this.isExampleAttached.set(false);
        this.cdr.detectChanges();

        this.sidepanelService?.closeAll();
        this.modalService?.closeAll();
        this.toastService?.toasts.forEach(({ instance }) => this.toastService?.hide(instance.id));

        this.isExampleAttached.set(true);
    }

    /**
     * Removes what the components inside this example have persisted, so "reset state" really resets it.
     *
     * Scoped to the example's own element: the documentation site persists state of its own, and the
     * other examples on the page are nobody's business here. A component that persists through a service
     * rather than a host element — a sidepanel, which reports a `null` host — cannot be located this way
     * and keeps its entry; those examples carry a reset button of their own.
     */
    private clearPersistedExampleState(exampleHost: HTMLElement): void {
        this.stateSaving
            .components()
            .filter(({ host }) => !!host && exampleHost.contains(host))
            .forEach((ref) => ref.clear());
    }

    /** Rebuilds the shown source tabs of the example. */
    private resetExample(): void {
        this.sourceFiles.set([]);

        if (this.isSourceShown()) {
            this.generateExampleTabs();
        }
    }

    private loadComponent(): void {
        const component = this.component();

        if (!isLoader(component)) return;

        component
            .load()
            .then((type) => this.loadedComponent.set(type))
            .catch((error) => {
                // The chunk of an example is gone after a deploy, for one. Drop the skeleton and `aria-busy`
                // rather than announce "busy" to a screen reader for as long as the page stays open.
                this.hasFailedToLoad.set(true);
                console.error(`Could not load example '${this.example()}': ${error}`);
            });
    }

    /** Fetches the files for the source tabs in the viewer. */
    private generateExampleTabs() {
        const exampleData = this.exampleData();

        if (!exampleData || (this.sourceRequest && !this.sourceRequest.closed)) return;

        const docsContentPath = `docs-content/examples-source/${exampleData.packagePath}`;
        const { localImportFiles } = exampleData;

        // Markdown examples inline the active translation in TS and can show local styles.
        const tabImports = this.showMarkdownSource()
            ? localImportFiles.filter((file) => file !== l10nImportFileName && !file.endsWith('/i18n/index.ts'))
            : localImportFiles.filter((file) => file === l10nImportFileName);
        const sourceFileNames = new Set([...exampleData.files, ...tabImports]);
        const observables = Array.from(sourceFileNames, (fileName) => {
            const importPath = docsNormalizePath(`${docsContentPath}/${fileName}`);
            const file$ = this.fetchCode(importPath).pipe(map((content) => this.toExampleFileData(fileName, content)));

            // A failed l10n fetch must not blank the example's own HTML/TS/CSS tabs.
            return fileName === l10nImportFileName
                ? file$.pipe(catchError(() => of(this.toExampleFileData(fileName, ''))))
                : file$;
        });

        this.sourceRequest = forkJoin(observables).subscribe({
            next: (results: ExampleFileData[]) => {
                results.sort(
                    (a, b) =>
                        preferredExampleFileOrder.indexOf(a.filename) - preferredExampleFileOrder.indexOf(b.filename)
                );

                // Assign rather than append: showing the source again for the same example would
                // otherwise duplicate every source tab.
                this.sourceFiles.set(this.prepareCodeFiles(results));
            },
            error: (error: unknown) => {
                // Keep authored Markdown visible. Otherwise let the reader reopen the same URL to retry.
                if (!this.files().length) this.isSourceShown.set(false);
                console.error('Error fetching the files', error);
            }
        });
    }

    private toExampleFileData(fileName: string, content: string): ExampleFileData {
        if (fileName === l10nImportFileName) {
            return { filename: 'l10n', content, language: 'typescript' };
        }

        const tabLabel = this.determineLanguage(fileName);

        return { filename: tabLabel, content, language: tabLabel };
    }

    /**
     * Determines the programming language from the file extension.
     * @param fileName The name of the file, including its extension.
     * @returns The uppercase string representing the programming language.
     */
    private determineLanguage(fileName: string): string {
        const extension = fileName.split('.').pop();

        switch (extension) {
            case 'ts':
                return 'TS';
            case 'html':
                return 'HTML';
            case 'css':
                return 'CSS';
            case 'scss':
                return 'SCSS';
            default:
                return 'Unknown';
        }
    }

    /** Fetches the content of a file from the specified import path. */
    private fetchCode(importPath: string): Observable<string> {
        return this.documentLoader.get(importPath);
    }

    private prepareCodeFiles(codeFiles: ExampleFileData[]) {
        const filteredFiles = codeFiles.filter((file) => file.content);

        if (filteredFiles.length === 1 && !this.showMarkdownSource()) {
            /* If there is only one non-empty document in the example, then show the block without tabs */
            filteredFiles[0]!.filename = '';
        }

        return filteredFiles;
    }
}
