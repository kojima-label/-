"use client";

import { useState, useEffect, useCallback } from "react";

type Employee = {
  id: string;
  name: string;
};

type AttendanceRecord = {
  id: string;
  employeeId: string;
  employee: Employee;
  clockIn: string;
  clockOut: string | null;
  note: string | null;
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(clockIn: string, clockOut: string) {
  const diff = new Date(clockOut).getTime() - new Date(clockIn).getTime();
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  return `${hours}時間${minutes}分`;
}

export default function Home() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [newEmployeeName, setNewEmployeeName] = useState("");
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTab, setActiveTab] = useState<"clock" | "history">("clock");

  const fetchEmployees = useCallback(async () => {
    const res = await fetch("/api/employees");
    setEmployees(await res.json());
  }, []);

  const fetchRecords = useCallback(async () => {
    const params = new URLSearchParams();
    if (selectedEmployee) params.set("employeeId", selectedEmployee);
    const res = await fetch(`/api/attendance?${params}`);
    setRecords(await res.json());
  }, [selectedEmployee]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const showMessage = (text: string, type: "success" | "error") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmployeeName.trim()) return;
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newEmployeeName.trim() }),
    });
    if (res.ok) {
      setNewEmployeeName("");
      await fetchEmployees();
      showMessage("従業員を登録しました", "success");
    } else {
      const data = await res.json();
      showMessage(data.error || "エラーが発生しました", "error");
    }
  };

  const handleClockIn = async () => {
    if (!selectedEmployee) {
      showMessage("従業員を選択してください", "error");
      return;
    }
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId: selectedEmployee }),
    });
    if (res.ok) {
      showMessage("出勤しました", "success");
      fetchRecords();
    } else {
      const data = await res.json();
      showMessage(data.error || "エラーが発生しました", "error");
    }
  };

  const handleClockOut = async () => {
    if (!selectedEmployee) {
      showMessage("従業員を選択してください", "error");
      return;
    }
    const res = await fetch("/api/attendance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId: selectedEmployee }),
    });
    if (res.ok) {
      showMessage("退勤しました", "success");
      fetchRecords();
    } else {
      const data = await res.json();
      showMessage(data.error || "エラーが発生しました", "error");
    }
  };

  const isWorking = records.some(
    (r) => r.employeeId === selectedEmployee && !r.clockOut
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-blue-600 text-white shadow-md">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold">勤怠管理</h1>
          <p className="text-blue-100 text-sm mt-1">
            {currentTime.toLocaleDateString("ja-JP", {
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "long",
            })}
          </p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {message && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm font-medium ${
              message.type === "success"
                ? "bg-green-100 text-green-800 border border-green-200"
                : "bg-red-100 text-red-800 border border-red-200"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* タブ */}
        <div className="flex border-b border-gray-200 mb-6">
          <button
            onClick={() => setActiveTab("clock")}
            className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === "clock"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            打刻
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === "history"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            勤怠履歴
          </button>
        </div>

        {activeTab === "clock" && (
          <div className="space-y-6">
            {/* 現在時刻 */}
            <div className="bg-white rounded-xl shadow-sm border p-8 text-center">
              <p className="text-6xl font-mono font-bold text-gray-800">
                {currentTime.toLocaleTimeString("ja-JP", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </p>
            </div>

            {/* 従業員選択 */}
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                従業員選択
              </h2>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg text-gray-800 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">-- 従業員を選択 --</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>

              {selectedEmployee && (
                <div className="mt-4 flex gap-4">
                  <button
                    onClick={handleClockIn}
                    disabled={isWorking}
                    className={`flex-1 py-4 rounded-lg text-white text-lg font-bold transition-colors ${
                      isWorking
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-green-500 hover:bg-green-600 active:bg-green-700"
                    }`}
                  >
                    出勤
                  </button>
                  <button
                    onClick={handleClockOut}
                    disabled={!isWorking}
                    className={`flex-1 py-4 rounded-lg text-white text-lg font-bold transition-colors ${
                      !isWorking
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-red-500 hover:bg-red-600 active:bg-red-700"
                    }`}
                  >
                    退勤
                  </button>
                </div>
              )}

              {selectedEmployee && isWorking && (
                <p className="mt-3 text-sm text-green-600 font-medium">
                  現在出勤中です
                </p>
              )}
            </div>

            {/* 従業員登録 */}
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                従業員登録
              </h2>
              <form onSubmit={handleAddEmployee} className="flex gap-3">
                <input
                  type="text"
                  value={newEmployeeName}
                  onChange={(e) => setNewEmployeeName(e.target.value)}
                  placeholder="従業員名を入力"
                  className="flex-1 p-3 border border-gray-300 rounded-lg text-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  登録
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === "history" && (
          <div className="bg-white rounded-xl shadow-sm border">
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold text-gray-800">勤怠履歴</h2>
              <div className="mt-3">
                <select
                  value={selectedEmployee}
                  onChange={(e) => setSelectedEmployee(e.target.value)}
                  className="p-2 border border-gray-300 rounded-lg text-gray-800 bg-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">全従業員</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {records.length === 0 ? (
              <p className="p-6 text-gray-500 text-center">
                勤怠記録がありません
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        従業員
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        出勤
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        退勤
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        勤務時間
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        状態
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {records.map((record) => (
                      <tr key={record.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm text-gray-800">
                          {record.employee.name}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {formatDateTime(record.clockIn)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {record.clockOut
                            ? formatDateTime(record.clockOut)
                            : "-"}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {record.clockOut
                            ? formatDuration(record.clockIn, record.clockOut)
                            : "-"}
                        </td>
                        <td className="px-6 py-4">
                          {record.clockOut ? (
                            <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-600">
                              退勤済
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700">
                              勤務中
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
