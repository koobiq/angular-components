import { afterNextRender, ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { KbqButtonModule, KbqButtonStyles } from '@koobiq/components/button';
import { KbqContentPanelBody, KbqContentPanelModule } from '@koobiq/components/content-panel';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';

@Component({
    selector: 'e2e-content-panel-scroll-overflow',
    imports: [KbqButtonModule, KbqContentPanelModule],
    template: `
        <kbq-content-panel-container width="350" maxWidth="400" minWidth="300" [opened]="true">
            <div>Content panel container content</div>
            <kbq-content-panel>
                <kbq-content-panel-header>
                    <div kbqContentPanelHeaderTitle>Title</div>
                </kbq-content-panel-header>
                <kbq-content-panel-body>
                    @for (_i of items; track $index) {
                        <p>Item {{ $index }}</p>
                    }
                </kbq-content-panel-body>
                <kbq-content-panel-footer>
                    <button kbq-button>Action</button>
                </kbq-content-panel-footer>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `,
    styles: `
        :host {
            display: inline-flex;
        }

        .kbq-content-panel-container {
            height: 300px;
            width: 500px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eContentPanelScrollOverflow'
    }
})
export class E2eContentPanelScrollOverflow {
    protected readonly items = Array.from({ length: 100 });
}

@Component({
    selector: 'e2e-content-panel-minimal-content',
    imports: [KbqContentPanelModule],
    template: `
        <kbq-content-panel-container width="350" maxWidth="400" minWidth="300" [opened]="true">
            <div>Content panel container content</div>
            <kbq-content-panel>
                <kbq-content-panel-header />
                <kbq-content-panel-body>Content</kbq-content-panel-body>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `,
    styles: `
        :host {
            display: inline-flex;
        }

        .kbq-content-panel-container {
            height: 300px;
            width: 500px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eContentPanelMinimalContent'
    }
})
export class E2eContentPanelMinimalContent {}

@Component({
    selector: 'e2e-content-panel-docked',
    imports: [KbqContentPanelModule],
    template: `
        <kbq-content-panel-container data-testid="e2eScreenshotTarget" docked opened width="350" minWidth="300">
            <div data-testid="e2eMainContent">Main content</div>
            <kbq-content-panel>
                <kbq-content-panel-aside>Aside</kbq-content-panel-aside>
                <kbq-content-panel-header>
                    <div kbqContentPanelHeaderTitle>Title</div>
                </kbq-content-panel-header>
                <kbq-content-panel-body>Content</kbq-content-panel-body>
                <kbq-content-panel-footer>Footer</kbq-content-panel-footer>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `,
    styles: `
        .kbq-content-panel-container {
            width: 500px;
            height: 160px;
            background: var(--kbq-background-bg-secondary);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eContentPanelDocked'
    }
})
export class E2eContentPanelDocked {}

@Component({
    selector: 'e2e-content-panel-body-padding',
    imports: [KbqContentPanelModule],
    template: `
        <kbq-content-panel-container width="350" maxWidth="400" minWidth="300" [opened]="true">
            <button data-testid="e2eContentPanelToggleFooter" type="button" (click)="showFooter.set(!showFooter())">
                Toggle footer
            </button>
            <kbq-content-panel>
                <kbq-content-panel-header />
                <kbq-content-panel-body data-testid="e2eContentPanelBody">
                    @for (_i of items; track $index) {
                        <div>Item {{ $index }}</div>
                    }
                </kbq-content-panel-body>
                @if (showFooter()) {
                    <kbq-content-panel-footer data-testid="e2eContentPanelFooter">Footer</kbq-content-panel-footer>
                }
            </kbq-content-panel>
        </kbq-content-panel-container>
    `,
    styles: `
        :host {
            display: inline-flex;
        }

        .kbq-content-panel-container {
            height: 300px;
            width: 500px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eContentPanelBodyPadding'
    }
})
export class E2eContentPanelBodyPadding {
    protected readonly items = Array.from({ length: 100 });
    protected readonly showFooter = signal(false);
}

@Component({
    selector: 'e2e-content-panel-wide-content',
    imports: [KbqContentPanelModule],
    template: `
        <kbq-content-panel-container width="350" maxWidth="400" minWidth="300" [opened]="true">
            <div>Content panel container content</div>
            <kbq-content-panel>
                <kbq-content-panel-header />
                <kbq-content-panel-body>
                    <pre>{{ wideLine }}</pre>
                </kbq-content-panel-body>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `,
    styles: `
        :host {
            display: inline-flex;
        }

        .kbq-content-panel-container {
            height: 300px;
            width: 500px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eContentPanelWideContent'
    }
})
export class E2eContentPanelWideContent {
    protected readonly wideLine = 'A line of preformatted text that does not wrap. '.repeat(10);
}

@Component({
    selector: 'e2e-content-panel-state',
    imports: [KbqButtonModule, KbqContentPanelModule, KbqIconModule],
    template: `
        <kbq-content-panel-container
            #panel="kbqContentPanelContainer"
            width="350"
            maxWidth="400"
            minWidth="300"
            [opened]="true"
        >
            <div (click)="panel.toggle()">Content panel container content</div>
            <kbq-content-panel>
                <kbq-content-panel-aside>
                    @for (_i of [0, 1, 2, 3]; track $index) {
                        <button
                            kbq-button
                            aria-label="Report a bug"
                            [class.kbq-active]="$first"
                            [color]="componentColors.Contrast"
                            [kbqStyle]="buttonStyles.Transparent"
                        >
                            <i kbq-icon="kbq-bug_16"></i>
                        </button>
                    }
                </kbq-content-panel-aside>
                <kbq-content-panel-header>
                    <div kbqContentPanelHeaderTitle>Title</div>
                    <div kbqContentPanelHeaderActions>
                        <button
                            kbq-button
                            aria-label="Copy link"
                            [color]="componentColors.Contrast"
                            [kbqStyle]="buttonStyles.Transparent"
                        >
                            <i kbq-icon="kbq-link_16"></i>
                        </button>
                        <button
                            kbq-button
                            aria-label="Expand"
                            [color]="componentColors.Contrast"
                            [kbqStyle]="buttonStyles.Transparent"
                        >
                            <i kbq-icon="kbq-arrows-expand-diagonal_16"></i>
                        </button>
                    </div>
                </kbq-content-panel-header>
                <kbq-content-panel-body>
                    <p>
                        In computing, a denial-of-service attack (DoS attack) is a cyber-attack in which the perpetrator
                        seeks to make a machine or network resource unavailable to its intended users by temporarily or
                        indefinitely disrupting services of a host connected to a network. Denial of service is
                        typically accomplished by flooding the targeted machine or resource with superfluous requests in
                        an attempt to overload systems and prevent some or all legitimate requests from being fulfilled.
                        The range of attacks varies widely, spanning from inundating a server with millions of requests
                        to slow its performance, overwhelming a server with a substantial amount of invalid data, to
                        submitting requests with an illegitimate IP address.
                    </p>
                </kbq-content-panel-body>
                <kbq-content-panel-footer>
                    <button kbq-button [color]="componentColors.Contrast">Button 1</button>
                    <button kbq-button [color]="componentColors.ContrastFade">Button 2</button>
                </kbq-content-panel-footer>
            </kbq-content-panel>
        </kbq-content-panel-container>
    `,
    styles: `
        :host {
            display: inline-flex;
            flex-direction: column;
            gap: var(--kbq-size-s);
            padding: var(--kbq-size-xxs);
        }

        .kbq-content-panel-container {
            height: 300px;
            width: 500px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eContentPanelState'
    }
})
export class E2eContentPanelState {
    private readonly contentPanelBody = viewChild.required(KbqContentPanelBody);

    protected readonly componentColors = KbqComponentColors;
    protected readonly buttonStyles = KbqButtonStyles;

    constructor() {
        afterNextRender(() => {
            this.contentPanelBody().scrollbar().scrollTo({ top: 50 });
        });
    }
}
