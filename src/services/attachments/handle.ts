import { isImageMimeType } from "./utils";
import { unknowFileIcon } from "../../assets";
import type {
  Attachment,
  AttachmentStorage,
  AttachmentURLProvider,
  AttachmentUrl,
  MetaAttachment,
} from "./schema";

/**
 * Attachment 的内部实现，仅由 AttachmentService 创建。
 * 不持有任何已创建的 URL：每次 loadThumbnail/loadSource 都读取存储并返回由调用方 release() 的资源。
 */
export class AttachmentHandle implements Attachment {
  readonly id: string;
  readonly mimeType: string;
  private readonly path: string;
  private readonly storage: AttachmentStorage;
  private readonly urlProvider: AttachmentURLProvider;

  constructor(
    meta: MetaAttachment,
    path: string,
    storage: AttachmentStorage,
    urlProvider: AttachmentURLProvider = URL,
  ) {
    this.id = meta.id;
    this.mimeType = meta.mimeType;
    this.path = path;
    this.storage = storage;
    this.urlProvider = urlProvider;
  }

  async loadThumbnail(): Promise<AttachmentUrl> {
    if (!isImageMimeType(this.mimeType)) {
      return {
        url: unknowFileIcon,
        release: () => {},
      };
    }
    return this.loadUrl();
  }

  async loadSource(): Promise<AttachmentUrl> {
    return this.loadUrl();
  }

  private async loadUrl(): Promise<AttachmentUrl> {
    const stream = await this.storage.get(this.path);
    const blob = await new Response(stream).blob();
    const provider = this.urlProvider;
    const url = provider.createObjectURL(blob);
    let released = false;
    return {
      url,
      release: () => {
        if (released) return;
        released = true;
        provider.revokeObjectURL(url);
      },
    };
  }
}
