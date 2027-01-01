import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DocsNextPageActions } from '../ui/page-actions';

/**
 * The mobile article bar groups the source link and the menu opposite the copy action. It
 * scrolls away with the page; only the header sticks.
 */
@Component({
    selector: 'docs-next-page-bar',
    imports: [DocsNextPageActions],
    template: `
        <docs-next-page-actions [githubUrl]="githubUrl()" />
    `,
    styles: `
        :host {
            display: block;
            padding: var(--kbq-size-l) var(--kbq-size-l) 0;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextPageBar {
    readonly githubUrl = input<string>();
}
