// What both pages share: asking TMDB for movies, and showing one.

const TMDB_KEY = 'aeb85d16b333a4e890b3632d147b264f';
const NO_POSTER = './images/movieplaceholder.png';

const GENRES = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

const askTmdb = async (path, params = {}, signal) => {
  const query = new URLSearchParams({ api_key: TMDB_KEY, ...params });
  const response = await fetch(`https://api.themoviedb.org/3/${path}?${query}`, { signal });
  if (!response.ok) throw new Error(`TMDB replied ${response.status}`);
  return response.json();
};

// Text goes in as text, never as HTML, since titles and overviews come from TMDB.
const make = (tag, className, ...children) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children.filter(Boolean));
  return element;
};

// '2026-12-24' on its own is read as UTC, which can show the day before.
const parseDate = (text) => new Date(`${text}T00:00`);
const formatDate = (text) =>
  (text ? parseDate(text).toLocaleDateString('en-US', { dateStyle: 'medium' }) : 'No release date');

const makePoster = (movie, size = 'w342') => {
  const image = make('img', 'poster');
  image.width = 342;
  image.height = 513;
  image.loading = 'lazy';
  image.alt = '';
  image.src = movie.poster_path ? `https://image.tmdb.org/t/p/${size}${movie.poster_path}` : NO_POSTER;
  image.addEventListener('error', () => { image.src = NO_POSTER; }, { once: true });
  return image;
};

const makeRating = ({ vote_average: rating, vote_count: votes }) => {
  if (!votes) return make('span', 'rating well', 'Not rated');
  const level = rating >= 8 ? 'high' : rating >= 5 ? 'middle' : 'low';
  return make('span', `rating rating--${level} well`, make('span', 'srOnly', 'Rating '), rating.toFixed(1));
};

/* ---------- Details window ---------- */

const details = make('dialog', 'details');
details.setAttribute('aria-labelledby', 'details-title');
document.body.append(details);
// A click on the dialog itself, not on something in it, is a click on the backdrop.
details.addEventListener('click', (e) => { if (e.target === details) details.close(); });

const showDetails = (movie) => {
  const title = make('h2', 'detailsTitle', movie.title);
  title.id = 'details-title';

  const close = make('button', 'btn btn--icon', make('span', 'icon icon--close icon--small'));
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => details.close());

  const link = make('a', 'btn', 'View on TMDB');
  link.href = `https://www.themoviedb.org/movie/${movie.id}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const genres = (movie.genre_ids ?? []).map((id) => GENRES[id]).filter(Boolean).join(', ');

  details.replaceChildren(make('div', 'detailsBox',
    make('div', 'detailsBar panel', title, close),
    make('div', 'detailsBody',
      make('div', 'posterFrame frame', makePoster(movie)),
      make('div', '',
        make('div', 'detailsFacts', makeRating(movie), make('span', '', formatDate(movie.release_date))),
        genres && make('p', 'detailsGenres', genres),
        make('p', '', movie.overview || 'No overview available.'),
        link))));
  details.showModal();
};

/* ---------- Movie cards ---------- */

const makeCard = (movie, note) => {
  const card = make('button', 'movieCard frame',
    makePoster(movie),
    make('span', 'movieTitle', movie.title),
    note ? make('span', 'movieNote', note) : makeRating(movie));
  card.type = 'button';
  card.addEventListener('click', () => showDetails(movie));
  return make('li', 'movieItem', card);
};

const makeRetry = (message, retry) => {
  const button = make('button', 'btn', 'Try again');
  button.type = 'button';
  button.addEventListener('click', retry);
  return [make('span', '', message), button];
};
