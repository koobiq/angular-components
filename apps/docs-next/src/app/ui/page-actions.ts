import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import { catchError, of, startWith, switchMap } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import { KBQ_WINDOW } from '@koobiq/components/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqLinkModule } from '@koobiq/components/link';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { docsGetPageMarkdownPath, docsHasMarkdown } from '../../../../docs/src/app/page-paths';
import { docsGetItems } from '../../../../docs/src/app/structure';
import { DOCS_NEXT_GUIDE_SOURCES } from '../data/sections';
import { DocsNextSiteState } from '../services/site-state';

/** The MCP server of the docs, as editors install it from a link (packages/mcp). */
const MCP_SERVER = { command: 'npx', args: ['-y', '@koobiq/mcp'] };

/** Copy the active article tab as Markdown, or open related resources. */
@Component({
    selector: 'docs-next-page-actions',
    imports: [KbqButtonModule, KbqDropdownModule, KbqIconModule, KbqLinkModule, KbqToolTipModule],
    template: `
        @if (state.isMobile()) {
            <button
                kbqLink
                pseudo
                class="docs-next-page-actions__link"
                type="button"
                [disabled]="!markdown()"
                (click)="copy()"
            >
                <i kbq-icon="kbq-square-multiple-o_16"></i>
                {{ copied() ? state.t('copied') : state.t('copyPage') }}
            </button>
        } @else {
            <button
                type="button"
                kbq-button
                class="docs-next-page-actions__copy"
                color="contrast"
                kbqStyle="transparent"
                [disabled]="!markdown()"
                (click)="copy()"
            >
                <span class="docs-next-icon-swap" kbqButtonPrefix [attr.data-swapped]="copied() ? '' : null">
                    <i kbq-icon="kbq-square-multiple-o_16" class="docs-next-icon-swap__from"></i>
                    <i kbq-icon="kbq-check_16" class="docs-next-icon-swap__to"></i>
                </span>
                <span class="docs-next-page-actions__label">
                    {{ copied() ? state.t('copied') : state.t('copyPage') }}
                </span>
            </button>
        }

        @let actionColor = state.isMobile() ? 'theme' : 'contrast';
        @if (githubUrl(); as url) {
            <a
                kbq-button
                kbqStyle="transparent"
                rel="noopener noreferrer"
                target="_blank"
                [color]="actionColor"
                [attr.aria-label]="state.t('codeOnGithub')"
                [href]="url"
                [kbqTooltip]="state.t('codeOnGithub')"
            >
                <i kbq-icon="kbq-github_16"></i>
            </a>
        }
        <button
            type="button"
            kbq-button
            class="docs-next-page-actions__more"
            kbqStyle="transparent"
            [color]="actionColor"
            [attr.aria-label]="state.t('pageActions')"
            [style.--kbq-dropdown-trigger-default-icon-color]="state.isMobile() ? 'var(--kbq-icon-theme)' : null"
            [kbqDropdownTriggerFor]="menu"
        >
            <i kbq-icon="kbq-ellipsis-vertical_16"></i>
        </button>

        <kbq-dropdown #menu="kbqDropdown" xPosition="before">
            @if (markdownPath(); as path) {
                <a kbq-dropdown-item [href]="path">{{ state.t('viewMarkdown') }}</a>
            }
            <a
                kbq-dropdown-item
                rel="noopener noreferrer"
                target="_blank"
                [href]="aiUrl('https://chatgpt.com/?hints=search&q=')"
            >
                {{ state.t('openInChatGpt') }}
            </a>
            <a kbq-dropdown-item rel="noopener noreferrer" target="_blank" [href]="aiUrl('https://claude.ai/new?q=')">
                {{ state.t('openInClaude') }}
            </a>
            <a kbq-dropdown-item [href]="grokBuildUrl">{{ state.t('addToGrokBuild') }}</a>
            <a kbq-dropdown-item [href]="vsCodeUrl">{{ state.t('addToVsCode') }}</a>
        </kbq-dropdown>
    `,
    styles: `
        .docs-next-page-actions__link {
            display: inline-flex;
            align-items: center;
            gap: var(--kbq-size-s);
            margin-inline-end: auto;
            padding: 0;
            border: none;
            background: none;
            font-size: var(--kbq-typography-text-normal-font-size);
            line-height: var(--kbq-typography-text-normal-line-height);
            cursor: pointer;
        }

        :host {
            display: inline-flex;
            align-items: center;
            gap: var(--kbq-size-3xs);
        }

        :host(.docs-next-page-actions_without-tabs) {
            display: flex;
        }

        /* Beside the tabs, the row can be too narrow for them and the label together: "Copy" then keeps the icon, the
           size of the buttons next to it. The label stays for assistive technology. */
        @container docs-next-page-bar (max-width: 500px) {
            :host(:not(.docs-next-page-actions_without-tabs)) {
                .docs-next-page-actions__copy {
                    width: var(--kbq-size-3xl);
                    min-width: 0;
                    padding: 0;
                    justify-content: center;
                }

                .docs-next-icon-swap {
                    margin: 0;
                }

                .docs-next-page-actions__label {
                    position: absolute;
                    width: 1px;
                    height: 1px;
                    overflow: hidden;
                    clip-path: inset(50%);
                    white-space: nowrap;
                }
            }
        }

        :host(.docs-next-page-actions_without-tabs) .docs-next-page-actions__copy ~ .docs-next-page-actions__more {
            margin-inline-start: auto;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '[class.docs-next-page-actions_without-tabs]': '!withTabs()' }
})
export class DocsNextPageActions {
    protected readonly state = inject(DocsNextSiteState);
    private readonly window = inject(KBQ_WINDOW);
    private readonly sanitizer = inject(DomSanitizer);

    private readonly location = this.window.location;

    // Constant links to editors, whose schemes the sanitizer would otherwise turn into `unsafe:`.
    protected readonly grokBuildUrl = this.sanitizer.bypassSecurityTrustUrl(
        `cursor://anysphere.cursor-deeplink/mcp/install?name=koobiq&config=${encodeURIComponent(this.window.btoa(JSON.stringify(MCP_SERVER)))}`
    );
    protected readonly vsCodeUrl = this.sanitizer.bypassSecurityTrustUrl(
        `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: 'koobiq', ...MCP_SERVER }))}`
    );
    private readonly http = inject(HttpClient);

    /** Source of a component on GitHub; other pages have none. */
    readonly githubUrl = input<string>();

    /** Whether the tabs stand in the same row, which puts the actions to their right. */
    readonly withTabs = input(false);

    private resetTimer?: ReturnType<typeof setTimeout>;

    protected readonly markdownPath = computed(() => {
        const [section, page, tab] = this.state.rest();

        if (!page) return undefined;

        // A guide can have a different slug in the unified docs. Its MDX file names the original item.
        const id =
            section === 'components'
                ? this.state.component()?.angular
                : DOCS_NEXT_GUIDE_SOURCES[page]?.split('/').at(-1)?.split('.')[0];
        const item = docsGetItems().find((candidate) => candidate.id === id);

        return item && docsHasMarkdown(item) ? docsGetPageMarkdownPath(item, tab, this.state.locale()) : undefined;
    });
    protected readonly markdown = toSignal(
        toObservable(this.markdownPath).pipe(
            switchMap((path) =>
                path
                    ? this.http.get(path, { responseType: 'text' }).pipe(
                          startWith(undefined),
                          catchError(() => of(undefined))
                      )
                    : of(undefined)
            )
        )
    );
    protected readonly copied = signal(false);

    constructor() {
        inject(DestroyRef).onDestroy(() => clearTimeout(this.resetTimer));
    }

    protected async copy(): Promise<void> {
        const clipboard = this.window.navigator.clipboard;
        const markdown = this.markdown();

        if (!clipboard || !markdown) return;

        try {
            await clipboard.writeText(markdown);
        } catch {
            // The browser refused the clipboard, so there is nothing to confirm.
            return;
        }

        this.copied.set(true);
        clearTimeout(this.resetTimer);
        this.resetTimer = setTimeout(() => this.copied.set(false), 2000);
    }

    /** The address of the page and a short request, as shadcn passes them. */
    protected aiUrl(base: string): string {
        const request =
            this.state.locale() === 'ru'
                ? `Прочитай ${this.location.href} и ответь на вопросы по этой странице документации Koobiq.`
                : `Read ${this.location.href} and answer questions about this page of the Koobiq docs.`;

        return base + encodeURIComponent(request);
    }
}
