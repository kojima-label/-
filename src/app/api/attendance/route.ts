import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// 勤怠記録の取得
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const employeeId = searchParams.get("employeeId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = {};
  if (employeeId) where.employeeId = employeeId;
  if (from || to) {
    where.clockIn = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    };
  }

  const records = await prisma.attendanceRecord.findMany({
    where,
    include: { employee: true },
    orderBy: { clockIn: "desc" },
  });
  return NextResponse.json(records);
}

// 出勤（打刻）
export async function POST(request: Request) {
  const { employeeId, note } = await request.json();
  if (!employeeId) {
    return NextResponse.json(
      { error: "従業員IDは必須です" },
      { status: 400 }
    );
  }

  // 未退勤のレコードがあるかチェック
  const openRecord = await prisma.attendanceRecord.findFirst({
    where: { employeeId, clockOut: null },
  });
  if (openRecord) {
    return NextResponse.json(
      { error: "既に出勤中です。先に退勤してください。" },
      { status: 400 }
    );
  }

  const record = await prisma.attendanceRecord.create({
    data: {
      employeeId,
      clockIn: new Date(),
      note: note || null,
    },
    include: { employee: true },
  });
  return NextResponse.json(record, { status: 201 });
}

// 退勤
export async function PATCH(request: Request) {
  const { employeeId } = await request.json();
  if (!employeeId) {
    return NextResponse.json(
      { error: "従業員IDは必須です" },
      { status: 400 }
    );
  }

  const openRecord = await prisma.attendanceRecord.findFirst({
    where: { employeeId, clockOut: null },
  });
  if (!openRecord) {
    return NextResponse.json(
      { error: "出勤記録がありません" },
      { status: 400 }
    );
  }

  const record = await prisma.attendanceRecord.update({
    where: { id: openRecord.id },
    data: { clockOut: new Date() },
    include: { employee: true },
  });
  return NextResponse.json(record);
}
