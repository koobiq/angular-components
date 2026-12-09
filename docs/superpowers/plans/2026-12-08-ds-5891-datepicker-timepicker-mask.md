# DS-5891 Datepicker/Timepicker Mask Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Добавить полноценную маску ввода для Datepicker и Timepicker, выводимую из текущего date adapter для всех поддерживаемых локалей.

**Architecture:** Общий stateless helper в `core/datetime` строит маску из строки формата adapter и локализованных placeholder-строк. `KbqDatepickerInput` и `KbqTimepicker` применяют эту модель к display value, сохраняя текущие CVA, validators, caret/arrow behavior и paste-контракты. `KbqDatetime` не получает отдельной маски и проверяется как композиция двух обновлённых контролов.

**Tech Stack:** TypeScript, Angular, Vitest, Playwright, Yarn 4, ng-packagr, API Extractor.

**Spec:** [2026-12-08-ds-5891-datepicker-timepicker-mask-design.md](../specs/2026-12-08-ds-5891-datepicker-timepicker-mask-design.md)

## Global Constraints

- Новых runtime-зависимостей нет; Maskito не используется в published components.
- Публичный `TimeFormats`, locale configuration и существующие inputs не ломаются.
- Новые helper-экспорты `core/datetime` помечаются `@docs-private`; `check-public-api-any` не должен вырасти.
- Display value с placeholders не попадает в form control; template-only value считается пустым для `KbqFormFieldControl.empty`.
- Форматы даты берутся из `KBQ_DATE_FORMATS || adapter.config.dateInput`; форматы времени — из `adapter.config.variables.TIME` и `variables.SECONDS` с fallback из spec.
- Browser globals не добавляются; DOM-запись идёт через существующие `Renderer2`-пути.
- Комментарии и commit messages — на английском; пользовательская документация обновляется на RU и EN.
- Сгенерированные файлы не редактируются вручную: API snapshots через `approve-api`, docs metadata через генераторы.
- Визуальные baseline обновляются только через Docker.
- Коммиты из плана выполняются только после явного подтверждения пользователя; до него изменения остаются локальными.

## Review Focus

- Пользователь вводит цифры быстрее, чем выполняются отложенные timers: каждая цифра обязана попасть в свой сегмент; проверяется Task 2, Step 1 и Task 3, Step 1.
- Пользователь вставляет дату/время с другими разделителями или `am/pm`: paste заменяет всё значение и сохраняет текущие принимаемые сценарии; проверяется Task 2, Step 1 и Task 3, Step 1.
- Пользователь стирает цифру из заполненной маски: placeholder восстанавливается, form value не остаётся протухшим; проверяется Task 2, Step 1 и Task 3, Step 1.
- Локаль или `KBQ_DATE_FORMATS` меняется при неполном вводе: цифры переносятся в новый template без молчаливой очистки; проверяется Task 2, Step 1.
- Пустое поле показывает template, но form-field label, validators и `empty` работают как для пустого значения; проверяется Task 2, Step 1, Task 3, Step 1 и Task 4, Step 1.

---

### Task 1: Общий mask-helper в `core/datetime`

**Files:**

- Create: `packages/components/core/datetime/date-mask.ts`
- Test: `packages/components/core/datetime/date-mask.spec.ts`
- Modify: `packages/components/core/datetime/index.ts`
- Generate: `tools/public_api_guard/components/core.api.md`

**Interfaces:**

- Consumes: строки форматов date adapter и существующие locale placeholder strings из spec.
- Produces:

```ts
export type KbqDateTimeMaskMode = 'date' | 'time';
export type KbqDateTimeMaskSegmentKind = 'day' | 'month' | 'year' | 'hours' | 'minutes' | 'seconds';

export interface KbqDateTimeMaskSegment {
    readonly kind: KbqDateTimeMaskSegmentKind;
    readonly start: number;
    readonly end: number;
    readonly placeholder: string;
}

export interface KbqDateTimeMask {
    readonly format: string;
    readonly template: string;
    readonly segments: readonly KbqDateTimeMaskSegment[];
    readonly separatorPositions: readonly number[];
    readonly digitCapacity: number;
    getDigits(value: string): string;
    getDisplayValue(digits: string): string;
    getSegmentAt(position: number): KbqDateTimeMaskSegment | undefined;
    getNextSegment(segment: KbqDateTimeMaskSegment): KbqDateTimeMaskSegment | undefined;
    getPreviousSegment(segment: KbqDateTimeMaskSegment): KbqDateTimeMaskSegment | undefined;
    getDigitIndexAt(position: number): number;
    getPositionAtDigitIndex(index: number): number;
    isComplete(value: string): boolean;
}

export function kbqCreateDateTimeMask(format: string, mode: KbqDateTimeMaskMode, placeholder?: string): KbqDateTimeMask;

export function kbqResolveTimeFormat(variables: { [name: string]: string } | undefined, withSeconds: boolean): string;
```

