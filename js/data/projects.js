export const projects = [
    {
        id: 'personal',
        category: { ru: 'Портфолио · Web', en: 'Portfolio · Web' },
        title: 'Personal Website',
        description: {
            ru: 'Персональный веб-проект с интерактивной визуальной системой.',
            en: 'A personal web project with an interactive visual system.'
        },
        technologies: ['HTML', 'CSS', 'JavaScript'],
        status: 'published',
        image: null,
        demoUrl: null,
        githubUrl: null,
        caseStudy: {
            task: {
                ru: 'Представить профессиональное направление, навыки и реализованные проекты.',
                en: 'Present the professional direction, skills and implemented projects.'
            },
            problem: {
                ru: 'Нужен единый премиальный интерфейс без выдуманных коммерческих метрик.',
                en: 'A single premium interface was needed without invented commercial metrics.'
            },
            role: {
                ru: 'Разработка архитектуры, интерфейса, анимаций и адаптивной реализации.',
                en: 'Architecture, interface, animation and responsive implementation.'
            },
            solution: {
                ru: 'Одностраничная архитектура с центральной WebGL-сценой, модульными секциями и RU/EN контентом.',
                en: 'A single-page architecture with a central WebGL scene, modular sections and RU/EN content.'
            },
            functionality: {
                ru: 'Навигация, проекты, кейсы, язык, звук и адаптивные визуальные профили.',
                en: 'Navigation, projects, case studies, language, sound and adaptive visual profiles.'
            }
        }
    },
    {
        id: 'flamingo',
        category: { ru: 'Beauty · Запись · Telegram', en: 'Beauty · Booking · Telegram' },
        title: 'Flamingo',
        description: {
            ru: 'Система онлайн-записи для бьюти-бизнеса с Telegram-ботом и автоматизацией бронирования.',
            en: 'An online booking system for a beauty business with a Telegram bot and booking automation.'
        },
        technologies: ['Python', 'SQLite', 'Telegram Bot API'],
        status: 'published',
        image: null,
        demoUrl: null,
        githubUrl: null,
        caseStudy: {
            task: {
                ru: 'Организовать онлайн-запись и взаимодействие с клиентами.',
                en: 'Organize online booking and customer interaction.'
            },
            problem: {
                ru: 'Процесс записи требовал единой связи между интерфейсом, ботом и данными бронирования.',
                en: 'The booking process required a single connection between interface, bot and booking data.'
            },
            role: {
                ru: 'Разработка интерфейса и Telegram-автоматизации.',
                en: 'Interface and Telegram automation development.'
            },
            solution: {
                ru: 'Telegram Bot API, SQLite и общий сценарий записи в удобном интерфейсе.',
                en: 'Telegram Bot API, SQLite and a unified booking flow in a convenient interface.'
            },
            functionality: {
                ru: 'Запись, бронирования, база данных и клиентское взаимодействие.',
                en: 'Booking, reservations, database and customer interaction.'
            }
        }
    },
    {
        id: 'barbershop',
        category: { ru: 'Telegram · Автоматизация', en: 'Telegram · Automation' },
        title: 'Barbershop Booking Bot',
        description: {
            ru: 'Telegram-бот для автоматизации записи клиентов.',
            en: 'A Telegram bot for automating customer bookings.'
        },
        technologies: ['Python', 'aiogram 3'],
        status: 'in_development',
        image: null,
        demoUrl: null,
        githubUrl: null,
        caseStudy: null
    },
    {
        id: 'paycore',
        category: { ru: 'FinTech · Интеграции', en: 'FinTech · Integrations' },
        title: 'PayCore',
        description: {
            ru: 'Проект платёжной инфраструктуры для интеграций и автоматизации обработки платежей.',
            en: 'A payment infrastructure project for integrations and payment processing automation.'
        },
        technologies: ['Payment integrations', 'Automation'],
        status: 'in_development',
        image: null,
        demoUrl: null,
        githubUrl: null,
        caseStudy: null
    },
    {
        id: 'ai-studio',
        category: { ru: 'AI · Backend · Интеграции', en: 'AI · Backend · Integrations' },
        title: 'AI Studio',
        description: {
            ru: 'Экосистема AI-инструментов и программных проектов.',
            en: 'An ecosystem of AI tools and software projects.'
        },
        technologies: ['Python', 'FastAPI', 'AI tools'],
        status: 'in_development',
        image: null,
        demoUrl: null,
        githubUrl: null,
        caseStudy: null
    }
];

export function renderProjects(container, language = 'ru', onOpenCase = null) {
    if (!container) return;

    container.innerHTML = projects.map((project, index) => {
        const title = typeof project.title === 'string' ? project.title : project.title[language];
        const category = project.category[language];
        const description = project.description[language];
        const links = [
            project.demoUrl ? `<a href="${project.demoUrl}" target="_blank" rel="noopener">${language === 'ru' ? 'Демонстрация' : 'Demo'} ↗</a>` : '',
            project.githubUrl ? `<a href="${project.githubUrl}" target="_blank" rel="noopener">GitHub ↗</a>` : ''
        ].join('');

        return `
            <article class="project-card reveal is-visible" data-project="${project.id}">
                <div class="project-visual" role="group" aria-label="${title}">
                    ${project.image
                        ? `<img src="${project.image}" alt="${title}" loading="lazy">`
                        : `<div class="project-placeholder-preview">
                            <span>${String(index + 1).padStart(2, '0')}</span>
                            <strong>${title}</strong>
                            <div class="project-tech">${project.technologies.map((tech) => `<i>${tech}</i>`).join('')}</div>
                        </div>`}
                </div>
                <div class="project-info">
                    <div>
                        <p>${category}</p>
                        <h3>${title}</h3>
                        <span class="project-description">${description}</span>
                        ${links ? `<div class="project-links">${links}</div>` : ''}
                    </div>
                    <span class="project-number">${String(index + 1).padStart(2, '0')}</span>
                </div>
            </article>
        `;
    }).join('');

    if (typeof onOpenCase === 'function') {
        container.querySelectorAll('.project-card').forEach((card) => {
            card.addEventListener('mousemove', onOpenCase);
        });
    }
}

export function renderCaseStudies(container, language = 'ru', openCase = null) {
    if (!container) return;
    const cases = projects.filter((project) => project.caseStudy);
    container.innerHTML = cases.map((project, index) => `
        <button class="case-card" type="button" data-case="${project.id}" aria-label="${language === 'ru' ? 'Открыть кейс' : 'Open case'}: ${project.title}">
            <span class="case-card__index">${String(index + 1).padStart(2, '0')}</span>
            <h3>${project.title}</h3>
            <span class="case-card__open" aria-hidden="true">↗</span>
        </button>
    `).join('');

    if (typeof openCase === 'function') {
        container.querySelectorAll('[data-case]').forEach((button) => {
            button.addEventListener('click', () => openCase(button.dataset.case));
        });
    }
}
