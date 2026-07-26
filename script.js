// Theme Toggle Logic
function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');
    
    // Check local storage or system preference
    const currentTheme = localStorage.getItem('theme') || (prefersDarkScheme.matches ? 'dark' : 'light');
    
    if (currentTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        if(themeToggle) themeToggle.innerHTML = '☀️';
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        if(themeToggle) themeToggle.innerHTML = '🌙';
    }

    if(themeToggle) {
        themeToggle.addEventListener('click', function() {
            let theme = document.documentElement.getAttribute('data-theme');
            let newTheme = theme === 'dark' ? 'light' : 'dark';
            
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            
            themeToggle.innerHTML = newTheme === 'dark' ? '☀️' : '🌙';
        });
    }
}

// Slider Logic
let currentSlide = 0;
let slides = [];

function initSlider() {
    slides = document.querySelectorAll('.slide');
    if(slides.length === 0) return;
    
    // Lightbox Setup
    const lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.innerHTML = `
        <span class="lightbox-close">&times;</span>
        <img src="" alt="Enlarged image">
    `;
    document.body.appendChild(lightbox);
    
    const lightboxImg = lightbox.querySelector('img');
    const lightboxClose = lightbox.querySelector('.lightbox-close');

    slides.forEach((slide) => {
        slide.addEventListener('click', () => {
            lightboxImg.src = slide.src;
            lightbox.classList.add('active');
        });
    });

    lightboxClose.addEventListener('click', () => {
        lightbox.classList.remove('active');
    });

    lightbox.addEventListener('click', (e) => {
        if(e.target === lightbox) {
            lightbox.classList.remove('active');
        }
    });
}

window.changeSlide = function(direction) {
    if(slides.length === 0) return;
    
    slides[currentSlide].classList.remove('active');
    
    currentSlide += direction;
    
    if (currentSlide >= slides.length) { currentSlide = 0; }
    if (currentSlide < 0) { currentSlide = slides.length - 1; }
    
    slides[currentSlide].classList.add('active');
};

// Initialize everything on load
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initSlider();
});
