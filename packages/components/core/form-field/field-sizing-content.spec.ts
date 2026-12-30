import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { KbqFieldSizingContent } from './field-sizing-content';

const createComponent = <T>(component: Type<T>): ComponentFixture<T> => {
    TestBed.configureTestingModule({ imports: [component] }).compileComponents();
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const getInputNativeElement = ({ debugElement }: ComponentFixture<unknown>): HTMLInputElement => {
    return debugElement.query(By.directive(KbqFieldSizingContent)).nativeElement;
};

@Component({
    selector: 'test-field-sizing-content',
    imports: [KbqFieldSizingContent],
    template: `
        <input kbqFieldSizingContent />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TestFieldSizingContent {}

describe(KbqFieldSizingContent.name, () => {
    it('should apply kbq-field-sizing-content class', () => {
        vi.spyOn(CSS, 'supports').mockReturnValue(false);

        const fixture = createComponent(TestFieldSizingContent);
        const input = getInputNativeElement(fixture);

        expect(input.classList).toContain('kbq-field-sizing-content');
    });

    it('should use native field-sizing when browser supports it', () => {
        vi.spyOn(CSS, 'supports').mockReturnValue(true);

        const fixture = createComponent(TestFieldSizingContent);
        const input = getInputNativeElement(fixture);

        expect((input.style as CSSStyleDeclaration & { fieldSizing: string }).fieldSizing).toBe('content');
    });

    it('should apply field-sizing: content on host creation before afterNextRender', () => {
        vi.spyOn(CSS, 'supports').mockReturnValue(false);
        TestBed.configureTestingModule({ imports: [TestFieldSizingContent] });

        const fixture = TestBed.createComponent(TestFieldSizingContent);
        const input = getInputNativeElement(fixture);

        expect(input.getAttribute('style')).toContain('field-sizing: content');
    });
});
