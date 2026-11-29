import { ANIMATION_MODULE_TYPE, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KBQ_ANIMATIONS_CONFIG, kbqAnimationsDisabled } from '@koobiq/components/core';
import { KbqAccordionContentDirective } from './accordion-content.directive';

@Component({
    selector: 'kbq-accordion-content, [kbq-accordion-content]',
    // A `<div>` wrapper (not `<p>`) carries the content padding: `<p>` is invalid for projected
    // block content (a `<div>` would auto-close it), and keeping padding off the animated
    // `.kbq-accordion-content` host lets it collapse cleanly to `height: 0`.
    template: '<div class="kbq-accordion-content__body"><ng-content /></div>',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-accordion-content',
        '[class.kbq-animations-disabled]': 'animationsDisabled',
        '[class.kbq-animations-explicitly-disabled]': 'animationsDisabledExplicitly'
    },
    hostDirectives: [KbqAccordionContentDirective]
})
export class KbqAccordionContent {
    protected readonly animationsDisabledExplicitly =
        inject(KBQ_ANIMATIONS_CONFIG, { optional: true })?.animationsDisabled ||
        inject(ANIMATION_MODULE_TYPE, { optional: true }) === 'NoopAnimations';

    /**
     * Whether the content expands and collapses without motion.
     *
     * @docs-private
     */
    protected readonly animationsDisabled = kbqAnimationsDisabled();
}
