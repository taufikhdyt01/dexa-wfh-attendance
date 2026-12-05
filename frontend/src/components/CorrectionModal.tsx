import { useMutation, useQueryClient } from '@tanstack/react-query'
import { App, Form, Input, Modal, TimePicker, Typography } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { api, errorMessage } from '../api/client'
import type { Attendance } from '../api/types'
import { formatDate, formatTime } from './format'

interface Values {
  time: Dayjs
  reason: string
}

/** Asks admin HRD to fill in the clock-out an employee forgot on a past day. */
export function CorrectionModal({ record, onClose }: { record: Attendance; onClose: () => void }) {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [form] = Form.useForm<Values>()
  const submit = useMutation({
    mutationFn: ({ time, reason }: Values) => {
      const clockOut = dayjs(record.attendanceDate).hour(time.hour()).minute(time.minute()).second(0)
      // A clock-out earlier than the clock-in on the same date means the shift ran past midnight.
      const at = clockOut.isAfter(record.clockInAt) ? clockOut : clockOut.add(1, 'day')
      return api.createCorrection({ attendanceId: record.id, clockOutAt: at.toISOString(), reason: reason.trim() })
    },
    onSuccess: () => {
      message.success('Correction sent to HR for review')
      queryClient.invalidateQueries({ queryKey: ['corrections'] })
      onClose()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <Modal
      open
      title="Request clock-out correction"
      okText="Send request"
      onCancel={onClose}
      onOk={() => form.submit()}
      okButtonProps={{ loading: submit.isPending }}
    >
      <Typography.Paragraph type="secondary">
        {formatDate(record.attendanceDate)} · clocked in at {formatTime(record.clockInAt)}. HR will review the time you
        enter before it is added to your attendance.
      </Typography.Paragraph>
      <Form form={form} layout="vertical" requiredMark={false} onFinish={(v) => submit.mutate(v)}>
        <Form.Item name="time" label="Actual clock-out time" rules={[{ required: true, message: 'Choose a time' }]}>
          <TimePicker format="HH:mm" minuteStep={5} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="reason" label="Reason" rules={[{ required: true, min: 5, max: 500 }]}>
          <Input.TextArea
            rows={3}
            showCount
            maxLength={500}
            placeholder="e.g. Forgot to clock out after the last meeting"
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}
