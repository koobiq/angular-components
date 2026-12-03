import { ChangeDetectionStrategy, Component, forwardRef, input, ViewEncapsulation } from '@angular/core';
import { KBQ_GROUP_OPTION, KBQ_TITLE_TEXT_REF, KbqOption } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqSelectModule } from '@koobiq/components/select';

type ExampleUser = {
    id: string;
    name: string;
    email: string;
    disabled?: boolean;
};

@Component({
    selector: 'example-user-option',
    imports: [KbqIconModule],
    template: `
        <i kbq-icon="kbq-user_16" color="contrast"></i>
        <span #kbqTitleText class="kbq-option-text">
            <div>{{ user().name }}</div>
            <div class="kbq-option-caption">{{ user().email }}</div>
        </span>
    `,
    providers: [
        { provide: KbqOption, useExisting: forwardRef(() => UserOption) },
        { provide: KBQ_TITLE_TEXT_REF, useExisting: forwardRef(() => UserOption) },
        { provide: KBQ_GROUP_OPTION, useExisting: forwardRef(() => UserOption) }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class UserOption extends KbqOption {
    readonly user = input.required<ExampleUser>();

    override get value(): string {
        return this.user().id;
    }

    override get viewValue(): string {
        return this.user().name;
    }
}

/**
 * @title Select custom option
 */
@Component({
    selector: 'select-custom-option-example',
    imports: [KbqSelectModule, UserOption],
    template: `
        <kbq-form-field>
            <kbq-select multilineOptions [value]="selected">
                @for (user of users; track user.id) {
                    <example-user-option [user]="user" [disabled]="user.disabled" />
                }
            </kbq-select>
        </kbq-form-field>
    `,
    styles: `
        :host {
            display: flex;
            justify-content: center;
            padding: var(--kbq-size-l);
        }

        .kbq-form-field {
            width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SelectCustomOptionExample {
    readonly users: ExampleUser[] = [
        { id: 'alice', name: 'Alice Johnson', email: 'alice@example.com' },
        { id: 'bob', name: 'Bob Smith', email: 'bob@example.com' },
        { id: 'carol', name: 'Carol Lee', email: 'carol@example.com', disabled: true }
    ];
    readonly selected = 'alice';
}
