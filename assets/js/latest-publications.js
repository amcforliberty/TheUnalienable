(() => {
  const feature = document.getElementById('latest-releases');
  if (!feature || typeof allianceReleases === 'undefined') return;
  const launchPreview = new URLSearchParams(window.location.search).get('launch-preview') === '1';

  const publicationCategories = new Set([
    'American Liberty episode',
    'Educational episode',
    'Legislative brief',
    'Budgetary brief',
    'Independent policy review',
    'Educational compilation',
    'Original research'
  ]);
  const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
  const dateFormatMonth = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const localDate = new Date();
  const cutoff = [
    localDate.getFullYear(),
    String(localDate.getMonth() + 1).padStart(2, '0'),
    String(localDate.getDate()).padStart(2, '0')
  ].join('-');

  function safeUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    if (/^[a-z][a-z\d+.-]*:|^[\\/]/i.test(value)) {
      return /^https:\/\//i.test(value) ? value : null;
    }
    return value;
  }

  function validEntry(release) {
    return release && ['AMCLUA', 'The Unalienable'].includes(release.publisher)
      && publicationCategories.has(release.category) && safeUrl(release.url)
      && [release.id, release.title, release.description].every(value => typeof value === 'string' && value.trim());
  }

  function eligible(release) {
    if (!validEntry(release) || release.status !== 'published') return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(release.releaseDate) || release.releaseDate > cutoff) return false;
    const date = new Date(release.releaseDate + 'T00:00:00Z');
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === release.releaseDate;
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function releaseDate(entry) {
    if (entry.status === 'approved-for-launch') {
      return element('span', /^\d{4}-(0[1-9]|1[0-2])$/.test(entry.preparedDate)
        ? dateFormatMonth.format(new Date(entry.preparedDate + '-01T00:00:00Z')) + ' edition · Upcoming'
        : 'Upcoming', 'release-pending');
    }
    const time = element('time', dateFormat.format(new Date(entry.releaseDate + 'T00:00:00Z')));
    time.dateTime = entry.releaseDate;
    return time;
  }

  const newest = allianceReleases.filter(eligible).sort((left, right) =>
    right.releaseDate.localeCompare(left.releaseDate)
    || (right.homepagePriority ?? 0) - (left.homepagePriority ?? 0)
    || left.id.localeCompare(right.id)
  );
  const upcoming = launchPreview
    ? allianceReleases.filter(entry => validEntry(entry) && entry.status === 'approved-for-launch')
      .sort((left, right) => (right.homepagePriority ?? 0) - (left.homepagePriority ?? 0))
    : [];
  const uniqueReleases = new Map();
  for (const entry of [...upcoming, ...newest]) {
    if (!uniqueReleases.has(entry.id)) uniqueReleases.set(entry.id, entry);
  }
  const [featured, ...recent] = uniqueReleases.values();
  if (!featured) return;

  const article = element('article', '', 'release-lead');
  if (safeUrl(featured.cover)) {
    const image = element('img');
    image.src = featured.cover;
    image.alt = featured.coverAlt || '';
    article.classList.add('release-with-cover');
    article.append(image);
  }
  const body = element('div');
  const meta = element('p', '', 'release-meta');
  const labels = [featured.category, featured.designation].filter(Boolean);
  meta.append(labels.join(' · ') + (featured.status === 'published' ? ' · Published ' : ' · '), releaseDate(featured));
  const more = element('a', 'Open publication →', 'editorial-button');
  more.href = featured.url;
  more.setAttribute('aria-label', 'Open ' + featured.title);
  body.append(meta, element('h3', featured.title), element('p', featured.description), more);
  const allPublications=element('a','All publications','release-card-action');allPublications.href='publications.html';const allWrap=element('p');allWrap.append(allPublications);body.append(allWrap);article.append(body);
  feature.replaceChildren(article);
  if (upcoming.length) {
    feature.prepend(element('p', 'Launch preview · Upcoming documents have no release date yet.', 'release-preview-note'));
  }
  if (!recent.length) return;

  const list = element('ul', '', 'release-recent');
  for (const release of recent.slice(0, 2)) {
    const item = element('li');
    const date = element('p', '', 'release-card-date');
    if (release.status === 'published') date.append('Published ');
    date.append(releaseDate(release));
    const link = element('a', 'Open publication →', 'release-card-action');
    link.href = release.url;
    link.setAttribute('aria-label', 'Open ' + release.title);
    item.append(
      element('p', release.category, 'release-card-category'),
      element('h3', release.title),
      element('p', release.description),
      date,
      link
    );
    list.append(item);
  }
  feature.append(list);
})();
