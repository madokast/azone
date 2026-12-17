
import unknowFileIcon from './unknow-file.svg';
import unknowPicIcon from './unknow-pic.svg';
import { isImageMimeType } from '../services/attachments/utils';

export {
  unknowFileIcon,
  unknowPicIcon,
}

export function getPlaceholderThumbnailUrl(mimeType?: string): string {
  return isImageMimeType(mimeType) ? unknowPicIcon : unknowFileIcon;
}
