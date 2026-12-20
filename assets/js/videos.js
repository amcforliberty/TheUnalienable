(() => {
  const root = new URL('../../', document.currentScript.src);
  const config = window.unalienableChannel;
  if (!config) return;
  const channel = config.url;
  const mounts = [...document.querySelectorAll('[data-video-feed]')];
  const cacheKey = 'public-uploads-' + config.id;
  const maxAge = 15 * 60 * 1000;
  const node = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  const link = (url, text) => {
    const a = node('a', text);
    a.href = url;
    return a;
  };
  const date = new Intl.DateTimeFormat('en-US', {dateStyle:'long', timeZone:'UTC'});
  const fresh = time => Number.isFinite(time) && time <= Date.now() && Date.now() - time < maxAge;
  let signature;
  function render(feed, unavailable = false) {
    const unique = new Map();
    if (feed?.channelId === config.id && Array.isArray(feed.videos)) {
      for (const v of feed.videos) {
        if (!v || v.channelId !== config.id || !/^[A-Za-z0-9_-]{11}$/.test(v.id)
          || typeof v.title !== 'string' || !Number.isFinite(Date.parse(v.publishedAt))
          || Date.parse(v.publishedAt) > Date.now() || (v.privacyStatus && v.privacyStatus !== 'public')
          || v.deleted || v.liveBroadcastContent === 'upcoming') continue;
        unique.set(v.id, v);
      }
    }
    const list = [...unique.values()].sort((a,b) => Date.parse(b.publishedAt)-Date.parse(a.publishedAt) || a.id.localeCompare(b.id));
    const next = JSON.stringify([list,unavailable]);
    if (signature === next) return;
    signature = next;
    for (const mount of mounts) {
      const mode = mount.dataset.videoFeed;
      const shown = mode === 'latest' ? list.slice(0,1) : mode === 'series' ? list.filter(v => v.seriesIds?.includes(mount.dataset.videoSeries)) : list;
      mount.replaceChildren();
      if (!shown.length) {
        const p = node('p');
        if (mode === 'latest') p.append(link(new URL('videos.html',root),'Videos & educational series'),document.createTextNode(' · '));
        else p.append(document.createTextNode(unavailable ? 'Visit YouTube to check current uploads. ' : 'Public educational videos will appear here as they are released. '));
        p.append(link(channel+'/videos',mode === 'latest'?'Official channel':'Visit the official channel'));
        mount.append(p);
        continue;
      }
      let section=mount;
      shown.forEach((v,index) => {
        if(mode === 'all' && index===1) mount.append(node('h2','Recent uploads'));
        if(mode === 'all' && index===5) {
          section=node('details');
          section.className='supplement';
          section.append(node('summary','Earlier uploads'));
          mount.append(section);
        }
        const article=node('article');
        article.className='u-card video-card'+(index===0 && mode==='all'?' video-feature':'');
        const h=node('h3');
        h.append(link('https://www.youtube.com/watch?v='+v.id,v.title));
        const time=node('time',date.format(Date.parse(v.publishedAt)));
        time.dateTime=v.publishedAt;
        article.append(h,time);
        if(mode!=='latest' && v.description) article.append(node('p',v.description.slice(0,220)));
        for (const key of v.seriesIds || []) {
          const name=window.unalienableSeriesNames?.[key];
          if(name) article.append(node('p',name));
        }
        const companion=window.unalienableVideoCompanions?.[v.id];
        if(companion) article.append(link(new URL(companion,root),'Companion reading'));
        section.append(article);
      });
      if(mode==='latest') mount.append(link(new URL('videos.html',root),'All videos & series'));
    }
  }
  async function json(url) {
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(9000)});
    if(!response.ok) throw Error('Unavailable');
    return response.json();
  }
  let busy=false;
  async function refresh() {
    if (busy) return;
    busy=true;
    try {
      // An explicit failed or expired validation must override any earlier cache.
      const health=await json(config.healthUrl);
      const run=health.workflow_runs?.find(r=>r.status==='completed');
      const verified=Date.parse(run?.updated_at);
      if(run?.conclusion!=='success'||!fresh(verified)){
        render(null,true);
        try{sessionStorage.removeItem(cacheKey)}catch{}
        return;
      }
      const feed=await json(new URL('assets/data/videos.json',root));
      if(feed.channelId!==config.id||!Array.isArray(feed.videos)) throw Error('Invalid channel');
      render(feed);
      try{sessionStorage.setItem(cacheKey,JSON.stringify({verified,feed}))}catch{}
    } catch {
      let cached;
      try{cached=JSON.parse(sessionStorage.getItem(cacheKey))}catch{}
      if(fresh(cached?.verified)) render(cached.feed);
      else render(null,true);
    } finally {busy=false}
  }
  if (!config.syncEnabled || !config.healthUrl || location.protocol==='file:') {
    render(null,!!config.syncEnabled);
    return;
  }
  refresh();
  setInterval(refresh,300000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) refresh()});
})();
