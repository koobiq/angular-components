import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, viewChild } from '@angular/core';
import { KbqTableModule } from '@koobiq/components/table';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import { DocsLocaleState } from '../../services/locale';
import { DocsCodeSnippetDirective } from '../code-snippet/code-snippet';
import { DocsComponentViewerWrapperComponent } from '../component-viewer/component-viewer-wrapper';
import { DOCS_MOTION_CONTENT, DOCS_MOTION_TOKENS } from './motion-content';

@Component({
    selector: 'docs-motion-overview',
    imports: [DocsComponentViewerWrapperComponent, DocsCodeSnippetDirective, KbqTableModule, KbqTooltipTrigger],
    template: `
        <docs-component-viewer-wrapper>
            <div docs-article>
                @for (group of groups(); track group.id) {
                    <h3 class="docs-header-link kbq-markdown__h3" [id]="group.id">{{ group.title }}</h3>
                    <table kbq-table class="docs-motion-table">
                        <thead>
                            <tr class="kbq-caps-compact">
                                <th>{{ content().token }}</th>
                                <th>{{ content().value }}</th>
                            </tr>
                        </thead>
                        <tbody>
                            @for (token of group.tokens; track token.name) {
                                <tr>
                                    <td>
                                        <button
                                            type="button"
                                            docsCodeSnippet
                                            class="docs-motion-token kbq-markdown__code"
                                            [attr.aria-label]="t('copy') + ': ' + token.name"
                                            [kbqTooltip]="t('copy')"
                                            [kbqTooltipArrow]="false"
                                            [textContent]="token.name"
                                        ></button>
                                    </td>
                                    <td>
                                        <code>{{ token.value }}</code>
                                    </td>
                                </tr>
                            }
                        </tbody>
                    </table>
                }
            </div>
        </docs-component-viewer-wrapper>
    `,
    styleUrl: 'motion-overview.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'kbq-markdown' }
})
export class DocsMotionOverview extends DocsLocaleState {
    private readonly wrapper = viewChild.required(DocsComponentViewerWrapperComponent);

    protected readonly content = computed(() => DOCS_MOTION_CONTENT[this.locale()]);
    protected readonly groups = computed(() => [
        {
            id: 'easing',
            title: this.content().easing,
            tokens: DOCS_MOTION_TOKENS.filter(({ name }) => name.startsWith('--kbq-easing-'))
        },
        {
            id: 'durations',
            title: this.content().durations,
            tokens: DOCS_MOTION_TOKENS.filter(({ name }) => name.startsWith('--kbq-duration-'))
        }
    ]);

    constructor() {
        super();
        afterRenderEffect(() => {
            this.content();
            this.wrapper().scrollToSelectedContentSection();
        });
    }
}
