(function () {
  var CHANNEL_ID = "UC4U8zRSIFuWzYCRsDyR1J4A";
  var YT_ORIGIN = "https://www.youtube.com";
  var FEED_PATH = "/feeds/videos.xml";
  var API_HOST_A = "https://api.rss2json.com";
  var API_PATH_A = "/v1/api.json";
  var API_HOST_B = "https://rss2json.com";
  var API_PATH_B = "/api.json";

  function rssUrl() {
    return YT_ORIGIN + FEED_PATH + "?channel_id=" + CHANNEL_ID;
  }

  function rss2jsonUrl(host, path) {
    return host + path + "?rss_url=" + encodeURIComponent(rssUrl());
  }

  function channelUrl() {
    return YT_ORIGIN + "/channel/" + CHANNEL_ID;
  }

  function watchUrl(videoId) {
    if (!videoId) return channelUrl() + "/videos";
    return YT_ORIGIN + "/watch?v=" + videoId;
  }

  function thumbUrl(videoId) {
    return "https://i.ytimg.com/vi/" + videoId + "/hqdefault.jpg";
  }

  function videoIdFromLink(link) {
    if (!link) return "";
    try {
      var url = new URL(link);
      if (url.searchParams.get("v")) return url.searchParams.get("v");
      var parts = url.pathname.split("/");
      var at = parts.indexOf("video");
      if (at !== -1 && parts[at + 1]) return parts[at + 1];
    } catch (err) {
      var marker = "watch?v=";
      var at2 = String(link).indexOf(marker);
      if (at2 !== -1) return String(link).slice(at2 + marker.length).split("&")[0];
    }
    return "";
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function plainText(value) {
    return String(value || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .trim();
  }

  function summaryFrom(value) {
    var clean = plainText(value);
    if (!clean) return "This upload does not include a written summary.";
    if (clean.length <= 320) return clean;
    var cut = clean.slice(0, 320);
    var last = cut.lastIndexOf(" ");
    if (last > 220) cut = cut.slice(0, last);
    return cut + "…";
  }

  function renderMessage(target, title, body) {
    target.innerHTML =
      '<div class="channel-empty">' +
      '<p class="kicker">Public channel</p>' +
      "<h3 class=\"video-title-live\">" +
      escapeHtml(title) +
      "</h3>" +
      '<p class="video-desc-live">' +
      escapeHtml(body) +
      "</p>" +
      '<a class="btn" href="' +
      escapeHtml(channelUrl()) +
      '" target="_blank" rel="noopener noreferrer">Open the channel</a>' +
      "</div>";
  }

  function renderCard(target, opts) {
    var published = opts.published
      ? '<p class="meta" style="margin:0.55rem 0 0;">' + escapeHtml(opts.published) + "</p>"
      : "";
    var media = opts.thumb
      ? '<a href="' +
        escapeHtml(opts.href) +
        '" target="_blank" rel="noopener noreferrer">' +
        '<img src="' +
        escapeHtml(opts.thumb) +
        '" alt="Still image from the newest briefing on the Alliance channel">' +
        "</a>"
      : "";

    target.innerHTML =
      '<div class="video-dynamic-card">' +
      (media ? '<div class="video-thumb-frame">' + media + "</div>" : "") +
      '<div class="video-details-frame">' +
      '<span class="badge">Newest upload</span>' +
      published +
      '<h3 class="video-title-live">' +
      escapeHtml(opts.title) +
      "</h3>" +
      '<p class="meta" style="margin:0;">Summary</p>' +
      '<p class="video-desc-live">' +
      escapeHtml(opts.blurb) +
      "</p>" +
      '<a class="btn" href="' +
      escapeHtml(opts.href) +
      '" target="_blank" rel="noopener noreferrer">Watch video</a>' +
      "</div></div>";
  }

  function isEmptyFeed(data) {
    if (!data) return false;
    if (data.status === "ok" && (!data.items || data.items.length === 0)) return true;
    var message = String(data.message || "").toLowerCase();
    return message.indexOf("could not be converted") !== -1 || message.indexOf("empty") !== -1;
  }

  async function readRss2Json(url) {
    var response = await fetch(url);
    var data = null;
    try {
      data = await response.json();
    } catch (err) {
      data = null;
    }
    if (data && data.status === "ok" && data.items && data.items.length > 0) {
      return data.items[0];
    }
    if (isEmptyFeed(data) || response.status === 422) return null;
    if (!response.ok) throw new Error("http");
    throw new Error("bad-feed");
  }

  async function fetchLatestVideo() {
    var target = document.getElementById("youtube-dynamic-target");
    if (!target) return;

    var latest = null;
    var sawEmpty = false;
    var hosts = [
      rss2jsonUrl(API_HOST_A, API_PATH_A),
      rss2jsonUrl(API_HOST_B, API_PATH_B)
    ];

    for (var i = 0; i < hosts.length; i += 1) {
      try {
        latest = await readRss2Json(hosts[i]);
        if (latest) break;
        sawEmpty = true;
      } catch (err) {
        latest = null;
      }
    }

    if (!latest && sawEmpty) {
      renderMessage(
        target,
        "No briefing posted yet",
        "The channel has no upload. When a video is posted, its image, title, and summary will appear here."
      );
      return;
    }

    if (!latest) {
      renderMessage(
        target,
        "The channel list did not load",
        "The newest upload could not be read just now. The channel itself is still available."
      );
      return;
    }

    var videoLink = latest.link;
    var videoId = videoIdFromLink(videoLink);
    var published = latest.pubDate
      ? new Date(latest.pubDate).toLocaleDateString(undefined, {
          year: "numeric",
          month: "long",
          day: "numeric"
        })
      : "";

    renderCard(target, {
      title: latest.title || "Untitled upload",
      published: published,
      blurb: summaryFrom(latest.description),
      href: videoLink || watchUrl(videoId),
      thumb: latest.thumbnail || (videoId ? thumbUrl(videoId) : "")
    });
  }

  window.addEventListener("DOMContentLoaded", fetchLatestVideo);
})();
