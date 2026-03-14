import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const employees = await prisma.employee.findMany({
    orderBy: { name: "asc" },
  });
  return NextResponse.json(employees);
}

export async function POST(request: Request) {
  const { name } = await request.json();
  if (!name || typeof name !== "string" || name.trim() === "") {
    return NextResponse.json({ error: "名前は必須です" }, { status: 400 });
  }
  const employee = await prisma.employee.create({
    data: { name: name.trim() },
  });
  return NextResponse.json(employee, { status: 201 });
}
