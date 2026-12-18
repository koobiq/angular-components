import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, viewChildren } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { NEVER, throwError } from 'rxjs';
import { KbqBadgeModule } from '@koobiq/components/badge';
import { KbqButtonModule } from '@koobiq/components/button';
import { kbqInjectNativeElement, KbqOptionModule } from '@koobiq/components/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqFormFieldModule, KbqLabel } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqLink } from '@koobiq/components/link';
import { KbqSelectModule } from '@koobiq/components/select';
import { KbqTextareaModule } from '@koobiq/components/textarea';
import { KbqInlineEdit, type KbqInlineEditSaveHandler } from './inline-edit';
import { KbqInlineEditModule } from './module';

@Component({
    selector: 'e2e-inline-edit-states',
    imports: [
        KbqInlineEditModule,
        FormsModule,
        KbqInputModule,
        NgTemplateOutlet,
        KbqButtonModule
    ],
    template: `
        <button kbq-button data-testid="e2eInlineEditOpenTrigger" (click)="openInlineEdits()">open inline edits</button>
        <button kbq-button data-testid="e2eInlineEditFocusTrigger" (click)="focusInlineEdits()">
            focus inline edits
        </button>

        <div
            class="kbq-layout-column kbq-layout-gap-xxl kbq-layout-margin-bottom-6xl kbq-flex kbq-layout-padding-3xs"
            data-testid="e2eInlineEditList"
        >
            <kbq-inline-edit>
                <div class="e2e-inline-edit-text" kbqInlineEditViewMode>
                    <ng-container *ngTemplateOutlet="view; context: { $implicit: { value: '' } }" />
                </div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput placeholder="placeholder" />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit>
                <div class="e2e-inline-edit-text" kbqInlineEditViewMode>
                    <ng-container *ngTemplateOutlet="view; context: { $implicit: { value: 'value' } }" />
                </div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput placeholder="placeholder" value="value" />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit>
                <kbq-label>Label</kbq-label>

                <div class="e2e-inline-edit-text" kbqInlineEditViewMode>
                    <ng-container *ngTemplateOutlet="view; context: { $implicit: { value: 'value' } }" />
                </div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput placeholder="placeholder" value="value" />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit showActions>
                <div class="e2e-inline-edit-text" kbqInlineEditViewMode>
                    <ng-container *ngTemplateOutlet="view; context: { $implicit: { value: 'value' } }" />
                </div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput placeholder="placeholder" value="value" />
                </kbq-form-field>
            </kbq-inline-edit>
        </div>

        <!--
            Tabbable by its attributes and unfocusable in fact, which is what the tab-stop walk of the
            last field has to step over. Hidden rather than absent so it draws nothing in the screenshots.
        -->
        <button kbq-button style="display: none" data-testid="e2eInlineEditHiddenControl">hidden</button>

        <ng-template #view let-control>
            @if (!control.value) {
                <span kbqInlineEditPlaceholder>placeholder</span>
            } @else {
                {{ control.value }}
            }
        </ng-template>
    `,
    styles: `
        :host {
            max-width: 500px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-row',
        'data-testid': 'e2eInlineEditStates'
    }
})
export class E2eInlineEditStates {
    private readonly nativeElement = kbqInjectNativeElement();

    protected readonly inlineEditList = viewChildren(KbqInlineEdit);

    openInlineEdits() {
        this.inlineEditList().forEach((inlineEdit) => inlineEdit.toggleMode());
    }

    focusInlineEdits() {
        this.nativeElement
            .querySelectorAll<HTMLElement>('.kbq-inline-edit')
            .forEach((focusContainer) => focusContainer.classList.add('cdk-focused', 'cdk-keyboard-focused'));
    }
}

@Component({
    selector: 'e2e-inline-edit-truncation',
    imports: [
        KbqInlineEditModule,
        KbqInputModule,
        KbqButtonModule,
        KbqDropdownModule,
        KbqIconModule
    ],
    template: `
        <div class="kbq-layout-column kbq-layout-gap-xxl" data-testid="e2eInlineEditTruncationList">
            <kbq-inline-edit>
                <div class="truncated-text" kbqInlineEditViewMode>Long text value that should be truncated</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput value="Long text value that should be truncated" />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit>
                <kbq-label>Label</kbq-label>
                <div class="truncated-text" kbqInlineEditViewMode>Long text value that should be truncated</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput value="Long text value that should be truncated" />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit data-testid="e2eInlineEditTruncationWithMenu">
                <kbq-dropdown #dropdown="kbqDropdown">
                    <button kbq-dropdown-item>Action</button>
                </kbq-dropdown>
                <i
                    kbqInlineEditMenu
                    kbq-icon-button="kbq-ellipsis-vertical_16"
                    aria-label="Actions"
                    color="contrast-fade"
                    [kbqDropdownTriggerFor]="dropdown"
                ></i>
                <div class="truncated-text" kbqInlineEditViewMode>Long text value that should be truncated</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput value="Long text value that should be truncated" />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit disabled>
                <div class="truncated-text" kbqInlineEditViewMode>Long text value that should be truncated</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput value="Long text value that should be truncated" />
                </kbq-form-field>
            </kbq-inline-edit>
        </div>
    `,
    styles: `
        :host {
            max-width: 200px;
        }

        .truncated-text {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-row',
        'data-testid': 'e2eInlineEditTruncation'
    }
})
export class E2eInlineEditTruncation {}

