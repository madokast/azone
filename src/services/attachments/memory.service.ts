import { attachmentIdToPath, attachmentPathToId, isImageMimeType } from './utils';
import type { AttachmentService } from './service.interface';
import { Attachment, type AttachmentStorage, type AttachmentUpload, type MetaAttachment } from './schema';
import { generateId } from '../identifier';
import { unknowFileIcon, unknowPicIcon } from '../../assets';

interface StoredAttachment {
  mimeType: string;
  blob: Blob;
}

/**
 * Object URL provider abstraction so non-browser environments (e.g. Node test
 * runners without happy-dom URL polyfill) and leak detection harnesses can
 * supply their own implementation.
 */
export interface ObjectURLProvider {
  createObjectURL(blob: Blob): string;
  revokeObjectURL(url: string): void;
}

/**
 * In-memory implementation of AttachmentService for testing purposes.
 *
 * ## Blob URL 所有权说明
 *
 * 内部以 Blob 对象存储附件数据，不持有任何 blob URL，与接口约定一致：
 * - **uploadAttachment**：fetch sourceUrl 拿到 Blob 存入 Map，不持有也不释放调用方的 URL。
 * - **getAttachment**：每次调用从 Blob 创建新的 blob URL，所有权转交调用方，
 *   调用方使用完毕后须调用 attachment.dispose() 释放。
 * - **deleteAttachment**：直接移除 Map 条目，Blob 内存由 GC 回收，无需 revoke URL。
 */
export class MemoryAttachmentService implements AttachmentService {
  // 存储 Blob 对象而非 blob URL，getAttachment 按需创建新 URL 并转交调用方
  private attachments = new Map<string, StoredAttachment>();
  private readonly url: ObjectURLProvider;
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

  constructor(url: ObjectURLProvider = URL) {
    this.url = url;
  }

  /**
   * 同步创建懒加载句柄：不读存储、不创建 URL；旧字段仅放占位图标。
   * 新调用方通过 loadThumbnail()/loadSource() 按需加载并 release()。
   */
  createAttachment(meta: MetaAttachment): Attachment {
    return new Attachment({
      id: meta.id,
      mimeType: meta.mimeType,
      path: attachmentIdToPath(meta.id),
      thumbnailUrl: isImageMimeType(meta.mimeType) ? unknowPicIcon : unknowFileIcon,
      sourceUrl: '',
      storage: this.storage,
    }, this.url);
  }

  /** 迁移期旧接口，调用方迁移到 createAttachment() 后立即删除。 */
  getAttachment(meta: MetaAttachment): Promise<Attachment> {
    const stored = this.attachments.get(meta.id);
    if (!stored) {
      return Promise.reject(new Error(`Attachment with ID ${meta.id} not found`));
    }
    const sourceUrl = this.url.createObjectURL(stored.blob);
    const thumbnailUrl = isImageMimeType(stored.mimeType)
      ? this.url.createObjectURL(stored.blob)
      : unknowFileIcon;
    return Promise.resolve(new Attachment({
      id: meta.id,
      mimeType: stored.mimeType,
      path: attachmentIdToPath(meta.id),
      sourceUrl,
      thumbnailUrl,
      storage: this.storage,
    }, this.url));
  }

  /** 迁移期旧接口，调用方迁移到 createAttachment() 后立即删除。 */
  async getAttachments(metas: MetaAttachment[]): Promise<Attachment[]> {
    const results = await Promise.allSettled(metas.map(m => this.getAttachment(m)));

    const fulfilled: Attachment[] = [];
    const rejected: unknown[] = [];
    for (const result of results) {
      if (result.status === 'fulfilled') {
        fulfilled.push(result.value);
      } else {
        rejected.push(result.reason);
      }
    }

    if (rejected.length > 0) {
      // Dispose all attachments already created to prevent URL leaks before throwing
      for (const attachment of fulfilled) {
        attachment.dispose();
      }
      throw rejected[0];
    }

    return fulfilled;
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
