import { initLanguage } from './modules/language.js';
import { renderProjects, renderCaseStudies } from './data/projects.js';
import { initScene } from './modules/scene.js';
import { initSound } from './modules/sound.js';
import { initCaseStudies } from './modules/case-studies.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(pointer: fine)');

const projectContainer = document.querySelector('.project-list');
const caseContainer = document.querySelector('.case-list');
const caseController = initCaseStudies();

const renderContent = (language) => {
    renderProjects(projectContainer, language);
    renderCaseStudies(caseContainer, language, caseController.open);
};

initLanguage({ onChange: renderContent });

function splitTypography(element) {
    if (!element || reducedMotion.matches) return;
    if (element.dataset.split === 'true') return;

    element.dataset.split = 'true';
    let letterIndex = 0;

    const splitNode = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            const fragment = document.createDocumentFragment();
            const parts = node.textContent.split(/(\s+)/);
            parts.forEach((part) => {
                if (!part) return;
                if (/^\s+$/.test(part)) {
                    fragment.appendChild(document.createTextNode('\u00A0'));
                    return;
                }
                const word = document.createElement('span');
                word.className = 'word';
                word.setAttribute('aria-hidden', 'true');
                [...part].forEach((character) => {
                    const letter = document.createElement('span');
                    letter.className = 'letter';
                    letter.textContent = character;
                    letter.style.setProperty('--letter-index', String(letterIndex++));
                    word.appendChild(letter);
                });
                fragment.appendChild(word);
            });
            node.replaceWith(fragment);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            [...node.childNodes].forEach(splitNode);
        }
    };

    [...element.childNodes].forEach(splitNode);
}

const refreshTypography = () => {
    document.querySelectorAll('.kinetic-type, .hero-title').forEach((element) => {
        if (element.dataset.split !== 'true') splitTypography(element);
    });
};

refreshTypography();

window.addEventListener('language:changed', () => {
    document.querySelectorAll('.kinetic-type, .hero-title').forEach((element) => {
        element.dataset.split = 'false';
    });
    refreshTypography();
});

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => revealObserver.observe(item));
} else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
}

const header = document.querySelector('.header');
const progress = document.querySelector('.scroll-progress span');
const heroObject = document.querySelector('.hero-object');
let scrollFrame = 0;

const updateScroll = () => {
    const scrollTop = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const value = maxScroll > 0 ? scrollTop / maxScroll : 0;
    if (progress) progress.style.transform = `scaleX(${value})`;
    header?.classList.toggle('is-scrolled', scrollTop > 30);
    scrollFrame = 0;
};

window.addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}, { passive: true });

updateScroll();

document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
        const selector = link.getAttribute('href');
        if (!selector || selector === '#') return;
        const target = document.querySelector(selector);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
});

const cursorOrb = document.querySelector('.cursor-orb');
const cursorDot = document.querySelector('.cursor-dot');
let cursorX = window.innerWidth / 2;
let cursorY = window.innerHeight / 2;
let orbX = cursorX;
let orbY = cursorY;
let velocityX = 0;
let velocityY = 0;

if (finePointer.matches) {
    document.addEventListener('mousemove', (event) => {
        cursorX = event.clientX;
        cursorY = event.clientY;
        if (cursorDot) cursorDot.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
    }, { passive: true });

    const animateCursor = () => {
        velocityX += (cursorX - orbX) * 0.15;
        velocityY += (cursorY - orbY) * 0.15;
        velocityX *= 0.72;
        velocityY *= 0.72;
        orbX += velocityX;
        orbY += velocityY;
        if (cursorOrb) cursorOrb.style.transform = `translate3d(${orbX}px, ${orbY}px, 0)`;
        requestAnimationFrame(animateCursor);
    };
    animateCursor();

    document.querySelectorAll('a, button, .project-card, .case-card, .expertise-card').forEach((element) => {
        element.addEventListener('mouseenter', () => document.body.classList.add('cursor-active'));
        element.addEventListener('mouseleave', () => document.body.classList.remove('cursor-active'));
    });

    let heroFrame = 0;
    document.addEventListener('mousemove', (event) => {
        if (!heroObject || heroFrame) return;
        heroFrame = requestAnimationFrame(() => {
            const x = (event.clientX / window.innerWidth - 0.5) * 28;
            const y = (event.clientY / window.innerHeight - 0.5) * 20;
            heroObject.style.setProperty('--object-x', `${x}px`);
            heroObject.style.setProperty('--object-y', `${y}px`);
            heroFrame = 0;
        });
    }, { passive: true });
}

