# Filter Bar option loops tracked by index (DS-5568) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stop Angular's NG0956 on filter-bar options recreated with new object references by tracking option loops with `track $index`, and keep the selection correct on option views that are reused in place.

**Architecture:** Two signal effects — one in `KbqSelect`, one in `KbqListSelection` — re-apply the selection through the existing deferred `initializeSelection()` whenever an option's `valueInput()` changes in place. Six `@for` loops in filter-bar switch from `track item` / `track filter` / `track template` to `track $index`. Specs pin the selection behaviour and the absence of NG0956.

**Tech Stack:** Angular 21 signals (effects, `contentChildren`, `input()`), Vitest with zoneless TestBed, TypeScript strict, ESLint + Prettier.

**Spec:** `docs/superpowers/specs/2026-12-28-DS-5568-filter-bar-track-index-design.md`

## Global Constraints

- No public API changes: no new public/protected members, inputs or exports.
- Effects must not write template-read state synchronously during change detection; reuse `initializeSelection()`, which coalesces (`pendingSelectionInit`) and defers to a microtask, and call it inside `untracked()`.
- `tools/vitest/fail-on-console.ts` silences NG0956, so a NG0956 test spies `console.warn` itself: `const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});` in `try`, `warn.mockRestore()` in `finally`, and asserts `warn.mock.calls.some(([message]) => String(message).startsWith('NG0956'))` is `false`.
- Specs follow `.claude/rules/unit-tests.md`: zoneless TestBed, no `fakeAsync`. Test hosts carry no `Kbq` prefix.
- Commits: conventional `type(scope): subject (#DS-5568)`, header ≤ 120 chars, body lines ≤ 100, no AI attribution.
- ESLint runs with `--max-warnings=0`; Prettier is 120 columns, 4-space indent, single quotes.

## Review Focus

1. Same-length replacement where the selected value disappears from the list — no option stays marked. Pinned in Task 1 and Task 2 tests.
2. Same-length replacement where the selected value moves to another index (the recycled view now carries it) — the mark follows the value, not the view. Pinned in Task 1, Task 2, Task 4 (date reorder) and Task 5 (pipe-add reorder) tests.
3. Single-select search in `kbq-pipe-select` swapping equal-length result sets — the mark follows the matching id. Pinned in Task 3.
4. Multi-select search in `kbq-pipe-multi-select` swapping equal-length result sets — checked options follow their ids, nothing stale. Pinned in Task 3.
5. Filter-bar dropdowns (`kbq-filters`, `kbq-pipe-add`) fed recreated arrays emit no NG0956, and `pipe-add` keeps the added template marked after a same-length reorder. Pinned in Task 5.

---

## Setup

- [ ] Rename the worktree branch to the repo convention (skip if already `fix/DS-5568`):

```bash
git branch -m fix/DS-5568
```

- [ ] Install dependencies in the worktree (there is no `node_modules` yet; `postinstall` compiles `tools/builders`):

```bash
yarn install
```

- [ ] Commit the design doc and this plan:

```bash
git add docs/superpowers/specs/2026-12-28-DS-5568-filter-bar-track-index-design.md docs/superpowers/plans/2026-12-28-DS-5568-filter-bar-track-index.md
git commit -m "docs(filter-bar): add DS-5568 design and plan"
```

---

### Task 1: KbqSelect re-applies the selection when option values change in place

**Files:**

- Modify: `packages/components/select/select.component.ts:1364-1375` (after the `compareWith` comparator effect in the constructor)
- Test: `packages/components/select/select.component.spec.ts:7989-8215` (`describe('active option under view recycling')`)

**Interfaces:**

- Consumes: `this.optionsQuery()` (contentChildren signal), `KbqOption.valueInput()` (signal input), private `initializeSelection()`, private `selectionModel`.
- Produces: nothing public. Later tasks (3, 4, 5) rely on the effect being active for every `KbqSelect`.

- [ ] **Step 1: Write the failing test**

