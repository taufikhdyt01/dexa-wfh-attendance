import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  App,
  Button,
  Card,
  Col,
  Flex,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography,
  type TableProps,
} from 'antd'
import { useState } from 'react'
import { api, errorMessage } from '../api/client'
import type { Employee, EmployeeInput, Role } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PageHeader } from '../components/PageHeader'

const ROLE_OPTIONS = [
  { value: 'EMPLOYEE', label: 'Employee' },
  { value: 'ADMIN', label: 'Admin HRD' },
]

export function EmployeesPage() {
  const { user } = useAuth()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<Role>()
  const [paging, setPaging] = useState({ page: 1, limit: 10 })
  const [editing, setEditing] = useState<Employee | 'new' | null>(null)
  const params = { ...paging, search: search || undefined, role }

  const list = useQuery({
    queryKey: ['employees', params],
    queryFn: () => api.employees(params),
    placeholderData: keepPreviousData,
  })

  const remove = useMutation({
    mutationFn: api.deleteEmployee,
    onSuccess: () => {
      message.success('Employee deleted')
      queryClient.invalidateQueries({ queryKey: ['employees'] })
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  const columns: TableProps<Employee>['columns'] = [
    { title: 'Code', dataIndex: 'employeeCode', width: 100 },
    {
      title: 'Employee',
      key: 'name',
      render: (_, e) => (
        <Flex vertical>
          <Typography.Text strong>{e.fullName}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {e.email}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: 'Position',
      key: 'position',
      render: (_, e) => (
        <Flex vertical>
          <span>{e.position}</span>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {e.department}
          </Typography.Text>
        </Flex>
      ),
    },
    { title: 'Phone', dataIndex: 'phone', render: (v: string | null) => v || '-', width: 140 },
    {
      title: 'Role',
      dataIndex: 'role',
      width: 110,
      render: (r: Role) => (
        <Tag color={r === 'ADMIN' ? 'blue' : 'default'}>{r === 'ADMIN' ? 'Admin HRD' : 'Employee'}</Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'isActive',
      width: 90,
      render: (active: boolean) => <Tag color={active ? 'success' : 'error'}>{active ? 'Active' : 'Inactive'}</Tag>,
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 100,
      fixed: 'right',
      render: (_, e) => (
        <Flex gap={4}>
          <Tooltip title="Edit">
            <Button
              type="text"
              icon={<EditOutlined />}
              aria-label={`Edit ${e.fullName}`}
              onClick={() => setEditing(e)}
            />
          </Tooltip>
          <Popconfirm
            title="Delete employee"
            description={`Delete ${e.fullName}? Their attendance history is kept.`}
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => remove.mutateAsync(e.id)}
            disabled={e.id === user?.id}
          >
            <Tooltip title={e.id === user?.id ? 'You cannot delete your own account' : 'Delete'}>
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                aria-label={`Delete ${e.fullName}`}
                disabled={e.id === user?.id}
              />
            </Tooltip>
          </Popconfirm>
        </Flex>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle="Manage employee master data and login accounts"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
            Add employee
          </Button>
        }
      />
      <Card styles={{ body: { padding: 0 } }}>
        <Flex gap={12} wrap style={{ padding: 16 }}>
          <Input.Search
            allowClear
            placeholder="Search name, email or code"
            style={{ maxWidth: 320 }}
            onSearch={(value) => {
              setSearch(value.trim())
              setPaging((p) => ({ ...p, page: 1 }))
            }}
          />
          <Select
            allowClear
            placeholder="All roles"
            style={{ width: 160 }}
            options={ROLE_OPTIONS}
            value={role}
            onChange={(r) => {
              setRole(r)
              setPaging((p) => ({ ...p, page: 1 }))
            }}
          />
        </Flex>
        <Table<Employee>
          rowKey="id"
          columns={columns}
          dataSource={list.data?.data}
          loading={list.isFetching}
          scroll={{ x: 900 }}
          pagination={{
            current: list.data?.page ?? 1,
            pageSize: list.data?.limit ?? 10,
            total: list.data?.total ?? 0,
            showSizeChanger: true,
            showTotal: (total) => `${total} ${total === 1 ? 'employee' : 'employees'}`,
            onChange: (page, limit) => setPaging({ page, limit }),
          }}
        />
      </Card>
      {editing && (
        <EmployeeFormModal
          employee={editing === 'new' ? null : editing}
          isSelf={editing !== 'new' && editing.id === user?.id}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

function EmployeeFormModal({
  employee,
  isSelf,
  onClose,
}: {
  employee: Employee | null
  isSelf: boolean
  onClose: () => void
}) {
  const [form] = Form.useForm<EmployeeInput>()
  const { message } = App.useApp()
  const queryClient = useQueryClient()

  const save = useMutation({
    mutationFn: (values: EmployeeInput) => {
      const input = { ...values, phone: values.phone?.trim() || null, password: values.password || undefined }
      return employee ? api.updateEmployee(employee.id, input) : api.createEmployee(input)
    },
    onSuccess: () => {
      message.success(employee ? 'Employee updated' : 'Employee added')
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      onClose()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <Modal
      open
      title={employee ? `Edit ${employee.fullName}` : 'Add employee'}
      okText={employee ? 'Save changes' : 'Add employee'}
      onCancel={onClose}
      onOk={() => form.submit()}
      okButtonProps={{ loading: save.isPending }}
      width={640}
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark="optional"
        initialValues={employee ?? { role: 'EMPLOYEE', isActive: true }}
        onFinish={(values) => save.mutate(values)}
      >
        <Row gutter={16}>
          <Col xs={24} sm={10}>
            <Form.Item
              name="employeeCode"
              label="Employee code"
              normalize={(v: string) => v?.toUpperCase()}
              rules={[
                { required: true, message: 'Enter the employee code' },
                { pattern: /^[A-Z0-9-]{3,20}$/, message: '3-20 letters, digits or dashes' },
              ]}
            >
              <Input placeholder="EMP002" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={14}>
            <Form.Item name="fullName" label="Full name" rules={[{ required: true, min: 2, max: 100 }]}>
              <Input placeholder="Siti Aminah" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', max: 100 }]}>
              <Input placeholder="name@company.com" autoComplete="off" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="password"
              label="Password"
              extra={employee ? 'Leave blank to keep the current password' : undefined}
              rules={[
                { required: !employee, message: 'Enter a password' },
                { min: 8, max: 64 },
              ]}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="position" label="Position" rules={[{ required: true, min: 2, max: 100 }]}>
              <Input placeholder="Software Engineer" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="department" label="Department" rules={[{ required: true, min: 2, max: 100 }]}>
              <Input placeholder="Information Technology" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="phone" label="Phone" rules={[{ pattern: /^\+?[0-9\s-]{8,20}$/, message: '8-20 digits' }]}>
              <Input placeholder="0812 3456 7890" />
            </Form.Item>
          </Col>
          <Col xs={12} sm={6}>
            <Form.Item name="role" label="Role" rules={[{ required: true }]}>
              <Select options={ROLE_OPTIONS} disabled={isSelf} />
            </Form.Item>
          </Col>
          <Col xs={12} sm={6}>
            <Form.Item name="isActive" label="Active" valuePropName="checked">
              <Switch disabled={isSelf} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  )
}
