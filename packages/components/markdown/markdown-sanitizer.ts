const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const MAX_VERIFICATION_PASSES = 3;
const MAX_DEPTH = 256;

const ALLOWED_ELEMENTS: ReadonlySet<string> = new Set([
    'a',
    'abbr',
    'address',
    'article',
    'aside',
    'b',
    'bdi',
    'bdo',
    'blockquote',
    'br',
    'caption',
    'cite',
    'code',
    'col',
    'colgroup',
    'dd',
    'del',
    'details',
    'dfn',
    'div',
    'dl',
    'dt',
    'em',
    'figcaption',
    'figure',
    'footer',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'header',
    'hr',
    'i',
    'img',
    'input',
    'ins',
    'kbd',
    'li',
    'main',
    'mark',
    'nav',
    'ol',
    'p',
    'pre',
    'q',
    'rp',
    'rt',
    'ruby',
    's',
    'samp',
    'section',
    'small',
    'span',
    'strong',
    'sub',
    'summary',
    'sup',
    'table',
    'tbody',
    'td',
    'tfoot',
    'th',
    'thead',
    'time',
    'tr',
    'u',
    'ul',
    'var',
    'wbr'
]);

/**
 * Elements dropped with their entire subtree rather than unwrapped: executable, embedding, foreign-namespace,
 * rawtext/RCDATA, document-metadata and form elements.
 */
const DROP_SUBTREE_ELEMENTS: ReadonlySet<string> = new Set([
    'annotation-xml',
    'applet',
    'area',
    'audio',
    'base',
    'button',
    'canvas',
    'datalist',
    'dialog',
    'embed',
    'fencedframe',
    'fieldset',
    'form',
    'frame',
    'frameset',
    'head',
    'iframe',
    'link',
    'map',
    'math',
    'meta',
    'noembed',
    'noframes',
    'noscript',
    'object',
    'optgroup',
    'option',
    'param',
    'plaintext',
    'portal',
    'script',
    'select',
    'slot',
    'source',
    'style',
    'svg',
    'template',
    'textarea',
    'title',
    'track',
    'video',
    'xml',
    'xmp'
]);

const ALLOWED_ARIA_ATTRIBUTES: ReadonlySet<string> = new Set([
    'aria-checked',
    'aria-colcount',
    'aria-colindex',
    'aria-colspan',
    'aria-current',
    'aria-disabled',
    'aria-expanded',
    'aria-hidden',
    'aria-label',
    'aria-level',
    'aria-multiline',
    'aria-multiselectable',
    'aria-orientation',
    'aria-placeholder',
    'aria-posinset',
    'aria-pressed',
    'aria-readonly',
    'aria-roledescription',
    'aria-rowcount',
    'aria-rowindex',
    'aria-rowspan',
    'aria-selected',
    'aria-setsize',
    'aria-sort',
    'aria-valuemax',
    'aria-valuemin',
    'aria-valuenow',
    'aria-valuetext'
]);

const ALLOWED_ROLES: ReadonlySet<string> = new Set([
    'alert',
    'blockquote',
    'caption',
    'cell',
    'code',
    'columnheader',
    'definition',
    'deletion',
    'emphasis',
    'figure',
    'group',
    'heading',
    'img',
    'insertion',
    'list',
    'listitem',
    'mark',
    'none',
    'note',
    'paragraph',
    'presentation',
    'region',
    'row',
    'rowgroup',
    'rowheader',
    'separator',
    'status',
    'strong',
    'subscript',
    'superscript',
    'table',
    'term',
    'time'
]);

const ALLOWED_DIR_VALUES: ReadonlySet<string> = new Set(['ltr', 'rtl', 'auto']);
const ALLOWED_ALIGN_VALUES: ReadonlySet<string> = new Set(['left', 'center', 'right', 'justify']);
const ALLOWED_SCOPE_VALUES: ReadonlySet<string> = new Set(['row', 'col', 'rowgroup', 'colgroup']);
const ALLOWED_TARGET_VALUES: ReadonlySet<string> = new Set(['_self', '_blank']);
const ALLOWED_REL_TOKENS: ReadonlySet<string> = new Set([
    'bookmark',
    'external',
    'nofollow',
    'noopener',
    'noreferrer',
    'tag',
    'ugc'
]);
const ALLOWED_IMG_LOADING_VALUES: ReadonlySet<string> = new Set(['lazy', 'eager']);
const ALLOWED_IMG_DECODING_VALUES: ReadonlySet<string> = new Set(['async', 'sync', 'auto']);
const ALLOWED_TABINDEX_VALUES: ReadonlySet<string> = new Set(['0', '-1']);

