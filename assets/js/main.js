/**
 * Kontext LoRA Art - Gaming Website JavaScript
 * Main functionality for gaming website with AdSense optimization
 */

(function() {
    'use strict';

    // Game Management Class
    class GameManager {
        constructor() {
            this.games = [];
            this.currentGame = null;
            this.init();
        }

        init() {
            this.setupEventListeners();
            this.initializeGames();
            this.setupLazyLoading();
            this.trackUserEngagement();
        }

        setupEventListeners() {
            // Game control buttons
            document.addEventListener('click', (e) => {
                if (e.target.matches('.fullscreen-btn')) {
                    this.toggleFullscreen(e);
                }
                if (e.target.matches('.refresh-btn')) {
                    this.refreshGame(e);
                }
                if (e.target.matches('.play-btn')) {
                    this.trackGamePlay(e);
                }
            });

            // Search functionality
            const searchInput = document.querySelector('.search-input');
            if (searchInput) {
                searchInput.addEventListener('input', this.debounce(this.handleSearch.bind(this), 300));
            }

            // Category filter
            const categoryFilters = document.querySelectorAll('.category-filter');
            categoryFilters.forEach(filter => {
                filter.addEventListener('click', this.handleCategoryFilter.bind(this));
            });

            // Keyboard navigation
            document.addEventListener('keydown', this.handleKeyboardNavigation.bind(this));
        }

        initializeGames() {
            const gameFrames = document.querySelectorAll('.game-iframe');
            gameFrames.forEach((iframe, index) => {
                iframe.addEventListener('load', () => {
                    this.onGameLoad(iframe);
                });
                
                // Add error handling
                iframe.addEventListener('error', () => {
                    this.onGameError(iframe);
                });
            });
        }

        toggleFullscreen(event) {
            const gameContainer = event.target.closest('.game-container');
            const iframe = gameContainer.querySelector('.game-iframe');
            
            if (!iframe) return;

            if (!document.fullscreenElement) {
                if (iframe.requestFullscreen) {
                    iframe.requestFullscreen();
                } else if (iframe.webkitRequestFullscreen) {
                    iframe.webkitRequestFullscreen();
                } else if (iframe.msRequestFullscreen) {
                    iframe.msRequestFullscreen();
                }
                event.target.textContent = 'Exit Fullscreen';
            } else {
                if (document.exitFullscreen) {
                    document.exitFullscreen();
                }
                event.target.textContent = 'Fullscreen';
            }

            // Track fullscreen usage for analytics
            this.trackEvent('game_interaction', 'fullscreen_toggle');
        }

        refreshGame(event) {
            const gameContainer = event.target.closest('.game-container');
            const iframe = gameContainer.querySelector('.game-iframe');
            
            if (iframe) {
                const currentSrc = iframe.src;
                iframe.src = '';
                setTimeout(() => {
                    iframe.src = currentSrc;
                }, 100);
                
                // Show loading state
                this.showLoadingState(gameContainer);
            }

            this.trackEvent('game_interaction', 'game_refresh');
        }

        handleSearch(event) {
            const query = event.target.value.toLowerCase().trim();
            const gameCards = document.querySelectorAll('.game-card');
            
            gameCards.forEach(card => {
                const title = card.querySelector('.game-card-title').textContent.toLowerCase();
                const description = card.querySelector('.game-card-description').textContent.toLowerCase();
                const category = card.querySelector('.game-card-category').textContent.toLowerCase();
                
                const isVisible = title.includes(query) || 
                                description.includes(query) || 
                                category.includes(query);
                
                card.style.display = isVisible ? 'block' : 'none';
            });

            // Track search behavior
            if (query.length > 2) {
                this.trackEvent('search', 'game_search', query);
            }
        }

        handleCategoryFilter(event) {
            event.preventDefault();
            const category = event.target.dataset.category;
            const gameCards = document.querySelectorAll('.game-card');
            
            // Update active filter
            document.querySelectorAll('.category-filter').forEach(f => f.classList.remove('active'));
            event.target.classList.add('active');
            
            gameCards.forEach(card => {
                const cardCategory = card.querySelector('.game-card-category').textContent.toLowerCase();
                const isVisible = category === 'all' || cardCategory === category.toLowerCase();
                card.style.display = isVisible ? 'block' : 'none';
            });

            this.trackEvent('filter', 'category_filter', category);
        }

        onGameLoad(iframe) {
            const gameContainer = iframe.closest('.game-container');
            this.hideLoadingState(gameContainer);
            
            // Track successful game load
            const gameTitle = document.querySelector('h1')?.textContent || 'Unknown Game';
            this.trackEvent('game_load', 'game_loaded', gameTitle);
        }

        onGameError(iframe) {
            const gameContainer = iframe.closest('.game-container');
            this.showErrorState(gameContainer);
            
            // Track game load errors
            const gameTitle = document.querySelector('h1')?.textContent || 'Unknown Game';
            this.trackEvent('game_error', 'game_load_failed', gameTitle);
        }

        showLoadingState(container) {
            let loader = container.querySelector('.game-loader');
            if (!loader) {
                loader = document.createElement('div');
                loader.className = 'game-loader';
                loader.innerHTML = `
                    <div class="loading"></div>
                    <p>Loading game...</p>
                `;
                container.appendChild(loader);
            }
            loader.style.display = 'flex';
        }

        hideLoadingState(container) {
            const loader = container.querySelector('.game-loader');
            if (loader) {
                loader.style.display = 'none';
            }
        }

        showErrorState(container) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'game-error';
            errorDiv.innerHTML = `
                <div class="error-content">
                    <h3>Game Failed to Load</h3>
                    <p>Sorry, this game couldn't be loaded. Please try refreshing the page.</p>
                    <button class="btn btn-primary refresh-btn">Try Again</button>
                </div>
            `;
            container.appendChild(errorDiv);
        }

        trackGamePlay(event) {
            const gameCard = event.target.closest('.game-card');
            const gameTitle = gameCard?.querySelector('.game-card-title')?.textContent || 'Unknown Game';
            
            this.trackEvent('game_interaction', 'game_play_click', gameTitle);
        }

        handleKeyboardNavigation(event) {
            // Escape key exits fullscreen
            if (event.key === 'Escape' && document.fullscreenElement) {
                document.exitFullscreen();
            }
            
            // Arrow keys for game navigation
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                this.navigateGames(event.key === 'ArrowRight');
            }
        }

        navigateGames(forward = true) {
            const gameCards = document.querySelectorAll('.game-card:not([style*="display: none"])');
            if (gameCards.length === 0) return;
            
            const currentIndex = Array.from(gameCards).findIndex(card => 
                card.classList.contains('focused')
            );
            
            let nextIndex;
            if (currentIndex === -1) {
                nextIndex = 0;
            } else {
                nextIndex = forward ? 
                    (currentIndex + 1) % gameCards.length : 
                    (currentIndex - 1 + gameCards.length) % gameCards.length;
            }
            
            // Remove previous focus
            gameCards.forEach(card => card.classList.remove('focused'));
            
            // Add focus to next game
            gameCards[nextIndex].classList.add('focused');
            gameCards[nextIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        setupLazyLoading() {
            const imageObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        img.src = img.dataset.src;
                        img.classList.remove('lazy');
                        observer.unobserve(img);
                    }
                });
            });

            document.querySelectorAll('img[data-src]').forEach(img => {
                imageObserver.observe(img);
            });
        }

        trackUserEngagement() {
            // Track time spent on page
            let startTime = Date.now();
            let pageViewId = this.generateId();
            
            // Track scroll depth
            let maxScrollDepth = 0;
            const trackScrollDepth = this.throttle(() => {
                const scrollDepth = Math.round(
                    (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100
                );
                maxScrollDepth = Math.max(maxScrollDepth, scrollDepth);
            }, 1000);
            
            window.addEventListener('scroll', trackScrollDepth);
            
            // Track page exit
            window.addEventListener('beforeunload', () => {
                const timeSpent = Date.now() - startTime;
                this.trackEvent('engagement', 'time_on_page', null, timeSpent);
                this.trackEvent('engagement', 'scroll_depth', null, maxScrollDepth);
            });
        }

        // Analytics and tracking
        trackEvent(category, action, label = null, value = null) {
            // Google Analytics 4 event tracking
            if (typeof gtag !== 'undefined') {
                const eventData = {
                    event_category: category,
                    event_label: label
                };
                if (value !== null) {
                    eventData.value = value;
                }
                gtag('event', action, eventData);
            }
            
            // Console logging for development
            if (process.env.NODE_ENV === 'development') {
                console.log('Event tracked:', { category, action, label, value });
            }
        }

        // Utility functions
        debounce(func, wait) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func(...args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        }

        throttle(func, limit) {
            let inThrottle;
            return function() {
                const args = arguments;
                const context = this;
                if (!inThrottle) {
                    func.apply(context, args);
                    inThrottle = true;
                    setTimeout(() => inThrottle = false, limit);
                }
            }
        }

        generateId() {
            return Math.random().toString(36).substr(2, 9);
        }
    }

    // SEO and Performance utilities
    class SEOManager {
        constructor() {
            this.init();
        }

        init() {
            this.updateMetaTags();
            this.generateBreadcrumbs();
            this.setupStructuredData();
        }

        updateMetaTags() {
            // Dynamic meta tag updates based on current page
            const pageTitle = document.querySelector('h1')?.textContent;
            if (pageTitle) {
                document.title = `${pageTitle} | Kontext LoRA Art - Free Online Games`;
            }
        }

        generateBreadcrumbs() {
            const breadcrumbContainer = document.querySelector('.breadcrumb ol');
            if (!breadcrumbContainer) return;

            const pathSegments = window.location.pathname.split('/').filter(segment => segment);
            const breadcrumbs = [{ name: 'Home', url: '/' }];

            let currentPath = '';
            pathSegments.forEach(segment => {
                currentPath += `/${segment}`;
                breadcrumbs.push({
                    name: this.formatBreadcrumbName(segment),
                    url: currentPath
                });
            });

            breadcrumbContainer.innerHTML = breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return `<li${isLast ? ' aria-current="page"' : ''}>${
                    isLast ? crumb.name : `<a href="${crumb.url}">${crumb.name}</a>`
                }</li>`;
            }).join('');
        }

        formatBreadcrumbName(segment) {
            return segment.split('-').map(word => 
                word.charAt(0).toUpperCase() + word.slice(1)
            ).join(' ');
        }

        setupStructuredData() {
            // Add structured data for games and website
            const structuredData = {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "name": "Kontext LoRA Art",
                "url": window.location.origin,
                "description": "Play free online games at Kontext LoRA Art. Discover arcade games, puzzles, action games and more.",
                "potentialAction": {
                    "@type": "SearchAction",
                    "target": `${window.location.origin}/search?q={search_term_string}`,
                    "query-input": "required name=search_term_string"
                }
            };

            const script = document.createElement('script');
            script.type = 'application/ld+json';
            script.textContent = JSON.stringify(structuredData);
            document.head.appendChild(script);
        }
    }

    // AdSense optimization
    class AdSenseManager {
        constructor() {
            this.init();
        }

        init() {
            this.setupAdRefresh();
            this.trackAdPerformance();
            this.optimizeAdPlacement();
        }

        setupAdRefresh() {
            // Refresh ads after user interaction to improve performance
            let adRefreshTimer;
            const refreshAds = () => {
                if (typeof googletag !== 'undefined') {
                    googletag.pubads().refresh();
                }
            };

            // Refresh ads after 30 seconds of inactivity
            const resetRefreshTimer = () => {
                clearTimeout(adRefreshTimer);
                adRefreshTimer = setTimeout(refreshAds, 30000);
            };

            document.addEventListener('click', resetRefreshTimer);
            document.addEventListener('scroll', resetRefreshTimer);
        }

        trackAdPerformance() {
            // Track ad viewability and performance
            const observerOptions = {
                threshold: 0.5,
                rootMargin: '0px'
            };

            const adObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const adElement = entry.target;
                        this.trackAdView(adElement);
                    }
                });
            }, observerOptions);

            document.querySelectorAll('[data-ad-slot]').forEach(ad => {
                adObserver.observe(ad);
            });
        }

        trackAdView(adElement) {
            const adSlot = adElement.dataset.adSlot;
            // Track ad impressions for optimization
            if (typeof gtag !== 'undefined') {
                gtag('event', 'ad_impression', {
                    event_category: 'ads',
                    event_label: adSlot
                });
            }
        }

        optimizeAdPlacement() {
            // Dynamically adjust ad placement based on content
            const contentHeight = document.querySelector('.main-content')?.offsetHeight || 0;
            const minDistance = 600; // Minimum distance between ads

            if (contentHeight > 1200) {
                this.insertMidContentAds();
            }
        }

        insertMidContentAds() {
            const paragraphs = document.querySelectorAll('.main-content p');
            if (paragraphs.length > 3) {
                const midPoint = Math.floor(paragraphs.length / 2);
                const adContainer = this.createAdContainer();
                paragraphs[midPoint].after(adContainer);
            }
        }

        createAdContainer() {
            const container = document.createElement('div');
            container.className = 'ad-container';
            container.innerHTML = `
                <div class="ad-label">Advertisement</div>
                <div data-ad-slot="mid-content" style="min-height: 250px; background: var(--surface); border-radius: var(--radius-md);"></div>
            `;
            return container;
        }
    }

    // Initialize everything when DOM is loaded
    document.addEventListener('DOMContentLoaded', () => {
        new GameManager();
        new SEOManager();
        new AdSenseManager();
        
        // Initialize any additional features
        initializeAccessibility();
        setupServiceWorker();
    });

    // Accessibility improvements
    function initializeAccessibility() {
        // Add skip navigation
        const skipNav = document.createElement('a');
        skipNav.href = '#main-content';
        skipNav.className = 'sr-only';
        skipNav.textContent = 'Skip to main content';
        skipNav.addEventListener('focus', () => {
            skipNav.classList.remove('sr-only');
        });
        skipNav.addEventListener('blur', () => {
            skipNav.classList.add('sr-only');
        });
        document.body.insertBefore(skipNav, document.body.firstChild);

        // Improve focus management
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                document.body.classList.add('keyboard-navigation');
            }
        });

        document.addEventListener('mousedown', () => {
            document.body.classList.remove('keyboard-navigation');
        });
    }

    // Service Worker for offline support and performance
    function setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('Service Worker registered successfully');
                })
                .catch(error => {
                    console.log('Service Worker registration failed');
                });
        }
    }

    // Global error handling
    window.addEventListener('error', (event) => {
        console.error('JavaScript error:', event.error);
        
        // Track errors for debugging
        if (typeof gtag !== 'undefined') {
            gtag('event', 'exception', {
                description: event.error?.message || 'Unknown error',
                fatal: false
            });
        }
    });

    // Expose useful functions globally
    window.KontextLoRAGames = {
        trackEvent: (category, action, label, value) => {
            // Allow external tracking calls
            if (typeof gtag !== 'undefined') {
                gtag('event', action, {
                    event_category: category,
                    event_label: label,
                    value: value
                });
            }
        },
        
        refreshGame: () => {
            // Refresh the hero game iframe
            const iframe = document.querySelector('.hero-game iframe');
            if (iframe) {
                const currentSrc = iframe.src;
                iframe.src = '';
                setTimeout(() => {
                    iframe.src = currentSrc;
                }, 100);
                
                // Track the refresh event
                window.KontextLoRAGames.trackEvent('game_interaction', 'hero_game_refresh');
            }
        }
    };
})();