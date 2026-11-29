import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    Directive,
    ElementRef,
    inject,
    Injector,
    signal,
    TemplateRef,
    WritableSignal
} from '@angular/core';
import { KbqAccordionModule } from '@koobiq/components/accordion';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqContentPanelModule } from '@koobiq/components/content-panel';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqModalModule, KbqModalService, ModalSize } from '@koobiq/components/modal';
import { KbqOverflowItemsModule } from '@koobiq/components/overflow-items';
import { KbqPopoverModule } from '@koobiq/components/popover';
import { KbqSelectModule } from '@koobiq/components/select';
import { KbqSidepanelModule, KbqSidepanelService, KbqSidepanelSize } from '@koobiq/components/sidepanel';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { KbqToolTipModule, KbqTooltipRegistry } from '@koobiq/components/tooltip';

type ToastAnimation = 'entering' | 'leaving';

type ToastPhase = ToastAnimation | 'shown' | 'hidden';

type MotionVersion = { name: 'before' | 'after'; label: string };

@Directive({
    selector: '[devMotionTooltipScope]',
    providers: [KbqTooltipRegistry]
})
class DevMotionTooltipScope {}

@Component({
    selector: 'dev-motion-app',
    imports: [
        KbqAccordionModule,
        KbqButtonModule,
        KbqContentPanelModule,
        KbqDropdownModule,
        KbqIconModule,
        KbqModalModule,
        KbqOverflowItemsModule,
        KbqPopoverModule,
        KbqSelectModule,
        KbqSidepanelModule,
        KbqTabsModule,
        KbqToolTipModule,
        DevMotionTooltipScope
    ],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    providers: [KbqSidepanelService],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { lang: 'ru' }
})
export class DevMotionApp {
    protected readonly toggleOn = signal(false);
    protected readonly actionsOpen = signal(false);
    protected readonly actionsPanelContainerNarrow = signal(false);
    protected readonly toastRun = signal(0);
    protected readonly easingCurves = signal({ standard: '', enter: '', exit: '' });
    protected readonly versions = [
        { name: 'before', label: 'Было', toastPhase: signal<ToastPhase>('hidden') },
        { name: 'after', label: 'Стало', toastPhase: signal<ToastPhase>('hidden') }
    ] as const;

    protected readonly tooltipActions = [
        { label: 'Поиск', tooltip: 'Найти проект' },
        { label: 'Ссылка', tooltip: 'Скопировать ссылку на проект' },
        { label: 'Уведомления', tooltip: 'Настроить уведомления проекта' }
    ];

    protected readonly actionsPanelActions = [
        { id: 'action-1', label: 'Action 1' },
        { id: 'action-2', label: 'Action 2' },
        { id: 'action-3', label: 'Action 3' }
    ];

    protected readonly accordionExpanded = signal(false);
    protected readonly selectedTab = signal(0);
    protected readonly contentPanelOpened = signal(false);
    protected readonly modalVersion = signal<MotionVersion | null>(null);
    protected readonly sidepanelStack = signal<{ version: MotionVersion; depth: 1 | 2 } | null>(null);

    private readonly injector = inject(Injector);
    private readonly modal = inject(KbqModalService);
    private readonly sidepanel = inject(KbqSidepanelService);

    constructor() {
        const document = inject(DOCUMENT);
        const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);

        afterNextRender({
            read: () => {
                const styles = document.defaultView?.getComputedStyle(nativeElement);

                if (styles) {
                    this.easingCurves.set({
                        standard: styles.getPropertyValue('--kbq-animation-easing-standard').trim(),
                        enter: styles.getPropertyValue('--kbq-animation-easing-enter').trim(),
                        exit: styles.getPropertyValue('--kbq-animation-easing-exit').trim()
                    });
                }
            }
        });
    }

    protected playToast(phase: ToastAnimation): void {
        for (const version of this.versions) {
            version.toastPhase.set(phase);
        }

        // A new element restarts the keyframes even when the same control is pressed again mid-animation.
        this.toastRun.update((run) => run + 1);
    }

    protected finishToast(run: number, phase: WritableSignal<ToastPhase>): void {
        if (run === this.toastRun()) {
            phase.update((current) => (current === 'entering' ? 'shown' : 'hidden'));
        }
    }

    protected toggleActionsPanelContainerWidth(): void {
        this.actionsPanelContainerNarrow.update((narrow) => !narrow);
    }

    protected closeActionsPanel(): void {
        this.actionsOpen.set(false);
    }

    protected openModal(version: MotionVersion): void {
        if (this.modalVersion()) return;

        this.modalVersion.set(version);
        const dialog = this.modal.create({
            injector: this.injector,
            kbqSize: ModalSize.Small,
            kbqWrapClassName: version.name === 'before' ? 'dev-motion-modal_before' : undefined,
            kbqTitle: `Модальное окно — ${version.label}`,
            kbqContent: 'При открытии и закрытии окна одновременно меняется затемнение страницы.',
            kbqOkText: 'Закрыть',
            kbqCancelText: '',
            kbqMaskClosable: true
        });

        dialog.afterClose.subscribe(() => this.modalVersion.set(null));
    }

    protected openSidepanel(template: TemplateRef<unknown>, version: MotionVersion, depth: 1 | 2): void {
        const stack = this.sidepanelStack();

        if ((stack?.depth ?? 0) !== depth - 1 || (stack && stack.version !== version)) return;

        this.sidepanelStack.set({ version, depth });
        const panel = this.sidepanel.open(template, {
            size: KbqSidepanelSize.Small,
            hasBackdrop: false,
            overlayPanelClass: ['dev-motion-sidepanel', `dev-motion-sidepanel_${version.name}`],
            data: version
        });

        panel.afterClosed().subscribe(() => {
            this.sidepanelStack.update((current) => (current?.depth === 2 ? { version, depth: 1 } : null));
        });
    }
}