Add inside `describe('active option under view recycling')` in `select.component.spec.ts`, next to the `NonVirtualRebindSelect` test (the outer `describe('KbqSelect')` already enables fake timers; flush the microtask with `await Promise.resolve()` plus `fixture.detectChanges()`, not `whenStable()`):

```ts
it('should re-apply the selection when an index-tracked option view is rebound to another value', async () => {
    const fixture = TestBed.createComponent(NonVirtualRebindSelect);
    const instance = fixture.componentInstance;

    instance.trackByIndex = true;
    fixture.detectChanges();

    instance.select().open();
    fixture.detectChanges();

    (overlayContainerElement.querySelectorAll('kbq-option')[1] as HTMLElement).click();
    fixture.detectChanges();

    instance.select().open();
    fixture.detectChanges();

    expect(instance.select().options.toArray()[1].selected).toBe(true);

    // Same-length replacement: index 0 now carries the selected id 1, index 1 carries id 10.
    instance.items = [
        { id: 1, name: 'Second' },
        { id: 10, name: 'Tenth' },
        { id: 11, name: 'Eleventh' }
    ];
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();

    const rebound = instance.select().options.toArray();

    expect(rebound[0].selected).toBe(true);
    expect(rebound[1].selected).toBe(false);
    expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected').length).toBe(1);

    // Same-length replacement with no matching value leaves no option marked.
    instance.items = [
        { id: 10, name: 'Tenth' },
        { id: 11, name: 'Eleventh' },
        { id: 12, name: 'Twelfth' }
    ];
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();

    expect(
        instance
            .select()
            .options.toArray()
            .some((option) => option.selected)
    ).toBe(false);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run packages/components/select/select.component.spec.ts -t "re-apply the selection when an index-tracked"`
Expected: FAIL — `rebound[0].selected` is `false` and `rebound[1].selected` is `true` (the stale mark stays on the reused view).

- [ ] **Step 3: Implement the effect in `select.component.ts`**

Directly after the comparator effect (`// A different comparator means a different set of options can match the value.` ... `comparatorBound = true; });`):

```ts
// An option view rebound in place to another item (a loop tracked by index, a virtual scroll) changes
// the value behind the same option instance without `options.changes` emitting, so the selection has
// to be matched against the new values the way it is after a comparator change.
let optionValuesBound = false;

effect(() => {
    this.optionsQuery().forEach((option) => option.valueInput());

    untracked(() => {
        if (optionValuesBound && this.selectionModel) this.initializeSelection();

        optionValuesBound = true;
    });
});
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run packages/components/select/select.component.spec.ts -t "active option under view recycling"`
Expected: PASS for all tests in the block, the new one included.

- [ ] **Step 5: Type-check specs and commit**

Run: `yarn run check-spec-types`
Expected: exit code 0.

```bash
git add packages/components/select/select.component.ts packages/components/select/select.component.spec.ts
git commit -m "fix(select): re-apply selection when option values change in place (#DS-5568)"
```

---

### Task 2: KbqListSelection re-applies the model selection when option values change in place

**Files:**

- Modify: `packages/components/list/list-selection.component.ts:640-644` (after the `compareWith` effect in the constructor)
- Test: `packages/components/list/list-selection.component.spec.ts` (new top-level `describe`, its host component next to `SelectionListWithModel`)

**Interfaces:**

- Consumes: `this.optionsQuery()` (contentChildren signal), `KbqListOption.valueInput()` (signal input), private `initializeSelection()`.
- Produces: nothing public. Task 4 relies on it for `pipe-date` / `pipe-datetime` preset rows.

- [ ] **Step 1: Write the failing test**

Add the host component next to `SelectionListWithModel` and a new top-level describe in `list-selection.component.spec.ts`:

