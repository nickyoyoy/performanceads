import React, { useMemo, useState, useEffect } from 'react';
import { AdsDailyRecord, CampaignFetchResult } from '../types/ads';
import {
  analyzePerformanceDiagnostics,
  DailyDiagnosticPoint,
} from '../utils/trendDiagnostics';
import { CampaignAnalysisSection } from './CampaignAnalysisSection';
import {
  formatCurrencyIDR,
  formatNumber,
  formatRoas,
  formatDateWIB,
} from '../utils/formatters';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Layers,
  Calendar,
} from 'lucide-react';

interface AnalyticSectionProps {
  records: AdsDailyRecord[];
  activeDateRangeText: string;
  campaignResult?: CampaignFetchResult | null;
  campaignLoading?: boolean;
}

type DiagnosticMetric = 'revenue' | 'roas' | 'spend' | 'orders' | 'aov' | 'cpo';

function formatSignedRp(val: number | null): string {
  if (val === null || isNaN(val)) return '-';
  const rounded = Math.round(val);
  const abs = formatCurrencyIDR(Math.abs(rounded));
  if (rounded > 0) return `+${abs}`;
  if (rounded < 0) return `-${abs}`;
  return abs;
}

function formatCompactSignedRp(val: number | null): string {
  if (val === null || isNaN(val)) return '-';
  const sign = val > 0 ? '+' : val < 0 ? '-' : '';
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000) {
    return `${sign}Rp${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  }
  return `${sign}${formatCurrencyIDR(Math.round(abs))}`;
}

function formatSignedPct(val: number | null): string {
  if (val === null || isNaN(val)) return '-';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1).replace('.', ',')}%`;
}

