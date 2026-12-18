import { moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, signal, type WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqBadgeModule } from '@koobiq/components/badge';
import { KbqOptionModule } from '@koobiq/components/core';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqListModule, type KbqListSelectionDroppedEvent } from '@koobiq/components/list';

@Component({
    selector: 'e2e-list-states',
    imports: [KbqListModule, KbqIconModule, KbqBadgeModule],
    template: `
        <div data-testid="e2eScreenshotTarget" style="width: 400px">
            <kbq-list-selection class="cdk-keyboard-focused">
                <kbq-list-option>Normal</kbq-list-option>
                <kbq-list-option class="kbq-hovered">Hovered</kbq-list-option>
                <kbq-list-option class="kbq-active">Active</kbq-list-option>
                <kbq-list-option class="kbq-focused">Focused</kbq-list-option>
                <kbq-list-option class="kbq-selected">Selected</kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-hovered">Selected + Hover</kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-active">Selected + Active</kbq-list-option>
                <kbq-list-option class="kbq-disabled">Disabled</kbq-list-option>
            </kbq-list-selection>

            <br />

            <kbq-list-selection class="cdk-keyboard-focused" multiple="keyboard">
                <kbq-list-option>Normal</kbq-list-option>
                <kbq-list-option class="kbq-hovered">Hovered</kbq-list-option>
                <kbq-list-option class="kbq-active">Active</kbq-list-option>
                <kbq-list-option class="kbq-focused">Focused</kbq-list-option>
                <kbq-list-option class="kbq-selected">Selected</kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-hovered">Selected + Hover</kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-active">Selected + Active</kbq-list-option>
                <kbq-list-option class="kbq-disabled">Disabled</kbq-list-option>
            </kbq-list-selection>

            <br />

            <kbq-list-selection class="cdk-keyboard-focused" multiple="checkbox">
                <kbq-list-option>Normal</kbq-list-option>
                <kbq-list-option class="kbq-hovered">Hovered</kbq-list-option>
                <kbq-list-option class="kbq-active">Active</kbq-list-option>
                <kbq-list-option class="kbq-focused">Focused</kbq-list-option>
                <kbq-list-option class="kbq-selected">Selected</kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-hovered">Selected + Hover</kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-active">Selected + Active</kbq-list-option>
                <kbq-list-option class="kbq-disabled">Disabled</kbq-list-option>
            </kbq-list-selection>

            <br />

            <kbq-list-selection class="cdk-keyboard-focused">
                <kbq-list-option>
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        Normal
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-hovered">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        hovered
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-hovered">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">hovered</div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-active">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        active
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-focused">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        focused
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-focused">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">focused</div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-selected">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        selected
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-hovered">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">selected + hovered</div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-focused">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">selected + focused</div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-disabled">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        disabled
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
            </kbq-list-selection>

            <br />

            <kbq-list-selection class="cdk-keyboard-focused" multiple="checkbox">
                <kbq-list-option>
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        Normal
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-hovered">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        hovered
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-hovered">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">hovered</div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-active">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        active
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-focused">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        focused
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-focused">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">focused</div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-selected">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        selected
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-hovered">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">selected + hovered</div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-selected kbq-focused">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">selected + focused</div>
                    <kbq-option-action />
                </kbq-list-option>
                <kbq-list-option class="kbq-disabled">
                    <i kbq-icon="kbq-play_16"></i>

                    <div class="kbq-layout-row kbq-layout-align-space-between">
                        disabled
                        <kbq-badge style="align-self: center" badgeColor="theme" [compact]="true">badge</kbq-badge>
                    </div>
                    <kbq-option-action />
                </kbq-list-option>
            </kbq-list-selection>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListStates'
    }
})
export class E2eListStates {}

@Component({
    selector: 'e2e-list-selection-state',
    imports: [KbqListModule, FormsModule],
    template: `
        <kbq-list-selection multiple="checkbox" [(ngModel)]="selected">
            <kbq-list-option [value]="1">Selected</kbq-list-option>
            <kbq-list-option disabled [value]="2">Selected + Disabled</kbq-list-option>
            <kbq-list-option [value]="3">Selected</kbq-list-option>
        </kbq-list-selection>
    `,
    styles: `
        :host {
            display: block;
            width: 400px;
            padding: 8px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListSelectionState'
    }
})
export class E2eListSelectionState {
    protected readonly selected = [1, 2, 3];
}

/**
 * Unlike `E2eListStates`, this fixture forces no state classes at all — the option action must be
 * revealed by real hover / real keyboard focus only. See `kbq-option-action-visibility` mixin.
 */
