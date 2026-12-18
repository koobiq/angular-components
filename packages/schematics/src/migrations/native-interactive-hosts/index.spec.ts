import { Tree } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';
import path from 'path';

const collectionPath = path.join(__dirname, '../../collection.json');
const SCHEMATIC_NAME = 'native-interactive-hosts';

async function runMigration(files: Record<string, string>): Promise<{ tree: Tree; logs: string[] }> {
    const runner = new SchematicTestRunner('schematics', collectionPath);
    const tree = Tree.empty();

    for (const [filePath, content] of Object.entries(files)) {
        tree.create(filePath, content);
    }

    const logs: string[] = [];
    const sub = runner.logger.subscribe((entry) => logs.push(entry.message));

    try {
        const resultTree = await runner.runSchematic(SCHEMATIC_NAME, {}, tree);

        return { tree: resultTree, logs };
    } finally {
        sub.unsubscribe();
    }
}

describe(SCHEMATIC_NAME, () => {
    it('warns on legacy interactive kbq-icon-button hosts including ones with manual keydown handlers', async () => {
        const template = `
            <i kbq-icon-button="kbq-plus_16" (click)="add()"></i>
            <span
                kbq-icon-button="kbq-xmark_16"
                (click)="close()"
                (keydown.enter)="close()"
                (keydown.space)="$event.preventDefault(); close()"
            ></span>
        `;
        const { tree, logs } = await runMigration({ '/app.component.html': template });

        expect(tree.readText('/app.component.html')).toBe(template);
        expect(logs.some((msg) => msg.includes('Interactive <i kbq-icon-button>'))).toBe(true);
        expect(
            logs.some(
                (msg) =>
                    msg.includes('Interactive <span kbq-icon-button>') &&
                    msg.includes('Remove manual Enter/Space handlers')
            )
        ).toBe(true);
    });

    it('does not warn on native <button kbq-icon-button> or navigation <a href kbq-icon-button>', async () => {
        const template = `
            <button type="button" kbq-icon-button="kbq-plus_16" aria-label="Add" (click)="add()"></button>
            <a href="/help" kbq-icon-button="kbq-circle-question_16" aria-label="Help" (click)="track()"></a>
            <a [routerLink]="['/help']" kbq-icon-button="kbq-circle-question_16" aria-label="Help" (click)="track()"></a>
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        expect(logs).toEqual([]);
    });

    it('warns on interactive legacy kbqLink and kbq-link pseudo-link hosts', async () => {
        const template = `
            <a kbqLink pseudo (click)="open()">Open</a>
            <a kbq-link pseudo (click)="retry()">Retry</a>
            <span kbqLink (click)="select()">Select</span>
        `;
        const { tree, logs } = await runMigration({ '/app.component.html': template });

        expect(tree.readText('/app.component.html')).toBe(template);
        expect(logs.filter((msg) => msg.includes('with kbqLink/kbq-link'))).toHaveLength(3);
    });

    it('does not warn on navigation links, native buttons, labels, or passive spans', async () => {
        const template = `
            <a kbqLink href="https://koobiq.io" (click)="track()">Docs</a>
            <a kbqLink [href]="url" (click)="track()">Dynamic</a>
            <a kbqLink [attr.href]="url" (click)="track()">Attribute</a>
            <a kbqLink [routerLink]="['/docs']" (click)="track()">Route</a>
            <a kbq-link href="/legacy" (click)="track()">Legacy nav</a>
            <button kbqLink type="button" (click)="run()">Action</button>
            <label kbqLink for="upload">Browse</label>
            <span kbqLink>Passive text</span>
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        expect(logs).toEqual([]);
    });

    it('warns on legacy kbqTagRemove hosts and on <button kbq-icon kbqTagRemove>', async () => {
        const template = `
            <kbq-tag>
                Legacy icon
                <i kbq-icon="kbq-xmark-s_16" kbqTagRemove></i>
            </kbq-tag>
            <kbq-tag>
                Legacy icon button
                <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove (click)="afterRemove()"></i>
            </kbq-tag>
            <kbq-tag>
                Hidden button
                <button type="button" kbq-icon="kbq-xmark-s_16" kbqTagRemove></button>
            </kbq-tag>
        `;
        const { tree, logs } = await runMigration({ '/app.component.html': template });

        expect(tree.readText('/app.component.html')).toBe(template);
        expect(logs.some((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toBe(true);
        expect(logs.filter((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toHaveLength(2);
        expect(logs.some((msg) => msg.includes('<button kbq-icon kbqTagRemove>'))).toBe(true);
        // Must not double-report `<i kbq-icon-button kbqTagRemove>` as an icon-button as well.
        expect(logs.some((msg) => msg.includes('Interactive <i kbq-icon-button>'))).toBe(false);
    });

    it('does not warn on the canonical native <button type="button" kbqTagRemove>', async () => {
        const template = `
            <kbq-tag>
                Canonical
                <button type="button" kbqTagRemove (click)="afterRemove()">
                    <i kbq-icon="kbq-xmark-s_16"></i>
                </button>
            </kbq-tag>
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        expect(logs).toEqual([]);
    });

    it('inspects inline templates inside @Component decorators and @if/@for control flow blocks', async () => {
        const component = `
            import { Component } from '@angular/core';

            @Component({
                selector: 'app-test',
                template: \`
                    @if (show) {
                        <i kbq-icon-button="kbq-plus_16" (click)="add()"></i>
                        <a kbqLink pseudo (click)="open()">Open</a>
                        <i kbq-icon="kbq-xmark-s_16" kbqTagRemove></i>
                    }
                \`
            })
            export class AppTestComponent {}
        `;
        const { tree, logs } = await runMigration({ '/app.component.ts': component });

        expect(tree.readText('/app.component.ts')).toBe(component);
        expect(logs.some((msg) => msg.includes('Interactive <i kbq-icon-button>'))).toBe(true);
        expect(logs.some((msg) => msg.includes('with kbqLink/kbq-link'))).toBe(true);
        expect(logs.some((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toBe(true);
        expect(logs.some((msg) => /app\.component\.ts:\d+/.test(msg))).toBe(true);
    });

    it('warns on lowercase attribute names', async () => {
        const template = `
            <span kbqlink (click)="select()">Select</span>
            <i kbqtagremove></i>
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        expect(logs.some((msg) => msg.includes('with kbqLink/kbq-link'))).toBe(true);
        expect(logs.some((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toBe(true);
    });

    it('warns on placeholder hrefs and on keyup handlers', async () => {
        const template = `
            <a kbqLink href="" (click)="run()">Empty</a>
            <a kbqLink href="#" (click)="run()">Hash</a>
            <a kbqLink href="javascript:void(0)" (click)="run()">Script</a>
            <a kbqLink href="data:text/html,hi" (click)="run()">Data</a>
            <a kbqLink href="vbscript:msgbox(1)" (click)="run()">Vb</a>
            <span kbq-icon-button="kbq-xmark_16" (click)="close()" (keyup.enter)="close()"></span>
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        expect(logs.filter((msg) => msg.includes('with kbqLink/kbq-link'))).toHaveLength(5);
        expect(logs.some((msg) => msg.includes('Interactive <span kbq-icon-button>'))).toBe(true);
        expect(logs.some((msg) => msg.includes('Remove manual Enter/Space handlers'))).toBe(true);
        expect(logs.some((msg) => msg.includes('/app.component.html:2'))).toBe(true);
    });

    it('parses inline templates whose source quotes are escaped', async () => {
        const component = [
            "import { Component } from '@angular/core';",
            '@Component({',
            "    selector: 'app-test',",
            '    template: "<i kbq-icon-button=\\"kbq-plus_16\\" (click)=\\"add()\\"></i>"',
            '})',
            'export class AppTestComponent {}',
            ''
        ].join('\n');
        const { logs } = await runMigration({ '/app.component.ts': component });

        expect(logs.some((msg) => msg.includes('Interactive <i kbq-icon-button>'))).toBe(true);
        expect(logs.some((msg) => msg.includes('/app.component.ts:4'))).toBe(true);
    });

    it('warns on on-click and on-keydown listeners', async () => {
        const template = `
            <span kbqLink on-click="select()">Select</span>
            <i kbq-icon-button="kbq-xmark_16" on-keydown.enter="close()"></i>
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        expect(logs.some((msg) => msg.includes('with kbqLink/kbq-link'))).toBe(true);
        expect(logs.some((msg) => msg.includes('Interactive <i kbq-icon-button>'))).toBe(true);
        expect(logs.some((msg) => msg.includes('Remove manual Enter/Space handlers'))).toBe(true);
    });

    it('treats bind-href, bind-attr.href and bind-routerLink as navigation', async () => {
        const template = `
            <a kbqLink bind-href="url" (click)="track()">Bound</a>
            <a kbqLink bind-attr.href="url" (click)="track()">Attribute</a>
            <a kbqLink bind-routerLink="path" (click)="track()">Route</a>
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        expect(logs).toEqual([]);
    });

    it('warns on legacy hosts inside i18n plural and select expansions', async () => {
        const template = `
            {count, plural, =1 {<i kbqTagRemove></i>} other {<span kbqLink (click)="more()">more</span>}}
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        expect(logs.some((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toBe(true);
        expect(logs.some((msg) => msg.includes('with kbqLink/kbq-link'))).toBe(true);
    });

    it('mentions manual key handlers on both tag-remove findings', async () => {
        const template = `
            <i kbqTagRemove (click)="remove()" (keydown.enter)="remove()"></i>
            <button type="button" kbq-icon="kbq-xmark-s_16" kbqTagRemove (keydown.space)="remove()"></button>
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        const findings = logs.filter((msg) => msg.includes('Remove manual Enter/Space handlers'));

        expect(findings).toHaveLength(2);
        expect(logs.some((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toBe(true);
        expect(logs.some((msg) => msg.includes('<button kbq-icon kbqTagRemove>'))).toBe(true);
    });

    it('keeps the reported line on the physical source line when a newline is escaped', async () => {
        const component = [
            "import { Component } from '@angular/core';",
            '@Component({',
            "    selector: 'app-test',",
            '    template: "<div>\\n<i kbqTagRemove></i></div>"',
            '})',
            'export class AppTestComponent {}',
            ''
        ].join('\n');
        const { logs } = await runMigration({ '/app.component.ts': component });

        expect(logs.some((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toBe(true);
        expect(logs.some((msg) => msg.includes('/app.component.ts:4'))).toBe(true);
        expect(logs.some((msg) => msg.includes('/app.component.ts:5'))).toBe(false);
    });

    it('reads inline templates from an aliased or namespaced Component import', async () => {
        const aliased = `
            import { Component as NgComponent } from '@angular/core';

            @NgComponent({
                selector: 'app-test',
                template: '<i kbqTagRemove></i>'
            })
            export class AppTestComponent {}
        `;
        const namespaced = `
            import * as ng from '@angular/core';

            @ng.Component({
                selector: 'app-test',
                template: '<i kbqTagRemove></i>'
            })
            export class AppTestComponent {}
        `;

        const aliasedLogs = (await runMigration({ '/aliased.component.ts': aliased })).logs;
        const namespacedLogs = (await runMigration({ '/namespaced.component.ts': namespaced })).logs;

        expect(aliasedLogs.some((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toBe(true);
        expect(namespacedLogs.some((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toBe(true);
    });

    it('does not warn inside ngNonBindable or on native submit, reset, button and image inputs', async () => {
        const template = `
            <div ngNonBindable>
                <i kbqTagRemove></i>
                <span kbqLink (click)="select()">Select</span>
            </div>
            <input type="submit" kbq-icon-button="kbq-check_16" (click)="track()" />
            <input type="reset" kbq-icon-button="kbq-arrow-rotate-left_16" (click)="reset()" />
            <input type="button" kbq-icon-button="kbq-plus_16" (click)="add()" />
            <input type="image" kbq-icon-button="kbq-plus_16" (click)="add()" />
            <input kbq-icon-button="kbq-plus_16" (click)="add()" />
        `;
        const { logs } = await runMigration({ '/app.component.html': template });

        expect(logs.some((msg) => msg.includes('Legacy <i kbqTagRemove>'))).toBe(false);
        expect(logs.some((msg) => msg.includes('with kbqLink/kbq-link'))).toBe(false);
        expect(logs.filter((msg) => msg.includes('Interactive <input kbq-icon-button>'))).toHaveLength(1);
    });
});
