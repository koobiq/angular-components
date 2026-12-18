import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    plan: string;
    plans: { starter: string; basic: string; extended: string; enterprise: string };
    retention: string;
    formatDays: (days: number) => string;
    hint: (limit: number) => string;
    error: (limit: number) => string;
    save: string;
    savedTitle: string;
    savedCaption: (plan: string, duration: string) => string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        plan: 'Тариф',
        plans: { starter: 'Стартовый', basic: 'Базовый', extended: 'Расширенный', enterprise: 'Корпоративный' },
        retention: 'Хранение событий',
        formatDays: new Intl.NumberFormat('ru-RU', { style: 'unit', unit: 'day', unitDisplay: 'long' }).format,
        hint: (limit) => `Срок хранения по тарифу — до ${limit} дней.`,
        error: (limit) => `Выберите срок хранения не больше ${limit} дней.`,
        save: 'Сохранить',
        savedTitle: 'Настройки сохранены',
        savedCaption: (plan, duration) => `Тариф «${plan}», хранение событий — ${duration}.`
    },
    'en-US': {
        plan: 'Plan',
        plans: { starter: 'Starter', basic: 'Basic', extended: 'Extended', enterprise: 'Enterprise' },
        retention: 'Event retention',
        formatDays: new Intl.NumberFormat('en-US', { style: 'unit', unit: 'day', unitDisplay: 'long' }).format,
        hint: (limit) => `This plan lets you retain events for up to ${limit} days.`,
        error: (limit) => `Choose a retention period of ${limit} days or less for this plan.`,
        save: 'Save',
        savedTitle: 'Settings saved',
        savedCaption: (plan, duration) => `${plan} plan, ${duration} of event retention.`
    }
};
