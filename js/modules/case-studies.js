import { projects } from '../data/projects.js';
import { translations } from '../data/translations.js';

export function initCaseStudies() {
    const modal = document.querySelector('.case-modal');
    const content = document.querySelector('.case-modal__content');
    const closeButton = document.querySelector('.case-modal__close');
    let lastFocus = null;
    let language = document.documentElement.lang === 'en' ? 'en' : 'ru';

    const close = () => {
        if (modal?.open) modal.close();
        lastFocus?.focus();
    };

    const open = (projectId) => {
        const project = projects.find((item) => item.id === projectId);
        if (!project?.caseStudy || !modal || !content) return;

        lastFocus = document.activeElement;
        language = document.documentElement.lang === 'en' ? 'en' : 'ru';
        const labels = translations[language];
        const caseData = project.caseStudy;
        const tech = project.technologies.map((item) => `<i>${item}</i>`).join('');

        content.innerHTML = `
            <p class="case-modal__eyebrow">${project.category[language]}</p>
            <h2 class="case-modal__title">${project.title}</h2>
            <p class="case-modal__lead">${project.description[language]}</p>
            <div class="case-modal__grid">
                <article class="case-modal__block">
                    <p>${labels.taskLabel}</p>
                    <p>${caseData.task[language]}</p>
                </article>
                <article class="case-modal__block">
                    <p>${labels.problemLabel}</p>
                    <p>${caseData.problem[language]}</p>
                </article>
                <article class="case-modal__block">
                    <p>${labels.roleLabel}</p>
                    <p>${caseData.role[language]}</p>
                </article>
                <article class="case-modal__block">
                    <p>${labels.solutionLabel}</p>
                    <p>${caseData.solution[language]}</p>
                </article>
                <article class="case-modal__block">
                    <p>${labels.techLabel}</p>
                    <p class="case-modal__tech">${tech}</p>
                </article>
                <article class="case-modal__block">
                    <p>${labels.functionLabel}</p>
                    <p>${caseData.functionality[language]}</p>
                </article>
            </div>
        `;

        modal.showModal();
        closeButton?.focus();
    };

    closeButton?.addEventListener('click', close);
    modal?.addEventListener('click', (event) => {
        if (event.target === modal) close();
    });

    modal?.addEventListener('cancel', (event) => {
        event.preventDefault();
        close();
    });

    window.addEventListener('language:changed', () => {
        language = document.documentElement.lang === 'en' ? 'en' : 'ru';
        if (modal?.open) {
            const title = content.querySelector('.case-modal__title')?.textContent;
            const project = projects.find((item) => item.title === title);
            if (project) {
                modal.close();
                open(project.id);
            }
        }
    });

    return { open, close };
}
