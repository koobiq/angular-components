import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqToggleModule } from '@koobiq/components/toggle';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Toggle multiline example
 */
@Component({
    selector: 'toggle-multiline-example',
    imports: [KbqToggleModule, KbqFormFieldModule],
    template: `
        <div
            class="example-toggle-multiline__container kbq-layout-align-center-start kbq-layout-column kbq-layout-gap-s kbq-layout-padding-top-l kbq-layout-padding-left-l kbq-layout-padding-right-l kbq-layout-padding-bottom-xl "
        >
            <kbq-toggle labelPosition="left">
                Shake to undo
                <kbq-hint>
                    {{ t().shakeToUndoHint }}
                </kbq-hint>
            </kbq-toggle>
        </div>
    `,
    styles: `
        .example-toggle-multiline__container {
            max-width: 320px;
            background: var(--kbq-background-card);
            box-shadow: var(--kbq-shadow-card);
            border-radius: var(--kbq-size-border-radius);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-align-center-center kbq-layout-row kbq-layout-margin-top-l kbq-layout-margin-bottom-l'
    }
})
export class ToggleMultilineExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
