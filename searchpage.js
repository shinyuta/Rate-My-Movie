// Search page: every movie, narrowed down by words, genres and rating.

const LAST_PAGE = 500; // TMDB serves no more than this.
const PAGES_PER_LOAD = 20;

const form = document.getElementById('form');
const search = document.getElementById('search');
const heading = document.getElementById('results-title');
const grid = document.getElementById('main');
const status = document.getElementById('status');
const filterButton = document.getElementById('filterbutton');
const filters = document.getElementById('filters');
const tags = document.getElementById('tags');
const minRating = document.getElementById('min-rating');
const sort = document.getElementById('sort');

const chosenGenres = new Set();
let term = new URLSearchParams(location.search).get('search')?.trim() ?? '';

let movies = new Map(); // id → { movie, card }
let nextPage = 1;
let totalPages = 1;
let loading = false;
let failed = false;
let request = new AbortController();

/* ---------- Asking for movies ---------- */

const askForPage = (page, signal) => {
  if (term) return askTmdb('search/movie', { query: term, page }, signal);

  const params = { page, sort_by: 'popularity.desc' };
  if (chosenGenres.size) params.with_genres = [...chosenGenres].join(',');
  if (minRating.value) params['vote_average.gte'] = minRating.value;
  if (sort.value) params.sort_by = `vote_average.${sort.value}`;
  // Otherwise movies with a single perfect or terrible vote come first.
  if (minRating.value || sort.value) params['vote_count.gte'] = 200;
  return askTmdb('discover/movie', params, signal);
};

// TMDB can't filter a word search, so that happens here.
const matches = (movie) => {
  if (!term) return true;
  return [...chosenGenres].every((id) => movie.genre_ids?.includes(id))
    && movie.vote_average >= Number(minRating.value);
};

const addMovies = (results) => {
  results.forEach((movie) => {
    if (movies.has(movie.id)) return;
    const card = makeCard(movie);
    movies.set(movie.id, { movie, card });
    grid.append(card);
  });

  if (term && sort.value) {
    const direction = sort.value === 'desc' ? -1 : 1;
    const sorted = [...movies.values()].sort((a, b) =>
      // Unrated movies go last either way.
      Boolean(b.movie.vote_count) - Boolean(a.movie.vote_count)
      || direction * (a.movie.vote_average - b.movie.vote_average));
    grid.append(...sorted.map(({ card }) => card));
  }
};

const nearEnd = () => status.getBoundingClientRect().top < innerHeight + 600;

const load = async () => {
  if (loading || failed || nextPage > totalPages) return;
  const { signal } = request;
  loading = true;
  status.textContent = 'Loading';

  try {
    let found = [];
    for (let i = 0; i < PAGES_PER_LOAD && !found.length && nextPage <= totalPages; i += 1) {
      const data = await askForPage(nextPage, signal);
      if (signal.aborted) return;
      totalPages = Math.min(data.total_pages, LAST_PAGE);
      nextPage += 1;
      found = data.results.filter(matches);
    }
    addMovies(found);
    // That many pages with no match means the rest won't be worth the wait.
    if (!found.length) totalPages = 0;
    status.textContent = movies.size ? '' : 'No movies found.';
  } catch {
    if (signal.aborted) return;
    failed = true;
    status.replaceChildren(...makeRetry("Couldn't load movies.", () => {
      failed = false;
      load();
    }));
  } finally {
    if (!signal.aborted) loading = false;
  }

  // Tall screens can need more than one page before there's anything to scroll.
  if (nearEnd()) load();
};

// Drops whatever is still loading, so old results can't land in a new list.
const startOver = () => {
  request.abort();
  request = new AbortController();
  movies = new Map();
  nextPage = 1;
  totalPages = 1;
  loading = false;
  failed = false;
  grid.replaceChildren();
  heading.textContent = term ? `Results for “${term}”` : 'Movies';
  document.title = `${term || 'Search'} | Rate My Movie`;
  load();
};

new IntersectionObserver(() => { if (nearEnd()) load(); }, { rootMargin: '600px' }).observe(status);

/* ---------- Search, filters and sorting ---------- */

const filtersChanged = () => {
  const count = chosenGenres.size + Boolean(minRating.value);
  filterButton.textContent = count ? `Filters (${count})` : 'Filters';
  startOver();
};

Object.entries(GENRES).sort((a, b) => a[1].localeCompare(b[1])).forEach(([id, name]) => {
  const tag = make('button', 'btn', name);
  tag.type = 'button';
  tag.setAttribute('aria-pressed', false);
  tag.addEventListener('click', () => {
    const on = !chosenGenres.delete(Number(id));
    if (on) chosenGenres.add(Number(id));
    tag.setAttribute('aria-pressed', on);
    filtersChanged();
  });
  tags.append(tag);
});

document.getElementById('clear').addEventListener('click', () => {
  chosenGenres.clear();
  minRating.value = '';
  [...tags.children].forEach((tag) => tag.setAttribute('aria-pressed', false));
  filtersChanged();
});

filterButton.addEventListener('click', () => {
  filters.hidden = !filters.hidden;
  filterButton.setAttribute('aria-expanded', !filters.hidden);
});

minRating.addEventListener('change', filtersChanged);
sort.addEventListener('change', startOver);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  term = search.value.trim();
  try {
    history.replaceState(null, '', term ? `?search=${encodeURIComponent(term)}` : location.pathname);
  } catch {
    // Some browsers don't allow this when the page is opened as a file.
  }
  startOver();
});

// The browser may put back what was chosen before, so start from the real state.
search.value = term;
minRating.value = '';
sort.value = '';
startOver();
