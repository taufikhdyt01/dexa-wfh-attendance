import { Form, Input, Modal, Tag, Tooltip, Typography } from 'antd'
import dayjs from 'dayjs'
import { useState } from 'react'
import type { RequestStatus } from '../api/types'
import { useT } from '../i18n/preferences'
import { REQUEST_STATUS_COLOR } from './attendance-status'

/** Status tag; the reviewer's note, if any, shows on hover. */
export function RequestStatusTag({ status, note }: { status: RequestStatus; note?: string | null }) {
  const t = useT()
  const tag = <Tag color={REQUEST_STATUS_COLOR[status]}>{t.requestStatus[status]}</Tag>
  return note ? <Tooltip title={t.requests.hrNote(note)}>{tag}</Tooltip> : tag
}

export function DateRangeText({ start, end }: { start: string; end: string }) {
  const t = useT()
  const days = dayjs(end).diff(start, 'day') + 1
  return (
    <>
      {dayjs(start).format('D MMM YYYY')}
      {start !== end && ` – ${dayjs(end).format('D MMM YYYY')}`}
      <Typography.Text type="secondary"> ({t.common.days(days)})</Typography.Text>
    </>
  )
}

export function ReviewModal({
  title,
  approving,
  loading,
  onSubmit,
  onClose,
}: {
  title: string
  approving: boolean
  loading: boolean
  onSubmit: (note: string) => void
  onClose: () => void
}) {
  const t = useT()
  const [note, setNote] = useState('')
  return (
    <Modal
      open
      title={title}
      okText={approving ? t.common.approve : t.common.reject}
      cancelText={t.common.cancel}
      okButtonProps={{ danger: !approving, loading }}
      onOk={() => onSubmit(note)}
      onCancel={onClose}
    >
      <Form layout="vertical">
        <Form.Item label={t.approvals.noteLabel}>
          <Input.TextArea
            rows={3}
            maxLength={255}
            showCount
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={approving ? t.approvals.approvePlaceholder : t.approvals.rejectPlaceholder}
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}
