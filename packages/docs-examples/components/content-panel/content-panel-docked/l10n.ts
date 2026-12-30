import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    toggle: string;
    title: string;
    description: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        toggle: 'Переключить',
        title: 'Контент-панель',
        description:
            'Панель прилегает к правому и нижнему краям контейнера. Потяните за левый край панели, чтобы изменить её ширину. Дважды нажмите на него, чтобы вернуть исходную ширину.'
    },
    default: {
        toggle: 'Toggle',
        title: 'Content panel',
        description:
            'The panel sits flush against the right and bottom edges of the container. Drag the left edge of the panel to resize it. Double-click the edge to restore the original width.'
    }
};
