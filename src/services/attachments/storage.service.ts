import { attachmentIdToPath } from './utils';
import type { AttachmentService } from './service.interface';
import type { Attachment, AttachmentUpload, AttachmentURLProvider, MetaAttachment } from './schema';
import { AttachmentHandle } from './handle';
import { generateId } from '../identifier';
import type { ObjectStorage } from '../object-storage/interface';


export class StorageAttachmentService implements AttachmentService {
    private readonly rootDir: string;
    private readonly objectStorage: ObjectStorage;
    private readonly urlProvider: AttachmentURLProvider;

    constructor(rootDir: string, objectStorage: ObjectStorage, urlProvider: AttachmentURLProvider = URL) {
        this.rootDir = rootDir;
        this.objectStorage = objectStorage;
        this.urlProvider = urlProvider;
    }

    /**
     * 同步创建懒加载句柄：不读存储、不创建 URL。
     * 调用方通过 loadThumbnail()/loadSource() 按需加载并 release()。
     */
    createAttachment(meta: MetaAttachment): Attachment {
        const path = attachmentIdToPath(meta.id, this.rootDir);
        return new AttachmentHandle(meta, path, this.objectStorage, this.urlProvider);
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
