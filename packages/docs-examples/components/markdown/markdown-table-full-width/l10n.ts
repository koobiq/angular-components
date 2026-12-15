import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        article: `<div class="kbq-markdown-table-full-width">

| Сервис | Статус |
| --- | --- |
| Каталог | Доступен |
| Хранилище | Доступно |

</div>`
    },
    default: {
        article: `<div class="kbq-markdown-table-full-width">

| Service | Status |
| --- | --- |
| Directory | Available |
| Storage | Available |

</div>`
    }
};
