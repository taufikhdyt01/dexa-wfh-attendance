import { Form, Input, Modal, Tag, Tooltip, Typography } from 'antd'
import dayjs from 'dayjs'
import { useState } from 'react'
import type { RequestStatus } from '../api/types'
import { REQUEST_STATUS } from './attendance-status'

/** Status tag; the reviewer's note, if any, shows on hover. */
export function RequestStatusTag({ status, note }: { status: RequestStatus; note?: string | null }) {
  const tag = <Tag color={REQUEST_STATUS[status].color}>{REQUEST_STATUS[status].label}</Tag>
  return note ? <Tooltip title={`HR note: ${note}`}>{tag}</Tooltip> : tag
}

export function DateRangeText({ start, end }: { start: string; end: string }) {
  const days = dayjs(end).diff(start, 'day') + 1
  return (
    <>
      {dayjs(start).format('D MMM YYYY')}
      {start !== end && ` – ${dayjs(end).format('D MMM YYYY')}`}
      <Typography.Text type="secondary">
        {' '}
        ({days} {days === 1 ? 'day' : 'days'})
      </Typography.Text>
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
  const [note, setNote] = useState('')
  return (
    <Modal
      open
      title={title}
      okText={approving ? 'Approve' : 'Reject'}
      okButtonProps={{ danger: !approving, loading }}
      onOk={() => onSubmit(note)}
      onCancel={onClose}
    >
      <Form layout="vertical">
        <Form.Item label="Note for the employee (optional)">
          <Input.TextArea
            rows={3}
            maxLength={255}
            showCount
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={approving ? 'e.g. Approved' : 'e.g. Please check the dates or time and submit again'}
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}
