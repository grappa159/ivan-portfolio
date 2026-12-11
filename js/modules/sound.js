export function initSound() {
    const button = document.querySelector('.sound-toggle');
    if (!button) return { destroy() {} };

    let context = null;
    let master = null;
    let oscillator = null;
    let filter = null;
    let enabled = false;

    const ensureContext = () => {
        if (context) return;
        context = new (window.AudioContext || window.webkitAudioContext)();
        master = context.createGain();
        master.gain.value = 0;
        master.connect(context.destination);

        oscillator = context.createOscillator();
        const second = context.createOscillator();
        const secondGain = context.createGain();
        filter = context.createBiquadFilter();

        oscillator.type = 'sine';
        oscillator.frequency.value = 55;
        second.type = 'triangle';
        second.frequency.value = 82.4;
        secondGain.gain.value = 0.018;
        filter.type = 'lowpass';
        filter.frequency.value = 260;
        filter.Q.value = 0.7;

        oscillator.connect(filter);
        second.connect(secondGain);
        secondGain.connect(filter);
        filter.connect(master);
        oscillator.start();
        second.start();
    };

    const setEnabled = async (nextEnabled) => {
        ensureContext();
        if (context.state === 'suspended') await context.resume();
        enabled = nextEnabled;
        const now = context.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(master.gain.value, now);
        master.gain.linearRampToValueAtTime(enabled ? 0.028 : 0, now + 0.8);
        button.setAttribute('aria-pressed', String(enabled));
        button.setAttribute('aria-label', enabled ? 'Выключить атмосферный звук' : 'Включить атмосферный звук');
        localStorage.setItem('ivan-portfolio-sound', String(enabled));
    };

    button.addEventListener('click', () => setEnabled(!enabled));

    document.querySelectorAll('a, button').forEach((element) => {
        element.addEventListener('pointerenter', () => {
            if (!enabled || !context || !master) return;
            const now = context.currentTime;
            master.gain.cancelScheduledValues(now);
            master.gain.setValueAtTime(master.gain.value, now);
            master.gain.linearRampToValueAtTime(0.038, now + 0.06);
            master.gain.linearRampToValueAtTime(0.028, now + 0.24);
        });
    });

    return {
        destroy() {
            if (context) context.close();
        }
    };
}
