import {
  AuditOutlined,
  CalendarOutlined,
  DashboardOutlined,
  FileSearchOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  ScheduleOutlined,
  SolutionOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import {
  Avatar,
  Badge,
  Button,
  Dropdown,
  Flex,
  Grid,
  Layout,
  Menu,
  Spin,
  Tag,
  theme,
  Typography,
  type MenuProps,
} from 'antd'
import { Suspense, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { PreferenceControls } from '../components/PreferenceControls'
import { useT } from '../i18n/preferences'

const { Header, Sider, Content } = Layout

const COLLAPSED_KEY = 'hris.sidebarCollapsed'

export function Brand({
  size = 28,
  tagline = false,
  iconOnly = false,
}: {
  size?: number
  tagline?: boolean
  iconOnly?: boolean
}) {
  const t = useT()
  return (
    <Flex align="center" gap={10}>
      <img src="/favicon.svg" alt="HRIS" width={size} height={size} />
      <Flex vertical style={{ lineHeight: 1.15, display: iconOnly ? 'none' : undefined }}>
        <Typography.Text strong style={{ fontSize: size * 0.6 }}>
          HRIS
        </Typography.Text>
        {tagline && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {t.app.tagline}
          </Typography.Text>
        )}
      </Flex>
    </Flex>
  )
}

export function AppLayout() {
  const t = useT()
  const { token } = theme.useToken()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const screens = Grid.useBreakpoint()
  const isAdmin = user?.role === 'ADMIN'
  const desktop = !!screens.lg
  // Desktop: the user may fold the menu to an icon rail (remembered). Small screens: an overlay drawer.
  const [folded, setFolded] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const collapsed = desktop ? folded : !drawerOpen
  const toggle = () => {
    if (!desktop) return setDrawerOpen((open) => !open)
    setFolded((f) => {
      localStorage.setItem(COLLAPSED_KEY, f ? '0' : '1')
      return !f
    })
  }
  const dashboard = useQuery({
    queryKey: ['dashboard', 'admin'],
    queryFn: api.adminDashboard,
    enabled: isAdmin,
    refetchInterval: 60_000,
  })
  const pending = (dashboard.data?.pendingLeaves ?? 0) + (dashboard.data?.pendingCorrections ?? 0)

  const sections = [
    {
      label: t.nav.attendance,
      items: [
        { key: '/attendance', icon: <CalendarOutlined />, label: t.nav.myAttendance },
        { key: '/requests', icon: <SolutionOutlined />, label: t.nav.myRequests },
      ],
    },
    ...(isAdmin
      ? [
          {
            label: t.nav.hrAdmin,
            items: [
              { key: '/admin/employees', icon: <TeamOutlined />, label: t.nav.employees },
              { key: '/admin/attendance', icon: <FileSearchOutlined />, label: t.nav.attendanceReport },
              {
                key: '/admin/approvals',
                icon: (
                  <Badge dot={collapsed && pending > 0} offset={[2, 0]}>
                    <AuditOutlined />
                  </Badge>
                ),
                label: (
                  <Flex justify="space-between" align="center">
                    {t.nav.approvals} <Badge count={pending} size="small" />
                  </Flex>
                ),
              },
              { key: '/admin/work-schedule', icon: <ScheduleOutlined />, label: t.nav.workSchedule },
            ],
          },
        ]
      : []),
  ]
  // Folded to icons, group titles would be cut off, so a divider separates the sections instead.
  const items: MenuProps['items'] = [
    { key: '/', icon: <DashboardOutlined />, label: t.nav.dashboard },
    ...sections.flatMap((section): NonNullable<MenuProps['items']> =>
      collapsed
        ? [{ type: 'divider' as const }, ...section.items]
        : [{ type: 'group' as const, label: section.label, children: section.items }],
    ),
  ]

  const go = (key: string) => {
    navigate(key)
    if (!desktop) setDrawerOpen(false)
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsedWidth={desktop ? 72 : 0}
        collapsed={collapsed}
        trigger={null}
        width={248}
        theme="light"
        // On small screens the menu floats over the page instead of squeezing it.
        style={{
          borderRight: `1px solid ${token.colorBorderSecondary}`,
          ...(!desktop && { position: 'fixed', insetBlock: 0, left: 0, zIndex: 100, overflow: 'auto' }),
        }}
      >
        <div
          style={{
            height: 64,
            padding: collapsed ? 0 : '0 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : undefined,
          }}
        >
          <Brand iconOnly={collapsed} />
        </div>
        <Menu mode="inline" selectedKeys={[pathname]} items={items} onClick={({ key }) => go(key)} />
      </Sider>
      {!desktop && drawerOpen && (
        <div
          aria-hidden
          onClick={() => setDrawerOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.45)', zIndex: 99 }}
        />
      )}
      <Layout>
        <Header
          style={{
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            padding: '0 24px',
          }}
        >
          <Flex justify="space-between" align="center" style={{ height: '100%' }}>
            <Button
              type="text"
              icon={desktop ? collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined /> : <MenuOutlined />}
              aria-label={collapsed ? t.app.expandMenu : t.app.collapseMenu}
              title={collapsed ? t.app.expandMenu : t.app.collapseMenu}
              onClick={toggle}
            />
            <Flex align="center" gap={16}>
              <PreferenceControls />
              <Dropdown
                trigger={['click']}
                menu={{
                  items: [
                    { key: 'profile', icon: <UserOutlined />, label: t.app.myProfile },
                    { type: 'divider' },
                    { key: 'logout', icon: <LogoutOutlined />, label: t.app.signOut, danger: true },
                  ],
                  onClick: ({ key }) => {
                    if (key === 'profile') return go('/profile')
                    logout()
                    navigate('/login', { replace: true })
                  },
                }}
              >
                <Flex
                  align="center"
                  gap={10}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  aria-label={t.app.accountMenu}
                >
                  <Avatar style={{ background: '#1d4ed8' }} icon={<UserOutlined />} />
                  {screens.sm && (
                    <Flex vertical style={{ lineHeight: 1.3 }}>
                      <Typography.Text strong>{user?.fullName}</Typography.Text>
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        {user?.position}
                      </Typography.Text>
                    </Flex>
                  )}
                  <Tag color={isAdmin ? 'blue' : 'default'}>{t.roles[isAdmin ? 'ADMIN' : 'EMPLOYEE']}</Tag>
                </Flex>
              </Dropdown>
            </Flex>
          </Flex>
        </Header>
        <Content style={{ padding: screens.md ? 24 : 16, maxWidth: 1280, width: '100%', margin: '0 auto' }}>
          <Suspense fallback={<Spin style={{ display: 'block', marginTop: 64 }} />}>
            <Outlet />
          </Suspense>
        </Content>
      </Layout>
    </Layout>
  )
}
