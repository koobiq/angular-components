import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { KbqOptionModule, PopUpPlacements } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqLink } from '@koobiq/components/link';
import { KbqSelectModule } from '@koobiq/components/select';
import { type KbqTagEvent, KbqTagsModule } from '@koobiq/components/tags';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Inline edit customized design
 */
@Component({
    selector: 'inline-edit-customized-design-example',
    imports: [
        ReactiveFormsModule,
        KbqInlineEditModule,
        KbqInputModule,
        KbqToolTipModule,
        KbqOptionModule,
        KbqSelectModule,
        KbqIconModule,
        KbqLink,
        KbqTagsModule
    ],
    template: `
        <kbq-inline-edit>
            <kbq-label>{{ t().link }}</kbq-label>

            <ng-template let-value kbqInlineEditViewMode>
                <div class="example-inline-text example-inline-text_link">
                    @if (!value) {
                        <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                    } @else {
                        <a kbqLink target="_blank" [href]="value">{{ value }}</a>
                    }
                </div>
            </ng-template>
            <kbq-form-field>
                <input kbqInput kbqInlineEditText [placeholder]="placeholder" [formControl]="linkControl" />
            </kbq-form-field>
        </kbq-inline-edit>

        <kbq-inline-edit>
            <kbq-label class="example-inline-text__content">
                Tags
                <i
                    kbq-icon-button="kbq-circle-info_16"
                    kbqTooltip="Tooltip on hover or focus"
                    color="contrast-fade"
                    [attr.aria-label]="t().tagsInfo"
                    [kbqTooltipArrow]="false"
                    [kbqPlacement]="popupPlacements.Top"
                ></i>
            </kbq-label>

            <ng-template let-value kbqInlineEditViewMode>
                @let selected = selectedTags(value);
                @if (!selected.length) {
                    <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                } @else {
                    <kbq-tag-list removable>
                        @for (option of options(); track option) {
                            <kbq-tag
                                [value]="option"
                                [class.kbq-selected]="selected.includes(option)"
                                (removed)="removed($event)"
                            >
                                {{ option }}
                                <button type="button" kbqTagRemove>
                                    <i kbq-icon="kbq-xmark-s_16"></i>
                                </button>
                            </kbq-tag>
                        }
                    </kbq-tag-list>
                }
            </ng-template>
            <kbq-form-field>
                <kbq-select kbqInlineEditSelect multiple [placeholder]="placeholder" [formControl]="badgeControl">
                    @for (option of options(); track option) {
                        <kbq-option [value]="option">{{ option }}</kbq-option>
                    }
                </kbq-select>
            </kbq-form-field>
        </kbq-inline-edit>

        <kbq-inline-edit>
            <kbq-label>Icon + Text</kbq-label>

            <ng-template let-value kbqInlineEditViewMode>
                <div class="example-inline-text">
                    @if (!value) {
                        <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                    } @else {
                        <span class="example-inline-text__content">
                            <i kbq-icon="kbq-diamond_16" color="contrast-fade"></i>
                            {{ value }}
                        </span>
                    }
                </div>
            </ng-template>
            <kbq-form-field>
                <input kbqInput kbqInlineEditText [placeholder]="placeholder" [formControl]="iconControl" />
            </kbq-form-field>
        </kbq-inline-edit>
    `,
    styles: `
        .example-inline-text {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .example-inline-text_link {
            padding: 1px;
        }

        .example-inline-text__content {
            display: inline-flex;
            align-items: center;
            gap: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column'
    }
})
export class InlineEditCustomizedDesignExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly options = signal<string[]>(this.t().severities);
    protected readonly linkControl = new FormControl('https://github.com/koobiq/icons');
    protected readonly badgeControl = new FormControl([this.options()[0]], { nonNullable: true });
    protected readonly iconControl = new FormControl('Value');
    protected readonly popupPlacements = PopUpPlacements;

    protected get placeholder(): string {
        return this.t().placeholder;
    }

    protected selectedTags(value: unknown): string[] {
        return Array.isArray(value) ? value : [];
    }

    protected removed(event: KbqTagEvent): void {
        this.options.update((tags) => {
            const index = tags.indexOf(event.tag.value);

            tags.splice(index, 1);

            console.log(`Tag #${index} was removed:`, event);

            if (event.tag.value === this.badgeControl.value) {
                if (!tags.length) {
                    this.badgeControl.setValue([]);
                } else {
                    this.badgeControl.setValue([tags[index]]);
                }
            }

            return tags;
        });
    }
}
