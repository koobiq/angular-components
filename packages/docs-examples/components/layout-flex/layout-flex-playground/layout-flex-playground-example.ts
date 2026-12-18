import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqIcon } from '@koobiq/components/icon';
import { KbqSelectModule } from '@koobiq/components/select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/** @title Flex layout playground */
@Component({
    selector: 'layout-flex-playground-example',
    imports: [FormsModule, KbqButtonModule, KbqIcon, KbqSelectModule],
    template: `
        <div class="example-controls kbq-layout-row kbq-layout-wrap kbq-layout-align-start-center kbq-layout-gap-l">
            <kbq-form-field>
                <kbq-label>{{ t().direction }}</kbq-label>
                <kbq-select [(ngModel)]="direction">
                    @for (value of directions; track value) {
                        <kbq-option [value]="value">{{ value }}</kbq-option>
                    }
                </kbq-select>
            </kbq-form-field>
            <kbq-form-field>
                <kbq-label>{{ t().main }}</kbq-label>
                <kbq-select [(ngModel)]="main">
                    @for (value of mainAxisAlignments; track value) {
                        <kbq-option [value]="value">{{ value }}</kbq-option>
                    }
                </kbq-select>
            </kbq-form-field>
            <kbq-form-field>
                <kbq-label>{{ t().cross }}</kbq-label>
                <kbq-select [(ngModel)]="cross">
                    @for (value of crossAxisAlignments; track value) {
                        <kbq-option [value]="value">{{ value }}</kbq-option>
                    }
                </kbq-select>
            </kbq-form-field>
            @for (control of spacing; track control.property) {
                <kbq-form-field>
                    <kbq-label>{{ t()[control.property] }}</kbq-label>
                    <kbq-select [(ngModel)]="control.size">
                        @for (size of spacingSizes; track size) {
                            <kbq-option [value]="size">{{ size }}</kbq-option>
                        }
                    </kbq-select>
                </kbq-form-field>
            }
            <kbq-form-field>
                <kbq-label>{{ t().wrap }}</kbq-label>
                <kbq-select [(ngModel)]="wrap">
                    @for (value of wrapModes; track value) {
                        <kbq-option [value]="value">{{ value }}</kbq-option>
                    }
                </kbq-select>
            </kbq-form-field>
            <div kbq-button-group orientation="vertical">
                <button
                    kbq-button
                    type="button"
                    [attr.aria-label]="t().addItem"
                    [disabled]="items().length >= maxItems"
                    (click)="addItem()"
                >
                    <i kbq-icon="kbq-plus_16"></i>
                </button>
                <button
                    kbq-button
                    type="button"
                    [attr.aria-label]="t().removeLastItem"
                    [disabled]="items().length <= 1"
                    (click)="removeLastItem()"
                >
                    <i kbq-icon="kbq-minus_16"></i>
                </button>
            </div>
        </div>
        <div
            class="example-preview"
            [class]="classes()"
            [style.--example-item-count]="items().length"
            [style.--example-selected-gap]="gap() === '0' ? '0px' : 'var(--kbq-size-' + gap() + ')'"
        >
            @for (item of items(); track item) {
                <div>{{ item }}</div>
            }
        </div>
    `,
    styleUrl: './layout-flex-playground-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'kbq-layout-column kbq-layout-gap-l kbq-layout-padding-xs' }
})
export class LayoutFlexPlaygroundExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly directions = ['row', 'column'] as const;
    protected readonly mainAxisAlignments = ['start', 'center', 'end', 'space-between', 'space-around'] as const;
    protected readonly crossAxisAlignments = ['start', 'center', 'end', 'stretch'] as const;
    protected readonly wrapModes = ['wrap', 'nowrap'] as const;
    protected readonly direction = signal('column');
    protected readonly main = signal('center');
    protected readonly cross = signal('stretch');
    protected readonly gap = signal('m');
    protected readonly spacingSizes = ['0', '3xs', 'xs', 'm', 'xl', '3xl'] as const;
    protected readonly spacing = [
        { property: 'gap', size: this.gap },
        { property: 'padding', size: signal('m') },
        { property: 'margin', size: signal('0') }
    ] as const;
    protected readonly wrap = signal('wrap');
    protected readonly maxItems = 20;
    protected readonly items = signal([1, 2, 3, 4]);
    protected readonly classes = computed(() => [
            `kbq-layout-${this.direction()}`,
            `kbq-layout-${this.wrap()}`,
            `kbq-layout-align-${this.main()}-${this.cross()}`,
            ...this.spacing
                .filter(({ size }) => size() !== '0')
                .map(({ property, size }) => `kbq-layout-${property}-${size()}`)
        ].join(' '));

    protected addItem(): void {
        if (this.items().length < this.maxItems) {
            this.items.update((items) => [...items, items.length + 1]);
        }
    }

    protected removeLastItem(): void {
        if (this.items().length > 1) {
            this.items.update((items) => items.slice(0, -1));
        }
    }
}
