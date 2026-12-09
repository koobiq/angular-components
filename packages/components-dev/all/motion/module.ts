import { SharedResizeObserver } from '@angular/cdk/observers/private';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    inject,
    Injectable,
    Injector,
    signal,
    type TemplateRef,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { KbqAccordionModule } from '@koobiq/components/accordion';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqClampedList, KbqClampedListTrigger, KbqClampedText } from '@koobiq/components/clamped-text';
import {
    KbqCodeBlock,
    type KbqCodeBlockFile,
    kbqCodeBlockHighlightJsConfigProvider
} from '@koobiq/components/code-block';
import { KbqContentPanelModule } from '@koobiq/components/content-panel';
import { KbqDatepickerModule } from '@koobiq/components/datepicker';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqLink } from '@koobiq/components/link';
import { KbqModalModule, KbqModalService, ModalSize } from '@koobiq/components/modal';
import { KbqOverflowItemsModule } from '@koobiq/components/overflow-items';
import { KbqPopoverModule } from '@koobiq/components/popover';
import { KbqProgressBarModule } from '@koobiq/components/progress-bar';
import { KbqProgressSpinnerModule } from '@koobiq/components/progress-spinner';
import { KbqScrollbarViewport } from '@koobiq/components/scrollbar';
import { KbqSelectModule } from '@koobiq/components/select';
import { KbqSidepanelModule, KbqSidepanelService, KbqSidepanelSize } from '@koobiq/components/sidepanel';
import { KbqSkeleton } from '@koobiq/components/skeleton';
import { KbqTable } from '@koobiq/components/table';
import { KbqTabsModule } from '@koobiq/components/tabs';
import {
    kbqToastConfigurationProvider,
    type KbqToastData,
    KbqToastModule,
    KbqToastPosition,
    KbqToastService,
    KbqToastStyle
} from '@koobiq/components/toast';
import { KbqToolTipModule, KbqTooltipRegistry } from '@koobiq/components/tooltip';
import { SizeS } from '@koobiq/design-tokens';
import { DevThemeToggle } from '../../theme-toggle';
import { DevMotionCaptions, devMotionCaptions } from './captions';

type MotionVersion = { name: 'before' | 'after'; label: string };
const counterpartStackPauseId = -1;

@Directive({
    selector: '[devMotionTooltipScope]',
    providers: [KbqTooltipRegistry]
})
class DevMotionTooltipScope {}

@Directive({
    selector: '[devMotionContentPanelSize]',
    exportAs: 'devMotionContentPanelSize'
})
export class DevMotionContentPanelSize {
    readonly width = signal(0);

    constructor() {
        const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
        const resizeObserver = inject(SharedResizeObserver);
        const destroyRef = inject(DestroyRef);
        const panelRightPadding = parseFloat(SizeS);

        afterNextRender({
            read: () => {
                resizeObserver
                    .observe(nativeElement)
                    .pipe(takeUntilDestroyed(destroyRef))
                    .subscribe((entries) => {
                        const entry = entries.find(({ target }) => target === nativeElement);

                        if (entry) this.width.set(entry.contentRect.width / 2 + panelRightPadding);
                    });
            }
        });
    }
}

@Injectable()
class DevMotionToastService extends KbqToastService {
    private readonly counterparts = new Map<number, { stack: DevMotionToastService; id: number }>();

    pair(id: number, stack: DevMotionToastService, counterpartId: number): void {
        this.counterparts.set(id, { stack, id: counterpartId });
        stack.counterparts.set(counterpartId, { stack: this, id });
    }

    setCounterpartStackPaused(paused: boolean): void {
        this.setHovered(counterpartStackPauseId, paused);
    }

    override hide(id: number): void {
        const counterpart = this.counterparts.get(id);

        if (counterpart) {
            this.counterparts.delete(id);
            counterpart.stack.counterparts.delete(counterpart.id);
        }

        super.hide(id);
        counterpart?.stack.hide(counterpart.id);
    }
}

@Directive({
    selector: '[devMotionToastBefore]',
    providers: [
        DevMotionToastService,
        { provide: KbqToastService, useExisting: DevMotionToastService },
        kbqToastConfigurationProvider({
            position: KbqToastPosition.TOP_LEFT,
            duration: 0
        })
    ],
    exportAs: 'devMotionToastBefore'
})
class DevMotionToastBefore {
    readonly stack = inject(DevMotionToastService);
}

