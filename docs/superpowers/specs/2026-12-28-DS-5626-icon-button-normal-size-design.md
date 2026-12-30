# DS-5626 — Иконка KbqIconButton Normal как в Compact, размер задаётся паддингами

## Intent

Привести `KbqIconButton` к новой Figma-спеке: иконка в обоих размерах одинаковая (16px), а `normal` и
`compact` отличаются только зоной наведения/нажатия, которую задают паддинги.

## Goals

- В `normal` и `compact` используется иконка 16px.
- `normal`: padding 4px (`--kbq-size-xxs`) с каждой стороны, зона 24×24.
- `compact`: padding 0, зона 16×16.
- Примеры и документация показывают и описывают новую геометрию; компонент не заставляет иконку быть
  16px, размер по-прежнему задаёт имя иконки (`kbq-..._16`), как у `KbqButton` с `kbq-button-icon`.

## Non-goals

- Не менять TS API `KbqIconButton` и `KbqIconButtonSize`.
- Не форсировать 16px в компоненте: `_24` и `[iconSize]` у `KbqIconButton` продолжают работать.
- Не добавлять новые CSS-токены под иконку.

## Anti-goals

- Не менять поведение `KbqButton` (`.kbq-button-icon`) — это другой компонент.
- Не менять локальные отступы внутренних компонентов, если новая зона 24×24 им не мешает.

## Approaches

1. **Токены, примеры и документация** — выбран. Меняем значения `--kbq-icon-button-size-*` и
   контракт в доках/примерах; компонент остаётся контейнером, размер иконки задаёт её имя.
2. **Форсировать 16px в компоненте** — `font-size: 16px` и `svg { width/height: 16px }`. Гарантирует
   дизайн для любого имени, но молча меняет рендер существующих `_24` и фактически отключает
   унаследованный `[iconSize]`; поведенчески ломающее изменение, отклонено.

## Design

- `packages/components/icon/icon-button-tokens.scss`:
    - `--kbq-icon-button-size-normal-{vertical,horizontal}-padding: var(--kbq-size-xxs)` (4px);
    - `--kbq-icon-button-size-small-{vertical,horizontal}-padding: 0` (токены `small` обслуживают
      `compact`).
- `packages/components/icon/icon-button.scss`: `box-sizing: border-box` для `.kbq-icon-button`, чтобы
  паддинг 4px не раздувал обёртки с фиксированными размерами (`kbq-cleaner`,
  `kbq-password-toggle > .kbq-icon`, `.kbq-search-expandable__search .kbq-icon-button.kbq-suffix` с
  `height: 24px`).
- JSDoc `KbqIconButtonSize`: `compact` — 16px icon, no padding, 16×16; `normal` — 16px icon with 4px
  padding, 24×24.
- `packages/components/form-field/stepper.ts`: обеим стрелкам `size="compact"`, иначе две зоны
  24×24 не помещаются в поле высотой 32px (раньше они были 16×16 за счёт normal без паддинга).
- Alert и toast уже переопределяют normal-padding на 4px — значения совпадают с новым дефолтом,
  переопределения оставляем.
- Примеры:
    - `icon-button-size`: у Normal и Compact иконка `kbq-magnifying-glass_16`.
    - `icon-button-custom-size`: у обоих `_16`; кастомные паддинги показывают значения, отличные от
      новых дефолтов: normal 8px (`--kbq-size-s`), compact 4px (`--kbq-size-xxs`).
    - `icon-button-style`: убрать `size="compact"` — галерея стилей показывает дефолтный `normal`.
- `icon-button.en.mdx` и `icon-button.ru.mdx`: раздел Size объясняет, что иконка всегда 16px, а размер
  меняет паддинг/зону; то же в JSDoc.
- `packages/components-dev/icon/template.html`: `kbq-key_24` → `kbq-key_16`.
- `apps/docs/src/app/structure.ts`: пометить `DocsStructureItemId.IconButton` через `isUpdated` на
  14 дней вперёд (изменено описание поведения страницы).

## Verification

- `npx vitest run packages/components/icon/icon-button.component.spec.ts` — классы/семантика без
  регрессий.
- В `packages/components/icon/e2e.playwright-spec.ts` закрепить вычисленные паддинги/зоны: normal —
  4px и 24×24, compact — 0 и 16×16 (и для `<i>`, и для `<button>`).
- `e2e:docker` по затронутым сценариям (icon, а также tags/datepicker/form-field/input/file-upload/
  search-expandable/filter-bar/inline-edit и др., где есть `kbq-icon-button`); обновить baseline там,
  где изменение ожидаемое — визуально иконки не меняются, только зона. Если 24×24 ломает плотную
  вёрстку конкретного внутреннего компонента, зафиксировать ему явный `compact`/нулевые токены.
- `npx tsc --noEmit -p packages/e2e/tsconfig.app.json`, `yarn run check-e2e-types`,
  `yarn run eslint:fix`, `yarn run stylelint:fix`, `yarn run prettier:fix`; cspell — из основного
  чекаута (в `.claude/worktrees` он видит 0 файлов).
