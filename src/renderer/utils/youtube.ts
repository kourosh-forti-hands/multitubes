const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

export function isValidVideoId(videoId: string): boolean {
  return VIDEO_ID_PATTERN.test(videoId);
}

const VALID_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

export function extractVideoId(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }

  // Only allow http(s) protocols
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return null;
  }

  // Validate hostname
  if (!VALID_HOSTS.has(url.hostname)) {
    return null;
  }

  let videoId: string | null = null;

  if (url.hostname === 'youtu.be') {
    // youtu.be/VIDEO_ID
    videoId = url.pathname.slice(1);
  } else {
    // youtube.com/watch?v=VIDEO_ID
    if (url.pathname === '/watch') {
      videoId = url.searchParams.get('v');
    }
    // youtube.com/embed/VIDEO_ID
    else if (url.pathname.startsWith('/embed/')) {
      videoId = url.pathname.split('/')[2];
    }
    // youtube.com/v/VIDEO_ID
    else if (url.pathname.startsWith('/v/')) {
      videoId = url.pathname.split('/')[2];
    }
    // youtube.com/shorts/VIDEO_ID
    else if (url.pathname.startsWith('/shorts/')) {
      videoId = url.pathname.split('/')[2];
    }
  }

  if (videoId && isValidVideoId(videoId)) {
    return videoId;
  }
  return null;
}

export function isValidYouTubeUrl(url: string): boolean {
  return extractVideoId(url) !== null;
}

export function getEmbedUrl(videoId: string): string {
  if (!isValidVideoId(videoId)) {
    throw new Error(`Invalid video ID: ${videoId}`);
  }
  return `https://www.youtube.com/embed/${videoId}`;
}

export function getThumbnailUrl(videoId: string, quality: 'default' | 'hq' | 'mq' | 'sd' | 'maxres' = 'hq'): string {
  if (!isValidVideoId(videoId)) return '';
  const qualityMap = {
    default: 'default',
    hq: 'hqdefault',
    mq: 'mqdefault',
    sd: 'sddefault',
    maxres: 'maxresdefault',
  };
  return `https://img.youtube.com/vi/${videoId}/${qualityMap[quality]}.jpg`;
}

export interface OEmbedResponse {
  title: string;
  author_name: string;
  author_url: string;
  thumbnail_url: string;
  thumbnail_width: number;
  thumbnail_height: number;
}

export async function fetchVideoMetadata(videoId: string): Promise<{ title: string; thumbnail: string } | null> {
  if (!isValidVideoId(videoId)) return null;

  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  const oembedUrl = new URL('https://www.youtube.com/oembed');
  oembedUrl.searchParams.set('url', watchUrl);
  oembedUrl.searchParams.set('format', 'json');

  try {
    const response = await fetch(oembedUrl.toString());
    if (!response.ok) return null;
    const data: OEmbedResponse = await response.json();
    return {
      title: data.title,
      thumbnail: data.thumbnail_url || getThumbnailUrl(videoId),
    };
  } catch {
    return null;
  }
}
