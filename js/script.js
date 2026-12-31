const WISH_MESSAGES = [
    'Mong điều ước sẽ thành hiện thực!!!',
    'Chúc Bảo tuổi mới thật nhiều niềm vui và may mắn',
    'Cười nhiều hơn, bớt ô vờ thin kin lại nhen',
    'Mọi dự định sắp tới đều thuận buồm xuôi gió!',
    'Sức khỏe dồi dào, ngày nào cũng có lý do để vui',
    'Chúc những điều dịu dàng nhất sẽ tìm đến với B',
];

const ambientLayer = document.querySelector('.ambient-layer');
const lanternLayer = document.getElementById('lanternLayer');
const wishSkyLayer = document.getElementById('wishSkyLayer');

const envelopeStage = document.getElementById('envelopeStage');
const envelope = document.getElementById('envelope');
const cardStage = document.getElementById('cardStage');

const recapLinesBox = document.getElementById('recapLines');
const recapLines = Array.from(document.querySelectorAll('#recapLines .recap-line'));
const recapFinale = document.getElementById('recapFinale');

const candleBox = document.getElementById('candleBox');
const burstBtn = document.getElementById('burstBtn');

let recapTimers = [];
let finaleTween = null;
let recapRunId = 0;

let stopBlowListener = null;
let isCandleBlown = false;
let isStartingBlowListener = false;
let fallbackAbortController = null;

let lanternInterval = null;
let wishSkyInterval = null;
let wishTimers = [];
let lastWishIndex = -1;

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

function clearSkyEffects() {
    if (lanternInterval) {
        clearInterval(lanternInterval);
        lanternInterval = null;
    }
    if (wishSkyInterval) {
        clearInterval(wishSkyInterval);
        wishSkyInterval = null;
    }
    wishTimers.forEach((id) => clearTimeout(id));
    wishTimers = [];

    if (lanternLayer) {
        gsap.killTweensOf(lanternLayer.children);
        lanternLayer.innerHTML = '';
    }
    if (wishSkyLayer) {
        gsap.killTweensOf(wishSkyLayer.children);
        wishSkyLayer.innerHTML = '';
    }
}

function pickWishMessage() {
    if (!WISH_MESSAGES.length) return 'Mong điều ước sẽ thành hiện thực!!!';
    if (WISH_MESSAGES.length === 1) return WISH_MESSAGES[0];

    let idx = Math.floor(Math.random() * WISH_MESSAGES.length);
    if (idx === lastWishIndex) {
        idx = (idx + 1) % WISH_MESSAGES.length;
    }
    lastWishIndex = idx;
    return WISH_MESSAGES[idx];
}

function spawnSingleLantern() {
    if (!lanternLayer || !isCandleBlown) return;

    const lantern = document.createElement('div');
    lantern.className = 'lantern';

    const size = gsap.utils.random(24, 48);
    const startX = gsap.utils.random(4, 92);
    const driftX = gsap.utils.random(-70, 70);
    const duration = gsap.utils.random(6.5, 11.5);

    lantern.style.setProperty('--size', `${size}px`);
    lantern.style.left = `${startX}%`;
    lanternLayer.appendChild(lantern);

    gsap.fromTo(
        lantern,
        { y: 40, x: 0, opacity: 0, scale: 0.85 },
        {
            y: -(window.innerHeight + 160),
            x: driftX,
            opacity: 0.92,
            scale: 1.05,
            duration,
            ease: 'sine.inOut',
            onComplete: () => lantern.remove(),
        }
    );
}

function spawnSingleFloatingWish() {
    if (!wishSkyLayer || !isCandleBlown) return;

    const el = document.createElement('span');
    el.className = 'floating-wish';
    el.textContent = pickWishMessage();

    const startX = gsap.utils.random(8, 68);
    const driftX = gsap.utils.random(-90, 90);
    const duration = gsap.utils.random(7.5, 12.5);

    el.style.left = `${startX}%`;
    el.style.setProperty('--wish-size', `${gsap.utils.random(15, 26).toFixed(0)}px`);
    wishSkyLayer.appendChild(el);

    gsap.fromTo(
        el,
        { y: 40, x: 0, opacity: 0, scale: gsap.utils.random(0.82, 0.96), rotation: gsap.utils.random(-4, 4) },
        {
            y: -(window.innerHeight + 180),
            x: driftX,
            opacity: 0.95,
            scale: gsap.utils.random(1.02, 1.16),
            rotation: gsap.utils.random(-7, 7),
            duration,
            ease: 'sine.inOut',
            onComplete: () => el.remove(),
        }
    );
}

function startLanternSky(runId) {
    clearSkyEffects();

    for (let i = 0; i < 5; i++) {
        const id = setTimeout(() => {
            if (runId !== recapRunId || !isCandleBlown) return;
            spawnSingleLantern();
        }, i * 320);
        wishTimers.push(id);
    }
    lanternInterval = setInterval(() => {
        if (runId !== recapRunId || !isCandleBlown) return;
        spawnSingleLantern();
    }, 950);

    for (let i = 0; i < 4; i++) {
        const id = setTimeout(() => {
            if (runId !== recapRunId || !isCandleBlown) return;
            spawnSingleFloatingWish();
        }, i * 550);
        wishTimers.push(id);
    }
    wishSkyInterval = setInterval(() => {
        if (runId !== recapRunId || !isCandleBlown) return;
        spawnSingleFloatingWish();
    }, 1250);
}

