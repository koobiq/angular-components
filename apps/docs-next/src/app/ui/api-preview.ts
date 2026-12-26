import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { KbqCodeBlockModule } from '@koobiq/components/code-block';
import type { DocsNextComponent } from '../data/components';
import { DocsNextSiteState } from '../services/site-state';

/** Sample API for React components without generated documentation. */
@Component({
    selector: 'docs-next-api-preview',
    imports: [KbqCodeBlockModule],
    template: `
        <p class="docs-next-api__note">{{ state.t('apiPlaceholder') }}</p>

        <kbq-code-block filled hideTabs [files]="[{ content: importLine(), language: 'typescript' }]" />

        <h2 class="docs-next-api__class" [id]="className()">{{ className() }}</h2>
        <table class="kbq-markdown__table docs-next-api__table">
            <thead class="kbq-markdown__thead">
                <tr class="kbq-markdown__tr">
                    <th class="kbq-markdown__th">Name</th>
                    <th class="kbq-markdown__th">Description</th>
                </tr>
            </thead>
            <tbody class="kbq-markdown__tbody">
                @for (row of rows; track row.name) {
                    <tr class="kbq-markdown__tr">
                        <td class="kbq-markdown__td">
                            <code>{{ row.name }}</code>
                        </td>
                        <td class="kbq-markdown__td">{{ row.description }}</td>
                    </tr>
                }
            </tbody>
        </table>
    `,
    styles: `
        :host {
            display: block;
        }

        .docs-next-api__note {
            margin: 0 0 var(--kbq-size-l);
            color: var(--kbq-foreground-contrast-secondary);
            font-size: var(--kbq-typography-text-normal-font-size);
            line-height: var(--kbq-typography-text-normal-line-height);
        }

        .docs-next-api__class {
            margin: var(--kbq-size-xxl) 0 var(--kbq-size-xs);
            font-family: var(--kbq-typography-title-font-family);
            font-size: var(--kbq-typography-title-font-size);
            font-weight: var(--kbq-typography-title-font-weight);
            line-height: var(--kbq-typography-title-line-height);
        }

        .docs-next-api__table {
            width: 100%;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'kbq-markdown' }
})
export class DocsNextApiPreview {
    protected readonly state = inject(DocsNextSiteState);

    readonly component = input.required<DocsNextComponent>();

    protected readonly className = computed(() => this.component().react ?? '');
    protected readonly importLine = computed(() => `import { ${this.className()} } from '@koobiq/react-components';`);
    protected readonly rows = [
        { name: 'isDisabled?: boolean', description: 'Whether the component is disabled.' },
        { name: 'color?: "contrast" | "theme" | "error"', description: 'Color of the component.' },
        { name: 'className?: string', description: '' },
        { name: 'onFocusChange?: (isFocused: boolean) => void', description: 'Called on focus and blur.' }
    ];
}
