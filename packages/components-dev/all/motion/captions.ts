import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { KbqBadge } from '@koobiq/components/badge';

type MotionCaption = {
    title: string;
    animation?: { properties: string; duration: string; easing: string; durationToken?: string };
};

const animate = (
    title: string,
    properties: string,
    duration: string,
    easing: string,
    durationToken?: string
): MotionCaption => ({
    title,
    animation: { properties, duration, easing, durationToken }
});

const toggleTitle = 'Сдвиг ползунка вправо при включении и влево при выключении';
const tooltipTitle = 'Появление с увеличением';
const toastEnter = 'Появление со сдвигом влево';
const toastEnterBefore = 'Появление со сдвигом вправо';
const toastExit = 'Закрытие со сдвигом вправо и подъёмом остальных тостов';
const toastExitBefore = 'Закрытие со сдвигом влево и подъёмом остальных тостов';
const actionsPanelOffset = 'translateY(calc(100% + var(--kbq-size-l)))';
const actionsPanelProperties = 'translateY(3px), scaleY(0.97), opacity';
const actionsPanelEasing = 'cubic-bezier(0.4, 0, 0.2, 1)';
const overlayProperties = 'translateY(-3px), scale(0.96), opacity';
const overlayEnterDuration = '100ms';
const instantMenu = [{ title: 'Открытие меню' }, { title: 'Закрытие меню' }];
const instantPanel = [{ title: 'Открытие панели' }, { title: 'Закрытие панели' }];
const popoverProperties = 'translate(0px, -3px), scale(0.97), opacity';
const backdropEnter = 'Появление затемнения';
const backdropExit = 'Снятие затемнения';
const accordionRotation = 'Поворот стрелки при раскрытии и сворачивании';
const clampedExpand = 'Раскрытие вниз';
const clampedCollapse = 'Сворачивание вверх';
const clampedBefore = [
    animate(clampedExpand, 'block-size', '100ms', 'ease-in-out'),
    animate(clampedCollapse, 'block-size', '100ms', 'ease-in-out')
];
const clampedAfter = [
    animate(clampedExpand, 'block-size', '100ms', 'Normal', 's'),
    animate(clampedCollapse, 'block-size', '100ms', 'Normal', 's')
];
const tabsUnderline = 'Сдвиг подчёркивания влево или вправо и изменение его ширины';
const tabsHover = 'Изменение цвета подчёркивания при наведении';
const panelEnter = 'Появление со сдвигом влево от правого края';
const sidepanelStack = 'Сдвиг нижней панели влево и её уменьшение';
const sidepanelStackProperties = 'scale(0.95), translateX(-16px)';
const sidepanelExit = 'Закрытие верхней панели со сдвигом вправо';
const sidepanelBeforeEasing = 'cubic-bezier(0.455, 0.03, 0.515, 0.955)';
const contentNarrow = 'Сужение основной области';
const contentWiden = 'Восстановление ширины основной области';
const contentPanelExit = 'Закрытие панели со сдвигом вправо';

const fieldOverlayCaptions = [
    animate(
        'Появление со сдвигом вниз под полем или вверх над ним',
        overlayProperties,
        overlayEnterDuration,
        'Enter',
        's'
    ),
    animate('Закрытие со сдвигом вверх под полем или вниз над ним', overlayProperties, '50ms', 'Exit', 'xs')
];

