import type { Renderer2 } from '@angular/core';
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
import {
    kbqAttachDateTimeMaskCaretGuard,
    kbqCreateDateTimeMask,
    KbqDateTimeMaskController,
    kbqIsDateTimeMaskDigitKey,
    kbqResolveTimeFormat
} from './date-mask';

describe('kbqCreateDateTimeMask', () => {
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
    ])(
        'builds the date template from the adapter format and locale placeholder (%s)',
        (_name, format, placeholder, template) => {
            expect(kbqCreateDateTimeMask(format, 'date', placeholder).template).toBe(template);
        }
    );

    it('supports localized time placeholders including Turkmen seksek', () => {
        expect(kbqCreateDateTimeMask('HH:mm:ss', 'time', 'чч:мм:сс').template).toBe('чч:мм:сс');
        expect(kbqCreateDateTimeMask('HH:mm:ss', 'time', 'ss:mm:seksek').template).toBe('ss:mm:ss');
    });

    it('falls back to fallbackPlaceholder or adapter format tokens for free-text and reordered placeholders', () => {
        expect(kbqCreateDateTimeMask('HH:mm', 'time', 'Start time').template).toBe('hh:mm');
        expect(kbqCreateDateTimeMask('HH:mm', 'time', 'Время начала').template).toBe('hh:mm');
        expect(kbqCreateDateTimeMask('HH:mm', 'time', 'Время начала', 'чч:мм').template).toBe('чч:мм');
        expect(kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'Select start date').template).toBe('dd.mm.yyyy');
        expect(kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'Дата начала', 'дд.мм.гггг').template).toBe('дд.мм.гггг');
        expect(kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'yy.mm.dd', 'дд.мм.гггг').template).toBe('дд.мм.гггг');
        expect(kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'гггг.мм.дд', 'дд.мм.гггг').template).toBe('дд.мм.гггг');
        expect(kbqCreateDateTimeMask('HH:mm', 'time', 'мм:чч', 'чч:мм').template).toBe('чч:мм');
        expect(kbqCreateDateTimeMask('HH:mm', 'time', 'start/end').template).toBe('hh:mm');
    });

    it('removes and applies trailing placeholder characters like maskitoWithPlaceholder', () => {
        const mask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

        expect(mask.removePlaceholder('')).toBe('');
        expect(mask.removePlaceholder('дд.мм.гггг')).toBe('');
        expect(mask.removePlaceholder('2д.мм.гггг')).toBe('2');
        expect(mask.removePlaceholder('24.мм.гггг')).toBe('24');
        expect(mask.removePlaceholder('24.0м.гггг')).toBe('24.0');
        expect(mask.removePlaceholder('24.01.24гг')).toBe('24.01.24');
        expect(mask.removePlaceholder('24.01.2024')).toBe('24.01.2024');
        expect(mask.removePlaceholder('abc')).toBe('abc');

        expect(mask.applyPlaceholder('')).toBe('дд.мм.гггг');
        expect(mask.applyPlaceholder('24')).toBe('24.мм.гггг');
        expect(mask.applyPlaceholder('24.0')).toBe('24.0м.гггг');
        expect(mask.applyPlaceholder('24.01.2024')).toBe('24.01.2024');
        expect(mask.applyPlaceholder('abc')).toBe('abc');

        expect(mask.getCleanLength('дд.мм.гггг')).toBe(0);
        expect(mask.getCleanLength('24.0м.гггг')).toBe(4);
        expect(mask.getCleanLength('24.01.2024')).toBe(10);
    });

    it('maps digits and rejects placeholder holes inside isMaskedValue', () => {
        const mask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

        expect(mask.getCleanValue('')).toBe('');
        expect(mask.getCleanValue('2')).toBe('2');
        expect(mask.getCleanValue('240')).toBe('24.0');
        expect(mask.getCleanValue('24012024')).toBe('24.01.2024');
        expect(mask.getDigits('2д.мм.гггг')).toBe('2');
        expect(mask.isComplete('24.01.2024')).toBe(true);
        expect(mask.isComplete('24.01.202г')).toBe(false);
        expect(mask.isMaskedValue('24.0м.гггг')).toBe(true);
        expect(mask.isMaskedValue('2д.01.2024')).toBe(false);
        expect(mask.isMaskedValue('дд.01.2024')).toBe(false);

        const timeMask = kbqCreateDateTimeMask('HH:mm', 'time', 'hh:mm');

        expect(timeMask.isMaskedValue('1:30 pm')).toBe(false);
        expect(timeMask.isMaskedValue('1:0am')).toBe(false);
        expect(timeMask.isMaskedValue('12:3m')).toBe(true);
    });

    it('inserts digits with zero-padding, overwrite-replace, and range rejection for dates', () => {
        const mask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

        // Auto zero-pad first digit > max tens digit
        expect(mask.insertDigit('дд.мм.гггг', [0, 0], '9')).toEqual({
            value: '09.мм.гггг',
            cleanValue: '09',
            selection: [2, 2],
            rejected: false
        });

        // Typing into next segment skips the separator automatically
        expect(mask.insertDigit('09.мм.гггг', [2, 2], '5')).toEqual({
            value: '09.05.гггг',
            cleanValue: '09.05',
            selection: [5, 5],
            rejected: false
        });

        // Rejects invalid second digit (day 35, month 15, day 00)
        expect(mask.insertDigit('3д.мм.гггг', [1, 1], '5').rejected).toBe(true);
        expect(mask.insertDigit('0д.мм.гггг', [1, 1], '0').rejected).toBe(true);
        expect(mask.insertDigit('24.1м.гггг', [4, 4], '5').rejected).toBe(true);

        // Middle segment selection replaces without placeholder holes
        const afterFirst = mask.insertDigit('01.01.2020', [3, 5], '1');

        expect(afterFirst).toEqual({
            value: '01.10.2020',
            cleanValue: '01.10.2020',
            selection: [4, 4],
            rejected: false
        });

        const afterSecond = mask.insertDigit(afterFirst.value, afterFirst.selection, '2');

        expect(afterSecond).toEqual({
            value: '01.12.2020',
            cleanValue: '01.12.2020',
            selection: [5, 5],
            rejected: false
        });
    });

    it('inserts digits with zero-padding and range rejection for times', () => {
        const mask = kbqCreateDateTimeMask('HH:mm', 'time', 'чч:мм');

        expect(mask.insertDigit('чч:мм', [0, 0], '9')).toEqual({
            value: '09:мм',
            cleanValue: '09',
            selection: [2, 2],
            rejected: false
        });

        expect(mask.insertDigit('2ч:мм', [1, 1], '9').rejected).toBe(true);
        expect(mask.insertDigit('12:7м', [4, 4], '5').rejected).toBe(true);

        // Overwriting first digit of 19:00 with 2 clamps to 20:00 like Maskito
        expect(mask.insertDigit('19:00', [0, 0], '2')).toEqual({
            value: '20:00',
            cleanValue: '20:00',
            selection: [1, 1],
            rejected: false
        });
    });

    it('handles Backspace and Delete cleanly at the end and in the middle', () => {
        const dateMask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

        // Backspace across separator from end strips dangling separator and lands before it
        expect(dateMask.deleteBackward('09.0м.гггг', [4, 4])).toEqual({
            value: '09.мм.гггг',
            cleanValue: '09',
            selection: [2, 2],
            rejected: false
        });

        // Backspace in the middle replaces with 0 (Maskito createZeroPlaceholdersPreprocessor)
        expect(dateMask.deleteBackward('24.0м.гггг', [2, 2])).toEqual({
            value: '20.0м.гггг',
            cleanValue: '20.0',
            selection: [1, 1],
            rejected: false
        });

        // Delete at cleanLength boundary is a no-op and never enters placeholder
        expect(dateMask.deleteForward('24.мм.гггг', [2, 2])).toEqual({
            value: '24.мм.гггг',
            cleanValue: '24',
            selection: [2, 2],
            rejected: false
        });

        // Time middle Backspace replaces with 0 instead of shifting minutes into hours
        const timeMask = kbqCreateDateTimeMask('HH:mm', 'time', 'чч:мм');

        expect(timeMask.deleteBackward('12:34', [2, 2])).toEqual({
            value: '10:34',
            cleanValue: '10:34',
            selection: [1, 1],
            rejected: false
        });
    });

    it('handles separator key: zero-pads single digit, advances on filled, rejects on empty', () => {
        const dateMask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

        expect(dateMask.insertSeparator('дд.мм.гггг', [0, 0]).rejected).toBe(true);
        expect(dateMask.insertSeparator('2д.мм.гггг', [1, 1])).toEqual({
            value: '02.мм.гггг',
            cleanValue: '02',
            selection: [2, 2],
            rejected: false
        });
        expect(dateMask.insertSeparator('24.01.2024', [2, 2])).toEqual({
            value: '24.01.2024',
            cleanValue: '24.01.2024',
            selection: [3, 3],
            rejected: false
        });
        expect(dateMask.insertSeparator('24.01.2024', [0, 2])).toEqual({
            value: '24.01.2024',
            cleanValue: '24.01.2024',
            selection: [3, 3],
            rejected: false
        });

        const timeMask = kbqCreateDateTimeMask('HH:mm', 'time', 'чч:мм');

        expect(timeMask.insertSeparator('1ч:мм', [1, 1])).toEqual({
            value: '01:мм',
            cleanValue: '01',
            selection: [2, 2],
            rejected: false
        });
    });

    it('normalizes external browser input mutations (cut, mobile keyboard, full-width)', () => {
        const mask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

        // Mobile typing inserts digit before template
        expect(mask.normalizeInput('2дд.мм.гггг', [1, 1], true)).toEqual({
            value: '2д.мм.гггг',
            cleanValue: '2',
            selection: [1, 1],
            rejected: false
        });

        // Full-width digit on mobile
        expect(mask.normalizeInput('９дд.мм.гггг', [1, 1], true)).toEqual({
            value: '09.мм.гггг',
            cleanValue: '09',
            selection: [2, 2],
            rejected: false
        });

        // Cut of middle segment
        expect(mask.normalizeInput('24..2024', [3, 3], true)).toEqual({
            value: '24.01.2024',
            cleanValue: '24.01.2024',
            selection: [3, 3],
            rejected: false
        });

        // Cut of trailing segment
        expect(mask.normalizeInput('24.01.', [6, 6], true)).toEqual({
            value: '24.01.гггг',
            cleanValue: '24.01',
            selection: [5, 5],
            rejected: false
        });

        // Fast-path single digit above tens max zero-pads instead of trapping the user
        expect(mask.normalizeInput('9', [1, 1], true)).toEqual({
            value: '09.мм.гггг',
            cleanValue: '09',
            selection: [2, 2],
            rejected: false
        });

        const timeMask = kbqCreateDateTimeMask('HH:mm', 'time', 'чч:мм');

        expect(timeMask.normalizeInput('12:7', [4, 4], true)).toEqual({
            value: '12:07',
            cleanValue: '12:07',
            selection: [5, 5],
            rejected: false
        });

        // Placeholder letter typed on mobile keyboard before caret is rejected
        expect(mask.normalizeInput('2дд.мм.гггг', [2, 2], true)).toEqual({
            value: '2д.мм.гггг',
            cleanValue: '2',
            selection: [1, 1],
            rejected: true
        });

        // Middle placeholder hole is normalized without keeping template characters inside digits
        const holeNormalized = mask.normalizeInput('2д.01.2024', [10, 10], true);

        expect(holeNormalized.cleanValue).not.toContain('д');
        expect(holeNormalized.rejected).toBe(true);

        // Cut across a separator does not clamp the year into the month slot
        const crossSepCut = mask.normalizeInput('21.2024', [1, 1], true);

        expect(crossSepCut.cleanValue).toBe('21.02.024');

        // Full-width separators are normalized for both date and time masks
        expect(mask.normalizeInput('24．01．2024', [10, 10], true)).toEqual({
            value: '24.01.2024',
            cleanValue: '24.01.2024',
            selection: [10, 10],
            rejected: false
        });

        const slashMask = kbqCreateDateTimeMask('dd/MM/yyyy', 'date', 'dd/mm/yyyy');

        expect(slashMask.normalizeInput('24／01／2024', [10, 10], true)).toEqual({
            value: '24/01/2024',
            cleanValue: '24/01/2024',
            selection: [10, 10],
            rejected: false
        });
    });

    it('rejects out-of-range complete segments in normalizeInput without silently clamping them', () => {
        const timeMask = kbqCreateDateTimeMask('HH:mm', 'time', 'чч:мм');

        expect(timeMask.normalizeInput('99:99', [5, 5], true)).toEqual({
            value: '99:99',
            cleanValue: '99:99',
            selection: [5, 5],
            rejected: true
        });

        const dateMask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

        expect(dateMask.normalizeInput('31.13.2026', [10, 10], true)).toEqual({
            value: '31.13.2026',
            cleanValue: '31.13.2026',
            selection: [10, 10],
            rejected: true
        });

        expect(dateMask.normalizeInput('00.01.2026', [10, 10], true)).toEqual({
            value: '00.01.2026',
            cleanValue: '00.01.2026',
            selection: [10, 10],
            rejected: true
        });

        expect(dateMask.normalizeInput('24.13.', [6, 6], true)).toEqual({
            value: '24.13.гггг',
            cleanValue: '24.13',
            selection: [5, 5],
            rejected: true
        });
    });

    it('accepts a single-character segment and range-checks its only digit', () => {
        const mask = kbqCreateDateTimeMask('d.M.yyyy', 'date');

        expect(mask.segments.map((segment) => segment.end - segment.start)).toEqual([1, 1, 4]);
        expect(mask.insertDigit('', [0, 0], '5').rejected).toBe(false);
        expect(mask.insertDigit('5.m.yyyy', [2, 2], '3').cleanValue).toBe('5.3');
        expect(mask.insertDigit('', [0, 0], '0').rejected).toBe(true);
    });

    it('stops a bulk digit run at the first rejected digit instead of shifting the rest', () => {
        const mask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

        expect(mask.normalizeInput('35012024', [8, 8], true)).toEqual({
            value: '3д.мм.гггг',
            cleanValue: '3',
            selection: [1, 1],
            rejected: true
        });
    });

    it('matches full-width separator keys in KbqDateTimeMaskController', () => {
        const mask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');
        const controller = new KbqDateTimeMaskController(mask, {
            element: document.createElement('input'),
            renderer: {} as never,
            ngZone: { runOutsideAngular: <T>(fn: () => T) => fn() } as never,
            isFocused: () => false,
            isReadOnly: () => false,
            isDisabled: () => false,
            setViewValue: () => undefined,
            setSelection: () => undefined,
            onInput: () => undefined,
            onIncorrectInput: () => undefined,
            restoreReadOnly: () => undefined,
            defer: (work) => work(),
            runDeferred: () => undefined
        });

        expect(controller.isSeparatorKey('．', '.')).toBe(true);
        expect(controller.isSeparatorKey('／', '/')).toBe(true);
        expect(controller.isSeparatorKey('：', ':')).toBe(true);
        expect(controller.isSeparatorKey('/', '.')).toBe(false);
    });

    it('finds segments and next segment', () => {
        const mask = kbqCreateDateTimeMask('HH:mm:ss', 'time', 'чч:мм:сс');
        const minutes = mask.getSegmentAt(4);

        expect(minutes?.kind).toBe('minutes');
        expect(mask.getNextSegment(minutes!)?.kind).toBe('seconds');
    });
});

