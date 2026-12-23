import { FocusMonitor, InputModalityDetector } from '@angular/cdk/a11y';
import {
    type AfterViewInit,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    type ElementRef,
    inject,
    input,
    output,
    type TemplateRef,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { distinctUntilChanged, filter, merge } from 'rxjs';
import { KbqAlertModule } from '@koobiq/components/alert';
import { type KbqButton, KbqButtonModule } from '@koobiq/components/button';
import { KbqFormsModule, KbqTestId } from '@koobiq/components/core';
import { KbqInputModule } from '@koobiq/components/input';
import type { KbqPopoverTrigger } from '@koobiq/components/popover';
import type { KbqFilterBar } from './filter-bar';
import {
    type KbqFilter,
    type KbqSaveFilterError,
    type KbqSaveFilterEvent,
    KbqSaveFilterStatuses
} from './filter-bar.types';

/**
 * The "save / rename filter" popover, extracted from `KbqFilters` (SRP). Owns the save form state, the
 * name control, validation/error display and the save/rename flow. It declares the popover's header,
 * content and footer templates and pushes them imperatively onto the trigger it is given (via the
 * `popoverTrigger` input), so there is no cross-component template binding on the parent (which would
 * otherwise risk `ExpressionChangedAfterItHasBeenCheckedError`). `KbqFilters` keeps the trigger (on its
 * main button), focus management and the public `filterSavedSuccessfully`/`filterSavedUnsuccessfully` API,
 * delegating to this component.
 *
 * @docs-private
 */
@Component({
    selector: 'kbq-filter-save-popover',
    imports: [ReactiveFormsModule, KbqButtonModule, KbqFormsModule, KbqInputModule, KbqAlertModule, KbqTestId],
    template: `
        @let strings = filterBar().localeConfiguration().filters;

        <ng-template #header>{{ popoverHeader }}</ng-template>

        <ng-template #content>
            @if (showFilterSavingError) {
                <kbq-alert
                    kbqTestId="filter-bar-save-popover-error"
                    class="kbq-filters__save-error"
                    role="alert"
                    alertColor="error"
                    alertStyle="colored"
                    [compact]="true"
                >
                    {{ filterSavingErrorText }}
                </kbq-alert>
            }
            <div class="kbq-form-vertical">
                <div class="kbq-form__row">
                    <kbq-form-field class="kbq-form__control">
                        <input
                            #newFilterName
                            kbqInput
                            kbqTestId="filter-bar-save-popover-name-input"
                            type="text"
                            [attr.aria-label]="popoverHeader"
                            [formControl]="filterName"
                            (keydown.enter)="saveAsNew($event)"
                        />
                    </kbq-form-field>
                </div>
            </div>
        </ng-template>

        <ng-template #footer>
            <button
                #saveFilterButton
                kbq-button
                kbqTestId="filter-bar-save-popover-save-button"
                type="button"
                class="kbq-filters__save-button"
                color="contrast"
                kbqStyle="filled"
                [class.kbq-progress]="isSaving"
                [disabled]="isSaving"
                (click)="saveAsNew()"
            >
                {{ strings.saveButton }}
            </button>
            <button
                kbq-button
                kbqTestId="filter-bar-save-popover-cancel-button"
                type="button"
                color="contrast-fade"
                kbqStyle="filled"
                [disabled]="isSaving"
                (click)="close(true)"
            >
                {{ strings.cancelButton }}
            </button>
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        // The whole template is pushed onto the popover trigger imperatively; remove the empty host from
        // layout entirely, since it would otherwise be an inline box in normal flow or a phantom item
        // in the parent's (`.kbq-filters`, flex) layout.
        style: 'display: none'
    }
})
export class KbqFilterSavePopover implements AfterViewInit {
    private readonly changeDetectorRef = inject(ChangeDetectorRef);
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly inputModalityDetector = inject(InputModalityDetector);

    /** Popover trigger owned by the parent (`KbqFilters` main button). */
    readonly popoverTrigger = input.required<KbqPopoverTrigger>();

    /** Filter bar, used for the save payload, the current filter and localized strings. */
    readonly filterBar = input.required<KbqFilterBar>();

    /** Emits when the user saves/renames a filter. */
    readonly save = output<KbqSaveFilterEvent>();

    /** Emits when the popover closes; the boolean requests focus restoration by the parent. */
    readonly closed = output<boolean>();

    /** @docs-private */
    readonly headerTemplate = viewChild.required<TemplateRef<unknown>>('header');

    /** @docs-private */
    readonly contentTemplate = viewChild.required<TemplateRef<unknown>>('content');

    /** @docs-private */
    readonly footerTemplate = viewChild.required<TemplateRef<unknown>>('footer');
    private readonly newFilterName = viewChild.required<ElementRef>('newFilterName');
    private readonly saveFilterButton = viewChild.required<KbqButton>('saveFilterButton');

    /** Custom error text passed to `showError()`; `null` when the locale-derived default should be used. */
    private customErrorText: string | null = null;

    /** new filter name for saving */
    filterName: FormControl<string | null> = new FormControl<string | null>(null);

    /** true if saving a new filter, false if saving changes in filter */
    saveNewFilter: boolean = false;
    showFilterSavingError: boolean = false;
    isSaving: boolean = false;

    /**
     * Filter saving error text (custom or locale-derived).
     *
     * @docs-private
     */
    get filterSavingErrorText(): string {
        return this.customErrorText ?? this.filterBar().localeConfiguration().filters.errorHint;
    }

    /**
     * Header of the popover, which depends on the mode: a new filter or a new name for the current one.
     * It doubles as the caption of the unlabelled name field.
     */
    get popoverHeader(): string {
        const strings = this.filterBar().localeConfiguration().filters;

        return this.saveNewFilter ? strings.saveAsNewHeader : strings.saveChangesHeader;
    }

    ngAfterViewInit(): void {
        // Push the templates onto the parent's trigger imperatively (no parent-side binding).
        const trigger = this.popoverTrigger();

        trigger.header = this.headerTemplate();
        trigger.content = this.contentTemplate();
        trigger.footer = this.footerTemplate();
    }

    openSaveAsNewFilterPopover() {
        this.saveNewFilter = true;

        this.preparePopover();
    }

    openChangeFilterNamePopover() {
        this.saveNewFilter = false;

        this.preparePopover();
    }

    saveAsNew(event?: Event) {
        if (this.filterName.invalid) return;

        const name = this.filterName.value || '';

        // @todo default filter
        // Shallow structural copy (new filter + new pipes array + per-pipe shallow copy), mirroring
        // `KbqFilters.selectFilter`. Avoids `structuredClone` so non-cloneable custom pipe `value`
        // payloads survive a save; every pipe writes `value` by reassignment, never in place.
        const current = this.filterBar().filter();
        const filter: KbqFilter = current
            ? { ...current, pipes: current.pipes.map((pipe) => ({ ...pipe })) }
            : ({ pipes: [] } as unknown as KbqFilter);

        filter.name = name;

        // Renaming only relabels the filter: its `saved`/`changed` flags (and therefore the pending
        // "save changes" action) are left untouched, so a dirty filter stays dirty under its new name.
        // Creating a filter is the opposite — the current pipe values become its initial saved state.
        if (this.saveNewFilter) {
            filter.saved = true;
            filter.changed = false;
        }

        this.isSaving = true;
        this.popoverTrigger().preventClose = true;
        this.filterName.disable();

        this.save.emit({
            filter,
            filterBar: this.filterBar(),
            status: this.saveNewFilter ? KbqSaveFilterStatuses.NewFilter : KbqSaveFilterStatuses.NewName
        });

        event?.preventDefault();
    }

    showError(error?: KbqSaveFilterError) {
        if (error?.nameAlreadyExists) {
            this.filterName.setErrors({ filterNameAlreadyExist: true });
        }

        this.showFilterSavingError = true;

        this.customErrorText = error?.text ?? null;
    }

    close = (restoreFocus: boolean = true) => {
        this.popoverTrigger().hide();

        this.closed.emit(restoreFocus);

        setTimeout(() => this.changeDetectorRef.detectChanges());

        this.showFilterSavingError = false;
    };

    /** Hide the popover on a successful save. Focus restoration is handled by the parent. */
    savedSuccessfully() {
        this.isSaving = false;
        this.popoverTrigger().preventClose = false;

        this.popoverTrigger().hide();

        this.changeDetectorRef.markForCheck();
    }

    /** Release the saving state after a failed save (the error itself is shown by the host via `showError`). */
    savedUnsuccessfully() {
        this.isSaving = false;
        this.popoverTrigger().preventClose = false;

        this.filterName.enable();
        // Put focus back on the re-enabled Save button so the retry is reachable, via FocusMonitor with the
        // user's current input modality (same rule as `KbqBasePipe.currentFocusOrigin`, duplicated as a
        // one-line expression here since this component isn't a `KbqBasePipe` subclass and can't reach that
        // protected getter). A hardcoded `'keyboard'` origin (what `focusViaKeyboard()` does) would paint
        // the focus ring even when the save came from a click. The `disabled` guard mirrors
        // `focusViaKeyboard()`'s own early return: it doesn't trigger in the normal single-attempt flow, but
        // protects a retry that re-disables the button before this deferred callback runs.
        setTimeout(() => {
            const button = this.saveFilterButton();

            if (button.disabled) return;

            this.focusMonitor.focusVia(button.elementRef, this.inputModalityDetector.mostRecentModality ?? 'program');
        });

        this.changeDetectorRef.markForCheck();
    }

    private preparePopover() {
        this.filterName = new FormControl<string>(this.filterBar().filter()?.name || '', Validators.required);

        const trigger = this.popoverTrigger();

        trigger.show();

        // Tie to the popover instance (recreated each open) so this per-open control's subscription
        // doesn't accumulate across open/close cycles.
        this.filterName.valueChanges
            .pipe(distinctUntilChanged(), takeUntilDestroyed(trigger.instanceDestroyRef))
            .subscribe(() => (this.showFilterSavingError = false));

        merge(...trigger.defaultClosingActions())
            .pipe(
                filter(() => !this.isSaving),
                takeUntilDestroyed(trigger.instanceDestroyRef)
            )
            .subscribe(() => this.close(false));

        trigger.visibleChange
            .pipe(
                filter((state) => !state),
                takeUntilDestroyed(trigger.instanceDestroyRef)
            )
            .subscribe(this.close);

        setTimeout(() => {
            this.newFilterName().nativeElement.focus();
            this.filterName.setErrors(null);
        });
    }
}