@Component({
    selector: 'e2e-list-option-action-visibility',
    imports: [KbqListModule, KbqOptionModule, KbqDropdownModule],
    template: `
        <div data-testid="e2eScreenshotTarget" style="width: 400px">
            <kbq-list-selection data-testid="e2eList">
                @for (option of options; track option) {
                    <kbq-list-option [attr.data-testid]="option">
                        {{ option }}
                        <kbq-option-action [kbqDropdownTriggerFor]="dropdown" />
                    </kbq-list-option>
                }
            </kbq-list-selection>
        </div>

        <kbq-dropdown #dropdown>
            <button kbq-dropdown-item data-testid="dropdownItem">action</button>
        </kbq-dropdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListOptionActionVisibility'
    }
})
export class E2eListOptionActionVisibility {
    protected readonly options = ['option-1', 'option-2', 'option-3'];
}

/**
 * Two connected draggable lists. Reordering never mutates the data on its own, so the fixture applies
 * every `dropped` event itself — exactly what a consumer has to do.
 */
@Component({
    selector: 'e2e-list-drag-and-drop',
    imports: [KbqListModule],
    template: `
        <div data-testid="e2eScreenshotTarget" style="display: flex; gap: 16px; width: 400px">
            <kbq-list-selection
                #source="kbqListSelection"
                data-testid="e2eSourceList"
                dragCursor="grab"
                style="flex: 1"
                [connectedTo]="[target]"
                [draggable]="true"
                (dropped)="handleDropped($event)"
            >
                @for (item of sourceItems(); track item) {
                    <kbq-list-option [attr.data-testid]="item" [value]="item">{{ item }}</kbq-list-option>
                }
            </kbq-list-selection>
            <kbq-list-selection
                #target="kbqListSelection"
                data-testid="e2eTargetList"
                dragCursor="grab"
                style="flex: 1"
                [connectedTo]="[source]"
                [draggable]="true"
                (dropped)="handleDropped($event)"
            >
                @for (item of targetItems(); track item) {
                    <kbq-list-option [attr.data-testid]="item" [value]="item">{{ item }}</kbq-list-option>
                }
            </kbq-list-selection>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListDragAndDrop'
    }
})
export class E2eListDragAndDrop {
    protected readonly sourceItems = signal(['source-1', 'source-2', 'source-3']);
    protected readonly targetItems = signal(['target-1']);

    protected handleDropped({
        previousIndex,
        currentIndex,
        previousContainer,
        container,
        option
    }: KbqListSelectionDroppedEvent): void {
        const fromSource = this.sourceItems().includes(option.value);
        const source = fromSource ? this.sourceItems : this.targetItems;

        if (previousContainer === container) {
            const items = [...source()];

            moveItemInArray(items, previousIndex, currentIndex);
            source.set(items);

            return;
        }

        const target = fromSource ? this.targetItems : this.sourceItems;
        const from = [...source()];
        const to = [...target()];

        transferArrayItem(from, to, previousIndex, currentIndex);

        source.set(from);
        target.set(to);
    }
}

/** A list whose options are picked up by a projected handle rather than by the whole row. */
@Component({
    selector: 'e2e-list-drag-handle',
    imports: [KbqListModule, KbqIconModule],
    template: `
        <kbq-list-selection
            style="width: 200px"
            data-testid="e2eHandleList"
            [draggable]="true"
            (dropped)="dropped($event)"
        >
            @for (item of items(); track item) {
                <kbq-list-option [attr.data-testid]="item" [value]="item">
                    <i kbq-icon="kbq-grip-vertical-s_16" cdkDragHandle></i>
                    {{ item }}
                </kbq-list-option>
            }
        </kbq-list-selection>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListDragHandle'
    }
})
export class E2eListDragHandle {
    protected readonly items = signal(['handle-1', 'handle-2', 'handle-3']);

    protected dropped({ previousIndex, currentIndex }: KbqListSelectionDroppedEvent): void {
        const items = [...this.items()];

        moveItemInArray(items, previousIndex, currentIndex);
        this.items.set(items);
    }
}

/**
 * A draggable list split into sections by a group and a divider, with one option that cannot be moved.
 * The backing array stays flat: the sections are slices of it, so the indices `dropped` reports address
 * it directly.
 */
@Component({
    selector: 'e2e-list-drag-grouped',
    imports: [KbqListModule, KbqDividerModule],
    template: `
        <kbq-list-selection
            style="width: 240px"
            data-testid="e2eGroupedList"
            [draggable]="true"
            (dropped)="dropped($event)"
        >
            @for (item of beforeGroup(); track item) {
                <kbq-list-option [attr.data-testid]="item" [value]="item">{{ item }}</kbq-list-option>
            }
            <kbq-optgroup label="GROUP HEADER">
                @for (item of grouped(); track item) {
                    <kbq-list-option [attr.data-testid]="item" [value]="item">{{ item }}</kbq-list-option>
                }
            </kbq-optgroup>
            <kbq-divider aria-hidden="true" />
            @for (item of afterDivider(); track item) {
                <kbq-list-option [attr.data-testid]="item" [draggable]="item !== pinned()" [value]="item">
                    {{ item }}
                </kbq-list-option>
            }
        </kbq-list-selection>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListDragGrouped'
    }
})
export class E2eListDragGrouped {
    protected readonly items = signal(['row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6', 'row-7']);
    protected readonly pinned = signal('row-7');
    protected readonly beforeGroup = computed(() => this.items().slice(0, 2));
    protected readonly grouped = computed(() => this.items().slice(2, 5));
    protected readonly afterDivider = computed(() => this.items().slice(5));

