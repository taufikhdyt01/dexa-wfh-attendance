import { LockOutlined, MailOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Flex, Form, Input, theme, Typography } from 'antd'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { PreferenceControls } from '../components/PreferenceControls'
import { useT } from '../i18n/preferences'
import { Brand } from '../layouts/AppLayout'

export function LoginPage() {
  const t = useT()
  const { token } = theme.useToken()
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  const onFinish = async ({ email, password }: { email: string; password: string }) => {
    setSubmitting(true)
    setError(null)
    try {
      await login(email, password)
      navigate(from ?? '/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Flex
      vertical
      align="center"
      justify="center"
      style={{ minHeight: '100vh', padding: 24, background: token.colorBgLayout, position: 'relative' }}
    >
      <div style={{ position: 'absolute', top: 16, right: 24 }}>
        <PreferenceControls />
      </div>
      <Card style={{ width: '100%', maxWidth: 400 }} styles={{ body: { padding: 32 } }}>
        <Flex vertical align="center" gap={16} style={{ marginBottom: 28 }}>
          <Brand size={44} tagline />
          <Typography.Text type="secondary">{t.app.signInHint}</Typography.Text>
        </Flex>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
        <Form layout="vertical" requiredMark={false} onFinish={onFinish} disabled={submitting}>
          <Form.Item
            name="email"
            label={t.app.email}
            rules={[{ required: true, type: 'email', message: t.app.emailInvalid }]}
          >
            <Input prefix={<MailOutlined />} placeholder="name@company.com" autoComplete="username" size="large" />
          </Form.Item>
          <Form.Item
            name="password"
            label={t.app.password}
            rules={[{ required: true, message: t.app.passwordRequired }]}
          >
            <Input.Password prefix={<LockOutlined />} autoComplete="current-password" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
            {t.app.signIn}
          </Button>
        </Form>
      </Card>
    </Flex>
  )
}
