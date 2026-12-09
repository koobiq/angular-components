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
import { kbqCreateDateTimeMask, kbqResolveTimeFormat } from './date-mask';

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
        expect(mask.getDigitIndexAt(0)).toBe(0);
        expect(mask.getDigitIndexAt(1)).toBe(1);
        expect(mask.getDigitIndexAt(2)).toBe(2);
        expect(mask.getDigitIndexAt(3)).toBe(2);
        expect(mask.getDigitIndexAt(4)).toBe(3);
        expect(mask.getDigitIndexAt(5)).toBe(4);
        expect(mask.getPositionAtDigitIndex(0)).toBe(0);
        expect(mask.getPositionAtDigitIndex(1)).toBe(1);
        expect(mask.getPositionAtDigitIndex(2)).toBe(3);
        expect(mask.getPositionAtDigitIndex(3)).toBe(4);
        expect(mask.getPositionAtDigitIndex(4)).toBe(6);
        expect(mask.getPositionAtDigitIndex(5)).toBe(7);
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

    it('does not duplicate seconds when TIME already contains a seconds segment', () => {
        expect(kbqResolveTimeFormat({ TIME: 'HH:mm:ss' }, true)).toBe('HH:mm:ss');
    });
});
