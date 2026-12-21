import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { getMediaConfig, mediaImagePatterns, resolveMediaUrl } from '../src/lib/media-config.mjs';

test('local mode uses existing paths and ignores a stale remote base', () => {
  const config = getMediaConfig('local', 'disabled');
  assert.equal(resolveMediaUrl('/images//hero-reception.jpg', config), '/images/hero-reception.jpg');
  assert.deepEqual(mediaImagePatterns(getMediaConfig()), []);
});

test('remote mode keeps the origin and normalized prefix for images, posters and video', () => {
  const config = getMediaConfig('remote', 'https://MEDIA.example.test:443//release/v1///');
  assert.equal(resolveMediaUrl('/images/posters/hero.jpg', config), 'https://media.example.test/release/v1/images/posters/hero.jpg');
  assert.equal(resolveMediaUrl('video/walkthrough.mp4', config), 'https://media.example.test/release/v1/video/walkthrough.mp4');
  assert.deepEqual(mediaImagePatterns(config), [{
    protocol: 'https', hostname: 'media.example.test', port: '', pathname: '/release/v1/images/**', search: '',
  }]);
});

test('invalid media settings and unsafe asset paths fail closed', () => {
  assert.throws(() => getMediaConfig('s3'), /must be local or remote/);
  for (const base of [
    '', 'http://media.example.test', '//media.example.test', 'https://test:secret@media.example.test',
    'https://media.example.test/?', 'https://media.example.test/#', 'https://media.example.test/../images',
    'https://media.example.test/%2e%2e/images', 'https://media.example.test/**',
  ]) {
    assert.throws(() => getMediaConfig('remote', base));
  }
  for (const path of ['', '//', '../file', 'file?query', '%2Ffile', 'https://another.example.test/file', 'a\\b']) {
    assert.throws(() => resolveMediaUrl(path, getMediaConfig()));
  }
});

function runMigration(...args) {
  return spawnSync(process.execPath, ['scripts/migrate-media.mjs', ...args], {
    encoding: 'utf8',
    // No AWS executable or credentials are available to this subprocess.
    env: { AWS_S3_MEDIA_PREFIX: '/release//v1/', PATH: '' },
  });
}

test('migration dry-run lists the allowlist without credentials or AWS CLI', () => {
  const result = runMigration();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Dry run/);
  assert.match(result.stdout, /public\/video\/seguevisit-walkthrough\.mp4 -> s3:\/\/<bucket>\/release\/v1\/video\/seguevisit-walkthrough\.mp4 \[video\/mp4/);
  assert.match(result.stdout, /text\/vtt; charset=utf-8/);
  assert.doesNotMatch(result.stdout, /\.pdf|\.env|\.svg/);
});

test('migration accepts only explicit allowlisted selections and requires upload configuration', () => {
  const selection = runMigration('--approve', 'images/hero-reception.jpg');
  assert.equal(selection.status, 0, selection.stderr);
  assert.doesNotMatch(selection.stdout, /\.mp4/);
  const excluded = runMigration('--approve', 'guides/web-portal-user-guide.pdf');
  assert.equal(excluded.status, 1);
  assert.match(excluded.stderr, /outside the media allowlist/);
  assert.equal(runMigration('--upload').status, 1);
});