export const devMotionCaptions = {
    toggle: {
        before: [animate(toggleTitle, 'translateX(12px)', '100ms', 'ease')],
        after: [animate(toggleTitle, 'translateX(12px)', '100ms', 'Normal', 's')]
    },
    tooltip: {
        before: [
            animate(tooltipTitle, 'scale(0), opacity', '200ms', 'cubic-bezier(0, 0, 0.2, 1)'),
            { title: 'Скрытие' }
        ],
        after: [animate(tooltipTitle, 'scale(0.95), opacity', '150ms', 'Enter', 'l'), { title: 'Скрытие' }]
    },
    toast: {
        before: [
            animate(toastEnterBefore, 'translateX(-100%), opacity', '150ms', 'ease-out'),
            animate(toastExitBefore, 'translateX(-50%), opacity, height', '300ms', 'ease-in')
        ],
        after: [
            animate(toastEnter, 'translateX(120%), opacity', '150ms', 'Enter', 'l'),
            animate(toastExit, 'translateX(120%), opacity, height', '150ms', 'Exit', 'l')
        ]
    },
    actionsPanel: {
        before: [
            animate('Сдвиг вверх', actionsPanelOffset, '125ms', actionsPanelEasing),
            animate('Сдвиг вниз', actionsPanelOffset, '150ms', actionsPanelEasing)
        ],
        after: [
            animate('Появление со сдвигом вверх и увеличением', actionsPanelProperties, '150ms', 'Enter', 'l'),
            animate('Закрытие со сдвигом вниз и уменьшением', actionsPanelProperties, '100ms', 'Exit', 's')
        ]
    },
    dropdown: {
        before: [...instantMenu, { title: 'Открытие подменю' }],
        after: [
            animate(
                'Появление со сдвигом вниз под кнопкой или вверх над ней',
                overlayProperties,
                overlayEnterDuration,
                'Enter',
                's'
            ),
            animate('Закрытие со сдвигом вверх под кнопкой или вниз над ней', overlayProperties, '50ms', 'Exit', 'xs'),
            { title: 'Открытие подменю' }
        ]
    },
    select: {
        before: instantPanel,
        after: fieldOverlayCaptions
    },
    datepicker: {
        before: [
            animate(
                'Появление содержимого календаря',
                'opacity',
                '120ms, задержка 100ms',
                'cubic-bezier(0.55, 0, 0.55, 0.2)'
            ),
            animate('Затухание календаря', 'opacity', '100ms', 'linear')
        ],
        after: fieldOverlayCaptions
    },
    popover: {
        before: [
            animate('Появление с увеличением высоты', 'scale(1, 0.8), opacity', '120ms', 'cubic-bezier(0, 0, 0.2, 1)'),
            { title: 'Закрытие' }
        ],
        after: [
            animate('Появление со сдвигом вниз под кнопкой', popoverProperties, '150ms', 'Enter', 'l'),
            animate('Закрытие со сдвигом вверх под кнопкой', popoverProperties, '150ms', 'Exit', 'l')
        ]
    },
    modal: {
        before: [
            animate(
                'Появление окна со сдвигом вниз',
                'translate(0, -25%), opacity',
                '300ms',
                'cubic-bezier(0.075, 0.82, 0.165, 1)'
            ),
            animate(
                'Закрытие окна со сдвигом вверх',
                'translate(0, -30%), opacity',
                '300ms',
                'cubic-bezier(0.785, 0.135, 0.15, 0.86)'
            ),
            animate(backdropEnter, 'opacity', '300ms', 'ease-out'),
            animate(backdropExit, 'opacity', '300ms', 'ease-out')
        ],
        after: [
            animate('Появление окна со сдвигом вверх', 'translateY(8px), opacity', '200ms', 'Enter', 'xl'),
            animate('Закрытие окна со сдвигом вниз', 'translateY(8px), opacity', '100ms', 'Exit', 's'),
            animate(backdropEnter, 'opacity', '100ms', 'linear', 's'),
            animate(backdropExit, 'opacity', '100ms', 'linear', 's')
        ]
    },
    accordion: {
        before: [
            animate(accordionRotation, 'rotate(90deg)', '300ms', 'ease-out'),
            animate('Раскрытие секции', 'height', '300ms', 'ease-out'),
            { title: 'Появление содержимого' },
            animate('Сворачивание секции', 'height', '300ms', 'ease-out'),
            { title: 'Исчезновение содержимого' }
        ],
        after: [
            animate(accordionRotation, 'rotate(90deg)', '100ms', 'Normal', 's'),
            animate('Раскрытие секции', 'height', '150ms', 'Enter', 'l'),
            animate('Появление содержимого', 'opacity', '150ms', 'Enter', 'l'),
            animate('Сворачивание секции', 'height', '100ms', 'Exit', 's'),
            animate('Исчезновение содержимого', 'opacity', '100ms', 'Exit', 's')
        ]
    },
    clamped: {
        before: clampedBefore,
        after: clampedAfter
    },
    clampedList: {
        before: clampedBefore,
        after: [...clampedAfter, animate('Затухание скрываемых строк', 'opacity', '50ms', 'Exit', 'xs')]
    },
    tabs: {
        before: [
            animate(tabsUnderline, 'left, width', '200ms', 'ease-in-out'),
            animate(tabsHover, 'background', '200ms', 'ease-in-out')
        ],
        after: [
            animate(tabsUnderline, 'left, width', '200ms', 'Normal', 'xl'),
            animate(tabsHover, 'background', '100ms', 'Normal', 's')
        ]
    },
    sidepanel: {
        before: [
            animate(panelEnter, 'translateX(100%), opacity', '300ms', sidepanelBeforeEasing),
            animate(sidepanelStack, sidepanelStackProperties, '300ms', sidepanelBeforeEasing),
            animate(sidepanelExit, 'translateX(100%)', '300ms', sidepanelBeforeEasing),
            animate(backdropEnter, 'opacity', '300ms', 'cubic-bezier(0.25, 0.8, 0.25, 1)'),
            animate(backdropExit, 'opacity', '300ms', 'cubic-bezier(0.25, 0.8, 0.25, 1)')
        ],
        after: [
            animate(panelEnter, 'translateX(100%), opacity', '200ms', 'Enter', 'xl'),
            animate(sidepanelStack, sidepanelStackProperties, '200ms', 'Enter', 'xl'),
            animate(sidepanelExit, 'translateX(100%)', '200ms', 'Exit', 'xl'),
            animate(backdropEnter, 'opacity', '200ms', 'Normal', 'xl'),
            animate(backdropExit, 'opacity', '200ms', 'Normal', 'xl')
        ]
    },
    contentPanel: {
        before: [
            animate(panelEnter, 'translateX(100%)', '150ms', 'cubic-bezier(0, 0, 0.2, 1)'),
            animate(contentPanelExit, 'translateX(100%)', '125ms', 'cubic-bezier(0.4, 0, 1, 1)'),
            animate(contentNarrow, 'margin-right', '125ms', 'cubic-bezier(0, 0, 0.2, 1)'),
            animate(contentWiden, 'margin-right', '150ms', 'cubic-bezier(0.4, 0, 1, 1)')
        ],
        after: [
            animate(panelEnter, 'translateX(100%), opacity', '200ms', 'Enter', 'xl'),
            animate(contentPanelExit, 'translateX(100%), opacity', '200ms', 'Exit', 'xl'),
            animate(contentNarrow, 'margin-right', '200ms', 'Enter', 'xl'),
            animate(contentWiden, 'margin-right', '200ms', 'Exit', 'xl')
        ]
    }
} satisfies Record<string, Record<'before' | 'after', readonly MotionCaption[]>>;

@Component({
    selector: 'dev-motion-captions',
    imports: [KbqBadge],
    template: `
        <dl class="dev-motion-caption">
            @for (caption of captions(); track caption.title) {
                <dt>{{ caption.title }}</dt>
                <dd>
                    @if (caption.animation; as animation) {
                        <div>
                            <span>{{ animation.properties }}</span>
                        </div>
                        <div class="dev-motion-caption__duration">
                            <span>{{ animation.duration }}</span>
                            @if (animation.durationToken; as token) {
                                <kbq-badge compact [attr.title]="'--kbq-duration-' + token">
                                    <span class="kbq-caps-compact">{{ token }}</span>
                                </kbq-badge>
                            }
                        </div>
                        <div>
                            <span [attr.title]="easingTokens[animation.easing]">{{ animation.easing }}</span>
                        </div>
                    } @else {
                        Без анимации
                    }
                </dd>
            }
        </dl>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevMotionCaptions {
    readonly captions = input.required<readonly MotionCaption[]>();

    protected readonly easingTokens: Partial<Record<string, string>> = {
        Normal: '--kbq-easing-normal',
        Enter: '--kbq-easing-enter',
        Exit: '--kbq-easing-exit'
    };
}