```ts
@Component({
    imports: [KbqListModule, FormsModule],
    template: `
        <kbq-list-selection [(ngModel)]="value">
            @for (item of items; track $index) {
                <kbq-list-option [value]="item">{{ item }}</kbq-list-option>
            }
        </kbq-list-selection>
    `
})
class IndexTrackedList {
    items = ['One', 'Two', 'Three'];
    value: string[] = ['Two'];
}

describe('KbqListSelection option view reused in place', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [IndexTrackedList] }).compileComponents();
    });

    it('should re-apply the model selection when an index-tracked option view is rebound to another value', async () => {
        const fixture = TestBed.createComponent(IndexTrackedList);

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const options = () =>
            fixture.debugElement
                .queryAll(By.directive(KbqListOption))
                .map((option) => option.componentInstance as KbqListOption);

        expect(options().map((option) => [option.value, option.selected])).toEqual([
            ['One', false],
            ['Two', true],
            ['Three', false]
        ]);

        // Same-length replacement: the model value 'Two' moves to index 0.
        fixture.componentInstance.items = ['Two', 'Ten', 'Eleven'];
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(options().map((option) => [option.value, option.selected])).toEqual([
            ['Two', true],
            ['Ten', false],
            ['Eleven', false]
        ]);

        // Same-length replacement with no matching value leaves nothing selected.
        fixture.componentInstance.items = ['Ten', 'Eleven', 'Twelve'];
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(options().some((option) => option.selected)).toBe(false);
    });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run packages/components/list/list-selection.component.spec.ts -t "re-apply the model selection when an index-tracked"`
Expected: FAIL — `['Two', false]` at index 0 after the first replacement (the existing `KbqListOption` effect drops the stale mark on index 1 but never selects the view now carrying `'Two'`).

- [ ] **Step 3: Implement the effect in `list-selection.component.ts`**

Directly after the comparator effect (`// A different comparator means a different set of options can match the model value.` ... `});`):

```ts
// An option view rebound in place to another item (a loop tracked by index, a virtual scroll) changes
// the value behind the same option instance without `options.changes` emitting, so the model selection
// has to be matched against the new values.
effect(() => {
    this.optionsQuery().forEach((option) => option.valueInput());

    untracked(() => this.initializeSelection());
});
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run packages/components/list/list-selection.component.spec.ts -t "KbqListSelection option view reused in place"`
Expected: PASS.

- [ ] **Step 5: Type-check specs and commit**

Run: `yarn run check-spec-types`
Expected: exit code 0.

```bash
git add packages/components/list/list-selection.component.ts packages/components/list/list-selection.component.spec.ts
git commit -m "fix(list): re-apply selection when option values change in place (#DS-5568)"
```

---

### Task 3: Track select-pipe options by index and pin the behaviour

**Files:**

- Modify: `packages/components/filter-bar/pipes/pipe-select.html:53`
- Modify: `packages/components/filter-bar/pipes/pipe-multi-select.html:91`
- Test: `packages/components/filter-bar/pipes/pipe-select.spec.ts` (new `describe('template updates')` after `describe('searchControl / filteredOptions')`)
- Test: `packages/components/filter-bar/pipes/pipe-multi-select.spec.ts` (new `describe('template updates')` after `describe('searchControl')`)

**Interfaces:**

- Consumes: the `track $index` loop change; the `KbqSelect` effect from Task 1.
- Produces: nothing for later tasks.

- [ ] **Step 1: Write the failing tests**

In `pipe-select.spec.ts`, add:

