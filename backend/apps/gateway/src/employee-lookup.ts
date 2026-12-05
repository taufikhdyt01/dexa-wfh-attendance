import { EmployeeSummary, EmployeeView, PATTERNS, rpcCall } from '@app/common';
import { ClientProxy } from '@nestjs/microservices';

/** Joins rows that carry an `employeeId` with employee data owned by the employee service. */
export async function withEmployees<T extends { employeeId: number }>(
  employees: ClientProxy,
  rows: T[],
): Promise<(T & { employee: EmployeeSummary | null })[]> {
  const ids = [...new Set(rows.map((r) => r.employeeId))];
  const found = await rpcCall<EmployeeView[]>(
    employees,
    PATTERNS.EMPLOYEE_FIND_BY_IDS,
    ids,
  );
  const byId = new Map(found.map((e) => [e.id, e]));
  return rows.map((row) => {
    const e = byId.get(row.employeeId);
    return {
      ...row,
      employee: e
        ? {
            id: e.id,
            employeeCode: e.employeeCode,
            fullName: e.fullName,
            department: e.department,
            position: e.position,
          }
        : null,
    };
  });
}
