import {
    type AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    effect,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { KbqHighlightBackgroundPipe, tokenizeSearchQuery } from '@koobiq/components/core';
import { type KbqFilter, KbqFilterBarModule, type KbqPipeTemplate, KbqPipeTypes } from '@koobiq/components/filter-bar';
import {
    kbqBuildUsernameText,
    kbqInjectUsernameFormatter,
    type KbqUserInfo,
    KbqUsernameModule
} from '@koobiq/components/username';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const USERS: KbqUserInfo[] = [
    { firstName: 'Maxwell', middleName: 'Alan', lastName: 'Root', login: 'mroot', site: 'corp' },
    { firstName: 'Alice', middleName: 'Marie', lastName: 'Stone', login: 'astone' },
    { firstName: 'Robert', lastName: 'Green', login: 'rgreen', site: 'dev' },
    { firstName: 'Elena', middleName: 'Vera', lastName: 'Fox', login: 'efox' },
    { firstName: 'Madonna', login: 'madonna', site: 'corp' }
];

/**
 * @title Username filter bar option
 */
@Component({
    selector: 'username-filter-bar-option-example',
    imports: [KbqFilterBarModule, KbqUsernameModule, KbqHighlightBackgroundPipe],
    template: `
        <kbq-filter-bar [pipeTemplates]="pipeTemplates" [(filter)]="activeFilter">
            @for (pipe of activeFilter.pipes; track pipe) {
                <ng-container *kbqPipe="pipe" />
            }
        </kbq-filter-bar>

        <ng-template #userOption let-pipe let-option="option">
            @let keywords = tokenizeSearchQuery(pipe.searchControl.value ?? '');

            <kbq-username>
                <kbq-username-custom-view>
                    @let fullName = option.value | kbqUsername;
                    <span kbqUsernamePrimary [innerHTML]="fullName | kbqHighlightBackground: keywords : true"></span>

                    @if (option.value?.login) {
                        <span kbqUsernameSecondary>
                            <span [innerHTML]="option.value.login | kbqHighlightBackground: keywords : true"></span>
                            @if (option.value.site) {
                                <span
                                    kbqUsernameSecondaryHint
                                    [innerHTML]="
                                        '(' + option.value.site + ')' | kbqHighlightBackground: keywords : true
                                    "
                                ></span>
                            }
                        </span>
                    }
                </kbq-username-custom-view>
            </kbq-username>
        </ng-template>
    `,
    styles: `
        kbq-filter-bar {
            width: auto;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-row'
    }
})
export class UsernameFilterBarOptionExample implements AfterViewInit {
    private readonly formatUsername = kbqInjectUsernameFormatter();

    private readonly userOptionTemplate = viewChild<TemplateRef<any>>('userOption');

    protected readonly t = injectTranslation(TRANSLATIONS);
    activeFilter: KbqFilter = {
        name: '',
        readonly: false,
        disabled: false,
        changed: false,
        saved: false,
        pipes: [
            {
                name: this.t().assignee,
                type: KbqPipeTypes.Select,
                value: null,
                search: true,
                cleanable: true,
                removable: false,
                disabled: false
            }
        ]
    };
    pipeTemplates: KbqPipeTemplate[] = [];
    protected readonly tokenizeSearchQuery = tokenizeSearchQuery;

    constructor() {
        effect(() => {
            const assignee = this.t().assignee;

            this.activeFilter.pipes[0]!.name = assignee;

            if (this.pipeTemplates.length) {
                this.pipeTemplates[0]!.name = assignee;
            }
        });
    }

    ngAfterViewInit(): void {
        this.pipeTemplates = [
            {
                name: this.t().assignee,
                type: KbqPipeTypes.Select,
                values: USERS.map((user) => ({
                    name: kbqBuildUsernameText(
                        { name: this.formatUsername(user), login: user.login, site: user.site },
                        { formatSite: (s) => s }
                    ),
                    value: user,
                    id: user.login
                })),
                valueTemplate: this.userOptionTemplate(),
                cleanable: true,
                removable: false,
                disabled: false
            }
        ];
    }
}
