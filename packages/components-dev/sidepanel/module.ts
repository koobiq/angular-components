import {
    ChangeDetectionStrategy,
    Component,
    inject,
    type TemplateRef,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqSelectModule } from '@koobiq/components/select';
import {
    KBQ_SIDEPANEL_DATA,
    KbqSidepanelModule,
    KbqSidepanelPosition,
    KbqSidepanelService,
    KbqSidepanelSize
} from '@koobiq/components/sidepanel';
import { KbqToggleModule } from '@koobiq/components/toggle';
import {
    SidepanelCanCloseExample,
    SidepanelDisableCloseExample,
    SidepanelNormalModeExample,
    SidepanelOverlayedExample,
    SidepanelOverviewExample,
    SidepanelResizableExample,
    SidepanelSizesExample,
    SidepanelStateSavingExample,
    SidepanelWithCustomInjectorExample,
    SidepanelWithDynamicConfigUpdateExample
} from '../../docs-examples/components/sidepanel';

@Component({
    selector: 'dev-examples',
    imports: [
        SidepanelWithDynamicConfigUpdateExample,
        SidepanelOverviewExample,
        SidepanelNormalModeExample,
        SidepanelOverlayedExample,
        SidepanelResizableExample,
        SidepanelSizesExample,
        SidepanelStateSavingExample,
        SidepanelWithCustomInjectorExample,
        SidepanelDisableCloseExample,
        SidepanelCanCloseExample
    ],
    template: `
        <sidepanel-state-saving-example />
        <hr />
        <sidepanel-overview-example />
        <hr />
        <sidepanel-normal-mode-example />
        <hr />
        <sidepanel-overlayed-example />
        <hr />
        <sidepanel-sizes-example />
        <hr />
        <sidepanel-resizable-example />
        <hr />
        <sidepanel-with-dynamic-config-update-example />
        <hr />
        <sidepanel-with-custom-injector-example />
        <hr />
        <sidepanel-disable-close-example />
        <hr />
        <sidepanel-can-close-example />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDocsExamples {}

@Component({
    selector: 'dev-sidepanel-component',
    imports: [KbqSidepanelModule, KbqButtonModule],
    template: `
        <kbq-sidepanel-header [closeable]="true">
            Sidepanel Component Content Sidepanel Component Content Sidepanel Component Content
        </kbq-sidepanel-header>

        <kbq-sidepanel-body class="layout-padding">
            <div class="kbq-subheading">Sidepanel Component Body</div>

            @for (item of array; track $index) {
                <div>{{ $index + 1 }}</div>
            }
        </kbq-sidepanel-body>

        <kbq-sidepanel-footer>
            <kbq-sidepanel-actions>
                <button kbq-button color="contrast" (click)="openComponentSidepanel()">
                    <span>Open another sidepanel</span>
                </button>

                <button kbq-button kbq-sidepanel-close>
                    <span>Close</span>
                </button>
            </kbq-sidepanel-actions>
        </kbq-sidepanel-footer>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevSidepanelComponent {
    data = inject(KBQ_SIDEPANEL_DATA);

    openComponentSidepanel: () => void;
    array = new Array(60);

    constructor() {
        const data = this.data;

        this.openComponentSidepanel = data.openComponentSidepanel;
    }
}

@Component({
    selector: 'dev-app',
    imports: [
        FormsModule,
        KbqSidepanelModule,
        KbqButtonModule,
        KbqIconModule,
        KbqSelectModule,
        KbqToggleModule,
        KbqDropdownModule,
        DevDocsExamples
    ],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevApp {
    private sidepanelService = inject(KbqSidepanelService);

    readonly template = viewChild.required<TemplateRef<unknown>>('sidepanelTemplate');

    position: KbqSidepanelPosition = KbqSidepanelPosition.Right;
    size: KbqSidepanelSize = KbqSidepanelSize.Medium;
    modalState: boolean = false;
    array = new Array(40);

    openComponentSidepanel() {
        this.sidepanelService.open(DevSidepanelComponent, {
            hasBackdrop: this.modalState,
            position: this.position,
            size: this.size,
            data: {
                openComponentSidepanel: () => {
                    this.openComponentSidepanel();
                }
            }
        });
    }

    openTemplateSidepanel() {
        this.sidepanelService.open(this.template(), {
            position: this.position,
            size: this.size,
            hasBackdrop: this.modalState
        });
    }
}
