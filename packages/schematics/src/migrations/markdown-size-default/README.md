# markdown-size-default

Warn-only migration registered for 21.3.1. It reports Markdown articles without an explicit size
in external and inline templates, prepared HTML, and article style overrides. It never writes to the tree.

`KbqMarkdown` and the bare `.kbq-markdown` class now use `normal`: body text 14/20 and H1 18/26.
Choose `size="big"` or `.kbq-markdown_big` to keep body text 16/24. The big heading scale adapts
to the article container: H1 is 36px at 480px and wider, and 24px below 480px.

The migration checks each element separately, including files with articles with and without explicit sizes. Explicit `size`, `[size]`, `.kbq-markdown_normal` and `.kbq-markdown_big` are left alone.
Unparseable source and programmatic class references are reported for manual review.

Prepared HTML also needs a `kbq-markdown__table-scroll` wrapper with `tabindex="0"` around wide tables, and `tabindex="0"` on scrollable `pre` elements. The component creates these when converting Markdown.
