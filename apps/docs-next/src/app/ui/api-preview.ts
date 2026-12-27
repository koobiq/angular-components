import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { KbqCodeBlockModule } from '@koobiq/components/code-block';
import type { DocsNextComponent } from '../data/components';
import { DocsNextSiteState } from '../services/site-state';

/** Sample API for React components without generated documentation. */
@Component({
    selector: 'docs-next-api-preview',
    imports: [KbqCodeBlockModule],
    template: `
        <p class="kbq-markdown__p">{{ state.t('apiPlaceholder') }}</p>

        <kbq-code-block filled hideTabs [files]="[{ content: importLine(), language: 'typescript' }]" />

        <h2 class="kbq-markdown__h2" [id]="className()">{{ className() }}</h2>
        <dl class="docs-api__members kbq-markdown__block">
            @for (row of rows; track row.name) {
                <div class="docs-api__member docs-api__card">
                    <dt>
                        <code class="docs-api__term-name">{{ row.name }}</code>
                        <code class="docs-api__term-type">{{ row.type }}</code>
                    </dt>
                    @if (row.description) {
                        <dd class="kbq-markdown__p">{{ row.description }}</dd>
                    }
                </div>
            }
        </dl>
    `,
    styles: `
        :host > .kbq-markdown__p:first-child {
            margin-top: 0;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'kbq-markdown kbq-markdown_size_big docs-api docs-api_cards' }
})
export class DocsNextApiPreview {
    protected readonly state = inject(DocsNextSiteState);

    readonly component = input.required<DocsNextComponent>();

    protected readonly className = computed(() => this.component().react ?? '');
    protected readonly importLine = computed(() => `import { ${this.className()} } from '@koobiq/react-components';`);
    protected readonly rows = [
        { name: 'isDisabled?', type: 'boolean', description: 'Whether the component is disabled.' },
        { name: 'color?', type: '"contrast" | "theme" | "error"', description: 'Color of the component.' },
        { name: 'className?', type: 'string', description: '' },
        { name: 'onFocusChange?', type: '(isFocused: boolean) => void', description: 'Called on focus and blur.' }
    ];
}
