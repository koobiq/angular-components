import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
    type KbqCodeBlockFile,
    kbqCodeBlockHighlightJsConfigProvider,
    type KbqCodeBlockLineSelection,
    KbqCodeBlockModule
} from '@koobiq/components/code-block';
import { KbqLink } from '@koobiq/components/link';

/**
 * @title Code block with links to lines on GitHub
 */
@Component({
    selector: 'code-block-with-line-link-example',
    imports: [KbqCodeBlockModule, KbqLink],
    template: `
        <kbq-code-block
            canSelectLines
            lineNumbers
            [files]="files"
            [lineLink]="lineLink"
            [(selectedLines)]="selectedLines"
        />

        @if (selectedLines(); as selection) {
            <div class="layout-margin-top-m">
                <a kbqLink external target="_blank" [href]="lineLink(selection)">{{ fileAnchor(selection) }}</a>
            </div>
        }
    `,
    providers: [
        kbqCodeBlockHighlightJsConfigProvider({
            languages: {
                typescript: () => import('highlight.js/lib/languages/typescript')
            }
        })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CodeBlockWithLineLinkExample {
    private readonly filename = 'public-api.ts';

    protected readonly selectedLines = signal<KbqCodeBlockLineSelection | null>({ fileIndex: 0, start: 2, end: 3 });
    protected readonly files: KbqCodeBlockFile[] = [
        {
            filename: this.filename,
            language: 'typescript',
            content: `export * from './code-block';
export * from './code-block.module';
export * from './code-block-highlight';
export * from './types';`
        }
    ];

    protected readonly lineLink = (selection: KbqCodeBlockLineSelection): string =>
        `https://github.com/koobiq/angular-components/blob/21.3.0/packages/components/code-block/${this.fileAnchor(selection)}`;

    protected fileAnchor({ start, end }: KbqCodeBlockLineSelection): string {
        const fragment = start === end ? `L${start}` : `L${start}-L${end}`;

        return `${this.filename}#${fragment}`;
    }
}