    protected dropped({ previousIndex, currentIndex }: KbqListSelectionDroppedEvent): void {
        const items = [...this.items()];

        moveItemInArray(items, previousIndex, currentIndex);
        this.items.set(items);
    }
}

/**
 * The two shapes of the drag preview side by side. The left list keeps the default text preview and
 * carries everything that must not reach it — a checkbox, an icon, an action button — plus a caption
 * and a label too long to fit. The right list opts back into the clone.
 */
@Component({
    selector: 'e2e-list-drag-preview',
    imports: [KbqListModule, KbqIconModule, KbqOptionModule],
    template: `
        <!-- Explicit widths rather than a flexible column: a row never wraps, so a long label would blow one out. -->
        <div style="display: flex; gap: 16px">
            <kbq-list-selection
                style="width: 320px"
                multiple="checkbox"
                data-testid="e2eTextPreviewList"
                [draggable]="true"
                (dropped)="dropped(textItems, $event)"
            >
                @for (item of textItems(); track item.id) {
                    <kbq-list-option [attr.data-testid]="item.id" [value]="item">
                        <i kbq-icon="kbq-star_16"></i>
                        {{ item.label }}
                        @if (item.caption) {
                            <span kbq-list-option-caption>{{ item.caption }}</span>
                        }
                        <kbq-option-action />
                    </kbq-list-option>
                }
            </kbq-list-selection>
            <kbq-list-selection
                style="width: 320px"
                multiple="checkbox"
                dragPreview="full"
                data-testid="e2eFullPreviewList"
                [draggable]="true"
                (dropped)="dropped(fullItems, $event)"
            >
                @for (item of fullItems(); track item.id) {
                    <kbq-list-option [attr.data-testid]="item.id" [value]="item">{{ item.label }}</kbq-list-option>
                }
            </kbq-list-selection>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListDragPreview'
    }
})
export class E2eListDragPreview {
    protected readonly textItems = signal([
        { id: 'plain', label: 'Plain label' },
        { id: 'captioned', label: 'Captioned label', caption: 'Caption of its own' },
        {
            id: 'long',
            label: 'A label long enough that no sane preview could show all of it without running off the screen',
            caption:
                'A caption at least as long as the label above it, so that the preview has to cut off both of its lines and not just the first'
        }
    ]);
    protected readonly fullItems = signal([
        { id: 'full-1', label: 'Full 1' },
        { id: 'full-2', label: 'Full 2' }
    ]);

    protected dropped<T>(
        items: WritableSignal<T[]>,
        { previousIndex, currentIndex }: KbqListSelectionDroppedEvent
    ): void {
        const next = [...items()];

        moveItemInArray(next, previousIndex, currentIndex);
        items.set(next);
    }
}

/**
 * The three states of the "select all" master checkbox, plus a disabled list. The first three carry a
 * disabled option, so the checkbox reading "checked" over a partly disabled list is visible too; the
 * fourth disables the list itself, which empties the set the row can act on and reads as unchecked.
 */
@Component({
    selector: 'e2e-list-select-all-states',
    imports: [KbqListModule, FormsModule],
    template: `
        <div data-testid="e2eScreenshotTarget" style="display: flex; flex-direction: column; gap: 16px; width: 400px">
            <kbq-list-selection aria-label="Nothing selected" data-testid="e2eListEmpty" multiple="checkbox" selectAll>
                @for (option of options; track option) {
                    <kbq-list-option [disabled]="option === 'Option 3'" [value]="option">{{ option }}</kbq-list-option>
                }
            </kbq-list-selection>

            <kbq-list-selection
                aria-label="Some selected"
                data-testid="e2eListPartial"
                multiple="checkbox"
                selectAll
                [(ngModel)]="partiallySelected"
            >
                @for (option of options; track option) {
                    <kbq-list-option [disabled]="option === 'Option 3'" [value]="option">{{ option }}</kbq-list-option>
                }
            </kbq-list-selection>

            <kbq-list-selection
                aria-label="All selected"
                data-testid="e2eListFull"
                multiple="checkbox"
                selectAll
                [(ngModel)]="fullySelected"
            >
                @for (option of options; track option) {
                    <kbq-list-option [disabled]="option === 'Option 3'" [value]="option">{{ option }}</kbq-list-option>
                }
            </kbq-list-selection>

            <kbq-list-selection
                aria-label="Disabled"
                data-testid="e2eListDisabled"
                disabled
                multiple="checkbox"
                selectAll
                [(ngModel)]="disabledSelected"
            >
                @for (option of options; track option) {
                    <kbq-list-option [value]="option">{{ option }}</kbq-list-option>
                }
            </kbq-list-selection>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListSelectAllStates'
    }
})
export class E2eListSelectAllStates {
    protected readonly options = ['Option 1', 'Option 2', 'Option 3', 'Option 4'];

