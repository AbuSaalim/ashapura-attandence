// src/lib/payrollEngine.ts
import { connectToDatabase } from "@/lib/mongodb";
import Attendance from "@/models/Attendance";
import Leave from "@/models/Leave";
import SalaryStructure from "@/models/SalaryStructure";
import PayrollRecord, { IPayrollRecord } from "@/models/PayrollRecord";
import User from "@/models/User";
import Role from "@/models/Role";
import PublicHoliday from "@/models/PublicHoliday";
import { computePayrollMetrics } from "@/lib/payrollCalculator";


export interface PayrollCalculationResult {
  userId: string;
  periodMonth: string;
  totalPresentDays: number;
  totalAbsentDays: number;
  totalWorkingHours: number;
  averageWorkingDays: number;
  overtimeHours: number;
  dailyRate: number;
  overtimeRate: number;
  baseCalculatedEarnings: number;
  overtimeEarnings: number;
  absentPenaltyDeductions: number;
  adjustments: any[];
  netPayableAmount: number;
  status: "DRAFT" | "APPROVED_LOCKED";
  isLocked: boolean;
  approvedLeavesCount?: number;
  paidLeaveDays?: number;
  lwpDays?: number;
  publicHolidayDays?: number;
}


/**
 * Calculates and updates monthly payroll for a specific employee.
 * Handles cross-day shifts past midnight via UTC timestamps and enforces period locks.
 */
export async function calculateEmployeePayrollForMonth(
  userId: string,
  periodMonth: string
): Promise<PayrollCalculationResult> {
  await connectToDatabase();

  // 1. Check existing record - if APPROVED_LOCKED, do not recalculate
  const existingRecord = await PayrollRecord.findOne({ userId, periodMonth });
  if (existingRecord && existingRecord.status === "APPROVED_LOCKED") {
    return {
      userId: existingRecord.userId.toString(),
      periodMonth: existingRecord.periodMonth,
      totalPresentDays: existingRecord.totalPresentDays,
      totalAbsentDays: existingRecord.totalAbsentDays,
      totalWorkingHours: existingRecord.totalWorkingHours,
      averageWorkingDays: existingRecord.averageWorkingDays,
      overtimeHours: existingRecord.overtimeHours,
      dailyRate: existingRecord.dailyRate,
      overtimeRate: existingRecord.overtimeRate,
      baseCalculatedEarnings: existingRecord.baseCalculatedEarnings,
      overtimeEarnings: existingRecord.overtimeEarnings,
      absentPenaltyDeductions: existingRecord.absentPenaltyDeductions,
      adjustments: existingRecord.adjustments || [],
      netPayableAmount: existingRecord.netPayableAmount,
      status: "APPROVED_LOCKED",
      isLocked: true,
      approvedLeavesCount: existingRecord.approvedLeavesCount || 0,
      paidLeaveDays: existingRecord.paidLeaveDays || 0,
      lwpDays: existingRecord.lwpDays || 0,
      publicHolidayDays: existingRecord.publicHolidayDays || 0,
    };
  }


  // 2. Fetch employee's SalaryStructure (or fallback to standard default rates)
  const salaryStruct = await SalaryStructure.findOne({ userId, isActive: true });
  const salaryConfig = {
    dailyRate: salaryStruct?.dailyRate ?? 800,
    overtimeRate: salaryStruct?.overtimeRate ?? 120,
    monthlyFixedSalary: salaryStruct?.monthlyFixedSalary ?? 0,
    standardShiftHours: salaryStruct?.standardShiftHours ?? 9,
  };

  // 3. Fetch all attendance, approved leaves, and active holidays for this periodMonth ("YYYY-MM")
  const regexMonth = new RegExp(`^${periodMonth}`);
  const [attendanceRecords, approvedLeaves, activeHolidays] = await Promise.all([
    Attendance.find({ userId, date: { $regex: regexMonth } }).lean(),
    Leave.find({ userId, status: "Approved", date: { $regex: regexMonth } }).lean(),
    PublicHoliday.find({ isActive: true, dateString: { $regex: regexMonth } }).lean(),
  ]);

  const adjustments = existingRecord?.adjustments || [];
  const todayIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const metrics = computePayrollMetrics({
    attendanceRecords: attendanceRecords as any[],
    approvedLeaves: approvedLeaves as any[],
    activeHolidays: activeHolidays as any[],
    salaryConfig,
    adjustments,
    todayIST,
  });

  // 4. Upsert PayrollRecord as DRAFT
  await PayrollRecord.findOneAndUpdate(
    { userId, periodMonth },
    {
      $set: {
        ...metrics,
        adjustments,
        status: "DRAFT",
      },
    },
    { upsert: true, new: true }
  );

  return {
    userId,
    periodMonth,
    ...metrics,
    adjustments,
    status: "DRAFT",
    isLocked: false,
  };
}