```ts
describe('template updates', () => {
    beforeEach(() => {
        fixture = TestBed.createComponent(TestComponent);
        filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
    });

    it('should not warn NG0956 when a template update recreates the option objects', () => {
        fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: null })]);
        fixture.detectChanges();

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            fixture.componentInstance.pipeTemplates = [
                {
                    ...fixture.componentInstance.pipeTemplates[0],
                    values: SELECT_VALUES.map((value) => ({ ...value }))
                }
            ];
            fixture.detectChanges();

            expect(warn.mock.calls.some(([message]) => String(message).startsWith('NG0956'))).toBe(false);
        } finally {
            warn.mockRestore();
        }
    });

    it('should keep the selected mark on the matching option when search swaps the list for another of the same length', async () => {
        vi.useFakeTimers();

        const values: KbqSelectValue[] = [
            { id: 1, name: 'Apple', value: 'apple' },
            { id: 2, name: 'Apricot', value: 'apricot' },
            { id: 3, name: 'Banana', value: 'banana' },
            { id: 4, name: 'Berry', value: 'berry' }
        ];

        fixture.componentInstance.pipeTemplates = [
            { ...fixture.componentInstance.pipeTemplates[0], values }
        ];
        fixture.componentInstance.activeFilter = createFilter([
            createPipe({ name: 'test', value: values[3], search: true })
        ]);
        fixture.detectChanges();

        const component = getPipeComponent();

        openSelect();
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        const selectedNames = () =>
            Array.from(document.querySelectorAll<HTMLElement>('.kbq-pipe-select__panel kbq-option.kbq-selected')).map(
                (option) => option.textContent?.trim()
            );

        expect(selectedNames()).toEqual(['Berry']);

        component.searchControl.setValue('ap');
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(selectedNames()).toEqual([]);

        component.searchControl.setValue('b');
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(selectedNames()).toEqual(['Berry']);
    });
});
```

In `pipe-multi-select.spec.ts`, add:

```ts
describe('template updates', () => {
    beforeEach(() => {
        fixture = TestBed.createComponent(TestComponent);
        filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
    });

    it('should not warn NG0956 when a template update recreates the option objects', () => {
        fixture.componentInstance.activeFilter = createFilter([createPipe({ name: 'test', value: [] })]);
        fixture.detectChanges();

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            fixture.componentInstance.pipeTemplates = [
                {
                    ...fixture.componentInstance.pipeTemplates[0],
                    values: SELECT_VALUES.map((value) => ({ ...value }))
                }
            ];
            fixture.detectChanges();

            expect(warn.mock.calls.some(([message]) => String(message).startsWith('NG0956'))).toBe(false);
        } finally {
            warn.mockRestore();
        }
    });

    it('should keep the selected checks with their options when search swaps the list for another of the same length', async () => {
        vi.useFakeTimers();

        const values: KbqSelectValue[] = [
            { id: 1, name: 'Apple', value: 'apple' },
            { id: 2, name: 'Apricot', value: 'apricot' },
            { id: 3, name: 'Banana', value: 'banana' },
            { id: 4, name: 'Berry', value: 'berry' }
        ];

        fixture.componentInstance.pipeTemplates = [
            { ...fixture.componentInstance.pipeTemplates[0], values }
        ];
        fixture.componentInstance.activeFilter = createFilter([
            createPipe({ name: 'test', value: [values[3]], search: true })
        ]);
        fixture.detectChanges();

        const component = getPipeComponent();

        openSelect();
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        const selectedNames = () =>
            Array.from(
                document.querySelectorAll<HTMLElement>('.kbq-pipe-multiselect__panel kbq-option.kbq-selected')
            ).map((option) => option.textContent?.trim());

        expect(selectedNames()).toEqual(['Berry']);

        component.searchControl.setValue('ap');
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(selectedNames()).toEqual([]);

        component.searchControl.setValue('b');
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(selectedNames()).toEqual(['Berry']);
    });
});
```

Note: `KbqSelectValue` may need a type import in `pipe-multi-select.spec.ts` if it is not already imported there.

- [ ] **Step 2: Run the NG0956 tests to verify they fail**

Run: `npx vitest run packages/components/filter-bar/pipes/pipe-select.spec.ts packages/components/filter-bar/pipes/pipe-multi-select.spec.ts -t "should not warn NG0956"`
Expected: both FAIL — `console.warn` received a message starting with `NG0956`. (The search tests pass here: they guard the recycling behaviour against the `track $index` change.)

- [ ] **Step 3: Change the track expressions**

In `pipe-select.html:53`: `@for (item of filteredOptions(); track item) {` → `@for (item of filteredOptions(); track $index) {`.
In `pipe-multi-select.html:91`: same replacement.