    // Fields rather than inline array literals: a literal is a fresh reference on every check, which
    // would let a later change-detection pass write the initial value back over what the test just did.
    protected partiallySelected = ['Option 1'];
    protected fullySelected = ['Option 1', 'Option 2', 'Option 4'];
    protected disabledSelected = ['Option 1'];
}

/** Interactive link and button list items next to a plain static item inside `kbq-list`. */
@Component({
    selector: 'e2e-list-navigation',
    imports: [KbqListModule],
    template: `
        <div style="width: 300px">
            <kbq-list data-testid="e2eNavList">
                <a kbq-list-item data-testid="linkNormal" href="#normal">Link normal</a>
                <a kbq-list-item class="kbq-selected" data-testid="linkSelected" href="#selected">Link selected</a>
                <a kbq-list-item disabled data-testid="linkDisabled" href="#disabled">Link disabled</a>
                <button kbq-list-item data-testid="buttonNormal" type="button">Button normal</button>
                <button kbq-list-item disabled data-testid="buttonDisabled" type="button">Button disabled</button>
                <kbq-list-item data-testid="plainItem">Plain item</kbq-list-item>
            </kbq-list>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListNavigation'
    }
})
export class E2eListNavigation {}

/** Visual states of interactive link and button list items (and a plain static item) for screenshot baselines. */
@Component({
    selector: 'e2e-list-navigation-states',
    imports: [KbqListModule],
    template: `
        <div data-testid="e2eScreenshotTarget" style="display: flex; gap: 16px; width: 616px">
            <kbq-list style="width: 300px">
                <a kbq-list-item href="#normal">Link normal</a>
                <a kbq-list-item class="kbq-hovered" href="#hovered">Link hovered</a>
                <a kbq-list-item class="kbq-active" href="#active">Link active</a>
                <a kbq-list-item class="cdk-keyboard-focused" href="#focused">Link keyboard focused</a>
                <a kbq-list-item class="kbq-selected" href="#selected">Link selected</a>
                <a kbq-list-item class="kbq-selected kbq-hovered" href="#selected-hovered">Link selected + hover</a>
                <a kbq-list-item class="kbq-selected kbq-active" href="#selected-active">Link selected + active</a>
                <a kbq-list-item disabled href="#disabled">Link disabled</a>
                <a kbq-list-item class="kbq-selected" disabled href="#selected-disabled">Link selected + disabled</a>
            </kbq-list>

            <kbq-list style="width: 300px">
                <button kbq-list-item type="button">Button normal</button>
                <button kbq-list-item class="kbq-hovered" type="button">Button hovered</button>
                <button kbq-list-item class="kbq-active" type="button">Button active</button>
                <button kbq-list-item class="cdk-keyboard-focused" type="button">Button keyboard focused</button>
                <button kbq-list-item class="kbq-selected" type="button">Button selected</button>
                <button kbq-list-item class="kbq-selected kbq-hovered" type="button">Button selected + hover</button>
                <button kbq-list-item class="kbq-selected kbq-active" type="button">Button selected + active</button>
                <button kbq-list-item disabled type="button">Button disabled</button>
                <button kbq-list-item class="kbq-selected" disabled type="button">Button selected + disabled</button>
                <kbq-list-item>Plain item</kbq-list-item>
            </kbq-list>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eListNavigationStates'
    }
})
export class E2eListNavigationStates {}
