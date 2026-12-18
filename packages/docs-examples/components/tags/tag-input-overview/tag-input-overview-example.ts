import { moveItemInArray } from '@angular/cdk/drag-drop';
import { COMMA, ENTER, SEMICOLON, SPACE, TAB } from '@angular/cdk/keycodes';
import { ChangeDetectionStrategy, Component, ElementRef, model, viewChild } from '@angular/core';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import {
    type KbqTagEvent,
    KbqTagInput,
    type KbqTagInputEvent,
    type KbqTagListDroppedEvent,
    KbqTagsModule
} from '@koobiq/components/tags';

const getTags = () => Array.from({ length: 3 }, (_, i) => ({ value: `Tag ${i}` }));

/**
 * @title Tag input overview
 */
@Component({
    selector: 'tag-input-overview-example',
    imports: [KbqTagsModule, KbqIconModule, KbqInputModule],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList="kbqTagList" removable draggable (dropped)="dropped($event)">
                @for (tag of tags(); track tag) {
                    <kbq-tag [value]="tag" (removed)="removed($event)">
                        {{ tag.value }}
                        <button type="button" kbqTagRemove (click)="afterRemove()">
                            <i kbq-icon="kbq-xmark-s_16"></i>
                        </button>
                    </kbq-tag>
                }

                <input
                    kbqInput
                    placeholder="New tag"
                    [kbqTagInputSeparatorKeyCodes]="separators"
                    [kbqTagInputFor]="tagList"
                    (kbqTagInputTokenEnd)="create($event)"
                />

                <kbq-cleaner />
            </kbq-tag-list>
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
export class TagInputOverviewExample {
    protected readonly removable = model(true);
    protected readonly tags = model(getTags());

    private readonly input = viewChild.required(KbqTagInput, { read: ElementRef });

    protected readonly colors = KbqComponentColors;
    protected readonly separators = [COMMA, SPACE, SEMICOLON, ENTER, TAB];

    protected removed(event: KbqTagEvent): void {
        this.tags.update((tags) => {
            const index = tags.indexOf(event.tag.value);

            tags.splice(index, 1);

            console.log(`Tag #${index} was removed:`, event);

            return tags;
        });
    }

    protected create({ input, value = '' }: KbqTagInputEvent): void {
        if (value) {
            this.tags.update((tags) => {
                tags.push({ value });

                return tags;
            });

            input.value = '';
        }
    }

    protected dropped({ previousIndex, currentIndex }: KbqTagListDroppedEvent): void {
        moveItemInArray(this.tags(), previousIndex, currentIndex);
        this.focusInput();
    }

    protected afterRemove(): void {
        this.focusInput();
    }

    private focusInput(): void {
        this.input().nativeElement.focus();
    }
}
