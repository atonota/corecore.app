// Crawler policy (owner's decision, 26 December 2026, replaces the decision of 1 December 2026):
// every crawler may read the site. Search engines, AI search and user-fetch bots may read and cite it.
// AI model training and dataset crawlers may read it and learn from it too. Do not add a Disallow rule
// or a training reservation for any bot. The two lists only name the bots; robots.txt allows both.
export const SEARCH_BOTS = [
  'Googlebot',
  'Bingbot',
  'YandexBot',
  'DuckDuckBot',
  'Applebot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
];
// AI model training and dataset crawlers: allowed (owner's decision, 26 December 2026).
export const TRAINING_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'anthropic-ai',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'meta-externalagent',
  'Bytespider',
  'cohere-training-data-crawler',
  'Amazonbot',
  'img2dataset',
];
