import { UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import { type AbstractControl, FormControl, ReactiveFormsModule, type ValidatorFn } from '@angular/forms';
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

/** @title Tag input with form control validators */
@Component({
    selector: 'tag-input-with-form-control-validators-example',
    imports: [
        KbqInputModule,
        KbqTagsModule,
        KbqIconModule,
        ReactiveFormsModule,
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
                    kbqInput
                    [placeholder]="t().newTag"
                    [kbqTagInputFor]="tagList"
                    (kbqTagInputTokenEnd)="createTag($event)"
                />

                <kbq-cleaner />
            </kbq-tag-list>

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
            min-height: var(--kbq-size-xxl);
            margin: var(--kbq-size-5xl);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TagInputWithFormControlValidatorsExample {
    private readonly input = viewChild.required(KbqTagInput, { read: ElementRef });

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly availableProtocols = [...KNOWN_PROTOCOLS];
    protected readonly warningProtocols = WARNING_PROTOCOLS;
    protected readonly formControl = new FormControl(['TLS 1.3', 'SSL', 'FTP'], protocolValidator);

    constructor() {
        this.formControl.markAsTouched();
    }

    protected removeTag(tag: string): void {
        const tags = [...(this.formControl.value || [])];
        const index = tags.indexOf(tag);

        if (index >= 0) {
            tags.splice(index, 1);
            this.formControl.setValue(tags);
        }
    }

    protected createTag({ value, input }: KbqTagInputEvent): void {
        if (value) {
            this.formControl.setValue([...(this.formControl.value || []), value]);
        }

        input.value = '';
    }

    protected afterRemove(): void {
        this.input().nativeElement.focus();
    }
}
