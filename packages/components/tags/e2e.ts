import { ENTER } from '@angular/cdk/keycodes';
import { ChangeDetectionStrategy, Component, model, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { KbqAutocompleteModule } from '@koobiq/components/autocomplete';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { type KbqTagInputEvent, kbqTagsDefaultOptionsProvider, KbqTagsModule } from '@koobiq/components/tags';

@Component({
    selector: 'e2e-tag-state-and-style',
    imports: [KbqTagsModule, KbqIconModule],
    template: `
        <table data-testid="e2eScreenshotTarget">
            <tbody>
                @for (color of colors; track color) {
                    <tr>
                        @for (state of states; track state) {
                            <td>
                                @for (type of types; track type) {
                                    <kbq-tag
                                        [selected]="type === 'selected'"
                                        [color]="color"
                                        [class.kbq-hovered]="state === 'hovered'"
                                        [class.cdk-keyboard-focused]="state === 'focused'"
                                        [disabled]="state === 'disabled'"
                                    >
                                        <i kbqTagPrefix kbq-icon="kbq-circle-check_16"></i>
                                        Tag
                                        <i kbqTagRemove kbq-icon-button="kbq-xmark-s_16"></i>
                                    </kbq-tag>
                                }
                            </td>
                        }
                    </tr>
                }
            </tbody>
        </table>
    `,
    styles: `
        td {
            padding: var(--kbq-size-xs);
            width: 1px;
        }

        .kbq-tag:first-of-type {
            margin-bottom: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTagStateAndStyle'
    }
})
export class E2eTagStateAndStyle {
    readonly states = ['normal', 'hovered', 'focused', 'disabled'] as const;
    readonly colors = [
        KbqComponentColors.Theme,
        KbqComponentColors.ContrastFade,
        KbqComponentColors.Error,
        KbqComponentColors.Warning
    ];
    readonly types = ['default', 'selected'] as const;
}

@Component({
    selector: 'e2e-tag-editable',
    imports: [KbqTagsModule, KbqIconModule, FormsModule],
    template: `
        <kbq-tag editable>
            <i kbqTagPrefix kbq-icon="kbq-circle-check_16"></i>
            {{ tag() }}
            <input kbqInput kbqTagEditInput [(ngModel)]="tag" />
            @if (tag().length > 0) {
                <i kbq-icon-button="kbq-check-s_16" kbqTagEditSubmit [color]="color.Theme"></i>
            } @else {
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagEditSubmit [color]="color.Theme"></i>
            }
            <i kbqTagRemove kbq-icon-button="kbq-xmark-s_16"></i>
        </kbq-tag>
        <kbq-tag editable>
            <i kbqTagPrefix kbq-icon="kbq-circle-check_16"></i>
            {{ tag() }}
            <input kbqInput kbqTagEditInput [(ngModel)]="tag" />
            @if (tag().length > 0) {
                <i kbq-icon-button="kbq-check-s_16" kbqTagEditSubmit [color]="color.Theme"></i>
            } @else {
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagEditSubmit [color]="color.Theme"></i>
            }
            <i kbqTagRemove kbq-icon-button="kbq-xmark-s_16"></i>
        </kbq-tag>
    `,
    styles: `
        :host {
            display: inline-flex;
            flex-direction: column;
            gap: var(--kbq-size-xs);
            padding: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTagEditable'
    }
})
export class E2eTagEditable {
    readonly tag = model('Editable tag');

    readonly color = KbqComponentColors;
}

@Component({
    selector: 'e2e-tag-list-states',
    imports: [KbqTagsModule, KbqIconModule],
    template: `
        <kbq-tag-list removable>
            <kbq-tag removable>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag selected>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag selected class="cdk-keyboard-focused">
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag disabled>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
        </kbq-tag-list>

        <kbq-tag-list removable="false">
            <kbq-tag removable>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag selected removable>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag selected removable class="cdk-keyboard-focused">
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag disabled removable>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
        </kbq-tag-list>

        <kbq-tag-list disabled>
            <kbq-tag>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag selected>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag selected>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag disabled>
                Tag
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
        </kbq-tag-list>
    `,
    styles: `
        :host {
            display: inline-flex;
            flex-direction: column;
            gap: var(--kbq-size-m);
            padding: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTagListStates'
    }
})
export class E2eTagListStates {}

@Component({
    selector: 'e2e-tag-input-states',
    imports: [KbqTagsModule, KbqIconModule, KbqInputModule],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList="kbqTagList">
                @for (tag of [0, 1]; track tag) {
                    <kbq-tag>
                        Tag
                        <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
                    </kbq-tag>
                }

                <input data-testid="e2eTagInput" kbqInput placeholder="New tag" [kbqTagInputFor]="tagList" />

                <kbq-cleaner />
            </kbq-tag-list>

            <kbq-label>Label</kbq-label>
            <kbq-hint>Hint</kbq-hint>
        </kbq-form-field>

        <kbq-form-field>
            <kbq-tag-list #tagList2="kbqTagList">
                @for (tag of [0, 1, 2, 3, 4]; track tag) {
                    <kbq-tag [class.cdk-keyboard-focused]="$first">
                        Tag
                        <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
                    </kbq-tag>
                }

                <input kbqInput placeholder="New tag" [kbqTagInputFor]="tagList2" />

                <kbq-cleaner />
            </kbq-tag-list>
        </kbq-form-field>

        <kbq-form-field>
            <kbq-tag-list #tagList3="kbqTagList" disabled>
                <kbq-tag>
                    Tag
                    <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
                </kbq-tag>
                <kbq-tag selected>
                    Tag
                    <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
                </kbq-tag>

                <input kbqInput placeholder="New tag" [kbqTagInputFor]="tagList3" />

                <kbq-cleaner />
            </kbq-tag-list>
        </kbq-form-field>

        <kbq-form-field>
            <kbq-tag-list #tagList4="kbqTagList">
                <kbq-tag selected>
                    Tag
                    <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
                </kbq-tag>
                <kbq-tag selected class="cdk-keyboard-focused">
                    Tag
                    <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
                </kbq-tag>

                <input kbqInput placeholder="New tag" [kbqTagInputFor]="tagList4" />

                <kbq-cleaner />
            </kbq-tag-list>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: inline-flex;
            flex-direction: column;
            gap: var(--kbq-size-m);
            width: 250px;
            padding: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTagInputStates'
    }
})
export class E2eTagInputStates {}

@Component({
    selector: 'e2e-tag-input-validation-colors',
    imports: [KbqTagsModule, KbqIconModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <i kbqPrefix kbq-icon="kbq-magnifying-glass_16"></i>
            <kbq-tag-list #tagList [formControl]="control">
                @for (color of control.value; track color) {
                    <kbq-tag [color]="color" [value]="color">
                        {{ color }}
                        <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
                    </kbq-tag>
                }
                <input kbqInput aria-label="Tags" [kbqTagInputFor]="tagList" />
            </kbq-tag-list>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-testid': 'e2eTagInputValidationColors' }
})
export class E2eTagInputValidationColors {
    protected readonly control = new FormControl(['contrast-fade', 'warning', 'error'], Validators.maxLength(2));
}

@Component({
    selector: 'e2e-tag-autocomplete-states',
    imports: [FormsModule, KbqTagsModule, KbqAutocompleteModule, KbqIconModule, KbqInputModule],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList="kbqTagList">
                @for (tag of [0, 1, 2]; track tag) {
                    <kbq-tag>
                        Tag
                        <i kbq-icon="kbq-xmark-s_16" kbqTagRemove></i>
                    </kbq-tag>
                }

                <input
                    #input
                    kbqInput
                    placeholder="New tag"
                    [kbqTagInputFor]="tagList"
                    [kbqAutocomplete]="autocomplete"
                />

                <kbq-cleaner />
            </kbq-tag-list>

            <kbq-label>Label</kbq-label>
            <kbq-hint>Hint</kbq-hint>

            <kbq-autocomplete #autocomplete="kbqAutocomplete">
                @for (option of [0, 1, 2, 3]; track option) {
                    <kbq-option>Option</kbq-option>
                }
            </kbq-autocomplete>
        </kbq-form-field>

        <kbq-form-field>
            <kbq-tag-list #tagList2="kbqTagList">
                @for (tag of [0, 1, 2, 3, 4]; track tag) {
                    <kbq-tag>
                        Tag
                        <i kbq-icon="kbq-xmark-s_16" kbqTagRemove></i>
                    </kbq-tag>
                }

                <input
                    data-testid="e2eTagAutocompleteInput"
                    kbqInput
                    placeholder="New tag"
                    [kbqTagInputFor]="tagList2"
                    [kbqAutocomplete]="autocomplete2"
                />

                <kbq-cleaner />
            </kbq-tag-list>

            <kbq-autocomplete #autocomplete2="kbqAutocomplete">
                @for (option of [0, 1, 2, 3]; track option) {
                    <kbq-option>Option</kbq-option>
                }
            </kbq-autocomplete>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: inline-flex;
            flex-direction: column;
            gap: var(--kbq-size-m);
            width: 300px;
            padding: var(--kbq-size-xs);
            height: 300px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTagAutocompleteStates'
    }
})
export class E2eTagAutocompleteStates {}

@Component({
    selector: 'e2e-tag-autocomplete-relative-to-caret',
    imports: [
        KbqTagsModule,
        KbqAutocompleteModule,
        KbqIconModule,
        KbqInputModule
    ],
    template: `
        <div class="e2e-tag-autocomplete-caret" data-testid="e2eScreenshotTarget">
            <kbq-form-field data-testid="e2eTagAutocompleteField">
                <kbq-tag-list #tagList="kbqTagList">
                    @for (tag of tags; track tag) {
                        <kbq-tag>
                            {{ tag }}
                            <i kbq-icon="kbq-xmark-s_16" kbqTagRemove></i>
                        </kbq-tag>
                    }

                    <input
                        data-testid="e2eTagAutocompleteInput"
                        kbqInput
                        placeholder="New tag"
                        [kbqAutocomplete]="autocomplete"
                        [kbqAutocompleteRelativeToCaret]="true"
                        [kbqTagInputFor]="tagList"
                    />
                </kbq-tag-list>

                <kbq-autocomplete #autocomplete="kbqAutocomplete">
                    @for (option of options; track option) {
                        <kbq-option [value]="option">{{ option }}</kbq-option>
                    }
                </kbq-autocomplete>
            </kbq-form-field>
        </div>
    `,
    styles: `
        .e2e-tag-autocomplete-caret {
            width: 480px;
            height: 220px;
            padding: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTagAutocompleteRelativeToCaret'
    }
})
export class E2eTagAutocompleteRelativeToCaret {
    // Few enough for the caret to stay clear of the right edge, where the panel would not fit into the shot.
    protected readonly tags = ['TheHacker', 'ClamAV'];
    protected readonly options = ['Acronis', 'AegisLab', 'AhnLab-V3'];
}

/**
 * Demonstrates `KbqTagSeparator.appliesTo` scoping: `Enter` creates a tag both while typing and
 * on paste, while a keyless whitespace separator (`/\s+/`) only splits pasted text — typing a
 * space does not end the current tag.
 */
@Component({
    selector: 'e2e-tag-input-separators',
    imports: [KbqTagsModule, KbqInputModule],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList="kbqTagList">
                @for (tag of tags(); track tag) {
                    <kbq-tag>{{ tag }}</kbq-tag>
                }

                <input
                    data-testid="e2eTagInputSeparatorsInput"
                    kbqInput
                    placeholder="New tag"
                    [kbqTagInputFor]="tagList"
                    (kbqTagInputTokenEnd)="add($event)"
                />
            </kbq-tag-list>
        </kbq-form-field>
    `,
    providers: [
        kbqTagsDefaultOptionsProvider({
            separatorKeyCodes: [ENTER],
            separators: [
                { symbol: /\r?\n/, key: 'Enter', keyCode: ENTER, appliesTo: ['input', 'paste'] },
                { symbol: /\s+/, appliesTo: ['paste'] }
            ]
        })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTagInputSeparators'
    }
})
export class E2eTagInputSeparators {
    readonly tags = signal<string[]>([]);

    add({ input, value }: KbqTagInputEvent): void {
        if (value) {
            this.tags.update((tags) => [...tags, value]);
            input.value = '';
        }
    }
}

/** Native tag remove: one activation, and Enter/Space must not edit or select the tag. */
@Component({
    selector: 'e2e-tag-remove-native',
    imports: [KbqTagsModule, KbqIconModule],
    template: `
        <button type="button" data-testid="e2eTagRemoveBefore">Before</button>
        <kbq-tag
            editable
            selectable
            (removed)="removed.update((count) => count + 1)"
            (editChange)="edits.update((count) => count + 1)"
            (selectionChange)="selections.update((count) => count + 1)"
        >
            Alpha
            <button type="button" kbqTagRemove [tabIndex]="0" (click)="clicks.update((count) => count + 1)">
                <i kbq-icon="kbq-xmark-s_16"></i>
            </button>
            <input kbqTagEditInput />
        </kbq-tag>
        <span data-testid="e2eTagRemoveClicks">{{ clicks() }}</span>
        <span data-testid="e2eTagRemoveEdits">{{ edits() }}</span>
        <span data-testid="e2eTagRemoveSelections">{{ selections() }}</span>
        <span data-testid="e2eTagRemoveRemoved">{{ removed() }}</span>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eTagRemoveNative'
    }
})
export class E2eTagRemoveNative {
    readonly clicks = signal(0);
    readonly edits = signal(0);
    readonly selections = signal(0);
    readonly removed = signal(0);
}
