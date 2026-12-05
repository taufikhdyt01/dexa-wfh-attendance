import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { useMutation } from '@tanstack/react-query'
import { App, Avatar, Button, Card, Col, Descriptions, Flex, Form, Input, Row, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { api, errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { PageHeader } from '../components/PageHeader'

interface PasswordForm {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export function ProfilePage() {
  const { user } = useAuth()
  const { message } = App.useApp()
  const [form] = Form.useForm<PasswordForm>()
  const change = useMutation({
    mutationFn: ({ currentPassword, newPassword }: PasswordForm) => api.changePassword(currentPassword, newPassword),
    onSuccess: () => {
      message.success('Password changed')
      form.resetFields()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  if (!user) return null
  return (
    <>
      <PageHeader title="My profile" subtitle="Your employee details and sign-in security" />
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={14}>
          <Card>
            <Flex align="center" gap={16} style={{ marginBottom: 24 }}>
              <Avatar size={64} icon={<UserOutlined />} style={{ background: '#1d4ed8' }} />
              <div>
                <Typography.Title level={4} style={{ margin: 0 }}>
                  {user.fullName}
                </Typography.Title>
                <Typography.Text type="secondary">
                  {user.position} · {user.department}
                </Typography.Text>
              </div>
            </Flex>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Employee code">{user.employeeCode}</Descriptions.Item>
              <Descriptions.Item label="Email">{user.email}</Descriptions.Item>
              <Descriptions.Item label="Phone">{user.phone || '-'}</Descriptions.Item>
              <Descriptions.Item label="Role">
                <Tag color={user.role === 'ADMIN' ? 'blue' : 'default'}>
                  {user.role === 'ADMIN' ? 'Admin HRD' : 'Employee'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Member since">{dayjs(user.createdAt).format('D MMMM YYYY')}</Descriptions.Item>
            </Descriptions>
            <Typography.Paragraph type="secondary" style={{ marginTop: 16, marginBottom: 0 }}>
              To change these details, contact your HR administrator.
            </Typography.Paragraph>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="Change password">
            <Form<PasswordForm> form={form} layout="vertical" requiredMark={false} onFinish={(v) => change.mutate(v)}>
              <Form.Item name="currentPassword" label="Current password" rules={[{ required: true }]}>
                <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
              </Form.Item>
              <Form.Item
                name="newPassword"
                label="New password"
                rules={[{ required: true }, { min: 8, max: 64, message: 'Use 8 to 64 characters' }]}
              >
                <Input.Password prefix={<LockOutlined />} autoComplete="new-password" />
              </Form.Item>
              <Form.Item
                name="confirmPassword"
                label="Confirm new password"
                dependencies={['newPassword']}
                rules={[
                  { required: true },
                  ({ getFieldValue }) => ({
                    validator: (_, value) =>
                      !value || value === getFieldValue('newPassword')
                        ? Promise.resolve()
                        : Promise.reject(new Error('Passwords do not match')),
                  }),
                ]}
              >
                <Input.Password prefix={<LockOutlined />} autoComplete="new-password" />
              </Form.Item>
              <Button type="primary" htmlType="submit" block loading={change.isPending}>
                Update password
              </Button>
            </Form>
          </Card>
        </Col>
      </Row>
    </>
  )
}
