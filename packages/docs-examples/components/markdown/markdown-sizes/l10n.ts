import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    articleLabel: string;
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        articleLabel: 'Статья о подготовке выпуска',
        article: `# Подготовка выпуска

В четверг выйдет новая версия редактора. К этому дню команда готовит короткую заметку о том, что изменится для авторов.

## Что войдет в заметку

В этом выпуске главное изменение — поиск черновиков по имени автора. Раньше для этого приходилось открывать фильтры. Теперь достаточно ввести имя в строку поиска.

К заметке редактор добавит снимок экрана. На нем будет видно, где искать черновики и как выглядит список результатов.

## Проверка перед публикацией

Коллега, который еще не пользовался новым поиском, пробует найти черновик по описанию. Если какой-то шаг вызывает вопросы, редактор уточняет текст.

### Проверка на телефоне

Редактор открывает заметку на телефоне и проверяет, легко ли прочитать подписи на снимке экрана. Если текст слишком мелкий, он оставляет в кадре только строку поиска и первые несколько результатов.

## После выпуска

Когда обновление станет доступно всем авторам, заметка появится в разделе новостей. В конце недели редактор соберет вопросы читателей и дополнит справку о поиске.`
    },
    default: {
        sizeLabel: 'Article size',
        articleLabel: 'Article about preparing a release',
        article: `# Preparing a release

A new version of the editor comes out on Thursday. The team is preparing a short note about what will change for authors.

## What the note covers

The main change in this release is the ability to find drafts by author. Previously, writers had to open the filters. Now they can type a name directly into the search box.

The editor will include a screenshot showing where to search for drafts and what the results look like.

## Review before publication

A colleague who has never used the new search tries to find a draft by following the instructions. If any step is unclear, the editor revises it.

### Reading on a phone

The editor opens the note on a phone to check whether the labels in the screenshot are easy to read. If the text is too small, the editor crops the image to show just the search box and the first few results.

## After the release

Once all authors have access to the update, the note will appear in the news section. At the end of the week, the editor will collect questions from readers and update the search guide.`
    }
};
