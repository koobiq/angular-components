import { join } from 'node:path';
import { HostTree } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';
import { compile, compileString } from 'sass';

describe('layout-flex Sass entry points', () => {
    const loadPaths = [join(__dirname, '../../../../components')];

    it('keeps the legacy mixin compatible for default and named breakpoints', () => {
        const current = compileString(
            `@use 'layout-flex' as layout;
            @include layout.layouts-for-breakpoint('test');`,
            { loadPaths }
        );
        const legacy = compileString(
            `@use 'core/styles/visual/layout';
            @include layout.layouts-for-breakpoint();
            @include layout.layouts-for-breakpoint('test');`,
            { loadPaths }
        );

        expect(current.css).toContain(':is(.kbq-layout-row, .layout-row)');
        expect(current.css).toContain(':is(.kbq-layout-test-row, .layout-test-row)');
        expect(legacy.css).toBe(current.css);
    });

    it('clears the opposite margin without consuming free flex space in RTL', () => {
        const rules = compileString("@use 'layout-flex';", { loadPaths }).css.split('}');

        for (const [size, percent] of [
            [0, 0],
            [5, 5],
            [33, 100 / 3],
            [66, 200 / 3],
            [95, 95]
        ] as const) {
            const rule = rules.find((value) => value.includes(`[dir=rtl] :is(.kbq-offset-${size},`));

            expect(rule).toContain(`:is(.kbq-flex-offset-${size}, .flex-offset-${size})`);
            expect(rule).toContain('margin-left: 0;');
            const margin = rule?.match(/margin-right: ([\d.]+)%?;/)?.[1];

            expect(Number(margin)).toBeCloseTo(percent);
        }
    });
});

