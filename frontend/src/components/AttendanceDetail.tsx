import { EnvironmentOutlined } from '@ant-design/icons'
import { Descriptions, Flex, Tag, Timeline, Typography } from 'antd'
import type { Attendance, GeoLocation } from '../api/types'
import { useT } from '../i18n/preferences'
import { formatMinutes, formatTime } from './format'
import { PhotoPreview } from './PhotoPreview'
import { mapUrl } from './useGeolocation'

function LocationLink({ location }: { location: GeoLocation | null }) {
  const t = useT()
  if (!location) return <Typography.Text type="secondary">{t.detail.notShared}</Typography.Text>
  return (
    <a href={mapUrl(location)} target="_blank" rel="noreferrer">
      <EnvironmentOutlined /> {t.detail.viewOnMap}
      {location.accuracy !== null && ` (±${location.accuracy} m)`}
    </a>
  )
}

/** Everything recorded for one attendance day: times, breaks, totals, photos and notes. */
export function AttendanceDetail({ record }: { record: Attendance }) {
  const t = useT()
  return (
    <Flex vertical gap={20}>
      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label={t.common.clockIn}>
          {formatTime(record.clockInAt)} {record.isLate && <Tag color="error">{t.common.late}</Tag>}
        </Descriptions.Item>
        <Descriptions.Item label={t.common.clockOut}>
          {record.clockOutAt ? formatTime(record.clockOutAt) : t.detail.notYet}
        </Descriptions.Item>
        <Descriptions.Item label={t.detail.totalBreak}>{formatMinutes(record.breakMinutes)}</Descriptions.Item>
        <Descriptions.Item label={t.common.workTime}>{formatMinutes(record.workMinutes)}</Descriptions.Item>
        <Descriptions.Item label={t.common.notes}>{record.notes || '-'}</Descriptions.Item>
        <Descriptions.Item label={t.detail.clockInLocation}>
          <LocationLink location={record.clockInLocation} />
        </Descriptions.Item>
        <Descriptions.Item label={t.detail.clockOutLocation}>
          <LocationLink location={record.clockOutLocation} />
        </Descriptions.Item>
      </Descriptions>

      <div>
        <Typography.Text strong>{t.detail.breaks}</Typography.Text>
        {record.breaks.length ? (
          <Timeline
            style={{ marginTop: 12 }}
            items={record.breaks.map((b) => ({
              color: b.endedAt ? 'gray' : 'orange',
              content: `${formatTime(b.startedAt)} – ${b.endedAt ? formatTime(b.endedAt) : t.detail.ongoing}`,
            }))}
          />
        ) : (
          <Typography.Paragraph type="secondary">{t.detail.noBreaks}</Typography.Paragraph>
        )}
      </div>

      <Flex gap={24}>
        <PhotoPreview file={record.clockInPhoto} label={t.detail.clockInPhoto} size={96} />
        <PhotoPreview file={record.clockOutPhoto} label={t.detail.clockOutPhoto} size={96} />
      </Flex>
    </Flex>
  )
}
