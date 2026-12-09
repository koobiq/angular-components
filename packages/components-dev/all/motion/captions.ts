import { ChangeDetectionStrategy, Component, input } from '@angular/core';

type MotionCaption = {
    title: string;
    animation?: { properties: string; duration: string; easing: string };
};

const animate = (title: string, properties: string, duration: string, easing: string): MotionCaption => ({
    title,
    animation: { properties, duration, easing }
});

const toggleTitle = 'Сдвиг ползунка вправо при включении и влево при выключении';
const tooltipTitle = 'Появление с увеличением';
const toastEnter = 'Появление со сдвигом влево';
const toastExit = 'Закрытие со сдвигом вправо и подъёмом остальных тостов';
const actionsPanelOffset = 'translateY(calc(100% + var(--kbq-size-l)))';
const actionsPanelProperties = 'translateY(3px), scaleY(0.97), opacity';
const actionsPanelEasing = 'cubic-bezier(0.4, 0, 0.2, 1)';
const overlayProperties = 'translateY(-3px), scale(0.96), opacity';
const overlayEnterDuration = '100ms (quick) для transform, 120ms (micro) для opacity';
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
    animate(clampedExpand, 'block-size', '100ms (quick)', 'Standard'),
    animate(clampedCollapse, 'block-size', '100ms (quick)', 'Standard')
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
    animate('Появление со сдвигом вниз под полем или вверх над ним', overlayProperties, overlayEnterDuration, 'Enter'),
    animate('Закрытие со сдвигом вверх под полем или вниз над ним', overlayProperties, '50ms (minimal)', 'Exit')
];

export const devMotionCaptions = {
    toggle: {
        before: [animate(toggleTitle, 'translateX(12px)', '100ms', 'ease')],
        after: [animate(toggleTitle, 'translateX(12px)', '100ms (quick)', 'Standard')]
    },
    tooltip: {
        before: [
            animate(tooltipTitle, 'scale(0), opacity', '200ms', 'cubic-bezier(0, 0, 0.2, 1)'),
            { title: 'Скрытие' }
        ],
        after: [animate(tooltipTitle, 'scale(0.95), opacity', '150ms (reveal)', 'Enter'), { title: 'Скрытие' }]
    },
    toast: {
        before: [
            animate(toastEnter, 'translateX(100%), opacity', '150ms', 'ease-out'),
            animate(toastExit, 'translateX(50%), opacity, height', '300ms', 'ease-in')
        ],
        after: [
            animate(toastEnter, 'translateX(120%), opacity', '150ms (reveal)', 'Enter'),
            animate(toastExit, 'translateX(120%), opacity, height', '150ms (reveal)', 'Exit')
        ]
    },
    actionsPanel: {
        before: [
            animate('Сдвиг вверх', actionsPanelOffset, '125ms', actionsPanelEasing),
            animate('Сдвиг вниз', actionsPanelOffset, '150ms', actionsPanelEasing)
        ],
        after: [
            animate('Появление со сдвигом вверх и увеличением', actionsPanelProperties, '150ms (reveal)', 'Enter'),
            animate('Закрытие со сдвигом вниз и уменьшением', actionsPanelProperties, '100ms (quick)', 'Exit')
        ]
    },
    dropdown: {
        before: instantMenu,
        after: [
            animate(
                'Появление со сдвигом вниз под кнопкой или вверх над ней',
                overlayProperties,
                overlayEnterDuration,
                'Enter'
            ),
            animate(
                'Закрытие со сдвигом вверх под кнопкой или вниз над ней',
                overlayProperties,
                '50ms (minimal)',
                'Exit'
            )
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
            animate('Появление со сдвигом вниз под кнопкой', popoverProperties, '150ms (reveal)', 'Enter'),
            animate('Закрытие со сдвигом вверх под кнопкой', popoverProperties, '150ms (reveal)', 'Exit')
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
            animate('Появление окна со сдвигом вверх', 'translateY(8px), opacity', '100ms (quick)', 'Enter'),
            animate('Закрытие окна со сдвигом вниз', 'translateY(8px), opacity', '100ms (quick)', 'Exit'),
            animate(backdropEnter, 'opacity', '100ms (quick)', 'linear'),
            animate(backdropExit, 'opacity', '100ms (quick)', 'linear')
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
            animate(accordionRotation, 'rotate(90deg)', '120ms (micro)', 'Standard'),
            animate('Раскрытие секции', 'height', '200ms (transition)', 'Enter'),
            animate('Появление содержимого', 'opacity', '200ms (transition)', 'Enter'),
            animate('Сворачивание секции', 'height', '200ms (transition)', 'Exit'),
            animate('Исчезновение содержимого', 'opacity', '200ms (transition)', 'Exit')
        ]
    },
    clamped: {
        before: clampedBefore,
        after: clampedAfter
    },
    clampedList: {
        before: clampedBefore,
        after: [...clampedAfter, animate('Затухание скрываемых строк', 'opacity', '50ms (minimal)', 'Exit')]
    },
    tabs: {
        before: [
            animate(tabsUnderline, 'left, width', '200ms', 'ease-in-out'),
            animate(tabsHover, 'background', '200ms', 'ease-in-out')
        ],
        after: [
            animate(tabsUnderline, 'left, width', '200ms (transition)', 'Standard'),
            animate(tabsHover, 'background', '120ms (micro)', 'Standard')
        ]
    },
    sidepanel: {
        before: [
            animate(panelEnter, 'translateX(100%), opacity', '300ms', sidepanelBeforeEasing),
            animate(sidepanelStack, sidepanelStackProperties, '300ms', sidepanelBeforeEasing),
            animate(sidepanelExit, 'translateX(100%)', '300ms', sidepanelBeforeEasing)
        ],
        after: [
            animate(panelEnter, 'translateX(100%), opacity', '200ms (transition)', 'Enter'),
            animate(sidepanelStack, sidepanelStackProperties, '200ms (transition)', 'Enter'),
            animate(sidepanelExit, 'translateX(100%)', '200ms (transition)', 'Exit')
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
            animate(panelEnter, 'translateX(100%), opacity', '200ms (transition)', 'Enter'),
            animate(contentPanelExit, 'translateX(100%), opacity', '200ms (transition)', 'Exit'),
            animate(contentNarrow, 'margin-right', '200ms (transition)', 'Enter'),
            animate(contentWiden, 'margin-right', '200ms (transition)', 'Exit')
        ]
    }
} satisfies Record<string, Record<'before' | 'after', readonly MotionCaption[]>>;

@Component({
    selector: 'dev-motion-captions',
    template: `
        <dl class="dev-motion-caption">
            @for (caption of captions(); track caption.title) {
                <dt>{{ caption.title }}</dt>
                <dd>
                    @if (caption.animation; as animation) {
                        <div>
                            <code>{{ animation.properties }}</code>
                        </div>
                        <div>
                            <code>{{ animation.duration }}</code>
                        </div>
                        <div>
                            <code [attr.title]="easingTokens[animation.easing]">{{ animation.easing }}</code>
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
        Standard: '--kbq-easing-standard',
        Enter: '--kbq-easing-enter',
        Exit: '--kbq-easing-exit'
    };
}
