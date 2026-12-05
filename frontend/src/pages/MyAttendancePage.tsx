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
import { useT } from '../i18n/preferences'

export function MyAttendancePage() {
  const t = useT()
  const { user } = useAuth()
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const [month, setMonth] = useState(dayjs())
  const records = useMonthAttendance(month)
  const { ctx, loading } = useCalendarContext(month, user?.createdAt)

  return (
    <>
      <PageHeader
        title={t.myAttendance.title}
        subtitle={t.myAttendance.subtitle}
        extra={
          <Segmented<'calendar' | 'list'>
            value={view}
            onChange={setView}
            options={[
              { value: 'calendar', label: t.common.calendar, icon: <CalendarOutlined /> },
              { value: 'list', label: t.common.list, icon: <UnorderedListOutlined /> },
            ]}
          />
        }
      />
      {view === 'calendar' ? (
        <Flex vertical gap={24}>
          <MonthSummaryCard
            title={t.summary.of(month.format('MMMM YYYY'))}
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
  const t = useT()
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
      title={t.myAttendance.allRecords}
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
