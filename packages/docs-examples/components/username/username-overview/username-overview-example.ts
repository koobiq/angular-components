import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type KbqUserInfo, KbqUsername } from '@koobiq/components/username';

/**
 * @title Username overview
 */
@Component({
    selector: 'username-overview-example',
    imports: [KbqUsername],
    template: `
        <kbq-username [userInfo]="userInfo" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-row'
    }
})
export class UsernameOverviewExample {
    userInfo: KbqUserInfo = {
        firstName: 'Maxwell',
        middleName: 'Alan',
        lastName: 'Root',
        login: 'mroot',
        site: 'corp'
    };
}