function formatSignedRoas(val: number | null): string {
  if (val === null || isNaN(val)) return '-';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(2).replace('.', ',')}x`;
}

export const AnalyticSection: React.FC<AnalyticSectionProps> = ({
  records,
  activeDateRangeText,
  campaignResult = null,
  campaignLoading = false,
}) => {
  const diagnostics = useMemo(
    () => analyzePerformanceDiagnostics(records),
    [records]
  );

  const [metric, setMetric] = useState<DiagnosticMetric>('revenue');
  const [selectedDate, setSelectedDate] = useState<string | null>(
    diagnostics.defaultFocusDate
  );
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [decompTab, setDecompTab] = useState<'marketing' | 'commerce'>('marketing');
  const [dailyDecompTab, setDailyDecompTab] = useState<'marketing' | 'commerce'>('marketing');

  useEffect(() => {
    if (!diagnostics.hasEnoughData) {
      setSelectedDate(null);
      return;
    }
    const stillExists = diagnostics.dailyPoints.some(
      (p) => p.date === selectedDate
    );
    if (!stillExists) {
      setSelectedDate(diagnostics.defaultFocusDate);
    }
  }, [diagnostics, selectedDate]);

  if (!diagnostics.hasEnoughData || !diagnostics.periodComparison) {
    return (
      <div className="space-y-4">
        <section
          aria-label="Analisa Penyebab Pergerakan Grafik"
          className="bg-white rounded-2xl border border-[#E2EBE0] p-8 sm:p-10 text-center shadow-card"
        >
          <div className="w-11 h-11 rounded-xl bg-[#EAF2E8] text-[#133326] flex items-center justify-center mx-auto mb-3">
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-[#133326]">
            Analisa Penyebab Membutuhkan Minimal 2 Hari Data
          </h2>
          <p className="text-xs text-slate-600 mt-1.5 max-w-md mx-auto leading-relaxed">
            Filter periode saat ini ({activeDateRangeText}) hanya mencakup{' '}
            <strong>{diagnostics.totalDays} hari</strong>. Pilih rentang minimal{' '}
            <strong>7 Hari Terakhir</strong> atau <strong>30 Hari Terakhir</strong>{' '}
            pada filter Periode di atas untuk menganalisa faktor penyebab kenaikan
            dan penurunan grafik.
          </p>
        </section>

        <CampaignAnalysisSection
          campaignResult={campaignResult}
          isLoading={campaignLoading}
          activeDateRangeText={activeDateRangeText}
        />
      </div>
    );
  }

  const {
    dailyPoints,
    periodComparison,
    channelDrivers,
    topSpikes,
    topDrops,
  } = diagnostics;

  const selectedIndex = Math.max(
    0,
    dailyPoints.findIndex((p) => p.date === selectedDate)
  );
  const selectedPoint: DailyDiagnosticPoint =
    dailyPoints[selectedIndex] || dailyPoints[dailyPoints.length - 1];

  const spikeDateSet = new Set(topSpikes.map((s) => s.date));
  const dropDateSet = new Set(topDrops.map((d) => d.date));

  // Chart geometry
  const chartWidth = 920;
  const chartHeight = 320;
  const pad = { top: 26, right: 24, bottom: 34, left: 78 };
  const innerW = chartWidth - pad.left - pad.right;
  const innerH = chartHeight - pad.top - pad.bottom;

  const getMetricValue = (pt: DailyDiagnosticPoint) => {
    switch (metric) {
      case 'revenue':
        return pt.revenue;
      case 'spend':
        return pt.spend;
      case 'roas':
        return pt.roas;
      case 'orders':
        return pt.orders;
      case 'aov':
        return pt.aov;
      case 'cpo':
        return pt.cpo;
    }
  };

  const maxMetricVal = Math.max(
    ...dailyPoints.map(getMetricValue),
    metric === 'roas'
      ? 10
      : metric === 'orders'
      ? 50
      : metric === 'aov' || metric === 'cpo'
      ? 50_000
      : 1_000_000
  );
  const yMax = maxMetricVal * 1.12;
  const yTicks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax];

  const formatYTick = (val: number) => {
    if (metric === 'roas') return `${val.toFixed(1)}x`;
    if (metric === 'orders') return formatNumber(Math.round(val));
    if (metric === 'aov' || metric === 'cpo') {
      if (val >= 1_000_000) return `Rp${(val / 1_000_000).toFixed(1)} Jt`;
      if (val >= 1_000) return `Rp${Math.round(val / 1_000)}rb`;
      return `Rp${Math.round(val)}`;
    }
    if (val >= 1_000_000_000) return `Rp${(val / 1_000_000_000).toFixed(1)} M`;
    if (val >= 1_000_000) return `Rp${(val / 1_000_000).toFixed(0)} Jt`;
    if (val === 0) return 'Rp0';
    return `Rp${Math.round(val)}`;
  };

  const coords = dailyPoints.map((pt, i) => {
    const x =
      dailyPoints.length > 1
        ? pad.left + (i / (dailyPoints.length - 1)) * innerW
        : pad.left + innerW / 2;
    const val = getMetricValue(pt);
    const y = pad.top + innerH - (val / yMax) * innerH;
    return { x, y, val, pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)},${(
          pad.top + innerH
        ).toFixed(1)} L ${coords[0].x.toFixed(1)},${(pad.top + innerH).toFixed(
          1
        )} Z`
      : '';

  const maxChannelAbsDelta = Math.max(
    ...channelDrivers.map((c) => Math.abs(c.avgRevenueDelta)),
    1
  );

  const periodDriverTotalAbs =
    Math.abs(periodComparison.spendEffectRp) +
    Math.abs(periodComparison.efficiencyEffectRp);
  const spendWeightPct =
    periodDriverTotalAbs > 0
      ? (Math.abs(periodComparison.spendEffectRp) / periodDriverTotalAbs) * 100
      : 50;
  const efficiencyWeightPct = 100 - spendWeightPct;

  const periodCommerceTotalAbs =
    Math.abs(periodComparison.ordersEffectRp) +
    Math.abs(periodComparison.aovEffectRp);
  const ordersWeightPct =
    periodCommerceTotalAbs > 0
      ? (Math.abs(periodComparison.ordersEffectRp) / periodCommerceTotalAbs) * 100
      : 50;
  const aovWeightPct = 100 - ordersWeightPct;

  const selectedDayDriverAbs =
    Math.abs(selectedPoint.spendEffectRp ?? 0) +
    Math.abs(selectedPoint.efficiencyEffectRp ?? 0);
  const selectedSpendBarPct =
    selectedDayDriverAbs > 0
      ? (Math.abs(selectedPoint.spendEffectRp ?? 0) / selectedDayDriverAbs) * 100
      : 50;
  const selectedEffBarPct = 100 - selectedSpendBarPct;

  const selectedDayCommerceAbs =
    Math.abs(selectedPoint.ordersEffectRp ?? 0) +
    Math.abs(selectedPoint.aovEffectRp ?? 0);
  const selectedOrdersBarPct =
    selectedDayCommerceAbs > 0
      ? (Math.abs(selectedPoint.ordersEffectRp ?? 0) / selectedDayCommerceAbs) * 100
      : 50;
  const selectedAovBarPct = 100 - selectedOrdersBarPct;

  const activeHoverCoord = hoveredIndex !== null ? coords[hoveredIndex] : null;

  return (
    <div className="space-y-4">
      {/* 1. Executive Period Root-Cause Verdict */}
      <section
        aria-label="Ringkasan Diagnosa Pergerakan Periode"
        className="bg-white rounded-2xl border border-[#E2EBE0] p-4 sm:p-5 shadow-card"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-[#ECF2EB]">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                  periodComparison.trendDirection === 'up'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : periodComparison.trendDirection === 'down'
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {periodComparison.trendDirection === 'up' ? (
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : periodComparison.trendDirection === 'down' ? (
                  <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {periodComparison.trendDirection === 'up'
                    ? 'Tren Naik'
                    : periodComparison.trendDirection === 'down'
                    ? 'Tren Turun'
                    : 'Tren Stabil'}
                </span>
              </span>

              <span className="text-2xs font-mono text-slate-600 bg-[#F8FAF7] border border-[#E2EBE0] px-2.5 py-0.5 rounded-md tabular-nums">
                Paruh Awal ({periodComparison.earlyDaysCount} hr):{' '}
                {periodComparison.earlyRangeLabel} vs Paruh Akhir (
                {periodComparison.lateDaysCount} hr):{' '}
                {periodComparison.lateRangeLabel}
              </span>
            </div>

            <h2 className="text-base sm:text-lg font-bold text-[#133326] tracking-tight">
              {periodComparison.verdictTitle}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              {periodComparison.verdictDescription}
            </p>
          </div>

          {/* Driver Decomposition Box with 2 Analysis Pillars */}
          <div className="w-full lg:w-[380px] shrink-0 bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3">
            <div className="flex items-center justify-between text-2xs font-semibold text-[#133326] mb-2.5">
              <div className="inline-flex items-center rounded-lg border border-[#DCE8DA] p-0.5 bg-[#EEF3ED] gap-0.5">
                <button
                  type="button"
                  onClick={() => setDecompTab('marketing')}
                  className={`px-2 py-0.5 text-3xs font-semibold rounded-md transition-colors ${
                    decompTab === 'marketing'
                      ? 'bg-white text-[#133326] shadow-2xs border border-[#DCE8DA]'
                      : 'text-slate-600 hover:text-[#133326]'
                  }`}
                >
                  Pilar Iklan
                </button>
                <button
                  type="button"
                  onClick={() => setDecompTab('commerce')}
                  className={`px-2 py-0.5 text-3xs font-semibold rounded-md transition-colors ${
                    decompTab === 'commerce'
                      ? 'bg-white text-[#133326] shadow-2xs border border-[#DCE8DA]'
                      : 'text-slate-600 hover:text-[#133326]'
                  }`}
                >
                  Pilar Pembeli & AOV
                </button>
              </div>
              <span className="font-mono text-3xs tabular-nums text-slate-600">
                Delta: {formatCompactSignedRp(periodComparison.avgRevenueDelta)}
              </span>
            </div>

            {decompTab === 'marketing' ? (
              <div className="space-y-2 text-3xs">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-600 font-medium">
                      Faktor Skala Spend (Budget)
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        periodComparison.spendEffectRp >= 0
                          ? 'text-emerald-800'
                          : 'text-rose-700'
                      }`}
                    >
                      {formatCompactSignedRp(periodComparison.spendEffectRp)}/hr
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#E2EBE0] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        periodComparison.spendEffectRp >= 0
                          ? 'bg-[#133326]'
                          : 'bg-rose-600'
                      }`}
                      style={{ width: `${Math.max(6, spendWeightPct)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-600 font-medium">
                      Faktor Efisiensi ROAS (Konversi)
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        periodComparison.efficiencyEffectRp >= 0
                          ? 'text-emerald-800'
                          : 'text-rose-700'
                      }`}
                    >
                      {formatCompactSignedRp(periodComparison.efficiencyEffectRp)}/hr
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#E2EBE0] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        periodComparison.efficiencyEffectRp >= 0
                          ? 'bg-[#2D6A4F]'
                          : 'bg-amber-600'
                      }`}
                      style={{ width: `${Math.max(6, efficiencyWeightPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-3xs">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-600 font-medium">
                      Faktor Volume Pembeli (Orders)
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        periodComparison.ordersEffectRp >= 0
                          ? 'text-emerald-800'
                          : 'text-rose-700'
                      }`}
                    >
                      {formatCompactSignedRp(periodComparison.ordersEffectRp)}/hr
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#E2EBE0] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        periodComparison.ordersEffectRp >= 0
                          ? 'bg-[#133326]'
                          : 'bg-rose-600'
                      }`}
                      style={{ width: `${Math.max(6, ordersWeightPct)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-600 font-medium">
                      Faktor Nilai Keranjang (AOV)
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        periodComparison.aovEffectRp >= 0
                          ? 'text-emerald-800'
                          : 'text-rose-700'
                      }`}
                    >
                      {formatCompactSignedRp(periodComparison.aovEffectRp)}/hr
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#E2EBE0] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        periodComparison.aovEffectRp >= 0
                          ? 'bg-[#2D6A4F]'
                          : 'bg-amber-600'
                      }`}
                      style={{ width: `${Math.max(6, aovWeightPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 6 Period-Split Metric Deltas */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-4">
          <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold text-slate-600">
                GMV / Hari
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border font-mono tabular-nums ${
                  periodComparison.avgRevenueDelta >= 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {formatSignedPct(periodComparison.avgRevenueDeltaPct)}
              </span>
            </div>
            <div className="text-base font-bold text-[#133326] font-mono tabular-nums mt-1">
              {formatCurrencyIDR(Math.round(periodComparison.lateAvgRevenue))}
            </div>
            <div className="text-3xs text-slate-500 mt-0.5 font-mono tabular-nums">
              Awal: {formatCurrencyIDR(Math.round(periodComparison.earlyAvgRevenue))}
            </div>
          </div>

          <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold text-slate-600">
                Blended ROAS
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border font-mono tabular-nums ${
                  periodComparison.roasDelta >= 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {formatSignedRoas(periodComparison.roasDelta)}
              </span>
            </div>
            <div className="text-base font-bold text-[#133326] font-mono tabular-nums mt-1">
              {formatRoas(periodComparison.lateRoas)}
            </div>
            <div className="text-3xs text-slate-500 mt-0.5 font-mono tabular-nums">
              Awal: {formatRoas(periodComparison.earlyRoas)}
            </div>
          </div>

          <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold text-slate-600">
                AOV (Keranjang)
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border font-mono tabular-nums ${
                  periodComparison.aovDelta >= 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {formatSignedPct(periodComparison.aovDeltaPct)}
              </span>
            </div>
            <div className="text-base font-bold text-[#133326] font-mono tabular-nums mt-1">
              {formatCurrencyIDR(Math.round(periodComparison.lateAov))}
            </div>
            <div className="text-3xs text-slate-500 mt-0.5 font-mono tabular-nums">
              Awal: {formatCurrencyIDR(Math.round(periodComparison.earlyAov))}
            </div>
          </div>

          <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold text-slate-600">
                Order / Hari
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border font-mono tabular-nums ${
                  periodComparison.avgOrdersDelta >= 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {formatSignedPct(periodComparison.avgOrdersDeltaPct)}
              </span>
            </div>
            <div className="text-base font-bold text-[#133326] font-mono tabular-nums mt-1">
              {formatNumber(Math.round(periodComparison.lateAvgOrders))}
            </div>
            <div className="text-3xs text-slate-500 mt-0.5 font-mono tabular-nums">
              Awal: {formatNumber(Math.round(periodComparison.earlyAvgOrders))}
            </div>
          </div>

          <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold text-slate-600">
                Spend/Order (CPO)
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border font-mono tabular-nums ${
                  periodComparison.cpoDelta <= 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {formatSignedPct(periodComparison.cpoDeltaPct)}
              </span>
            </div>
            <div className="text-base font-bold text-[#133326] font-mono tabular-nums mt-1">
              {formatCurrencyIDR(Math.round(periodComparison.lateCpo))}
            </div>
            <div className="text-3xs text-slate-500 mt-0.5 font-mono tabular-nums">
              Awal: {formatCurrencyIDR(Math.round(periodComparison.earlyCpo))}
            </div>
          </div>

          <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs font-semibold text-slate-600">
                Spend / Hari
              </span>
              <span className="px-1.5 py-0.5 rounded-md text-3xs font-semibold border bg-white text-[#133326] border-[#DCE8DA] font-mono tabular-nums">
                {formatSignedPct(periodComparison.avgSpendDeltaPct)}
              </span>
            </div>
            <div className="text-base font-bold text-[#133326] font-mono tabular-nums mt-1">
              {formatCurrencyIDR(Math.round(periodComparison.lateAvgSpend))}
            </div>
            <div className="text-3xs text-slate-500 mt-0.5 font-mono tabular-nums">
              Awal: {formatCurrencyIDR(Math.round(periodComparison.earlyAvgSpend))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Anomaly Chart (8 cols) + Daily Root-Cause Inspector (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <section
          aria-label="Grafik Pergerakan dan Titik Anomali Harian"
          className="xl:col-span-8 bg-white rounded-2xl border border-[#E2EBE0] p-4 sm:p-5 shadow-card flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#ECF2EB]">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#133326] tracking-tight">
                  Grafik Pergerakan & Titik Anomali Harian
                </h2>
                <p className="text-2xs text-slate-500 mt-0.5">
                  Klik titik tanggal mana saja pada grafik untuk membedah penyebab kenaikan atau penurunannya
                </p>
              </div>

              <div className="inline-flex items-center rounded-lg border border-[#DCE8DA] p-1 bg-[#EEF3ED] gap-1 self-start sm:self-auto overflow-x-auto max-w-full">
                {(
                  [
                    { id: 'revenue', label: 'GMV Ads' },
                    { id: 'roas', label: 'ROAS' },
                    { id: 'spend', label: 'Spend' },
                    { id: 'orders', label: 'Order' },
                    { id: 'aov', label: 'AOV (Keranjang)' },
                    { id: 'cpo', label: 'CPO (Biaya/Order)' },
                  ] as Array<{ id: DiagnosticMetric; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMetric(item.id)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap ${
                      metric === item.id
                        ? 'bg-white text-[#133326] shadow-2xs border border-[#DCE8DA]'
                        : 'text-slate-600 hover:text-[#133326] border border-transparent'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="relative w-full overflow-visible select-none"
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-auto overflow-visible font-sans"
                aria-label="Grafik garis pergerakan metrik harian"
              >
                <defs>
                  <linearGradient id="analyticAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#133326" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#133326" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid */}
                {yTicks.map((tick, idx) => {
                  const y = pad.top + innerH - (tick / yMax) * innerH;
                  return (
                    <g key={idx}>
                      <line
                        x1={pad.left}
                        y1={y}
                        x2={chartWidth - pad.right}
                        y2={y}
                        stroke="#E2EBE0"
                        strokeWidth="1"
                        strokeDasharray={idx === 0 ? undefined : '4,4'}
                      />
                      <text
                        x={pad.left - 10}
                        y={y + 4}
                        textAnchor="end"
                        className="text-3xs fill-slate-500 font-mono font-medium"
                      >
                        {formatYTick(tick)}
                      </text>
                    </g>
                  );
                })}

                {/* Area & Trend Line */}
                {areaPath && <path d={areaPath} fill="url(#analyticAreaGrad)" />}
                <path
                  d={linePath}
                  fill="none"
                  stroke="#133326"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Interactive Date Columns & Anomaly Dots */}
                {coords.map((c, idx) => {
                  const isSelected = c.pt.date === selectedPoint.date;
                  const isHovered = hoveredIndex === idx;
                  const isSpike = spikeDateSet.has(c.pt.date);
                  const isDrop = dropDateSet.has(c.pt.date);

                  const slotW = innerW / Math.max(1, coords.length);
                  const tickStep = Math.max(1, Math.ceil(coords.length / 8));
                  const showTick =
                    idx === coords.length - 1 ||
                    (idx % tickStep === 0 &&
                      coords.length - 1 - idx >= Math.ceil(tickStep * 0.6));

                  const dotFill = isSpike
                    ? '#059669'
                    : isDrop
                    ? '#BE123C'
                    : isSelected
                    ? '#133326'
                    : '#2D6A4F';

                  return (
                    <g
                      key={c.pt.date}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onClick={() => setSelectedDate(c.pt.date)}
                    >
                      <rect
                        x={c.x - slotW / 2}
                        y={pad.top}
                        width={slotW}
                        height={innerH}
                        fill="transparent"
                      />

                      {(isSelected || isHovered) && (
                        <line
                          x1={c.x}
                          y1={pad.top}
                          x2={c.x}
                          y2={pad.top + innerH}
                          stroke={isSelected ? '#133326' : '#94A3B8'}
                          strokeWidth={isSelected ? '1.5' : '1'}
                          strokeDasharray="3,3"
                        />
                      )}

                      {(isSelected || isHovered || isSpike || isDrop) && (
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={isSelected ? 6 : isSpike || isDrop ? 5 : 4}
                          fill={dotFill}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                      )}

                      {showTick && (
                        <text
                          x={c.x}
                          y={chartHeight - 10}
                          textAnchor="middle"
                          className={`text-3xs font-mono ${
                            isSelected
                              ? 'fill-[#133326] font-bold'
                              : 'fill-slate-500 font-medium'
                          }`}
                        >
                          {c.pt.date.slice(5).replace('-', '/')}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Lightweight Hover Readout Pill */}
              {activeHoverCoord && (
                <div
                  className="absolute top-1 z-30 pointer-events-none bg-white/95 border border-[#C8DAC4] rounded-lg px-3 py-2 shadow-lg text-2xs"
                  style={{
                    left:
                      hoveredIndex !== null && hoveredIndex > coords.length / 2
                        ? '14%'
                        : '54%',
                  }}
                >
                  <div className="font-bold text-[#133326]">
                    {formatDateWIB(activeHoverCoord.pt.date)}
                  </div>
                  <div className="font-mono text-slate-700 mt-0.5 tabular-nums">
                    GMV: <strong>{formatCurrencyIDR(activeHoverCoord.pt.revenue)}</strong>{' '}
                    ({formatSignedPct(activeHoverCoord.pt.revenueDeltaPct)})
                  </div>
                  <div className="font-mono text-slate-600 tabular-nums">
                    ROAS: <strong>{formatRoas(activeHoverCoord.pt.roas)}</strong> &bull;
                    Spend: {formatCurrencyIDR(activeHoverCoord.pt.spend)}
                  </div>
                  <div className="font-mono text-slate-600 tabular-nums">
                    Order: <strong>{formatNumber(activeHoverCoord.pt.orders)}</strong> &bull;
                    AOV: <strong>{formatCurrencyIDR(Math.round(activeHoverCoord.pt.aov))}</strong>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Chart Legend & Keyboard Day Stepper */}
          <div className="mt-3 pt-3 border-t border-[#ECF2EB] flex flex-wrap items-center justify-between gap-2 text-2xs text-slate-600">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                <span>Lonjakan Tertinggi (Spike)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-700 inline-block" />
                <span>Penurunan Terdalam (Drop)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#133326] inline-block" />
                <span>Tanggal Terpilih</span>
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={selectedIndex <= 0}
                onClick={() =>
                  selectedIndex > 0 &&
                  setSelectedDate(dailyPoints[selectedIndex - 1].date)
                }
                aria-label="Inspect hari sebelumnya"
                className="inline-flex items-center gap-1 px-2 py-1 text-2xs font-semibold text-[#133326] bg-white hover:bg-[#EAF2E8] border border-[#DCE8DA] rounded-md disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <button
                type="button"
                disabled={selectedIndex >= dailyPoints.length - 1}
                onClick={() =>
                  selectedIndex < dailyPoints.length - 1 &&
                  setSelectedDate(dailyPoints[selectedIndex + 1].date)
                }
                aria-label="Inspect hari berikutnya"
                className="inline-flex items-center gap-1 px-2 py-1 text-2xs font-semibold text-[#133326] bg-white hover:bg-[#EAF2E8] border border-[#DCE8DA] rounded-md disabled:opacity-40 transition-colors"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Daily Root-Cause Inspector */}
        <aside
          aria-label="Inspektor Penyebab Tanggal Terpilih"
          className="xl:col-span-4 bg-white rounded-2xl border border-[#E2EBE0] p-4 sm:p-5 shadow-card flex flex-col justify-between"
        >
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#ECF2EB]">
              <div>
                <div className="flex items-center gap-1.5 text-3xs font-semibold text-slate-500">
                  <Calendar className="w-3 h-3" aria-hidden="true" />
                  <span>Inspektor Tanggal Terpilih</span>
                </div>
                <h3 className="text-base font-bold text-[#133326] mt-0.5">
                  {formatDateWIB(selectedPoint.date)}
                </h3>
                {selectedPoint.prevDate && (
                  <p className="text-3xs text-slate-500 font-mono">
                    vs {formatDateWIB(selectedPoint.prevDate)}
                  </p>
                )}
              </div>

              <span
                className={`px-2 py-1 rounded-md text-3xs font-semibold border shrink-0 ${
                  selectedPoint.driverCategory === 'data_issue'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : (selectedPoint.revenueDelta ?? 0) >= 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {selectedPoint.driverLabel}
              </span>
            </div>

            <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3 text-xs text-[#133326] leading-relaxed">
              {selectedPoint.explanation}
            </div>

            {/* 6 Daily Metrics vs Previous Day */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-lg p-2">
                <span className="text-3xs text-slate-500 block truncate">GMV Ads</span>
                <span className="text-xs font-bold font-mono text-[#133326] tabular-nums block truncate">
                  {formatCurrencyIDR(selectedPoint.revenue)}
                </span>
                {selectedPoint.revenueDelta !== null && (
                  <span
                    className={`block text-3xs font-mono font-semibold mt-0.5 tabular-nums ${
                      selectedPoint.revenueDelta >= 0
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {formatCompactSignedRp(selectedPoint.revenueDelta)} (
                    {formatSignedPct(selectedPoint.revenueDeltaPct)})
                  </span>
                )}
              </div>

              <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-lg p-2">
                <span className="text-3xs text-slate-500 block truncate">Spend Iklan</span>
                <span className="text-xs font-bold font-mono text-[#133326] tabular-nums block truncate">
                  {formatCurrencyIDR(selectedPoint.spend)}
                </span>
                {selectedPoint.spendDelta !== null && (
                  <span className="block text-3xs font-mono font-semibold text-slate-600 mt-0.5 tabular-nums">
                    {formatCompactSignedRp(selectedPoint.spendDelta)} (
                    {formatSignedPct(selectedPoint.spendDeltaPct)})
                  </span>
                )}
              </div>

              <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-lg p-2">
                <span className="text-3xs text-slate-500 block truncate">Blended ROAS</span>
                <span className="text-xs font-bold font-mono text-[#133326] tabular-nums block truncate">
                  {formatRoas(selectedPoint.roas)}
                </span>
                {selectedPoint.roasDelta !== null && (
                  <span
                    className={`block text-3xs font-mono font-semibold mt-0.5 tabular-nums ${
                      selectedPoint.roasDelta >= 0
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {formatSignedRoas(selectedPoint.roasDelta)}
                  </span>
                )}
              </div>

              <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-lg p-2">
                <span className="text-3xs text-slate-500 block truncate">Paid Order</span>
                <span className="text-xs font-bold font-mono text-[#133326] tabular-nums block truncate">
                  {formatNumber(selectedPoint.orders)}
                </span>
                {selectedPoint.ordersDelta !== null && (
                  <span className="block text-3xs font-mono font-semibold text-slate-600 mt-0.5 tabular-nums">
                    {selectedPoint.ordersDelta >= 0 ? '+' : ''}
                    {formatNumber(selectedPoint.ordersDelta)} ({formatSignedPct(selectedPoint.ordersDeltaPct)})
                  </span>
                )}
              </div>

              <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-lg p-2">
                <span className="text-3xs text-slate-500 block truncate">AOV (Keranjang)</span>
                <span className="text-xs font-bold font-mono text-[#133326] tabular-nums block truncate">
                  {formatCurrencyIDR(Math.round(selectedPoint.aov))}
                </span>
                {selectedPoint.aovDelta !== null && (
                  <span
                    className={`block text-3xs font-mono font-semibold mt-0.5 tabular-nums ${
                      selectedPoint.aovDelta >= 0
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {formatCompactSignedRp(selectedPoint.aovDelta)} ({formatSignedPct(selectedPoint.aovDeltaPct)})
                  </span>
                )}
              </div>

              <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-lg p-2">
                <span className="text-3xs text-slate-500 block truncate">Spend/Order (CPO)</span>
                <span className="text-xs font-bold font-mono text-[#133326] tabular-nums block truncate">
                  {formatCurrencyIDR(Math.round(selectedPoint.cpo))}
                </span>
                {selectedPoint.cpoDelta !== null && (
                  <span
                    className={`block text-3xs font-mono font-semibold mt-0.5 tabular-nums ${
                      selectedPoint.cpoDelta <= 0
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {formatCompactSignedRp(selectedPoint.cpoDelta)} ({formatSignedPct(selectedPoint.cpoDeltaPct)})
                  </span>
                )}
              </div>
            </div>

            {/* Daily Factor Contribution with dual-pillar switcher */}
            {selectedPoint.spendEffectRp !== null && (
              <div className="pt-2 border-t border-[#ECF2EB] space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-2xs font-semibold text-[#133326]">
                    Kontribusi Faktor Hari Ini
                  </span>
                  <div className="inline-flex items-center rounded-lg border border-[#DCE8DA] p-0.5 bg-[#EEF3ED] gap-0.5">
                    <button
                      type="button"
                      onClick={() => setDailyDecompTab('marketing')}
                      className={`px-1.5 py-0.5 text-3xs font-semibold rounded transition-colors ${
                        dailyDecompTab === 'marketing'
                          ? 'bg-white text-[#133326] shadow-2xs'
                          : 'text-slate-600 hover:text-[#133326]'
                      }`}
                    >
                      Pilar Iklan
                    </button>
                    <button
                      type="button"
                      onClick={() => setDailyDecompTab('commerce')}
                      className={`px-1.5 py-0.5 text-3xs font-semibold rounded transition-colors ${
                        dailyDecompTab === 'commerce'
                          ? 'bg-white text-[#133326] shadow-2xs'
                          : 'text-slate-600 hover:text-[#133326]'
                      }`}
                    >
                      Pilar Pembeli
                    </button>
                  </div>
                </div>

                {dailyDecompTab === 'marketing' ? (
                  <div className="space-y-1.5 text-3xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Efek Perubahan Spend</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          (selectedPoint.spendEffectRp ?? 0) >= 0
                            ? 'text-emerald-800'
                            : 'text-rose-700'
                        }`}
                      >
                        {formatCompactSignedRp(selectedPoint.spendEffectRp)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#ECF2EB] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          (selectedPoint.spendEffectRp ?? 0) >= 0
                            ? 'bg-[#133326]'
                            : 'bg-rose-600'
                        }`}
                        style={{ width: `${Math.max(5, selectedSpendBarPct)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-600">Efek Perubahan ROAS</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          (selectedPoint.efficiencyEffectRp ?? 0) >= 0
                            ? 'text-emerald-800'
                            : 'text-rose-700'
                        }`}
                      >
                        {formatCompactSignedRp(selectedPoint.efficiencyEffectRp)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#ECF2EB] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          (selectedPoint.efficiencyEffectRp ?? 0) >= 0
                            ? 'bg-[#2D6A4F]'
                            : 'bg-amber-600'
                        }`}
                        style={{ width: `${Math.max(5, selectedEffBarPct)}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5 text-3xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Efek Volume Order</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          (selectedPoint.ordersEffectRp ?? 0) >= 0
                            ? 'text-emerald-800'
                            : 'text-rose-700'
                        }`}
                      >
                        {formatCompactSignedRp(selectedPoint.ordersEffectRp)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#ECF2EB] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          (selectedPoint.ordersEffectRp ?? 0) >= 0
                            ? 'bg-[#133326]'
                            : 'bg-rose-600'
                        }`}
                        style={{ width: `${Math.max(5, selectedOrdersBarPct)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-600">Efek Keranjang (AOV)</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          (selectedPoint.aovEffectRp ?? 0) >= 0
                            ? 'text-emerald-800'
                            : 'text-rose-700'
                        }`}
                      >
                        {formatCompactSignedRp(selectedPoint.aovEffectRp)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#ECF2EB] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          (selectedPoint.aovEffectRp ?? 0) >= 0
                            ? 'bg-[#2D6A4F]'
                            : 'bg-amber-600'
                        }`}
                        style={{ width: `${Math.max(5, selectedAovBarPct)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Channel Breakdown on Selected Day */}
            {selectedPoint.channelDeltas.length > 0 && (
              <div className="pt-2 border-t border-[#ECF2EB]">
                <div className="text-2xs font-semibold text-[#133326] mb-2">
                  Perubahan GMV per Kanal (vs Hari Sebelumnya)
                </div>
                <div className="space-y-1.5">
                  {selectedPoint.channelDeltas.map((ch) => (
                    <div
                      key={ch.key}
                      className="flex items-center justify-between text-2xs py-1 px-2 rounded-lg bg-[#F8FAF7] border border-[#ECF2EB]"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="font-semibold text-[#133326] block truncate">
                          {ch.shortName}
                        </span>
                        <span className="text-3xs text-slate-500 font-mono tabular-nums">
                          ROAS {formatRoas(ch.prevRoas)} ke {formatRoas(ch.roas)}
                        </span>
                      </div>
                      <span
                        className={`font-mono font-semibold shrink-0 tabular-nums ${
                          ch.revenueDelta > 0
                            ? 'text-emerald-800'
                            : ch.revenueDelta < 0
                            ? 'text-rose-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {formatCompactSignedRp(ch.revenueDelta)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedPoint.operationalNotes.length > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-3xs text-amber-900 space-y-1">
                <div className="font-semibold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-amber-700" aria-hidden="true" />
                  <span>Catatan Operasional pada Tanggal Ini</span>
                </div>
                {selectedPoint.operationalNotes.map((note, idx) => (
                  <p key={idx} className="leading-relaxed">
                    {note}
                  </p>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* 3. Channel Attribution Drivers (Left) + Top Spikes & Drops (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Channel Drivers across Early vs Late Period */}
        <section
          aria-label="Kontribusi Penyebab per Kanal"
          className="lg:col-span-6 bg-white rounded-2xl border border-[#E2EBE0] p-4 sm:p-5 shadow-card"
        >
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#ECF2EB]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#EAF2E8] text-[#133326] flex items-center justify-center shrink-0">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#133326]">
                  Kontribusi Penyebab per Kanal
                </h2>
                <p className="text-3xs text-slate-500">
                  Perubahan rata-rata GMV harian (Paruh Awal vs Paruh Akhir)
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {channelDrivers.map((ch) => {
              const barWidthPct = Math.min(
                100,
                (Math.abs(ch.avgRevenueDelta) / maxChannelAbsDelta) * 100
              );
              const isPos = ch.avgRevenueDelta >= 0;

              return (
                <div
                  key={ch.key}
                  className="p-3 rounded-xl bg-[#F8FAF7] border border-[#E2EBE0] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#133326]">
                          {ch.shortName}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border ${
                            ch.role === 'growth_driver'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : ch.role === 'drag'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {ch.role === 'growth_driver'
                            ? 'Menarik Naik'
                            : ch.role === 'drag'
                            ? 'Menahan / Turun'
                            : 'Stabil'}
                        </span>
                      </div>
                      <span className="text-3xs text-slate-500">
                        {ch.channel} &bull; ROAS {formatRoas(ch.earlyRoas)} ke{' '}
                        {formatRoas(ch.lateRoas)}
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs font-bold font-mono tabular-nums block ${
                          isPos ? 'text-emerald-800' : 'text-rose-700'
                        }`}
                      >
                        {formatSignedRp(ch.avgRevenueDelta)}/hr
                      </span>
                      <span className="text-3xs text-slate-500 font-mono tabular-nums">
                        {formatSignedPct(ch.avgRevenueDeltaPct)}
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-1.5 bg-[#E2EBE0] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isPos ? 'bg-[#2D6A4F]' : 'bg-rose-600'
                      }`}
                      style={{ width: `${Math.max(4, barWidthPct)}%` }}
                    />
                  </div>

                  <p className="text-3xs text-slate-600 leading-relaxed">
                    {ch.diagnosis}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top Spikes & Drops Clickable List */}
        <section
          aria-label="Daftar Hari Lonjakan dan Penurunan Terbesar"
          className="lg:col-span-6 bg-white rounded-2xl border border-[#E2EBE0] p-4 sm:p-5 shadow-card space-y-4"
        >
          <div className="pb-3 border-b border-[#ECF2EB]">
            <h2 className="text-sm font-bold text-[#133326]">
              Titik Lonjakan & Penurunan Terbesar
            </h2>
            <p className="text-3xs text-slate-500 mt-0.5">
              Klik salah satu tanggal untuk langsung melihat rincian penyebabnya di inspektor atas
            </p>
          </div>

          {/* Top Spikes */}
          <div>
            <h3 className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5 mb-2">
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lonjakan Harian Tertinggi (Spikes)</span>
            </h3>
            {topSpikes.length === 0 ? (
              <p className="text-2xs text-slate-500 bg-[#F8FAF7] p-3 rounded-lg border border-[#E2EBE0]">
                Tidak ada kenaikan signifikan pada rentang ini.
              </p>
            ) : (
              <div className="space-y-2">
                {topSpikes.map((pt) => {
                  const isActive = pt.date === selectedPoint.date;
                  return (
                    <button
                      key={pt.date}
                      type="button"
                      onClick={() => setSelectedDate(pt.date)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#EAF2E8] border-[#133326]'
                          : 'bg-[#F8FAF7] border-[#E2EBE0] hover:bg-[#F1F6F0] hover:border-[#C8DAC4]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#133326]">
                            {formatDateWIB(pt.date)}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md text-3xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {pt.driverLabel}
                          </span>
                        </div>
                        <span className="text-xs font-bold font-mono text-emerald-800 tabular-nums">
                          {formatCompactSignedRp(pt.revenueDelta)} (
                          {formatSignedPct(pt.revenueDeltaPct)})
                        </span>
                      </div>
                      <p className="text-3xs text-slate-600 mt-1 leading-relaxed">
                        {pt.explanation}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Top Drops */}
          <div className="pt-2 border-t border-[#ECF2EB]">
            <h3 className="text-xs font-semibold text-rose-800 flex items-center gap-1.5 mb-2">
              <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Penurunan Harian Terdalam (Drops)</span>
            </h3>
            {topDrops.length === 0 ? (
              <p className="text-2xs text-slate-500 bg-[#F8FAF7] p-3 rounded-lg border border-[#E2EBE0]">
                Tidak ada penurunan signifikan pada rentang ini.
              </p>
            ) : (
              <div className="space-y-2">
                {topDrops.map((pt) => {
                  const isActive = pt.date === selectedPoint.date;
                  return (
                    <button
                      key={pt.date}
                      type="button"
                      onClick={() => setSelectedDate(pt.date)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors duration-150 ${
                        isActive
                          ? 'bg-rose-50/70 border-rose-700'
                          : 'bg-[#F8FAF7] border-[#E2EBE0] hover:bg-rose-50/40 hover:border-rose-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#133326]">
                            {formatDateWIB(pt.date)}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md text-3xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                            {pt.driverLabel}
                          </span>
                        </div>
                        <span className="text-xs font-bold font-mono text-rose-700 tabular-nums">
                          {formatCompactSignedRp(pt.revenueDelta)} (
                          {formatSignedPct(pt.revenueDeltaPct)})
                        </span>
                      </div>
                      <p className="text-3xs text-slate-600 mt-1 leading-relaxed">
                        {pt.explanation}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 4. Campaign-Level Performance & Diagnostics (from Supabase campaign_daily) */}
      <CampaignAnalysisSection
        campaignResult={campaignResult}
        isLoading={campaignLoading}
        activeDateRangeText={activeDateRangeText}
      />
    </div>
  );
};
