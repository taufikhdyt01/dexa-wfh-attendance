import { EnvironmentOutlined } from '@ant-design/icons'
import { Descriptions, Flex, Tag, Timeline, Typography } from 'antd'
import type { Attendance, GeoLocation } from '../api/types'
import { formatMinutes, formatTime } from './format'
import { PhotoPreview } from './PhotoPreview'
import { mapUrl } from './useGeolocation'

function LocationLink({ location }: { location: GeoLocation | null }) {
  if (!location) return <Typography.Text type="secondary">Not shared</Typography.Text>
  return (
    <a href={mapUrl(location)} target="_blank" rel="noreferrer">
      <EnvironmentOutlined /> View on map{location.accuracy !== null && ` (±${location.accuracy} m)`}
    </a>
  )
}

/** Everything recorded for one attendance day: times, breaks, totals, photos and notes. */
export function AttendanceDetail({ record }: { record: Attendance }) {
  return (
    <Flex vertical gap={20}>
      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="Clock in">
          {formatTime(record.clockInAt)} {record.isLate && <Tag color="error">Late</Tag>}
        </Descriptions.Item>
        <Descriptions.Item label="Clock out">
          {record.clockOutAt ? formatTime(record.clockOutAt) : 'Not yet'}
        </Descriptions.Item>
        <Descriptions.Item label="Total break">{formatMinutes(record.breakMinutes)}</Descriptions.Item>
        <Descriptions.Item label="Work time">{formatMinutes(record.workMinutes)}</Descriptions.Item>
        <Descriptions.Item label="Notes">{record.notes || '-'}</Descriptions.Item>
        <Descriptions.Item label="Clock-in location">
          <LocationLink location={record.clockInLocation} />
        </Descriptions.Item>
        <Descriptions.Item label="Clock-out location">
          <LocationLink location={record.clockOutLocation} />
        </Descriptions.Item>
      </Descriptions>

      <div>
        <Typography.Text strong>Breaks</Typography.Text>
        {record.breaks.length ? (
          <Timeline
            style={{ marginTop: 12 }}
            items={record.breaks.map((b) => ({
              color: b.endedAt ? 'gray' : 'orange',
              content: `${formatTime(b.startedAt)} – ${b.endedAt ? formatTime(b.endedAt) : 'ongoing'}`,
            }))}
          />
        ) : (
          <Typography.Paragraph type="secondary">No breaks taken.</Typography.Paragraph>
        )}
      </div>

      <Flex gap={24}>
        <PhotoPreview file={record.clockInPhoto} label="Clock-in photo" size={96} />
        <PhotoPreview file={record.clockOutPhoto} label="Clock-out photo" size={96} />
      </Flex>
    </Flex>
  )
}
