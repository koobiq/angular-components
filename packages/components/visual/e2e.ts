import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqVisual, KbqVisualFallback, kbqVisualProvider } from './visual';

const hostStyles = `
    :host {
        display: inline-flex;
        padding: var(--kbq-size-s);

        kbq-visual {
            inline-size: 80px;
        }
    }
`;

@Component({
    selector: 'e2e-visual-color-scheme',
    imports: [KbqVisual],
    template: `
        <kbq-visual name="empty_192" alt="" />
    `,
    styles: [hostStyles],
    providers: [kbqVisualProvider({ basePath: 'assets/images' })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eVisualColorScheme'
    }
})
export class E2eVisualColorScheme {}

@Component({
    selector: 'e2e-visual-fallback',
    imports: [KbqVisual, KbqVisualFallback],
    template: `
        <kbq-visual name="empty_192" alt="">
            <ng-template kbqVisualFallback>
                <span data-testid="e2eVisualFallbackSlot">The image failed to load, fallback content instead</span>
            </ng-template>
        </kbq-visual>
    `,
    styles: `
        :host {
            display: inline-flex;
            padding: var(--kbq-size-s);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eVisualFallback'
    }
})
export class E2eVisualFallback {}

@Component({
    selector: 'e2e-visual-dark-override',
    imports: [KbqVisual],
    template: `
        <kbq-visual name="empty_192" alt="" colorScheme="dark" />
    `,
    styles: [hostStyles],
    providers: [kbqVisualProvider({ basePath: 'assets/images' })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eVisualDarkOverride'
    }
})
export class E2eVisualDarkOverride {}

@Component({
    selector: 'e2e-visual-light-override',
    imports: [KbqVisual],
    template: `
        <kbq-visual name="empty_192" alt="" colorScheme="light" />
    `,
    styles: [hostStyles],
    providers: [kbqVisualProvider({ basePath: 'assets/images' })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eVisualLightOverride'
    }
})
export class E2eVisualLightOverride {}
