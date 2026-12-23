import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KbqTestIdPrefix } from '@koobiq/components/core';
import { KbqSelectModule } from './select.module';

@Component({
    selector: 'test-select',
    imports: [KbqSelectModule, KbqTestIdPrefix],
    template: `
        <kbq-select [kbqTestIdPrefix]="prefix()">
            <kbq-option value="one">One</kbq-option>
        </kbq-select>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestSelect {
    readonly prefix = signal('orders');
}

describe('Select test ids', () => {
    it('applies the host prefix to the trigger and to the overlay panel', () => {
        const fixture = TestBed.createComponent(TestSelect);
        const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

        fixture.detectChanges();

        const trigger = fixture.nativeElement.querySelector('[data-testid="orders-select-trigger"]') as HTMLElement;

        expect(trigger).not.toBeNull();

        trigger.click();
        fixture.detectChanges();

        expect(overlayContainer.querySelector('[data-testid="orders-select-panel"]')).not.toBeNull();
        expect(overlayContainer.querySelector('[data-testid="kbq-select-panel"]')).toBeNull();
    });
});
