import {
  CalendarOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  LogoutOutlined,
  MenuOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Avatar, Button, Dropdown, Flex, Grid, Layout, Menu, Tag, Typography, type MenuProps } from 'antd'
import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const { Header, Sider, Content } = Layout

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const screens = Grid.useBreakpoint()
  const isAdmin = user?.role === 'ADMIN'
  const [collapsed, setCollapsed] = useState(false)

  const items: MenuProps['items'] = [
    {
      type: 'group',
      label: 'My attendance',
      children: [
        { key: '/attendance', icon: <ClockCircleOutlined />, label: 'Today' },
        { key: '/attendance/history', icon: <CalendarOutlined />, label: 'History' },
      ],
    },
    ...(isAdmin
      ? [
          {
            type: 'group' as const,
            label: 'HR admin',
            children: [
              { key: '/admin/employees', icon: <TeamOutlined />, label: 'Employees' },
              { key: '/admin/attendance', icon: <EyeOutlined />, label: 'Attendance monitoring' },
            ],
          },
        ]
      : []),
  ]

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        breakpoint="lg"
        collapsedWidth={0}
        collapsed={collapsed}
        onBreakpoint={setCollapsed}
        trigger={null}
        width={240}
        theme="light"
        style={{ borderRight: '1px solid #f0f0f0' }}
      >
        <Flex align="center" gap={10} style={{ height: 64, padding: '0 20px' }}>
          <img src="/favicon.svg" alt="" width={28} height={28} />
          <Typography.Text strong style={{ fontSize: 16 }}>
            WFH Attendance
          </Typography.Text>
        </Flex>
        <Menu
          mode="inline"
          selectedKeys={[pathname]}
          items={items}
          onClick={({ key }) => {
            navigate(key)
            if (!screens.lg) setCollapsed(true)
          }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            borderBottom: '1px solid #f0f0f0',
            padding: '0 24px',
          }}
        >
          <Flex justify={screens.lg ? 'flex-end' : 'space-between'} align="center" style={{ height: '100%' }}>
            {!screens.lg && (
              <Button
                type="text"
                icon={<MenuOutlined />}
                aria-label="Toggle menu"
                onClick={() => setCollapsed((c) => !c)}
              />
            )}
            <Dropdown
              trigger={['click']}
              menu={{
                items: [{ key: 'logout', icon: <LogoutOutlined />, label: 'Sign out', danger: true }],
                onClick: () => {
                  logout()
                  navigate('/login', { replace: true })
                },
              }}
            >
              <Flex align="center" gap={10} style={{ cursor: 'pointer' }} role="button" aria-label="Account menu">
                <Avatar style={{ background: '#1d4ed8' }} icon={<UserOutlined />} />
                {screens.sm && (
                  <Flex vertical style={{ lineHeight: 1.3 }}>
                    <Typography.Text strong>{user?.fullName}</Typography.Text>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {user?.position}
                    </Typography.Text>
                  </Flex>
                )}
                <Tag color={isAdmin ? 'blue' : 'default'}>{isAdmin ? 'Admin HRD' : 'Employee'}</Tag>
              </Flex>
            </Dropdown>
          </Flex>
        </Header>
        <Content style={{ padding: 24, maxWidth: 1200, width: '100%', margin: '0 auto' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
