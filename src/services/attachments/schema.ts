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

  constructor(init: MetaAttachment & { path: string; thumbnailUrl: string; sourceUrl: string }) {
    this.id = init.id;
    this.mimeType = init.mimeType;
    this.path = init.path;
    this.thumbnailUrl = init.thumbnailUrl;
    this.sourceUrl = init.sourceUrl;
  }

  async loadSource(): Promise<string> {
    return this.sourceUrl;
  }

  dispose(): void {
    URL.revokeObjectURL(this.thumbnailUrl);
    if (this.sourceUrl) URL.revokeObjectURL(this.sourceUrl);
  }
}
