const ambientLayer = document.querySelector('.ambient-layer');
const envelopeStage = document.getElementById('envelopeStage');
const envelope = document.getElementById('envelope');
const cardStage = document.getElementById('cardStage');

const recapLinesBox = document.getElementById('recapLines');
const recapLines = Array.from(document.querySelectorAll('#recapLines .recap-line'));
const recapFinale = document.getElementById('recapFinale');
const replayRecapBtn = document.getElementById('replayRecapBtn');

const candleBox = document.getElementById('candleBox');
const burstBtn = document.getElementById('burstBtn');

let recapTimers = [];
let finaleTween = null;
let recapRunId = 0;

function spawnAmbientOrbs() {
    if (!ambientLayer) return;
    const palette = ['#ff5d8f', '#ffd166', '#cdb4db', '#ffafcc'];
    for (let i = 0; i < 12; i++) {
        const orb = document.createElement('span');
        orb.className = 'orb';
        const size = gsap.utils.random(18, 56);
        orb.style.width = `${size}px`;
        orb.style.height = `${size}px`;
        orb.style.left = `${gsap.utils.random(0, 100)}%`;
        orb.style.top = `${gsap.utils.random(0, 100)}%`;
        orb.style.background = palette[i % palette.length];
        ambientLayer.appendChild(orb);

        gsap.to(orb, {
            y: gsap.utils.random(-45, 45),
            x: gsap.utils.random(-25, 25),
            duration: gsap.utils.random(3.5, 6.5),
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut'
        });
    }
}

function celebrateBurst() {
    if (typeof confetti !== 'function') return;
    const colors = ['#ff5d8f', '#ffd166', '#ffffff', '#cdb4db'];
    confetti({ particleCount: 70, angle: 60, spread: 65, origin: { x: 0.15, y: 0.65 }, colors });
    confetti({ particleCount: 70, angle: 120, spread: 65, origin: { x: 0.85, y: 0.65 }, colors });
}

function clearRecapTimers() {
    recapTimers.forEach((id) => clearTimeout(id));
    recapTimers = [];
}

function waitMs(ms) {
    return new Promise((resolve) => {
        const id = setTimeout(resolve, ms);
        recapTimers.push(id);
    });
}

function typeText(el, fullText, speed, runId) {
    return new Promise((resolve) => {
        if (!el) return resolve();
        el.textContent = '';
        el.style.opacity = '1';
        el.classList.add('is-typing');

        let i = 0;
        const step = () => {
            if (runId !== recapRunId) {
                el.classList.remove('is-typing');
                return resolve();
            }
            el.textContent = fullText.slice(0, ++i);
            if (i < fullText.length) {
                const id = setTimeout(step, speed);
                recapTimers.push(id);
            } else {
                el.classList.remove('is-typing');
                resolve();
            }
        };
        step();
    });
}

async function playRecapTimeline() {
    const runId = ++recapRunId;
    clearRecapTimers();
    if (finaleTween) finaleTween.kill();

    candleBox?.classList.remove('is-blown');

    if (recapLinesBox) {
        recapLinesBox.hidden = false;
        recapLinesBox.classList.remove('is-hidden-after-recap');
    }

    const rawTexts = recapLines.map(
        (el) => el.dataset.rawText ?? (el.dataset.rawText = el.textContent.trim())
    );

    recapLines.forEach((el) => {
        el.textContent = '';
        el.style.opacity = '0';
        el.classList.remove('is-typing');
    });

    if (recapFinale) {
        recapFinale.hidden = true;
        gsap.set(recapFinale, { opacity: 0, y: 18 });
    }

    for (let idx = 0; idx < recapLines.length; idx++) {
        if (runId !== recapRunId) return;
        const el = recapLines[idx];
        const speed = el.classList.contains('recap-highlight') ? 48 : 34;
        await typeText(el, rawTexts[idx], speed, runId);
        if (runId !== recapRunId) return;
        await waitMs(650);
    }

    if (runId !== recapRunId) return;

    // Dừng một chút để đọc xong câu cuối rồi ẩn phần nội dung
    await waitMs(1200);
    if (runId !== recapRunId) return;

    if (recapLinesBox) {
        recapLinesBox.classList.add('is-hidden-after-recap');
        await waitMs(450);
        if (runId !== recapRunId) return;
        recapLinesBox.hidden = true;
    }

    // Hiện bánh kem sáng kèm các nút
    if (recapFinale) {
        recapFinale.hidden = false;
        finaleTween = gsap.to(recapFinale, {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: 'back.out(1.2)'
        });
    }
}

function openEnvelope() {
    if (!envelope || envelope.dataset.opened === 'true') return;
    envelope.dataset.opened = 'true';

    const tl = gsap.timeline();
    tl.to('.envelope-flap', { rotateX: -170, duration: 0.55, ease: 'power2.inOut' })
        .to(envelopeStage, { scale: 1.05, opacity: 0, duration: 0.4, ease: 'power2.in' }, '-=0.15')
        .add(() => {
            if (envelopeStage) envelopeStage.hidden = true;
            if (cardStage) cardStage.hidden = false;
            celebrateBurst();
            playRecapTimeline();
        })
        .fromTo(cardStage, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.55, ease: 'back.out(1.3)' });
}

spawnAmbientOrbs();
gsap.to('#waxSeal', { scale: 1.08, duration: 0.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });

envelope?.addEventListener('click', openEnvelope);
envelope?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openEnvelope();
    }
});

replayRecapBtn?.addEventListener('click', playRecapTimeline);

burstBtn?.addEventListener('click', () => {
    celebrateBurst();
    setTimeout(celebrateBurst, 260);
});