- [ ] **Step 4: Run the specs to verify they pass**

Run: `npx vitest run packages/components/filter-bar/pipes/pipe-select.spec.ts packages/components/filter-bar/pipes/pipe-multi-select.spec.ts`
Expected: PASS (full files).

- [ ] **Step 5: Format, type-check specs and commit**

Run: `npx prettier --write packages/components/filter-bar/pipes/pipe-select.spec.ts packages/components/filter-bar/pipes/pipe-multi-select.spec.ts` then `yarn run check-spec-types`
Expected: exit code 0.

```bash
git add packages/components/filter-bar/pipes/pipe-select.html packages/components/filter-bar/pipes/pipe-multi-select.html packages/components/filter-bar/pipes/pipe-select.spec.ts packages/components/filter-bar/pipes/pipe-multi-select.spec.ts
git commit -m "fix(filter-bar): track select pipe options by index (#DS-5568)"
```

---

### Task 4: Track date-pipe presets by index and pin the behaviour

**Files:**

- Modify: `packages/components/filter-bar/pipes/pipe-date.html:48`
- Modify: `packages/components/filter-bar/pipes/pipe-datetime.html:48`
- Test: `packages/components/filter-bar/pipes/pipe-date.spec.ts` (new `describe('preset list')` after `describe('ngAfterViewInit / visibleChange')`)
- Test: `packages/components/filter-bar/pipes/pipe-datetime.spec.ts` (new `describe('preset list')` with the NG0956 test only)

**Interfaces:**

- Consumes: the `track $index` loop change; the `KbqListSelection` effect from Task 2.
- Produces: nothing for later tasks.

- [ ] **Step 1: Write the failing tests**

In `pipe-date.spec.ts`, add:

```ts
describe('preset list', () => {
    beforeEach(() => {
        setupSinglePipe({ value: PRESET_VALUES[0] });
    });

    it('should not warn NG0956 when a template update recreates the presets', async () => {
        vi.useFakeTimers();

        const component = getPipeComponent();

        component.open();
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            fixture.componentInstance.pipeTemplates = [
                {
                    ...fixture.componentInstance.pipeTemplates[0],
                    values: PRESET_VALUES.map((preset) => ({ ...preset }))
                }
            ];
            fixture.detectChanges();

            expect(warn.mock.calls.some(([message]) => String(message).startsWith('NG0956'))).toBe(false);
        } finally {
            warn.mockRestore();
        }
    });

    it('should move the selected preset to the row now carrying it when a template update reorders the presets', async () => {
        vi.useFakeTimers();

        const component = getPipeComponent();
        const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

        component.open();
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();

        const selectedPresetNames = () =>
            Array.from(overlayContainer.querySelectorAll<HTMLElement>('kbq-list-option.kbq-selected')).map((option) =>
                option.textContent?.trim()
            );

        expect(selectedPresetNames()).toEqual([PRESET_VALUES[0].name]);

        fixture.componentInstance.pipeTemplates = [
            {
                ...fixture.componentInstance.pipeTemplates[0],
                values: [...PRESET_VALUES].reverse().map((preset) => ({ ...preset }))
            }
        ];
        fixture.detectChanges();
        await vi.runOnlyPendingTimersAsync();
        fixture.detectChanges();

        expect(selectedPresetNames()).toEqual([PRESET_VALUES[0].name]);
    });
});
```

In `pipe-datetime.spec.ts`, add the same `describe('preset list')` block with only the NG0956 test (same code, `PRESET_VALUES` is local to that spec).

- [ ] **Step 2: Run the NG0956 tests to verify they fail**

Run: `npx vitest run packages/components/filter-bar/pipes/pipe-date.spec.ts packages/components/filter-bar/pipes/pipe-datetime.spec.ts -t "should not warn NG0956"`
Expected: both FAIL — `console.warn` received `NG0956`. (The reorder test passes before the change because `track item` re-creates all rows on new objects.)

- [ ] **Step 3: Change the track expressions**

