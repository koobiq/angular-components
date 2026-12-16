import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    width: string;
    articleLabel: string;
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        width: 'Ширина статьи',
        articleLabel: 'Статья о восстановлении синхронизации',
        article: `# Восстановление синхронизации

Если в каталоге не появились последние изменения, причину можно найти в журнале синхронизации. В нем указаны время обновления и состояние подключения.

## Проверка журнала

В журнале видны все попытки синхронизации. Последняя завершенная попытка показывает, удалось ли обновить каталог и на каком этапе произошла ошибка.

### Время обновления

Если запись изменилась после последней успешной синхронизации, новые данные появятся в каталоге при следующем обновлении.

## Восстановление подключения

Для синхронизации сервер каталога должен быть доступен из сети продукта. Если адрес сервера изменился, администратор может указать новый адрес в настройках подключения.

### Проверка доступа

Для чтения записей каталога нужны соответствующие права. Подключение может прерваться, если срок действия пароля истек или учетная запись заблокирована. Проверка соединения проходит в три этапа.

1. Система проверяет доступность сервера по указанному адресу.
2. Сервер проверяет учетные данные.
3. Система проверяет доступ к записям каталога.

## Повторная синхронизация

После успешной проверки синхронизацию можно запустить вручную. Продолжительность операции зависит от количества записей и доступности сервера.

> Повторную синхронизацию можно начать после завершения текущей.

### Проверка результата

В журнале видны результат последней попытки и количество обновленных записей. Эти данные помогают понять, все ли изменения попали в каталог.

## Если ошибка повторяется

Для диагностики администратору пригодятся адрес сервера, время последней попытки, сообщение из журнала и результаты проверки соединения.`
    },
    default: {
        sizeLabel: 'Article size',
        width: 'Article width',
        articleLabel: 'Article about restoring synchronization',
        article: `# Restoring synchronization

When the latest changes are missing from the directory, the synchronization log can help identify the cause. It shows the update time and connection status.

## Reviewing the log

The log lists all synchronization attempts. The latest completed attempt shows whether the directory was updated and where any error occurred.

### Update time

If a record changed after the last successful synchronization, the new data will appear in the directory after the next update.

## Restoring the connection

Synchronization requires a directory server that the product can reach over the network. If the server address changes, the administrator can update it in the connection settings.

### Checking access

The account needs permission to read directory records. An expired password or a locked account can interrupt the connection. The connection test has three stages.

1. The system checks whether the server is reachable at the specified address.
2. The server verifies the credentials.
3. The system checks access to directory records.

## Running synchronization again

After a successful check, synchronization can start manually. The time it takes depends on the number of records and server availability.

> Another synchronization can start once the current one finishes.

### Checking the result

The log shows the outcome of the latest attempt and the number of updated records. These details help confirm that all changes reached the directory.

## If the error returns

The server address, time of the last attempt, log message and connection test results help the administrator diagnose the problem.`
    }
};
