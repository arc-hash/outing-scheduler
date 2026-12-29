// === [PHOTO BLOCK 1: IMAGE COMPRESSION] START ===
import React, { useRef, useState } from "react";

function compressImageToDataUrl(file, maxWidth = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        if (dataUrl.length > 780000) {
          reject(
            new Error("Image is still too large after compression. Try a smaller photo.")
          );
          return;
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
// === [PHOTO BLOCK 1: IMAGE COMPRESSION] END ===

// === [PHOTO BLOCK 2: PHOTO CARD RENDER] START ===
export default function PhotoCard({ imageUrl, isHost, busy, onSaveImage, onRemoveImage }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please pick an image file (JPG, PNG, or WebP).");
      return;
    }
    setError("");
    try {
      const dataUrl = await compressImageToDataUrl(file);
      await onSaveImage(dataUrl);
    } catch (err) {
      setError(err.message || "Upload failed.");
    }
  };

  if (!isHost && !imageUrl) return null;

  return (
    <section className="card photo-card">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {imageUrl ? (
        <>
          <div className="photo-frame">
            <img src={imageUrl} alt="Outing" className="photo-img" />
          </div>
          {isHost && (
            <div className="photo-actions photo-actions-bottom">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
              >
                Replace Photo
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={onRemoveImage}
              >
                Remove
              </button>
            </div>
          )}
        </>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`photo-dropzone ${dragOver ? "photo-dropzone-active" : ""}`}
        >
          <span className="photo-plus">+</span>
          <strong>Drop an outing photo here</strong>
          <span className="hint">Tap to pick from your device</span>
        </button>
      )}

      {error && <p className="form-error">{error}</p>}
    </section>
  );
}
// === [PHOTO BLOCK 2: PHOTO CARD RENDER] END ===
