import type { FormatterDurationTemplate } from '@koobiq/date-formatter';
// Type-only: `core/formatters` imports the locale data back, and a value import here would close the cycle.
import type { KbqSizeUnitsLocaleConfiguration } from '../formatters';
import type { KbqDeepPartial } from '../utils';

/**
 * Text the library exposes to assistive tech only: accessible names for the icon-only buttons and the
 * unlabelled regions it renders itself, and live-region announcements.
 *
 * An icon carries no text, so without one of these a button has no accessible name at all (AXE
 * `button-name`); the same holds for a landmark region (AXE `landmark-unique` / `region`). None of
 * these strings are ever displayed.
 */
export type KbqA11yLocaleConfiguration = {
    /**
     * Close button of a modal, popover, sidepanel, content panel, notification center or toast, and of
     * the expandable search, whose suffix collapses an empty field back to its icon.
     */
    close: string;
    /** Confirm button of an inline edit. */
    save: string;
    /** Announced while an inline edit saves a value in the background. */
    saving: string;
    /** Announced when a background save of an inline edit fails. */
    saveFailed: string;
    /** Discard button of an inline edit. */
    cancel: string;
    /** Name of the control that opens an inline edit's editor, when the host supplies none. */
    edit: string;
    /** Button removing every notification at once. */
    removeAll: string;
    /** Button removing one selected value, followed by that value's own text. */
    remove: string;
    /** Breadcrumbs navigation landmark, unless the consumer names it with an `aria-label` of its own. */
    breadcrumbs: string;
    /** Breadcrumbs button revealing the items hidden by overflow. */
    expandBreadcrumbs: string;
    /** Calendar button switching to the previous month. */
    previousMonth: string;
    /** Calendar button switching back to the current date. */
    currentDate: string;
    /** Calendar button switching to the next month. */
    nextMonth: string;
    /** Calendar drop-down list that picks the displayed month. */
    month: string;
    /** Calendar drop-down list that picks the displayed year. */
    year: string;
    /** Form field button that clears the control value. */
    clear: string;
    /** Password form field button that reveals the password. */
    showPassword: string;
    /** Password form field button that masks the password. */
    hidePassword: string;
    /** Separator that resizes the columns of a description list. */
    resizeColumns: string;
    /** Separator that resizes the panels of a splitter. */
    resizePanels: string;
    /** Region holding the stack of toast notifications. */
    toastRegion: string;
    /** Trailing action button of a list or tree option. */
    optionActions: string;
    /** Progress bar that carries neither an `aria-label` nor a projected `[kbq-progress-bar-text]`. */
    progressBar: string;
    /** Slider with a single value. */
    slider?: string;
    /** Lower bound of a range slider. */
    sliderStart?: string;
    /** Upper bound of a range slider. */
    sliderEnd?: string;
    /** Date part of a date and time field. */
    date: string;
    /** Time part of a date and time field. */
    time: string;
    /** Search field in a select or a dropdown that has no label, `aria-label` or placeholder of its own. */
    search: string;
};

/** Locale configuration for `KbqCodeBlockModule`. */
export type KbqCodeBlockLocaleConfiguration = {
    softWrapOnTooltip: string;
    softWrapOffTooltip: string;

    downloadTooltip: string;

    copiedTooltip: string;
    copyTooltip: string;

    viewAllText: string;
    viewLessText: string;

    /** Tooltip for the button that copies a link to a line or range. */
    copyLineLinkTooltip?: string;
    /** Keyboard shortcut for starting line navigation. */
    lineNavigationStartHint?: string;
    /** Keyboard instructions for moving between lines and leaving navigation. */
    lineNavigationHint?: string;
    /** Keyboard shortcuts for selecting a line or range. */
    lineSelectionHint?: string;
    /** Keyboard shortcut for copying a link during line navigation. */
    copyLineLinkHint?: string;
    /** Text announced before the active line number. */
    lineLabel?: string;
    /** Announcement for a line marked by the author. */
    markedLineLabel?: string;
    /** Text announced before the number of selected lines. */
    selectedLineCountLabel?: string;

    openExternalSystemTooltip: string;
};