@Component({
    selector: 'e2e-inline-edit-menu-button',
    imports: [
        FormsModule,
        KbqInlineEditModule,
        KbqInputModule,
        KbqButtonModule,
        KbqDropdownModule,
        KbqIconModule
    ],
    template: `
        <div class="kbq-layout-column kbq-flex" data-testid="e2eInlineEditMenuButtonContainer">
            <kbq-inline-edit>
                <kbq-dropdown #dropdown="kbqDropdown">
                    <button kbq-dropdown-item>Action 1</button>
                    <button kbq-dropdown-item>Action 2</button>
                </kbq-dropdown>
                <i
                    kbqInlineEditMenu
                    kbq-icon-button="kbq-ellipsis-vertical_16"
                    aria-label="Actions"
                    color="contrast-fade"
                    [kbqDropdownTriggerFor]="dropdown"
                ></i>
                <div class="e2e-inline-edit-text" kbqInlineEditViewMode>value</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput value="value" />
                </kbq-form-field>
            </kbq-inline-edit>
        </div>
    `,
    styles: `
        :host {
            max-width: 200px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-row',
        'data-testid': 'e2eInlineEditMenuButton'
    }
})
export class E2eInlineEditMenuButton {}

@Component({
    selector: 'e2e-inline-edit-action-buttons',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqTextareaModule,
        KbqButtonModule
    ],
    template: `
        <button kbq-button data-testid="e2eInlineEditActionButtonsOpen" (click)="textareaInlineEdit.toggleMode()">
            open
        </button>

        <div data-testid="e2eInlineEditActionButtonsContainer" style="height: 120px">
            <kbq-inline-edit #textareaInlineEdit showActions>
                <div kbqInlineEditViewMode>{{ control.value || 'empty' }}</div>

                <div kbqInlineEditEditMode>
                    @if (textareaInlineEdit.mode() === 'edit') {
                        <kbq-form-field>
                            <textarea kbqTextarea [formControl]="control"></textarea>
                        </kbq-form-field>
                    }
                </div>
            </kbq-inline-edit>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-column kbq-layout-gap-m',
        style: 'max-width: 400px',
        'data-testid': 'e2eInlineEditActionButtons'
    }
})
export class E2eInlineEditActionButtons {
    readonly control = new FormControl('Initial value', Validators.required);
}

