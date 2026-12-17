import type { Attachment, MetaAttachment } from "../../services/attachments";
import type { Post } from "../../services/posts";

export type MediaRef = {
  meta: MetaAttachment;
  postId: string;
  postContent: string;
  createdAt: string;
};

export type MediaSlotValue = {
  attachment: Attachment;
  postId: string;
  postContent: string;
  createdAt: string;
  /** 由列表拥有的缩略图展示 URL，仅作为只读展示值。 */
  thumbnailUrl?: string;
};

export type MediaSlotState = {
  id: string;
  media?: MediaSlotValue;
};

export function getMediaRefs(post: Post): MediaRef[] {
  return (post.attachments ?? [])
    .map((attachment) => ({
      meta: attachment,
      postId: post.id,
      postContent: post.content,
      createdAt: post.createdAt,
    }));
}

export function createEmptyMediaSlots(count: number, offset = 0): MediaSlotState[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `media-slot-${offset + index}`,
  }));
}

export function setFirstEmptyMediaSlot(
  slots: MediaSlotState[],
  media: MediaSlotValue
): MediaSlotState[] {
  const emptyIndex = slots.findIndex((slot) => !slot.media);
  if (emptyIndex === -1) return slots;

  return slots.map((slot, index) =>
    index === emptyIndex ? { ...slot, media } : slot
  );
}

export function setMediaSlotThumbnail(
  slots: MediaSlotState[],
  attachmentId: string,
  thumbnailUrl: string
): MediaSlotState[] {
  let changed = false;
  const nextSlots = slots.map((slot) => {
    if (!slot.media || slot.media.attachment.id !== attachmentId) return slot;
    changed = true;
    return { ...slot, media: { ...slot.media, thumbnailUrl } };
  });
  return changed ? nextSlots : slots;
}
