import { type ElementRef, InjectionToken } from '@angular/core';

export interface KbqTitleTextRef {
    textElement?: ElementRef;
    parentTextElement?: ElementRef;
}

export const KBQ_TITLE_TEXT_REF = new InjectionToken<KbqTitleTextRef>('KbqTitleTextRef');

/** Marks an option whose overflow title opens beside the row. @docs-private */
export const KBQ_OPTION_TITLE = new InjectionToken<boolean>('KBQ_OPTION_TITLE');
