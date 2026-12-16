import angular from 'angular-eslint';
import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { noLayoutClassesConfig } from './no-layout-classes';

const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [
        { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser }, processor: angular.processInlineTemplates },
        { files: ['**/*.html'], languageOptions: { parser: angular.templateParser } },
        noLayoutClassesConfig
    ]
});
const component = 'packages/components/probe/probe';
const source = `import { Component } from '@angular/core';
@Component({
    template: '<div class="kbq-layout-row"></div>',
    host: { class: 'flex', '[class.kbq-offset-33]': 'active', '[class]': "active ? 'layout-gap-xs' : ''" }
})
export class Probe {}`;

async function messages(filePath: string, code: string) {
    const [result] = await eslint.lintText(code, { filePath });

    return result!.messages.map(({ message }) => message);
}

describe('no-layout-classes', () => {
    it('checks static classes, class bindings and ngClass keys in external templates', async () => {
        const html = `<div class="other kbq-layout-column" [class.flex-order--2]="active"
            [class]="size === 'flex' ? 'kbq-flex-33' : 'custom'" [ngClass]="[{'offset-5 extra': enabled}, other]"
            [attr.class]="active && 'layout-padding-xs'"></div>`;
        const diagnostics = await messages(component + '.html', html);

        expect(diagnostics).toHaveLength(5);

        for (const name of ['kbq-layout-column', 'flex-order--2', 'kbq-flex-33', 'offset-5', 'layout-padding-xs']) {
            expect(diagnostics).toContainEqual(expect.stringContaining(`"${name}"`));
        }
    });

    it('checks concatenated strings without treating dynamic fragments as classes', async () => {
        const html = `<div [class]="'layout-' + 'row'" [ngClass]="[('kbq-' + 'flex') + '-33', 'flex' + suffix]"></div>`;
        const diagnostics = await messages(component + '.html', html);

        expect(diagnostics).toHaveLength(2);
        expect(diagnostics).toContainEqual(expect.stringContaining('"layout-row"'));
        expect(diagnostics).toContainEqual(expect.stringContaining('"kbq-flex-33"'));
        expect(
            await messages(component + '.ts', `@Directive({host: {'[class]': "'layout-' + 'wrap'"}}) class Probe {}`)
        ).toEqual([expect.stringContaining('"layout-wrap"')]);
    });

    it('checks component hosts and inline templates in both libraries', async () => {
        for (const library of ['components', 'components-experimental']) {
            const diagnostics = await messages(`packages/${library}/probe/probe.ts`, source);

            expect(diagnostics).toHaveLength(4);

            for (const name of ['kbq-layout-row', 'flex', 'kbq-offset-33', 'layout-gap-xs']) {
                expect(diagnostics).toContainEqual(expect.stringContaining(`"${name}"`));
            }
        }
    });

    it('allows component classes, dynamic names and unrelated uses of the same words', async () => {
        expect(
            await messages(
                component + '.html',
                `<div class="flex-item flex{{suffix}}" [title]="'flex'"
            [style.display]="'flex'" [ngClass]="{'custom': mode === 'layout-row'}"></div>`
            )
        ).toEqual([]);
        expect(await messages(component + '.ts', `const data = { host: { class: 'layout-row' } };`)).toEqual([]);
    });

    it.each([
        component + '.spec.ts',
        component + '.spec-helper.ts',
        'packages/components/probe/e2e.ts',
        component + '.playwright-spec.ts',
        'packages/components/core/testing/probe.ts',
        'packages/docs-examples/components/probe/probe.ts',
        'packages/components-dev/probe/module.ts',
        'apps/docs/src/probe.ts'
    ])('allows layout classes in %s', async (file) => {
        expect(await messages(file, source)).toEqual([]);
    });
});
