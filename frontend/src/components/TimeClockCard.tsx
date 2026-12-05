import {
  CheckCircleTwoTone,
  CoffeeOutlined,
  EnvironmentOutlined,
  InfoCircleOutlined,
  LoginOutlined,
  LogoutOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  App,
  Button,
  Card,
  Col,
  Divider,
  Flex,
  Form,
  Input,
  Modal,
  Row,
  Skeleton,
  Statistic,
  Tag,
  Typography,
} from 'antd'
import { useState } from 'react'
import { api, errorMessage } from '../api/client'
import { useSchedule } from '../api/queries'
import type { Dictionary } from '../i18n/en'
import { useT } from '../i18n/preferences'
import { CameraCapture } from './CameraCapture'
import { formatMinutes, formatTime, liveDurations } from './format'
import { LiveClock, useNow } from './LiveClock'
import { PhotoPreview } from './PhotoPreview'
import { useGeolocation, type LocationState } from './useGeolocation'

type Status = 'idle' | 'working' | 'break' | 'done'

const STATUS_COLOR: Record<Status, string> = {
  idle: 'default',
  working: 'processing',
  break: 'warning',
  done: 'success',
}

function LocationNote({ geo, t }: { geo: LocationState; t: Dictionary }) {
  const reasons = {
    denied: t.timeClock.locationDenied,
    failed: t.timeClock.locationFailed,
    unsupported: t.timeClock.locationUnsupported,
  }
  return (
    <Typography.Text type={geo.status === 'ready' ? 'success' : 'secondary'}>
      <EnvironmentOutlined /> {geo.status === 'locating' && t.timeClock.locating}
      {geo.status === 'ready' && t.timeClock.locationCaptured(String(geo.location.accuracy ?? '?'))}
      {geo.status === 'unavailable' && t.timeClock.locationUnavailable(reasons[geo.reason])}
    </Typography.Text>
  )
}

