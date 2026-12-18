import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the markdown-quote example. */
export interface ExampleTranslation {
    sizeLabel: string;
    quote: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        quote: `> Перед публикацией автор проверяет названия элементов интерфейса и уточняет примеры. Описание должно соответствовать тому, что читатель увидит в продукте.
>
> Во время проверки коллега выполняет действия по тексту без устных подсказок. Вопросы помогают найти места, где не хватает условий или ожидаемого результата.
>
> После проверки автор сохраняет исправления и передает статью редактору.`
    },
    default: {
        sizeLabel: 'Article size',
        quote: `> Before publishing, the author checks interface element names and refines the examples. The description should match what the reader will see in the product.
>
> During review, a colleague follows the text without spoken guidance. Questions help identify missing conditions or expected outcomes.
>
> After the review, the author saves the changes and sends the article to the editor.`
    }
};
