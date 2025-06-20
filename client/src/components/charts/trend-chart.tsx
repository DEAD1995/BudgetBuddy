import { useEffect, useRef } from "react";
import { Chart, ChartConfiguration } from "chart.js/auto";
import { useQuery } from "@tanstack/react-query";
import { type MonthlyStats } from "@shared/schema";
import { getCurrentMonth, getMonthName } from "@/lib/utils";

export function TrendChart() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const { year, month } = getCurrentMonth();

  // Get data for last 3 months
  const { data: currentMonth } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${year}/${month}`],
  });

  const { data: prevMonth } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${month === 1 ? year - 1 : year}/${month === 1 ? 12 : month - 1}`],
  });

  const { data: prevMonth2 } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${month <= 2 ? year - 1 : year}/${month <= 2 ? (month === 1 ? 11 : 10) : month - 2}`],
  });

  useEffect(() => {
    if (!canvasRef.current || !currentMonth) return;

    // Destroy existing chart
    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    const months = [
      getMonthName(month <= 2 ? (month === 1 ? 11 : 10) : month - 2).substring(0, 3),
      getMonthName(month === 1 ? 12 : month - 1).substring(0, 3),
      getMonthName(month).substring(0, 3),
    ];

    const incomeData = [
      prevMonth2?.totalIncome || 0,
      prevMonth?.totalIncome || 0,
      currentMonth.totalIncome,
    ];

    const expenseData = [
      (prevMonth2?.totalExpenses || 0) + (prevMonth2?.totalBills || 0),
      (prevMonth?.totalExpenses || 0) + (prevMonth?.totalBills || 0),
      currentMonth.totalExpenses + currentMonth.totalBills,
    ];

    const config: ChartConfiguration = {
      type: "line",
      data: {
        labels: months,
        datasets: [
          {
            label: "Revenus",
            data: incomeData,
            borderColor: "#10B981",
            backgroundColor: "#10B981",
            tension: 0.4,
            fill: false,
          },
          {
            label: "Dépenses",
            data: expenseData,
            borderColor: "#EF4444",
            backgroundColor: "#EF4444",
            tension: 0.4,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                return value + " FCFA";
              },
            },
          },
        },
        plugins: {
          legend: {
            position: "top",
          },
        },
      },
    };

    chartRef.current = new Chart(ctx, config);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
      }
    };
  }, [currentMonth, prevMonth, prevMonth2, year, month]);

  if (!currentMonth) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500">
        Chargement...
      </div>
    );
  }

  return <canvas ref={canvasRef} className="w-full h-64" />;
}