- [ ] **Step 1: Написать failing-тесты построения template для всех adapter locales**

В `date-mask.spec.ts` импортировать locale configs с alias, чтобы имена Luxon и Moment не конфликтовали:

```ts
import {
    enUS as luxonEnUS,
    esLA as luxonEsLA,
    faIR as luxonFaIR,
    ptBR as luxonPtBR,
    ruRU as luxonRuRU,
    tkTM as luxonTkTM,
    zhCN as luxonZhCN
} from '@koobiq/luxon-date-adapter';
import {
    enUS as momentEnUS,
    esLA as momentEsLA,
    faIR as momentFaIR,
    ptBR as momentPtBR,
    ruRU as momentRuRU,
    tkTM as momentTkTM,
    zhCN as momentZhCN
} from '@koobiq/moment-date-adapter';
```

Добавить тест `builds the date template from the adapter format and locale placeholder`:

```ts
it.each([
    ['luxon en-US', luxonEnUS.dateInput, 'yyyy-mm-dd', 'yyyy-mm-dd'],
    ['moment en-US', momentEnUS.dateInput, 'yyyy-mm-dd', 'yyyy-mm-dd'],
    ['luxon es-LA', luxonEsLA.dateInput, 'dd/mm/aaaa', 'dd/mm/aaaa'],
    ['moment es-LA', momentEsLA.dateInput, 'dd/mm/aaaa', 'dd/mm/aaaa'],
    ['luxon pt-BR', luxonPtBR.dateInput, 'dd/mm/yyyy', 'dd/mm/yyyy'],
    ['moment pt-BR', momentPtBR.dateInput, 'dd/mm/yyyy', 'dd/mm/yyyy'],
    ['luxon ru-RU', luxonRuRU.dateInput, 'дд.мм.гггг', 'дд.мм.гггг'],
    ['moment ru-RU', momentRuRU.dateInput, 'дд.мм.гггг', 'дд.мм.гггг'],
    ['luxon tk-TM', luxonTkTM.dateInput, 'gg.aa.ýý.', 'gg.aa.ýýýý'],
    ['moment tk-TM', momentTkTM.dateInput, 'gg.aa.ýý.', 'gg.aa.ýýýý'],
    ['luxon fa-IR', luxonFaIR.dateInput, undefined, 'yyyy/mm/dd'],
    ['moment fa-IR', momentFaIR.dateInput, undefined, 'yyyy/mm/dd'],
    ['luxon zh-CN', luxonZhCN.dateInput, undefined, 'yyyy/mm/dd'],
    ['moment zh-CN', momentZhCN.dateInput, undefined, 'yyyy/mm/dd']
])('%s', (_name, format, placeholder, template) => {
    expect(kbqCreateDateTimeMask(format, 'date', placeholder).template).toBe(template);
});
```

Добавить тест `builds the time template from adapter variables`:

```ts
it.each([
    luxonEnUS,
    luxonEsLA,
    luxonFaIR,
    luxonPtBR,
    luxonRuRU,
    luxonTkTM,
    luxonZhCN,
    momentEnUS,
    momentEsLA,
    momentFaIR,
    momentPtBR,
    momentRuRU,
    momentTkTM,
    momentZhCN
])('resolves time formats for %s', (config) => {
    expect(kbqResolveTimeFormat(config.variables, false)).toBe('HH:mm');
    expect(kbqResolveTimeFormat(config.variables, true)).toBe('HH:mm:ss');
});
```

- [ ] **Step 2: Написать failing-тесты операций маски**

Добавить тесты с точными ожиданиями:

