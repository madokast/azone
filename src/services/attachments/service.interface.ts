import type { Attachment, AttachmentUpload, MetaAttachment } from './schema';

/**
 * ## Blob URL 所有权约定（创建者负责释放）
 *
 * **uploadAttachment**：
 *   调用方传入的 `attachment.sourceUrl` 所有权归调用方，服务只读取其内容，不负责释放。
 *   上传完成后，调用方应在合适时机自行调用 `URL.revokeObjectURL(attachment.sourceUrl)`。
 *
 * **createAttachment**：
 *   同步创建懒加载句柄，不触发 I/O、不创建 URL。
 *   调用方通过 loadThumbnail()/loadSource() 按需获取，并负责 release()。
 *
 * **deleteAttachment**：
 *   删除持久化数据，不负责释放调用方持有的 blob URL（调用方自行 release）。
 */
export interface AttachmentService {
  /**
   * 同步创建附件懒加载句柄，不触发 I/O、不创建 URL。
   * 调用方通过 loadThumbnail()/loadSource() 按需获取并负责 release()。
   */
  createAttachment(meta: MetaAttachment): Attachment;
  deleteAttachment(id: string): Promise<void>;
  uploadAttachment(attachment: AttachmentUpload): Promise<MetaAttachment>;
}