/**
 * Runs calculation engine for all active employees for a given month using
 * constant O(1) batched DB queries + bulkWrite instead of N+1 per-user queries.
 */
export async function calculateAllEmployeesPayrollForMonth(periodMonth: string) {
  await connectToDatabase();
  const superAdminRoles = await Role.find({
    name: { $regex: /^Super/i },
  })
    .select("_id")
    .lean();
  const superAdminRoleIds = superAdminRoles.map((r: any) => r._id);

  const allUsers = await User.find({
    isActive: true,
    ...(superAdminRoleIds.length > 0 ? { role: { $nin: superAdminRoleIds } } : {}),
  })
    .select("_id name email role")
    .lean();

  if (allUsers.length === 0) return [];

  const userIds = allUsers.map((u: any) => u._id);
  const regexMonth = new RegExp(`^${periodMonth}`);
  const todayIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const [existingRecords, salaryStructs, allAttendances, allLeaves, activeHolidays] =
    await Promise.all([
      PayrollRecord.find({ periodMonth, userId: { $in: userIds } }).lean(),
      SalaryStructure.find({ isActive: true, userId: { $in: userIds } }).lean(),
      Attendance.find({ userId: { $in: userIds }, date: { $regex: regexMonth } }).lean(),
      Leave.find({ userId: { $in: userIds }, status: "Approved", date: { $regex: regexMonth } }).lean(),
      PublicHoliday.find({ isActive: true, dateString: { $regex: regexMonth } }).lean(),
    ]);

  const recordMap = new Map<string, any>(
    existingRecords.map((r: any) => [r.userId.toString(), r])
  );
  const structMap = new Map<string, any>(
    salaryStructs.map((s: any) => [s.userId.toString(), s])
  );
  const attMap = new Map<string, any[]>();
  for (const att of allAttendances as any[]) {
    const uid = att.userId.toString();
    if (!attMap.has(uid)) attMap.set(uid, []);
    attMap.get(uid)!.push(att);
  }
  const leaveMap = new Map<string, any[]>();
  for (const lv of allLeaves as any[]) {
    const uid = lv.userId.toString();
    if (!leaveMap.has(uid)) leaveMap.set(uid, []);
    leaveMap.get(uid)!.push(lv);
  }

  const bulkOps: any[] = [];
  const results: any[] = [];

  for (const user of allUsers as any[]) {
    const uid = user._id.toString();
    const existingRecord = recordMap.get(uid);

    if (existingRecord && existingRecord.status === "APPROVED_LOCKED") {
      results.push({
        userId: uid,
        periodMonth: existingRecord.periodMonth,
        totalPresentDays: existingRecord.totalPresentDays,
        totalAbsentDays: existingRecord.totalAbsentDays,
        totalWorkingHours: existingRecord.totalWorkingHours,
        averageWorkingDays: existingRecord.averageWorkingDays,
        overtimeHours: existingRecord.overtimeHours,
        dailyRate: existingRecord.dailyRate,
        overtimeRate: existingRecord.overtimeRate,
        baseCalculatedEarnings: existingRecord.baseCalculatedEarnings,
        overtimeEarnings: existingRecord.overtimeEarnings,
        absentPenaltyDeductions: existingRecord.absentPenaltyDeductions,
        adjustments: existingRecord.adjustments || [],
        netPayableAmount: existingRecord.netPayableAmount,
        status: "APPROVED_LOCKED" as const,
        isLocked: true,
        approvedLeavesCount: existingRecord.approvedLeavesCount || 0,
        paidLeaveDays: existingRecord.paidLeaveDays || 0,
        lwpDays: existingRecord.lwpDays || 0,
        publicHolidayDays: existingRecord.publicHolidayDays || 0,
        user,
      });
      continue;
    }

    const salaryStruct = structMap.get(uid);
    const salaryConfig = {
      dailyRate: salaryStruct?.dailyRate ?? 800,
      overtimeRate: salaryStruct?.overtimeRate ?? 120,
      monthlyFixedSalary: salaryStruct?.monthlyFixedSalary ?? 0,
      standardShiftHours: salaryStruct?.standardShiftHours ?? 9,
    };

    const adjustments = existingRecord?.adjustments || [];
    const metrics = computePayrollMetrics({
      attendanceRecords: attMap.get(uid) || [],
      approvedLeaves: leaveMap.get(uid) || [],
      activeHolidays: activeHolidays as any[],
      salaryConfig,
      adjustments,
      todayIST,
    });

    bulkOps.push({
      updateOne: {
        filter: { userId: user._id, periodMonth },
        update: {
          $set: {
            ...metrics,
            adjustments,
            status: "DRAFT",
          },
        },
        upsert: true,
      },
    });

    results.push({
      userId: uid,
      periodMonth,
      ...metrics,
      adjustments,
      status: "DRAFT" as const,
      isLocked: false,
      user,
    });
  }

  if (bulkOps.length > 0) {
    await PayrollRecord.bulkWrite(bulkOps);
  }

  return results;
}