```ts
it('maps digits to and from the display value', () => {
    const mask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

    expect(mask.getDisplayValue('')).toBe('дд.мм.гггг');
    expect(mask.getDisplayValue('2')).toBe('2д.мм.гггг');
    expect(mask.getDisplayValue('24012024')).toBe('24.01.2024');
    expect(mask.getDigits('2д.мм.гггг')).toBe('2');
    expect(mask.isComplete('24.01.2024')).toBe(true);
    expect(mask.isComplete('24.01.202г')).toBe(false);
});

it('finds segments and digit positions', () => {
    const mask = kbqCreateDateTimeMask('HH:mm:ss', 'time', 'чч:мм:сс');
    const minutes = mask.getSegmentAt(4);

    expect(minutes?.kind).toBe('minutes');
    expect(mask.getPreviousSegment(minutes!)?.kind).toBe('hours');
    expect(mask.getNextSegment(minutes!)?.kind).toBe('seconds');
    expect(mask.getDigitIndexAt(4)).toBe(2);
    expect(mask.getPositionAtDigitIndex(2)).toBe(3);
});
```

- [ ] **Step 3: Запустить spec и подтвердить причину падения**

Run:

```bash
npx vitest run packages/components/core/datetime/date-mask.spec.ts
```

Expected: FAIL, потому что `date-mask.ts` ещё не существует; тесты не должны падать из-за неверных ожиданий после реализации.

- [ ] **Step 4: Реализовать `date-mask.ts`**

Реализовать интерфейсы из блока Produces. Правила из spec:

- токены `d`/`D`, `M`, `y`/`Y`, `H`, `m`, `s`; `m` трактуется как month в `mode: 'date'` и minutes в `mode: 'time'`;
- повторяющиеся буквы одного токена образуют один сегмент;
- не-токены являются литералами и попадают в `separatorPositions`;
- locale placeholder сопоставляется по порядку буквенных runs; символ сегмента — первый символ run, повторённый до длины сегмента;
- при несовпадении структуры используется lower-case токен формата;
- `kbqResolveTimeFormat(undefined, false)` возвращает `HH:mm`, `(undefined, true)` — `HH:mm:ss`; если `TIME` уже содержит `s`, секундный сегмент не дублируется.

Экспортировать всё из `packages/components/core/datetime/index.ts`. Каждый exported symbol получает JSDoc с `@docs-private` после описания.

- [ ] **Step 5: Подтвердить зелёный helper spec**

Run:

```bash
npx vitest run packages/components/core/datetime/date-mask.spec.ts
```

Expected: PASS всех cases.

- [ ] **Step 6: Проверить типы, lint и формат helper**

Run:

```bash
npx eslint packages/components/core/datetime/date-mask.ts packages/components/core/datetime/date-mask.spec.ts packages/components/core/datetime/index.ts --max-warnings=0
npx prettier --check packages/components/core/datetime/date-mask.ts packages/components/core/datetime/date-mask.spec.ts packages/components/core/datetime/index.ts
```

Expected: обе команды PASS. Если Prettier указывает формат, применить `npx prettier --write` только к этим путям и повторить.

- [ ] **Step 7: Обновить API snapshot для `core`**

Run:

```bash
yarn run build:components
yarn run approve-api components/core
yarn run check-typings
yarn run check-public-api-any
```

Expected: build PASS; `tools/public_api_guard/components/core.api.md` содержит новые `@docs-private` exports; typings PASS; ratchet `any`/`unknown` не вырос.

- [ ] **Step 8: Зафиксировать helper**

```bash
git add packages/components/core/datetime/date-mask.ts packages/components/core/datetime/date-mask.spec.ts packages/components/core/datetime/index.ts tools/public_api_guard/components/core.api.md docs/superpowers/specs/2026-12-08-ds-5891-datepicker-timepicker-mask-design.md docs/superpowers/plans/2026-12-08-ds-5891-datepicker-timepicker-mask.md
git diff --cached --name-only
git commit -m "feat(core): add date time input mask helper (#DS-5891)"
```

Expected: staged только перечисленные файлы; коммит выполняется после подтверждения пользователя.

### Task 2: Маска в `KbqDatepickerInput`

**Files:**

- Modify: `packages/components/datepicker/datepicker-input.directive.ts`
- Test: `packages/components/datepicker/datepicker.spec.ts`

**Interfaces:**

