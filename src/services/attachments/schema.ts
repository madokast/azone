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

/**
 * 附件运行时句柄：不持有任何已创建的 URL；
 * 每次 loadThumbnail/loadSource 都读取存储并返回由调用方 release() 的资源。
 */
export class Attachment implements MetaAttachment {
  readonly id: string;
  readonly mimeType: string;
  private readonly path: string;
  private readonly storage: AttachmentStorage;
  private readonly url: AttachmentURLProvider;

  constructor(
    meta: MetaAttachment,
    path: string,
    storage: AttachmentStorage,
    url: AttachmentURLProvider = {
      createObjectURL: (blob) => URL.createObjectURL(blob),
      revokeObjectURL: (url) => URL.revokeObjectURL(url),
    },
  ) {
    this.id = meta.id;
    this.mimeType = meta.mimeType;
    this.path = path;
    this.storage = storage;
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

}
