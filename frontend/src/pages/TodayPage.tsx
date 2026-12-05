import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Form, Input, Modal } from 'antd'
import { useState } from 'react'
import { api, errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AttendanceStatusCard } from '../components/AttendanceStatusCard'
import { CameraCapture } from '../components/CameraCapture'
import { PageHeader } from '../components/PageHeader'

type Action = 'check-in' | 'check-out'

export function TodayPage() {
  const { user } = useAuth()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const today = useQuery({ queryKey: ['attendance', 'today'], queryFn: api.today })
  const [action, setAction] = useState<Action | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [notes, setNotes] = useState('')

  const close = () => {
    setAction(null)
    setPhoto(null)
    setNotes('')
  }

  const submit = useMutation({
    mutationFn: () => (action === 'check-in' ? api.checkIn(photo!, notes.trim()) : api.checkOut(photo!)),
    onSuccess: () => {
      message.success(action === 'check-in' ? 'Checked in. Have a productive day!' : 'Checked out. Great work today!')
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
      close()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <>
      <PageHeader
        title={`Hello, ${user?.fullName.split(' ')[0]}`}
        subtitle="Record your work-from-home attendance for today"
      />
      <AttendanceStatusCard
        record={today.data}
        loading={today.isPending}
        onCheckIn={() => setAction('check-in')}
        onCheckOut={() => setAction('check-out')}
      />
      <Modal
        title={action === 'check-in' ? 'Check in' : 'Check out'}
        open={!!action}
        onCancel={close}
        onOk={() => submit.mutate()}
        okText={action === 'check-in' ? 'Submit check-in' : 'Submit check-out'}
        okButtonProps={{ disabled: !photo, loading: submit.isPending }}
        destroyOnHidden
        width={520}
      >
        <Form layout="vertical">
          <Form.Item label="Photo proof of working from home" required>
            <CameraCapture value={photo} onChange={setPhoto} />
          </Form.Item>
          {action === 'check-in' && (
            <Form.Item label="Notes (optional)">
              <Input.TextArea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={255}
                showCount
                rows={2}
                placeholder="e.g. Working on sprint tasks"
              />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </>
  )
}
