"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { formatRupiah } from "@/lib/format";

export interface DailyChartPoint {
  date: string;
  label: string;
  revenue: number;
  profit: number;
  count: number;
}

export function RevenueChart({ data }: { data: DailyChartPoint[] }) {
  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#e2e8f0"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: "#64748b" }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickFormatter={(v: number) =>
              v >= 1_000_000
                ? `${(v / 1_000_000).toFixed(1)}jt`
                : v >= 1_000
                  ? `${Math.round(v / 1_000)}rb`
                  : String(v)
            }
          />
          <Tooltip
            cursor={{ fill: "#f1f5f9" }}
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.1)",
              fontSize: "12px",
            }}
            formatter={(value, name) => [
              formatRupiah(Number(value ?? 0)),
              name === "revenue" ? "Omzet" : "Laba Kotor",
            ]}
          />
          <Bar
            dataKey="revenue"
            name="revenue"
            fill="#10b981"
            radius={[8, 8, 0, 0]}
            maxBarSize={46}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
