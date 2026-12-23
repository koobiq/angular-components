import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KbqTestIdPrefix } from '@koobiq/components/core';
import { KbqTabsModule } from './tabs.module';

@Component({
    selector: 'test-tabs',
    imports: [KbqTabsModule, KbqTestIdPrefix],
    template: `
        <kbq-tab-group [kbqTestIdPrefix]="prefix()">
            <kbq-tab label="One">One</kbq-tab>
            <kbq-tab label="Two">Two</kbq-tab>
        </kbq-tab-group>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TestTabs {
    readonly prefix = signal('kbq');
}

describe('Tabs test ids', () => {
    it('marks internal controls and applies the prefix of the host', () => {
        const fixture = TestBed.createComponent(TestTabs);

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('[data-testid="kbq-tabs-next"]')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('[data-testid="kbq-tabs-previous"]')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('[data-testid="kbq-tabs-scroll-container"]')).not.toBeNull();

        fixture.componentInstance.prefix.set('orders');
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('[data-testid="orders-tabs-next"]')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('[data-testid="kbq-tabs-next"]')).toBeNull();
    });
});
