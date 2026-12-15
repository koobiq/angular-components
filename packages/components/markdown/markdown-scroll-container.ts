import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';

/**
 * Hosts a scrollbar on an element rendered through Markdown's innerHTML.
 *
 * @internal
 */
@Component({
    selector: 'kbq-markdown-scroll-container',
    template: '<ng-content />',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '[class]': 'blockClasses()' },
    hostDirectives: [KbqScrollbarViewport]
})
export class KbqMarkdownScrollContainer {
    readonly blockClasses = input.required<string>();
}
