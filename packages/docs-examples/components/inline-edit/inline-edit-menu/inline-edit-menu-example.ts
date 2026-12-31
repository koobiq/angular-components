import { Clipboard } from '@angular/cdk/clipboard';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { KbqDd, KbqDl, KbqDt } from '@koobiq/components/dl';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconButton } from '@koobiq/components/icon';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqTextareaModule } from '@koobiq/components/textarea';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit menu
 */
@Component({
    selector: 'inline-edit-menu-example',
    imports: [
        FormsModule,
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqInputModule,
        KbqIconButton,
        KbqDropdownModule,
        KbqTextareaModule,
        KbqDl,
        KbqDt,
        KbqDd,
        KbqToolTipModule
    ],
    template: `
        <div role="group" class="kbq-layout-column kbq-flex" aria-label="vertical list">
            <span class="kbq-text-normal-strong">Vertical list</span>

            <div class="kbq-layout-column example-content__container">
                <kbq-inline-edit showActions>
                    <kbq-label>{{ t().style }}</kbq-label>
                    <i
                        kbqInlineEditMenu
                        kbq-icon-button="kbq-ellipsis-vertical_16"
                        color="contrast-fade"
                        [attr.aria-label]="t().actions"
                        [kbqDropdownTriggerFor]="dropdown"
                    ></i>

                    <kbq-form-field>
                        <textarea
                            kbqTextarea
                            kbqInlineEditTextarea
                            [maxRows]="maxRows"
                            [placeholder]="placeholder"
                            [formControl]="form.controls.style"
                        ></textarea>
                    </kbq-form-field>
                </kbq-inline-edit>

                <kbq-inline-edit>
                    <button
                        type="button"
                        kbqInlineEditMenu
                        kbq-icon-button="kbq-undo_16"
                        kbqTooltip="Reset to default value: 1991"
                        color="contrast-fade"
                        [attr.aria-label]="t().reset"
                        [kbqTooltipArrow]="false"
                        (click)="resetFoundDate()"
                    ></button>
                    <kbq-label>{{ t().founded }}</kbq-label>
                    <kbq-form-field>
                        <input
                            kbqInput
                            kbqInlineEditText
                            [placeholder]="placeholder"
                            [formControl]="form.controls.foundDate"
                        />
                    </kbq-form-field>
                </kbq-inline-edit>
            </div>
        </div>

        <div role="group" class="kbq-layout-column kbq-layout-gap-xs" aria-label="horizontal list">
            <span class="kbq-text-normal-strong">Horizontal list</span>

            <kbq-dl wide [vertical]="false">
                <kbq-dt class="example-multiline-text__header">{{ t().style }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit showActions>
                        <i
                            kbqInlineEditMenu
                            kbq-icon-button="kbq-ellipsis-vertical_16"
                            color="contrast-fade"
                            [attr.aria-label]="t().actions"
                            [kbqDropdownTriggerFor]="dropdown"
                        ></i>

                        <kbq-form-field>
                            <textarea
                                kbqTextarea
                                kbqInlineEditTextarea
                                [maxRows]="maxRows"
                                [placeholder]="placeholder"
                                [formControl]="form.controls.style"
                            ></textarea>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>Founded</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <button
                            type="button"
                            kbqInlineEditMenu
                            kbq-icon-button="kbq-undo_16"
                            kbqTooltip="Reset to default value: 1991"
                            color="contrast-fade"
                            [attr.aria-label]="t().reset"
                            [kbqTooltipArrow]="false"
                            (click)="resetFoundDate()"
                        ></button>

                        <kbq-form-field>
                            <input
                                kbqInput
                                kbqInlineEditText
                                [placeholder]="placeholder"
                                [formControl]="form.controls.foundDate"
                            />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>
            </kbq-dl>
        </div>

        <kbq-dropdown #dropdown="kbqDropdown">
            <button kbq-dropdown-item type="button" (click)="clipboard.copy(form.controls.style.value)">
                Copy text
            </button>
            <button kbq-dropdown-item type="button" (click)="clipboard.copy(form.controls.style.value)">Acti</button>
        </kbq-dropdown>
    `,
    styles: `
        div[role='group'] {
            width: 100%;
        }

        :host .kbq-dl {
            grid-template-columns: 68px minmax(0, 1fr);
            --kbq-description-list-size-horizontal-gap-vertical: var(--kbq-size-3xs);
        }

        .kbq-dt {
            width: 68px;
            display: inline-flex;
            align-items: center;
        }

        .example-multiline-text__header {
            padding-top: var(--kbq-size-xs);
            align-items: flex-start;
        }

        .example-content__container {
            margin-left: -8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column kbq-layout-gap-m'
    }
})
export class InlineEditMenuExample {
    protected readonly clipboard = inject(Clipboard);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly maxRows = 20;
    protected readonly form = new FormGroup({
        style: new FormControl(
            'Spanish football is characterized by technical skill, tactical innovation, and fierce regional rivalries.',
            { nonNullable: true }
        ),
        foundDate: new FormControl('1929')
    });

    protected get placeholder(): string {
        return this.t().placeholder;
    }

    protected resetFoundDate(): void {
        this.form.controls.foundDate.setValue('1991');
    }
}
