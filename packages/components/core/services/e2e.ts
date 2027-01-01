import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { KbqThemeService } from '@koobiq/components/core';

@Component({
    selector: 'e2e-custom-theme',
    template: `
        <button type="button" data-testid="light" (click)="theme.selectTheme('light')">Use light theme</button>
        <input aria-label="Application" data-testid="control" />
        <div class="kbq-light">
            <input aria-label="Light subtree" data-testid="nestedControl" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-testid': 'customTheme' }
})
export class E2eCustomTheme {
    protected readonly theme = inject(KbqThemeService);

    constructor() {
        const themes = this.theme.themes();
        const pinned = this.theme.staticTheme();

        this.theme.setThemes([...themes, { name: 'midnight', className: 'kbq-midnight', colorScheme: 'dark' }]);
        this.theme.selectTheme('midnight');

        inject(DestroyRef).onDestroy(() => {
            this.theme.setThemes(themes);
            this.theme.selectTheme(pinned);
        });
    }
}
