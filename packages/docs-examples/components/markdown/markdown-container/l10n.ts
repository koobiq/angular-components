import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    sizeLabel: string;
    width: string;
    hint: string;
    articleLabel: string;
    article: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        sizeLabel: 'Размер статьи',
        width: 'Ширина статьи',
        hint: 'В варианте Big заголовки уменьшаются при ширине статьи меньше 480 px. Ширина окна остается прежней.',
        articleLabel: 'Статья о восстановлении синхронизации',
        article: `# Восстановление синхронизации

Проверьте состояние подключения и время последнего обновления каталога.

## Проверка журнала

Откройте журнал и найдите последнюю завершенную попытку синхронизации.

### Время обновления

Сравните время изменения записи с последним успешным обновлением. После восстановления подключения запустите синхронизацию повторно.

## Восстановление подключения

Убедитесь, что сервер каталога доступен из сети продукта. Если адрес сервера изменился, обновите настройки подключения и повторите проверку.

### Проверка доступа

Учетной записи нужны права на чтение записей каталога. Проверьте срок действия пароля и убедитесь, что запись не заблокирована.

1. Откройте настройки подключения.
2. Проверьте адрес сервера и учетные данные.
3. Выполните проверку соединения.

## Повторная синхронизация

После успешной проверки запустите синхронизацию вручную. Дождитесь завершения операции: время выполнения зависит от количества записей и доступности сервера.

> Не запускайте несколько попыток одновременно. Сначала дождитесь результата текущей операции.

### Проверка результата

Откройте журнал и убедитесь, что последняя попытка завершилась без ошибок. Сравните количество записей до и после обновления.

## Если ошибка повторяется

Сохраните время попытки и сообщение из журнала. Передайте эти сведения администратору вместе с адресом сервера и описанием выполненных проверок.`
    },
    default: {
        sizeLabel: 'Article size',
        width: 'Article width',
        hint: 'Big headings become smaller below an article width of 480 px. The window width stays the same.',
        articleLabel: 'Article about restoring synchronization',
        article: `# Restoring synchronization

Check the connection status and the time of the last directory update.

## Reviewing the log

Open the log and find the last completed synchronization attempt.

### Update time

Compare the record modification time with the last successful update. Run synchronization again after restoring the connection.

## Restoring the connection

Make sure the directory server is reachable from the product network. If the server address has changed, update the connection settings and check again.

### Checking access

The account needs permission to read directory records. Check whether the password has expired and make sure the account is not locked.

1. Open the connection settings.
2. Check the server address and credentials.
3. Test the connection.

## Running synchronization again

After a successful check, start synchronization manually. Wait for the operation to finish: its duration depends on the number of records and server availability.

> Do not start multiple attempts at once. Wait for the current operation to finish first.

### Checking the result

Open the log and make sure the latest attempt completed without errors. Compare the number of records before and after the update.

## If the error returns

Save the attempt time and the log message. Send these details to the administrator along with the server address and a description of the checks you performed.`
    }
};
