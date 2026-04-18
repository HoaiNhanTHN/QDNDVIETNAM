const axios = require('axios');
const cheerio = require('cheerio');

let newsCache = { data: null, timestamp: 0 };
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

const QDND_BASE = 'https://www.qdnd.vn';
const NEWS_URL = `${QDND_BASE}/quoc-phong-an-ninh/tin-tuc`;

async function fetchNewsFromQDND() {
  const now = Date.now();
  if (newsCache.data && (now - newsCache.timestamp) < CACHE_TTL) {
    return newsCache.data;
  }

  try {
    const { data: html } = await axios.get(NEWS_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
      },
      timeout: 15000,
      responseType: 'text',
    });

    const $ = cheerio.load(html);
    const articles = [];

    // Primary selectors for qdnd.vn article listing
    const selectors = [
      '.list-news .item-news',
      '.box-category .item',
      'article.story',
      '.story-list .story',
      '.box-stream .stream-item',
      '.list-news-subfolder .item-news',
      '.box-news .news-item',
      '[class*="item-news"]',
      '[class*="story"]',
    ];

    const selectorStr = selectors.join(', ');

    $(selectorStr).each((i, el) => {
      const $el = $(el);
      const $link = $el.find('a[href]').first();
      const $img = $el.find('img').first();
      const $title = $el.find('h2 a, h3 a, h4 a, .title a, [class*="title"] a').first();
      const $desc = $el.find('.sapo, .desc, .description, p.summary, [class*="sapo"], [class*="desc"]').first();
      const $time = $el.find('.time, .date, time, [class*="time"], [class*="date"], .meta span').first();

      let title = $title.text().trim() || $link.attr('title')?.trim() || $link.text().trim();
      let href = $title.attr('href') || $link.attr('href') || '';
      let img = $img.attr('data-src') || $img.attr('src') || '';
      let desc = $desc.text().trim();
      let date = $time.text().trim() || $time.attr('datetime') || '';

      if (href && !href.startsWith('http')) {
        href = `${QDND_BASE}${href.startsWith('/') ? '' : '/'}${href}`;
      }
      if (img && !img.startsWith('http')) {
        img = `${QDND_BASE}${img.startsWith('/') ? '' : '/'}${img}`;
      }

      if (title && title.length > 5 && href) {
        articles.push({
          id: `qdnd-${i}`,
          title,
          url: href,
          image: img || null,
          description: desc || '',
          date: date || '',
          source: 'Báo Quân đội nhân dân',
        });
      }
    });

    // Also try broader selectors if we got nothing
    if (articles.length === 0) {
      $('a[href*="/quoc-phong"]').each((i, el) => {
        const $a = $(el);
        const href = $a.attr('href') || '';
        const title = $a.attr('title')?.trim() || $a.text().trim();
        const $img = $a.find('img').first();
        const img = $img.attr('data-src') || $img.attr('src') || '';
        const fullHref = href.startsWith('http') ? href : `${QDND_BASE}${href}`;
        const fullImg = img && !img.startsWith('http') ? `${QDND_BASE}${img}` : img;

        if (title && title.length > 10 && href.length > 15) {
          articles.push({
            id: `qdnd-b-${i}`,
            title,
            url: fullHref,
            image: fullImg || null,
            description: '',
            date: '',
            source: 'Báo Quân đội nhân dân',
          });
        }
      });
    }

    // Deduplicate by URL
    const seen = new Set();
    const unique = articles.filter(a => {
      const key = a.url.replace(/\/$/, '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const result = unique.slice(0, 50);

    if (result.length > 0) {
      newsCache = { data: result, timestamp: now };
    }

    return result;
  } catch (error) {
    console.error('News fetch error:', error.message);
    if (newsCache.data) return newsCache.data;
    return getFallbackNews();
  }
}

function getFallbackNews() {
  return [
    {
      id: 'fb-1',
      title: 'Lực lượng Hải quân diễn tập bảo vệ biển đảo',
      url: 'https://www.qdnd.vn/quoc-phong-an-ninh/tin-tuc',
      image: null,
      description: 'Lực lượng Hải quân nhân dân Việt Nam tổ chức diễn tập thực binh bảo vệ chủ quyền biển đảo năm 2024.',
      date: 'Hải quân 2024',
      source: 'Báo Quân đội nhân dân',
    },
    {
      id: 'fb-2',
      title: 'Quân khu 7 tổ chức lễ ra quân huấn luyện năm 2024',
      url: 'https://www.qdnd.vn/quoc-phong-an-ninh/tin-tuc',
      image: null,
      description: 'Sáng nay, Quân khu 7 long trọng tổ chức lễ ra quân huấn luyện với sự tham gia của hàng nghìn cán bộ, chiến sĩ.',
      date: 'Tiền khu 2024',
      source: 'Báo Quân đội nhân dân',
    },
    {
      id: 'fb-3',
      title: 'Hiểu về luật nghĩa vụ quân sự mới nhất',
      url: 'https://www.qdnd.vn/quoc-phong-an-ninh/tin-tuc',
      image: null,
      description: 'Những điểm mới trong Luật Nghĩa vụ quân sự sửa đổi, bổ sung năm 2024.',
      date: 'Trần Lâm 2024',
      source: 'Báo Quân đội nhân dân',
    },
    {
      id: 'fb-4',
      title: 'Sức mạnh xe tăng T-90 của Việt Nam',
      url: 'https://www.qdnd.vn/quoc-phong-an-ninh/tin-tuc',
      image: null,
      description: 'Xe tăng T-90 – niềm tự hào của lực lượng Tăng - Thiết giáp Quân đội nhân dân Việt Nam.',
      date: 'Việt Nam',
      source: 'Báo Quân đội nhân dân',
    },
    {
      id: 'fb-5',
      title: 'Khám phá đời sống phi công lái SU-30',
      url: 'https://www.qdnd.vn/quoc-phong-an-ninh/tin-tuc',
      image: null,
      description: 'Một ngày huấn luyện của phi công tiêm kích Su-30MK2 tại Trung đoàn Không quân.',
      date: 'Hải video',
      source: 'Báo Quân đội nhân dân',
    },
    {
      id: 'fb-6',
      title: 'Bộ đội Biên phòng tăng cường tuần tra biên giới',
      url: 'https://www.qdnd.vn/quoc-phong-an-ninh/tin-tuc',
      image: null,
      description: 'Các đồn biên phòng khu vực biên giới phía Bắc tăng cường tuần tra, kiểm soát.',
      date: '2024',
      source: 'Báo Quân đội nhân dân',
    },
  ];
}

function clearNewsCache() {
  newsCache = { data: null, timestamp: 0 };
}

module.exports = { fetchNewsFromQDND, clearNewsCache };