In `pipe-date.html:48` and `pipe-datetime.html:48`: `@for (item of values; track item) {` → `@for (item of values; track $index) {`.

- [ ] **Step 4: Run the specs to verify they pass**

Run: `npx vitest run packages/components/filter-bar/pipes/pipe-date.spec.ts packages/components/filter-bar/pipes/pipe-datetime.spec.ts`
Expected: PASS (full files), including the reorder test with recycled rows.

- [ ] **Step 5: Format, type-check specs and commit**

Run: `npx prettier --write packages/components/filter-bar/pipes/pipe-date.spec.ts packages/components/filter-bar/pipes/pipe-datetime.spec.ts` then `yarn run check-spec-types`
Expected: exit code 0.

```bash
git add packages/components/filter-bar/pipes/pipe-date.html packages/components/filter-bar/pipes/pipe-datetime.html packages/components/filter-bar/pipes/pipe-date.spec.ts packages/components/filter-bar/pipes/pipe-datetime.spec.ts
git commit -m "fix(filter-bar): track date pipe presets by index (#DS-5568)"
```

---

### Task 5: Track the remaining filter-bar option loops by index

**Files:**

- Modify: `packages/components/filter-bar/filters.html:96`
- Modify: `packages/components/filter-bar/pipe-add.ts:49`
- Test: `packages/components/filter-bar/filters.spec.ts` (in `describe('getFilteredOptions (via searchControl)')`)
- Test: `packages/components/filter-bar/pipe-add.spec.ts` (in `describe('UI integration')` and `describe('addPipeFromTemplate')`)

**Interfaces:**

- Consumes: the `track $index` loop changes; the `KbqSelect` effect from Task 1 for the `pipe-add` options.
- Produces: nothing.

- [ ] **Step 1: Write the failing tests**

In `filters.spec.ts`, inside `describe('getFilteredOptions (via searchControl)')`:

```ts
it('should not warn NG0956 when the filters list is replaced with new objects', async () => {
    vi.useFakeTimers();

    initFixture(null, filtersList);
    filtersDebugElement.query(By.css('.kbq-dropdown-trigger')).nativeElement.click();
    await vi.runOnlyPendingTimersAsync();
    fixture.detectChanges();

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
        fixture.componentInstance.filters = filtersList.map((item) => ({ ...item }));
        fixture.detectChanges();

        expect(warn.mock.calls.some(([message]) => String(message).startsWith('NG0956'))).toBe(false);
    } finally {
        warn.mockRestore();
    }
});
```

In `pipe-add.spec.ts`, inside `describe('UI integration')`:

```ts
it('should not warn NG0956 when the pipe templates are replaced with new objects', async () => {
    vi.useFakeTimers();

    getPipeAdd().select().open();
    await vi.runOnlyPendingTimersAsync();
    fixture.detectChanges();

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
        fixture.componentInstance.pipeTemplates = fixture.componentInstance.pipeTemplates.map((template) => ({
            ...template
        }));
        fixture.detectChanges();

        expect(warn.mock.calls.some(([message]) => String(message).startsWith('NG0956'))).toBe(false);
    } finally {
        warn.mockRestore();
    }
});
```

In `pipe-add.spec.ts`, inside `describe('addPipeFromTemplate')` (fake timers are enabled in its `beforeEach`):

```ts
it('should keep the added template marked when a template update reorders the templates', async () => {
    const pipeAdd = getPipeAdd();

    pipeAdd.select().open();
    await vi.runOnlyPendingTimersAsync();
    fixture.detectChanges();

    (document.querySelectorAll('.kbq-option')[0] as HTMLElement).click();
    await vi.runOnlyPendingTimersAsync();
    fixture.detectChanges();

    fixture.componentInstance.pipeTemplates = [
        { ...fixture.componentInstance.pipeTemplates[1] },
        { ...fixture.componentInstance.pipeTemplates[0] }
    ];
    fixture.detectChanges();

    pipeAdd.select().open();
    await vi.runOnlyPendingTimersAsync();
    fixture.detectChanges();

    const options = document.querySelectorAll<HTMLElement>('.kbq-option');

    expect(options[0].classList).not.toContain('kbq-selected');
    expect(options[1].classList).toContain('kbq-selected');
});
```