/**
 * Locale configuration for `KbqActionsPanelModule`.
 */
export type KbqActionsPanelLocaleConfiguration = {
    closeTooltip: string;
};

/**
 * Locale configuration shared by the components that render a "select all" row: `hiddenItemsText` is read
 * by `KbqSelectModule` (`kbq-select`) only, while `selectAll` is read by `KbqSelectModule`, by
 * `KbqTreeModule` (`kbq-tree-selection`, including standalone usage outside `KbqTreeSelectModule`) and by
 * `KbqListModule` (`kbq-list-selection`).
 */
export type KbqSelectLocaleConfiguration = {
    /** Counter of the selected values that did not fit into the trigger. Supports the `{{ number }}` placeholder. */
    hiddenItemsText: string;
    /** Label of the "select all" master checkbox rendered by the `selectAll` input. */
    selectAll: string;
};

/**
 * Locale configuration for the `[kbqPopoverConfirm]` variant of `KbqPopoverModule`.
 *
 * Unlike {@link KbqA11yLocaleConfiguration} these strings are displayed: they are the default question and
 * the default confirm-button caption of a confirmation popover.
 */
export type KbqPopoverConfirmLocaleConfiguration = {
    /** Question rendered in the body of the confirmation popover. */
    confirmText: string;
    /** Caption of the button that confirms the action. */
    confirmButtonText: string;
};

/** Locale configuration for `KbqAppSwitcherModule`: the strings rendered by the app-switcher popup. */
export type KbqAppSwitcherLocaleConfiguration = {
    /** Placeholder and accessible name of the search field. */
    searchPlaceholder: string;
    /** Message shown when no application matches the search query. */
    searchEmptyResult: string;
    /** Heading above the list of other sites. */
    sitesHeader: string;
    /** Accessible name of the button that clears the search field. */
    clearSearch: string;
};

/**
 * Locale configuration for `KbqUsernameModule`.
 *
 * The site is rendered as a bare `(corp)` parenthetical, so its meaning is carried by punctuation
 * alone; `siteLabel` is the visually hidden word that names it for assistive tech.
 */
export type KbqUsernameLocaleConfiguration = {
    /** Word naming the site hint, e.g. `site`. Never displayed. */
    siteLabel: string;
};

/** Locale configuration for `KbqInlineEdit`. */
export type KbqInlineEditLocaleConfiguration = {
    /** Label rendered in view mode when the value is empty. */
    empty: string;
};

/**
 * Locale configuration for `KbqDatepickerModule`.
 *
 * Only `placeholder` reaches the rendered output — see `dateInput`.
 */
export type KbqDatepickerLocaleConfiguration = {
    /** Placeholder of the date input, in the locale's own notation (e.g. `дд.мм.гггг`). */
    placeholder: string;

    /**
     * Parsing/formatting pattern for the date input.
     *
     * Never read: the input format is resolved from `KBQ_DATE_FORMATS` and the date adapter's own config,
     * not from the locale data. Optional because `es-LA` and `pt-BR` never declared it.
     *
     * @deprecated Set the input format through `KBQ_DATE_FORMATS`. Will be removed in 22.0.0.
     */
    dateInput?: string;
};

/** Locale configuration for `KbqTimepickerModule`. */
export type KbqTimepickerLocaleConfiguration = {
    /** Placeholders keyed by the time format rendered by the input. */
    placeholder: {
        /** Placeholder for the `HH:mm:ss` format. */
        full: string;
        /** Placeholder for the `HH:mm` format. */
        short: string;
    };
};

/** Locale configuration for `KbqTimezoneModule`. */
export type KbqTimezoneLocaleConfiguration = {
    /** Placeholder of the search field inside the timezone select. */
    searchPlaceholder: string;
    /** Label of the group that holds every country other than the promoted one. */
    otherCountriesLabel: string;
};

/** Locale configuration for the navbar: the vertical collapse toggle and the horizontal «More» trigger. */
export type KbqNavbarLocaleConfiguration = {
    toggle: {
        /** Accessible name of the toggle while the navbar is collapsed. */
        expand: string;
        /** Accessible name of the toggle while the navbar is expanded. */
        collapse: string;
    };

    /**
     * Accessible name of the horizontal navbar's trigger revealing the items hidden by overflow. Left out by a
     * full custom configuration, the trigger falls back to the default locale's name.
     */
    more?: string;
};

