(() => {
  if (typeof allianceReleases === 'undefined') return;

  const siteRoot = new URL('../../', document.currentScript.src);
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
  const dateLabel = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

  function readEpisode(entry) {
    if (!entry || !['AMCLUA', 'The Unalienable'].includes(entry.publisher) || entry.status !== 'published'
      || !['American Liberty episode', 'Educational episode'].includes(entry.category) || !entry.seriesId) return null;
    if (![entry.id, entry.title, entry.description].every(value => typeof value === 'string' && value.trim())) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.releaseDate) || entry.releaseDate > today) return null;
    const date = new Date(entry.releaseDate + 'T00:00:00Z');
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== entry.releaseDate) return null;
    let video;
    try {
      video = new URL(entry.youtubeUrl);
    } catch {
      return null;
    }
    if (video.origin !== 'https://www.youtube.com' || video.pathname !== '/watch') return null;
    const videoId = video.searchParams.get('v');
    if (!/^[\w-]{11}$/.test(videoId ?? '')) return null;
    return { ...entry, date, videoId };
  }

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function createEpisode(episode, featured) {
    const card = node('article', '', featured ? 'home-video-card' : 'archive-card series-episode-card');
    const body = node('div');
    const title = node(featured ? 'h4' : 'h3', episode.title);
    const date = node('time', dateLabel.format(episode.date));
    date.dateTime = episode.releaseDate;
    const meta = node('p', '', 'feature-label');
    meta.append(featured ? 'Latest episode · ' : 'Published · ', date);
    const links = node('div', '', 'release-links');
    const watch = node('a', 'Watch on YouTube');
    watch.href = 'https://www.youtube.com/watch?v=' + episode.videoId;
    links.append(watch);
    if (episode.companionUrl) {
      try {
        const url = new URL(episode.companionUrl, siteRoot);
        if (url.href.startsWith(siteRoot.href)) {
          const companion = node('a', 'Companion materials');
          companion.href = url.href;
          links.append(companion);
        }
      } catch {
        // A malformed optional companion link should not hide a released episode.
      }
    }
    body.append(meta, title, node('p', episode.description), links);
    if (featured) {
      const thumbnail = node('img');
      thumbnail.src = 'https://i.ytimg.com/vi/' + episode.videoId + '/hqdefault.jpg';
      thumbnail.alt = '';
      thumbnail.width = 480;
      thumbnail.height = 360;
      thumbnail.addEventListener('error', () => {
        thumbnail.remove();
        card.classList.add('home-video-without-image');
      }, { once: true });
      card.append(thumbnail);
    }
    card.append(body);
    return card;
  }

  const episodes = allianceReleases.map(readEpisode).filter(Boolean)
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate) || a.id.localeCompare(b.id));
  for (const container of document.querySelectorAll('[data-latest-series]')) {
    const latest = episodes.filter(entry => entry.seriesId === container.dataset.latestSeries).at(-1);
    if (latest) container.replaceChildren(createEpisode(latest, true));
  }
  for (const container of document.querySelectorAll('[data-series-episodes]')) {
    const entries = episodes.filter(entry => entry.seriesId === container.dataset.seriesEpisodes);
    container.replaceChildren(...entries.map(entry => createEpisode(entry, false)));
    const publishedIds = new Set(entries.map(entry => entry.id));
    for (const upcoming of container.parentElement.querySelectorAll('[data-upcoming-episode]')) {
      upcoming.hidden = publishedIds.has(upcoming.dataset.upcomingEpisode);
    }
  }
})();
