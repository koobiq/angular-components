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
        const before = new Map<string, string>();

        tree.visit((file) => before.set(file, tree.read(file)!.toString()));
        const result = await runner.runSchematic('markdown-size-default', { project }, tree);

        for (const [file, contents] of before) {
            expect(result.read(file)!.toString()).toBe(contents);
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

    it.each(['[class.kbq-markdown]="true"', '[ngClass]="\'kbq-markdown\'"'])(
        'reports dynamic prepared markup %s for review',
        async (binding) => {
            expect(await report(`<div ${binding}>Article</div>`)).toContain('[markdown-size-default]');
        }
    );

    it.each(['size="normal"', 'size="big"', '[size]="articleSize"'])('respects an explicit %s', async (size) => {
        expect(await report(`<kbq-markdown ${size} />`)).not.toContain('[markdown-size-default]');
    });

    it('reports the unconfigured element in a mixed file', async () => {
        expect(await report('<kbq-markdown size="big" /><kbq-markdown />')).toContain('defaults to normal');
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
