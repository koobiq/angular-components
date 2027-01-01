import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { KbqAutocompleteModule, type KbqAutocompleteSelectedEvent } from '@koobiq/components/autocomplete';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { type KbqTagCopyFormatter, KbqTagsModule } from '@koobiq/components/tags';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const techniques = [
    { id: 'T1566', name: 'Phishing' },
    { id: 'T1110', name: 'Brute Force' },
    { id: 'T1078', name: 'Valid Accounts' }
];

/** @title Copy sorted MITRE ATT&CK technique IDs from autocomplete tags */
@Component({
    selector: 'tag-autocomplete-copy-example',
    imports: [KbqAutocompleteModule, KbqInputModule, KbqTagsModule, KbqIconModule],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().techniques }}</kbq-label>
            <kbq-tag-list #tagList copySeparator=", " [copyFormatter]="copyIds">
                @for (technique of tags(); track technique.id) {
                    <kbq-tag [value]="technique.id" (removed)="remove(technique.id)">
                        {{ technique.name }}
                        <button type="button" kbqTagRemove>
                            <i kbq-icon="kbq-xmark-s_16"></i>
                        </button>
                    </kbq-tag>
                }
                <input
                    #input
                    kbqInput
                    [placeholder]="t().search"
                    [kbqTagInputFor]="tagList"
                    [kbqTagInputAddOnPaste]="false"
                    [kbqAutocomplete]="autocomplete"
                    (input)="query.set(input.value)"
                />
            </kbq-tag-list>

            <kbq-autocomplete
                #autocomplete="kbqAutocomplete"
                [displayWith]="emptySearchText"
                (optionSelected)="select($event)"
            >
                @for (technique of options(); track technique.id) {
                    <kbq-option [value]="technique">{{ technique.name }}</kbq-option>
                }
            </kbq-autocomplete>
        </kbq-form-field>

        <kbq-form-field>
            <kbq-label>{{ t().pasteIds }}</kbq-label>
            <input kbqInput />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-column kbq-layout-gap-l'
    }
})
export class TagAutocompleteCopyExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly tags = signal(techniques.slice(0, 2));
    protected readonly query = signal('');
    protected readonly options = computed(() => {
        const query = this.query().trim().toLowerCase();

        return techniques.filter((item) => !this.tags().includes(item) && item.name.toLowerCase().includes(query));
    });

    protected readonly copyIds: KbqTagCopyFormatter<string> = (tags, separator) =>
        tags
            .map((tag) => tag.value)
            .sort()
            .join(separator);

    protected readonly emptySearchText = () => '';

    protected select({ option }: KbqAutocompleteSelectedEvent): void {
        this.tags.update((tags) => [...tags, option.value]);
        this.query.set('');
        option.deselect();
    }

    protected remove(id: string): void {
        this.tags.update((tags) => tags.filter((item) => item.id !== id));
    }
}
