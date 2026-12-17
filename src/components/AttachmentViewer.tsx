import { useCallback, useEffect, useRef, useState } from 'react';
import { type Attachment, type AttachmentUrl } from '../services/attachments';
import { getPlaceholderThumbnailUrl } from '../assets';
import MediaView from './MediaView';
import { showToast } from './toast';

interface AttachmentViewerProps {
  attachments: Attachment[];
  /** 父级（列表）拥有的只读缩略图 URL 回调，viewer 不负责释放。 */
  getThumbnailUrl?: (attachment: Attachment) => string | undefined;
  visible: boolean;
  currentIndex: number;
  onClose?: () => void;
  viewContainer?: HTMLElement;
}

class ViewerSession {
  private exited: boolean;
  private readonly loadedSources: Map<string, AttachmentUrl>;
  private readonly loadingSources: Map<string, Promise<AttachmentUrl | undefined>>;

  constructor() {
    this.exited = false;
    this.loadedSources = new Map();
    this.loadingSources = new Map();
  }

  tryGetSourceUrl(id: string): string | undefined {
    return this.loadedSources.get(id)?.url;
  }

  /**
   * 为附件按需准备 source：已加载则直接复用，加载中则复用同一个 Promise；
   * 成功后缓存资源并返回，供调用方更新展示状态；
   * 若加载完成时会话已退出，则立即 release 并返回 undefined。
   */
  prepareSource(attachment: Attachment): Promise<AttachmentUrl | undefined> {
    if (this.exited) return Promise.resolve(undefined);
    const loaded = this.loadedSources.get(attachment.id);
    if (loaded) return Promise.resolve(loaded);
    const pending = this.loadingSources.get(attachment.id);
    if (pending) return pending;

    const promise = attachment.loadSource()
      .then((resource) => {
        if (this.exited) {
          resource.release();
          return undefined;
        }
        this.loadedSources.set(attachment.id, resource);
        return resource;
      })
      .catch((error) => {
        console.error('Failed to load attachment source', error);
        if (!this.exited) {
          showToast('Failed to load attachment');
        }
        return undefined;
      })
      .finally(() => {
        this.loadingSources.delete(attachment.id);
      });
    this.loadingSources.set(attachment.id, promise);
    return promise;
  }

  exit(): void {
    this.exited = true;
    for (const resource of this.loadedSources.values()) {
      resource.release();
    }
    this.loadedSources.clear();
    this.loadingSources.clear();
  }
}

export default function AttachmentViewer({
  attachments,
  getThumbnailUrl,
  visible,
  currentIndex,
  onClose,
  viewContainer,
}: AttachmentViewerProps) {
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);
  const resolvedIndex = activeIndex ?? currentIndex;
  const sessionRef = useRef<ViewerSession>(new ViewerSession());

  const createItems = useCallback((attachments: Attachment[]) => attachments.map((attachment) => ({
    id: attachment.id,
    mimeType: attachment.mimeType,
    thumbnailUrl: getThumbnailUrl?.(attachment) ?? getPlaceholderThumbnailUrl(attachment.mimeType),
    sourceUrl: sessionRef.current.tryGetSourceUrl(attachment.id),
  })), [getThumbnailUrl]);

  const [items, setItems] = useState(() => createItems(attachments));

  // 每次打开 viewer 创建独立的 session；关闭/卸载时释放全部已加载的 source 资源。
  // 用新的 session 对象替换旧对象，而不是在原对象上 reset：在途 loadSource() 回调闭包持有旧 session，
  // 让旧对象保持 exited = true，迟到的结果才能被识别并 release，不会写入新会话。
  useEffect(() => {
    if (!visible) {
      setActiveIndex(undefined);
      return;
    }
    const session = new ViewerSession();
    sessionRef.current = session;
    return () => session.exit();
  }, [visible]);

  useEffect(() => {
    setItems(createItems(attachments));
  }, [visible, attachments, createItems]);

  // 提取为独立依赖：effect 只关心当前附件对象是否变化，
  // 避免依赖整个 attachments 数组，列表引用更新但当前附件未变时不重复执行。
  const currentAttachment = attachments[resolvedIndex];

  // viewer 可见且当前附件变化（打开、切换）时准备当前附件的 source；
  // 同时捕获当时的 index 和附件，加载成功后仅当 items 对应位置仍是同一附件时替换 sourceUrl。
  useEffect(() => {
    if (!visible || !currentAttachment) return;
    const attachmentIndex = resolvedIndex;
    sessionRef.current.prepareSource(currentAttachment).then((source) => {
      if (!source) return;
      setItems((prev) => {
        const currentItem = prev[attachmentIndex];
        if (!currentItem || currentItem.id !== currentAttachment.id || currentItem.sourceUrl === source.url) {
          return prev;
        }
        const next = prev.slice();
        next[attachmentIndex] = { ...currentItem, sourceUrl: source.url };
        return next;
      });
    });
  }, [visible, currentAttachment, resolvedIndex]);

  return (
    <MediaView
      items={items}
      visible={visible}
      currentIndex={resolvedIndex}
      onIndexChange={setActiveIndex}
      onClose={onClose}
      viewContainer={viewContainer}
    />
  );
}
