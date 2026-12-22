/* "Revenue & tickets per event": a grouped bar chart with revenue on the left
   axis and tickets on the right, drawn the way the approved design shows it. */

import { Chart, registerables, type ChartDataset } from "chart.js";
import type { EventRow } from "./dashboard-data";
import { moneyMillions } from "./format";

Chart.register(...registerables);

let chart: Chart | null = null;

/** Colours and type come from the stylesheet, so the chart cannot drift from
   the rest of the page. */
function token(name: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Writes each bar's own figure above it, as the design does. */
const barValues = {
    id: "barValues",
    afterDatasetsDraw(instance: Chart) {
        const { ctx } = instance;
        ctx.save();
        ctx.font = "600 11px " + token("--font-text");
        ctx.fillStyle = token("--ink");
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";

        instance.data.datasets.forEach((dataset, index) => {
            if (!instance.isDatasetVisible(index)) return;

            instance.getDatasetMeta(index).data.forEach((bar, i) => {
                const value = Number(dataset.data[i] ?? 0);
                const text = index === 0 ? moneyMillions(value) : String(value);
                ctx.fillText(text, bar.x, bar.y - 6);
            });
        });

        ctx.restore();
    },
};

export function renderRevenueChart(canvas: HTMLCanvasElement, rows: EventRow[]) {
    destroyRevenueChart();

    // The design charts the events that have sold something; an untouched
    // draft would only add an empty slot.
    const sold = rows.filter((row) => (row.stats?.ticketsSold ?? 0) > 0);
    if (sold.length === 0) return;

    const revenueAxis = axis(sold.map((row) => row.stats!.revenue), 1_000_000);
    const ticketsAxis = axis(sold.map((row) => row.stats!.ticketsSold), 100);

    const accent = token("--accent");
    const ink = token("--ink");
    const muted = token("--ink-600");
    const rule = token("--rule");
    const font = { family: token("--font-text"), size: 11 };

    const datasets: ChartDataset<"bar", number[]>[] = [
        {
            label: "Revenue (₦)",
            data: sold.map((row) => row.stats!.revenue),
            backgroundColor: accent,
            yAxisID: "revenue",
        },
        {
            label: "Tickets sold",
            data: sold.map((row) => row.stats!.ticketsSold),
            backgroundColor: ink,
            yAxisID: "tickets",
        },
    ];

    // A canvas says nothing to a screen reader, so the figures go in its label.
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
        "aria-label",
        "Revenue and tickets sold per event. " +
            sold
                .map(
                    (row) =>
                        `${row.event.title}: ${moneyMillions(row.stats!.revenue)}, ${row.stats!.ticketsSold} tickets`
                )
                .join(". ")
    );

    chart = new Chart(canvas, {
        type: "bar",
        data: { labels: sold.map((row) => wrap(row.event.title)), datasets },
        plugins: [barValues],
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 20 } },
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: ink,
                    titleColor: token("--paper"),
                    bodyColor: token("--dark-muted"),
                    cornerRadius: 0,
                    padding: 12,
                    titleFont: font,
                    bodyFont: font,
                    callbacks: {
                        label: (item) =>
                            item.datasetIndex === 0
                                ? ` Revenue: ${moneyMillions(item.raw as number)}`
                                : ` Tickets: ${item.raw}`,
                    },
                },
            },
            scales: {
                x: {
                    grid: { display: false },
                    border: { color: ink, width: 2 },
                    ticks: { color: token("--ink-700"), font: { ...font, size: 12 }, maxRotation: 0 },
                },
                revenue: {
                    position: "left",
                    beginAtZero: true,
                    max: revenueAxis.max,
                    grid: { color: rule },
                    border: { display: false },
                    ticks: {
                        color: muted,
                        font,
                        stepSize: revenueAxis.step,
                        callback: (value) => wholeMillions(Number(value)),
                    },
                },
                tickets: {
                    position: "right",
                    beginAtZero: true,
                    max: ticketsAxis.max,
                    grid: { display: false },
                    border: { display: false },
                    ticks: { color: muted, font, stepSize: ticketsAxis.step },
                },
            },
            animation: { duration: 600 },
        },
    });
}

export function destroyRevenueChart() {
    chart?.destroy();
    chart = null;
}

/** Both axes in the design carry four labels at a round step, so each gridline
   gets a figure of its own rather than a repeat of the one below it. */
function axis(values: number[], unit: number): { max: number; step: number } {
    const peak = Math.max(...values, unit);
    const step = Math.ceil(peak / 3 / unit) * unit;
    return { max: step * 3, step };
}

/** 0, ₦1M, ₦2M — the left axis in the design is labelled in whole millions. */
function wholeMillions(value: number): string {
    return value === 0 ? "0" : "₦" + Math.round(value / 1_000_000) + "M";
}

/** Chart.js draws an array of strings as stacked lines, which keeps long event
   names readable without turning them sideways. */
function wrap(title: string, perLine = 18): string[] {
    const lines: string[] = [];
    let line = "";

    for (const word of title.split(" ")) {
        if (line && (line + " " + word).length > perLine) {
            lines.push(line);
            line = word;
        } else {
            line = line ? line + " " + word : word;
        }
    }

    if (line) lines.push(line);
    return lines;
}