const TABLE_ALIGN_ELEMENTS: ReadonlySet<string> = new Set([
    'col',
    'colgroup',
    'table',
    'tbody',
    'td',
    'tfoot',
    'th',
    'thead',
    'tr'
]);
const TABLE_CELL_ELEMENTS: ReadonlySet<string> = new Set(['td', 'th']);
const CITE_ELEMENTS: ReadonlySet<string> = new Set(['blockquote', 'del', 'ins', 'q']);
const DATETIME_ELEMENTS: ReadonlySet<string> = new Set(['del', 'ins', 'time']);

const UNSIGNED_INT_PATTERN = /^\d+$/;
const SIGNED_INT_PATTERN = /^-?\d+$/;
// eslint-disable-next-line no-control-regex
const ASCII_CONTROL_PATTERN = /[\u0000-\u001f\u007f-\u009f]/;
const RELATIVE_URL_PATTERN = /^[^:/?#]*(?:[/?#]|$)/;
const SAFE_LINK_SCHEME_PATTERN = /^(?:https?|mailto|tel):/i;
const SAFE_HTTP_SCHEME_PATTERN = /^https?:/i;
const SAFE_RASTER_DATA_IMAGE_PATTERN = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=]+$/i;

const TABLE_SCROLL_CLASS = 'kbq-markdown__table-scroll';

/**
 * Per-Document cache of inert HTML documents (`createHTMLDocument('')`). Using a `WeakMap` ensures each SSR
 * request's Domino document is garbage-collected automatically.
 */
const inertDocuments = new WeakMap<Document, Document>();

/**
 * Tracks the last sanitized HTML returned by each `KbqMarkdownService` instance so `KbqMarkdown` can avoid
 * double sanitization on the stock path while still sanitizing output from overridden service providers.
 */
const lastSanitizedByService = new WeakMap<object, string>();

/** Records a verified HTML string produced by `owner` for the component trust boundary. */
export const recordSanitizedMarkdownHtml = (owner: object, html: string): void => {
    lastSanitizedByService.set(owner, html);
};

/** Consumes a previously recorded verified HTML string for `owner`. */
export const consumeVerifiedMarkdownHtml = (owner: object, html: string): boolean => {
    if (lastSanitizedByService.get(owner) === html) {
        lastSanitizedByService.delete(owner);

        return true;
    }

    return false;
};

interface SanitizePassResult {
    container: Element;
    dirty: boolean;
}

interface TraversalFrame {
    sourceNodes: readonly Node[];
    index: number;
    targetParent: Element;
    parentTag: string;
    grandParentTag: string;
    depth: number;
}

const getInertDocument = (doc: Document): Document => {
    let inert = inertDocuments.get(doc);

    if (!inert) {
        inert = doc.implementation?.createHTMLDocument?.('') ?? doc;
        inertDocuments.set(doc, inert);
    }

    return inert;
};

const parseInert = (doc: Document, html: string): { root: Node; inertDoc: Document } => {
    const inertDoc = getInertDocument(doc);

    if (inertDoc !== doc) {
        const div = inertDoc.createElement('div');

        div.innerHTML = html;

        return { root: div, inertDoc };
    }

    const template = doc.createElement('template');

    template.innerHTML = html;

    return { root: template.content, inertDoc: doc };
};

const isSafeUrl = (rawValue: string, kind: 'link' | 'cite' | 'img'): boolean => {
    if (ASCII_CONTROL_PATTERN.test(rawValue)) {
        return false;
    }

    const trimmed = rawValue.trim();

    if (!trimmed) {
        return kind === 'link' && rawValue === '';
    }

    if (kind === 'img' && SAFE_RASTER_DATA_IMAGE_PATTERN.test(trimmed)) {
        return true;
    }

    if (RELATIVE_URL_PATTERN.test(trimmed)) {
        return true;
    }

    if (kind === 'link') {
        return SAFE_LINK_SCHEME_PATTERN.test(trimmed);
    }

    return SAFE_HTTP_SCHEME_PATTERN.test(trimmed);
};

const getValidatedAttributes = (element: Element): Attr[] | null => {
    const rawAttributes = element.attributes;

    if (!rawAttributes || typeof rawAttributes.length !== 'number') {
        return null;
    }

    const attributes: Attr[] = [];

    for (let i = 0; i < rawAttributes.length; i++) {
        const attr = rawAttributes.item(i);

        if (!attr || typeof attr.name !== 'string' || typeof attr.value !== 'string') {
            return null;
        }

        attributes.push(attr);
    }

    return attributes;
};

