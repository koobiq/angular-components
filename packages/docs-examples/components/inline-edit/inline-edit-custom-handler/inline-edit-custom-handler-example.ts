import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { KbqBadgeModule } from '@koobiq/components/badge';
import { type KbqFileItem, KbqFileUploadModule } from '@koobiq/components/file-upload';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqSelectModule } from '@koobiq/components/select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit custom handler
 */
@Component({
    selector: 'inline-edit-custom-handler-example',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqSelectModule,
        KbqBadgeModule,
        KbqIconModule,
        KbqFileUploadModule
    ],
    template: `
        <kbq-inline-edit
            showActions
            [getValueHandler]="getValueHandler"
            [setValueHandler]="setValueHandler"
            (saved)="update()"
        >
            <kbq-label>{{ t().label }}</kbq-label>

            <div class="kbq-layout-row kbq-layout-gap-xxs" style="flex-wrap: wrap;" kbqInlineEditViewMode>
                @let value = displayValue();
                @if (value && value.file) {
                    {{ value.file.name }}
                } @else {
                    <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                }
            </div>
            <div kbqInlineEditEditMode>
                <kbq-file-upload class="kbq-form__control kbq-flex-80" [formControl]="control">
                    <i kbq-icon="kbq-file-o_16"></i>
                </kbq-file-upload>
            </div>
        </kbq-inline-edit>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditCustomHandlerExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly control = new FormControl<KbqFileItem | null>(null);
    protected readonly displayValue = signal(this.control.value);

    protected get placeholder(): string {
        return this.t().placeholder;
    }

    protected getValueHandler = () => this.control.value;

    // The component hands back whatever `getValueHandler` returned, so the cast is the host's own contract.
    protected setValueHandler = (value: unknown) => this.control.setValue(value as KbqFileItem | null);

    protected update(): void {
        this.displayValue.set(this.control.value);
    }
}