describe('KbqDateTimeMaskController', () => {
    /** The dom subset `attach()` and the filler need; jsdom backs the created elements. */
    const makeRenderer = (): Renderer2 =>
        ({
            listen: (node: Node, event: string, handler: (e: Event) => void) => {
                node.addEventListener(event, handler);

                return () => node.removeEventListener(event, handler);
            },
            createElement: (name: string) => document.createElement(name),
            addClass: (element: Element, klass: string) => element.classList.add(klass),
            setAttribute: (element: Element, name: string, value: string) => element.setAttribute(name, value),
            appendChild: (parent: Node, child: Node) => parent.appendChild(child),
            insertBefore: (parent: Node, child: Node, ref: Node | null) => parent.insertBefore(child, ref)
        }) as unknown as Renderer2;

    const setup = (initialValue: string, parent: HTMLElement = document.body) => {
        const mask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');
        const input = document.createElement('input');

        parent.appendChild(input);

        const state = { readonly: false, disabled: false };
        const controller = new KbqDateTimeMaskController(mask, {
            element: input,
            renderer: makeRenderer(),
            ngZone: { runOutsideAngular: <T>(fn: () => T) => fn() } as never,
            isFocused: () => document.activeElement === input,
            isReadOnly: () => state.readonly,
            isDisabled: () => state.disabled,
            setViewValue: (value: string) => {
                input.value = value;
            },
            setSelection: (start: number, end: number) => input.setSelectionRange(start, end),
            onInput: () => undefined,
            onIncorrectInput: () => undefined,
            restoreReadOnly: () => undefined,
            defer: (work) => work(),
            runDeferred: () => undefined
        });
        const detach = controller.attach();

        input.value = initialValue;
        input.focus();

        return { controller, input, state, detach: () => detach() };
    };

    const pressUndo = (input: HTMLInputElement) => {
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, cancelable: true }));
    };

    it('blocks undo and redo while the field is read-only or disabled', () => {
        const { controller, input, state, detach } = setup('дд.мм.гггг');

        controller.insertDigit('1');
        expect(input.value).toBe('1д.мм.гггг');

        state.readonly = true;
        pressUndo(input);
        expect(input.value).toBe('1д.мм.гггг');

        state.readonly = false;
        state.disabled = true;
        pressUndo(input);
        expect(input.value).toBe('1д.мм.гггг');

        state.disabled = false;
        pressUndo(input);
        expect(input.value).toBe('дд.мм.гггг');

        detach();
        input.remove();
    });

    it('drops the undo stack on resetHistory, so nothing restores over a programmatic write', () => {
        const { controller, input, detach } = setup('дд.мм.гггг');

        controller.insertDigit('1');
        controller.resetHistory();
        pressUndo(input);

        expect(input.value).toBe('1д.мм.гггг');

        detach();
        input.remove();
    });

    it('accepts digits of every supported numeral system as key input', () => {
        expect(kbqIsDateTimeMaskDigitKey('5')).toBe(true);
        expect(kbqIsDateTimeMaskDigitKey('５')).toBe(true);
        expect(kbqIsDateTimeMaskDigitKey('٥')).toBe(true);
        expect(kbqIsDateTimeMaskDigitKey('۵')).toBe(true);
        expect(kbqIsDateTimeMaskDigitKey('a')).toBe(false);
        expect(kbqIsDateTimeMaskDigitKey('--')).toBe(false);
    });

    it('keeps the template out of a script-called checkValidity and restores it after', () => {
        const form = document.createElement('form');

        document.body.appendChild(form);

        const { input, detach } = setup('дд.мм.гггг', form);

        input.required = true;

        expect(input.checkValidity()).toBe(false);
        expect(input.value).toBe('дд.мм.гггг');

        detach();
        input.remove();
    });

    it('strips the template on a submit-button click and puts it back afterwards', async () => {
        const form = document.createElement('form');
        const button = document.createElement('button');

        button.type = 'submit';
        form.appendChild(button);
        document.body.appendChild(form);
        form.addEventListener('submit', (event) => event.preventDefault());

        const { input, detach } = setup('дд.мм.гггг', form);

        expect(input.value).toBe('дд.мм.гггг');

        button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(input.value).toBe('');

        await new Promise((resolve) => setTimeout(resolve, 10));
        expect(input.value).toBe('дд.мм.гггг');

        detach();
        input.remove();
        form.remove();
    });
});

