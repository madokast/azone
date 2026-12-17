import { memo, type CSSProperties } from "react";
import { isImageMimeType } from "../../services/attachments";
import type { MediaSlotValue } from "../../routes/Media/media-utils.ts";
import { getPlaceholderThumbnailUrl } from "../../assets";

type MediaSlotProps = {
  media?: MediaSlotValue;
  onClick?: (media: MediaSlotValue) => void;
};

const slotStyle: CSSProperties = {
  width: "100%",
  aspectRatio: "1 / 1",
  overflow: "hidden",
  background: "transparent",
};

function MediaSlot({ media, onClick }: MediaSlotProps) {
  if (!media) {
    return <div style={slotStyle} aria-hidden="true" />;
  }

  // 只有已加载的图片 thumbnailUrl 才直接交给 <img>；未加载图片、视频和文件显示占位图标，
  // 避免把视频/PDF 的 blob 塞进图片解码器导致裂图。
  const isImage = isImageMimeType(media.attachment.mimeType);
  const hasLoadedThumbnail = isImage && media.thumbnailUrl !== undefined;
  const placeholderUrl = getPlaceholderThumbnailUrl(media.attachment.mimeType);
  const imageSrc = isImage ? (media.thumbnailUrl ?? placeholderUrl) : placeholderUrl;

  return (
    <button
      type="button"
      aria-label="Open media"
      onClick={() => onClick?.(media)}
      style={{
        ...slotStyle,
        position: "relative",
        display: "block",
        border: 0,
        padding: 0,
        cursor: "pointer",
      }}
    >
      <img
        src={imageSrc}
        alt=""
        draggable={false}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          objectFit: hasLoadedThumbnail ? "cover" : "contain",
          padding: hasLoadedThumbnail ? 0 : 16,
          boxSizing: "border-box",
        }}
      />
      <span
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          padding: "2px 4px",
          boxSizing: "border-box",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          color: "#fff",
          fontSize: 12,
          lineHeight: "16px",
          textAlign: "left",
          background: "linear-gradient(transparent, rgba(0, 0, 0, 0.65))",
          pointerEvents: "none",
        }}
      >
        {media.postContent}
      </span>
    </button>
  );
}

export default memo(MediaSlot);
