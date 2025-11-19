"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const ghost_storage_base_1 = __importDefault(require("ghost-storage-base"));
const tpl_1 = __importDefault(require("@tryghost/tpl"));
const errors_1 = __importDefault(require("@tryghost/errors"));
const client_s3_1 = require("@aws-sdk/client-s3");
const messages = {
    invalidUrlParameter: 'The URL "{url}" is not a valid URL for this site.',
    missingBucket: 'S3Storage requires a bucket name',
    missingStaticFileURLPrefix: 'S3Storage requires a staticFileURLPrefix',
    missingCdnUrl: 'S3Storage requires a cdnUrl option',
    missingTenantPrefix: 'URL is missing expected tenant prefix "{tenantPrefix}": {url}',
    missingStoragePath: 'URL is missing expected storagePath "{storagePath}": {url}',
    emptyTargetPath: 'S3Storage.saveRaw requires a non-empty targetPath',
    emptyFileName: 'S3Storage.{method} requires a non-empty fileName',
    emptyRelativePath: 'S3Storage.buildKey requires a non-empty relativePath',
    readNotSupported: 'read() is not supported by S3Storage. S3Storage is designed for media and files, not images. Use LocalImagesStorage for image storage.'
};
const stripLeadingAndTrailingSlashes = (value = '') => value.replace(/^\/+|\/+$/g, '');
const stripTrailingSlash = (value = '') => value.replace(/\/+$/, '');
class S3Storage extends ghost_storage_base_1.default {
    client;
    bucket;
    tenantPrefix;
    cdnUrl;
    staticFileURLPrefix;
    constructor(options) {
        super();
        if (!options.bucket) {
            throw new errors_1.default.IncorrectUsageError({
                message: (0, tpl_1.default)(messages.missingBucket)
            });
        }
        this.bucket = options.bucket;
        this.tenantPrefix = stripLeadingAndTrailingSlashes(options.tenantPrefix);
        const staticFileURLPrefix = stripLeadingAndTrailingSlashes(options.staticFileURLPrefix);
        if (!staticFileURLPrefix) {
            throw new errors_1.default.IncorrectUsageError({
                message: (0, tpl_1.default)(messages.missingStaticFileURLPrefix)
            });
        }
        // Required by ImporterContentFileHandler
        this.staticFileURLPrefix = staticFileURLPrefix;
        // Required by ExternalMediaInliner
        this.storagePath = staticFileURLPrefix;
        this.cdnUrl = stripTrailingSlash(options.cdnUrl || '');
        if (!this.cdnUrl) {
            throw new errors_1.default.IncorrectUsageError({
                message: (0, tpl_1.default)(messages.missingCdnUrl)
            });
        }
        const clientConfig = {
            region: options.region,
            endpoint: options.endpoint,
            forcePathStyle: options.forcePathStyle
        };
        if (options.accessKeyId && options.secretAccessKey) {
            clientConfig.credentials = {
                accessKeyId: options.accessKeyId,
                secretAccessKey: options.secretAccessKey,
                sessionToken: options.sessionToken
            };
        }
        this.client = options.s3Client || new client_s3_1.S3Client(clientConfig);
    }
    async save(file, targetDir) {
        const dir = targetDir || this.getTargetDir();
        const relativePath = await this.getUniqueFileName(file, dir);
        const key = this.buildKey(relativePath);
        const body = node_fs_1.default.createReadStream(file.path);
        await this.client.send(new client_s3_1.PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            Body: body,
            ContentType: file.type
        }));
        return `${this.cdnUrl}/${key}`;
    }
    async saveRaw(buffer, targetPath) {
        if (!targetPath?.trim()) {
            throw new errors_1.default.IncorrectUsageError({
                message: (0, tpl_1.default)(messages.emptyTargetPath)
            });
        }
        const key = this.buildKey(targetPath);
        await this.client.send(new client_s3_1.PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            Body: buffer
        }));
        return `${this.cdnUrl}/${key}`;
    }
    /**
     * Converts a CDN URL to a relative path, stripping CDN URL, tenant prefix, and storagePath.
     *
     * Example: 'https://cdn.example.com/tenant/content/files/2024/06/video.mp4' → '2024/06/video.mp4'
     */
    urlToPath(url) {
        if (!url.startsWith(`${this.cdnUrl}/`)) {
            throw new errors_1.default.IncorrectUsageError({
                message: (0, tpl_1.default)(messages.invalidUrlParameter, { url })
            });
        }
        let relativePath = url.slice(this.cdnUrl.length + 1);
        if (this.tenantPrefix) {
            if (!relativePath.startsWith(`${this.tenantPrefix}/`)) {
                throw new errors_1.default.IncorrectUsageError({
                    message: (0, tpl_1.default)(messages.missingTenantPrefix, { tenantPrefix: this.tenantPrefix, url })
                });
            }
            relativePath = relativePath.slice(this.tenantPrefix.length + 1);
        }
        if (!relativePath.startsWith(`${this.storagePath}/`)) {
            throw new errors_1.default.IncorrectUsageError({
                message: (0, tpl_1.default)(messages.missingStoragePath, { storagePath: this.storagePath, url })
            });
        }
        return relativePath.slice(this.storagePath.length + 1);
    }
    async exists(fileName, targetDir) {
        if (!fileName?.trim()) {
            throw new errors_1.default.IncorrectUsageError({
                message: (0, tpl_1.default)(messages.emptyFileName, { method: 'exists' })
            });
        }
        const relativePath = node_path_1.default.posix.join(targetDir, fileName);
        const key = this.buildKey(relativePath);
        try {
            await this.client.send(new client_s3_1.HeadObjectCommand({
                Bucket: this.bucket,
                Key: key
            }));
            return true;
        }
        catch (error) {
            if (this.isNotFound(error)) {
                return false;
            }
            throw error;
        }
    }
    serve() {
        return function (_req, _res, next) {
            next();
        };
    }
    async delete(fileName, targetDir) {
        if (!fileName?.trim()) {
            throw new errors_1.default.IncorrectUsageError({
                message: (0, tpl_1.default)(messages.emptyFileName, { method: 'delete' })
            });
        }
        const relativePath = node_path_1.default.posix.join(targetDir, fileName);
        const key = this.buildKey(relativePath);
        try {
            await this.client.send(new client_s3_1.DeleteObjectCommand({
                Bucket: this.bucket,
                Key: key
            }));
        }
        catch (error) {
            if (!this.isNotFound(error)) {
                throw error;
            }
        }
    }
    /**
     * Not supported - S3Storage is for media/files only. Images use LocalImagesStorage.
     */
    async read() {
        throw new errors_1.default.IncorrectUsageError({
            message: (0, tpl_1.default)(messages.readNotSupported)
        });
    }
    buildKey(relativePath) {
        if (!relativePath) {
            throw new errors_1.default.IncorrectUsageError({
                message: (0, tpl_1.default)(messages.emptyRelativePath)
            });
        }
        const pathWithStorage = node_path_1.default.posix.join(this.storagePath, relativePath);
        if (!this.tenantPrefix) {
            return pathWithStorage;
        }
        return `${this.tenantPrefix}/${pathWithStorage}`;
    }
    isNotFound(error) {
        return error instanceof client_s3_1.NotFound || error instanceof client_s3_1.NoSuchKey;
    }
}
exports.default = S3Storage;
