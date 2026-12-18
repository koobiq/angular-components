import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        article:
            'Перед публикацией автор проверяет **названия элементов интерфейса** и уточняет примеры. Дополнительные пояснения можно выделить *курсивом*, чтобы отделить их от основной мысли абзаца. Условия, от которых зависит результат действия, требуют особого внимания: ***изменения вступят в силу после перезапуска приложения***. Остальной текст сохраняет обычное начертание и связывает выделенные фрагменты в последовательное объяснение.'
    },
    default: {
        sizeLabel: 'Article size',
        article:
            'Before publishing, the author checks **interface element names** and refines the examples. Additional explanations can use *italics* to distinguish them from the main point of the paragraph. Conditions that affect the outcome deserve particular attention: ***changes take effect after restarting the application***. The remaining text uses regular type and connects the emphasized passages into a coherent explanation.'
    }
};
