import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRobotsTxt,
  buildSeoMetadata,
  buildSitemapXml,
  buildStructuredDataGraph,
  isSafeAssetUrl,
  normalizeBaseUrl,
} from './seo';

test('isSafeAssetUrl allows safe relative and http(s) URLs and blocks unsafe schemes', () => {
  assert.equal(isSafeAssetUrl('/assets/fleet/vip-40.jpg'), true);
  assert.equal(isSafeAssetUrl('/uploads/coach-1.webp'), true);
  assert.equal(isSafeAssetUrl('https://autocaresrehene.com/bus.webp'), true);
  assert.equal(isSafeAssetUrl('javascript:alert(1)'), false);
  assert.equal(isSafeAssetUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeAssetUrl('//evil.example.com/x.png'), false);
  assert.equal(isSafeAssetUrl(''), false);
});

test('buildRobotsTxt blocks private portals/APIs and points to sitemap', () => {
  const robots = buildRobotsTxt('https://example.com/');
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Disallow: \/owner/);
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Sitemap: https:\/\/example\.com\/sitemap\.xml/);
});

test('buildSitemapXml emits valid XML with normalized URL', () => {
  const xml = buildSitemapXml('https://example.com/extra/path', '2026-12-14');
  assert.match(xml, /<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<loc>https:\/\/example\.com\/<\/loc>/);
  assert.match(xml, /<lastmod>2026-12-14<\/lastmod>/);
});

test('buildStructuredDataGraph contains Organization, LocalBusiness, WebSite, Service, BreadcrumbList, and FAQPage without invented reviews', () => {
  const graph = buildStructuredDataGraph('https://autocaresrehene.com', 'en');
  assert.equal(graph['@context'], 'https://schema.org');
  const types = graph['@graph'].map((node) => node['@type']);
  assert.deepEqual(types, [
    'Organization',
    'LocalBusiness',
    'WebSite',
    'Service',
    'BreadcrumbList',
    'FAQPage',
  ]);
  const serialized = JSON.stringify(graph);
  assert.equal(serialized.includes('aggregateRating'), false);
  assert.equal(serialized.includes('reviewRating'), false);
  assert.equal(serialized.includes('AUTOCARES REHENE'), true);
  assert.equal(serialized.includes('+34 649 92 42 94'), true);
});

test('buildSeoMetadata returns indexable localized titles within SEO length bounds and noindex for private routes', () => {
  const en = buildSeoMetadata('en', 'booking');
  assert.equal(en.robots, 'index, follow');
  assert.ok(en.title.length >= 30 && en.title.length <= 65);
  assert.ok(en.description.length >= 110 && en.description.length <= 170);

  const owner = buildSeoMetadata('en', 'owner');
  assert.equal(owner.robots, 'noindex, nofollow');

  const quote = buildSeoMetadata('en', 'quotation', 'AR-2026-001');
  assert.equal(quote.robots, 'noindex, nofollow');
  assert.match(quote.title, /AR-2026-001/);
});

test('normalizeBaseUrl strips paths and falls back on malformed strings', () => {
  assert.equal(normalizeBaseUrl('https://test.autocares.es/foo/bar'), 'https://test.autocares.es');
  assert.equal(normalizeBaseUrl('not-a-url'), 'https://autocaresrehene.com');
});
