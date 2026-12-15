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

export class Attachment implements MetaAttachment {
  readonly id: string;
  readonly mimeType: string;
  readonly path: string;
  readonly thumbnailUrl: string;
  sourceUrl: string;
  private readonly revokeObjectURL: (url: string) => void;

  constructor(
    init: MetaAttachment & { path: string; thumbnailUrl: string; sourceUrl: string },
    // 可由测试替身注入自定义实现；生产环境使用默认的 URL.revokeObjectURL
    revokeObjectURL: (url: string) => void = (url) => URL.revokeObjectURL(url),
  ) {
    this.id = init.id;
    this.mimeType = init.mimeType;
    this.path = init.path;
    this.thumbnailUrl = init.thumbnailUrl;
    this.sourceUrl = init.sourceUrl;
    this.revokeObjectURL = revokeObjectURL;
  }

  async loadSource(): Promise<string> {
    return this.sourceUrl;
  }

  dispose(): void {
    this.revokeObjectURL(this.thumbnailUrl);
    if (this.sourceUrl) this.revokeObjectURL(this.sourceUrl);
  }
}