describe('kbqAttachDateTimeMaskCaretGuard', () => {
    it('clamps selection to cleanLength on selectionchange, focus, and mouseup', () => {
        const input = document.createElement('input');

        document.body.appendChild(input);
        const mask = kbqCreateDateTimeMask('dd.MM.yyyy', 'date', 'дд.мм.гггг');

        input.value = '24.0м.гггг';
        const detach = kbqAttachDateTimeMaskCaretGuard(input, () => mask.getCleanLength(input.value));

        input.focus();
        input.setSelectionRange(0, 10);
        document.dispatchEvent(new Event('selectionchange'));
        expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);

        // Defers clamp while pointer is down, then clamps on mouseup
        input.dispatchEvent(new MouseEvent('mousedown'));
        input.setSelectionRange(1, 9);
        document.dispatchEvent(new Event('selectionchange'));
        expect([input.selectionStart, input.selectionEnd]).toEqual([1, 9]);

        document.dispatchEvent(new MouseEvent('mouseup'));
        expect([input.selectionStart, input.selectionEnd]).toEqual([1, 4]);

        // Resets pointer state on dragstart so subsequent keyboard selectionchange still clamps
        input.dispatchEvent(new MouseEvent('mousedown'));
        input.dispatchEvent(new Event('dragstart'));
        input.setSelectionRange(0, 10);
        document.dispatchEvent(new Event('selectionchange'));
        expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);

        detach();
        input.remove();
    });

    it('attaches document listeners only while focused or during a pointer drag', () => {
        const addSpy = vi.spyOn(document, 'addEventListener');
        const removeSpy = vi.spyOn(document, 'removeEventListener');
        const input = document.createElement('input');

        document.body.appendChild(input);
        const detach = kbqAttachDateTimeMaskCaretGuard(input, () => 0);

        expect(addSpy).not.toHaveBeenCalledWith('selectionchange', expect.any(Function), expect.anything());
        expect(addSpy).not.toHaveBeenCalledWith('mouseup', expect.any(Function), expect.anything());
        expect(addSpy).not.toHaveBeenCalledWith('pointercancel', expect.any(Function), expect.anything());

        input.focus();
        expect(addSpy).toHaveBeenCalledWith('selectionchange', expect.any(Function), expect.anything());

        input.dispatchEvent(new MouseEvent('mousedown'));
        expect(addSpy).toHaveBeenCalledWith('mouseup', expect.any(Function), expect.anything());
        expect(addSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function), expect.anything());

        document.dispatchEvent(new MouseEvent('mouseup'));
        expect(removeSpy).toHaveBeenCalledWith('mouseup', expect.any(Function));
        expect(removeSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function));

        input.blur();
        expect(removeSpy).toHaveBeenCalledWith('selectionchange', expect.any(Function));

        detach();
        input.remove();
        addSpy.mockRestore();
        removeSpy.mockRestore();
    });

    it('attaches on a DOM that has no getRootNode', () => {
        const input = document.createElement('input');

        Object.defineProperty(input, 'getRootNode', { value: undefined });
        document.body.appendChild(input);

        const detach = kbqAttachDateTimeMaskCaretGuard(input, () => 0);

        expect(detach).toEqual(expect.any(Function));
        detach();
        input.remove();
    });
});

