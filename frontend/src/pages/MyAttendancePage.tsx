import { CalendarOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Card, Flex, Segmented } from 'antd'
import dayjs from 'dayjs'
import { useState } from 'react'
import { api } from '../api/client'
import { useCalendarContext, useMonthAttendance } from '../api/queries'
import type { DateRange } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { AttendanceCalendar } from '../components/AttendanceCalendar'
import { AttendanceTable } from '../components/AttendanceTable'
import { summarizeMonth } from '../components/attendance-status'
import { DateRangeFilter } from '../components/DateRangeFilter'
import { MonthSummaryCard } from '../components/MonthSummaryCard'
import { PageHeader } from '../components/PageHeader'

export function MyAttendancePage() {
  const { user } = useAuth()
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const [month, setMonth] = useState(dayjs())
  const records = useMonthAttendance(month)
  const { ctx, loading } = useCalendarContext(month, user?.createdAt)

  return (
    <>
      <PageHeader
        title="My attendance"
        subtitle="Your clock-in, clock-out and break history"
        extra={
          <Segmented<'calendar' | 'list'>
            value={view}
            onChange={setView}
            options={[
              { value: 'calendar', label: 'Calendar', icon: <CalendarOutlined /> },
              { value: 'list', label: 'List', icon: <UnorderedListOutlined /> },
            ]}
          />
        }
      />
      {view === 'calendar' ? (
        <Flex vertical gap={24}>
          <MonthSummaryCard
            title={`Summary · ${month.format('MMMM YYYY')}`}
            summary={summarizeMonth(month, records.data ?? [], ctx)}
            loading={records.isPending || loading}
          />
          <Card>
            <AttendanceCalendar
              month={month}
              onMonthChange={setMonth}
              records={records.data}
              ctx={ctx}
              loading={records.isFetching || loading}
              allowCorrection
            />
          </Card>
        </Flex>
      ) : (
        <HistoryList />
      )}
    </>
  )
}

function HistoryList() {
  const [range, setRange] = useState<DateRange>({})
  const [paging, setPaging] = useState({ page: 1, limit: 10 })
  const params = { ...paging, ...range }
  const history = useQuery({
    queryKey: ['attendance', 'me', params],
    queryFn: () => api.myAttendance(params),
    placeholderData: keepPreviousData,
  })

  return (
    <Card
      title="All records"
      extra={
        <DateRangeFilter
          value={range}
          onChange={(r) => {
            setRange(r)
            setPaging((p) => ({ ...p, page: 1 }))
          }}
        />
      }
      styles={{ body: { padding: 0 } }}
    >
      <AttendanceTable
        result={history.data}
        loading={history.isFetching}
        onPageChange={(page, limit) => setPaging({ page, limit })}
      />
    </Card>
  )
}