- Consumes: `kbqCreateDateTimeMask`, `KbqDateTimeMask` из Task 1.
- Produces: `KbqDatepickerInput` показывает mask template при пустом значении, принимает цифры через маску, сохраняет существующие outputs/validators и не добавляет публичного API.

- [ ] **Step 1: Написать failing-тесты маски datepicker**

В `datepicker.spec.ts` добавить describe `input mask` рядом с `typing`:

```ts
it('should show the adapter mask template while the value is empty', () => {
    const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

    fixture.detectChanges();

    const input = getDatepickerInputElement(fixture);

    expect(input.value).toBe('дд.мм.гггг');
    expect(input.placeholder).toBe('дд.мм.гггг');
    expect(fixture.componentInstance.datepickerInput().empty()).toBe(true);
    expect(fixture.componentInstance.datepickerInput().value()).toBeNull();
});

it('should replace placeholders with typed digits and keep separators fixed', async () => {
    vi.useFakeTimers();

    const fixture = createComponent(StandardDatepicker, [KbqLuxonDateModule]);

    fixture.detectChanges();
    await vi.runOnlyPendingTimersAsync();

    const input = getDatepickerInputElement(fixture);

    input.focus();
    input.select();

    pressKey(input, '2');
    await vi.advanceTimersByTimeAsync(0);
    expect(input.value).toBe('2д.мм.гггг');

    for (const key of '4012024') {
        pressKey(input, key);
        await vi.advanceTimersByTimeAsync(10);
    }

    expect(input.value).toBe('24.01.2024');
    expect(fixture.componentInstance.datepickerInput().value()?.toISODate()).toBe('2024-01-24');
});
```

Добавить тесты:

- `rejects letters without changing the masked value`: после `pressKey(input, 'a')` value остаётся `дд.мм.гггг`, `incorrectInput` вызван.
- `restores placeholders when digits are deleted`: из `24.01.2024` Backspace на последней цифре даёт `24.01.202г`, `value()` становится `null`.
- `fills the mask from paste`: `pasteIntoDatepickerInput(fixture, '24/01/2024')` даёт `24.01.2024` и ISO `2024-01-24`.
- `rebuilds the template when KBQ_DATE_FORMATS changes`: для `KBQ_DATE_FORMATS: { dateInput: 'yyyy-MM-dd' }` пустое поле показывает `yyyy-mm-dd`, ввод `20240124` даёт `2024-01-24`.

Обновить существующие placeholder-тесты, которые читают только `input.placeholder`, чтобы они также проверяли `input.value`, где это теперь маска.

- [ ] **Step 2: Запустить targeted spec и подтвердить падение**

Run:

```bash
npx vitest run packages/components/datepicker/datepicker.spec.ts -t "input mask"
```

Expected: FAIL, потому что пустое поле пока имеет `value === ''`, цифры вставляются браузером без mask overwrite, а Backspace не восстанавливает placeholders.

- [ ] **Step 3: Интегрировать mask model в `datepicker-input.directive.ts`**

Изменения без нового публичного API:

- добавить private `mask: KbqDateTimeMask`, инициализированную через `kbqCreateDateTimeMask(this.dateInputFormat, 'date', this.placeholder())`;
- в `setFormat()` пересоздавать mask вместе с существующими `separator`, `separatorPositions` и digit objects;
- `formatValue(null)` выводит `mask.template`, а не `''`;
- `isEmpty()` считает template-only value пустым; произвольный непустой текст без цифр пустым не считается;
- printable digits обрабатываются в `onKeyDown` с `preventDefault()`: цифра заменяет текущий digit slot, выделенные slots очищаются, caret переходит к следующему editable slot;
- Backspace/Delete обрабатываются явно: удаляют digit или выделенный диапазон, восстанавливают placeholders и не удаляют литералы;
- parse из display value использует `mask.getDigits()` и существующую сегментную логику; incomplete display не перезаписывается полным `adapter.format()`;
- paste/drop сохраняют текущий `replaceText()`/`readPastedDate()`, но успешный результат выводится через маску/adapter format;
- смена locale/`KBQ_DATE_FORMATS` пересоздаёт mask; полное значение перерендеривается, неполные цифры переносятся в новый template по порядку.

- [ ] **Step 4: Подтвердить зелёные новые тесты**

Run:

