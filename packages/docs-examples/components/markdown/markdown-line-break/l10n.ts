import type { Translations } from '@koobiq/docs-examples/i18n';

/** Markdown source of the examples, keyed by example. */
export interface ExampleTranslation {
    sizeLabel: string;
    lineBreak: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        lineBreak: `Первая строка  
Вторая строка

- Первый пункт\\
  Продолжение первого пункта
- Второй пункт`
    },
    default: {
        sizeLabel: 'Article size',
        lineBreak: `First line  
Second line

- First item\\
  Continuation of the first item
- Second item`
    }
};
