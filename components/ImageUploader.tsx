import { useState, useCallback, useEffect } from "react";
import type { ExtractedSwatch } from "@/lib/vibrant-utils";
import styles from "./ImageUploader.module.css";

interface ImageUploaderProps {
  onAdd: (hex: string) => void;
  isFull: boolean;
}

type Status = "idle" | "loading" | "done" | "error";

const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export default function ImageUploader({ onAdd, isFull }: ImageUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [extractedSwatches, setExtractedSwatches] = useState<ExtractedSwatch[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFileChange = useCallback((incoming: File | null) => {
    if (!incoming) return;
    setFile(incoming);
    setStatus("idle");
    setExtractedSwatches([]);
    setErrorMessage(null);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFileChange(e.target.files?.[0] ?? null);
    },
    [handleFileChange]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const dropped = e.dataTransfer.files[0] ?? null;
      if (dropped && !ACCEPTED_TYPES.has(dropped.type)) return;
      handleFileChange(dropped);
    },
    [handleFileChange]
  );

  const handleExtract = useCallback(async () => {
    if (!file || status === "loading") return;
    setStatus("loading");
    setErrorMessage(null);

    const fd = new FormData();
    fd.append("image", file);

    try {
      const res = await fetch("/api/extract-palette", { method: "POST", body: fd });
      let data: { swatches?: ExtractedSwatch[]; error?: string };
      try {
        data = await res.json();
      } catch {
        setStatus("error");
        setErrorMessage("Extraction failed. Please try again.");
        return;
      }
      if (!res.ok) {
        setStatus("error");
        setErrorMessage(data.error ?? "Extraction failed");
        return;
      }
      setExtractedSwatches(data.swatches ?? []);
      setStatus("done");
    } catch {
      setStatus("error");
      setErrorMessage("Could not reach the server. Please try again.");
    }
  }, [file, status]);

  return (
    <div className={styles.uploader}>
      <label
        className={`${styles.dropZone}${isDragging ? ` ${styles.dropZoneDragging}` : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-label="Upload image"
      >
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          onChange={handleInputChange}
          className={styles.fileInput}
          data-testid="file-input"
        />
        {previewUrl ? (
          <img src={previewUrl} alt="Upload preview" className={styles.preview} />
        ) : (
          <span className={styles.dropHint}>
            Drag &amp; drop an image or click to browse
          </span>
        )}
      </label>

      <button
        className={styles.extractButton}
        onClick={handleExtract}
        disabled={!file || status === "loading"}
      >
        {status === "loading" ? "Extracting…" : "Extract Colors"}
      </button>

      {status === "error" && errorMessage && (
        <p className={styles.errorMessage} role="alert">
          {errorMessage}
        </p>
      )}

      {status === "done" && extractedSwatches.length === 0 && (
        <p className={styles.noColors}>
          No colors extracted — try a more colorful image.
        </p>
      )}

      {extractedSwatches.length > 0 && status !== "error" && (
        <div className={styles.candidateSection}>
          <p className={styles.candidateLabel}>
            Extracted colors — click to add to palette
          </p>
          <div className={styles.candidateRow}>
            {extractedSwatches.map((swatch) => (
              <div key={swatch.name} className={styles.candidateSwatch}>
                <button
                  className={styles.candidateColor}
                  style={{ background: swatch.hex }}
                  onClick={() => onAdd(swatch.hex)}
                  disabled={isFull}
                  aria-label={`Add ${swatch.name} (${swatch.hex}) to palette`}
                  title={isFull ? "Palette is full" : undefined}
                />
                <span className={styles.candidateName}>{swatch.name}</span>
                <span className={styles.candidateHex}>{swatch.hex}</span>
              </div>
            ))}
          </div>
          {isFull && (
            <p className={styles.limitNote}>Palette is full (10 colors max)</p>
          )}
        </div>
      )}
    </div>
  );
}
