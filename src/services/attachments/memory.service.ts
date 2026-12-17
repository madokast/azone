import { attachmentIdToPath, attachmentPathToId } from './utils';
import type { AttachmentService } from './service.interface';
import {
  type AttachmentStorage,
  type AttachmentURLProvider,
  type AttachmentUpload,
  type MetaAttachment,
  type Attachment,
} from './schema';
import { AttachmentHandle } from './handle';
import { generateId } from '../identifier';

interface StoredAttachment {
  mimeType: string;
  blob: Blob;
}

/**
 * In-memory implementation of AttachmentService for testing purposes.
 *
 * ## Blob URL 所有权说明
 *
 * 内部以 Blob 对象存储附件数据，不持有任何 blob URL，与接口约定一致：
 * - **uploadAttachment**：fetch sourceUrl 拿到 Blob 存入 Map，不持有也不释放调用方的 URL。
 * - **createAttachment**：同步返回懒加载句柄，不创建 URL；loadThumbnail/loadSource
 *   每次调用从 Blob 创建新的 blob URL，所有权转交调用方，调用方须 release() 释放。
 * - **deleteAttachment**：直接移除 Map 条目，Blob 内存由 GC 回收，无需 revoke URL。
 */
export class MemoryAttachmentService implements AttachmentService {
  // 存储 Blob 对象而非 blob URL，加载器按需创建新 URL 并转交调用方
  private attachments = new Map<string, StoredAttachment>();
  private readonly urlProvider: AttachmentURLProvider;
  private readonly storage: AttachmentStorage = {
    get: async (path: string) => {
      const id = attachmentPathToId(path);
      const stored = this.attachments.get(id);
      if (!stored) {
        throw new Error(`Attachment with ID ${id} not found`);
      }
      return stored.blob.stream() as ReadableStream<Uint8Array<ArrayBuffer>>;
    },
  };

  constructor(urlProvider: AttachmentURLProvider = URL) {
    this.urlProvider = urlProvider;
  }

  /**
   * 同步创建懒加载句柄：不读存储、不创建 URL。
   * 调用方通过 loadThumbnail()/loadSource() 按需加载并 release()。
   */
  createAttachment(meta: MetaAttachment): Attachment {
    return new AttachmentHandle(meta, attachmentIdToPath(meta.id), this.storage, this.urlProvider);
  }

  deleteAttachment(id: string): Promise<void> {
    if (!this.attachments.has(id)) {
      return Promise.reject(new Error(`Attachment with ID ${id} not found`));
    }
    this.attachments.delete(id);
    return Promise.resolve();
  }

  async uploadAttachment(attachment: AttachmentUpload): Promise<MetaAttachment> {
    const id = generateId();
    // 将数据持久化为 Blob，调用方的 sourceUrl 所有权不转移
    const blob = await fetch(attachment.sourceUrl).then(res => res.blob());
    this.attachments.set(id, { mimeType: attachment.mimeType, blob });
    return { id, mimeType: attachment.mimeType };
  }

}
