/**
 * Ordered fallback placements of the built-in overflow tooltip of list options (select, dropdown,
 * tree-select, tags, autocomplete, timezone): right first, left as the only fallback, never above or
 * below — a tooltip that opens over the list would cover the neighbouring options.
 *
 * @docs-private
 */
export const KBQ_OPTION_TOOLTIP_FALLBACK_PLACEMENTS: readonly ['right', 'left'] = ['right', 'left'];
