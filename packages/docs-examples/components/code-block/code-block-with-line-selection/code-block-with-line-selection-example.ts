import { FocusMonitor } from '@angular/cdk/a11y';
import { afterNextRender, ChangeDetectionStrategy, Component, inject, Injector, signal } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import {
    type KbqCodeBlockFile,
    kbqCodeBlockHighlightJsConfigProvider,
    type KbqCodeBlockLineSelection,
    KbqCodeBlockModule
} from '@koobiq/components/code-block';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Code-block with line selection
 */
@Component({
    selector: 'code-block-with-line-selection-example',
    imports: [KbqButtonModule, KbqCodeBlockModule],
    template: `
        <kbq-code-block canSelectLines lineNumbers [files]="files" [(selectedLines)]="selectedLines" />

        @let selection = selectedLines();
        <div class="layout-row layout-align-space-between-center layout-margin-top-m">
            <span #status tabindex="-1">
                {{ selection ? t().selectedLines(selection.start, selection.end) : t().noSelection }}
            </span>
            <button
                kbq-button
                type="button"
                color="theme"
                kbqStyle="transparent"
                [disabled]="!selection"
                (click)="reset(status, $event)"
            >
                {{ t().reset }}
            </button>
        </div>
    `,
    providers: [
        kbqCodeBlockHighlightJsConfigProvider({
            languages: {
                json: () => import('highlight.js/lib/languages/json')
            }
        })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CodeBlockWithLineSelectionExample {
    private readonly injector = inject(Injector);
    private readonly focusMonitor = inject(FocusMonitor);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly selectedLines = signal<KbqCodeBlockLineSelection | null>(null);
    protected readonly files: KbqCodeBlockFile[] = [
        {
            filename: 'incident.json',
            language: 'json',
            content: `{
    "id": "INC-2048",
    "severity": "critical",
    "rule": "Brute-force login",
    "source": "203.0.113.15",
    "attempts": 312,
    "status": "open"
}`,
            markedLines: [3],
            markedText: ['critical']
        },
        {
            filename: 'events.log',
            content: `09:00:04 Login failed
09:00:05 Login failed
09:00:06 Account locked`,
            markedLines: ['locked']
        }
    ];

    protected reset(status: HTMLElement, event: MouseEvent): void {
        this.selectedLines.set(null);
        afterNextRender(() => this.focusMonitor.focusVia(status, event.detail ? 'mouse' : 'keyboard'), {
            injector: this.injector
        });
    }
}