```bash
npx vitest run packages/components/datepicker/datepicker.spec.ts -t "input mask"
```

Expected: PASS.

- [ ] **Step 5: Прогнать весь datepicker spec**

Run:

```bash
npx vitest run packages/components/datepicker/datepicker.spec.ts
```

Expected: PASS. Существующие тесты, которые ожидали пустую строку вместо template, обновляются только в части нового ожидаемого display value; поведение форм и calendar не ослабляется.

- [ ] **Step 6: Проверить lint и формат datepicker**

Run:

```bash
npx eslint packages/components/datepicker/datepicker-input.directive.ts packages/components/datepicker/datepicker.spec.ts --max-warnings=0
npx prettier --check packages/components/datepicker/datepicker-input.directive.ts packages/components/datepicker/datepicker.spec.ts
```

Expected: PASS.

- [ ] **Step 7: Зафиксировать datepicker**

```bash
git add packages/components/datepicker/datepicker-input.directive.ts packages/components/datepicker/datepicker.spec.ts
git diff --cached --name-only
git commit -m "feat(datepicker): mask date input from adapter format (#DS-5891)"
```

Expected: staged только два файла; коммит после подтверждения пользователя.

### Task 3: Маска и adapter-формат в `KbqTimepicker`

**Files:**

- Modify: `packages/components/timepicker/timepicker.directive.ts`
- Test: `packages/components/timepicker/timepicker.spec.ts`

**Interfaces:**

- Consumes: `kbqCreateDateTimeMask`, `kbqResolveTimeFormat`, `KbqDateTimeMask` из Task 1.
- Produces: `KbqTimepicker` сохраняет публичный `format: TimeFormats`, но маска и отображение выводятся из adapter variables; публичного API не добавляется.

- [ ] **Step 1: Написать failing-тесты маски timepicker**

В `timepicker.spec.ts` добавить describe `input mask`:

```ts
it('should show the adapter time template while the value is empty', () => {
    const fixture = createStandaloneComponent(TimepickerSignalInputs);
    const input = getTimepickerElement(fixture);

    expect(input.value).toBe('чч:мм');
    expect(input.placeholder).toBe('чч:мм');
    expect(fixture.componentInstance.timepicker().empty()).toBe(true);
    expect(fixture.componentInstance.control.value).toBeNull();
});

it('should replace placeholders with typed digits and insert the separator automatically', async () => {
    vi.useFakeTimers();

    const fixture = createStandaloneComponent(TimepickerSignalInputs);
    const input = getTimepickerElement(fixture);

    input.focus();
    input.select();

    for (const key of '1230') {
        dispatchKeyboardEvent(input, 'keydown', key.charCodeAt(0), undefined, key);
        await vi.advanceTimersByTimeAsync(0);
    }

    expect(input.value).toBe('12:30');
    expect(fixture.componentInstance.control.value?.toFormat('HH:mm')).toBe('12:30');
});
```

Добавить тесты:

- `uses the full adapter-derived mask for HH:mm:ss`: `timeFormat = TimeFormats.HHmmss`, пустое поле показывает `чч:мм:сс`, ввод `123045` даёт `12:30:45`.
- `rejects letters without changing the masked value`.
- `restores placeholders when digits are deleted`.
- `keeps the existing am/pm paste behavior`: paste `1:30 am` даёт display `01:30` и control value `01:30`.
- `does not emit the template as a form value`: после пустого blur control остаётся `null`, parse error отсутствует.

- [ ] **Step 2: Запустить targeted spec и подтвердить падение**

Run:

```bash
npx vitest run packages/components/timepicker/timepicker.spec.ts -t "input mask"
```

Expected: FAIL, потому что timepicker пока показывает `''` для пустого значения и формат берётся из `TimeFormats`, а не adapter variables.

- [ ] **Step 3: Интегрировать mask model в `timepicker.directive.ts`**

Изменения без нового публичного API:

