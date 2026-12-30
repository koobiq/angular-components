import { fakeAsync, flush, TestBed } from '@angular/core/testing';
import {
    KBQ_LOCALE_DATA,
    KBQ_LOCALE_ID,
    KBQ_LOCALE_SERVICE,
    KbqFormattersModule,
    KbqLocaleService,
    KbqRoundDecimalPipe
} from '@koobiq/components/core';

describe('KbqRoundDecimalPipe', () => {
    let pipe: KbqRoundDecimalPipe;
    let localeService: KbqLocaleService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqFormattersModule],
            providers: [
                { provide: KBQ_LOCALE_ID, useValue: 'ru-RU' },
                { provide: KBQ_LOCALE_SERVICE, useClass: KbqLocaleService, deps: [KBQ_LOCALE_ID, KBQ_LOCALE_DATA] }
            ]
        }).compileComponents();

        pipe = TestBed.inject(KbqRoundDecimalPipe);
        localeService = TestBed.inject(KBQ_LOCALE_SERVICE);
    });

    it('should round number', () => {
        const tenThousand = 10000;

        expect(pipe.transform(tenThousand)).toBe('10 К');
    });

    it('should switch rounding options with localization change', fakeAsync(() => {
        const tenThousand = 10000;

        const roundedWithDefaultLocale = pipe.transform(tenThousand);

        localeService.setLocale('en-US');
        flush();

        expect(pipe.transform(tenThousand)).not.toEqual(roundedWithDefaultLocale);
        expect(pipe.transform(tenThousand)).toBe('10K');
    }));

    it('should handle intervals in latin numbers', fakeAsync(() => {
        localeService.setLocale('en-US');
        flush();

        const betweenOneAndThousand = 152;
        const betweenThousandAndTenThousand = 1515;
        const betweenThousandAndTenThousandRounded = 2049;
        const betweenTenThousandAndMillion = 152352;
        const betweenMillionAndAndTenMillion = 1.034 * 1e6;
        const betweenTenMillionsAndBillion = 10.434 * 1e6;

        expect(pipe.transform(betweenOneAndThousand)).toEqual('152');
        expect(pipe.transform(betweenThousandAndTenThousand)).toEqual('2K');
        expect(pipe.transform(betweenTenThousandAndMillion)).toEqual('152K');
        expect(pipe.transform(betweenMillionAndAndTenMillion)).toEqual('1.0M');
        expect(pipe.transform(betweenTenMillionsAndBillion)).toEqual('10M');

        ['ru-RU', 'en-US', 'es-LA', 'pt-BR'].forEach((locale) => {
            localeService.setLocale(locale);
            flush();

            const units = [
                localeService.current.formatters.number.rounding.separator,
                localeService.current.formatters.number.rounding.thousand,
                localeService.current.formatters.number.rounding.million,
                localeService.current.formatters.number.rounding.billion,
                localeService.current.formatters.number.rounding.trillion
            ];

            expect(pipe.transform(betweenOneAndThousand)).toEqual(betweenOneAndThousand.toLocaleString(locale));

            const isNumberWithFraction =
                !units.includes(pipe.transform(betweenThousandAndTenThousandRounded)[1]) &&
                Number.isNaN(+pipe.transform(betweenThousandAndTenThousandRounded)[1]);

            expect(isNumberWithFraction).toBeTruthy();

            expect(units.includes(pipe.transform(betweenTenThousandAndMillion)[3])).toBeTruthy();

            expect(!units.includes(pipe.transform(betweenMillionAndAndTenMillion)[1])).toBeTruthy();

            expect(units.includes(pipe.transform(betweenTenMillionsAndBillion)[2])).toBeTruthy();
        });
    }));

    /*
     * 2 * 10^3 - number in the interval of [1500...2500)
     * 2,0 * 10^3 - number in the interval of [1950...2050)
     */
    it('should handle 2k and 2,0k case', fakeAsync(() => {
        localeService.setLocale('en-US');
        flush();

        expect(pipe.transform(1051)).toBe('1K');
        expect(pipe.transform(1499)).toBe('1K');
        expect(pipe.transform(1515)).toBe('2K');
        expect(pipe.transform(2015)).toBe('2.0K');

        expect(pipe.transform(2800)).toBe('3K');
        expect(pipe.transform(1750)).toBe('2K');
    }));

    it('should carry a rounded tenth of 10 into the integer part in every locale', () => {
        // tk-TM keeps an empty fraction separator on these lines (fixed separately in #DS-5831).
        const cases: [string, string[]][] = [
            ['ru-RU', ['2,0 М', '2,0 B', '10,0 B']],
            ['en-US', ['2.0M', '2.0B', '10.0B']],
            ['es-LA', ['2,0M', '2,0MRD', '10,0MRD']],
            ['pt-BR', ['2,0 mi', '2,0 bi', '10,0 bi']]
        ];
        const values = [1_990_000, 1_990_000_000, 9_999_999_999];

        for (const [locale, expected] of cases) {
            expect(values.map((value) => pipe.transform(value, locale))).toEqual(expected);

            localeService.setLocale(locale);

            expect(values.map((value) => pipe.transform(value))).toEqual(expected);
        }
    });

    it('should round tenth boundaries in en-US', () => {
        expect(pipe.transform(1_949_999, 'en-US')).toBe('1.9M');
        expect(pipe.transform(1_950_000, 'en-US')).toBe('2.0M');
        expect(pipe.transform(9_999_999, 'en-US')).toBe('10.0M');
        expect(pipe.transform(1_950_000_000, 'en-US')).toBe('2.0B');
        expect(pipe.transform(9_950_000_000, 'en-US')).toBe('10.0B');
    });
});
