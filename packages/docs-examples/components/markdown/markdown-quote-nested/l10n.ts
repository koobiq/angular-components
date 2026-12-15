import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    quote: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        quote: `> Редактор передал замечания к статье и попросил автора уточнить последовательность действий. Во время проверки коллега прошёл все шаги инструкции, но не смог понять, завершилось ли сохранение и где искать подготовленный черновик. Чтобы сохранить контекст обсуждения, редактор добавил его комментарий:
>
> > В примере не хватает результата последнего действия. После сохранения черновик должен появиться в списке записей.
>
> Автор дополнил описание ожидаемым результатом, указал название нужного раздела и объяснил, как найти сохранённую запись. Затем он повторил проверку перед публикацией: открыл новый черновик, выполнил действия по инструкции и убедился, что результат можно проверить без дополнительных подсказок. Исправленную статью он снова передал редактору.`
    },
    default: {
        sizeLabel: 'Article size',
        quote: `> The editor shared feedback on the article and asked the author to clarify the sequence of actions. During the review, a colleague followed every step but could not tell whether saving had finished or where to find the draft. To preserve the context of the discussion, the editor included the reviewer’s comment:
>
> > The example is missing the outcome of the last action. After saving, the draft should appear in the record list.
>
> The author added the expected outcome, named the relevant section, and explained how to find the saved record. Before publishing, the author repeated the review: opened a new draft, followed the instructions, and checked that the result could be verified without additional guidance. The revised article was then sent back to the editor.`
    }
};
