import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client
} from '@aws-sdk/client-s3';
import { ApiError } from './http.js';

let cachedClient;

export function getR2Config() {
  return {
    accountId: String(process.env.R2_ACCOUNT_ID || '').trim(),
    accessKeyId: String(process.env.R2_ACCESS_KEY_ID || '').trim(),
    secretAccessKey: String(process.env.R2_SECRET_ACCESS_KEY || '').trim(),
    publicBucket: String(process.env.R2_PUBLIC_BUCKET || '').trim(),
    privateBucket: String(process.env.R2_PRIVATE_BUCKET || '').trim(),
    publicCdnUrl: String(process.env.R2_PUBLIC_CDN_URL || '').replace(/\/+$/, '')
  };
}

export function isR2Configured(bucketType = 'any') {
  const config = getR2Config();
  const credentialsReady = Boolean(config.accountId && config.accessKeyId && config.secretAccessKey);
  if (!credentialsReady) return false;
  if (bucketType === 'public') return Boolean(config.publicBucket);
  if (bucketType === 'private') return Boolean(config.privateBucket);
  return Boolean(config.publicBucket || config.privateBucket);
}

export function getR2Client() {
  if (!isR2Configured()) return null;
  if (!cachedClient) {
    const config = getR2Config();
    cachedClient = new S3Client({
      region: 'auto',
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey
      }
    });
  }
  return cachedClient;
}

function bucketFor(bucketType) {
  const config = getR2Config();
  const bucket = bucketType === 'private' ? config.privateBucket : config.publicBucket;
  if (!bucket) throw new ApiError(503, 'R2_NOT_CONFIGURED', `R2 ${bucketType} bucket is not configured yet.`);
  return bucket;
}

export function publicObjectUrl(key) {
  const value = String(key || '');
  if (/^https?:\/\//i.test(value)) return value;
  const base = getR2Config().publicCdnUrl;
  if (!base) return null;
  return `${base}/${value.split('/').map(encodeURIComponent).join('/')}`;
}

export async function readR2Object(key, bucketType = 'private') {
  const client = getR2Client();
  if (!client || !isR2Configured(bucketType)) return null;
  try {
    const response = await client.send(new GetObjectCommand({ Bucket: bucketFor(bucketType), Key: key }));
    if (!response.Body) return null;
    if (typeof response.Body.transformToByteArray === 'function') {
      return Buffer.from(await response.Body.transformToByteArray());
    }
    const chunks = [];
    for await (const chunk of response.Body) chunks.push(Buffer.from(chunk));
    return Buffer.concat(chunks);
  } catch (error) {
    const status = error?.$metadata?.httpStatusCode;
    const code = error?.name || error?.Code;
    if (status === 404 || code === 'NoSuchKey' || code === 'NotFound') return null;
    throw error;
  }
}

export async function readR2Json(key, bucketType = 'private') {
  const buffer = await readR2Object(key, bucketType);
  if (!buffer) return null;
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch {
    throw new ApiError(502, 'R2_INVALID_JSON', `R2 object ${key} is not valid JSON.`);
  }
}

export async function headR2Object(key, bucketType = 'public') {
  const client = getR2Client();
  if (!client || !isR2Configured(bucketType)) return null;
  try {
    return await client.send(new HeadObjectCommand({ Bucket: bucketFor(bucketType), Key: key }));
  } catch (error) {
    const status = error?.$metadata?.httpStatusCode;
    if (status === 404 || error?.name === 'NotFound') return null;
    throw error;
  }
}

export async function putR2Json(key, value, bucketType = 'public', options = {}) {
  const client = getR2Client();
  if (!client || !isR2Configured(bucketType)) {
    throw new ApiError(503, 'R2_NOT_CONFIGURED', 'Cloudflare R2 is not configured yet.');
  }
  const body = Buffer.from(JSON.stringify(value));
  await client.send(new PutObjectCommand({
    Bucket: bucketFor(bucketType),
    Key: key,
    Body: body,
    ContentType: 'application/json; charset=utf-8',
    CacheControl: options.cacheControl || 'no-cache',
    Metadata: options.metadata || undefined
  }));
  return { key, bytes: body.length, bucketType };
}
