import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import type { KbqMarkdownSize } from '@koobiq/components/markdown';
import { KbqNativeScrollbar } from '@koobiq/components/scrollbar';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Prepared HTML with a wide table */
@Component({
    selector: 'markdown-prepared-html-example',
    imports: [FormsModule, KbqButtonToggleModule, KbqNativeScrollbar],
    template: `
        <kbq-button-toggle-group class="layout-margin-bottom-l" [aria-label]="t().sizeLabel" [(ngModel)]="size">
            <kbq-button-toggle value="normal">Normal</kbq-button-toggle>
            <kbq-button-toggle value="big">Big</kbq-button-toggle>
        </kbq-button-toggle-group>
        <div class="kbq-markdown" [class.kbq-markdown_size_big]="size() === 'big'">
            <div
                class="kbq-markdown__table-scroll"
                kbqNativeScrollbar
                tabindex="0"
                role="region"
                [attr.aria-label]="t().tableLabel"
            >
                <table class="kbq-markdown__table example-wide-table">
                    <thead class="kbq-markdown__thead">
                        <tr class="kbq-markdown__tr">
                            @for (column of t().columns; track $index) {
                                <th class="kbq-markdown__th" scope="col">{{ column }}</th>
                            }
                        </tr>
                    </thead>
                    <tbody class="kbq-markdown__tbody">
                        @for (row of t().rows; track $index) {
                            <tr class="kbq-markdown__tr">
                                @for (cell of row; track $index) {
                                    <td class="kbq-markdown__td">{{ cell }}</td>
                                }
                            </tr>
                        }
                    </tbody>
                </table>
            </div>
        </div>
    `,
    styleUrl: './markdown-prepared-html-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarkdownPreparedHtmlExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly size = signal<KbqMarkdownSize>('normal');
}
