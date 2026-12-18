"use client"

import { useId, useRef, useState } from "react"
import Image from "next/image"
import { Upload, X, ImageIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useToast } from "@/hooks/useToast"
import { cn } from "@/lib/utils"

interface ImageUploadProps {
  value?: string | null          // URL gambar saat ini
  onChange: (url: string | null) => void
  folder?: string                // folder di R2, default "uploads"
  label?: string
  hint?: string
  className?: string
  disabled?: boolean
  maxSizeMB?: number
}

export function ImageUpload({
  value,
  onChange,
  folder = "uploads",
  label = "Upload Gambar",
  hint,
  className,
  disabled = false,
  maxSizeMB = 5,
}: ImageUploadProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const [isUploading, setIsUploading] = useState(false)
  const [localPreview, setLocalPreview] = useState<string | null>(null)

  const displayUrl = localPreview ?? value

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    // Validasi ukuran
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error(`Ukuran file maksimal ${maxSizeMB} MB`)
      return
    }

    // Preview lokal
    const objectUrl = URL.createObjectURL(file)
    setLocalPreview(objectUrl)
    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("folder", folder)
      if (value) formData.append("replaceUrl", value)

      const res = await fetch("/api/upload", { method: "POST", body: formData })
      const json = await res.json()

      if (!res.ok || !json.success) {
        toast.error(json.error ?? "Upload gagal")
        setLocalPreview(null)
        return
      }

      onChange(json.data.url)
    } catch {
      toast.error("Gagal menghubungi server upload")
      setLocalPreview(null)
    } finally {
      setIsUploading(false)
      URL.revokeObjectURL(objectUrl)
      // Reset input agar bisa upload file yang sama lagi
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  function handleRemove() {
    setLocalPreview(null)
    onChange(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <div className={cn("space-y-2", className)}>
      {label && <Label htmlFor={inputId}>{label}</Label>}

      <div className="flex items-start gap-4">
        {/* Preview area */}
        <Button
          type="button"
          variant="outline"
          disabled={disabled || isUploading}
          onClick={() => inputRef.current?.click()}
          aria-label={displayUrl ? "Ganti gambar" : "Upload gambar"}
          className={cn(
            "relative flex h-24 w-24 shrink-0 items-center justify-center rounded-lg border-2 border-dashed bg-muted/30 p-0 overflow-hidden hover:bg-muted/50",
            displayUrl ? "border-border" : "border-muted-foreground/30"
          )}
        >
          {isUploading ? (
            <Spinner className="size-6 text-muted-foreground" />
          ) : displayUrl ? (
            <Image
              src={displayUrl}
              alt="Preview"
              fill
              className="object-contain p-1"
              unoptimized
            />
          ) : (
            <span className="flex flex-col items-center gap-1 text-muted-foreground">
              <ImageIcon className="h-6 w-6" />
              <span className="text-[10px]">Klik upload</span>
            </span>
          )}
        </Button>

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || isUploading}
            onClick={() => inputRef.current?.click()}
            className="gap-2"
          >
            {isUploading ? (
              <Spinner className="size-3.5" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {isUploading ? "Mengupload..." : "Pilih Gambar"}
          </Button>

          {displayUrl && !isUploading && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={handleRemove}
              className="gap-2 text-destructive hover:text-destructive"
            >
              <X className="h-3.5 w-3.5" />
              Hapus
            </Button>
          )}

          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
        className="sr-only"
        onChange={handleFileChange}
        disabled={disabled || isUploading}
      />
    </div>
  )
}