describe('kbqResolveTimeFormat', () => {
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

    it('returns fallbacks when variables are undefined', () => {
        expect(kbqResolveTimeFormat(undefined, false)).toBe('HH:mm');
        expect(kbqResolveTimeFormat(undefined, true)).toBe('HH:mm:ss');
    });

    it('drops a seconds run when seconds are not requested', () => {
        expect(kbqResolveTimeFormat({ TIME: 'HH:mm:ss' }, false)).toBe('HH:mm');
        expect(kbqResolveTimeFormat({ TIME: 'HH.mm.ss' }, false)).toBe('HH.mm');
        expect(kbqResolveTimeFormat({ TIME: 'HHmmss' }, false)).toBe('HHmm');
    });

    it('falls back to HH:mm and ss for non-numeric or single-character formats', () => {
        expect(kbqResolveTimeFormat({ TIME: 'h:mm a' }, false)).toBe('HH:mm');
        expect(kbqResolveTimeFormat({ TIME: 'hh:mm a' }, true)).toBe('HH:mm:ss');
        expect(kbqResolveTimeFormat({ TIME: 'H:mm' }, false)).toBe('HH:mm');
        expect(kbqResolveTimeFormat({ TIME: 'HH:mm', SECONDS: 's' }, true)).toBe('HH:mm:ss');
        expect(kbqResolveTimeFormat({ TIME: 'HH:mm', SECONDS: 'sec' }, true)).toBe('HH:mm:ss');
        expect(kbqResolveTimeFormat({ TIME: 'hh:mm' }, false)).toBe('HH:mm');
        expect(kbqResolveTimeFormat({ TIME: 'HH:MM' }, false)).toBe('HH:mm');
        expect(kbqResolveTimeFormat({ TIME: 'HH:mm:SS' }, true)).toBe('HH:mm:ss');
    });
});
