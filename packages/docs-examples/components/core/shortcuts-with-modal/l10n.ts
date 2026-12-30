import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text shown by the shortcuts-with-modal example. */
export interface ExampleTranslation {
    openModal: string;
    editMode: string;
    inputPlaceholder: string;
    focusZoneTitle: string;
    focusZoneHint: string;
    logTitle: string;
    logEmpty: string;
    clearLog: string;
    modalTitle: string;
    modalDescription: string;
    modalSave: string;
    modalClose: string;
    logOpenedModal: string;
    logSavedDraft: string;
    logDeletedItem: string;
    logModalSaved: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        openModal: 'Открыть модальное окно',
        editMode: 'Режим редактирования',
        inputPlaceholder: 'Сфокусируйтесь здесь и нажмите сохранение',
        focusZoneTitle: 'Локальная область',
        focusZoneHint: 'Кликните сюда и нажмите Delete или Backspace',
        logTitle: 'Последние срабатывания',
        logEmpty: 'Нажмите одно из сочетаний выше',
        clearLog: 'Очистить',
        modalTitle: 'Изолированная область модального окна',
        modalDescription: 'Пока модальное окно открыто, сочетания страницы под ним автоматически отключены.',
        modalSave: 'Сохранить',
        modalClose: 'Закрыть',
        logOpenedModal: 'Страница: открыто модальное окно',
        logSavedDraft: 'Страница: черновик сохранён (allowInInput)',
        logDeletedItem: 'Локальная область: удаление элемента',
        logModalSaved: 'Модальное окно: сохранено и закрыто'
    },
    default: {
        openModal: 'Open modal',
        editMode: 'Edit mode',
        inputPlaceholder: 'Focus here and press save',
        focusZoneTitle: 'Local focus zone',
        focusZoneHint: 'Click here and press Delete or Backspace',
        logTitle: 'Recent triggers',
        logEmpty: 'Press one of the shortcuts above',
        clearLog: 'Clear',
        modalTitle: 'Isolated modal hotkey scope',
        modalDescription: 'While this modal is open, shortcuts on the page behind it are automatically silenced.',
        modalSave: 'Save',
        modalClose: 'Close',
        logOpenedModal: 'Page: opened modal',
        logSavedDraft: 'Page: saved draft (allowInInput)',
        logDeletedItem: 'Local zone: deleted item',
        logModalSaved: 'Modal: saved and closed'
    }
};