- добавить private `mask: KbqDateTimeMask`, пересчитываемую при изменении `format()`, locale и adapter config;
- внутренний формат получать через `kbqResolveTimeFormat(this.dateAdapter.config.variables, this.isFullFormat)`;
- `getTimeStringFromDate()` форматировать через adapter с внутренним форматом, а не напрямую с enum;
- `updateView()` для `null` выводит `mask.template`;
- `empty` считает template-only value пустым;
- printable digits обрабатываются как overwrite текущего digit slot; Backspace/Delete восстанавливают placeholders;
- существующие `verticalArrowKeyHandler`, `horizontalArrowKeyHandler`, `spaceKeyHandler`, min/max validators и `incorrectInput` сохраняются;
- paste/drop сохраняют `formatUserPaste()` и AM/PM-совместимость, но успешный результат выводится через маску/adapter format.

- [ ] **Step 4: Подтвердить зелёные новые тесты**

Run:

```bash
npx vitest run packages/components/timepicker/timepicker.spec.ts -t "input mask"
```

Expected: PASS.

- [ ] **Step 5: Прогнать весь timepicker spec**

Run:

```bash
npx vitest run packages/components/timepicker/timepicker.spec.ts
```

Expected: PASS. Тесты, ожидавшие `''` или старое поведение incomplete input, обновляются только там, где новое поведение следует из spec; AM/PM, min/max, arrow и validation cases не ослабляются.

- [ ] **Step 6: Проверить lint и формат timepicker**

Run:

```bash
npx eslint packages/components/timepicker/timepicker.directive.ts packages/components/timepicker/timepicker.spec.ts --max-warnings=0
npx prettier --check packages/components/timepicker/timepicker.directive.ts packages/components/timepicker/timepicker.spec.ts
```

Expected: PASS.

- [ ] **Step 7: Зафиксировать timepicker**

```bash
git add packages/components/timepicker/timepicker.directive.ts packages/components/timepicker/timepicker.spec.ts
git diff --cached --name-only
git commit -m "feat(timepicker): derive input mask from date adapter (#DS-5891)"
```

Expected: staged только два файла; коммит после подтверждения пользователя.

### Task 4: Datetime-регрессия и пользовательская документация

**Files:**

- Modify: `packages/components/datetime/datetime.ts`
- Modify: `packages/components/datetime/datetime.spec.ts`
- Modify: `packages/components/datepicker/datepicker.en.mdx`
- Modify: `packages/components/datepicker/datepicker.ru.mdx`
- Modify: `packages/components/timepicker/timepicker.en.mdx`
- Modify: `packages/components/timepicker/timepicker.ru.mdx`
- Modify: `apps/docs/src/app/structure.ts`
- Generate: `apps/docs/src/llms.txt`
- Generate: `apps/docs/src/sitemap.xml`
- Generate: `apps/docs/src/prerender-routes.txt`

**Interfaces:**

- Consumes: маскированные `KbqDatepickerInput` и `KbqTimepicker` из Tasks 2–3.
- Produces: `KbqDatetime` сохраняет focus handoff, paste и form semantics; docs описывают новую маску на обоих языках.

- [ ] **Step 1: Обновить и добавить failing datetime-тесты**

В `datetime.spec.ts` обновить ожидания пустого состояния:

```ts
expect(getDateInput(fixture).value).toBe('дд.мм.гггг');
expect(getTimeInput(fixture).value).toBe('чч:мм');
expect(datetime().empty()).toBe(true);
```

Добавить тест `should keep the time template while only the date is complete`:

```ts
getDateInput(fixture).focus();
await type(fixture, '11112026');

expect(getDateInput(fixture).value).toBe('11.11.2026');
expect(getTimeInput(fixture).value).toBe('00:00');
expect(getTimeInput(fixture)).toBeFocused();
```

Если текущая реализация после полной даты не переводит фокус на время, тест должен зафиксировать фактическое согласованное поведение из существующего e2e: фокус на time input и значение `00:00`.

Добавить тест `should paste a combined date and time through both masks`: вставка `11.11.2026 20:35` заполняет date input `11.11.2026`, time input `20:35`, control value соответствует этой дате-времени.

- [ ] **Step 2: Запустить datetime spec и подтвердить падение**

Run:

```bash
npx vitest run packages/components/datetime/datetime.spec.ts
```

Expected: FAIL как минимум на старых ожиданиях `''` для пустых inputs; новые тесты показывают текущие расхождения mask display.

- [ ] **Step 3: Исправить интеграцию datetime без отдельной маски**

Изменить только то, что необходимо для композиции:

- если datetime читает пустоту по `viewValue === ''`, перевести её на `empty()` дочерних контролов;
- если paste splitter передаёт template обратно в контролы, передавать только реальный текст/цифры;
- focus handoff и combined paste не должны эмитить template как значение.

