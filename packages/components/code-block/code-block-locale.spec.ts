import { TestBed } from '@angular/core/testing';
import { ruRULocaleData } from '@koobiq/components/core';

// Keep this test outside the main spec so the component is first imported after locale setup.
it('keeps the built-in link label when the active locale is customized before lazy loading', async () => {
    const locale = ruRULocaleData.codeBlock;
    const label = locale.copyLineLinkTooltip;

    try {
        delete locale.copyLineLinkTooltip;
        const { KbqCodeBlock } = await import('./code-block');
        const fixture = TestBed.createComponent(KbqCodeBlock);

        fixture.componentRef.setInput('files', [{ content: 'one' }]);
        fixture.componentRef.setInput('lineLink', () => '#L1');
        fixture.detectChanges();
        await fixture.whenStable();

        const button: HTMLButtonElement = fixture.nativeElement.querySelector('.kbq-code-block__line-link');

        expect(button.getAttribute('aria-label')).toBe('Скопировать ссылку');
    } finally {
        locale.copyLineLinkTooltip = label;
    }
}, 15_000);
