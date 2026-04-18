const axios = require('axios');

const CACHE_TTL = 60 * 60 * 1000; // 1 hour
let videoCache = { data: null, timestamp: 0 };

const FALLBACK_VIDEO_ID = process.env.YOUTUBE_FALLBACK_VIDEO_ID || 'giuJIjIfoZQ';
const CHANNEL_ID = process.env.YOUTUBE_CHANNEL_ID || '';
const RSS_URL = process.env.YOUTUBE_RSS_URL || (CHANNEL_ID ? `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}` : '');

function decodeXml(text = '') {
  return text
    .replace(/<!\[CDATA\[(.*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function pickTag(xml, regex) {
  const match = xml.match(regex);
  return match ? decodeXml(match[1]) : '';
}

function parseLatestEntry(xml) {
  const entryMatch = xml.match(/<entry>([\s\S]*?)<\/entry>/i);
  if (!entryMatch) return null;
  const entry = entryMatch[1];

  const videoId = pickTag(entry, /<yt:videoId>([^<]+)<\/yt:videoId>/i)
    || pickTag(entry, /<id>yt:video:([^<]+)<\/id>/i);

  if (!videoId) return null;

  const title = pickTag(entry, /<title>([\s\S]*?)<\/title>/i) || 'Video nổi bật';
  const channelTitle = pickTag(entry, /<name>([\s\S]*?)<\/name>/i) || 'Kênh YouTube';
  const publishedAt = pickTag(entry, /<published>([^<]+)<\/published>/i)
    || pickTag(entry, /<updated>([^<]+)<\/updated>/i)
    || new Date().toISOString();

  const thumbMatch = entry.match(/<media:thumbnail[^>]*url="([^"]+)"/i);
  const thumbnail = thumbMatch ? thumbMatch[1] : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  return {
    videoId,
    title,
    channelTitle,
    publishedAt,
    thumbnail,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`
  };
}

function getFallbackVideo() {
  return {
    videoId: FALLBACK_VIDEO_ID,
    title: 'Video nổi bật Quân đội Nhân dân Việt Nam',
    channelTitle: 'Truyền hình QPVN',
    publishedAt: new Date().toISOString(),
    thumbnail: `https://i.ytimg.com/vi/${FALLBACK_VIDEO_ID}/hqdefault.jpg`,
    watchUrl: `https://www.youtube.com/watch?v=${FALLBACK_VIDEO_ID}`
  };
}

async function fetchLatestVideo() {
  const now = Date.now();
  if (videoCache.data && (now - videoCache.timestamp) < CACHE_TTL) {
    return videoCache.data;
  }

  if (!RSS_URL) {
    const fallback = getFallbackVideo();
    videoCache = { data: fallback, timestamp: now };
    return fallback;
  }

  try {
    const { data: xml } = await axios.get(RSS_URL, {
      timeout: 15000,
      responseType: 'text',
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/atom+xml,text/xml;q=0.9,*/*;q=0.8'
      }
    });

    const latest = parseLatestEntry(xml) || getFallbackVideo();
    videoCache = { data: latest, timestamp: now };
    return latest;
  } catch {
    if (videoCache.data) return videoCache.data;
    return getFallbackVideo();
  }
}

function clearVideoCache() {
  videoCache = { data: null, timestamp: 0 };
}

module.exports = {
  fetchLatestVideo,
  clearVideoCache
};
