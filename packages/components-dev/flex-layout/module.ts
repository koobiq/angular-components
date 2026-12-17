import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { LayoutFlexPlaygroundExample } from 'packages/docs-examples/components/layout-flex';
import { DevLocaleSelector } from '../locale-selector';
import { DevThemeToggle } from '../theme-toggle';

@Component({
    selector: 'dev-examples',
    imports: [LayoutFlexPlaygroundExample],
    template: `
        <layout-flex-playground-example />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDocsExamples {}

@Component({
    selector: 'dev-app',
    imports: [
        DevDocsExamples,
        DevThemeToggle,
        DevLocaleSelector
    ],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevApp {}
