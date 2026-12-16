import { useRef, useEffect } from 'react';
import type { ReactNode, RefObject } from 'react';
import { ImageViewer, Button, AutoCenter } from 'antd-mobile';
import { isImageMimeType, isVideoMimeType } from '../../services/attachments';
import { MultiImageViewerRef } from 'antd-mobile';
import { showToast } from '../toast';

export type MediaViewItem = {
  id: string;
  mimeType: string;
  thumbnailUrl: string;
  sourceUrl?: string;
};

export type MediaRenderer = {
  match: (mimeType: string) => boolean;
  render: (props: {
    item: MediaViewItem;
    sourceUrl: string;
    ref: RefObject<HTMLDivElement>;
  }) => ReactNode;
};

const mediaRenderers: MediaRenderer[] = [
  {
    match: isImageMimeType,
    render: ({ sourceUrl, ref }) => (
      <img ref={ref as RefObject<HTMLImageElement>} src={sourceUrl} alt="" draggable={false} />
    ),
  },
  {
    match: isVideoMimeType,
    render: ({ sourceUrl, ref }) => (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        height: '100%'
      }} ref={ref}>
        <video muted width='100%' controls src={sourceUrl} />
      </div>
    ),
  },
];

interface MediaViewProps {
  items: MediaViewItem[];
  visible: boolean;
  currentIndex: number;
  onIndexChange?: (index: number) => void;
  onClose?: () => void;
  viewContainer?: HTMLElement;
}

export default function MediaView({
  items,
  visible,
  currentIndex,
  onIndexChange,
  onClose,
  viewContainer,
}: MediaViewProps) {
  const ref = useRef<MultiImageViewerRef>(null);
  useEffect(() => {
    ref.current?.swipeTo(currentIndex);
  }, [visible, currentIndex]);

  if (items.length === 0) return null;

  const images = items.map(item => item.thumbnailUrl);

  const handleDownload = (index: number) => {
    const item = items[index];
    if (!item.sourceUrl) {
      showToast('File is still loading');
      return;
    }
    const link = document.createElement('a');
    link.href = item.sourceUrl;
    link.download = `attachment-${item.id}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderFooter = (_ :string, index: number) => {
    const item = items[index];

    if (isImageMimeType(item.mimeType)) return null;

    return (
      <div style={{
        marginBottom: 40
      }}>
      <AutoCenter>
        <Button
          color='primary'
          fill='solid'
          shape='rounded'
          disabled={!item.sourceUrl}
          onClick={() => handleDownload(index)}
        >
          Download
        </Button>
      </AutoCenter>
      </div>
    );
  };

  const imageRender = (_: string, info: { index: number, ref: RefObject<HTMLDivElement> }) => {
    const item = items[info.index];
    if (!item || !item.sourceUrl) return undefined;
    const renderer = mediaRenderers.find(r => r.match(item.mimeType));
    if (!renderer) return undefined;
    return renderer.render({ item, sourceUrl: item.sourceUrl, ref: info.ref });
  };

  return (
    <ImageViewer.Multi
      images={images}
      visible={visible}
      defaultIndex={currentIndex}
      onIndexChange={onIndexChange}
      imageRender={imageRender}
      renderFooter={renderFooter}
      onClose={onClose}
      getContainer={viewContainer ?? null}
      ref={ref}
    />
  );
}
