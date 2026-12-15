import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { MarkdownExamplesModule } from 'packages/docs-examples/components/markdown';
import { DevThemeToggle } from '../theme-toggle';
import { DevMarkdownContent } from './markdown-content';
import { DevMarkdownScrollComparison } from './markdown-scroll-comparison';
import { DevMarkdownTypography } from './markdown-typography';

@Component({
    selector: 'dev-examples',
    imports: [MarkdownExamplesModule],
    template: `
        <markdown-article-example />
        <hr />
        <markdown-hot-keys-example id="hot-keys" />
        <hr />
        <markdown-code-block-example />
        <hr />
        <markdown-code-example />
        <hr />
        <markdown-divider-example />
        <hr />
        <markdown-headers-combinations-example />
        <hr />
        <markdown-overview-example />
        <hr />
        <markdown-image-example />
        <hr />
        <markdown-line-break-example />
        <hr />
        <markdown-line-break-with-markdown-text-input-example />
        <hr />
        <markdown-link-example />
        <hr />
        <markdown-list-example />
        <hr />
        <markdown-paragraph-example />
        <hr />
        <markdown-quote-example />
        <hr />
        <markdown-selection-example />
        <hr />
        <markdown-table-example />
        <hr />
        <markdown-table-full-width-example id="table-full-width" />
        <hr />
        <markdown-table-edge-example id="table-edge" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDocsExamples {}

@Component({
    selector: 'dev-app',
    imports: [DevDocsExamples, DevThemeToggle, DevMarkdownContent, DevMarkdownTypography, DevMarkdownScrollComparison],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevApp {}
