import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, effect, input, signal, viewChild } from '@angular/core';
import {
    BarController,
    BarElement,
    CategoryScale,
    Chart,
    ChartConfiguration,
    Filler,
    Legend,
    LineController,
    LineElement,
    LinearScale,
    PointElement,
    Tooltip,
} from 'chart.js';

Chart.register(LineController, BarController, LineElement, PointElement, BarElement, LinearScale, CategoryScale, Legend, Tooltip, Filler);

/** A colour by its design token (DEC-151): the chart reads the token's value, so charts follow the palette. */
export type ChartTone = 'blue' | 'blue-deep' | 'blue-soft' | 'amber' | 'amber-deep' | 'green' | 'green-deep' | 'muted' | 'ink-2' | 'red';

export interface ChartSeries {
    label: string;
    /** One value per x label; null leaves a gap. */
    data: (number | null)[];
    tone: ChartTone;
    kind?: 'line' | 'bar';
    dashed?: boolean;
    /** 'y2' draws against the right-hand axis. */
    axis?: 'y' | 'y2';
}

export interface ChartSpec {
    labels: (string | number)[];
    series: ChartSeries[];
    yTitle?: string;
    y2Title?: string;
    xTitle?: string;
    /** A horizontal reference line, for example a 10% leftover threshold. */
    threshold?: { value: number; label: string; axis?: 'y' | 'y2' };
    /** Decimal places in the table view and tooltips. */
    decimals?: number;
}

/**
 * A chart (DEC-200), drawn with Chart.js from the design tokens. Every chart has a caption and a one-sentence summary
 * of what it shows, and can be read as a table instead, so its figures never depend on seeing the picture.
 */
@Component({
    selector: 'fpms-chart',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <figure class="fpms-chart">
            <figcaption class="fpms-chart-head">
                <span class="fpms-chart-title">{{ caption() }}</span>
                <button type="button" class="fpms-button-link fpms-chart-toggle no-print" [attr.aria-pressed]="asTable()" (click)="asTable.set(!asTable())">
                    {{ asTable() ? 'Show chart' : 'Show as table' }}
                </button>
            </figcaption>
            <div class="fpms-chart-box" [hidden]="asTable()"><canvas #canvas role="img" [attr.aria-label]="caption() + '. ' + summary()"></canvas></div>
            @if (asTable()) {
                <div class="fpms-table-scroll">
                    <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                        <thead>
                            <tr>
                                <th scope="col">{{ spec().xTitle ?? '' }}</th>
                                @for (s of spec().series; track s.label) { <th scope="col" class="fpms-align-end">{{ s.label }}</th> }
                            </tr>
                        </thead>
                        <tbody>
                            @for (row of rows(); track $index) {
                                <tr>
                                    <th scope="row">{{ row.label }}</th>
                                    @for (v of row.values; track $index) { <td class="fpms-align-end">{{ v }}</td> }
                                </tr>
                            }
                        </tbody>
                    </table>
                </div>
            }
            @if (summary()) { <p class="fpms-chart-summary">{{ summary() }}</p> }
        </figure>
    `,
})
export class ChartComponent implements AfterViewInit, OnDestroy {
    readonly caption = input.required<string>();
    readonly spec = input.required<ChartSpec>();
    /** What the chart shows, in a sentence: read out to screen readers and printed under it. */
    readonly summary = input('');
    readonly height = input(240);

    readonly asTable = signal(false);
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private chart: Chart | null = null;
    private ready = false;

    readonly rows = computed(() => {
        const s = this.spec();
        const d = s.decimals ?? 1;
        return s.labels.map((label, i) => ({
            label,
            values: s.series.map((x) => (x.data[i] == null ? '—' : Number(x.data[i]).toLocaleString('en-PH', { maximumFractionDigits: d }))),
        }));
    });

    constructor(private host: ElementRef<HTMLElement>) {
        effect(() => {
            const spec = this.spec();
            if (this.ready) {
                this.draw(spec);
            }
        });
    }

    ngAfterViewInit(): void {
        this.ready = true;
        this.draw(this.spec());
    }

    ngOnDestroy(): void {
        this.chart?.destroy();
    }

    private token(name: string): string {
        return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || '#5f6e7e';
    }

    private draw(spec: ChartSpec): void {
        const el = this.canvas().nativeElement;
        el.parentElement!.style.height = `${this.height()}px`;
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const ink = this.token('ink-2');
        const muted = this.token('muted');
        const line = this.token('line');
        const font = getComputedStyle(this.host.nativeElement).fontFamily;
        const hasY2 = spec.series.some((s) => s.axis === 'y2');
        const datasets: any[] = spec.series.map((s) => {
            const colour = this.token(s.tone);
            const bar = s.kind === 'bar';
            return {
                type: bar ? 'bar' : 'line',
                label: s.label,
                data: s.data,
                yAxisID: s.axis ?? 'y',
                borderColor: colour,
                backgroundColor: bar ? colour : colour,
                borderWidth: bar ? 0 : 2.5,
                borderDash: s.dashed ? [6, 4] : [],
                pointStyle: bar ? 'rect' : 'line',
                pointRadius: bar ? 0 : 2.5,
                pointHoverRadius: 5,
                spanGaps: true,
                tension: 0.25,
                order: bar ? 2 : 1,
            };
        });
        if (spec.threshold) {
            datasets.push({
                type: 'line',
                label: spec.threshold.label,
                data: spec.labels.map(() => spec.threshold!.value),
                yAxisID: spec.threshold.axis ?? 'y',
                borderColor: this.token('amber-deep'),
                borderWidth: 1,
                borderDash: [3, 4],
                pointStyle: 'line',
                pointRadius: 0,
                order: 0,
            });
        }

        const config: ChartConfiguration = {
            type: 'line',
            data: { labels: spec.labels, datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: reduce ? false : { duration: 160 },
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { position: 'bottom', labels: { color: ink, font: { family: font, size: 13 }, boxWidth: 22, boxHeight: 10, usePointStyle: true } },
                    tooltip: { bodyFont: { family: font }, titleFont: { family: font } },
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: muted, font: { family: font, size: 12 }, maxRotation: 0, autoSkip: true },
                        title: { display: !!spec.xTitle, text: spec.xTitle ?? '', color: muted, font: { family: font, size: 12 } },
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: line },
                        ticks: { color: muted, font: { family: font, size: 12 } },
                        title: { display: !!spec.yTitle, text: spec.yTitle ?? '', color: muted, font: { family: font, size: 12 } },
                    },
                    ...(hasY2
                        ? {
                              y2: {
                                  position: 'right' as const,
                                  beginAtZero: true,
                                  grid: { drawOnChartArea: false },
                                  ticks: { color: muted, font: { family: font, size: 12 } },
                                  title: { display: !!spec.y2Title, text: spec.y2Title ?? '', color: muted, font: { family: font, size: 12 } },
                              },
                          }
                        : {}),
                },
            },
        };

        this.chart?.destroy();
        this.chart = new Chart(el, config);
    }
}
