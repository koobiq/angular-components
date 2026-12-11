import { LowerCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, model } from '@angular/core';
import { KbqClampedList, KbqClampedListTrigger } from '@koobiq/components/clamped-text';
import { KbqLink } from '@koobiq/components/link';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Clamped-list
 */
@Component({
    selector: 'clamped-list-example',
    imports: [KbqClampedList, KbqClampedListTrigger, KbqLink, LowerCasePipe],
    template: `
        <div class="kbq-layout-margin-bottom-l kbq-layout-margin-top-l">
            <div
                #clampedList="kbqClampedList"
                kbqClampedList
                class="kbq-layout-row kbq-layout-wrap"
                [items]="countries()"
                [(isCollapsed)]="collapsed"
            >
                @for (item of clampedList.visibleItems(); track item) {
                    <div>
                        <span>
                            <span>{{ item }}</span>
                            @if (!$last) {
                                <span>,&nbsp;</span>
                            }
                        </span>
                    </div>
                }
                @if (clampedList.hasToggle()) {
                    @if (clampedList.isCollapsed()) {
                        <span>,</span>
                    }
                    <span>&nbsp;</span>
                    <a kbqClampedListTrigger kbqLink pseudo>
                        @if (clampedList.isCollapsed()) {
                            {{ clampedList.showMoreCompactCountText() | lowercase }}
                        } @else {
                            {{ clampedList.localeConfiguration().closeText }}
                        }
                    </a>
                }
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ClampedListExample {
    protected readonly collapsed = model(true);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly countries = computed(() => this.t().countries);
}