describe('layout-class-prefix', () => {
    const runner = new SchematicTestRunner('schematics', join(__dirname, '../../collection.json'));

    it('migrates every class exported by the default Sass entry point', async () => {
        const { css } = compile(join(__dirname, '../../../../components/_layout-flex.scss'));
        const names = new Set([...css.matchAll(/:is\(\.kbq-([\w-]+), \.\1\)/g)].map((match) => match[1]));

        expect(names).toContain('layout-row');
        const tree = new HostTree();

        tree.create('/view.html', `<div class="${[...names].join(' ')}"></div>`);

        const result = await runner.runSchematic('layout-class-prefix', {}, tree);

        expect(result.readText('/view.html')).toBe(
            `<div class="${[...names].map((name) => 'kbq-' + name).join(' ')}"></div>`
        );
    });

    it('rewrites class tokens and bindings while preserving unrelated names, text and expressions', async () => {
        const tree = new HostTree();

        tree.create(
            '/view.html',
            `@if (ready) {<p class="layout-row flex-33 layout-custom" [class.flex-order--2]="active" [ngClass]="'layout-gap-xl'">layout-row</p>}`
        );
        tree.create(
            '/view.ts',
            `import { Component } from '@angular/core';
@Component({ template: '<div class="offset-5"></div>', host: { class: 'flex', '[class.layout-wrap]': 'wrap' } }) class View {}`
        );

        const preview = await runner.runSchematic('layout-class-prefix', { fix: false }, tree);

        expect(preview.readText('/view.html')).toEqual(tree.readText('/view.html'));

        const result = await runner.runSchematic('layout-class-prefix', {}, tree);

        expect(result.readText('/view.html')).toBe(
            `@if (ready) {<p class="kbq-layout-row kbq-flex-33 layout-custom" [class.kbq-flex-order--2]="active" [ngClass]="'kbq-layout-gap-xl'">layout-row</p>}`
        );
        expect(result.readText('/view.ts')).toBe(
            `import { Component } from '@angular/core';
@Component({ template: '<div class="kbq-offset-5"></div>', host: { class: 'kbq-flex', '[class.kbq-layout-wrap]': 'wrap' } }) class View {}`
        );

        const repeated = await runner.runSchematic('layout-class-prefix', {}, result);

        expect(repeated.readText('/view.html')).toEqual(result.readText('/view.html'));
        expect(repeated.readText('/view.ts')).toEqual(result.readText('/view.ts'));
    });

    it('prefixes only static class lists in host and template bindings and preserves their quotes', async () => {
        const tree = new HostTree();
        const source = `import { Component, Directive } from '@angular/core';
@Component({ host: { '[class]': "'layout-row  layout-gap-l custom kbq-flex'" } }) class View {}
@Directive({ host: { '[attr.class]': ' "flex layout-wrap" ' } }) class Marker {}
@Directive({ host: { '[class]': 'flex', '[attr.class]': "ready ? 'layout-row' : 'flex'" } }) class Dynamic {}`;

        tree.create('/view.ts', source);
        tree.create('/view.html', `<div [class]="'layout-column'" [attr.class]="'flex custom'"></div>`);
        const expected = source
            .replace('layout-row  layout-gap-l', 'kbq-layout-row  kbq-layout-gap-l')
            .replace('flex layout-wrap', 'kbq-flex kbq-layout-wrap');

        const result = await runner.runSchematic('layout-class-prefix', {}, tree);

        expect(result.readText('/view.ts')).toBe(expected);
        expect(result.readText('/view.html')).toBe(
            `<div [class]="'kbq-layout-column'" [attr.class]="'kbq-flex custom'"></div>`
        );
        const repeated = await runner.runSchematic('layout-class-prefix', {}, result);

        expect(repeated.readText('/view.ts')).toBe(expected);
    });

    it('supports static ngClass and long-form Angular bindings', async () => {
        const tree = new HostTree();

        tree.create(
            '/view.html',
            `<div ngClass="layout-row custom" bind-class.flex="active" bind-class="'flex-25'"
            bind-attr.class="'layout-column'" bind-ngClass="['layout-wrap', other]"></div>`
        );
        const result = await runner.runSchematic('layout-class-prefix', {}, tree);

        expect(result.readText('/view.html'))
            .toBe(`<div ngClass="kbq-layout-row custom" bind-class.kbq-flex="active" bind-class="'kbq-flex-25'"
            bind-attr.class="'kbq-layout-column'" bind-ngClass="['kbq-layout-wrap', other]"></div>`);
    });

    it('prefixes array entries and map keys without rewriting conditions or variable names', async () => {
        const tree = new HostTree();

        tree.create(
            '/view.html',
            `<div [ngClass]="['layout-row', 'flex', other, ready ? 'flex' : 'custom']"
            [class]="{'layout-gap-l': ready, flex: true, 'custom': mode === 'flex'}"></div>
            <div [ngClass]='{flex}'></div>`
        );
        const result = await runner.runSchematic('layout-class-prefix', {}, tree);

        expect(result.readText('/view.html'))
            .toBe(`<div [ngClass]="['kbq-layout-row', 'kbq-flex', other, ready ? 'flex' : 'custom']"
            [class]="{'kbq-layout-gap-l': ready, 'kbq-flex': true, 'custom': mode === 'flex'}"></div>
            <div [ngClass]='{"kbq-flex": flex}'></div>`);
        const repeated = await runner.runSchematic('layout-class-prefix', {}, result);

        expect(repeated.readText('/view.html')).toBe(result.readText('/view.html'));
    });

    it('limits static labelClass and contentClass replacements to form fields', async () => {
        const tree = new HostTree();
        const source = `<kbq-form-field horizontal labelClass="flex-25" contentClass="flex-75" />
            <kbq-skeleton-form-field labelClass="flex-33" [contentClass]="expr" />
            <custom-field labelClass="flex" contentClass="layout-row" />`;

        tree.create('/view.html', source);
        const result = await runner.runSchematic('layout-class-prefix', {}, tree);

        expect(result.readText('/view.html')).toBe(source.replace(/flex-(25|75|33)/g, 'kbq-flex-$1'));
    });

    it('preserves TypeScript quotes in decorated class expressions', async () => {
        const tree = new HostTree();

        tree.create(
            '/view.ts',
            `import { Component } from '@angular/core';
const View = @Component({template: '<div class="layout-row"></div>', host: {'[class]': '{flex: ready}'}}) class {};`
        );
        const result = await runner.runSchematic('layout-class-prefix', {}, tree);

        expect(result.readText('/view.ts')).toBe(String.raw`import { Component } from '@angular/core';
const View = @Component({template: '<div class="kbq-layout-row"></div>', host: {'[class]': '{\'kbq-flex\': ready}'}}) class {};`);
    });

    it('only edits Angular decorator metadata and preserves escapes in inline templates', async () => {
        const tree = new HostTree();
        const source = String.raw`import { Component as View } from '@angular/core';
import * as ng from '@angular/core';
import { Component } from './other';
const email = { template: '<i class="layout-row"></i>', host: { class: 'flex' } };
@Component({ template: '<i class="layout-row"></i>' }) class Other {}
@View({
    template: "<div title=\"Редактор A\\B\" class=\"layout-row\tflex\" [class.flex-33]=\"active\"></div>",
    providers: [{ provide: 'email', useValue: { host: { class: 'flex' } } }]
}) class AngularView {}
@ng.Directive({ 'host': { 'class': 'layout-wrap', '[class.flex]': 'ready' } }) class Marker {}`;

        tree.create('/view.ts', source);
        const expected = source
            .replace('layout-row\\tflex', 'kbq-layout-row\\tkbq-flex')
            .replace('[class.flex-33]', '[class.kbq-flex-33]')
            .replace("'layout-wrap'", "'kbq-layout-wrap'")
            .replace('[class.flex]', '[class.kbq-flex]');

        const result = await runner.runSchematic('layout-class-prefix', {}, tree);

        expect(result.readText('/view.ts')).toBe(expected);
        const repeated = await runner.runSchematic('layout-class-prefix', {}, result);

        expect(repeated.readText('/view.ts')).toBe(expected);
    });
});