@Directive({
    selector: '[devMotionToastAfter]',
    providers: [
        DevMotionToastService,
        { provide: KbqToastService, useExisting: DevMotionToastService },
        kbqToastConfigurationProvider({ position: KbqToastPosition.TOP_RIGHT })
    ],
    exportAs: 'devMotionToastAfter'
})
class DevMotionToastAfter {
    readonly stack = inject(DevMotionToastService);
}

@Component({
    selector: 'dev-motion-app',
    imports: [
        KbqAccordionModule,
        KbqButtonModule,
        KbqClampedList,
        KbqClampedListTrigger,
        KbqClampedText,
        KbqCodeBlock,
        KbqContentPanelModule,
        KbqDatepickerModule,
        KbqDropdownModule,
        KbqFormFieldModule,
        KbqIconModule,
        KbqLink,
        KbqModalModule,
        KbqOverflowItemsModule,
        KbqPopoverModule,
        KbqProgressBarModule,
        KbqProgressSpinnerModule,
        KbqSelectModule,
        KbqSidepanelModule,
        KbqSkeleton,
        KbqTable,
        KbqTabsModule,
        KbqToolTipModule,
        KbqToastModule,
        DevThemeToggle,
        DevMotionCaptions,
        DevMotionContentPanelSize,
        DevMotionTooltipScope,
        DevMotionToastBefore,
        DevMotionToastAfter
    ],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    providers: [
        KbqSidepanelService,
        kbqCodeBlockHighlightJsConfigProvider({
            languages: { css: () => import('highlight.js/lib/languages/css') }
        })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { lang: 'ru' },
    hostDirectives: [KbqScrollbarViewport]
})
export class DevMotionApp {
    private readonly injector = inject(Injector);
    private readonly modal = inject(KbqModalService);
    private readonly sidepanel = inject(KbqSidepanelService);

    private readonly toastBefore = viewChild(DevMotionToastBefore);
    private readonly toastAfter = viewChild(DevMotionToastAfter);

    private nextToastPair = 0;

    protected readonly captions = devMotionCaptions;
    protected readonly clampedListItems = [
        'Собрать требования',
        'Согласовать сценарии',
        'Подготовить макеты',
        'Обновить компоненты',
        'Проверить сборку',
        'Подготовить демонстрацию',
        'Записать результаты',
        'Собрать замечания'
    ];
    protected readonly motionTokenFiles: KbqCodeBlockFile[] = [
        {
            language: 'css',
            content: `:root {
    --kbq-duration-minimal: 50ms;
    --kbq-duration-quick: 100ms;
    --kbq-duration-micro: 120ms;
    --kbq-duration-reveal: 150ms;
    --kbq-duration-transition: 200ms;
    --kbq-duration-compatibility: 1ms;

    --kbq-easing-standard: cubic-bezier(0.2, 0, 0.38, 0.9);
    --kbq-easing-enter: cubic-bezier(0, 0, 0.38, 0.9);
    --kbq-easing-exit: cubic-bezier(0.2, 0, 1, 0.9);
    --kbq-easing-linear: linear;

    --kbq-delay-overlay-exit: 100ms;
}`
        }
    ];
    protected readonly toggleOn = signal(false);
    protected readonly actionsOpen = signal(true);
    protected readonly versions = [
        { name: 'before', label: 'Было' },
        { name: 'after', label: 'Стало' }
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

    constructor() {
        effect(() => {
            const before = this.toastBefore()?.stack;

            this.toastAfter()?.stack.setCounterpartStackPaused(!!before && (before.hovered() || before.focused()));
        });
    }

    protected showToastPair(): void {
        const before = this.toastBefore()?.stack;
        const after = this.toastAfter()?.stack;

        if (!before || !after) return;

        const data: KbqToastData = {
            title: `Уведомление ${++this.nextToastPair}`,
            caption: 'Изменения сохранены',
            style: KbqToastStyle.Contrast
        };
        const { id: beforeId } = before.show({ ...data, iconClass: 'dev-motion-toast-before' });
        const { id: afterId } = after.show(data);

        before.pair(beforeId, after, afterId);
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