document.querySelectorAll('.cta-button, .header-link, .language-switch, .sound-toggle, .case-card__open').forEach((button) => {
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let springFrame = 0;

    const animateSpring = () => {
        x += (targetX - x) * 0.22;
        y += (targetY - y) * 0.22;
        button.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        if (Math.abs(targetX - x) > 0.1 || Math.abs(targetY - y) > 0.1) {
            springFrame = requestAnimationFrame(animateSpring);
        } else {
            springFrame = 0;
        }
    };

    if (finePointer.matches && !reducedMotion.matches) {
        button.addEventListener('mousemove', (event) => {
            const rect = button.getBoundingClientRect();
            targetX = (event.clientX - rect.left - rect.width / 2) * 0.1;
            targetY = (event.clientY - rect.top - rect.height / 2) * 0.14;
            if (!springFrame) springFrame = requestAnimationFrame(animateSpring);
        }, { passive: true });
        button.addEventListener('mouseleave', () => {
            targetX = 0;
            targetY = 0;
            if (!springFrame) springFrame = requestAnimationFrame(animateSpring);
        });
    }
});

const bindProjectInteractions = () => {
    document.querySelectorAll('.project-card').forEach((card) => {
        if (card.dataset.interactive === 'true') return;
        card.dataset.interactive = 'true';

        if (!finePointer.matches || reducedMotion.matches) return;
        card.addEventListener('mousemove', (event) => {
            const rect = card.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;
            card.style.setProperty('--rotate-x', `${y * -7}deg`);
            card.style.setProperty('--rotate-y', `${x * 7}deg`);
            card.style.setProperty('--glow-x', `${(x + 0.5) * 100}%`);
            card.style.setProperty('--glow-y', `${(y + 0.5) * 100}%`);
        });
        card.addEventListener('mouseleave', () => {
            card.style.setProperty('--rotate-x', '0deg');
            card.style.setProperty('--rotate-y', '0deg');
        });
    });
};

bindProjectInteractions();
window.addEventListener('language:changed', bindProjectInteractions);

const processExperience = document.querySelector('.process-experience');
const processPanels = [...document.querySelectorAll('.process-panel')];
const processCurrent = document.querySelector('.process-index__current');
const processTrack = document.querySelector('.process-index__track i');
let processFrame = 0;

const updateProcess = () => {
    if (!processExperience || !processPanels.length) return;
    const rect = processExperience.getBoundingClientRect();
    const distance = processExperience.offsetHeight - window.innerHeight;
    const progress = distance > 0 ? Math.max(0, Math.min(1, -rect.top / distance)) : 0;
    const active = Math.min(processPanels.length - 1, Math.floor(progress * processPanels.length));

    processPanels.forEach((panel, index) => {
        const distanceFromCenter = index - progress * (processPanels.length - 1);
        const absDistance = Math.abs(distanceFromCenter);
        panel.classList.toggle('is-active', index === active);
        panel.style.visibility = absDistance < 0.72 ? 'visible' : 'hidden';
        panel.style.opacity = String(Math.max(0, Math.min(1, 1 - absDistance * 1.8)));
        panel.style.filter = `blur(${Math.min(12, absDistance * 12)}px)`;
        panel.style.transform = `translateY(calc(-50% + ${distanceFromCenter * 90}px)) scale(${1 - Math.min(0.08, absDistance * 0.04)})`;
    });

    if (processCurrent) processCurrent.textContent = String(active + 1).padStart(2, '0');
    if (processTrack) processTrack.style.transform = `scaleY(${progress})`;
    processFrame = 0;
};

window.addEventListener('scroll', () => {
    if (!processFrame) processFrame = requestAnimationFrame(updateProcess);
}, { passive: true });
updateProcess();

const preloader = document.querySelector('.preloader');
const preloaderTrack = document.querySelector('.preloader__track i');
const preloaderIndex = document.querySelector('.preloader__index');
let preloadValue = 0;

const finishPreloader = () => {
    if (!preloader) return;
    const timer = window.setInterval(() => {
        preloadValue = Math.min(100, preloadValue + 8);
        if (preloaderTrack) preloaderTrack.style.transform = `scaleX(${preloadValue / 100})`;
        if (preloaderIndex) preloaderIndex.textContent = String(preloadValue).padStart(2, '0');
        if (preloadValue >= 100) {
            window.clearInterval(timer);
            window.setTimeout(() => preloader.classList.add('is-hidden'), 180);
        }
    }, 24);
};

if (reducedMotion.matches) {
    preloader?.classList.add('is-hidden');
} else {
    finishPreloader();
}

const scene = initScene();
const sound = initSound();

window.addEventListener('beforeunload', () => {
    scene.destroy();
    sound.destroy();
});
