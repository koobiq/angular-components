import { ChangeDetectionStrategy, Component } from '@angular/core';
import { kbqAnimationsDisabled, KbqTestId } from '@koobiq/components/core';
import { KbqAccordionContentDirective } from './accordion-content.directive';

@Component({
    selector: 'kbq-accordion-content, [kbq-accordion-content]',
    imports: [KbqTestId],
    // A `<div>` wrapper (not `<p>`) carries the content padding: `<p>` is invalid for projected
    // block content (a `<div>` would auto-close it), and keeping padding off the animated
    // `.kbq-accordion-content` host lets it collapse cleanly to `height: 0`.
    template: '<div class="kbq-accordion-content__body" kbqTestId="accordion-content-body"><ng-content /></div>',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-accordion-content',
        '[class.kbq-animations-disabled]': 'animationsDisabled'
    },
    hostDirectives: [KbqAccordionContentDirective]
})
export class KbqAccordionContent {
    /**
     * Whether the content expands and collapses without motion.
     *
     * @docs-private
     */
    protected readonly animationsDisabled = kbqAnimationsDisabled({ includeReducedMotion: false });
}
