import { CameraOutlined, InboxOutlined, ReloadOutlined } from '@ant-design/icons'
import { Alert, Button, Flex, Segmented, Upload } from 'antd'
import { useEffect, useRef, useState } from 'react'

const MAX_SIZE = 2 * 1024 * 1024
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

interface Props {
  value: File | null
  onChange: (file: File | null) => void
}

/**
 * Photo proof input: takes a webcam snapshot, or falls back to a file upload when
 * the camera is unavailable or the user prefers to pick an existing picture.
 */
export function CameraCapture({ value, onChange }: Props) {
  const hasCamera = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
  const [mode, setMode] = useState<'camera' | 'upload'>(hasCamera ? 'camera' : 'upload')
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const previewRef = useRef<string | null>(null)

  // Object URLs are created on selection and revoked when replaced or on unmount.
  const select = (file: File | null) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = file ? URL.createObjectURL(file) : null
    setPreview(previewRef.current)
    onChange(file)
  }
  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    },
    [],
  )

  const streaming = mode === 'camera' && !value
  useEffect(() => {
    if (!streaming) return
    let stream: MediaStream | undefined
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop())
        stream = s
        if (videoRef.current) videoRef.current.srcObject = s
        setError(null)
      })
      .catch(() => {
        setError('Camera is not available or permission was denied. Upload a photo instead.')
        setMode('upload')
      })
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [streaming])

  const snap = () => {
    const video = videoRef.current
    if (!video?.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')!.drawImage(video, 0, 0)
    canvas.toBlob(
      (blob) => blob && select(new File([blob], `wfh-${Date.now()}.jpg`, { type: 'image/jpeg' })),
      'image/jpeg',
      0.85,
    )
  }

  const pick = (file: File) => {
    if (!ACCEPTED.includes(file.type)) setError('Photo must be a JPG, PNG or WEBP image.')
    else if (file.size > MAX_SIZE) setError('Photo must be 2 MB or smaller.')
    else {
      setError(null)
      select(file)
    }
    return Upload.LIST_IGNORE
  }

  const frame = {
    width: '100%',
    aspectRatio: '4 / 3',
    borderRadius: 8,
    background: '#0f172a',
    objectFit: 'cover',
  } as const

  return (
    <Flex vertical gap={12}>
      {hasCamera && (
        <Segmented<'camera' | 'upload'>
          block
          value={mode}
          onChange={(m) => {
            setMode(m)
            select(null)
          }}
          options={[
            { label: 'Camera', value: 'camera', icon: <CameraOutlined /> },
            { label: 'Upload', value: 'upload', icon: <InboxOutlined /> },
          ]}
        />
      )}
      {error && <Alert type="warning" showIcon title={error} />}

      {value && preview ? (
        <>
          <img src={preview} alt="Photo proof preview" style={frame} />
          <Button icon={<ReloadOutlined />} onClick={() => select(null)}>
            {mode === 'camera' ? 'Retake photo' : 'Choose another photo'}
          </Button>
        </>
      ) : mode === 'camera' ? (
        <>
          <video ref={videoRef} autoPlay playsInline muted style={{ ...frame, transform: 'scaleX(-1)' }} />
          <Button type="primary" icon={<CameraOutlined />} onClick={snap}>
            Take photo
          </Button>
        </>
      ) : (
        <Upload.Dragger accept={ACCEPTED.join(',')} showUploadList={false} beforeUpload={pick}>
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">Click or drag a photo here</p>
          <p className="ant-upload-hint">JPG, PNG or WEBP, up to 2 MB</p>
        </Upload.Dragger>
      )}
    </Flex>
  )
}