/** Today's time clock: clock in, take breaks and clock out, with live work and break totals. */
export function TimeClockCard() {
  const t = useT()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const now = useNow(15_000)
  const schedule = useSchedule()
  const today = useQuery({ queryKey: ['attendance', 'today'], queryFn: api.today })
  const [photoAction, setPhotoAction] = useState<'clock-in' | 'clock-out' | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [notes, setNotes] = useState('')
  const geo = useGeolocation(!!photoAction)

  const record = today.data
  const live = record ? liveDurations(record, now) : null
  const status: Status = !record ? 'idle' : record.clockOutAt ? 'done' : live?.onBreak ? 'break' : 'working'

  const done = (text: string) => {
    message.success(text)
    queryClient.invalidateQueries({ queryKey: ['attendance'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const closeModal = () => {
    setPhotoAction(null)
    setPhoto(null)
    setNotes('')
  }

  const submitPhoto = useMutation({
    mutationFn: () => {
      const location = geo.status === 'ready' ? geo.location : null
      return photoAction === 'clock-in' ? api.clockIn(photo!, location, notes.trim()) : api.clockOut(photo!, location)
    },
    onSuccess: () => {
      done(photoAction === 'clock-in' ? t.timeClock.clockedIn : t.timeClock.clockedOut)
      closeModal()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  const toggleBreak = useMutation({
    mutationFn: () => (status === 'break' ? api.endBreak() : api.startBreak()),
    onSuccess: () => done(status === 'break' ? t.timeClock.welcomeBack : t.timeClock.enjoyBreak),
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <Card
      title={t.timeClock.title}
      extra={<Tag color={STATUS_COLOR[status]}>{t.timeClock.status[status]}</Tag>}
      style={{ height: '100%' }}
    >
      <Flex justify="space-between" align="flex-end" wrap gap={16}>
        <LiveClock />
        {schedule.data && (
          <Typography.Text type="secondary">
            <InfoCircleOutlined /> {t.timeClock.workStarts(schedule.data.workStartTime)}
            {schedule.data.lateToleranceMinutes > 0 && t.timeClock.tolerance(schedule.data.lateToleranceMinutes)}
          </Typography.Text>
        )}
      </Flex>
      <Divider style={{ margin: '16px 0' }} />

      {today.isPending ? (
        <Skeleton active />
      ) : (
        <>
          <Row gutter={[16, 16]}>
            <Col xs={12} sm={6}>
              <Statistic title={t.common.clockIn} value={formatTime(record?.clockInAt)} />
              {record?.isLate && <Tag color="error">{t.common.late}</Tag>}
            </Col>
            <Col xs={12} sm={6}>
              <Statistic title={t.common.clockOut} value={formatTime(record?.clockOutAt)} />
            </Col>
            <Col xs={12} sm={6}>
              <Statistic title={t.common.break} value={live ? formatMinutes(live.breakMinutes) : '-'} />
            </Col>
            <Col xs={12} sm={6}>
              <Statistic title={t.common.workTime} value={live ? formatMinutes(live.workMinutes) : '-'} />
            </Col>
          </Row>

          {record && (
            <Flex gap={16} style={{ marginTop: 16 }} align="center" wrap>
              <PhotoPreview file={record.clockInPhoto} label={t.timeClock.clockInPhoto} size={56} />
              {record.clockOutPhoto && (
                <PhotoPreview file={record.clockOutPhoto} label={t.timeClock.clockOutPhoto} size={56} />
              )}
              {record.notes && (
                <Typography.Text type="secondary" style={{ flex: 1, minWidth: 160 }}>
                  “{record.notes}”
                </Typography.Text>
              )}
            </Flex>
          )}

          <div style={{ marginTop: 20 }}>
            {status === 'idle' && (
              <Button
                type="primary"
                size="large"
                block
                icon={<LoginOutlined />}
                onClick={() => setPhotoAction('clock-in')}
              >
                {t.common.clockIn}
              </Button>
            )}
            {(status === 'working' || status === 'break') && (
              <Flex gap={12}>
                <Button
                  size="large"
                  block
                  icon={status === 'break' ? <PlayCircleOutlined /> : <CoffeeOutlined />}
                  loading={toggleBreak.isPending}
                  onClick={() => toggleBreak.mutate()}
                >
                  {status === 'break' ? t.timeClock.endBreak : t.timeClock.takeBreak}
                </Button>
                <Button size="large" block danger icon={<LogoutOutlined />} onClick={() => setPhotoAction('clock-out')}>
                  {t.common.clockOut}
                </Button>
              </Flex>
            )}
            {status === 'done' && (
              <Flex justify="center" gap={8} align="center">
                <CheckCircleTwoTone twoToneColor="#16a34a" /> {t.timeClock.doneForToday}
              </Flex>
            )}
          </div>
        </>
      )}

      <Modal
        title={photoAction === 'clock-in' ? t.common.clockIn : t.common.clockOut}
        open={!!photoAction}
        onCancel={closeModal}
        onOk={() => submitPhoto.mutate()}
        okText={photoAction === 'clock-in' ? t.timeClock.submitClockIn : t.timeClock.submitClockOut}
        cancelText={t.common.cancel}
        okButtonProps={{ disabled: !photo, loading: submitPhoto.isPending }}
        destroyOnHidden
        width={520}
      >
        <Form layout="vertical">
          <Form.Item
            label={t.timeClock.photoProof}
            required
            extra={status === 'break' ? t.timeClock.breakWillEnd : undefined}
          >
            <CameraCapture value={photo} onChange={setPhoto} />
          </Form.Item>
          <Form.Item label={t.timeClock.location}>
            <LocationNote geo={geo} t={t} />
          </Form.Item>
          {photoAction === 'clock-in' && (
            <Form.Item label={t.timeClock.notesOptional}>
              <Input.TextArea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={255}
                showCount
                rows={2}
                placeholder={t.timeClock.notesPlaceholder}
              />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </Card>
  )
}
