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

export class Attachment implements MetaAttachment {
  readonly id: string;
  readonly mimeType: string;
  readonly path: string;
  readonly thumbnailUrl: string;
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
   * 每次调用都会重新读取存储并返回一个新的 sourceUrl，调用方负责释放。
   */
  async loadSource(): Promise<string> {
    const stream = await this.storage.get(this.path);
    const blob = await new Response(stream).blob();
    return this.url.createObjectURL(blob);
  }

  dispose(): void {
    this.url.revokeObjectURL(this.thumbnailUrl);
    this.url.revokeObjectURL(this.sourceUrl);
  }
}
