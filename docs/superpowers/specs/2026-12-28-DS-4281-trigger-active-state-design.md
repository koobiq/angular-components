# DS-4281 — Active-состояние триггера Dropdown/Popover (Angular)

## Intent

Триггер, открывший dropdown или popover, остаётся визуально активным, пока оверлей открыт, без локальной
логики у потребителя. В Angular активный вид задаёт класс `kbq-active`: у `.kbq-button` — активный фон, у
`.kbq-icon-button` — активный цвет иконки.

## Goals

- `kbq-button` с `[kbqDropdownTriggerFor]` уже получает `kbq-active` через `KbqButtonDropdownTrigger`;
  поведение сохраняется.
- `kbq-icon-button` с `[kbqDropdownTriggerFor]` тоже получает `kbq-active` (паритет с React `IconButton`).
- Popover-триггеры по click остаются активными: `KbqPopoverTrigger`, `KbqPopoverConfirmTrigger`
  (наследует host-биндинг `kbq-active` от `KbqPopoverTrigger`), `KbqAppSwitcherTrigger`,
  `KbqNotificationCenterTrigger`; наследование у Confirm закрепляется unit-тестом.
- Убираются дублирующие ручные привязки открытого состояния:
    - `app-switcher.html`: `[class.kbq-pressed]="dropdownWithGroupedAppsTrigger.opened"`;
    - `filter-bar/pipes/pipe-text.html`: `[class]="{ 'kbq-active': popover().isOpen }"`.

## Non-goals

- Tooltip (`KbqTooltipTrigger`) не трогаем.
- Не меняем aria-атрибуты: на `main` попап-триггеры уже выставляют `aria-expanded` / `aria-haspopup` /
  `aria-controls` (`KbqPopoverTrigger`, `KbqPopoverConfirmTrigger`, `KbqNotificationCenterTrigger`), а
  `KbqDropdownTrigger` — role-aware `aria-expanded` (без `aria-haspopup` намеренно, см. комментарий в
  триггере).
- Не меняем темы и токены кнопок: active-фон уже есть в `_button-theme.scss`, active-цвет иконки — в
  `_icon-button-theme.scss`; `-states-active-border` не меняем (у filled-вариантов такого токена нет, у
  outline он совпадает с обычной рамкой).
- Не централизуем `kbq-active` в `KbqPopUpTrigger`.
- Не трогаем `breadcrumbs.scss` и ручные биндинги, выражающие собственную семантику focus/open:
  `filters.html` (`focusedElementBeforeIs(...) && opened`). `datepicker-toggle` (`datepicker().opened`),
  `calendar-header` (`panelOpen`) и `inline-edit` (`dropdownTrigger?.opened`) тоже оставляем: сейчас это
  единственный механизм активного состояния для этих триггеров — их не покрывает ни `KbqDropdownTrigger`,
  ни `KbqPopoverTrigger`; заменять их общим механизмом — отдельная задача. У `KbqInlineEditMenu` биндинг
  `kbq-active` совпадает с новым директивом по значению (`dropdownTrigger.opened`), но покрывает и меню без
  `[kbqDropdownTriggerFor]` (`inject(..., { optional: true })`), поэтому не является дублем.

## Anti-goals

- Вешать `kbq-active` безусловно в `KbqDropdownTrigger`: `kbq-active` уже значит «нажатое состояние» у
  не-кнопочных хостов — у вложенных пунктов `.kbq-dropdown-item.kbq-active` (активный фон пункта меню) и у
  строк app-switcher `.kbq-app-switcher-dropdown-app.kbq-active`; такие триггеры открывают подменю по hover,
  и постоянный активный фон изменил бы их вид и e2e-снимки открытых вложенных меню.
- Менять поведение `KbqTooltipTrigger`, в том числе через базовый `KbqPopUpTrigger`.
- Добавлять зависимость icon-пакета от dropdown-пакета.

## Approaches

1. **Точечно, per-directive (выбран).** Popover-семейство и `kbq-button` уже вешают `kbq-active` сами;
   для `kbq-icon-button` добавляется отдельная директива в dropdown-пакете; дубли удаляются. Минимальный
   риск, Tooltip не задет.
2. **Поднять биндинг в `KbqPopUpTrigger`** с флагом-исключением для Tooltip. DRY, но меняет общий
   core-класс и все подклассы; забытый opt-out вернёт активность Tooltip. Отклонён.
