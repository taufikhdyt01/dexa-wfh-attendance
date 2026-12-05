import {
  SolutionOutlined,
  ArrowRightOutlined,
  CoffeeOutlined,
  ClockCircleOutlined,
  LoginOutlined,
  TeamOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Alert, Avatar, Button, Card, Col, Flex, Row, Statistic, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { useCalendarContext, useMonthAttendance } from '../api/queries'
import { useAuth } from '../auth/AuthContext'
import { LEAVE_TYPE, summarizeMonth } from '../components/attendance-status'
import { AttendanceTrend } from '../components/AttendanceTrend'
import { formatDate, formatMinutes, formatTime } from '../components/format'
import { MonthSummaryCard } from '../components/MonthSummaryCard'
import { PageHeader } from '../components/PageHeader'
import { SimpleList } from '../components/SimpleList'
import { TimeClockCard } from '../components/TimeClockCard'

const greeting = () => {
  const hour = dayjs().hour()
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

export function DashboardPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'
  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user?.fullName.split(' ')[0]}`}
        subtitle={isAdmin ? "Here is your team's attendance today" : 'Here is your attendance at a glance'}
      />
      <Flex vertical gap={24}>
        {isAdmin ? <TeamOverview /> : <MyOverview />}
      </Flex>
    </>
  )
}

function MyOverview() {
  const { user } = useAuth()
  const month = dayjs()
  const records = useMonthAttendance(month)
  const { ctx, loading } = useCalendarContext(month, user?.createdAt)
  const summary = summarizeMonth(month, records.data ?? [], ctx)
  const recent = (records.data ?? []).slice(0, 5)

  return (
    <>
      <Row gutter={[24, 24]}>
        <Col xs={24} xl={14}>
          <TimeClockCard />
        </Col>
        <Col xs={24} xl={10}>
          <MonthSummaryCard
            title={`This month · ${month.format('MMMM')}`}
            summary={summary}
            loading={records.isPending || loading}
          />
        </Col>
      </Row>
      <Card
        title="Recent attendance"
        extra={
          <Link to="/attendance">
            View calendar <ArrowRightOutlined />
          </Link>
        }
      >
        <SimpleList
          items={recent}
          loading={records.isPending}
          empty="No attendance this month yet"
          rowKey={(r) => r.id}
          title={(r) => formatDate(r.attendanceDate)}
          description={(r) =>
            `${formatTime(r.clockInAt)} – ${r.clockOutAt ? formatTime(r.clockOutAt) : r.attendanceDate === dayjs().format('YYYY-MM-DD') ? 'in progress' : 'no clock-out'} · break ${formatMinutes(r.breakMinutes)}`
          }
          extra={(r) => (
            <Flex gap={8} align="center">
              {r.isLate && <Tag color="error">Late</Tag>}
              <Typography.Text strong>{formatMinutes(r.workMinutes)}</Typography.Text>
            </Flex>
          )}
        />
      </Card>
    </>
  )
}

function TeamOverview() {
  const dashboard = useQuery({ queryKey: ['dashboard', 'admin'], queryFn: api.adminDashboard, refetchInterval: 60_000 })
  const d = dashboard.data
  const stats = [
    { title: 'Active employees', value: d?.totalEmployees, icon: <TeamOutlined />, color: '#1d4ed8' },
    { title: 'Clocked in', value: d?.clockedIn, icon: <LoginOutlined />, color: '#16a34a' },
    { title: 'On break', value: d?.onBreak, icon: <CoffeeOutlined />, color: '#d97706' },
    { title: 'Late', value: d?.late, icon: <WarningOutlined />, color: '#dc2626' },
    { title: 'Not clocked in', value: d?.notClockedIn.length, icon: <ClockCircleOutlined />, color: '#64748b' },
    { title: 'On leave', value: d?.onLeave.length, icon: <SolutionOutlined />, color: '#0891b2' },
  ]

  return (
    <>
      {d && d.pendingLeaves + d.pendingCorrections > 0 && (
        <Alert
          type="warning"
          showIcon
          title={`${d.pendingLeaves + d.pendingCorrections} request(s) waiting for your review`}
          description={`${d.pendingLeaves} leave, ${d.pendingCorrections} clock-out correction`}
          action={
            <Link to="/admin/approvals">
              <Button size="small" type="primary">
                Review
              </Button>
            </Link>
          }
        />
      )}
      {d && !d.isWorkday && (
        <Alert
          type="info"
          showIcon
          title={d.holiday ? `Today is a holiday: ${d.holiday}` : 'Today is not a working day'}
          description="Employees are not expected to clock in, so nobody is counted as absent today."
        />
      )}
      <Row gutter={[16, 16]}>
        {stats.map((s) => (
          <Col key={s.title} xs={12} md={8} xl={4}>
            <Card loading={dashboard.isPending} style={{ height: '100%' }}>
              <Flex align="center" gap={16}>
                <Avatar size={44} icon={s.icon} style={{ background: `${s.color}1a`, color: s.color }} />
                <Statistic title={s.title} value={s.value ?? 0} />
              </Flex>
            </Card>
          </Col>
        ))}
      </Row>
      <Row gutter={[24, 24]}>
        <Col xs={24} xl={14}>
          <TimeClockCard />
        </Col>
        <Col xs={24} xl={10}>
          <Card title="Attendance, last 7 days" loading={dashboard.isPending} style={{ height: '100%' }}>
            {d && <AttendanceTrend trend={d.trend} total={d.totalEmployees} />}
            <Flex gap={16} style={{ marginTop: 8 }}>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                <span style={{ color: '#1d4ed8' }}>■</span> On time
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                <span style={{ color: '#f59e0b' }}>■</span> Late
              </Typography.Text>
            </Flex>
          </Card>
        </Col>
      </Row>
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={10}>
          <Card title="Not clocked in yet" loading={dashboard.isPending}>
            <SimpleList
              items={d?.notClockedIn}
              empty="Everyone has clocked in"
              rowKey={(e) => e.id}
              title={(e) => e.fullName}
              description={(e) => `${e.employeeCode} · ${e.department}`}
            />
            {!!d?.onLeave.length && (
              <>
                <Typography.Title level={5} style={{ marginTop: 16 }}>
                  On leave today
                </Typography.Title>
                <SimpleList
                  items={d.onLeave}
                  empty=""
                  rowKey={(l) => l.id}
                  title={(l) => l.employee?.fullName ?? 'Unknown employee'}
                  description={(l) => `${LEAVE_TYPE[l.type]} until ${dayjs(l.endDate).format('D MMM')}`}
                />
              </>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card
            title="Today's attendance"
            loading={dashboard.isPending}
            extra={
              <Link to="/admin/attendance">
                Full report <ArrowRightOutlined />
              </Link>
            }
          >
            <SimpleList
              items={d?.today}
              empty="No one has clocked in yet"
              rowKey={(r) => r.id}
              title={(r) => r.employee?.fullName ?? 'Unknown employee'}
              description={(r) => (
                <>
                  In {formatTime(r.clockInAt)} {r.isLate && <Tag color="error">Late</Tag>}
                </>
              )}
              extra={(r) =>
                r.clockOutAt ? (
                  <Tag color="success">Out {formatTime(r.clockOutAt)}</Tag>
                ) : r.breaks.some((b) => !b.endedAt) ? (
                  <Tag color="warning">On break</Tag>
                ) : (
                  <Tag color="processing">Working</Tag>
                )
              }
            />
          </Card>
        </Col>
      </Row>
    </>
  )
}
