import {
    InjectionToken,
    type ModelSignal,
    type OutputEmitterRef,
    type Provider,
    type Signal,
    type TemplateRef
} from '@angular/core';
import type { BehaviorSubject } from 'rxjs';
import type { KbqButton } from '@koobiq/components/button';
import {
    type KbqDeepPartial,
    type KbqFilterBarLocaleConfiguration,
    kbqLocaleConfigurationOverrideProvider,
    type KbqPanelMaxHeight,
    ruRULocaleData
} from '@koobiq/components/core';
import type { KbqFilterBar } from './filter-bar';
import type { KbqFilterBarNameContext } from './filter-bar-name';

// Re-exported so that the name this package's own token is typed with resolves from this package too:
// `KbqFilterBarConfiguration` used to be declared here, and the migration renames it in place.
export type { KbqFilterBarLocaleConfiguration };

/**
 * Default localized strings for the filter-bar, used when no `KBQ_LOCALE_SERVICE` (nor an explicit
 * `KBQ_FILTER_BAR_LOCALE_CONFIGURATION`) is provided. These are the Russian (`ru-RU`) strings, matching the
 * library-wide default-locale convention (every `KBQ_*_DEFAULT_LOCALE_CONFIGURATION` resolves to
 * `ruRULocaleData`).
 * Provide `KBQ_LOCALE_SERVICE` at the application root to localize the filter-bar for other locales.
 */
export const KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION: KbqFilterBarLocaleConfiguration = ruRULocaleData.filterBar;

/** Injection Token for providing configuration of filter-bar */
export const KBQ_FILTER_BAR_LOCALE_CONFIGURATION = new InjectionToken<KbqFilterBarLocaleConfiguration>(
    'KbqFilterBarLocaleConfiguration',
    {
        factory: () => KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION
    }
);

/**
 * Utility provider for `KBQ_FILTER_BAR_LOCALE_CONFIGURATION`. Only the strings you pass are overridden; the rest
 * keep following the active locale.
 */
export const kbqFilterBarLocaleConfigurationProvider = (
    configuration: KbqDeepPartial<KbqFilterBarLocaleConfiguration>
): Provider => kbqLocaleConfigurationOverrideProvider('filterBar', configuration);

/** @deprecated Use {@link KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION}. Will be removed in 22.0.0. */
export const KBQ_FILTER_BAR_DEFAULT_CONFIGURATION = KBQ_FILTER_BAR_DEFAULT_LOCALE_CONFIGURATION;
/** @deprecated Use {@link KBQ_FILTER_BAR_LOCALE_CONFIGURATION}. Will be removed in 22.0.0. */
export const KBQ_FILTER_BAR_CONFIGURATION = KBQ_FILTER_BAR_LOCALE_CONFIGURATION;

/**
 * Contract a pipe (or filter-bar sub-component) depends on instead of the concrete `KbqFilterBar`.
 * `KbqFilterBar` provides itself as {@link KBQ_FILTER_BAR_HOST}, so a pipe can be unit-tested against a
 * lightweight mock of this seam rather than a full bar. Members mirror the current `KbqFilterBar` surface;
 * they are expected to slim down once the state model moves to signals.
 */
export interface KbqFilterBarHost {
    /**
     * Localized strings and configuration for the filter-bar and its pipes. Read via `localeConfiguration()`:
     * the bar derives it from the active locale, so an override is registered with
     * `kbqFilterBarLocaleConfigurationProvider` or bound as `[localeOverrides]`.
     */
    readonly localeConfiguration: Signal<KbqFilterBarLocaleConfiguration>;

    /** Currently selected filter. A two-way-bindable `model()`: read via `filter()`, write via `filter.set()`. */
    readonly filter: ModelSignal<KbqFilter | null>;

    /** Templates used when adding a pipe (also hold the option lists). Read via `pipeTemplates()`. */
    readonly pipeTemplates: Signal<KbqPipeTemplate[]>;

    /** Whether selecting all options counts as selecting nothing. */
    readonly selectedAllEqualsSelectedNothing: Signal<boolean>;

    /** Whether the current filter is saved. */
    readonly isSaved: Signal<boolean>;
    /** Whether the current filter is changed. */
    readonly isChanged: Signal<boolean>;
    /** Whether the current filter is both saved and changed. */
    readonly isSavedAndChanged: Signal<boolean>;
    /** Whether the current filter is readonly. */
    readonly isReadOnly: Signal<boolean>;