async function startBlowDetection(onBlow, options = {}) {
    const {
        volumeThreshold = 65,
        holdDuration = 250,
        cooldown = 1500,
        onLevelChange = null,
    } = options;

    if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Trinh duyet hoac ngu canh khong ho tro getUserMedia');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
        },
    });

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioContext = new AudioCtx();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();

    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.3;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let blowStartTime = null;
    let lastTriggerTime = 0;
    let animationId = null;

    function detect() {
        analyser.getByteFrequencyData(dataArray);

        let lowFreqSum = 0;
        const lowFreqBins = 15;
        for (let i = 0; i < lowFreqBins; i++) {
            lowFreqSum += dataArray[i];
        }
        const avgLowVolume = lowFreqSum / lowFreqBins;

        onLevelChange?.(avgLowVolume);

        const now = performance.now();
        if (avgLowVolume >= volumeThreshold && now - lastTriggerTime > cooldown) {
            if (!blowStartTime) {
                blowStartTime = now;
            } else if (now - blowStartTime >= holdDuration) {
                lastTriggerTime = now;
                blowStartTime = null;
                onBlow(avgLowVolume);
            }
        } else {
            blowStartTime = null;
        }

        animationId = requestAnimationFrame(detect);
    }

    detect();

    return function stop() {
        if (animationId) cancelAnimationFrame(animationId);
        stream.getTracks().forEach((track) => track.stop());
        if (audioContext.state !== 'closed') {
            audioContext.close();
        }
    };
}

function clearFallbackClick() {
    fallbackAbortController?.abort();
    fallbackAbortController = null;
    candleBox?.classList.remove('is-clickable');
}

function bindFallbackClick() {
    clearFallbackClick();
    if (!candleBox) return;
    fallbackAbortController = new AbortController();
    candleBox.classList.add('is-clickable');
    candleBox.addEventListener('click', () => turnOffCandleGlow(recapRunId), {
        once: true,
        signal: fallbackAbortController.signal,
    });
}

function stopBlowDetectionSafely() {
    if (stopBlowListener) {
        stopBlowListener();
        stopBlowListener = null;
    }
    clearFallbackClick();
}

function resetCandleGlow() {
    isCandleBlown = false;
    lastWishIndex = -1;
    clearSkyEffects();

    if (!candleBox) return;
    candleBox.hidden = false;
    candleBox.classList.remove('is-blown', 'is-hiding');
    candleBox.style.opacity = '';
    candleBox.style.transform = '';
    candleBox.style.pointerEvents = '';
    candleBox.style.setProperty('--blow-factor', '0');
}

function turnOffCandleGlow(runId = recapRunId) {
    if (isCandleBlown || !candleBox) return;
    isCandleBlown = true;

    stopBlowDetectionSafely();
    candleBox.style.setProperty('--blow-factor', '1');
    candleBox.classList.add('is-blown');
    celebrateBurst();

    const hideTimer = setTimeout(() => {
        if (runId !== recapRunId || !isCandleBlown) return;
        candleBox.classList.add('is-hiding');

        const revealTimer = setTimeout(() => {
            if (runId !== recapRunId || !isCandleBlown) return;
            candleBox.hidden = true;
            startLanternSky(runId);
        }, 460);

        wishTimers.push(revealTimer);
    }, 350);

    wishTimers.push(hideTimer);
}

async function enableBlowToExtinguish(options = {}) {
    if (isStartingBlowListener) return;

    stopBlowDetectionSafely();
    resetCandleGlow();
    isStartingBlowListener = true;

    const runId = recapRunId;

    try {
        stopBlowListener = await startBlowDetection(
            () => {
                turnOffCandleGlow(runId);
                options.onExtinguished?.();
            },
            {
                volumeThreshold: options.volumeThreshold ?? 60,
                holdDuration: options.holdDuration ?? 250,
                cooldown: options.cooldown ?? 1500,
                onLevelChange: (level) => {
                    if (isCandleBlown || !candleBox || runId !== recapRunId) return;
                    const factor = Math.max(0, Math.min(1, (level - 25) / 55));
                    candleBox.style.setProperty('--blow-factor', factor.toFixed(2));
                },
            }
        );
    } catch (err) {
        console.error('Khong the bat micro tu dong:', err);
        bindFallbackClick();
        options.onFallback?.(err);
    } finally {
        isStartingBlowListener = false;
    }
}

async function playRecapTimeline() {
    const runId = ++recapRunId;
    clearRecapTimers();
    clearSkyEffects();
    if (finaleTween) finaleTween.kill();

    stopBlowDetectionSafely();
    resetCandleGlow();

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
        const speed = el.classList.contains('recap-highlight') ? 85 : 65;
        await typeText(el, rawTexts[idx], speed, runId);
        if (runId !== recapRunId) return;
        await waitMs(800);
    }

    if (runId !== recapRunId) return;

    await waitMs(1200);
    if (runId !== recapRunId) return;

    if (recapLinesBox) {
        recapLinesBox.classList.add('is-hidden-after-recap');
        await waitMs(450);
        if (runId !== recapRunId) return;
        recapLinesBox.hidden = true;
    }

    if (recapFinale) {
        recapFinale.hidden = false;
        finaleTween = gsap.to(recapFinale, {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: 'back.out(1.2)',
            onComplete: () => {
                if (runId !== recapRunId) return;
                enableBlowToExtinguish({
                    volumeThreshold: 88,
                    holdDuration: 400,
                    cooldown: 1800,
                });
            }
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

burstBtn?.addEventListener('click', () => {
    celebrateBurst();
    setTimeout(celebrateBurst, 260);
});