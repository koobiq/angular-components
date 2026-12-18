import type { Translations } from '@koobiq/docs-examples/i18n';

/** Markdown source of the examples, keyed by example. */
export interface ExampleTranslation {
    sizeLabel: string;
    image: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        image: `![Стеклянные пластины и красные квадраты](https://koobiq.io/assets/images/markdown/markdown-image.png)
*Стеклянные пластины расположены в несколько слоев. Сквозь матовое стекло видны красные квадраты, а на гранях отражаются соседние пластины. С каждым слоем стекла контуры квадратов становятся мягче.*`
    },
    default: {
        sizeLabel: 'Article size',
        image: `![Glass panels and red squares](https://koobiq.io/assets/images/markdown/markdown-image.png)
*Glass panels overlap in several layers. Red squares show through the frosted glass, while the clear edges reflect the surrounding panels. Each layer of glass softens the outlines of the red squares beneath it.*`
    }
};