/** Locale configuration for `KbqSearchExpandableModule`. */
export type KbqSearchExpandableLocaleConfiguration = {
    /** Accessible name and tooltip of the collapsed search trigger. */
    tooltip: string;
    /** Placeholder of the expanded search field. */
    placeholder: string;
};

/** Locale configuration for `KbqNotificationCenterModule`. */
export type KbqNotificationCenterLocaleConfiguration = {
    /** Heading of the notification center. */
    notifications: string;
    /** Accessible name of a single notification's remove button. */
    remove: string;
    /** Label of the action clearing every notification at once. */
    removeAll: string;
    /** Label of the "do not disturb" switch. */
    doNotDisturb: string;
    /** Label of the "show pop-up notifications" switch. */
    showPopUpNotifications: string;
    /** Message shown when there is nothing to display. */
    noNotifications: string;
    /** Message shown when loading the notifications failed. */
    failedToLoadNotifications: string;
    /** Label of the button retrying a failed load. */
    repeat: string;
    /** Announced while the next page of notifications is loading. */
    loadingMore: string;
    /** Accessible name of the unread marker, which is otherwise conveyed by a dot alone. */
    unread: string;
};

/** Locale configuration for `KbqFilterBarModule` and its pipes. */
export type KbqFilterBarLocaleConfiguration = {
    reset: {
        buttonName: string;
    };
    search: {
        tooltip: string;
        placeholder: string;
    };
    filters: {
        defaultName: string;
        saveNewFilterTooltip: string;
        searchPlaceholder: string;
        searchEmptyResult: string;
        saveAsNewFilter: string;
        /** Header of the rename popover; it also names the popover's name field. */
        saveChangesHeader: string;
        /** Label of the filter-actions item that saves the pending changes. */
        saveChangesButton: string;
        /** Header of the popover that saves a new filter; it also names the popover's name field. */
        saveAsNewHeader: string;
        /** Label of the filter-actions item that saves the current filter as a new one. */
        saveAsNewButton: string;
        change: string;
        resetChanges: string;
        remove: string;
        errorHint: string;
        saveButton: string;
        cancelButton: string;
        actionsTooltip: string;
    };
    add: {
        tooltip: string;
        /** Announced after a filter is added. Supports the `{{ name }}` placeholder. */
        addedAnnouncement: string;
    };
    refresher: {
        refresh: string;
        settings: string;
    };
    pipe: {
        clearButtonTooltip: string;
        removeButtonTooltip: string;
        applyButton: string;
        emptySearchResult: string;
        selectAll: string;
        /** Shown in the dropdown of an option pipe whose template has no values. */
        noOptions: string;
    };
    datePipe: {
        customPeriod: string;
        customPeriodFrom: string;
        customPeriodTo: string;
        customPeriodErrorHint: string;
        /** Supports the `{{ value }}` placeholder. */
        customPeriodMinIntervalErrorHint: string;
        /** Supports the `{{ value }}` placeholder. */
        customPeriodMaxIntervalErrorHint: string;
        backToPeriodSelection: string;
    };
};

/** Options for overriding locale-based number formatting */
export type KbqNumberFormatOptions = {
    /** Overrides the default group separator in the formatted output */
    viewGroupSeparator?: string;
};

/**
 * Locale configuration for number rounding used by `KbqRoundDecimalPipe`.
 *
 * Maps each rounding unit to its localized label and carries the surrounding
 * formatting options.
 *
 * @docs-private
 */
export type KbqNumberRoundingLocaleConfiguration = {
    /** Separator placed between the number and its rounding unit label. */
    separator: string;
    /** Separator placed between the integer and fractional parts. */
    groupSeparator: string;
    /** Label for the thousand unit. */
    thousand: string;
    /** Label for the million unit. */
    million: string;
    /** Label for the billion unit. */
    billion: string;
    /** Label for the trillion unit (always provided). */
    trillion: string;
};

