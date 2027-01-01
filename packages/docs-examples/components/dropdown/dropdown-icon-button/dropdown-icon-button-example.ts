import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Dropdown with an icon-button trigger
 */
@Component({
    selector: 'dropdown-icon-button-example',
    imports: [KbqDropdownModule, KbqIconModule],
    templateUrl: './dropdown-icon-button-example.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DropdownIconButtonExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
