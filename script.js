// Home page: this week's movies, and the ones coming soon.

const isoDate = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

const daysFromNow = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

const showWeek = () => {
  const monday = daysFromNow(-((new Date().getDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const range = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).formatRange(monday, sunday);
  document.getElementById('week-title').textContent = `The week of ${range}`;
};

const makeSpotlight = (movie) => {
  const more = make('button', 'btn btn--primary', 'Details', make('span', 'srOnly', ` for ${movie.title}`));
  more.type = 'button';
  more.addEventListener('click', () => showDetails(movie));
  return make('article', 'spotlight',
    make('div', 'posterFrame frame', makePoster(movie)),
    make('div', '',
      make('h2', 'spotlightTitle', movie.title),
      make('p', 'spotlightText', movie.overview || 'No overview available.'),
      more));
};

const makeRanked = (movie) => {
  const button = make('button', 'ranked', make('span', 'rankedTitle', movie.title), makeRating(movie));
  button.type = 'button';
  button.addEventListener('click', () => showDetails(movie));
  return make('li', '', button);
};

const loadWeek = async () => {
  const spotlights = document.getElementById('spotlights');
  const topTen = document.getElementById('top-ten');
  spotlights.textContent = 'Loading';
  topTen.replaceChildren();
  try {
    const { results } = await askTmdb('trending/movie/week');
    spotlights.replaceChildren(...results.slice(0, 2).map(makeSpotlight));
    topTen.replaceChildren(...results.slice(0, 10).map(makeRanked));
  } catch {
    spotlights.replaceChildren(...makeRetry("Couldn't load this week's movies.", loadWeek));
  }
  document.getElementById('top-ten-section').hidden = !topTen.children.length;
};

const loadUpcoming = async () => {
  const list = document.getElementById('upcoming');
  const status = document.getElementById('upcoming-status');
  status.textContent = 'Loading';
  try {
    // The most anticipated US cinema releases of the next 60 days, soonest first.
    const { results } = await askTmdb('discover/movie', {
      region: 'US',
      with_release_type: '2|3',
      'primary_release_date.gte': isoDate(daysFromNow(1)),
      'primary_release_date.lte': isoDate(daysFromNow(60)),
      sort_by: 'popularity.desc',
    });
    const soonest = results.slice(0, 5).sort((a, b) => a.release_date.localeCompare(b.release_date));
    list.replaceChildren(...soonest.map((movie) => makeCard(movie, formatDate(movie.release_date))));
    status.textContent = soonest.length ? '' : 'No upcoming movies found.';
  } catch {
    status.replaceChildren(...makeRetry("Couldn't load upcoming movies.", loadUpcoming));
  }
};

showWeek();
loadWeek();
loadUpcoming();