Не добавлять `KbqDatetime` собственный mask helper.

- [ ] **Step 4: Подтвердить зелёный datetime spec**

Run:

```bash
npx vitest run packages/components/datetime/datetime.spec.ts
```

Expected: PASS.

- [ ] **Step 5: Обновить MDX и structure metadata**

В `datepicker.{en,ru}.mdx` добавить короткий раздел после введения:

- EN: `Input mask` — поле показывает шаблон из текущего date adapter, разделители подставляются автоматически, неподходящие символы отклоняются, вставка поддерживается.
- RU: `Маска ввода` — тот же смысл.

В `timepicker.{en,ru}.mdx` добавить аналогичный раздел, явно указав, что `HH:mm` и `HH:mm:ss` выводятся из `TIME` и `SECONDS` текущего date adapter.

В `apps/docs/src/app/structure.ts` добавить `isUpdated: expiresAt('2026-12-23')` для `Datepicker` и `Timepicker`. `Datetime` не получает `isUpdated`, потому что уже имеет активный `isNew`.

- [ ] **Step 6: Регенерировать docs metadata и проверить страницы**

Run:

```bash
yarn run docs:generate-sitemap
yarn run docs:generate-prerender-routes
yarn run docs:generate-llms
yarn run check-docs-pages
yarn run check-llms
```

Expected: generated files обновлены только генераторами; обе проверки PASS.

- [ ] **Step 7: Проверить lint и формат docs/datetime**

Run:

```bash
npx eslint packages/components/datetime/datetime.spec.ts apps/docs/src/app/structure.ts --max-warnings=0
npx prettier --check --ignore-unknown packages/components/datetime/datetime.ts packages/components/datetime/datetime.spec.ts packages/components/datepicker/datepicker.en.mdx packages/components/datepicker/datepicker.ru.mdx packages/components/timepicker/timepicker.en.mdx packages/components/timepicker/timepicker.ru.mdx apps/docs/src/app/structure.ts apps/docs/src/llms.txt apps/docs/src/sitemap.xml apps/docs/src/prerender-routes.txt
```

Expected: PASS.

- [ ] **Step 8: Зафиксировать datetime и docs**

```bash
git add packages/components/datetime/datetime.ts packages/components/datetime/datetime.spec.ts packages/components/datepicker/datepicker.en.mdx packages/components/datepicker/datepicker.ru.mdx packages/components/timepicker/timepicker.en.mdx packages/components/timepicker/timepicker.ru.mdx apps/docs/src/app/structure.ts apps/docs/src/llms.txt apps/docs/src/sitemap.xml apps/docs/src/prerender-routes.txt
git diff --cached --name-only
git commit -m "docs(components): describe date and time input masks (#DS-5891)"
```

Expected: staged только перечисленные файлы; коммит после подтверждения пользователя.

### Task 5: Полная верификация, e2e и generated snapshots

**Files:**

- Modify only if assertions require the new mask: `packages/components/datepicker/e2e.playwright-spec.ts`
- Modify only if assertions require the new mask: `packages/components/timepicker/e2e.playwright-spec.ts`
- Modify only if assertions require the new mask: `packages/components/datetime/e2e.playwright-spec.ts`
- Generate only if Docker visual diff confirms the new rendering: `packages/components/{datepicker,timepicker,datetime}/**/__screenshots__/*.png`

**Interfaces:**

- Consumes: все предыдущие задачи.
- Produces: проверенная ветка, готовая к review; generated baselines обновлены только при подтверждённом визуальном изменении.

- [ ] **Step 1: Прогнать все затронутые unit specs вместе**

Run:

```bash
npx vitest run packages/components/core/datetime/date-mask.spec.ts packages/components/datepicker/datepicker.spec.ts packages/components/timepicker/timepicker.spec.ts packages/components/datetime/datetime.spec.ts
```

Expected: PASS.

- [ ] **Step 2: Проверить типы e2e и обновить assertion-only изменения**

Run:

```bash
yarn run check-e2e-types
npx tsc --noEmit -p packages/e2e/tsconfig.app.json
```

Expected: PASS. Если старые assertions ожидают `''` или incomplete value без placeholder, обновить только эти assertions:

