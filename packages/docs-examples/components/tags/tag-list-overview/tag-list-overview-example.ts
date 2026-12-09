import { moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { type KbqTagEvent, type KbqTagListDroppedEvent, KbqTagsModule } from '@koobiq/components/tags';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const getTags = () => Array.from({ length: 3 }, (_, i) => ({ value: `Tag ${i}` }));

/**
 * @title Tag list overview
 */
@Component({
    selector: 'tag-list-overview-example',
    imports: [KbqTagsModule, KbqIconModule],
    template: `
        <kbq-tag-list removable draggable (dropped)="dropped($event)">
            @for (tag of tags(); track tag) {
                <kbq-tag [value]="tag" (removed)="removed($event)">
                    {{ tag.value }}
                    <i kbqTagRemove kbq-icon-button="kbq-xmark-s_16"></i>
                </kbq-tag>
            } @empty {
                <i
                    kbq-icon-button="kbq-arrow-rotate-left_16"
                    [color]="colors.ContrastFade"
                    [attr.aria-label]="t().restore"
                    (click)="restart()"
                    (keydown.enter)="restart()"
                    (keydown.space)="$event.preventDefault(); restart()"
                ></i>
            }
        </kbq-tag-list>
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
export class TagListOverviewExample {
    protected readonly tags = model(getTags());

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly colors = KbqComponentColors;

    protected removed(event: KbqTagEvent): void {
        this.tags.update((tags) => {
            const index = tags.indexOf(event.tag.value);

            tags.splice(index, 1);

            console.log(`Tag #${index} was removed:`, event);

            return tags;
        });
    }

    protected restart(): void {
        this.tags.update(() => getTags());
    }

    protected dropped({ previousIndex, currentIndex }: KbqTagListDroppedEvent): void {
        moveItemInArray(this.tags(), previousIndex, currentIndex);
    }
}