/** Locale configuration for `KbqNumberInput`. */
export type KbqInputNumberLocaleConfiguration = {
    /** Characters recognized as group (thousands) separators. */
    groupSeparator: string[];
    /** Character used for the decimal separator */
    fractionSeparator: string;
    /** Number of digits before applying group separators */
    startFormattingFrom?: number;
} & KbqNumberFormatOptions;

/** Locale configuration for the number formatter pipes. */
export type KbqFormattersLocaleConfiguration = {
    number: {
        rounding: KbqNumberRoundingLocaleConfiguration;
        /** Present only for the locales that override the group separator of the decimal pipe. */
        decimal?: KbqNumberFormatOptions;
    };
};

/** Locale configuration for the library's inputs. */
export type KbqInputLocaleConfiguration = {
    number: KbqInputNumberLocaleConfiguration;
};

/** Locale configuration for `KbqClampedText` */
export type KbqClampedTextLocaleConfiguration = {
    openText: string;
    closeText: string;
    /** Collapsed trigger label for the expanded list view. Supports the `{exceededItemCount}` placeholder. */
    showMoreText: string;
    /** Сollapsed trigger label for the inline "more" trigger. Supports the `{exceededItemCount}` placeholder; falls back to `moreText` when not set. */
    showMoreTextCompact?: string; // TODO: will be required in the next major release

    /**
     * Short word used for the inline "more" trigger.
     *
     * @deprecated Use `showMoreTextCompact` instead; it supports per-locale word order and placeholders.
     */
    moreText: string;
};

/** Locale configuration for `KbqTimeRange` */
export type KbqTimeRangeLocaleConfiguration = {
    title: {
        placeholder: string;
    };
    editor: {
        from: string;
        to: string;
        apply: string;
        cancel: string;
        rangeLabel: string;
        /** Reported when both ends of the range leave `minDate`/`maxDate`. Supports the `{{ value }}` placeholder. */
        outOfBoundsError: string;
        allTime: string;
        currentQuarter: string;
        currentYear: string;
        /** Label for the `allTime` option in the presets list, as opposed to the trigger label in `allTime` */
        allTimeOption?: string;
        /** Label for the `currentQuarter` option in the presets list, as opposed to the trigger label in `currentQuarter` */
        currentQuarterOption?: string;
        /** Label for the `currentYear` option in the presets list, as opposed to the trigger label in `currentYear` */
        currentYearOption?: string;
    };
    durationTemplate: {
        title: FormatterDurationTemplate;
        option: FormatterDurationTemplate;
    };
};

export interface KbqBaseFileUploadLocaleConfiguration {
    captionText: string;
    captionTextOnlyFolder: string;
    captionTextWithFolder: string;
    browseLink: string;
    browseLinkFolder: string;
    browseLinkFolderMixed?: string;

    /**
     * Tooltip on the delete icon. The accessible name comes from {@link KbqA11yLocaleConfiguration.remove}
     * (and the file name for the multiple uploader), not from this string.
     */
    remove: string;
}

export interface KbqMultipleFileUploadLocaleConfiguration extends KbqBaseFileUploadLocaleConfiguration {
    captionTextWhenSelected: string;
    captionTextForCompactSize: string;
    title: string;
}

/**
 * Announcements the uploaders push into their own live region.
 *
 * Unlike {@link KbqA11yLocaleConfiguration} these are not names of controls: nothing renders them,
 * they are read out once when the file list changes.
 */
export type KbqFileUploadA11yLocaleConfiguration = {
    /** Announced after a file is added; `{{ fileName }}` is replaced with its name. */
    fileAdded: string;
    /** Announced after a file is removed; `{{ fileName }}` is replaced with its name. */
    fileRemoved: string;
    /** Announced when part of a selection is discarded — a duplicate, or everything past the first file. */
    filesNotAdded: string;
};

/** Labels of both upload flavours, and the announcements neither of them renders. */
export type KbqFileUploadLocaleConfiguration = {
    /** Announcements of file list changes, read out rather than rendered. */
    a11y: KbqFileUploadA11yLocaleConfiguration;
    /** Labels of the uploader that holds one file. */
    single: KbqBaseFileUploadLocaleConfiguration;
    /** Labels of the uploader that holds a list, including its title and compact caption. */
    multiple: KbqMultipleFileUploadLocaleConfiguration;
};

