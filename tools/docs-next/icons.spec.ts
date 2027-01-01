import { existsSync } from 'fs';
import { buildIconCatalog } from './icons';

describe(buildIconCatalog.name, () => {
    const icons = buildIconCatalog();

    it('groups unique font names by size and orders each group alphabetically', () => {
        const order = new Intl.Collator('en', { numeric: true });

        expect(new Set(icons.map(({ id }) => id)).size).toBe(icons.length);
        expect(
            icons.every((icon, index) => {
                const previous = icons[index - 1];

                return (
                    !previous ||
                    previous.size < icon.size ||
                    (previous.size === icon.size && order.compare(previous.name, icon.name) <= 0)
                );
            })
        ).toBe(true);
    });

    it('resolves old font names to downloadable files of the same size', () => {
        const current = new Map(icons.filter((icon) => !icon.replacement).map((icon) => [icon.id, icon]));

        expect(icons.some((icon) => icon.status === 'iconDeprecated')).toBe(true);

        for (const icon of icons) {
            const file = icon.replacement ?? icon.id;

            expect(current.get(file)?.size).toBe(icon.size);
            expect(existsSync(`node_modules/@koobiq/icons/svg/${file}.svg`)).toBe(true);
        }
    });
});
