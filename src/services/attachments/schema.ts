import { isImageMimeType } from "./utils";
import { unknowFileIcon } from "../../assets";

export interface MetaAttachment {
  /**
   * Unique identifier for the attachment
   */
  id: string;

  /**
   * MIME type of the attachment
   * Example: "image/jpeg", "application/pdf"
   */
  mimeType: string;
}

export type AttachmentUpload = {
  mimeType: string;
  thumbnailUrl: string;
  sourceUrl: string;
};

export interface AttachmentStorage {
  get(path: string): Promise<ReadableStream<Uint8Array<ArrayBuffer>>>;
}

export interface AttachmentURLProvider {
  createObjectURL(blob: Blob): string;
  revokeObjectURL(url: string): void;
}

/**
 * 调用方拥有的 Blob URL 资源。
 * release() 幂等，由获取者在使用完毕后调用。
 */
export type AttachmentUrl = {
  readonly url: string;
  release(): void;
};

export class Attachment implements MetaAttachment {
  readonly id: string;
  readonly mimeType: string;
  readonly path: string;
  /** 迁移期兼容字段：旧调用方仍可直接读取；新调用方使用 loadThumbnail() */
  readonly thumbnailUrl: string;
  /** 迁移期兼容字段：旧调用方仍可直接读取；新调用方使用 loadSource() */
  sourceUrl: string;
  private readonly storage: AttachmentStorage;
  private readonly url: AttachmentURLProvider;

  constructor(
    init: MetaAttachment & {
      path: string;
      thumbnailUrl: string;
      sourceUrl: string;
      storage: AttachmentStorage;
    },
    url: AttachmentURLProvider = {
      createObjectURL: (blob) => URL.createObjectURL(blob),
      revokeObjectURL: (url) => URL.revokeObjectURL(url),
    },
  ) {
    this.id = init.id;
    this.mimeType = init.mimeType;
    this.path = init.path;
    this.thumbnailUrl = init.thumbnailUrl;
    this.sourceUrl = init.sourceUrl;
    this.storage = init.storage;
    this.url = url;
  }

  /**
   * 按需加载缩略图；每次调用返回新的、由调用方 release() 的资源。
   * 非图片返回 unknow-file.svg 的静态占位资源（release 为空操作），上层可用更好的展示方式覆盖。
   */
  async loadThumbnail(): Promise<AttachmentUrl> {
    if (!isImageMimeType(this.mimeType)) {
      return {
        url: unknowFileIcon,
        release: () => {},
      };
    }
    return this.loadUrl();
  }

  /**
   * 按需加载原文件；每次调用都会重新读取存储并返回新的、由调用方 release() 的资源。
   */
  async loadSource(): Promise<AttachmentUrl> {
    return this.loadUrl();
  }

  private async loadUrl(): Promise<AttachmentUrl> {
    const stream = await this.storage.get(this.path);
    const blob = await new Response(stream).blob();
    const provider = this.url;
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

  /** 迁移期旧清理入口：只释放旧字段持有的 URL，不影响新加载器返回的资源。 */
  dispose(): void {
    this.url.revokeObjectURL(this.thumbnailUrl);
    this.url.revokeObjectURL(this.sourceUrl);
  }
}