/**
 * The localized strings of a locale — the shape of `ruRULocaleData` and its siblings.
 *
 * Split from {@link KbqLocaleFormattersData} because the two halves live in separate files and are
 * merged into one locale entry by `KBQ_DEFAULT_LOCALE_DATA_FACTORY`.
 */
export interface KbqLocaleStringsData {
    a11y: KbqA11yLocaleConfiguration;
    select: KbqSelectLocaleConfiguration;
    datepicker: KbqDatepickerLocaleConfiguration;
    timepicker: KbqTimepickerLocaleConfiguration;
    fileUpload: KbqFileUploadLocaleConfiguration;
    codeBlock: KbqCodeBlockLocaleConfiguration;
    timezone: KbqTimezoneLocaleConfiguration;
    actionsPanel: KbqActionsPanelLocaleConfiguration;
    filterBar: KbqFilterBarLocaleConfiguration;
    clampedText: KbqClampedTextLocaleConfiguration;
    navbar: KbqNavbarLocaleConfiguration;
    searchExpandable: KbqSearchExpandableLocaleConfiguration;
    appSwitcher: KbqAppSwitcherLocaleConfiguration;
    timeRange: KbqTimeRangeLocaleConfiguration;
    notificationCenter: KbqNotificationCenterLocaleConfiguration;
    popoverConfirm: KbqPopoverConfirmLocaleConfiguration;
    /** Strings of `kbq-username`, none of which it renders visibly. */
    username: KbqUsernameLocaleConfiguration;
    /** Visible empty-state label of `KbqInlineEdit`. */
    inlineEdit: KbqInlineEditLocaleConfiguration;
}

/** The number and size formatting rules of a locale — the shape of `ruRUFormattersData` and its siblings. */
export interface KbqLocaleFormattersData {
    formatters: KbqFormattersLocaleConfiguration;
    input: KbqInputLocaleConfiguration;
    sizeUnits: KbqSizeUnitsLocaleConfiguration;
}

/**
 * Every localized string and formatting rule the library reads, keyed by section.
 *
 * This is the contract for custom locale data registered through `KBQ_LOCALE_DATA` or
 * `KbqLocaleService.addLocale()`, and the shape `KbqLocaleService.getParams()` resolves against.
 */
export interface KbqLocaleData extends KbqLocaleStringsData, KbqLocaleFormattersData {}

/** Name of a section of {@link KbqLocaleData}, as accepted by `KbqLocaleService.getParams()`. */
export type KbqLocaleSection = keyof KbqLocaleData;

/** Identifiers of the locales shipped with the library. */
export type KbqLocaleId = 'en-US' | 'es-LA' | 'pt-BR' | 'ru-RU' | 'tk-TM';

/**
 * A locale identifier: one of the shipped {@link KbqLocaleId}s, or any other string for a locale
 * registered through `KBQ_LOCALE_DATA` / `addLocale()`. The `string & {}` arm keeps the set open while
 * still offering the shipped ids as completions.
 */
export type KbqLocaleIdLike = KbqLocaleId | (string & {});

/** An entry of the locale registry, used to render locale pickers. */
export type KbqLocaleItem = {
    id: KbqLocaleIdLike;
    /** Name of the locale in that locale's own language. */
    name: string;
};

/** The resolved locale registry: every known locale keyed by id, plus the list used by locale pickers. */
export type KbqLocaleDataMap = Record<string, KbqLocaleData> & { items: KbqLocaleItem[] };

/** Locale data with every section — and every key within a section — optional. */
export type KbqPartialLocaleData = KbqDeepPartial<KbqLocaleData>;

/**
 * Shape accepted by `KBQ_LOCALE_DATA`. Each locale may be partial: `KbqLocaleService` merges what it
 * receives over the default locale, so a consumer only has to supply the strings they want to change.
 */
export interface KbqLocaleDataInput {
    items?: KbqLocaleItem[];
    [localeId: string]: KbqPartialLocaleData | KbqLocaleItem[] | undefined;
}
