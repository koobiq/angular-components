import { readFileSync } from 'fs';
import { compileString, sassNull } from 'sass';
import type { KbqIconsMetadata } from '@koobiq/icons/types/icons';

// Changes in @koobiq/icons 12.6–12.7 compared with 12.5. The updates were search keyword changes.
const added = new Set(['braces', 'equal', 'equal-slash', 'heading', 'text-strikethrough']);
const updated = new Set([
    'arrow-down-to-bracket_16',
    'arrow-down-to-bracket_24',
    'arrow-up-from-bracket_16',
    'arrow-up-from-bracket_24',
    'arrow-up-to-bracket_16',
    'arrow-up-to-bracket_24',
    'arrow-up-from-rectangle_24'
]);

/** The Sass module exposes the old font names and their canonical SVG names. */
const deprecatedNames = (): Map<string, string> => {
    const aliases = new Map<string, string>();

    compileString(
        `@use '@koobiq/icons/fonts/kbq-icons-codes' as icons;
        @each $name, $replacement in icons.$deprecated {
            $result: register-alias($name, $replacement);
        }`,
        {
            loadPaths: ['node_modules'],
            functions: {
                'register-alias($name, $replacement)': ([name, replacement]) => {
                    if (!name || !replacement) throw new Error('Missing icon alias or replacement');

                    aliases.set(name.assertString().text, replacement.assertString().text);

                    return sassNull;
                }
            }
        }
    );

    return aliases;
};

export const buildIconCatalog = () => {
    const metadata: KbqIconsMetadata = JSON.parse(
        readFileSync('node_modules/@koobiq/icons/info/kbq-icons-info.json', 'utf8')
    );
    const aliases = deprecatedNames();
    const order = new Intl.Collator('en', { numeric: true });

    return [...Object.keys(metadata), ...aliases.keys()]
        .map((id) => {
            const name = id.replace(/_\d+$/, '');
            const replacement = aliases.get(id);
            const size = (replacement ?? id).split('_').at(-1);
            const info = metadata[replacement ?? id];

            if (!name || !size || !info) throw new Error(`Invalid icon: ${id}`);

            return {
                id,
                name,
                size: Number(size),
                replacement,
                status: replacement
                    ? 'iconDeprecated'
                    : added.has(name)
                      ? 'iconNew'
                      : updated.has(id)
                        ? 'iconUpdated'
                        : undefined,
                hasAccentColor:
                    readFileSync(`node_modules/@koobiq/icons/svg/${replacement ?? id}.svg`, 'utf8').includes(
                        '--icon-accent-color'
                    ) || undefined,
                codepoint: info.codepoint,
                description: info.description?.trim() || undefined,
                tags: [...new Set(info.tags?.map((tag) => tag.trim()).filter(Boolean))]
            };
        })
        .sort((a, b) => a.size - b.size || order.compare(a.name, b.name));
};
