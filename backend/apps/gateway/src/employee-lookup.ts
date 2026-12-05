import { AttendanceView, EmployeeView, PATTERNS, rpcCall } from '@app/common';
import { ClientProxy } from '@nestjs/microservices';

/** Joins attendance rows with employee data owned by the employee service. */
export async function withEmployees(employees: ClientProxy, rows: AttendanceView[]): Promise<AttendanceView[]> {
  const ids = [...new Set(rows.map((a) => a.employeeId))];
  const found = await rpcCall<EmployeeView[]>(employees, PATTERNS.EMPLOYEE_FIND_BY_IDS, ids);
  const byId = new Map(found.map((e) => [e.id, e]));
  return rows.map((a) => {
    const e = byId.get(a.employeeId);
    return {
      ...a,
      employee: e
        ? { id: e.id, employeeCode: e.employeeCode, fullName: e.fullName, department: e.department, position: e.position }
        : null,
    };
  });
}
