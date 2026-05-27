import { useRef, useState } from 'react'

interface FileUploadZoneProps {
  onFileLoaded: (content: string, fileName: string) => void
  accept?: string
  maxSizeMB?: number
}

export default function FileUploadZone({
  onFileLoaded,
  accept = '.txt,.md',
  maxSizeMB = 10,
}: FileUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const processFile = (file: File) => {
    setError(null)
    if (maxSizeMB && file.size > maxSizeMB * 1024 * 1024) {
      setError(`文件过大，请上传小于 ${maxSizeMB}MB 的文件`)
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      onFileLoaded(reader.result as string, file.name)
    }
    reader.onerror = () => {
      setError('文件读取失败，请重试')
    }
    reader.readAsText(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  return (
    <div
      className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer ${
        dragging
          ? 'border-primary-500 bg-primary-50'
          : 'border-gray-300 hover:border-primary-400 hover:bg-orange-50/50'
      } ${error ? 'border-red-400' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) processFile(file)
          e.target.value = ''
        }}
      />
      <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
        <svg className="w-6 h-6 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      </div>
      <p className="text-sm text-gray-700 mb-1">
        拖拽文件到此处，或<span className="text-primary-500">点击上传</span>
      </p>
      <p className="text-xs text-gray-400">
        支持 .txt / .md 文件，最大 {maxSizeMB}MB
      </p>
      {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
    </div>
  )
}
