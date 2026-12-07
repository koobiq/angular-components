import { HostTree } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';
import { join } from 'path';

const file = '/app.ts';
const schematic = 'button-badge-stylers';

describe(schematic, () => {
    const runner = new SchematicTestRunner('schematics', join(__dirname, '../../migrations.json'));

    it('removes paired button and badge imports and exports, including local aliases', async () => {
        const tree = new HostTree();

        const original = [
            "import { NgModule as Module } from '@angular/core';",
            "import { KbqButtonCssStyler as Styler, KbqButton as Button } from '@koobiq/components/button';",
            "import { KbqBadge } from '@koobiq/components/badge';",
            "import { KbqBadgeCssStyler } from '@koobiq/components/badge';",
            '@Module({ imports: [Styler, Button, KbqBadge, KbqBadgeCssStyler], exports: [KbqBadgeCssStyler, KbqBadge] })',
            'class Shared {}'
        ].join('\n');

        tree.create(file, original);

        const preview = await runner.runSchematic(schematic, { fix: false }, tree);

        expect(preview.readText(file)).toBe(original);

        const result = await runner.runSchematic(schematic, {}, tree);
        const updated = result.readText(file);

        expect(updated).toContain('import { KbqButton as Button }');
        expect(updated).toContain('imports: [Button, KbqBadge], exports: [KbqBadge]');
        expect(updated).not.toContain('Styler');
        expect((await runner.runSchematic(schematic, {}, result)).readText(file)).toBe(updated);
    });

    it.each([
        ['button', 'KbqButton'],
        ['badge', 'KbqBadge']
    ])('reports a named styler imported through a local %s barrel', async (entryPoint, component) => {
        const tree = new HostTree();
        const barrel = `export * from '@koobiq/components/${entryPoint}';`;
        const original = [
            "import { Component } from '@angular/core';",
            `import { ${component}, ${component}CssStyler as Styler } from './ui';`,
            `@Component({ imports: [${component}, Styler] }) class Host {}`
        ].join('\n');

        tree.create('/ui.ts', barrel);
        tree.create(file, original);
        const messages: string[] = [];
        const subscription = runner.logger.subscribe(({ message }) => messages.push(message));

        try {
            const result = await runner.runSchematic(schematic, {}, tree);

            expect(result.readText('/ui.ts')).toBe(barrel);
            expect(result.readText(file)).toBe(original);
            expect(messages.join('\n')).toContain(`/app.ts: review ${component}CssStyler imported from './ui'`);
        } finally {
            subscription.unsubscribe();
        }
    });

    it.each([
        [
            "import { Component } from '@angular/core';",
            'function create(Button: typeof AnotherButton) { @Component({ imports: [Button, Styler] }) class Host {} }'
        ],
        [
            "import { Component } from './custom-decorator';",
            '@Component({ imports: [Button, Styler] }) class Host {}'
        ]
    ])('preserves metadata when a name resolves to another declaration', async (decorator, usage) => {
        const tree = new HostTree();
        const original = [
            "import { KbqButton as Button, KbqButtonCssStyler as Styler } from '@koobiq/components/button';",
            decorator,
            usage
        ].join('\n');

        tree.create(file, original);
        expect((await runner.runSchematic(schematic, {}, tree)).readText(file)).toBe(original);
    });

    it.each([
        [
            "import { KbqButton as Button } from '@koobiq/components/button';",
            'class Custom extends Button { override projectContentChanged() { this.styler.updateClassModifierForIcons(); } }',
            'super.projectContentChanged()'
        ],
        [
            "import { KbqNavbarRectangleElement } from '@koobiq/components/navbar';",
            'function refresh(item: KbqNavbarRectangleElement) { item.button()?.updateClassModifierForIcons(); }',
            'KbqNavbarRectangleElement.button()'
        ]
    ])('reports implicit styler access in %s', async (declaration, usage, hint) => {
        const tree = new HostTree();
        const original = [declaration, usage].join('\n');

        tree.create(file, original);
        const messages: string[] = [];
        const subscription = runner.logger.subscribe(({ message }) => messages.push(message));

        try {
            expect((await runner.runSchematic(schematic, {}, tree)).readText(file)).toBe(original);
            expect(messages.join('\n')).toContain(hint);
        } finally {
            subscription.unsubscribe();
        }
    });

    it.each([
        'const button = inject(KbqButtonCssStyler);',
        '@Component({ imports: [KbqButtonCssStyler] }) class Host {}',
        'export { KbqButtonCssStyler };'
    ])('reports a manual use and preserves its import: %s', async (usage) => {
        const tree = new HostTree();
        const original = "import { KbqButtonCssStyler } from '@koobiq/components/button';\n" + usage;

        tree.create(file, original);
        const messages: string[] = [];
        const subscription = runner.logger.subscribe(({ message }) => messages.push(message));

        try {
            expect((await runner.runSchematic(schematic, {}, tree)).readText(file)).toBe(original);
            expect(messages.join('\n')).toContain('/app.ts: replace KbqButtonCssStyler manually');
        } finally {
            subscription.unsubscribe();
        }
    });
});
