import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { VisualExamplesModule } from '../../docs-examples/components/visual';
import { DevThemeToggle } from '../theme-toggle';

@Component({
    selector: 'dev-examples',
    imports: [VisualExamplesModule],
    template: `
        <visual-overview-example />
        <hr />
        <visual-sizes-example />
        <hr />
        <visual-fallback-example />
        <hr />
        <visual-static-theme-example />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDocsExamples {}

@Component({
    selector: 'dev-app',
    imports: [DevDocsExamples, DevThemeToggle],
    templateUrl: './template.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevApp {}
