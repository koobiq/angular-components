import { HostTree } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';
import { join } from 'path';

const file = '/app.ts';
const schematic = 'button-badge-stylers';

describe(schematic, () => {
    const runner = new SchematicTestRunner('schematics', join(__dirname, '../../migrations.json'));

    it.each(['\n', '\r\n'])('removes redundant imports including the entire import line (%j)', async (newline) => {
        const tree = new HostTree();

        const original = [
            "import { NgModule as Module } from '@angular/core';",
            "import { KbqButtonCssStyler as Styler, KbqButton as Button } from '@koobiq/components/button';",
            "import { KbqBadge } from '@koobiq/components/badge';",
            "import { KbqBadgeCssStyler } from '@koobiq/components/badge';",
            '@Module({ imports: [Styler, Button, KbqBadge, KbqBadgeCssStyler], exports: [KbqBadge] })',
            'class Shared {}'
        ].join(newline);

        tree.create(file, original);

        const preview = await runner.runSchematic(schematic, { fix: false }, tree);

        expect(preview.readText(file)).toBe(original);

        const result = await runner.runSchematic(schematic, {}, tree);
        const updated = result.readText(file);

        expect(updated).toBe(
            [
                "import { NgModule as Module } from '@angular/core';",
                "import { KbqButton as Button } from '@koobiq/components/button';",
                "import { KbqBadge } from '@koobiq/components/badge';",
                '@Module({ imports: [Button, KbqBadge], exports: [KbqBadge] })',
                'class Shared {}'
            ].join(newline)
        );
        expect((await runner.runSchematic(schematic, {}, result)).readText(file)).toBe(updated);
    });

    it('preserves a shared module that exports the legacy styler to downstream templates', async () => {
        const tree = new HostTree();
        const original = [
            "import { NgModule } from '@angular/core';",
            "import { KbqButton, KbqButtonCssStyler } from '@koobiq/components/button';",
            '@NgModule({ imports: [KbqButton, KbqButtonCssStyler], exports: [KbqButton, KbqButtonCssStyler] }) class Shared {}'
        ].join('\n');

        tree.create(file, original);
        expect((await runner.runSchematic(schematic, {}, tree)).readText(file)).toBe(original);
    });

    it.each([
        ['exports: BUTTON_EXPORTS', 'BUTTON_EXPORTS'],
        ['exports: [...BUTTON_EXPORTS]', 'BUTTON_EXPORTS'],
        ['exports: [BUTTON_EXPORTS]', 'BUTTON_EXPORTS'],
        ['exports', 'BUTTON_EXPORTS as exports'],
        ['...metadata', 'metadata']
    ])('keeps the styler in NgModule imports for indirect exports via %s', async (exportsProperty, imported) => {
        const tree = new HostTree();
        const shared = [
            "import { KbqButtonCssStyler } from '@koobiq/components/button';",
            'export const BUTTON_EXPORTS = [KbqButtonCssStyler];',
            'export const metadata = { exports: BUTTON_EXPORTS };'
        ].join('\n');
        const original = [
            "import { NgModule } from '@angular/core';",
            "import { KbqButton, KbqButtonCssStyler } from '@koobiq/components/button';",
            `import { ${imported} } from './shared';`,
            `@NgModule({ imports: [KbqButton, KbqButtonCssStyler], ${exportsProperty} }) class Shared {}`
        ].join('\n');
        const messages: string[] = [];
        const subscription = runner.logger.subscribe(({ message }) => messages.push(message));

        tree.create('/shared.ts', shared);
        tree.create(file, original);

        try {
            const result = await runner.runSchematic(schematic, {}, tree);

            expect(result.readText(file)).toBe(original);
            expect(result.readText('/shared.ts')).toBe(shared);
            expect(messages.find((message) => message.includes('/app.ts:'))).toContain('NgModule imports');
        } finally {
            subscription.unsubscribe();
        }
    });

    it.each(['@koobiq/components/button', './ui'])(
        'explains how to migrate a button subclass with a styler from %s',
        async (from) => {
            const tree = new HostTree();
            const original = [
                "import { Component } from '@angular/core';",
                "import { CustomButton } from './custom-button';",
                `import { KbqButtonCssStyler } from '${from}';`,
                `@Component({ imports: [CustomButton, KbqButtonCssStyler], template: '<button kbq-button legacy-button></button>' }) class Host {}`
            ].join('\n');
            const messages: string[] = [];
            const subscription = runner.logger.subscribe(({ message }) => messages.push(message));

            tree.create(file, original);
            tree.create('/ui.ts', "export { KbqButtonCssStyler } from '@koobiq/components/button';");
            tree.create(
                '/custom-button.ts',
                [
                    "import { Component } from '@angular/core';",
                    "import { KbqButton } from '@koobiq/components/button';",
                    `@Component({ selector: 'button[legacy-button]', template: '<ng-content />' }) export class CustomButton extends KbqButton {}`
                ].join('\n')
            );

            try {
                const result = await runner.runSchematic(schematic, {}, tree);

                expect(result.readText(file)).toBe(original);
                expect(messages.find((message) => message.includes('/app.ts:'))).toContain(
                    'keep the subclass and remove only the styler from imports'
                );
            } finally {
                subscription.unsubscribe();
            }
        }
    );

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
            "import { MyButton } from './custom-button';",
            'class Child extends MyButton { refresh() { this.styler.updateClassModifierForIcons(); } }',
            'super.projectContentChanged()'
        ],
        [
            "import { KbqButton } from './ui';",
            'class Child extends KbqButton { get icons() { return this.styler.icons(); } }',
            'super.projectContentChanged()'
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
        ["import * as ui from './ui';", 'const styler = ui.KbqButtonCssStyler;', true],
        ["import type * as ui from './ui';", 'type Styler = ui.KbqBadgeCssStyler;', true],
        ["export { KbqBadgeCssStyler as Styler } from './ui';", '', true],
        [
            "import { KbqButton } from '@koobiq/components/button';",
            "// KbqButtonCssStyler\nconst label = 'KbqButtonCssStyler';",
            false
        ],
        ["import * as ui from './ui';", 'function read(ui: Other) { return ui.KbqButtonCssStyler; }', false]
    ] as const)('checks references in %s %s', async (declaration, usage, shouldWarn) => {
        const tree = new HostTree();
        const original = [declaration, usage].join('\n');
        const messages: string[] = [];
        const subscription = runner.logger.subscribe(({ message }) => messages.push(message));

        tree.create(file, original);

        try {
            expect((await runner.runSchematic(schematic, {}, tree)).readText(file)).toBe(original);
            expect(messages.some((message) => message.includes('/app.ts:'))).toBe(shouldWarn);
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
            expect(messages.join('\n')).toContain('/app.ts: review KbqButtonCssStyler before 22.0.0');
        } finally {
            subscription.unsubscribe();
        }
    });
});