- timepicker incomplete `11:1` ожидает `11:1м` в RU e2e locale;
- datetime/datetime empty states ожидают templates;
- финальные заполненные значения остаются `24.01.2024`, `12:30`, `20:35` и т.п.

- [ ] **Step 3: Собрать библиотеки и проверить API/docs gates**

Run:

```bash
yarn run build:components
yarn run check-typings
yarn run check-api
yarn run check-public-api-any
yarn run docs:api-gen
yarn run check-api-docs
yarn run check-llms
yarn run check-docs-pages
```

Expected: все команды PASS; API diff ограничен `@docs-private` helper из Task 1.

- [ ] **Step 4: Запустить целевые Playwright specs в Docker**

Run:

```bash
yarn run e2e:docker yarn playwright test packages/components/datepicker/e2e.playwright-spec.ts packages/components/timepicker/e2e.playwright-spec.ts packages/components/datetime/e2e.playwright-spec.ts
```

Expected: assertion specs PASS. Screenshot failures допустимы только как ожидаемое визуальное изменение маски; каждый diff нужно просмотреть по правилам `.claude/rules/e2e.md`.

- [ ] **Step 5: Обновить визуальные baselines только после подтверждения diff**

Если Docker показывает только ожидаемое появление шаблона в пустых/частично заполненных полях, Run:

```bash
yarn run e2e:docker:update-snapshots yarn playwright test packages/components/datepicker/e2e.playwright-spec.ts packages/components/timepicker/e2e.playwright-spec.ts packages/components/datetime/e2e.playwright-spec.ts
```

Затем повторить Step 4. Expected: PASS без diff. Если diff затрагивает не маску, baseline не обновлять; остановиться и сообщить пользователю.

- [ ] **Step 6: Финальный formatting/lint sweep изменённых файлов**

Run:

```bash
npx prettier --check packages/components/core/datetime/date-mask.ts packages/components/core/datetime/date-mask.spec.ts packages/components/core/datetime/index.ts packages/components/datepicker/datepicker-input.directive.ts packages/components/datepicker/datepicker.spec.ts packages/components/timepicker/timepicker.directive.ts packages/components/timepicker/timepicker.spec.ts packages/components/datetime/datetime.spec.ts packages/components/datepicker/datepicker.en.mdx packages/components/datepicker/datepicker.ru.mdx packages/components/timepicker/timepicker.en.mdx packages/components/timepicker/timepicker.ru.mdx apps/docs/src/app/structure.ts
npx eslint packages/components/core/datetime/date-mask.ts packages/components/core/datetime/date-mask.spec.ts packages/components/core/datetime/index.ts packages/components/datepicker/datepicker-input.directive.ts packages/components/datepicker/datepicker.spec.ts packages/components/timepicker/timepicker.directive.ts packages/components/timepicker/timepicker.spec.ts packages/components/datetime/datetime.spec.ts apps/docs/src/app/structure.ts --max-warnings=0
```

Expected: PASS.

- [ ] **Step 7: Зафиксировать e2e/generated изменения**

```bash
git add packages/components/datepicker/e2e.playwright-spec.ts packages/components/timepicker/e2e.playwright-spec.ts packages/components/datetime/e2e.playwright-spec.ts packages/components/datepicker/__screenshots__ packages/components/timepicker/__screenshots__ packages/components/datetime/__screenshots__
git diff --cached --name-only
git commit -m "test(e2e): cover date and time input masks (#DS-5891)"
```

Expected: staged только реально изменённые e2e specs и подтверждённые baselines; коммит после подтверждения пользователя. Если файлы не изменились, коммит пропускается.

## Self-Review

- Spec coverage: helper, datepicker, timepicker, datetime, docs, API guard и e2e покрыты Tasks 1–5.
- Step scan: каждый шаг имеет один проверяемый результат; реализационные детали, не зафиксированные spec, оставлены исполнителю.
- Type consistency: `KbqDateTimeMask`, `kbqCreateDateTimeMask` и `kbqResolveTimeFormat` используются в Tasks 2–3 с теми же сигнатурами, что определены в Task 1.
- Review Focus: быстрый ввод, paste, удаление, смена формата и empty/form semantics имеют тесты в owning tasks.
- Proportion: план фиксирует решения и проверки, но не переписывает тела компонентов.