    /**
     * Emits whenever a pipe value changes.
     * (The two-way-bound `filter` value is emitted by the `filter` model's `filterChange` output.)
     */
    readonly onChangePipe: OutputEmitterRef<KbqPipe>;
    /** Emits whenever a pipe is cleared. */
    readonly onClearPipe: OutputEmitterRef<KbqPipe>;
    /** Emits whenever a select/multiselect pipe closes. */
    readonly onClosePipe: OutputEmitterRef<KbqPipe>;

    /** Internal filter changes. */
    readonly internalFilterChanges: BehaviorSubject<KbqFilter | null>;
    /** Internal pipe-template changes. */
    readonly internalTemplatesChanges: BehaviorSubject<KbqPipeTemplate[] | null>;

    /**
     * Requests that an already-added pipe open its pop-up. A one-shot command handled synchronously by the
     * pipes that exist when it is dispatched, not retained state — clear it back to `null` after `next`. A
     * pipe that has not been rendered yet is opened with `openOnAdd` on the pipe itself, not through this.
     */
    readonly openPipe: BehaviorSubject<string | number | null>;
    /** Emits when the filter is reset. */
    readonly onResetFilter: BehaviorSubject<boolean>;

    /** Removes a pipe from the current filter and emits the change. */
    removePipe(pipe: KbqPipe): void;

    /**
     * Resolves a display name for the given context.
     * Pipes call this host seam so that a filter-bar-level resolver can localize names.
     */
    resolveName?(context: KbqFilterBarNameContext): string;

    /** Clears the current filter's "changed" flag. */
    resetFilterChangedState(): void;
}

/**
 * Injection token exposing the {@link KbqFilterBarHost} seam. `KbqFilterBar` provides itself via
 * `useExisting`, so pipes `inject(KBQ_FILTER_BAR_HOST)` instead of depending on the concrete bar.
 */
export const KBQ_FILTER_BAR_HOST = new InjectionToken<KbqFilterBarHost>('KBQ_FILTER_BAR_HOST');

/**
 * The concrete `KbqFilterBar`, for `KbqFilters`: it hands the bar on in `KbqSaveFilterEvent`, so the
 * {@link KbqFilterBarHost} seam is not enough, and importing the bar would close a cycle through its content query.
 *
 * @internal
 */
export const KBQ_FILTER_BAR = new InjectionToken<KbqFilterBar>('KbqFilterBar');

/**
 * Contract a projected child depends on instead of the concrete `KbqFilters`. `KbqFilters` provides
 * itself as {@link KBQ_FILTERS}, so a child declared in its template does not import the component that
 * declares it.
 */
export interface KbqFiltersHost {
    /** Remembers the control focus returns to once the save popover closes. */
    saveFocusedElement(button?: KbqButton): void;
}

/** Injection token exposing the {@link KbqFiltersHost} seam. */
export const KBQ_FILTERS = new InjectionToken<KbqFiltersHost>('KBQ_FILTERS');

/** list of pipe types available out of the box */
export enum KbqPipeTypes {
    ReadOnly = 'readonly',
    Text = 'text',
    /** Renders a bare input: no popover, never opens. Commits while typing (debounced), on Enter and on blur. */
    Input = 'input',
    Select = 'select',
    TreeSelect = 'tree-select',
    MultiSelect = 'multiselect',
    MultiTreeSelect = 'multi-tree-select',
    Date = 'date',
    Datetime = 'datetime'
}

// `string & {}` keeps the literal union members visible to autocomplete while still allowing custom pipe types.
export type KbqPipeType = `${KbqPipeTypes}` | (string & {});

export interface KbqDateTimeValue {
    name?: string;
    /** Optional key a name resolver can use to localize the preset name. */
    nameKey?: string;
    start?: string;
    end?: string;
}

export interface KbqSelectValue {
    name: string;
    value: unknown;
    /** Optional stable identifier used by the select/multi-select pipe comparators. */
    id?: string | number;
    /** Optional key a name resolver can use to localize the option name. */
    nameKey?: string;

    /**
     * Second line under `name` in the dropdown of the `select` / `multiselect` pipes. Ignored where a
     * `valueTemplate` owns the option.
     */
    caption?: string;
}

export interface KbqFilter {
    name: string;

    pipes: KbqPipe[];

    readonly: boolean;
    disabled: boolean;
    changed: boolean;
    // this is business logic state (like a flag)
    saved: boolean;
}

/**
 * How a `multi-tree-select` pipe counts selected nodes in the trigger badge.
 * See {@link KbqPipe.selectionCount}.
 */
export type KbqPipeSelectionCount = 'leaves' | 'branches';

export interface KbqPipe {
    name: string;
    /** Optional key a name resolver can use to localize the pipe name. */
    nameKey?: string;
    id?: string | number;
    type: KbqPipeType;
    value: unknown | null;

    search?: boolean;
    selectAll?: boolean;

