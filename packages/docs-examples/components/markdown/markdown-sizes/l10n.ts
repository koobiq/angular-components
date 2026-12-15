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

Обновление содержит изменения, которые помогают выполнять повседневные задачи.

## Проверка изменений

Откройте [предпросмотр](#preview), проверьте **названия элементов** и сохраните черновик клавишей <kbd class="kbq-markdown__hot-key-button">Enter</kbd>.

> Перед публикацией попросите коллегу повторить шаги по инструкции.

### Состав выпуска

- Новые возможности.
- Исправления ошибок.

Используйте файл \`release.md\`:

~~~json
{ "version": "21.3", "draft": true }
~~~

| Раздел | Записей |
| --- | ---: |
| Новое | 3 |
| Исправления | 5 |

![Знак Koobiq](https://koobiq.io/assets/example-icon.svg)
*Иллюстрация к заметке о выпуске.*

## С чего начать

В четверг редакция выпускает обновление. В списке задач — двенадцать изменений, а у читателя есть минута, чтобы понять, стоит ли открывать новую версию. Хорошая заметка помогает ему принять это решение: объясняет пользу, показывает результат и подсказывает следующий шаг.

Сначала определите, кому адресован выпуск. Администратору важно знать о совместимости и порядке обновления. Аналитику — о новых способах поиска и обработки данных. Редактору — о том, какие повседневные операции стали быстрее. Одна заметка может быть полезна всем, если разделы имеют понятные заголовки.

### Начните с действия

Откройте предыдущую версию и попробуйте сделать то, что теперь стало проще. Запишите разницу одной фразой. Вместо «оптимизировали поиск» уточните, что теперь в разделе **Мои черновики** можно найти запись по имени автора. Введите имя и нажмите <kbd class="kbq-markdown__hot-key-button">Enter</kbd>, чтобы открыть первую найденную запись.

> Если изменение трудно объяснить без номера задачи, попросите коллегу показать его на экране.
>
> Наблюдайте за действиями: они помогут выбрать точные глаголы и убрать лишние подробности.

Сохраните черновик сочетанием <kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd> и приложите снимок результата. Он пригодится редактору, который впервые увидит новую функцию на проверке.

## Соберите материал

Не переносите названия задач в заметку без проверки. Задача описывает работу команды, а читателю нужен результат. Для каждого изменения соберите небольшой набор фактов:

1. Кто столкнется с изменением.
2. В какой ситуации оно пригодится.
3. Что пользователь делал раньше.
4. Что он сможет сделать после обновления.
5. Нужна ли предварительная настройка.

Если в ответах есть неопределенность, вернитесь к автору задачи. Лучше уточнить условие один раз, чем выпустить обещание, которое выполняется только для части пользователей.

### Отделите главное от подробностей

Разместите самое заметное изменение в начале. Остальные сгруппируйте по работе пользователя, например «Поиск записей», «Совместная работа» и «Администрирование». Внутри группы сначала опишите новую возможность, затем исправления, которые помогают ей работать надежнее.

- **Новая возможность** меняет доступный пользователю сценарий.
- **Улучшение** упрощает знакомое действие.
- **Исправление** устраняет воспроизводимую ошибку.
- **Ограничение** сообщает об условии, которое нужно учитывать.

## Напишите первый вариант

Хорошее описание отвечает на три вопроса: что изменилось, зачем это нужно и как попробовать. Обычно для этого хватает одного короткого абзаца. Если требуется инструкция, начните с результата и вынесите последовательность действий в отдельный список.

~~~text
Теперь черновики можно искать по имени автора.
Это помогает найти запись, если вы не помните ее название.
Откройте «Мои черновики» и введите имя в строку поиска.
~~~

Не заменяйте конкретное действие словами «улучшили взаимодействие» или «повысили удобство». Если важна скорость, укажите, какая операция стала быстрее и при каких условиях проводилось сравнение.

### Проверьте числа

Проценты, сроки и ограничения должны иметь источник. Запишите исходное значение, новое значение и способ измерения. Для примера с поиском сравните одинаковый набор данных, одинаковый запрос и одинаковые права доступа.

| Проверка | До обновления | После обновления |
| --- | --- | --- |
| Поиск по названию | Доступен | Доступен |
| Поиск по автору | Через фильтр | В строке поиска |
| Сохранение запроса | Вручную | В последних запросах |
| Переход к результату | Из общего списка | Сразу из подсказки |

## Подготовьте примеры

Пример должен воспроизводить обычную рабочую ситуацию. Выберите нейтральные имена, понятные названия файлов и небольшой набор записей. Удалите персональные данные, внутренние адреса и значения, которые не относятся к изменению.

Для технического раздела достаточно короткой конфигурации с теми параметрами, которые читатель действительно меняет. Не копируйте весь файл настроек: рядом с важной строкой будет труднее заметить отличие.

~~~json
{
    "search": {
        "fields": ["title", "author"],
        "rememberRecentQueries": true,
        "maxSuggestions": 10
    },
    "drafts": {
        "autosave": true,
        "autosaveInterval": 30
    }
}
~~~

### Добавьте иллюстрацию

Снимок экрана дополняет объяснение, если на нем виден результат действия. Обрежьте пустое пространство, сохраните контекст и проверьте, что подписи можно прочитать в области статьи. Если результат понятен из одного абзаца, отдельная иллюстрация может не понадобиться.

![Знак Koobiq](https://koobiq.io/assets/example-icon.svg)
*Подпись связывает иллюстрацию с действием, которое описано в тексте.*

## Уточните технические условия

Некоторые изменения зависят от версии сервера, разрешений или включенного модуля. Сообщите об этом до инструкции, чтобы читатель мог сразу понять, доступна ли ему новая возможность.

### Совместимость

Укажите поддерживаемые версии и порядок обновления связанных компонентов. Если клиент и сервер обновляются отдельно, поясните, с какой стороны нужно начать и какие действия доступны между этапами.

#### Обновление существующего подключения

Проверьте настройки на копии рабочего подключения. Сохраните текущую конфигурацию, примените новые параметры и выполните один полный цикл синхронизации.

##### Проверка разрешений

Учетной записи нужны права на чтение каталога и просмотр журнала. Если прав недостаточно, администратор должен выдать их до начала обновления.

###### Режим только для чтения

В этом режиме можно проверить доступность записей и состав полей. Изменения в исходном каталоге не сохраняются.

## Проверьте нештатные ситуации

Описание новой функции полезно дополнить условиями, при которых действие не завершится. Важно объяснить, что произойдет с уже введенными данными и как продолжить работу после восстановления подключения.

- Если сеть недоступна, черновик остается в текущем окне.
- Если права изменились, сохраните копию текста и обратитесь к администратору.
- Если запись удалена другим участником, обновите список и выберите другую запись.
- Если обновление занимает больше обычного, проверьте журнал перед повторным запуском.

> Повторный запуск должен быть осознанным действием. Сначала убедитесь, что предыдущая операция завершена.

## Организуйте проверку

Передайте заметку коллеге, который не участвовал в разработке. Попросите его выполнить действия по тексту без устных подсказок. Любой вопрос во время проверки показывает место, где не хватает условия, названия элемента или ожидаемого результата.

1. Откройте статью в продукте.
2. Проверьте начало и конец каждого раздела.
3. Перейдите по ссылкам и сверяйте названия элементов.
4. Выполните команды на тестовых данных.
5. Повторите проверку в узкой панели.
6. Просмотрите статью в светлой и темной темах.

### Редакторская проверка

Прочитайте текст вслух. Разделите предложения, в которых приходится удерживать сразу несколько условий. Проверьте, можно ли заменить абстрактное существительное действием: «выполнить сохранение» обычно означает «сохранить».

### Проверка интерфейса

Убедитесь, что длинная ссылка переносится, таблица прокручивается до последнего столбца, а блок кода позволяет прочитать последнюю строку. Подпись к изображению должна оставаться рядом с ним, а заголовок — рядом с первым абзацем раздела.

## Подготовьте публикацию

Запишите дату выпуска, ответственного редактора и адрес опубликованной статьи. Если обновление выходит поэтапно, укажите, когда возможность станет доступна всем. Читателю не придется угадывать, почему описанная функция еще не появилась в его продукте.

~~~yaml
release:
  version: "21.3"
  status: ready
  checks:
    content: approved
    examples: verified
    links: checked
    localization: reviewed
~~~

### Последний просмотр

Перед публикацией откройте итоговый вариант заново. Так легче заметить забытый комментарий, устаревший снимок экрана или заголовок, который остался от предыдущей редакции. Проверьте, что начало статьи кратко объясняет пользу обновления, а подробности легко найти по заголовкам.

---

## После выпуска

Сохраните вопросы читателей вместе с опубликованной версией. Если один вопрос повторяется, дополните соответствующий раздел: добавьте условие, пример или ожидаемый результат. Небольшое уточнение в нужном месте полезнее отдельного длинного пояснения.

При следующем выпуске вернитесь к этой записи. Проверьте, какие примеры помогли людям, какие формулировки пришлось уточнять и какие сведения можно подготовить раньше. Постепенно этот процесс станет обычной частью подготовки обновления.`
    },
    default: {
        sizeLabel: 'Article size',
        articleLabel: 'Article about preparing a release',
        article: `# Preparing a release

The update includes changes that help with everyday tasks.

## Reviewing changes

Open the [preview](#preview), check **element names**, and save the draft with <kbd class="kbq-markdown__hot-key-button">Enter</kbd>.

> Ask a colleague to follow the instructions before publishing.

### Release contents

- New features.
- Bug fixes.

Use the \`release.md\` file:

~~~json
{ "version": "21.3", "draft": true }
~~~

| Section | Entries |
| --- | ---: |
| New | 3 |
| Fixes | 5 |

![Koobiq mark](https://koobiq.io/assets/example-icon.svg)
*Illustration for the release notes.*

## Where to start

The editorial team publishes an update on Thursday. There are twelve changes in the task list, and readers have a minute to decide whether to open the new version. Good release notes help them decide by explaining the benefit, showing the result, and suggesting a next step.

First, identify the audience. Administrators need compatibility information and an upgrade sequence. Analysts need new ways to find and process records. Editors need to know which everyday operations became faster. One article can serve all of them when its sections have clear headings.

### Start with an action

Open the previous version and try the task that has become easier. Describe the difference in one sentence. Instead of saying that search was optimized, explain that **My drafts** now finds records by their author's name. Enter a name and press <kbd class="kbq-markdown__hot-key-button">Enter</kbd> to open the first result.

> If a change is difficult to explain without a task number, ask a colleague to demonstrate it on screen.
>
> Watch the actions: they will help you choose precise verbs and remove unnecessary details.

Save the draft with <kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd> and attach a screenshot of the result. It will help an editor who encounters the new feature for the first time during review.

## Collect the material

Review task titles before putting them in release notes. Tasks describe the team's work; readers need the outcome. Collect a small set of facts for each change:

1. Who will encounter the change.
2. When it will be useful.
3. What people did before the update.
4. What they can do after the update.
5. Whether any setup is required.

If an answer is uncertain, ask the task's author. Clarifying a condition once is better than publishing a promise that only applies to some users.

### Separate the essentials from the details

Put the most noticeable change first. Group the rest by the reader's work, such as finding records, collaborating, or administration. Within each group, describe a new capability before the fixes that help it work reliably.

- A **new capability** changes what people can do.
- An **improvement** simplifies a familiar action.
- A **fix** removes a reproducible error.
- A **limitation** explains a condition people should consider.

## Write the first draft

A useful description answers three questions: what changed, why it matters, and how to try it. A short paragraph is often enough. If instructions are needed, start with the result and put the steps in a separate list.

~~~text
You can now find drafts by their author's name.
This helps when you do not remember a record's title.
Open My drafts and enter a name in the search field.
~~~

Replace vague claims about convenience with a specific action. If speed matters, name the operation that became faster and the conditions used for the comparison.

### Verify the numbers

Percentages, time estimates, and limits need a source. Record the original value, the new value, and the measurement method. For the search example, compare the same records, query, and access permissions.

| Check | Before the update | After the update |
| --- | --- | --- |
| Find by title | Available | Available |
| Find by author | Through a filter | In the search field |
| Save a query | Manually | In recent queries |
| Open a result | From the full list | From a suggestion |

## Prepare examples

An example should represent an ordinary working situation. Choose neutral names, clear filenames, and a small set of records. Remove personal data, internal addresses, and values unrelated to the change.

For technical sections, show a short configuration containing the parameters readers actually change. Copying an entire settings file makes the relevant line harder to find.

~~~json
{
    "search": {
        "fields": ["title", "author"],
        "rememberRecentQueries": true,
        "maxSuggestions": 10
    },
    "drafts": {
        "autosave": true,
        "autosaveInterval": 30
    }
}
~~~

### Add an illustration

A screenshot complements the explanation when it shows the result of an action. Crop empty space, retain context, and check that labels remain readable inside the article. An illustration may be unnecessary when one paragraph already makes the result clear.

![Koobiq mark](https://koobiq.io/assets/example-icon.svg)
*The caption connects the illustration to the action described in the text.*

## Explain technical requirements

Some changes depend on a server version, permissions, or an enabled module. Explain these requirements before the instructions so readers can determine whether the capability is available to them.

### Compatibility

List supported versions and the upgrade sequence for related components. If the client and server are upgraded separately, explain where to start and which actions remain available between stages.

#### Updating an existing connection

Test the settings on a copy of a working connection. Save the current configuration, apply the new parameters, and complete one full synchronization cycle.

##### Checking permissions

The account needs permission to read the directory and view the log. If access is insufficient, an administrator must grant it before the upgrade begins.

###### Read-only mode

This mode lets you check record availability and field contents. Changes are not saved to the source directory.

## Check exceptional situations

Describe conditions that may prevent an action from completing. Explain what happens to data already entered and how to continue after the connection is restored.

- If the network is unavailable, the draft stays in the current window.
- If permissions change, save a copy of the text and contact an administrator.
- If another participant deletes a record, refresh the list and choose another record.
- If an update takes longer than usual, check the log before restarting it.

> Restart deliberately. First confirm that the previous operation has finished.

## Arrange a review

Give the article to a colleague who did not work on the feature. Ask them to follow the instructions without spoken guidance. Each question reveals a missing condition, element name, or expected result.

1. Open the article in the product.
2. Check the beginning and end of every section.
3. Follow links and compare element names.
4. Run commands against test data.
5. Repeat the check in a narrow panel.
6. Read the article in light and dark themes.

### Editorial review

Read the text aloud. Split sentences that require several conditions to be remembered at once. Check whether an abstract noun can become a direct action: saving a file is clearer than performing a save operation.

### Interface review

Confirm that long links wrap, the last table column is reachable, and the final line of code can be read. An image caption should stay near its image, and a heading should stay near the first paragraph of its section.

## Prepare publication

Record the release date, the responsible editor, and the published article's address. If the update rolls out gradually, say when it becomes available to everyone. Readers should not have to guess why a feature described in the article has not appeared in their product yet.

~~~yaml
release:
  version: "21.3"
  status: ready
  checks:
    content: approved
    examples: verified
    links: checked
    localization: reviewed
~~~

### Final preview

Open the final version again before publishing. A fresh look helps reveal an overlooked comment, an outdated screenshot, or a heading left from an earlier draft. Check that the introduction explains the benefit and that readers can find the details by their headings.

---

## After the release

Keep readers' questions with the published version. If a question repeats, update the relevant section with a condition, an example, or an expected result. A small clarification in the right place is more useful than a separate lengthy explanation.

Return to this record when preparing the next release. Check which examples helped people, which descriptions needed clarification, and which details could have been prepared earlier. Over time, this process becomes a routine part of shipping an update.`
    }
};
