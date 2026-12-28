import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    inject,
    signal
} from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqContentPanelModule } from '@koobiq/components/content-panel';
import { kbqInjectNativeElement } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Docked content panel */
@Component({
    selector: 'content-panel-docked-example',
    imports: [KbqButtonModule, KbqContentPanelModule, KbqIconModule],
    template: `
        <kbq-content-panel-container
            #panel="kbqContentPanelContainer"
            docked
            opened
            [minWidth]="minWidth()"
            [width]="240"
            [maxWidth]="maxWidth()"
            [useStateSaving]="false"
        >
            <div class="kbq-layout-row kbq-layout-align-center-center kbq-layout-fill">
                <button
                    kbq-button
                    type="button"
                    [attr.aria-expanded]="panel.isOpened()"
                    [attr.aria-label]="t().toggle"
                    (click)="panel.toggle()"
                >
                    @if (compact() && panel.isOpened()) {
                        <i kbq-icon="kbq-chevron-right_16" aria-hidden="true"></i>
                    } @else {
                        {{ t().toggle }}
                    }
                </button>
            </div>

            <kbq-content-panel>
                <kbq-content-panel-header>
                    <div kbqContentPanelHeaderTitle>{{ t().title }}</div>
                </kbq-content-panel-header>
                <kbq-content-panel-body>{{ t().description }}</kbq-content-panel-body>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `,
    styles: `
        :host {
            display: block;
            height: 400px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContentPanelDockedExample {
    private readonly containerWidth = signal(624);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly compact = computed(() => this.containerWidth() < 400);
    protected readonly maxWidth = computed(() => {
        const toggleWidth = this.compact() ? 48 : 128;
        const available = this.containerWidth() - toggleWidth - 16;

        return Math.max(0, Math.min(480, available));
    });
    protected readonly minWidth = computed(() => Math.min(200, this.maxWidth()));

    constructor() {
        const host = kbqInjectNativeElement();
        const destroyRef = inject(DestroyRef);

        afterNextRender(() => {
            const view = host.ownerDocument.defaultView;

            if (!view) return;

            const observer = new view.ResizeObserver(() => this.containerWidth.set(host.clientWidth));

            observer.observe(host);
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }
}
