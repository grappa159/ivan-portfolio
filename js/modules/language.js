import { translations } from '../data/translations.js';

const STORAGE_KEY = 'ivan-portfolio-language';

export function getCurrentLanguage() {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'ru';
}

export function applyLanguage(language, callbacks = {}) {
    const active = translations[language] ? language : 'ru';
    const dictionary = translations[active];

    document.documentElement.lang = active;
    document.title = active === 'ru'
        ? 'Иван — AI Developer и специалист по автоматизации'
        : 'Ivan — AI Developer and Automation Specialist';

    document.querySelectorAll('[data-i18n]').forEach((element) => {
        const key = element.dataset.i18n;
        if (dictionary[key]) element.innerHTML = dictionary[key];
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((element) => {
        const key = element.dataset.i18nAria;
        if (dictionary[key]) element.setAttribute('aria-label', dictionary[key]);
    });

    document.querySelectorAll('[data-lang-option]').forEach((option) => {
        const isActive = option.dataset.langOption === active;
        option.classList.toggle('is-active', isActive);
    });

    const switcher = document.querySelector('.language-switch');
    if (switcher) {
        switcher.dataset.language = active;
        switcher.setAttribute('aria-label', active === 'ru'
            ? 'Переключить язык на английский'
            : 'Switch language to Russian');
    }

    callbacks.onChange?.(active);
    window.dispatchEvent(new CustomEvent('language:changed', {
        detail: { language: active }
    }));
}

export function initLanguage(callbacks = {}) {
    const initial = getCurrentLanguage();
    applyLanguage(initial, callbacks);

    document.querySelector('.language-switch')?.addEventListener('click', () => {
        const next = getCurrentLanguage() === 'ru' ? 'en' : 'ru';
        localStorage.setItem(STORAGE_KEY, next);
        applyLanguage(next, callbacks);
    });

    return initial;
}