    /**
     * `multiselect` / `multi-tree-select` pipes only: shows a counter of the elements "Select all" would
     * toggle next to its row — all of them, or only the ones matching the search while searching. Locked
     * values are not counted. Ignored by other pipe types. Default is `false`.
     */
    selectAllCounter?: boolean;

    /**
     * Tree-based pipes only (`tree-select`, `multi-tree-select`): whether the panel opens with every
     * branch expanded. When `false`, all branches start collapsed except the ancestors of the selected
     * node(s). Default is `true`.
     */
    defaultExpanded?: boolean;

    /**
     * `multi-tree-select` pipes only: which selected nodes the trigger badge counts.
     *
     * `'leaves'` counts each selected leaf and does not add its parent branch.
     * `'branches'` counts a branch whose every enabled leaf is selected as one item. A partly selected
     * branch counts each fully selected nested branch as one and counts the other selected leaves. A
     * selected branch with none of its leaves selected counts as one. An empty branch counts as nothing.
     * Disabled nodes are excluded from both counts. Neither mode changes the selected nodes or the pipe
     * value. A single node that counts as 0 is omitted from the trigger. The same field on the pipe
     * template supplies the mode when the pipe omits it; a value set on the pipe wins. Ignored by other
     * pipe types. Defaults to counting every selected node, branches and leaves alike.
     */
    selectionCount?: KbqPipeSelectionCount;

    openOnAdd?: boolean;
    openOnReset?: boolean;

    /**
     * This is special logic that unselect all items when all selected because "all selected = nothing selected".
     * Default is true
     * */
    selectedAllEqualsSelectedNothing?: boolean;

    cleanable: boolean;
    removable: boolean;
    disabled: boolean;
}

/**
 * One pipe as it is persisted: what identifies it, and what the user put in it.
 *
 * Deliberately not the pipe itself. A pipe built from a template keeps whatever that template carried
 * (`pipe-add.ts` strips only `values`, `valueTemplate`, and `selectionCount`), so it can hold a `compareWith`
 * function or a `DateTime` bound — things `JSON.stringify` drops silently rather than rejecting. Everything
 * but the value is rebuilt from the application's own filters and templates while restoring.
 */
export interface KbqFilterBarPipeState {
    /** `getId(pipe)` — the pipe's `id`, or its `name` when it has none. */
    id: string | number;

    /** The pipe's value, in whatever shape the pipe stores it. Has to survive `JSON.stringify`. */
    value: unknown;
}

/** The persisted state of a filter bar: which filter was selected, and the edits made to it. */
export interface KbqFilterBarState {
    /** `KbqFilter.name`, the only identity a filter has. Empty for a filter the user never saved. */
    name: string;

    /** Whether the filter carried unsaved changes. */
    changed: boolean;

    /** The filter's pipes, in order. */
    pipes: KbqFilterBarPipeState[];
}

export interface KbqPipeData<V> extends KbqPipe {
    value: V | null;
}

export interface KbqPipeTemplate extends Omit<KbqPipe, 'value'> {
    values?: unknown[];

    /**
     * Custom option content for `select` and `multiselect`, or custom leaf and branch content for
     * `tree-select` and `multi-tree-select`. Tree templates receive a {@link KbqMultiTreeSelectValueTemplateContext} with the
     * original `option` and current `search`; filtering and the trigger still use the node's `name`.
     * Ignored by other pipe types.
     */
    valueTemplate?: TemplateRef<any> | string;

    /**
     * Custom equality comparator forwarded to the underlying `kbq-select` of the `select` /
     * `multiselect` pipes. When omitted, the pipe's default id-based comparator (`compareByValue`)
     * is used. Ignored by other pipe types.
     */
    compareWith?: (o1: KbqSelectValue | null | undefined, o2: KbqSelectValue | null | undefined) => boolean;

    /**
     * Options whose selection cannot be removed by the user: they are always selected, render as
     * `disabled` with a checked checkbox, and survive both "select all" toggling and clearing the pipe.
     *
     * Entries have the same shape as the entries of the owning pipe's `value`: `KbqSelectValue` objects
     * for the `multiselect` pipe (matched with `compareWith`, falling back to the pipe's id-based
     * comparator), and raw node values for the `multi-tree-select` pipe. Locking a tree branch locks its
     * whole subtree. Ignored by other pipe types.
     */
    lockedValues?: unknown[];