const reconstructTaskListCheckbox = (
    inertDoc: Document,
    source: Element,
    parentTag: string,
    grandParentTag: string
): { node: Element | null; dirty: boolean; failed: boolean } => {
    const insideListItem = parentTag === 'li' || (parentTag === 'p' && grandParentTag === 'li');

    if (!insideListItem) {
        return { node: null, dirty: true, failed: false };
    }

    const attributes = getValidatedAttributes(source);

    if (!attributes) {
        return { node: null, dirty: true, failed: true };
    }

    let isCheckbox = false;
    let isDisabled = false;
    let isChecked = false;
    let ariaLabel: string | null = null;
    let dirty = false;

    for (const attr of attributes) {
        if (attr.namespaceURI != null) {
            dirty = true;
            continue;
        }

        const name = attr.name.toLowerCase();

        if (name === 'type') {
            if (attr.value.trim().toLowerCase() === 'checkbox') {
                isCheckbox = true;

                if (attr.value !== 'checkbox' || attr.name !== 'type') {
                    dirty = true;
                }
            } else {
                return { node: null, dirty: true, failed: false };
            }
        } else if (name === 'disabled') {
            isDisabled = true;

            if (attr.value !== '' || attr.name !== 'disabled') {
                dirty = true;
            }
        } else if (name === 'checked') {
            isChecked = true;

            if (attr.value !== '' || attr.name !== 'checked') {
                dirty = true;
            }
        } else if (name === 'aria-label') {
            const normalized = attr.value.replace(/\s+/g, ' ').trim();

            if (normalized) {
                ariaLabel = normalized;

                if (attr.name !== 'aria-label' || attr.value !== normalized) {
                    dirty = true;
                }
            } else {
                dirty = true;
            }
        } else {
            dirty = true;
        }
    }

    if (!isCheckbox || !isDisabled) {
        return { node: null, dirty: true, failed: false };
    }

    const checkbox = inertDoc.createElement('input');

    if (isChecked) {
        checkbox.setAttribute('checked', '');
    }

    checkbox.setAttribute('disabled', '');
    checkbox.setAttribute('type', 'checkbox');

    if (ariaLabel) {
        checkbox.setAttribute('aria-label', ariaLabel);
    }

    return { node: checkbox, dirty, failed: false };
};

const allowedToken = (value: string, allowed: ReadonlySet<string>): string | null => {
    const normalized = value.trim().toLowerCase();

    return allowed.has(normalized) ? normalized : null;
};

const sanitizeAttributeValue = (tagName: string, name: string, value: string): string | null => {
    if (name === 'title' || name === 'lang' || ALLOWED_ARIA_ATTRIBUTES.has(name)) {
        return value;
    }

    if (name === 'dir') {
        return allowedToken(value, ALLOWED_DIR_VALUES);
    }

    if (name === 'role') {
        return allowedToken(value, ALLOWED_ROLES);
    }

    if (tagName === 'a' && name === 'href') {
        return isSafeUrl(value, 'link') ? value.trim() : null;
    }

    if (tagName === 'img') {
        if (name === 'src') {
            return isSafeUrl(value, 'img') ? value.trim() : null;
        }

        if (name === 'alt') {
            return value;
        }

        if (name === 'loading') {
            return allowedToken(value, ALLOWED_IMG_LOADING_VALUES);
        }

        if (name === 'decoding') {
            return allowedToken(value, ALLOWED_IMG_DECODING_VALUES);
        }
    }

    if (TABLE_ALIGN_ELEMENTS.has(tagName) && name === 'align') {
        return allowedToken(value, ALLOWED_ALIGN_VALUES);
    }

    if (TABLE_CELL_ELEMENTS.has(tagName)) {
        if (name === 'scope') {
            return allowedToken(value, ALLOWED_SCOPE_VALUES);
        }

        if (name === 'abbr') {
            return value;
        }
    }

    if (
        (tagName === 'img' && (name === 'width' || name === 'height')) ||
        (TABLE_CELL_ELEMENTS.has(tagName) && (name === 'colspan' || name === 'rowspan')) ||
        ((tagName === 'col' || tagName === 'colgroup') && name === 'span')
    ) {
        const trimmed = value.trim();

        return UNSIGNED_INT_PATTERN.test(trimmed) ? trimmed : null;
    }

    if ((tagName === 'ol' && name === 'start') || (tagName === 'li' && name === 'value')) {
        const trimmed = value.trim();

        return SIGNED_INT_PATTERN.test(trimmed) ? trimmed : null;
    }

    if ((tagName === 'ol' && name === 'reversed') || (tagName === 'details' && name === 'open')) {
        return '';
    }

    if (DATETIME_ELEMENTS.has(tagName) && name === 'datetime') {
        return value;
    }

    if (CITE_ELEMENTS.has(tagName) && name === 'cite') {
        return isSafeUrl(value, 'cite') ? value.trim() : null;
    }

    return null;
};

