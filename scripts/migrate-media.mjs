import { spawnSync } from 'node:child_process';
import { realpath, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { mediaAssets } from '../src/lib/media-assets.mjs';
import { normalizeMediaPath } from '../src/lib/media-config.mjs';

const publicDir = fileURLToPath(new URL('../public', import.meta.url));
const cacheControl = 'public, max-age=86400';
const assetsByKey = new Map(Object.values(mediaAssets).map(asset => [asset.key, asset]));

async function main() {
  const { values } = parseArgs({
    options: {
      upload: { type: 'boolean' },
      approve: { type: 'string', multiple: true, default: [] },
    },
  });

  const bucket = process.env.AWS_S3_BUCKET?.trim();
  const region = process.env.AWS_REGION?.trim();
  const prefix = normalizeMediaPath(process.env.AWS_S3_MEDIA_PREFIX?.trim() || '');
  if (values.upload && (!bucket || !region || !values.approve.length)) {
    throw new Error('Uploads require AWS_S3_BUCKET, AWS_REGION and at least one --approve <object-key>.');
  }
  const keys = values.approve.length ? [...new Set(values.approve)] : [...assetsByKey.keys()];
  const plan = await Promise.all(keys.map(async key => {
    const asset = assetsByKey.get(key);
    if (!asset) throw new Error('Object key is outside the media allowlist: ' + key);
    const source = resolve(publicDir, key);
    if (await realpath(source) !== source || !(await stat(source)).isFile()) {
      throw new Error('Expected a regular file in public/: ' + key);
    }
    return { ...asset, source, destination: prefix ? prefix + '/' + key : key };
  }));

  console.log(values.upload ? 'Conditional upload' : 'Dry run (no AWS requests)');
  for (const { key, destination, type } of plan) {
    console.log('public/' + key + ' -> s3://' + (bucket || '<bucket>') + '/' + destination + ' [' + type + ', ' + cacheControl + ']');
  }
  if (!values.upload) return;

  for (const { source, destination, type } of plan) {
    const result = spawnSync('aws', [
      's3api', 'put-object', '--no-cli-pager', '--region', region,
      '--bucket', bucket, '--key', destination, '--body', source,
      '--content-type', type, '--cache-control', cacheControl, '--if-none-match', '*',
    ], { encoding: 'utf8' });
    if (result.error) throw result.error;
    if (result.status === 0) {
      console.log('Uploaded ' + destination);
    } else if (/\(PreconditionFailed\)/.test(result.stderr)) {
      console.log('Skipped existing object ' + destination + ' (contents were not verified)');
    } else {
      console.error('Upload failed for ' + destination + ': ' + (result.stderr.trim() || result.signal || result.status));
      process.exitCode = 1;
    }
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
