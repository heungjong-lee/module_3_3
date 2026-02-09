// ===== 뉴스브리핑 앱 =====
(function () {
    'use strict';

    // --- 상태 관리 ---
    const state = {
        currentCategory: 'all',
        displayedCount: 9,
        searchQuery: '',
        sortBy: 'latest',
        isDarkMode: false,
    };

    // --- DOM 요소 캐시 ---
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const dom = {
        crawlStatus: $('#crawlStatus'),
        statsDashboard: $('#statsDashboard'),
        headlineSection: $('#headlineSection'),
        headlineGrid: $('#headlineGrid'),
        newsGrid: $('#newsGrid'),
        searchInput: $('#searchInput'),
        searchBtn: $('#searchBtn'),
        sortSelect: $('#sortSelect'),
        loadMoreBtn: $('#loadMoreBtn'),
        loadMore: $('#loadMore'),
        modalOverlay: $('#modalOverlay'),
        modalContent: $('#modalContent'),
        modalClose: $('#modalClose'),
        breakingText: $('#breakingText'),
        darkModeToggle: $('#darkModeToggle'),
        refreshBtn: $('#refreshBtn'),
        scrollTopBtn: $('#scrollTopBtn'),
        totalNews: $('#totalNews'),
        summarizedNews: $('#summarizedNews'),
        lastUpdate: $('#lastUpdate'),
        categoryBtns: $$('.category-btn'),
    };

    // --- 초기화 ---
    function init() {
        simulateCrawling();
        setupEventListeners();
        setupBreakingNews();
        setupScrollTop();
        loadDarkMode();
    }

    // --- 크롤링 시뮬레이션 ---
    function simulateCrawling() {
        dom.crawlStatus.classList.remove('hidden');
        dom.statsDashboard.classList.remove('visible');
        dom.headlineSection.style.display = 'none';

        setTimeout(() => {
            dom.crawlStatus.classList.add('hidden');
            dom.statsDashboard.classList.add('visible');
            dom.headlineSection.style.display = 'block';

            animateStats();
            renderHeadlines();
            renderNews();
        }, 1800);
    }

    // --- 통계 애니메이션 ---
    function animateStats() {
        const total = NEWS_DATABASE.length;
        animateNumber(dom.totalNews, total, 800);
        animateNumber(dom.summarizedNews, total, 1000);

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        dom.lastUpdate.textContent = timeStr;
    }

    function animateNumber(el, target, duration) {
        let start = 0;
        const step = target / (duration / 16);
        const timer = setInterval(() => {
            start += step;
            if (start >= target) {
                start = target;
                clearInterval(timer);
            }
            el.textContent = Math.floor(start);
        }, 16);
    }

    // --- 속보 배너 ---
    function setupBreakingNews() {
        dom.breakingText.textContent = BREAKING_NEWS.join('  ●  ');
    }

    // --- 헤드라인 렌더링 ---
    function renderHeadlines() {
        const headlines = NEWS_DATABASE.filter((n) => n.isHeadline).slice(0, 3);
        dom.headlineGrid.innerHTML = headlines.map((news, i) => createHeadlineCard(news, i)).join('');

        dom.headlineGrid.querySelectorAll('.headline-card').forEach((card) => {
            card.addEventListener('click', () => openModal(Number(card.dataset.id)));
        });
    }

    function createHeadlineCard(news, index) {
        return `
            <div class="headline-card" data-id="${news.id}" style="animation-delay: ${index * 0.1}s">
                <div class="card-image">
                    <div class="card-image-placeholder">
                        <i class="fas ${news.icon}"></i>
                    </div>
                </div>
                <div class="card-body">
                    <span class="card-category">${news.categoryLabel}</span>
                    <h3 class="card-title">${news.title}</h3>
                    <div class="card-meta">
                        <span><i class="fas fa-building"></i> ${news.source}</span>
                        <span><i class="far fa-clock"></i> ${news.time}</span>
                        <span><i class="far fa-eye"></i> ${formatNumber(news.views)}</span>
                    </div>
                </div>
            </div>
        `;
    }

    // --- 뉴스 리스트 렌더링 ---
    function renderNews() {
        let filtered = getFilteredNews();
        filtered = sortNews(filtered);

        const toShow = filtered.slice(0, state.displayedCount);
        dom.newsGrid.innerHTML = toShow.map((news, i) => createNewsCard(news, i)).join('');

        // 더보기 버튼 표시/숨김
        dom.loadMore.style.display = filtered.length > state.displayedCount ? 'block' : 'none';

        // 카드 클릭 이벤트
        dom.newsGrid.querySelectorAll('.news-card').forEach((card) => {
            card.addEventListener('click', () => openModal(Number(card.dataset.id)));
        });
    }

    function getFilteredNews() {
        let filtered = [...NEWS_DATABASE];

        if (state.currentCategory !== 'all') {
            filtered = filtered.filter((n) => n.category === state.currentCategory);
        }

        if (state.searchQuery) {
            const q = state.searchQuery.toLowerCase();
            filtered = filtered.filter(
                (n) =>
                    n.title.toLowerCase().includes(q) ||
                    n.summary.toLowerCase().includes(q) ||
                    n.keywords.some((k) => k.toLowerCase().includes(q)) ||
                    n.categoryLabel.includes(q)
            );
        }

        return filtered;
    }

    function sortNews(arr) {
        switch (state.sortBy) {
            case 'popular':
                return arr.sort((a, b) => b.views - a.views);
            case 'comments':
                return arr.sort((a, b) => b.comments - a.comments);
            default:
                return arr.sort((a, b) => {
                    const da = new Date(`${a.date}T${a.time}`);
                    const db = new Date(`${b.date}T${b.time}`);
                    return db - da;
                });
        }
    }

    function createNewsCard(news, index) {
        return `
            <div class="news-card" data-id="${news.id}" style="animation-delay: ${index * 0.06}s">
                <div class="card-image-placeholder">
                    <i class="fas ${news.icon}"></i>
                </div>
                <div class="card-body">
                    <span class="card-category">${news.categoryLabel}</span>
                    <h3 class="card-title">${highlightSearch(news.title)}</h3>
                    <p class="card-summary">${news.summary}</p>
                    <div class="card-meta">
                        <span><i class="fas fa-building"></i> ${news.source}</span>
                        <span><i class="far fa-clock"></i> ${news.time}</span>
                        <span><i class="far fa-eye"></i> ${formatNumber(news.views)}</span>
                        <span><i class="far fa-comment"></i> ${formatNumber(news.comments)}</span>
                    </div>
                    <div class="card-keywords">
                        ${news.keywords.map((k) => `<span class="keyword-tag">#${k}</span>`).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    // --- 검색어 하이라이트 ---
    function highlightSearch(text) {
        if (!state.searchQuery) return text;
        const regex = new RegExp(`(${escapeRegex(state.searchQuery)})`, 'gi');
        return text.replace(regex, '<mark style="background:#fef08a;padding:0 2px;border-radius:2px;">$1</mark>');
    }

    function escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // --- 모달 ---
    function openModal(id) {
        const news = NEWS_DATABASE.find((n) => n.id === id);
        if (!news) return;

        dom.modalContent.innerHTML = `
            <span class="modal-category">${news.categoryLabel}</span>
            <h2 class="modal-title">${news.title}</h2>
            <div class="modal-meta">
                <span><i class="fas fa-building"></i> ${news.source}</span>
                <span><i class="fas fa-user"></i> ${news.author}</span>
                <span><i class="far fa-calendar"></i> ${news.date}</span>
                <span><i class="far fa-clock"></i> ${news.time}</span>
                <span><i class="far fa-eye"></i> ${formatNumber(news.views)}</span>
            </div>

            <div class="ai-summary-box">
                <div class="ai-summary-header">
                    <i class="fas fa-robot"></i>
                    AI 요약
                </div>
                <p class="ai-summary-text">${news.aiSummary}</p>
            </div>

            <div class="key-points">
                <h4><i class="fas fa-key"></i> 핵심 포인트</h4>
                <ul class="key-point-list">
                    ${news.keyPoints.map((p) => `<li>${p}</li>`).join('')}
                </ul>
            </div>

            <div class="modal-body-text">
                ${news.content}
            </div>

            <div class="related-keywords">
                ${news.keywords.map((k) => `<span class="keyword-tag" data-keyword="${k}">#${k}</span>`).join('')}
            </div>
        `;

        dom.modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';

        // 키워드 클릭으로 검색
        dom.modalContent.querySelectorAll('.keyword-tag').forEach((tag) => {
            tag.addEventListener('click', (e) => {
                e.stopPropagation();
                const keyword = tag.dataset.keyword;
                closeModal();
                dom.searchInput.value = keyword;
                state.searchQuery = keyword;
                state.displayedCount = 9;
                renderNews();
            });
        });
    }

    function closeModal() {
        dom.modalOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }

    // --- 이벤트 리스너 ---
    function setupEventListeners() {
        // 카테고리
        dom.categoryBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
                dom.categoryBtns.forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                state.currentCategory = btn.dataset.category;
                state.displayedCount = 9;
                renderNews();
            });
        });

        // 검색
        dom.searchBtn.addEventListener('click', performSearch);
        dom.searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') performSearch();
        });

        // 정렬
        dom.sortSelect.addEventListener('change', () => {
            state.sortBy = dom.sortSelect.value;
            renderNews();
        });

        // 더보기
        dom.loadMoreBtn.addEventListener('click', () => {
            state.displayedCount += 6;
            renderNews();
        });

        // 모달 닫기
        dom.modalClose.addEventListener('click', closeModal);
        dom.modalOverlay.addEventListener('click', (e) => {
            if (e.target === dom.modalOverlay) closeModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeModal();
        });

        // 다크모드
        dom.darkModeToggle.addEventListener('click', toggleDarkMode);

        // 새로고침
        dom.refreshBtn.addEventListener('click', () => {
            dom.refreshBtn.querySelector('i').style.animation = 'spin 0.5s ease';
            setTimeout(() => {
                dom.refreshBtn.querySelector('i').style.animation = '';
            }, 500);
            state.displayedCount = 9;
            state.searchQuery = '';
            dom.searchInput.value = '';
            simulateCrawling();
        });

        // 로고 클릭 -> 홈
        document.querySelector('.logo').addEventListener('click', () => {
            state.currentCategory = 'all';
            state.searchQuery = '';
            state.displayedCount = 9;
            dom.searchInput.value = '';
            dom.categoryBtns.forEach((b) => b.classList.remove('active'));
            dom.categoryBtns[0].classList.add('active');
            renderNews();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    function performSearch() {
        state.searchQuery = dom.searchInput.value.trim();
        state.displayedCount = 9;
        renderNews();
    }

    // --- 다크모드 ---
    function toggleDarkMode() {
        state.isDarkMode = !state.isDarkMode;
        document.body.classList.toggle('dark', state.isDarkMode);
        const icon = dom.darkModeToggle.querySelector('i');
        icon.className = state.isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
        localStorage.setItem('darkMode', state.isDarkMode);
    }

    function loadDarkMode() {
        const saved = localStorage.getItem('darkMode');
        if (saved === 'true') {
            state.isDarkMode = true;
            document.body.classList.add('dark');
            dom.darkModeToggle.querySelector('i').className = 'fas fa-sun';
        }
    }

    // --- 맨 위로 버튼 ---
    function setupScrollTop() {
        window.addEventListener('scroll', () => {
            dom.scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
        });

        dom.scrollTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // --- 유틸 ---
    function formatNumber(num) {
        if (num >= 10000) return (num / 10000).toFixed(1) + '만';
        if (num >= 1000) return (num / 1000).toFixed(1) + '천';
        return String(num);
    }

    // --- 실행 ---
    document.addEventListener('DOMContentLoaded', init);
})();
