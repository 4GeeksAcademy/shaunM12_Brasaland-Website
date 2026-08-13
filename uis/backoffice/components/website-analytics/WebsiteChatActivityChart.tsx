"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { WebsiteChatByDayRow } from "@/lib/website-analytics";

const CHART_COLORS = {
  opens: "#74a6ef",
  messages: "#f5ca3f",
} as const;

interface WebsiteChatActivityChartProps {
  rows: WebsiteChatByDayRow[];
}

export function WebsiteChatActivityChart({
  rows,
}: WebsiteChatActivityChartProps): React.JSX.Element {
  if (rows.length === 0) {
    return (
      <p className="text-sm bo-muted">No chat activity in this period.</p>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--bo-input-border)" />
          <XAxis dataKey="date" tick={{ fill: "var(--bo-muted)", fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fill: "var(--bo-muted)", fontSize: 12 }} />
          <Tooltip
            contentStyle={{
              background: "var(--bo-surface)",
              border: "1px solid var(--bo-input-border)",
              borderRadius: "0.75rem",
              color: "var(--bo-fg)",
            }}
            labelStyle={{ color: "var(--bo-fg-secondary)" }}
          />
          <Legend wrapperStyle={{ color: "var(--bo-fg-secondary)" }} />
          <Bar
            dataKey="chatbot_opened"
            name="Opens"
            fill={CHART_COLORS.opens}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="chatbot_message_sent"
            name="Messages"
            fill={CHART_COLORS.messages}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
