// Initialize Lucide Icons (guarded in case the CDN fails)
if (window.lucide) {
    lucide.createIcons();
}

// Set Current Year in Footer
document.getElementById('year').textContent = new Date().getFullYear();

// Navbar scroll effect + hero parallax (rAF-throttled)
const navbar = document.querySelector('.navbar');
const heroImageContainer = document.querySelector('.hero-image-container');
let scrollTicking = false;

function onScrollFrame() {
    const y = window.scrollY;
    if (navbar) navbar.classList.toggle('scrolled', y > 50);
    if (heroImageContainer) {
        const offset = Math.min(y, 800) * 0.07;
        heroImageContainer.style.setProperty('--parallax-y', offset.toFixed(1) + 'px');
    }

    // About circle: zoom pulse as it travels through the viewport
    // (driven by mouse wheel AND touch scrolling)
    const aboutImg = document.querySelector('.about-image img');
    if (aboutImg) {
        const rect = aboutImg.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const progress = 1 - (rect.top + rect.height / 2) / (vh + rect.height / 2);
        const dist = Math.min(1, Math.abs(progress - 0.5) * 2);
        const scale = 1.04 + 0.12 * (1 - dist); // 1.14 at center → 1.04 at edges
        aboutImg.style.setProperty('--scroll-scale', scale.toFixed(3));
    }

    scrollTicking = false;
}

window.addEventListener('scroll', () => {
    if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(onScrollFrame);
    }
}, { passive: true });

// Particle Generator
function createParticles() {
    const container = document.getElementById('particles-container');
    if (!container) return;
    const particleCount = 15; // 15 premium ambient drift glows

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle');

        // Randomize size (large blurred glows)
        const size = Math.random() * 200 + 150; // 150px to 350px

        // Randomize position
        const posX = Math.random() * 100;
        const posY = Math.random() * 100;

        // Drift amounts in vw/vh
        const moveX = (Math.random() - 0.5) * 35;
        const moveY = (Math.random() - 0.5) * 35;

        // Slow cinematic durations
        const duration = Math.random() * 25 + 25; // 25s to 50s
        // Random negative delay so animation phases are staggered immediately
        const delay = Math.random() * -50;

        // Alternate neon-blue (210) and neon-violet (275) hues matching design palette
        const hue = Math.random() > 0.55 ? '210' : '275';
        particle.style.background = `radial-gradient(circle, hsla(${hue}, 100%, 55%, 0.08) 0%, hsla(${hue}, 100%, 55%, 0) 70%)`;

        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.left = `${posX}vw`;
        particle.style.top = `${posY}vh`;

        // Dynamic custom properties for CSS transition
        particle.style.setProperty('--move-x', `${moveX}vw`);
        particle.style.setProperty('--move-y', `${moveY}vh`);

        particle.style.animationName = 'floatDrift';
        particle.style.animationDuration = `${duration}s`;
        particle.style.animationDelay = `${delay}s`;
        particle.style.animationIterationCount = 'infinite';
        particle.style.animationTimingFunction = 'ease-in-out';

        container.appendChild(particle);
    }
}

// Scroll Animations (Intersection Observer)
const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.05 // Lower threshold for better mobile trigger response
};

const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('animate');
            observer.unobserve(entry.target); // Stop observing once animated
        }
    });
}, observerOptions);

// Projects horizontal carousel: arrows, progress bar, drag-to-scroll
function initProjectsCarousel() {
    const scroller = document.getElementById('projects-scroller');
    if (!scroller) return;

    const track = scroller.querySelector('.projects-track');
    const prevBtn = document.getElementById('proj-prev');
    const nextBtn = document.getElementById('proj-next');
    const progressBar = document.getElementById('proj-progress');

    const getStep = () => {
        const card = track.querySelector('.project-card');
        if (!card) return 400;
        const gap = parseFloat(getComputedStyle(track).gap) || 0;
        return card.getBoundingClientRect().width + gap;
    };

    const update = () => {
        const max = scroller.scrollWidth - scroller.clientWidth;
        const scrolled = scroller.scrollLeft;
        const percent = max > 0 ? Math.min(100, Math.max(0, (scrolled / max) * 100)) : 100;
        if (progressBar) progressBar.style.width = percent + '%';
        if (prevBtn) prevBtn.disabled = scrolled <= 2;
        if (nextBtn) nextBtn.disabled = scrolled >= max - 2;
    };

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            scroller.scrollBy({ left: getStep(), behavior: 'smooth' });
        });
    }
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            scroller.scrollBy({ left: -getStep(), behavior: 'smooth' });
        });
    }

    scroller.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    // Drag-to-scroll for mouse/pen (touch keeps native scrolling)
    let dragging = false;
    let dragged = false;
    let startX = 0;
    let startScroll = 0;

    scroller.addEventListener('pointerdown', (e) => {
        dragged = false; // always reset so a previous drag can't swallow the next tap/click
        if (e.pointerType === 'touch') return;
        dragging = true;
        startX = e.clientX;
        startScroll = scroller.scrollLeft;
        scroller.classList.add('dragging');
        // NOTE: no setPointerCapture here — capturing retargets the click event
        // to the scroller, so the project links would never open.
    });

    // Listeners on window so the drag keeps working outside the scroller
    window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        if (e.buttons === 0) { stopDrag(); return; } // pointer released outside the window
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 8) dragged = true;
        if (dragged) scroller.scrollLeft = startScroll - dx;
    });

    function stopDrag() {
        if (!dragging) return;
        dragging = false;
        scroller.classList.remove('dragging');
    }

    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);

    // Block link navigation if the pointer was dragged
    scroller.addEventListener('click', (e) => {
        if (dragged) {
            e.preventDefault();
            e.stopPropagation();
            dragged = false;
        }
    }, true);

    update();
}

// 3D tilt on project cards (fine pointers only)
function initCardTilt() {
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fineHover) return;

    document.querySelectorAll('.project-card').forEach((card) => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.setProperty('--ry', `${(px * 8).toFixed(2)}deg`);
            card.style.setProperty('--rx', `${(-py * 8).toFixed(2)}deg`);
        });

        card.addEventListener('mouseleave', () => {
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
        });
    });
}

// Ripple effect on buttons
function initButtonRipple() {
    document.querySelectorAll('.btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            const rect = btn.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const ripple = document.createElement('span');
            ripple.className = 'ripple';
            ripple.style.width = `${size}px`;
            ripple.style.height = `${size}px`;
            ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
            ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
            btn.appendChild(ripple);
            setTimeout(() => ripple.remove(), 700);
        });
    });
}

// Initialize everything on DOM load
document.addEventListener('DOMContentLoaded', () => {
    createParticles();

    // Mobile Menu Toggle
    const menuToggle = document.getElementById('menu-toggle');
    const navLinks = document.querySelector('.nav-links');
    const navItems = document.querySelectorAll('.nav-links a');

    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', () => {
            menuToggle.classList.toggle('active');
            navLinks.classList.toggle('active');
            document.body.classList.toggle('no-scroll');
        });

        navItems.forEach(item => {
            item.addEventListener('click', () => {
                menuToggle.classList.remove('active');
                navLinks.classList.remove('active');
                document.body.classList.remove('no-scroll');
            });
        });
    }

    // Select all elements to animate
    const animateElements = document.querySelectorAll(
        '.fade-in-up, .fade-in-scale, .reveal-left, .reveal-right, .reveal-up'
    );

    animateElements.forEach(el => {
        observer.observe(el);
    });

    initProjectsCarousel();
    initCardTilt();
    initButtonRipple();
});
