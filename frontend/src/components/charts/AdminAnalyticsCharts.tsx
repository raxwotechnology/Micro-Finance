"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

const weeklyCollectionData: { day: string; collected: number; target: number }[] = [];

const portfolioData: { name: string; value: number; color: string }[] = [];

export function AdminAnalyticsCharts() {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
      {/* Weekly Collection Area Chart */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Collection Analytics
            </h3>
            <p className="text-xs text-slate-500">
              Weekly collected vs. target performance
            </p>
          </div>
          <ButtonLink
            href="/admin/collections"
            variant="ghost"
            size="xs"
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            View Details
          </ButtonLink>
        </div>

        {weeklyCollectionData.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-sm text-slate-500">
            No collection data available
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={weeklyCollectionData}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="collectedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}K`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.1)",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [
                    `Rs. ${Number(value).toLocaleString()}`,
                    "",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="Collected"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#collectedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="target"
                  name="Target"
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Loan Portfolio Donut Chart */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Loan Portfolio Health
            </h3>
            <p className="text-xs text-slate-500">
              Active portfolio distribution
            </p>
          </div>
          <ButtonLink
            href="/admin/loans"
            variant="ghost"
            size="xs"
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            View Details
          </ButtonLink>
        </div>

        {portfolioData.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-sm text-slate-500">
            No portfolio data available
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={portfolioData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={70}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {portfolioData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#ffffff",
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        fontSize: "12px",
                      }}
                      formatter={(value) => [`${value}%`, "Share"]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5">
                {portfolioData.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/60"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {item.value}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
              Total active portfolio
            </p>
          </>
        )}
      </div>
    </section>
  );
}
