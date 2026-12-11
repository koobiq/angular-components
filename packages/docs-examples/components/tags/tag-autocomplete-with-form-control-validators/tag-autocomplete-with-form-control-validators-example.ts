import { UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, ElementRef, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type AbstractControl, FormControl, ReactiveFormsModule, type ValidatorFn } from '@angular/forms';
import { KbqAutocompleteModule, type KbqAutocompleteSelectedEvent } from '@koobiq/components/autocomplete';
import { KbqHighlightBackgroundPipe } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqTagInput, type KbqTagInputEvent, KbqTagsModule } from '@koobiq/components/tags';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const AVAILABLE_PROTOCOLS = ['TLS 1.3', 'SSH', 'HTTPS'];
const WARNING_PROTOCOLS = ['SSL', 'TLS 1.0'];
const KNOWN_PROTOCOLS = new Set([...AVAILABLE_PROTOCOLS, ...WARNING_PROTOCOLS]);

const protocolValidator: ValidatorFn = ({ value }: AbstractControl<string[] | null>) => {
    const unknownProtocols = (value ?? []).filter((tag) => !KNOWN_PROTOCOLS.has(tag.toUpperCase()));

    return unknownProtocols.length ? { unknownProtocols } : null;
};

/** @title Tag autocomplete with form control validators */
@Component({
    selector: 'tag-autocomplete-with-form-control-validators-example',
    imports: [
        ReactiveFormsModule,
        KbqTagsModule,
        KbqAutocompleteModule,
        KbqIconModule,
        KbqInputModule,
        KbqHighlightBackgroundPipe,
        UpperCasePipe
    ],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().protocols }}</kbq-label>
            <kbq-tag-list #tagList="kbqTagList" [formControl]="formControl">
                @let invalidTags = tagList.errorState() ? formControl.getError('unknownProtocols') : null;
                @for (tag of formControl.value; track $index) {
                    @let protocolColor = warningProtocols.includes(tag | uppercase) ? 'warning' : 'contrast-fade';
                    <kbq-tag
                        [value]="tag"
                        [color]="invalidTags?.includes(tag) ? 'error' : protocolColor"
                        (removed)="removeTag(tag)"
                    >
                        {{ tag }}
                        <button type="button" kbqTagRemove (click)="afterRemove()">
                            <i kbq-icon="kbq-xmark-s_16"></i>
                        </button>
                    </kbq-tag>
                }

                <input
                    #input
                    kbqInput
                    [placeholder]="t().newTag"
                    [kbqAutocomplete]="autocomplete"
                    [kbqTagInputFor]="tagList"
                    (input)="query.set(input.value)"
                    (kbqTagInputTokenEnd)="createTag($event)"
                />

                <kbq-cleaner />
            </kbq-tag-list>

            <kbq-autocomplete #autocomplete="kbqAutocomplete" (optionSelected)="selected($event, input)">
                @for (option of filteredOptions(); track option) {
                    <kbq-option [value]="option">
                        <span [innerHTML]="option | kbqHighlightBackground: query().trim()"></span>
                    </kbq-option>
                }
            </kbq-autocomplete>

            <kbq-hint>{{ t().hint(availableProtocols.join(', '), warningProtocols.join(', ')) }}</kbq-hint>

            @if (formControl.getError('unknownProtocols'); as protocols) {
                <kbq-error>{{ t().invalidTags(protocols.join(', ')) }}</kbq-error>
            }
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: var(--kbq-size-m);
            margin: var(--kbq-size-5xl);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TagAutocompleteWithFormControlValidatorsExample {
    private readonly input = viewChild.required(KbqTagInput, { read: ElementRef });

    protected readonly formControl = new FormControl(['TLS 1.3', 'SSL', 'FTP'], protocolValidator);
    /** The control value as a signal, so the option list can be derived from it. */
    private readonly tags = toSignal(this.formControl.valueChanges, { initialValue: this.formControl.value });

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly availableProtocols = [...KNOWN_PROTOCOLS];
    protected readonly warningProtocols = WARNING_PROTOCOLS;
    protected readonly query = signal('');
    protected readonly filteredOptions = computed(() => {
        const query = this.query().trim().toUpperCase();
        const selected = this.tags()?.map((tag) => tag.toUpperCase());

        return [...KNOWN_PROTOCOLS].filter((protocol) => protocol.includes(query) && !selected?.includes(protocol));
    });

    constructor() {
        this.formControl.markAsTouched();
    }

    protected createTag({ value, input }: KbqTagInputEvent): void {
        if (value) {
            this.addTag(value);
        }

        this.resetInput(input);
    }

    protected selected({ option }: KbqAutocompleteSelectedEvent, input: HTMLInputElement): void {
        this.addTag(option.value);
        this.resetInput(input);
        option.deselect();
    }

    protected removeTag(tag: string): void {
        const tags = [...(this.formControl.value || [])];
        const index = tags.indexOf(tag);

        if (index >= 0) {
            tags.splice(index, 1);
            this.formControl.setValue(tags);
        }
    }

    protected afterRemove(): void {
        this.input().nativeElement.focus();
    }

    private addTag(tag: string): void {
        this.formControl.setValue([...(this.formControl.value || []), tag]);
    }

    private resetInput(input: HTMLInputElement): void {
        input.value = '';
        this.query.set('');
    }
}
