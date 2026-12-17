import { type Post as PostType } from '../services/posts';
import { useEffect, useMemo, useState } from 'react';

import { Button, Image, Space } from 'antd-mobile';
import { isImageMimeType, type AttachmentService, type AttachmentUrl } from '../services/attachments';
import AttachmentViewer from './AttachmentViewer';
import { showToast } from './toast';
import { getPlaceholderThumbnailUrl } from '../assets';

interface PostProps {
  post: PostType;
  imageSize?: string;
  attachmentService: AttachmentService;
}

export default function Post({ post, imageSize = "90px", attachmentService }: PostProps) {

  // 控制内容和附件的显示/折叠
  const collapseContentSize = 100;
  const collapseAttachmentSize = 3;
  const [expanded, setExpanded] = useState(false);
  const attachments = useMemo(
    () => (post.attachments ?? []).map(meta => attachmentService.createAttachment(meta)),
    [post.attachments, attachmentService],
  );
  const [thumbnailUrls, setThumbnailUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    const resources: AttachmentUrl[] = [];
    setThumbnailUrls({});

    for (const attachment of attachments) {
      if (!isImageMimeType(attachment.mimeType)) continue;
      attachment.loadThumbnail().then((resource) => {
        if (cancelled) {
          resource.release();
          return;
        }
        resources.push(resource);
        setThumbnailUrls(prev => ({ ...prev, [attachment.id]: resource.url }));
      }).catch((error) => {
        console.error('Failed to load attachment thumbnail', error);
        if (!cancelled) showToast('Failed to load attachment');
      });
    }

    return () => {
      cancelled = true;
      for (const resource of resources) {
        resource.release();
      }
    };
  }, [attachments]);

  const shouldCollapseContent = post.content.length > collapseContentSize;
  const shouldCollapseAttachment = attachments.length > collapseAttachmentSize;
  const shouldShowExpandButton = shouldCollapseContent || shouldCollapseAttachment;

  const displayContent = shouldCollapseContent && !expanded 
    ? `${post.content.slice(0, collapseContentSize)}...` 
    : post.content;

  const displayAttachments = shouldCollapseAttachment && !expanded 
    ? attachments.slice(0, collapseAttachmentSize) 
    : attachments;

  // 控制附件查看器的显示/隐藏
  const [attachmentViewerVisible, setAttachmentViewerVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  return (
    <div style={{ margin: 0 }}>
      {/* 内容 */}
      <p>{displayContent}</p>
      
      {/* 附件 */}
      {attachments.length > 0 && (
        <Space wrap>
          {displayAttachments.map((attachment, index) => (
            <Image
              key={attachment.id}
              src={thumbnailUrls[attachment.id] ?? getPlaceholderThumbnailUrl(attachment.mimeType)}
              width={imageSize}
              height={imageSize}
              fit='cover'
              onClick={() => {
                setCurrentIndex(index);
                setAttachmentViewerVisible(true);
              }}
            />
          ))}
        </Space>
      )}
      
      {/* 元信息 */}
      <div style={{ fontSize: 12, color: '#6e6e6e' }} className='no-select'>
        {post.createdAt}
        <span> </span>
        {shouldShowExpandButton && (
          <Button
            size='mini'
            color='primary'
            fill='none'
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Collapse' : 'Expand'}
          </Button>
        )}
      </div>

      <AttachmentViewer
        attachments={attachments}
        getThumbnailUrl={(attachment) => thumbnailUrls[attachment.id]}
        visible={attachmentViewerVisible}
        currentIndex={currentIndex}
        onClose={() => setAttachmentViewerVisible(false)}
      />
    </div>
  );
}
