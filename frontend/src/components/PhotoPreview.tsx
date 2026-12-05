import { PictureOutlined } from '@ant-design/icons'
import { Flex, Image, Skeleton, Space, theme, Tooltip, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { fetchPhoto } from '../api/client'
import { useT } from '../i18n/preferences'

/** Loads a protected photo with the user's token and returns an object URL for it. */
function usePhoto(file: string | null) {
  const [state, setState] = useState<{ file: string; src: string | null; failed: boolean } | null>(null)
  useEffect(() => {
    if (!file) return
    let alive = true
    let url: string | undefined
    fetchPhoto(file)
      .then((blob) => {
        url = URL.createObjectURL(blob)
        if (alive) setState({ file, src: url, failed: false })
      })
      .catch(() => alive && setState({ file, src: null, failed: true }))
    return () => {
      alive = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [file])
  return state?.file === file ? state : null
}

/** Thumbnail of an attendance photo that opens a full-size preview on click. */
export function PhotoPreview({ file, label, size = 48 }: { file: string | null; label?: string; size?: number }) {
  const t = useT()
  const { token } = theme.useToken()
  const photo = usePhoto(file)
  if (!file) return <Typography.Text type="secondary">-</Typography.Text>

  const box = { width: size, height: size, borderRadius: 6 }
  return (
    <Space orientation="vertical" size={2} align="center">
      {photo?.src ? (
        <Image
          src={photo.src}
          width={size}
          height={size}
          style={{ objectFit: 'cover', borderRadius: 6 }}
          alt={label ?? t.photo.alt}
        />
      ) : photo?.failed ? (
        <Tooltip title={t.photo.unavailable}>
          <Flex
            align="center"
            justify="center"
            style={{ ...box, background: token.colorFillTertiary, color: token.colorTextQuaternary }}
          >
            <PictureOutlined />
          </Flex>
        </Tooltip>
      ) : (
        <Skeleton.Node active style={box} />
      )}
      {label && (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {label}
        </Typography.Text>
      )}
    </Space>
  )
}