const copyAllowedAttributes = (
    source: Element,
    target: Element,
    tagName: string
): { dirty: boolean; failed: boolean } => {
    const attributes = getValidatedAttributes(source);

    if (!attributes) {
        return { dirty: true, failed: true };
    }

    let dirty = false;
    let rawTabindex: string | null = null;
    let hasTableScrollClass = false;
    let targetValue: string | null = null;
    let rawRelValue: string | null = null;

    for (const attr of attributes) {
        if (attr.namespaceURI != null) {
            dirty = true;
            continue;
        }

        const name = attr.name.toLowerCase();
        const value = attr.value;

        if (name !== attr.name) {
            dirty = true;
        }

        if (name === 'class') {
            target.setAttribute('class', value);

            if (tagName === 'div' && value.trim().split(/\s+/).includes(TABLE_SCROLL_CLASS)) {
                hasTableScrollClass = true;
            }

            continue;
        }

        if (name === 'tabindex') {
            rawTabindex = value;
            continue;
        }

        if (tagName === 'a' && name === 'target') {
            const normalized = allowedToken(value, ALLOWED_TARGET_VALUES);

            if (normalized !== null) {
                targetValue = normalized;
            }

            dirty ||= normalized !== value;
            continue;
        }

        if (tagName === 'a' && name === 'rel') {
            rawRelValue = value;
            continue;
        }

        const sanitized = sanitizeAttributeValue(tagName, name, value);

        if (sanitized !== null) {
            target.setAttribute(name, sanitized);
        }

        dirty ||= sanitized !== value;
    }

    if (rawTabindex !== null) {
        const trimmed = rawTabindex.trim();

        if ((tagName === 'pre' || (tagName === 'div' && hasTableScrollClass)) && ALLOWED_TABINDEX_VALUES.has(trimmed)) {
            target.setAttribute('tabindex', trimmed);

            if (trimmed !== rawTabindex) {
                dirty = true;
            }
        } else {
            dirty = true;
        }
    }

    if (tagName === 'a') {
        if (targetValue !== null) {
            target.setAttribute('target', targetValue);
        }

        if (rawRelValue !== null || targetValue === '_blank') {
            const tokens = new Set<string>();
            const rawTokens = (rawRelValue ?? '').trim().split(/\s+/).filter(Boolean);

            for (const token of rawTokens) {
                const normalized = token.toLowerCase();

                if (ALLOWED_REL_TOKENS.has(normalized)) {
                    tokens.add(normalized);
                } else {
                    dirty = true;
                }
            }

            if (targetValue === '_blank') {
                tokens.add('noopener');
                tokens.add('noreferrer');
            }

            if (tokens.size > 0) {
                const normalizedRel = Array.from(tokens).join(' ');

                target.setAttribute('rel', normalizedRel);

                if (normalizedRel !== rawRelValue) {
                    dirty = true;
                }
            } else {
                dirty = true;
            }
        }
    }

    return { dirty, failed: false };
};

const getValidatedChildNodes = (parent: Node): Node[] | null => {
    const rawChildren = parent.childNodes;

    if (!rawChildren || typeof rawChildren.length !== 'number') {
        return null;
    }

    const children: Node[] = [];

    for (let i = 0; i < rawChildren.length; i++) {
        const child = rawChildren[i];

        if (!child || child.parentNode !== parent) {
            return null;
        }

        children.push(child);
    }

    return children;
};

