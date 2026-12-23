import type { Translations } from '@koobiq/docs-examples/i18n';

/** Markdown source of the examples, keyed by example. */
export interface ExampleTranslation {
    sizeLabel: string;
    list: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        list: `### Нумерованный список

1. Первый пункт
2. Второй пункт
   1. Первый подпункт
      1. Первый пункт третьего уровня
      2. Второй пункт третьего уровня
   2. Второй подпункт
3. Третий пункт
4. Четвертый пункт

### Маркированный список

- Первый пункт
- Второй пункт
  - Первый подпункт
    - Первый пункт третьего уровня
    - Второй пункт третьего уровня
  - Второй подпункт
- Третий пункт
- Четвертый пункт

### Список задач

- [x] Первый пункт
- [ ] Второй пункт
  - [x] Первый подпункт
  - [ ] Второй подпункт
- [ ] Третий пункт`
    },
    default: {
        sizeLabel: 'Article size',
        list: `### Ordered List

1. First item
2. Second item
   1. First subitem
      1. First item on the third level
      2. Second item on the third level
   2. Second subitem
3. Third item
4. Fourth item

### Unordered List

- First item
- Second item
  - First subitem
    - First item on the third level
    - Second item on the third level
  - Second subitem
- Third item
- Fourth item

### Task List

- [x] First item
- [ ] Second item
  - [x] First subitem
  - [ ] Second subitem
- [ ] Third item`
    }
};
