/**
 * scenario-filter.js — Scenario page filtering by category and search.
 *
 * A scenario can belong to several categories (its `scenario_categories`
 * front matter, rendered on the card as data-categories). Selecting a
 * category shows every card in it, including cards that sit in another
 * category's section.
 *
 * Filter state is mirrored in the URL query so filtered views can be shared:
 *   ?category=network&q=aws
 * Both parameters are optional; unknown values are ignored.
 */
(function () {
  'use strict';

  function toArray(list) {
    return Array.prototype.slice.call(list);
  }

  function init() {
    var filterRoot = document.getElementById('scenario-filter');
    if (!filterRoot) return;

    var categoryButtons = toArray(
      filterRoot.querySelectorAll('.scenario-filter__btn[data-filter]')
    );
    var searchInput = document.getElementById('scenario-filter-search');
    var resetBtn = document.getElementById('scenario-filter-reset');
    var emptyState = document.getElementById('scenario-filter-empty');
    var categorySections = toArray(document.querySelectorAll('.scenario-category'));

    if (categoryButtons.length === 0 || categorySections.length === 0) return;

    var knownCategories = categoryButtons.map(function (btn) {
      return btn.getAttribute('data-filter');
    });

    var state = {
      category: 'all',
      query: ''
    };

    function normalize(text) {
      return (text || '').toLowerCase();
    }

    function cardCategories(card, sectionCategory) {
      var holder = card.querySelector('.scenario-card__categories[data-categories]');
      var list = holder ? holder.getAttribute('data-categories').split(/\s+/).filter(Boolean) : [];
      // A card always belongs to the section it sits in.
      if (sectionCategory && list.indexOf(sectionCategory) === -1) list.push(sectionCategory);
      return list;
    }

    function cardMatchesSearch(card) {
      if (!state.query) return true;
      return normalize(card.textContent).indexOf(state.query) !== -1;
    }

    function syncButtons() {
      categoryButtons.forEach(function (btn) {
        var isActive = btn.getAttribute('data-filter') === state.category;
        btn.classList.toggle('scenario-filter__btn--active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    }

    function applyFilters() {
      var visibleCount = 0;

      categorySections.forEach(function (section) {
        var sectionCategory = section.getAttribute('data-category');
        var cards = toArray(section.querySelectorAll('.scenario-card'));

        var sectionVisible = false;
        cards.forEach(function (card) {
          var matchesCategory =
            state.category === 'all' ||
            cardCategories(card, sectionCategory).indexOf(state.category) !== -1;
          var visible = matchesCategory && cardMatchesSearch(card);
          card.classList.toggle('scenario-card--hidden', !visible);

          toArray(card.querySelectorAll('.scenario-card__category[data-category]')).forEach(function (el) {
            el.classList.toggle(
              'scenario-card__category--selected',
              el.getAttribute('data-category') === state.category
            );
          });

          if (visible) {
            sectionVisible = true;
            visibleCount += 1;
          }
        });

        section.classList.toggle('scenario-category--hidden', !sectionVisible);
      });

      if (emptyState) {
        emptyState.hidden = visibleCount > 0;
      }
    }

    function readUrl() {
      var params = new URLSearchParams(window.location.search);

      var category = params.get('category');
      if (category && knownCategories.indexOf(category) !== -1) {
        state.category = category;
      }

      var q = params.get('q') || '';
      state.query = normalize(q).trim();
      if (searchInput) searchInput.value = q;
    }

    // Search updates the URL only after typing pauses, to stay under the
    // browser's replaceState rate limit (Safari throws past 100 calls / 30s).
    var urlTimer = null;

    function scheduleUrlWrite() {
      clearTimeout(urlTimer);
      urlTimer = setTimeout(writeUrl, 300);
    }

    function writeUrl() {
      clearTimeout(urlTimer);
      if (!window.history || !window.history.replaceState) return;
      var params = new URLSearchParams(window.location.search);
      params.delete('category');
      params.delete('q');

      if (state.category !== 'all') params.set('category', state.category);
      if (state.query) params.set('q', state.query);

      var query = params.toString();
      var url = window.location.pathname + (query ? '?' + query : '') + window.location.hash;
      if (url === window.location.pathname + window.location.search + window.location.hash) return;
      try {
        window.history.replaceState(window.history.state, '', url);
      } catch (e) {
        // Rate limited: the filters still work, only the URL lags behind.
      }
    }

    categoryButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.category = btn.getAttribute('data-filter') || 'all';
        syncButtons();
        applyFilters();
        writeUrl();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.query = normalize(searchInput.value).trim();
        applyFilters();
        scheduleUrlWrite();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.category = 'all';
        state.query = '';
        if (searchInput) searchInput.value = '';
        syncButtons();
        applyFilters();
        writeUrl();
      });
    }

    readUrl();
    syncButtons();
    applyFilters();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
