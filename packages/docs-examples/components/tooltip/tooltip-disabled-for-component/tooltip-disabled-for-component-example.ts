import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqLink } from '@koobiq/components/link';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tooltip disabled
 */
@Component({
    selector: 'tooltip-disabled-for-component-example',
    imports: [KbqToolTipModule, KbqButtonModule, KbqIconModule, KbqLink],
    template: `
        <button kbq-button type="button" (click)="disableState = !disableState">{{ t().toggle }}</button>

        <div kbqTooltip="kbq-button" [forDisabledComponent]="button">
            <button #button kbq-button type="button" [attr.aria-label]="t().add" [disabled]="disableState">
                <i kbq-icon="kbq-plus_16"></i>
            </button>
        </div>

        <div kbqTooltip="kbq-icon-button" [forDisabledComponent]="iconButton">
            <i
                #iconButton
                kbq-icon-button="kbq-plus_16"
                color="theme"
                [attr.aria-label]="t().add"
                [disabled]="disableState"
            ></i>
        </div>

        <div kbqTooltip="kbqLink" [forDisabledComponent]="link">
            <a
                #link="kbqLink"
                kbqLink
                href="https://koobiq.io"
                target="_blank"
                [kbqTooltip]="t().create"
                [disabled]="disableState"
            >
                kbq-link
            </a>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-row kbq-layout-align-center-center kbq-layout-gap-l'
    }
})
export class TooltipDisabledForComponentExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    disableState: boolean = false;
}
