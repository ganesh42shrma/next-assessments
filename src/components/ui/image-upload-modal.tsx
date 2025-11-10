'use client'

import { useState, useRef, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Upload, X, Image as ImageIcon } from 'lucide-react'
import { toast } from 'sonner'

interface ImageUploadModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImageInsert: (url: string) => void
}

export function ImageUploadModal({
  open,
  onOpenChange,
  onImageInsert,
}: ImageUploadModalProps) {
  const [uploadMethod, setUploadMethod] = useState<'upload' | 'url'>('upload')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file')
      return
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB')
      return
    }

    setSelectedFile(file)
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
  }, [])

  const handleUpload = useCallback(async () => {
    if (uploadMethod === 'url') {
      if (!imageUrl.trim()) {
        toast.error('Please enter an image URL')
        return
      }
      onImageInsert(imageUrl.trim())
      onOpenChange(false)
      resetForm()
      return
    }

    if (!selectedFile) {
      toast.error('Please select an image file')
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const response = await fetch('/api/images/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload image')
      }

      // Get presigned URL for the uploaded image
      const presignedResponse = await fetch('/api/images/presigned-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          s3Url: data.s3Url,
        }),
      })

      const presignedData = await presignedResponse.json()

      if (!presignedResponse.ok) {
        throw new Error(presignedData.error || 'Failed to get image URL')
      }

      onImageInsert(presignedData.url)
      toast.success('Image uploaded successfully')
      onOpenChange(false)
      resetForm()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to upload image')
    } finally {
      setUploading(false)
    }
  }, [uploadMethod, selectedFile, imageUrl, onImageInsert, onOpenChange])

  const resetForm = () => {
    setSelectedFile(null)
    setPreviewUrl(null)
    setImageUrl('')
    setUploadMethod('upload')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
  }

  const handleClose = () => {
    if (!uploading) {
      resetForm()
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Insert Image</DialogTitle>
          <DialogDescription>
            Upload an image from your computer or enter an image URL
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Method Selection */}
          <div className="flex gap-2">
            <Button
              type="button"
              variant={uploadMethod === 'upload' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setUploadMethod('upload')}
              className="flex-1"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload
            </Button>
            <Button
              type="button"
              variant={uploadMethod === 'url' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setUploadMethod('url')}
              className="flex-1"
            >
              <ImageIcon className="w-4 h-4 mr-2" />
              URL
            </Button>
          </div>

          {/* Upload Method */}
          {uploadMethod === 'upload' && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="file-upload">Select Image</Label>
                <Input
                  id="file-upload"
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="mt-2"
                  disabled={uploading}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Supported formats: PNG, JPG, GIF, WebP (max 10MB)
                </p>
              </div>

              {previewUrl && (
                <div className="relative border rounded-lg p-2">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="max-h-64 w-full object-contain rounded"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute top-4 right-4"
                    onClick={() => {
                      setSelectedFile(null)
                      if (previewUrl) {
                        URL.revokeObjectURL(previewUrl)
                        setPreviewUrl(null)
                      }
                      if (fileInputRef.current) {
                        fileInputRef.current.value = ''
                      }
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* URL Method */}
          {uploadMethod === 'url' && (
            <div>
              <Label htmlFor="image-url">Image URL</Label>
              <Input
                id="image-url"
                type="url"
                placeholder="https://example.com/image.png"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="mt-2"
                disabled={uploading}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Enter a direct link to an image
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={uploading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleUpload}
            disabled={uploading || (uploadMethod === 'upload' && !selectedFile) || (uploadMethod === 'url' && !imageUrl.trim())}
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              'Insert Image'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

