import { type Attachment } from '../services/attachments';
import MediaView from './MediaView';

interface AttachmentViewerProps {
  attachments: Attachment[];
  visible: boolean;
  currentIndex: number;
  onClose?: () => void;
  viewContainer?: HTMLElement;
}

export default function AttachmentViewer({
  attachments,
  visible,
  currentIndex,
  onClose,
  viewContainer,
}: AttachmentViewerProps) {
  const items = attachments.map((attachment) => ({
    id: attachment.id,
    mimeType: attachment.mimeType,
    thumbnailUrl: attachment.thumbnailUrl,
    sourceUrl: attachment.sourceUrl,
  }));

  return (
    <MediaView
      items={items}
      visible={visible}
      currentIndex={currentIndex}
      onClose={onClose}
      viewContainer={viewContainer}
    />
  );
}