@Component({
    selector: 'e2e-inline-edit-save-states',
    imports: [
        FormsModule,
        KbqInlineEditModule,
        KbqInputModule,
        KbqBadgeModule,
        KbqDropdownModule,
        KbqIconModule,
        KbqLabel
    ],
    template: `
        <div
            class="kbq-layout-column kbq-layout-gap-xxl kbq-layout-padding-3xs"
            data-testid="e2eInlineEditSaveStatesContainer"
        >
            <kbq-inline-edit data-testid="e2eInlineEditSaveStatesPendingRow" [saveHandler]="pendingSave">
                <kbq-label>Label</kbq-label>
                <div kbqInlineEditViewMode>value</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput ngModel="value" />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit data-testid="e2eInlineEditSaveStatesPendingRow" [saveHandler]="pendingSave">
                <div kbqInlineEditViewMode>value</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput ngModel="value" />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit data-testid="e2eInlineEditSaveStatesFailingRow" [saveHandler]="failingSave">
                <kbq-label>Label</kbq-label>
                <div kbqInlineEditViewMode>value</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput ngModel="value" />
                </kbq-form-field>
            </kbq-inline-edit>

            <kbq-inline-edit data-testid="e2eInlineEditSaveStatesFailingRow" [saveHandler]="failingSave">
                <div class="kbq-layout-row kbq-layout-gap-xxs" kbqInlineEditViewMode>
                    <kbq-badge>Badge</kbq-badge>
                    <kbq-badge>Badge</kbq-badge>
                </div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput ngModel="value" />
                </kbq-form-field>
            </kbq-inline-edit>

            <!-- The menu carries the states that paint their own background over the failed one. -->
            <kbq-inline-edit data-testid="e2eInlineEditSaveStatesFailingRow" [saveHandler]="failingSave">
                <kbq-dropdown #dropdown="kbqDropdown">
                    <button kbq-dropdown-item>Action 1</button>
                    <button kbq-dropdown-item>Action 2</button>
                </kbq-dropdown>
                <i
                    kbqInlineEditMenu
                    data-testid="e2eInlineEditSaveStatesMenu"
                    kbq-icon-button="kbq-ellipsis-vertical_16"
                    aria-label="Actions"
                    color="contrast-fade"
                    [kbqDropdownTriggerFor]="dropdown"
                ></i>
                <div kbqInlineEditViewMode>value</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput ngModel="value" />
                </kbq-form-field>
            </kbq-inline-edit>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-column kbq-layout-gap-m',
        style: 'max-width: 400px',
        'data-testid': 'e2eInlineEditSaveStates'
    }
})
export class E2eInlineEditSaveStates {
    /** Never settles, so the progress state stays on screen. */
    protected readonly pendingSave: KbqInlineEditSaveHandler = () => NEVER;

    protected readonly failingSave: KbqInlineEditSaveHandler = () =>
        throwError(() => new Error('Couldn\u2019t save the changes'));
}

const E2E_COMMENTS: string[] = [
    'Issue resolved after restarting the affected service. No further action required.',
    'Root cause identified as a misconfigured environment variable, fixed and redeployed.',
    'Duplicate of an existing issue, closing without further changes.',
    'Waiting on additional information from the reporter before further diagnosis.'
];

@Component({
    selector: 'e2e-inline-edit-select-multiline',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqFormFieldModule,
        KbqLabel,
        KbqOptionModule,
        KbqSelectModule
    ],
    template: `
        <div style="width: 280px">
            <kbq-inline-edit data-testid="e2eInlineEditSelectMultiline">
                <kbq-label>Resolution comment</kbq-label>

                <div kbqInlineEditViewMode>
                    @if (control.value) {
                        {{ control.value }}
                    } @else {
                        <span kbqInlineEditPlaceholder>{{ notSetLabel }}</span>
                    }
                </div>

                <kbq-form-field kbqInlineEditEditMode [noBorders]="true">
                    <kbq-select
                        panelWidth="auto"
                        panelClass="e2e-inline-edit-select-multiline__options"
                        [placeholder]="notSetLabel"
                        [formControl]="control"
                    >
                        <kbq-option [value]="null">{{ notSetLabel }}</kbq-option>
                        @for (comment of comments; track comment) {
                            <kbq-option [value]="comment">{{ comment }}</kbq-option>
                        }
                    </kbq-select>
                </kbq-form-field>
            </kbq-inline-edit>
        </div>
    `,
    styles: `
        :host {
            display: block;
            width: 350px;
            height: 400px;
            padding: 8px;
        }

        ::ng-deep .e2e-inline-edit-select-multiline__options .kbq-option-text {
            white-space: normal;
            overflow-wrap: break-word;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l',
        'data-testid': 'e2eInlineEditSelectMultilineContainer'
    }
})
export class E2eInlineEditSelectMultiline {
    protected readonly notSetLabel = 'Not specified';
    protected readonly comments = E2E_COMMENTS;
    protected readonly control = new FormControl<string | null>(E2E_COMMENTS[0] ?? null);
}

@Component({
    selector: 'e2e-inline-edit-select-chain',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqFormFieldModule,
        KbqOptionModule,
        KbqSelectModule
    ],
    template: `
        <div class="kbq-layout-column kbq-layout-gap-l" data-testid="e2eInlineEditSelectChainList">
            @for (control of controls; track $index) {
                <kbq-inline-edit>
                    <div kbqInlineEditViewMode>{{ control.value }}</div>

                    <kbq-form-field kbqInlineEditEditMode [noBorders]="true">
                        <kbq-select panelWidth="auto" [formControl]="control">
                            @for (option of options; track option) {
                                <kbq-option [value]="option">{{ option }}</kbq-option>
                            }
                        </kbq-select>
                    </kbq-form-field>
                </kbq-inline-edit>
            }
        </div>
    `,
    styles: `
        :host {
            display: block;
            width: 320px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l',
        'data-testid': 'e2eInlineEditSelectChain'
    }
})
export class E2eInlineEditSelectChain {
    protected readonly options = ['Low', 'Medium', 'High'];
    protected readonly controls = [
        new FormControl<string>('Low', { nonNullable: true }),
        new FormControl<string>('Medium', { nonNullable: true }),
        new FormControl<string>('High', { nonNullable: true })
    ];
}

@Component({
    selector: 'e2e-inline-edit-interactive-content',
    imports: [
        KbqInlineEditModule,
        KbqFormFieldModule,
        KbqInputModule,
        KbqLink,
        KbqIconModule,
        KbqLabel
    ],
    template: `
        <div class="kbq-layout-column kbq-layout-gap-l" data-testid="e2eInlineEditInteractiveContentContainer">
            <kbq-inline-edit>
                <!-- The label holds a focusable control too, and it sits outside the view content. -->
                <kbq-label>
                    Link
                    <i
                        kbq-icon-button="kbq-circle-info_16"
                        data-testid="e2eInlineEditInteractiveContentLabelIcon"
                        color="contrast-fade"
                    ></i>
                </kbq-label>

                <div kbqInlineEditViewMode>
                    <a kbqLink href="https://example.com" data-testid="e2eInlineEditInteractiveContentLink">
                        example.com
                    </a>
                </div>

                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput value="https://example.com" />
                </kbq-form-field>
            </kbq-inline-edit>
        </div>
    `,
    styles: `
        :host {
            display: block;
            width: 320px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l',
        'data-testid': 'e2eInlineEditInteractiveContent'
    }
})
export class E2eInlineEditInteractiveContent {}