    /**
     * Maximum height of the dropdown panel's scrollable list, in pixels, forwarded to the underlying
     * `kbq-select` / `kbq-tree-select` of the `select`, `multiselect`, `tree-select` and `multi-tree-select`
     * pipes. Omitting it — or passing `null` — keeps the select-family default of 256px, i.e. exactly eight
     * 32px options.
     *
     * The cap covers the scrollable list only, and the list's own padding is added on top of it, so a
     * multiple of the option height fits without a scrollbar. The pipe's search field is rendered above the
     * list and adds to the panel's total height, while the "select all" row scrolls with the options and is
     * counted by the cap. A value taller than the room left in the viewport is clipped by the overlay rather
     * than scrolled. Ignored by other pipe types.
     */
    panelMaxHeight?: KbqPanelMaxHeight;

    /**
     * Whether option names and captions in the dropdown wrap instead of being truncated to one line.
     * Applies to the `select`, `multiselect`, `tree-select` and `multi-tree-select` pipes independently of
     * `valueTemplate`; ignored by the other pipe types. Unrelated to `KbqSelect.multiline`, which lays the
     * trigger's values out in rows.
     */
    multilineOptions?: boolean;

    /**
     * Message shown in the dropdown of the `select`, `multiselect`, `tree-select` and `multi-tree-select`
     * pipes when `values` is empty. Defaults to the localized `pipe.noOptions` string. Ignored by other pipe
     * types.
     */
    noOptionsText?: string;

    /**
     * Earliest selectable instant for the `date` / `datetime` pipe custom period. Accepts any value the
     * configured `DateAdapter` can deserialize (with the default Luxon adapter: an ISO-8601 string, a
     * `Date`, or a `DateTime`). The `date` pipe uses only its day (pinned to the start of day). Ignored by
     * other pipe types.
     */
    minDateTime?: unknown;

    /**
     * Latest selectable instant for the `date` / `datetime` pipe custom period. See
     * {@link KbqPipeTemplate.minDateTime}. The `date` pipe uses only its day (pinned to the end of day).
     * Ignored by other pipe types.
     */
    maxDateTime?: unknown;

    /**
     * Minimum length of the `date` / `datetime` pipe custom period (`end − start`), as a Luxon
     * duration-like object, e.g. `{ days: 1 }` or `{ hours: 2 }`. When the selected period is shorter, the
     * editor shows an error and disables Apply. Ignored by other pipe types.
     *
     * Unlike {@link KbqPipeTemplate.minDateTime}, this value is NOT deserialized through the configured
     * `DateAdapter` — it is applied directly via the date value's own `.plus()`, so this option currently
     * assumes the default Luxon adapter and is not portable to other `DateAdapter` implementations (e.g.
     * the Moment adapter).
     */
    minInterval?: unknown;

    /**
     * Maximum length of the `date` / `datetime` pipe custom period (`end − start`). See
     * {@link KbqPipeTemplate.minInterval}. When the selected period is longer, the editor shows an error and
     * disables Apply. Ignored by other pipe types.
     */
    maxInterval?: unknown;
}

export interface KbqSaveFilterError {
    text?: string;
    nameAlreadyExists?: boolean;
}

/** saving statuses for KbqSaveFilterEvent */
export enum KbqSaveFilterStatuses {
    OnlyChanges = 'onlyChanges',
    NewName = 'newName',
    NewFilter = 'newFilter'
}

export interface KbqSaveFilterEvent {
    filter: KbqFilter;
    filterBar: KbqFilterBar;
    status?: KbqSaveFilterStatuses;
}

/** Flattened node */
export class KbqTreeSelectFlatNode {
    name = '';

    /** Optional key a name resolver can use to localize the node name. */
    nameKey?: string;
    value: unknown;
    level = 0;
    expandable = false;
    parent?: KbqTreeSelectFlatNode;

    /** Second line under `name` in the dropdown of the tree-select pipes. */
    caption?: string;
}

export interface KbqTreeSelectNode {
    children: KbqTreeSelectNode[] | null;
    name: string;
    /** Optional key a name resolver can use to localize the node name. */
    nameKey?: string;
    value: unknown;
    /** Second line under `name` in the dropdown of the tree-select pipes. Ignored when `valueTemplate` is used. */
    caption?: string;
}

/**
 * Build the file structure tree. The `value` is the Json object, or a sub-tree of a Json object.
 * The return value is the list of extends `KbqTreeSelectNode`.
 */
export function kbqBuildTree<T extends KbqTreeSelectNode>(value: Record<string, unknown>, level: number): T[] {
    const data: T[] = [];

    for (const [k, v] of Object.entries(value)) {
        const isBranch = typeof v === 'object' && v !== null && !(v as Record<string, unknown>)['value'];

        data.push({
            name: k.toString(),
            value: v,
            children: isBranch ? kbqBuildTree(v as Record<string, unknown>, level + 1) : null
        } as T);
    }

    return data;
}
