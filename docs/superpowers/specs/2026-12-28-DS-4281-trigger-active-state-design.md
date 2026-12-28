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
- Не трогаем `datepicker-toggle`, `calendar-header`, `inline-edit`, `breadcrumbs.scss`, ручные биндинги
  `filters.html` (они выражают собственную семантику focus/open, а не открытие popover/dropdown).

## Anti-goals

- Вешать `kbq-active` безусловно в `KbqDropdownTrigger`: это изменит вид не-кнопочных триггеров
  (breadcrumbs, вложенные пункты и строки app-switcher), у которых стили завязаны на `kbq-pressed`.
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

- Новая директива `KbqIconButtonDropdownTrigger`
  (`packages/components/dropdown/dropdown-icon-button-trigger.directive.ts`):
    - селектор `[kbq-icon-button][kbqDropdownTriggerFor]` (строка-атрибут, без импорта icon-пакета);
    - `host: { '[class.kbq-active]': 'dropdownTrigger.opened' }`;
    - `dropdownTrigger = inject(KbqDropdownTrigger)`.
    - Экспортируется из `dropdown.module.ts` (imports + exports), `dropdown/public-api.ts`, обновляется
      API-golden (`yarn run approve-api`).
    - Почему не в `button`/`icon`: button уже зависит от dropdown, а dropdown от icon; новая зависимость
      icon → dropdown дала бы цикл, а button-директива требовала бы `KbqButtonModule`. `KbqDropdownModule`
      есть у любого потребителя dropdown.
- `KbqPopoverConfirmTrigger` не меняем: Angular складывает hostBindings наследника и базовой директивы
  (`inheritHostBindings` в `ɵɵInheritDefinitionFeature`), поэтому `[class.kbq-active]` приходит от
  `KbqPopoverTrigger`. Покрывается тестом, чтобы наследование не потерялось.
- `packages/components/app-switcher/app-switcher.html`: удалить `[class.kbq-pressed]` у триггера
  `dropdownWithGroupedApps` — `KbqDropdownTrigger` уже биндит `kbq-pressed` от `opened`.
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
- E2E: ожидаемых изменений baseline нет (в e2e-сценариях нет `kbq-icon-button` с dropdown-триггером), но
  точечно прогнать `button`, `icon`, `dropdown`, `popover`, `app-switcher`, `filter-bar` в Docker; если
  скриншот всё же изменился — обновить через `yarn run e2e:docker:update-snapshots` и проверить дифф.
