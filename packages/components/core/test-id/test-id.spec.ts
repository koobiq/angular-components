import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { KBQ_TEST_ID_PREFIX, KbqTestId, KbqTestIdPrefix, kbqTestIdPrefixProvider } from './test-id';

@Component({
    selector: 'test-host',
    imports: [KbqTestId],
    template: `
        <div kbqTestId="sample-part"></div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestHost {}

@Component({
    selector: 'test-prefixed',
    imports: [KbqTestId, KbqTestIdPrefix],
    template: `
        <div kbqTestId="outer"></div>
        <div [kbqTestIdPrefix]="prefix()">
            <div kbqTestId="inner"></div>
            <div kbqTestIdPrefix="nested"><div kbqTestId="deep"></div></div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestPrefixed {
    readonly prefix = signal('orders');
}

const create = <T>(component: Type<T>): ComponentFixture<T> => {
    TestBed.configureTestingModule({ imports: [component] });

    const fixture = TestBed.createComponent(component);

    fixture.detectChanges();

    return fixture;
};

describe('KbqTestId', () => {
    it('uses the default prefix', () => {
        const fixture = create(TestHost);

        expect(fixture.nativeElement.querySelector('div').getAttribute('data-testid')).toBe('kbq-sample-part');
    });

    it('uses the provided prefix', () => {
        TestBed.configureTestingModule({ providers: [kbqTestIdPrefixProvider('app')] });

        const fixture = TestBed.createComponent(TestHost);

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('div').getAttribute('data-testid')).toBe('app-sample-part');
    });

    it('overrides the prefix for a subtree and picks the nearest one', () => {
        const fixture = create(TestPrefixed);

        expect(fixture.nativeElement.querySelector('[data-testid="kbq-outer"]')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('[data-testid="orders-inner"]')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('[data-testid="nested-deep"]')).not.toBeNull();
    });

    it('updates the attribute when the prefix changes', () => {
        const fixture = create(TestPrefixed);

        fixture.componentInstance.prefix.set('');

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('[data-testid="inner"]')).not.toBeNull();
    });

    it('allows overriding the root prefix signal', () => {
        const prefix = signal('custom');

        TestBed.configureTestingModule({
            imports: [TestHost],
            providers: [{ provide: KBQ_TEST_ID_PREFIX, useValue: prefix }]
        });

        const fixture = TestBed.createComponent(TestHost);

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('div').getAttribute('data-testid')).toBe('custom-sample-part');
    });
});
