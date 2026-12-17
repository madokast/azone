import { useRef, useState, useEffect } from 'react';
import { TextArea, Button, Space, Image, Grid, Tag } from 'antd-mobile';
import { TextAreaRef } from 'antd-mobile/es/components/text-area';
import { UploadOutline, PictureOutline, PlayOutline, DeleteOutline, GiftOutline } from 'antd-mobile-icons';
import { CreatePostDto } from '../services/posts';
import { isImageMimeType, type AttachmentUpload } from '../services/attachments';
import MediaView from './MediaView';
import { unknowFileIcon } from '../assets';
import { readableSize } from '../tools/readable-size';
import imageCompress from '../tools/image-compressor';
import { asyncRun } from '../tools/async-run';


interface PublishProps {
  onPublish: (post: CreatePostDto) => Promise<void>;
  onChange: (post: CreatePostDto) => void;
  isPublished: boolean | undefined;
  resetIsPublished: () => void;
  focus: boolean;
  imageSize?: string;
}

interface PublishAttachment {
  id: string;
  mimeType: string;
  thumbnailUrl: string;
  sourceUrl: string;
  size: number;
}

export default function Publish({ onPublish, onChange, isPublished, resetIsPublished, focus, imageSize = "90px" }: PublishProps) {
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<PublishAttachment[]>([]);
  const [inBusy, setInBusy] = useState(false);

  const handlePostChange = ({ content }: CreatePostDto) => {
    setContent(content);
    onChange({ content });
  };

  // 附件选择
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleMediaInput = (files: File[]) => {
    const newAttachments = files.map((file) => {
      let thumbnailUrl = unknowFileIcon;
      let sourceUrl = URL.createObjectURL(file);
      if (isImageMimeType(file.type)) {
        thumbnailUrl = sourceUrl;
      }
      return {
        id: file.name, // 文件名作为ID
        mimeType: file.type,
        thumbnailUrl,
        sourceUrl,
        size: file.size,
      } as PublishAttachment;
    });
    setAttachments([...attachments, ...newAttachments]);
  };

  // 压缩图片
  const handleCompress = async (attachments: PublishAttachment[]) => {
    setInBusy(true);
    try {
      const compressedAttachments = await Promise.all(
        attachments.map(async (attachment) => {
          if (isImageMimeType(attachment.mimeType)) {
            const res = await fetch(attachment.sourceUrl);
            const blob = await res.blob();
            const file = new File([blob], attachment.id, { type: attachment.mimeType });
            const compressedFile = await imageCompress(file);
            URL.revokeObjectURL(attachment.sourceUrl);
            const compressedUrl = URL.createObjectURL(compressedFile);
            return {
              ...attachment,
              sourceUrl: compressedUrl,
              thumbnailUrl: compressedUrl,
              size: compressedFile.size,
            } as PublishAttachment;
          }
          return attachment;
        })
      );
      setAttachments(compressedAttachments);
    } finally {
      setInBusy(false);
    }
  };

  // 清理附件
  const handleCleanAttachment = () => {
    const sourceUrls = attachments.map((attachment) => attachment.sourceUrl);
    setAttachments([]);
    asyncRun(() => {
      sourceUrls.forEach((sourceUrl) => URL.revokeObjectURL(sourceUrl));
    });
  };

  // 控制附件查看器的显示/隐藏
  const [attachmentViewerVisible, setAttachmentViewerVisible] = useState(false);
  const [attachmentCurrentIndex, setAttachmentCurrentIndex] = useState(0);

  // 提交发布
  const handleSubmit = async () => {
    if (content.trim()) {
      setInBusy(true);
      try {
        const publishAttachments: AttachmentUpload[] = attachments.map((attachment) => ({
          mimeType: attachment.mimeType,
          sourceUrl: attachment.sourceUrl,
        }));
        await onPublish({ content, attachments: publishAttachments });
      } finally {
        setInBusy(false);
      }
    }
  };

  // 处理发布结果
  useEffect(() => {
    if (isPublished === true) {
      handlePostChange({ content: '' });
      handleCleanAttachment();
      resetIsPublished();
    }
  }, [isPublished, resetIsPublished]);

  // 文本区域自动聚焦
  const textAreaRef = useRef<TextAreaRef>(null);
  useEffect(() => {
    if (focus) {
      // 添加延迟确保组件完全渲染和可见
      setTimeout(() => {
        textAreaRef.current?.focus();
      }, 100);
    } else {
      textAreaRef.current?.blur();
    }
  }, [focus]);

  return (
    <div style={{
      padding: 16,
      borderRadius: 8,
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
    }}>
      {/* 内容输入 */}
      <TextArea
        ref={textAreaRef}
        value={content}
        onChange={(content) => handlePostChange({ content })}
        autoSize={{ minRows: 2, maxRows: 8 }}
        disabled={inBusy}
      />

      {/* 媒体上传（不可见）*/}
      <input
        type="file"
        multiple
        accept="image/*,video/*"
        onChange={(e) => handleMediaInput(Array.from(e.target.files || []))}
        ref={imageInputRef}
        style={{ display: 'none' }}
      />
      <input
        type="file"
        multiple
        accept="*"
        onChange={(e) => handleMediaInput(Array.from(e.target.files || []))}
        ref={fileInputRef}
        style={{ display: 'none' }}
      />

      {/* 附件 */}
      {attachments.length > 0 && (
        <Space wrap>
          {attachments.map((attachment, index) => (
            <Image
              key={attachment.id}
              src={attachment.thumbnailUrl}
              width={imageSize}
              height={imageSize}
              fit='cover'
              onClick={() => {
                setAttachmentCurrentIndex(index);
                setAttachmentViewerVisible(true);
              }}
            />
          ))}
        </Space>
      )}


      {/* 控制 */}
      <Grid columns={2}>
        <Grid.Item>
          <Space justify="start" align='center' block>
            {/* 图片视频选择 */}
            <Button
              color="primary"
              fill="none"
              onClick={() => imageInputRef.current?.click()}
              disabled={inBusy}
            >
              <PictureOutline />
            </Button>

            {/* 文件选择 */}
            <Button
              color="primary"
              fill="none"
              onClick={() => fileInputRef.current?.click()}
              disabled={inBusy}
            >
              <UploadOutline />
            </Button>

            {/* 压缩图片视频 */}
            <Button
              color="primary"
              fill="none"
              onClick={() => handleCompress(attachments)}
              disabled={attachments.length === 0 || inBusy}
            >
              <GiftOutline />
            </Button>

            {/* 清空媒体资源 */}
            <Button
              color="primary"
              fill="none"
              onClick={handleCleanAttachment}
              disabled={attachments.length === 0 || inBusy}
            >
              <DeleteOutline />
            </Button>

            {/* 显示文件总大小 */}
            {attachments.length > 0 && (
              <Tag color='primary' fill='outline'>
                {readableSize(attachments.reduce((acc, cur) => acc + cur.size, 0))}
              </Tag>
            )}
          </Space>
        </Grid.Item>
        <Grid.Item>
          <Space justify="end" block>

            {/* 发送 */}
            <Button
              color="primary"
              fill="none"
              onClick={handleSubmit}
              disabled={!content.trim() || inBusy}
            >
              <PlayOutline />
            </Button>
          </Space>
        </Grid.Item>
      </Grid>


      {/* 图片预览 */}
      <MediaView
        items={attachments.map((attachment) => ({
          id: attachment.id,
          mimeType: attachment.mimeType,
          thumbnailUrl: attachment.thumbnailUrl,
          sourceUrl: attachment.sourceUrl,
        }))}
        visible={attachmentViewerVisible}
        currentIndex={attachmentCurrentIndex}
        onClose={() => setAttachmentViewerVisible(false)}
        viewContainer={document.body}
      />
    </div>
  );
}
