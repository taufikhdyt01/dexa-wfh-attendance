import { Image, Space, Typography } from 'antd'
import { photoUrl } from '../api/client'

/** Thumbnail of an attendance photo that opens a full-size preview on click. */
export function PhotoPreview({ file, label, size = 48 }: { file: string | null; label?: string; size?: number }) {
  if (!file) return <Typography.Text type="secondary">-</Typography.Text>
  return (
    <Space orientation="vertical" size={2} align="center">
      <Image
        src={photoUrl(file)}
        width={size}
        height={size}
        style={{ objectFit: 'cover', borderRadius: 6 }}
        alt={label ?? 'Attendance photo'}
      />
      {label && (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {label}
        </Typography.Text>
      )}
    </Space>
  )
}
