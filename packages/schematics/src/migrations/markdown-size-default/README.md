# markdown-size-default

Warn-only migration registered for 21.3.1. It reports Markdown articles without an explicit size
in external and inline templates, prepared HTML, and article style overrides. It never writes to the tree.

`KbqMarkdown` and the bare `.kbq-markdown` class now use the more compact `normal` size.
Choose `size="big"` or `.kbq-markdown_size_big` to keep the previous body text size.
In prepared HTML, add `.kbq-markdown_use-visited` to keep highlighting visited links.

The migration checks each element separately, including files with articles with and without explicit sizes. Explicit `size`, `[size]`, `.kbq-markdown_size_normal` and `.kbq-markdown_size_big` are left alone.
Unparseable source and programmatic class references are reported for manual review.

Prepared HTML also needs a `kbq-markdown__table-scroll` wrapper with `tabindex="0"` around wide tables, and `tabindex="0"` on scrollable `pre` elements. The component creates these when converting Markdown.
