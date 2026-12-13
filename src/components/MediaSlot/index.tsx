import { memo, type CSSProperties } from "react";
import { isImageMimeType } from "../../services/attachments";
import type { MediaSlotValue } from "../../routes/Media/media-utils.ts";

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

  // 只有图片能直接交给 <img>；视频/文件改用缩略图（当前即 unknow-file.svg），
  // 避免把视频/PDF 的 blob 塞进图片解码器导致裂图。
  const isImage = isImageMimeType(media.attachment.mimeType);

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
        src={isImage ? media.attachment.sourceUrl : media.attachment.thumbnailUrl}
        alt=""
        draggable={false}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          objectFit: isImage ? "cover" : "contain",
          padding: isImage ? 0 : 16,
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