const reconstructCleanTree = (doc: Document, html: string): SanitizePassResult | null => {
    const { root, inertDoc } = parseInert(doc, html);
    const cleanContainer = inertDoc.createElement('div');
    const initialChildren = getValidatedChildNodes(root);

    if (!initialChildren) {
        return null;
    }

    let dirty = false;
    const stack: TraversalFrame[] = [
        {
            sourceNodes: initialChildren,
            index: 0,
            targetParent: cleanContainer,
            parentTag: 'div',
            grandParentTag: '',
            depth: 0
        }
    ];

    while (stack.length > 0) {
        const frame = stack[stack.length - 1]!;

        if (frame.index >= frame.sourceNodes.length) {
            stack.pop();
            continue;
        }

        const child = frame.sourceNodes[frame.index++]!;

        if (child.nodeType === TEXT_NODE) {
            if (typeof child.nodeValue !== 'string') {
                return null;
            }

            frame.targetParent.appendChild(inertDoc.createTextNode(child.nodeValue));
            continue;
        }

        if (child.nodeType !== ELEMENT_NODE) {
            dirty = true;
            continue;
        }

        const element = child as Element;

        if (typeof element.localName !== 'string' || typeof element.namespaceURI !== 'string') {
            return null;
        }

        if (element.namespaceURI !== HTML_NAMESPACE) {
            dirty = true;
            continue;
        }

        const tagName = element.localName.toLowerCase();

        if (DROP_SUBTREE_ELEMENTS.has(tagName)) {
            dirty = true;
            continue;
        }

        if (tagName === 'input') {
            const checkboxResult = reconstructTaskListCheckbox(
                inertDoc,
                element,
                frame.parentTag,
                frame.grandParentTag
            );

            if (checkboxResult.failed) {
                return null;
            }

            if (checkboxResult.dirty) {
                dirty = true;
            }

            if (checkboxResult.node) {
                frame.targetParent.appendChild(checkboxResult.node);
            }

            continue;
        }

        if (frame.depth >= MAX_DEPTH) {
            return null;
        }

        const allowed = ALLOWED_ELEMENTS.has(tagName);
        let targetParent = frame.targetParent;

        if (allowed) {
            const clone = inertDoc.createElement(tagName);
            const attrResult = copyAllowedAttributes(element, clone, tagName);

            if (attrResult.failed) {
                return null;
            }

            dirty ||= attrResult.dirty;
            targetParent.appendChild(clone);
            targetParent = clone;
        } else {
            // Unwrap benign unknown/legacy formatting tags (e.g. '<font>', unescaped '<ComponentName>' prose).
            dirty = true;
        }

        const nextChildren = getValidatedChildNodes(element);

        if (!nextChildren) {
            return null;
        }

        if (nextChildren.length > 0) {
            stack.push({
                sourceNodes: nextChildren,
                index: 0,
                targetParent,
                parentTag: allowed ? tagName : frame.parentTag,
                grandParentTag: allowed ? frame.parentTag : frame.grandParentTag,
                depth: frame.depth + 1
            });
        }
    }

    return { container: cleanContainer, dirty };
};

/**
 * Serializes `container` while compensating for HTML5's rule that strips one leading newline immediately
 * following a `<pre>` start tag on parse. Without this, raw `<pre>\n\ncode</pre>` would lose a newline on
 * every re-parse and fail the stability check.
 */
const serializeCleanContainer = (container: Element): string => {
    const preElements = container.querySelectorAll('pre');

    for (let i = 0; i < preElements.length; i++) {
        const pre = preElements[i]!;
        let first = pre.firstChild;

        while (first && first.nodeType === TEXT_NODE && first.nodeValue === '') {
            first = first.nextSibling;
        }

        if (first && first.nodeType === TEXT_NODE && typeof first.nodeValue === 'string') {
            if (first.nodeValue.startsWith('\n') || first.nodeValue.startsWith('\r')) {
                first.nodeValue = `\n${first.nodeValue}`;
            }
        }
    }

    return container.innerHTML;
};

/**
 * Sanitizes HTML produced from Markdown (or custom `marked` extensions) against a strict HTML-only allow-list
 * and verifies re-parse stability to prevent XSS and mXSS. Fails closed to `''` on malformed or unstable DOM.
 */
export const sanitizeMarkdownHtml = (
    doc: Document,
    rawHtml: unknown,
    transform?: (container: Element) => void
): string => {
    if (typeof rawHtml !== 'string' || !rawHtml) {
        return '';
    }

    try {
        let html = rawHtml;

        // Always verify the initial reconstruction. Benign HTML5 restructuring can take another pass
        // to converge after unwrapping, while unstable mXSS must fail closed.
        for (let pass = 0; pass <= MAX_VERIFICATION_PASSES; pass++) {
            const result = reconstructCleanTree(doc, html);

            if (!result) {
                return '';
            }

            // Re-apply idempotent transforms to elements split by HTML5 re-parsing (e.g. an unwrapped block in <p>).
            transform?.(result.container);

            const nextHtml = serializeCleanContainer(result.container);

            if (!nextHtml) {
                return '';
            }

            if (pass > 0 && !result.dirty && nextHtml === html) {
                return html;
            }

            html = nextHtml;
        }

        return '';
    } catch {
        return '';
    }
};
