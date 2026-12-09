/**
 * scenario-filter.js — Scenario page filtering by category, tags and search.
 *
 * Filter state is mirrored in the URL query so filtered views can be shared:
 *   ?category=network&tags=storage,cloud&match=all&q=aws
 * All parameters are optional; unknown values are ignored.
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
    var tagButtons = toArray(
      filterRoot.querySelectorAll('.scenario-filter__btn[data-tag]')
    );
    var matchButtons = toArray(
      filterRoot.querySelectorAll('.scenario-filter__match-btn[data-match]')
    );
    var searchInput = document.getElementById('scenario-filter-search');
    var resetBtn = document.getElementById('scenario-filter-reset');
    var emptyState = document.getElementById('scenario-filter-empty');
    var categorySections = toArray(document.querySelectorAll('.scenario-category'));

    if (categoryButtons.length === 0 || categorySections.length === 0) return;

    var knownCategories = categoryButtons.map(function (btn) {
      return btn.getAttribute('data-filter');
    });
    var knownTags = tagButtons.map(function (btn) {
      return btn.getAttribute('data-tag');
    });

    var state = {
      category: 'all',
      tags: [],
      match: 'any',
      query: ''
    };

    function normalize(text) {
      return (text || '').toLowerCase();
    }

    function cardTags(card) {
      var holder = card.querySelector('.scenario-tags[data-tags]');
      if (!holder) return [];
      return holder.getAttribute('data-tags').split(/\s+/).filter(Boolean);
    }

    function cardMatchesSearch(card) {
      if (!state.query) return true;
      return normalize(card.textContent).indexOf(state.query) !== -1;
    }

    function cardMatchesTags(card) {
      if (state.tags.length === 0) return true;
      var tags = cardTags(card);
      var test = function (tag) {
        return tags.indexOf(tag) !== -1;
      };
      return state.match === 'all' ? state.tags.every(test) : state.tags.some(test);
    }

    function syncButtons() {
      categoryButtons.forEach(function (btn) {
        var isActive = btn.getAttribute('data-filter') === state.category;
        btn.classList.toggle('scenario-filter__btn--active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      tagButtons.forEach(function (btn) {
        var isActive = state.tags.indexOf(btn.getAttribute('data-tag')) !== -1;
        btn.classList.toggle('scenario-filter__btn--active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      matchButtons.forEach(function (btn) {
        var isActive = btn.getAttribute('data-match') === state.match;
        btn.classList.toggle('scenario-filter__match-btn--active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    }

    function highlightCardTags(card) {
      toArray(card.querySelectorAll('.scenario-tag[data-tag]')).forEach(function (el) {
        var selected = state.tags.indexOf(el.getAttribute('data-tag')) !== -1;
        el.classList.toggle('scenario-tag--selected', selected);
      });
    }

    function applyFilters() {
      var visibleCount = 0;

      categorySections.forEach(function (section) {
        var category = section.getAttribute('data-category');
        var matchesCategory = state.category === 'all' || category === state.category;
        var cards = toArray(section.querySelectorAll('.scenario-card'));

        var sectionVisible = false;
        cards.forEach(function (card) {
          var visible = matchesCategory && cardMatchesSearch(card) && cardMatchesTags(card);
          card.classList.toggle('scenario-card--hidden', !visible);
          highlightCardTags(card);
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

      var tags = (params.get('tags') || '').split(',').map(function (t) {
        return t.trim().toLowerCase();
      });
      state.tags = tags.filter(function (t, i) {
        return t && knownTags.indexOf(t) !== -1 && tags.indexOf(t) === i;
      });

      if (params.get('match') === 'all') {
        state.match = 'all';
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
      params.delete('tags');
      params.delete('match');
      params.delete('q');

      if (state.category !== 'all') params.set('category', state.category);
      if (state.tags.length) params.set('tags', state.tags.join(','));
      if (state.match === 'all') params.set('match', 'all');
      if (state.query) params.set('q', state.query);

      // URLSearchParams encodes "," as %2C; keep tag lists readable.
      var query = params.toString().replace(/%2C/gi, ',');
      var url = window.location.pathname + (query ? '?' + query : '') + window.location.hash;
      if (url === window.location.pathname + window.location.search + window.location.hash) return;
      try {
        window.history.replaceState(window.history.state, '', url);
      } catch (e) {
        // Rate limited: the filters still work, only the URL lags behind.
      }
    }

    function update() {
      syncButtons();
      applyFilters();
      writeUrl();
    }

    categoryButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.category = btn.getAttribute('data-filter') || 'all';
        update();
      });
    });

    tagButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tag = btn.getAttribute('data-tag');
        var index = state.tags.indexOf(tag);
        if (index === -1) {
          state.tags.push(tag);
        } else {
          state.tags.splice(index, 1);
        }
        update();
      });
    });

    matchButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.match = btn.getAttribute('data-match') === 'all' ? 'all' : 'any';
        update();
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
        state.tags = [];
        state.match = 'any';
        state.query = '';
        if (searchInput) searchInput.value = '';
        update();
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