3. **Расширить селектор `KbqButtonDropdownTrigger` до `[kbq-icon-button]`.** Не работает без импорта
   `KbqButtonModule`: потребитель, использующий только `KbqIconModule` и `KbqDropdownModule`, директиву не
   получит. Отклонён.

## Design

- Новая директива `KbqDropdownIconButtonTrigger`
  (`packages/components/dropdown/dropdown-icon-button-trigger.directive.ts`):
    - селектор `[kbq-icon-button][kbqDropdownTriggerFor]` (строка-атрибут, без импорта icon-пакета);
    - `host: { '[class.kbq-active]': 'dropdownTrigger.opened' }`;
    - `protected readonly dropdownTrigger = inject(KbqDropdownTrigger)` — поле читает только host-биндинг,
      наружу не публикуется.
    - Экспортируется из `dropdown.module.ts` (imports + exports), `dropdown/public-api.ts`, обновляется
      API-golden (`yarn run approve-api`).
    - Почему не в `button`/`icon`: button уже зависит от dropdown, а dropdown от icon; новая зависимость
      icon → dropdown дала бы цикл, а button-директива требовала бы `KbqButtonModule`. `KbqDropdownModule`
      есть у любого потребителя dropdown.
- `KbqButtonDropdownTrigger` не дублирует реализацию, а наследует `KbqDropdownIconButtonTrigger` со своим
  селектором `[kbq-button][kbqDropdownTriggerFor]`; host-биндинг приходит от базовой директивы (как у
  `KbqPopoverConfirmTrigger`). Публичное поле `dropdownTrigger` кнопка оставляет у себя, чтобы не менять
  опубликованный API `KbqButtonDropdownTrigger`.
- `KbqPopoverConfirmTrigger` не меняем: Angular складывает hostBindings наследника и базовой директивы
  (`inheritHostBindings` в `ɵɵInheritDefinitionFeature`), поэтому `[class.kbq-active]` приходит от
  `KbqPopoverTrigger`. Покрывается тестом, чтобы наследование не потерялось.
- `packages/components/app-switcher/app-switcher.html`: удалить `[class.kbq-pressed]` у триггера
  `dropdownWithGroupedApps` вместе с осиротевшим template-ref `#dropdownWithGroupedAppsTrigger` —
  `KbqDropdownTrigger` уже биндит `kbq-pressed` от `opened`.
- `packages/components/filter-bar/pipes/pipe-text.html`: удалить `[class]`-биндинг с `kbq-active` —
  `KbqPopoverTrigger` уже ставит `kbq-active` для click-триггера (дефолт `click, keydown`). ViewChild
  `popover` в `pipe-text.ts` продолжает использоваться для `show()/hide()`, его не трогаем.

## Tests and verification

- `packages/components/dropdown/dropdown.spec.ts` (или отдельный спек рядом): `kbq-icon-button` с
  `kbqDropdownTriggerFor` получает `kbq-active` после открытия и теряет после закрытия; disabled
  не подсвечивается (`.kbq-disabled` перекрывает цвет в теме).
- `packages/components/popover/popover.spec.ts`: `kbqPopoverConfirm` (click) вешает `kbq-active` на хост
  при открытии и снимает при закрытии.
- `packages/components/button/button.component.spec.ts`: существующий тест `kbq-active` для
  `kbq-button` остаётся зелёным.
- Юнит-прогон затронутых спек: button, dropdown, popover, app-switcher, filter-bar, icon.
- `yarn run approve-api` (новая публичная директива), затем `yarn run check-api`.
- `yarn run eslint`, `yarn run stylelint`, `yarn run prettier`, `yarn run cspell` из основного чекаута
  (в worktree cspell проблем нет; проверить по месту).
- E2E: в e2e-сценариях inline-edit уже есть `kbq-icon-button` с dropdown-триггером, но `KbqInlineEditMenu`
  вешает `kbq-active` от того же `dropdownTrigger.opened`, поэтому baseline inline-edit не меняется. Добавлен
  новый сценарий в `dropdown/e2e.ts` с `kbq-icon-button`-триггером с `color="theme"` (открытый dropdown и disabled-вариант) и
  скриншотами light/dark, а также docs-пример `dropdown-icon-button`. Точечно прогнать
  `button`, `icon`, `dropdown`, `popover`, `app-switcher`, `filter-bar`, `inline-edit` в Docker; если
  скриншот изменился — обновить через `yarn run e2e:docker:update-snapshots` и проверить дифф.
