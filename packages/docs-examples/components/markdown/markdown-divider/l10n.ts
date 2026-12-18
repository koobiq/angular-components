import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        article: `В первой части статьи описаны новые возможности и изменения в работе продукта. Для каждого изменения приведены задача, которую оно решает, и пример использования. Описание показывает, как изменились привычные действия: поиск записей, работа с черновиками и совместная проверка материалов. Эти сведения помогают оценить пользу обновления и определить, какие возможности пригодятся в повседневной работе.

---

Во второй части собраны исправления, известные ограничения и рекомендации по обновлению. Для исправлений указаны условия, при которых возникала ошибка, и результат после установки новой версии. Ограничения сопровождаются описанием затронутых сценариев и временных способов решения. Рекомендации объясняют, какие параметры нужно проверить заранее, как сохранить рабочие данные и по каким признакам определить, что обновление завершилось успешно.`
    },
    default: {
        sizeLabel: 'Article size',
        article: `The first part of the article describes new features and changes to the product. Each change includes the problem it addresses and an example of its use. The description shows how familiar tasks have changed: finding records, working with drafts, and reviewing content together. These details help readers assess the benefits of the update and decide which features will be useful in their daily work.

---

The second part covers fixes, known limitations, and upgrade recommendations. Each fix describes the conditions that caused the error and the result after installing the new version. Known limitations include the affected scenarios and temporary workarounds. The recommendations explain which settings to check beforehand, how to preserve working data, and how to confirm that the update completed successfully.`
    }
};