- [ ] **Step 2: Run the NG0956 tests to verify they fail**

Run: `npx vitest run packages/components/filter-bar/filters.spec.ts packages/components/filter-bar/pipe-add.spec.ts -t "should not warn NG0956"`
Expected: both FAIL — `console.warn` received `NG0956`.

- [ ] **Step 3: Change the track expressions**

In `filters.html:96`: `@for (filter of filteredOptions(); track filter) {` → `@for (filter of filteredOptions(); track $index) {`.
In `pipe-add.ts:49`: `@for (template of filterBar.pipeTemplates(); track template) {` → `@for (template of filterBar.pipeTemplates(); track $index) {`.

- [ ] **Step 4: Run the specs to verify they pass**

Run: `npx vitest run packages/components/filter-bar/filters.spec.ts packages/components/filter-bar/pipe-add.spec.ts`
Expected: PASS (full files), including the reorder test.

- [ ] **Step 5: Format, type-check specs and commit**

Run: `npx prettier --write packages/components/filter-bar/filters.spec.ts packages/components/filter-bar/pipe-add.spec.ts` then `yarn run check-spec-types`
Expected: exit code 0.

```bash
git add packages/components/filter-bar/filters.html packages/components/filter-bar/pipe-add.ts packages/components/filter-bar/filters.spec.ts packages/components/filter-bar/pipe-add.spec.ts
git commit -m "fix(filter-bar): track filter and pipe-template options by index (#DS-5568)"
```

---

### Task 6: Full verification

- [ ] **Step 1: Run all touched specs in full**

Run:

```bash
npx vitest run packages/components/select/select.component.spec.ts packages/components/list/list-selection.component.spec.ts packages/components/filter-bar/pipes/pipe-select.spec.ts packages/components/filter-bar/pipes/pipe-multi-select.spec.ts packages/components/filter-bar/pipes/pipe-date.spec.ts packages/components/filter-bar/pipes/pipe-datetime.spec.ts packages/components/filter-bar/filters.spec.ts packages/components/filter-bar/pipe-add.spec.ts
```

Expected: all files pass. If the full select spec exceeds the 10-minute foreground limit, run it alone with a larger timeout or in the background; do not skip it — the new effect runs in every select test.

- [ ] **Step 2: Lint, format and spell-check the touched files**

Run:

```bash
npx eslint packages/components/select/select.component.ts packages/components/select/select.component.spec.ts packages/components/list/list-selection.component.ts packages/components/list/list-selection.component.spec.ts packages/components/filter-bar/pipes/pipe-select.spec.ts packages/components/filter-bar/pipes/pipe-multi-select.spec.ts packages/components/filter-bar/pipes/pipe-date.spec.ts packages/components/filter-bar/pipes/pipe-datetime.spec.ts packages/components/filter-bar/filters.spec.ts packages/components/filter-bar/pipe-add.ts packages/components/filter-bar/pipe-add.spec.ts --max-warnings=0
npx prettier --check packages/components/select packages/components/list packages/components/filter-bar docs/superpowers/specs/2026-12-28-DS-5568-filter-bar-track-index-design.md docs/superpowers/plans/2026-12-28-DS-5568-filter-bar-track-index.md
npx cspell docs/superpowers/specs/2026-12-28-DS-5568-filter-bar-track-index-design.md docs/superpowers/plans/2026-12-28-DS-5568-filter-bar-track-index.md --unique
```

Expected: exit code 0 for all three.

- [ ] **Step 3: Confirm no public API changed**

Run: `git diff --stat main...HEAD -- packages/components/select/public-api.ts packages/components/list/public-api.ts packages/components/filter-bar/public-api.ts`
Expected: empty output (no public API files touched).
