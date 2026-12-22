import { TemplatePortal } from '@angular/cdk/portal';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    contentChild,
    inject,
    input,
    type OnChanges,
    type OnDestroy,
    type OnInit,
    signal,
    type SimpleChanges,
    TemplateRef,
    viewChild,
    ViewContainerRef,
    ViewEncapsulation
} from '@angular/core';
import { Subject } from 'rxjs';
import {
    KBQ_CUSTOM_SCROLL_STRATEGY_PROVIDER,
    KBQ_SELECT_SCROLL_STRATEGY,
    type KbqPopUpPlacementValues,
    PopUpPlacements
} from '@koobiq/components/core';
import { KBQ_DROPDOWN_SCROLL_STRATEGY } from '@koobiq/components/dropdown';
import { KBQ_TAB_ACTION, type KbqTabAction } from './tab-action.directive';
import { KbqTabContent } from './tab-content.directive';
import { KBQ_TAB_LABEL, type KbqTabLabel } from './tab-label.directive';

@Component({
    selector: 'kbq-tab',
    // Create a template for the content of the <kbq-tab> so that we can grab a reference to this
    // TemplateRef and use it in a Portal to render the tab content in the appropriate place in the
    // tab-group.
    template: '<ng-template><ng-content /></ng-template>',
    providers: [
        ...[KBQ_SELECT_SCROLL_STRATEGY, KBQ_DROPDOWN_SCROLL_STRATEGY].map((token) =>
            KBQ_CUSTOM_SCROLL_STRATEGY_PROVIDER(token, (overlay) => () => overlay.scrollStrategies.close())
        )
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    exportAs: 'kbqTab'
})
export class KbqTab implements OnInit, OnChanges, OnDestroy {
    private readonly viewContainerRef = inject(ViewContainerRef);

    /** @docs-private */
    readonly tooltipTitleInput = input<string | undefined>(undefined, { alias: 'tooltipTitle' });

    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** Placement of the tooltip shown for a truncated or empty label. */
    readonly tooltipPlacement = input<KbqPopUpPlacementValues>(PopUpPlacements.Right);

    /** Plain text label for the tab, used when there is no template label. */
    readonly textLabel = input('', { alias: 'label' });
    readonly empty = input<boolean, unknown>(false, { transform: booleanAttribute });
    readonly tabId = input<string>(undefined!);

    private readonly templateLabelQuery = contentChild(KBQ_TAB_LABEL);
    private readonly actionQuery = contentChild(KBQ_TAB_ACTION);

    /**
     * Template provided in the tab content that will be used if present, used to enable lazy-loading
     */
    readonly explicitContent = contentChild(KbqTabContent, { read: TemplateRef });

    /** Template inside the KbqTab view that contains an `<ng-content>`. */
    readonly implicitContent = viewChild.required(TemplateRef);

    private _templateLabel?: KbqTabLabel;
    private _tooltipTitle = '';
    private _disabled: boolean = false;
    private readonly activeState = signal(false);
    private _overflowTooltipTitle = '';

    /** Portal that will be the hosted content of the tab */
    private contentPortal: TemplatePortal | null = null;

    /** Emits whenever the internal state of the tab changes. */
    readonly stateChanges = new Subject<void>();

    /**
     * The relatively indexed position where 0 represents the center, negative is left, and positive
     * represents the right.
     */
    position: number | null = null;

    /**
     * The initial relatively index origin of the tab if it was created and selected after there
     * was already a selected tab. Provides context of what position the tab should originate from.
     */
    origin: number | null = null;

    /** @docs-private */
    get content(): TemplatePortal | null {
        return this.contentPortal;
    }

    /**
     * The label template of the tab: the `kbqTabLabel` in its content, or else the one assigned in code. `undefined`
     * for a tab labelled with text.
     */
    get templateLabel(): KbqTabLabel | undefined {
        return this.templateLabelQuery() ?? this._templateLabel;
    }

    set templateLabel(value: KbqTabLabel) {
        this.setTemplateLabelInput(value);
    }

    get tooltipTitle(): string {
        return this.overflowTooltipTitle + this._tooltipTitle;
    }

    set tooltipTitle(value: string) {
        this._tooltipTitle = value;
    }

    /** Whether the tab is disabled: it cannot be selected and has no interactive states. */
    get disabled(): boolean {
        return this._disabled;
    }

    set disabled(value: boolean) {
        if (value !== this.disabled) {
            this._disabled = value;
        }
    }

    /** Whether the tab label contains only an icon (no text). */
    get iconOnlyLabel(): boolean {
        return this.templateLabel?.iconOnly() ?? false;
    }

    /**
     * Action template for this tab. Absent on an icon-only tab: the action is not part of that layout.
     * @description Action template for this tab. Absent on an icon-only tab: the action is not part of that layout.
     */
    get action(): KbqTabAction | undefined {
        return this.iconOnlyLabel ? undefined : this.actionQuery();
    }

    /** Whether the tab is currently active. A template that reads it is updated when it changes. */
    get isActive(): boolean {
        return this.activeState();
    }

    set isActive(value: boolean) {
        this.activeState.set(value);
    }

    get isOverflown(): boolean {
        return !!this._overflowTooltipTitle;
    }

    get overflowTooltipTitle(): string {
        if (this.isOverflown) {
            return `${this._overflowTooltipTitle}\n`;
        }

        return '';
    }

    set overflowTooltipTitle(value: string) {
        this._overflowTooltipTitle = value;
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member, except that `undefined` resets a member
        // typed without it to its default; unbound, it leaves what code wrote.
        if (changes['tooltipTitleInput']) {
            this.tooltipTitle = this.tooltipTitleInput() ?? '';
        }

        if (changes['disabledInput']) {
            const disabled = this.disabledInput();

            if (disabled !== undefined) this.disabled = disabled;
        }

        if (changes['textLabel'] || changes['disabledInput'] || changes['tooltipTitleInput']) {
            this.stateChanges.next();
        }
    }

    ngOnInit(): void {
        this.contentPortal = new TemplatePortal(
            this.explicitContent() || this.implicitContent(),
            this.viewContainerRef
        );
    }

    ngOnDestroy(): void {
        this.stateChanges.complete();
    }

    /**
     * Keeps a label template assigned in code, used while the content of the tab has none. A falsy value is
     * ignored.
     *
     * @docs-private
     */
    protected setTemplateLabelInput(value: KbqTabLabel) {
        if (value) {
            this._templateLabel = value;
        }
    }
}
