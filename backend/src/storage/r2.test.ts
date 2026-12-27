import { test } from 'node:test';
import assert from 'node:assert/strict';
import { presign } from './r2.ts';
import { productFolder } from '../server/image-routes.ts';

test('SigV4 matches the published S3 presign example', () => {
  const url = presign({ method: 'GET', host: 'examplebucket.s3.amazonaws.com', path: '/test.txt', region: 'us-east-1',
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    expires: 86400, now: new Date('2013-05-24T00:00:00Z') });
  assert.ok(url.endsWith('X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404'));
});

test('product folder is safe', () => {
  const id = '12345678-aaaa';
  assert.equal(productFolder({ id, name: { en: '../Cotton T-Shirt!' } }), 'cotton-t-shirt-12345678');
  assert.equal(productFolder({ id, name: { ar: '///' } }), 'product-12345678');
});
