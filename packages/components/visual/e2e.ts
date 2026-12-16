import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqVisual, kbqVisualProvider } from './visual';

@Component({
    selector: 'e2e-visual-color-scheme',
    imports: [KbqVisual],
    template: `
        <kbq-visual name="empty_192" alt="" colorScheme="light" />
        <kbq-visual name="empty_192" alt="" colorScheme="dark" />
    `,
    styles: `
        :host {
            display: inline-flex;
            gap: var(--kbq-size-l);
            padding: var(--kbq-size-l);
        }
    `,
    providers: [kbqVisualProvider({ basePath: 'assets/images' })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eVisualColorScheme'
    }
})
export class E2eVisualColorScheme {}
