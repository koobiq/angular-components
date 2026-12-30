import { NgComponentOutlet, NgOptimizedImage } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    isSignal,
    signal,
    viewChild
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, from, map, of, startWith, switchMap } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import { type KbqCodeBlockFile, KbqCodeBlockModule } from '@koobiq/components/code-block';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqLinkModule } from '@koobiq/components/link';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { loadExampleComponent } from '../../../../../packages/docs-examples/loader';
import { docsLocalizeExampleSource } from '../../../../docs/src/app/components/live-example-viewer/localize-example-source';
import { DocsNextContent, type DocsNextExampleFile } from '../services/content';
import { DocsNextSiteState } from '../services/site-state';

const LANGUAGES: Record<string, string> = { ts: 'typescript', html: 'html', css: 'css', scss: 'scss' };

/**
 * The live component and its source files load separately so viewing an example does not fetch its code.
 */
@Component({
    selector: 'docs-next-example-frame',
    imports: [
        NgComponentOutlet,
        NgOptimizedImage,
        KbqButtonModule,
        KbqCodeBlockModule,
        KbqIconModule,
        KbqLinkModule,
        KbqToolTipModule
    ],
    templateUrl: './example-frame.html',
    styleUrl: './example-frame.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextExampleFrame {
    protected readonly state = inject(DocsNextSiteState);
    private readonly content = inject(DocsNextContent);

    readonly exampleId = input.required<string>();
    readonly exampleTitle = input.required<string>();
    readonly marks = input<string[]>();
    readonly showMarkdownSource = input<boolean>();

    /** Where the source files of the example are loaded from, when its page has them. */
    readonly sources = input<string>();

    private readonly liveId = computed(() =>
        this.state.framework() === 'angular' && this.sources() ? this.exampleId() : undefined
    );

    protected readonly example = toSignal(
        toObservable(this.liveId).pipe(
            switchMap((id) =>
                id
                    ? from(loadExampleComponent(id)).pipe(
                          map((component) => component ?? null),
                          catchError(() => of(null)),
                          startWith(undefined)
                      )
                    : of(undefined)
            )
        )
    );

    private readonly outlet = viewChild(NgComponentOutlet);

    private readonly files = signal<DocsNextExampleFile[]>([]);

    protected readonly codeVisible = signal(false);

    /** The source files are on their way after the code was asked for. */
    protected readonly codeLoading = signal(false);
    protected readonly codeFiles = computed<KbqCodeBlockFile[]>(() => {
        const files = this.files().map(({ name, content }) => ({
            filename: name,
            content,
            language: LANGUAGES[name.split('.').at(-1) ?? ''] ?? 'plaintext'
        }));
        const instance = this.outlet()?.componentInstance;

        if (
            this.showMarkdownSource() &&
            instance &&
            'markdownSource' in instance &&
            isSignal(instance.markdownSource)
        ) {
            const markdown = instance.markdownSource();

            if (typeof markdown === 'string') {
                files.unshift({ filename: 'MDX', language: 'markdown', content: markdown });
                const translations = 't' in instance && isSignal(instance.t) ? instance.t() : null;

                if (translations && typeof translations === 'object') {
                    for (const file of files) {
                        if (file.language === 'typescript') {
                            file.content = docsLocalizeExampleSource(file.content, translations);
                        }
                    }
                }
            }
        }

        return files.map((file) => {
            const markedText = this.marks()?.filter((mark) => file.content.includes(mark));

            return markedText?.length ? { ...file, markedText } : file;
        });
    });
    protected readonly initialFileIndex = computed(() =>
        Math.max(
            0,
            this.codeFiles().findIndex(({ markedText }) => markedText?.length)
        )
    );

    protected toggleCode(): void {
        this.codeVisible.update((visible) => !visible);

        if (this.codeVisible()) this.loadFiles();
    }

    /** Starts the load of the source files when the pointer or the focus comes to "Show code", so they may be there when it is pressed. */
    protected loadFiles(): void {
        const sources = this.sources();

        if (!sources || this.files().length) return;

        this.codeLoading.set(true);
        this.content.loadExampleSources(sources).subscribe((files) => {
            this.files.set(files?.[this.exampleId()] ?? []);
            this.codeLoading.set(false);
        });
    }
}
