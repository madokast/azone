/**
 * 判断给定的 MIME 类型是否为图片类型
 * @param mimeType MIME 类型字符串，可为空
 * @returns 如果是图片类型返回 true，否则返回 false
 */
export function isImageMimeType(mimeType?: string | null): boolean {
  return mimeType?.startsWith('image/') ?? false;
}

/**
 * 判断给定的 MIME 类型是否为视频类型
 * @param mimeType MIME 类型字符串，可为空
 * @returns 如果是视频类型返回 true，否则返回 false
 */
export function isVideoMimeType(mimeType?: string | null): boolean {
  return mimeType?.startsWith('video/') ?? false;
}

const DEFAULT_ATTACHMENT_ROOT_DIR = "attachments";
const ATTACHMENT_FILE_EXTENSION = ".dat";

export function attachmentIdToPath(id: string, rootDir: string = DEFAULT_ATTACHMENT_ROOT_DIR): string {
  return `${rootDir}/${id}${ATTACHMENT_FILE_EXTENSION}`;
}

export function attachmentPathToId(path: string, rootDir: string = DEFAULT_ATTACHMENT_ROOT_DIR): string {
  const prefix = `${rootDir}/`;
  if (!path.startsWith(prefix) || !path.endsWith(ATTACHMENT_FILE_EXTENSION)) {
    throw new Error(`Invalid attachment path: ${path}`);
  }
  return path.slice(prefix.length, -ATTACHMENT_FILE_EXTENSION.length);
}
