import type { Tree } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';
import { getWorkspace } from '@schematics/angular/utility/workspace';
import * as path from 'path';
import { createTestApp } from '../../utils/testing';

describe('markdown-size-default', () => {
    let runner: SchematicTestRunner;
    let tree: Tree;
    let project: string;
    let root: string;
    let messages: string[];

    beforeEach(async () => {
        runner = new SchematicTestRunner('schematics', path.join(__dirname, '../../collection.json'));
        tree = await createTestApp(runner, { style: 'scss' });
        const workspace = await getWorkspace(tree);
        const [name, definition] = [...workspace.projects][0];

        project = name;
        root = `/${definition.root}/src/app`;
        messages = [];
        runner.logger.subscribe((entry) => messages.push(entry.message));
    });

    async function report(source: string, extension = 'html'): Promise<string> {
        tree.create(`${root}/markdown-case.${extension}`, source);
        const before = new Map<string, Buffer>();

        tree.visit((file) => before.set(file, Buffer.from(tree.read(file)!)));
        const result = await runner.runSchematic('markdown-size-default', { project }, tree);

        expect(result.files.sort()).toEqual([...before.keys()].sort());

        for (const [file, contents] of before) {
            expect(result.read(file)?.equals(contents)).toBe(true);
        }

        return messages.join('\n');
    }

    it('reports the default change in an external template without rewriting it', async () => {
        expect(await report('<kbq-markdown />')).toContain('defaults to normal');
    });

    it('reports inline templates', async () => {
        expect(await report('const template = `<kbq-markdown />`;', 'ts')).toContain('size="big"');
    });

    it.each(['size="normal"', 'size="big"', '[size]="articleSize"'])(
        'respects %s in a real Component decorator',
        async (size) => {
            expect(
                await report(
                    `import { Component } from '@angular/core';
@Component({ selector: 'app-root', template: \`<kbq-markdown ${size} />\` })
export class App { value = { message: 'A real TypeScript object' }; }`,
                    'ts'
                )
            ).not.toContain('[markdown-size-default]');
        }
    );

    it.each([
        '[class.kbq-markdown]="true"',
        `[ngClass]="'kbq-markdown'"`,
        `[class]="'kbq-markdown'"`,
        `[attr.class]="'kbq-markdown'"`,
        `[className]="'kbq-markdown'"`,
        'ngClass="kbq-markdown"'
    ])('reports dynamic prepared markup %s for review', async (binding) => {
        expect(await report(`<div ${binding}>Article</div>`)).toContain('[markdown-size-default]');
    });

    it.each(['size="normal"', 'size="big"', '[size]="articleSize"'])('respects an explicit %s', async (size) => {
        expect(await report(`<kbq-markdown ${size} />`)).not.toContain('[markdown-size-default]');
    });

    it('reports the unconfigured element in a mixed file', async () => {
        expect(await report('<kbq-markdown size="big" /><kbq-markdown />')).toContain('defaults to normal');
    });

    it('reports malformed templates for manual review', async () => {
        expect(await report('<kbq-markdown size="unclosed>')).toContain('[markdown-size-default]');
    });

    it('reports programmatic class references without a template', async () => {
        expect(await report("const cls = 'kbq-markdown';", 'ts')).toContain('[markdown-size-default]');
    });

    it('reports a host class even when the inline template has an explicit size', async () => {
        const source = `@Component({
            host: { class: 'kbq-markdown' },
            template: '<kbq-markdown size="big" />'
        }) export class App {}`;

        expect(await report(source, 'ts')).toContain('[markdown-size-default]');
    });

    it('reports an article in a substituted template alongside an explicitly sized one', async () => {
        const source = `const preview = '<kbq-markdown size="big" />';
            const template = \`<h2>\${heading}</h2><kbq-markdown [markdownText]="body" />\`;`;

        expect(await report(source, 'ts')).toContain('[markdown-size-default]');
    });

    it('respects explicit sizes in templates with substitutions', async () => {
        const source = 'const template = `<kbq-markdown [markdownText]="${body}" size="big" />`;';

        expect(await report(source, 'ts')).not.toContain('[markdown-size-default]');
    });

    it('reports articles inside ICU cases', async () => {
        const template = '<div>{mode, select, a {Text} other {<kbq-markdown />}}</div>';

        expect(await report(template)).toContain('[markdown-size-default]');
    });

    it('respects explicit sizes inside ICU cases', async () => {
        const template = '<div>{mode, select, a {<kbq-markdown size="big" />} other {Text}}</div>';

        expect(await report(template)).not.toContain('[markdown-size-default]');
    });

    it.each([
        ['scss', '.kbq-markdown { --kbq-markdown-h1-font-size: 32px; }'],
        ['scss', '.kbq-markdown__p { font-size: 18px; }'],
        ['css', '.kbq-markdown_size_big { font-size: 20px; }'],
        ['css', '.kbq-markdown_use-visited a:visited { color: purple; }']
    ])('reports %s typography overrides in %s', async (extension, source) => {
        const message = await report(source, extension);

        expect(message).toContain(`[markdown-size-default] ${root}/markdown-case.${extension}`);
        expect(message).toContain('Review article typography overrides');
    });

    it('reports inline style overrides alongside an explicitly sized template', async () => {
        const source = `const preview = '<kbq-markdown size="normal" />';
            const styles = '.kbq-markdown__p { font-size: 18px; }';`;

        expect(await report(source, 'ts')).toContain('[markdown-size-default]');
    });

    it('ignores unrelated class names and styles', async () => {
        expect(await report('.kbq-markdownish { color: blue; }', 'css')).not.toContain('[markdown-size-default]');
    });

    it('handles a greater-than sign in an attribute and ignores commented elements', async () => {
        expect(await report('<!-- <kbq-markdown /> --><kbq-markdown title="a > b" size="big" />')).not.toContain(
            '[markdown-size-default]'
        );
    });

    it('reports prepared HTML and explains its big modifier', async () => {
        expect(await report('<div class="kbq-markdown"><p class="kbq-markdown__p">Article</p></div>')).toContain(
            'kbq-markdown_size_big'
        );
    });

    it('does not report explicit prepared sizes or unrelated classes', async () => {
        expect(
            await report('<div class="kbq-markdown kbq-markdown_size_big"></div><p class="kbq-markdown__p">Text</p>')
        ).not.toContain('[markdown-size-default]');
    });

    it('stays quiet in a project without markdown', async () => {
        expect(await report('<p>Article</p>')).not.toContain('[markdown-size-default]');
    });
});
