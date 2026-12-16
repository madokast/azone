import { attachmentIdToPath, isImageMimeType } from './utils';
import type { AttachmentService } from './service.interface';
import { Attachment, type AttachmentUpload, type MetaAttachment } from './schema';
import { generateId } from '../identifier';
import { unknowFileIcon, unknowPicIcon } from '../../assets';
import type { ObjectStorage } from '../object-storage/interface';


export class StorageAttachmentService implements AttachmentService {
    private readonly rootDir: string;
    private readonly objectStorage: ObjectStorage;

    constructor(rootDir: string, objectStorage: ObjectStorage) {
        this.rootDir = rootDir;
        this.objectStorage = objectStorage;
    }

    /**
     * 同步创建懒加载句柄：不读存储、不创建 URL；旧字段仅放占位图标。
     * 新调用方通过 loadThumbnail()/loadSource() 按需加载并 release()。
     */
    createAttachment(meta: MetaAttachment): Attachment {
        const path = attachmentIdToPath(meta.id, this.rootDir);
        return new Attachment({
            id: meta.id,
            mimeType: meta.mimeType,
            path,
            thumbnailUrl: isImageMimeType(meta.mimeType) ? unknowPicIcon : unknowFileIcon,
            sourceUrl: '',
            storage: this.objectStorage,
        });
    }

    /**
     * 迁移期旧接口，调用方迁移到 createAttachment() 后立即删除。
     * 从持久化存储读取数据并创建新的 blob URL，所有权转交给调用方。
     * 调用方使用完毕后须调用 attachment.dispose() 释放，
     * 本服务不缓存返回的 URL，无法代为管理其生命周期。
     */
    async getAttachment(meta: MetaAttachment): Promise<Attachment> {
        const path = attachmentIdToPath(meta.id, this.rootDir);
        const stream = await this.objectStorage.get(path);
        const blob = await new Response(stream).blob();
        const sourceUrl = URL.createObjectURL(blob);
        const thumbnailUrl = isImageMimeType(meta.mimeType)
            ? URL.createObjectURL(blob)
            : unknowFileIcon;
        return new Attachment({
            id: meta.id,
            mimeType: meta.mimeType,
            path,
            thumbnailUrl,
            sourceUrl,
            storage: this.objectStorage,
        });
    }

    /** 迁移期旧接口，调用方迁移到 createAttachment() 后立即删除。 */
    async getAttachments(metas: MetaAttachment[]): Promise<Attachment[]> {
        return Promise.all(metas.map(m => this.getAttachment(m)));
    }

    async deleteAttachment(id: string): Promise<void> {
        const path = attachmentIdToPath(id, this.rootDir);
        await this.objectStorage.delete(path);
    }

    /**
     * 读取 sourceUrl 内容写入持久化存储，不持有也不释放传入的 blob URL。
     * sourceUrl 的所有权归调用方，上传完成后由调用方自行 revoke。
     */
    async uploadAttachment(attachment: AttachmentUpload): Promise<MetaAttachment> {
        const id = generateId();
        const path = attachmentIdToPath(id, this.rootDir);
        const stream = await fetch(attachment.sourceUrl).then(res => res.body!);
        await this.objectStorage.put(path, stream);
        return {
            id,
            mimeType: attachment.mimeType,
        }
    }
}
