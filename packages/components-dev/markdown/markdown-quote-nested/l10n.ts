import type { Translations } from '@koobiq/docs-examples/i18n';

export interface DevQuoteTranslation {
    sizeLabel: string;
    quote: string;
}

export const DEV_QUOTE_TRANSLATIONS: Translations<DevQuoteTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        quote: `> Редактор попросил автора уточнить последний шаг инструкции. К письму он приложил комментарий коллеги.
>
> > Я сохранил черновик. Где его найти?
>
> Автор указал, что после сохранения черновик появляется в списке записей.`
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
