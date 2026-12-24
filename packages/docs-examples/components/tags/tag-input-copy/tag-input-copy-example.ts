import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { type KbqTagInputEvent, KbqTagsModule } from '@koobiq/components/tags';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Copy protocol names separated by commas */
@Component({
    selector: 'tag-input-copy-example',
    imports: [KbqInputModule, KbqTagsModule, KbqIconModule],
    template: `
        <kbq-form-field>
            <kbq-label>{{ t().protocols }}</kbq-label>
            <kbq-tag-list #tagList copySeparator=", ">
                @for (protocol of protocols(); track protocol) {
                    <kbq-tag (removed)="remove(protocol)">
                        {{ protocol }}
                        <button type="button" kbqTagRemove>
                            <i kbq-icon="kbq-xmark-s_16"></i>
                        </button>
                    </kbq-tag>
                }
                <input
                    kbqInput
                    distinct
                    [placeholder]="t().addProtocol"
                    [kbqTagInputFor]="tagList"
                    (kbqTagInputTokenEnd)="add($event)"
                />
            </kbq-tag-list>
        </kbq-form-field>

        <kbq-form-field>
            <kbq-label>{{ t().pasteProtocols }}</kbq-label>
            <input kbqInput />
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-column kbq-layout-gap-l'
    }
})
export class TagInputCopyExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly protocols = signal(['TLS 1.3', 'SSH', 'HTTPS']);

    protected add({ input, value }: KbqTagInputEvent): void {
        if (value) this.protocols.update((protocols) => [...protocols, value]);
        input.value = '';
    }

    protected remove(protocol: string): void {
        this.protocols.update((protocols) => protocols.filter((item) => item !== protocol));
    }
}
