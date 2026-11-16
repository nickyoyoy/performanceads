import React, { useState } from 'react';
import { KpiSummaryMetrics } from '../types/ads';
import {
  formatCurrencyIDR,
  formatNumber,
  formatRoas,
  formatPercent,
  formatRatioPercent,
} from '../utils/formatters';
import {
  HelpCircle,
  AlertCircle,
  Target,
  TrendingUp,
  CheckCircle2,
  Wallet,
  ShoppingBag,
  BarChart3,
  ShieldCheck,
  Coins,
} from 'lucide-react';

interface KpiSummaryProps {
  metrics: KpiSummaryMetrics;
  periodLabel?: string;
}

interface KpiCardItem {
  id: string;
  label: string;
  value: string;
  subtitle: string;
  tooltip: string;
  icon: React.ReactNode;
  hasWarning?: boolean;
  targetLabel?: string;
  targetValue?: string | null;
  achievementText?: string | null;
  achievementTooltip?: string | null;
  achievementStatus?: 'success' | 'warning' | 'info' | 'neutral';
}

export const KpiSummary: React.FC<KpiSummaryProps> = ({ metrics }) => {
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);

  const isPartial =
    metrics.validRecordsCount < metrics.totalExpectedRecordsCount &&
    metrics.totalExpectedRecordsCount > 0;
  const hasTargetData =
    metrics.totalTargetSpend !== null ||
    metrics.totalTargetRevenue !== null ||
    metrics.totalTargetOrders !== null;

  const roasDiff =
    metrics.blendedRoas !== null && metrics.targetBlendedRoas !== null
      ? metrics.blendedRoas - metrics.targetBlendedRoas
      : null;

  const cards: KpiCardItem[] = [
    {
      id: 'spend',
      label: 'Total Spend',
      value: formatCurrencyIDR(metrics.totalSpend),
      subtitle: isPartial ? 'Belanja iklan terverifikasi' : 'Total biaya iklan',
      tooltip:
        'Akumulasi pengeluaran iklan aktual dari kanal dengan status terverifikasi. Tidak menghitung kanal bermasalah sebagai Rp 0.',
      icon: <Wallet className="w-3.5 h-3.5" aria-hidden="true" />,
      hasWarning: isPartial,
      targetLabel: 'Target Budget',
      targetValue:
        metrics.totalTargetSpend !== null
          ? formatCurrencyIDR(metrics.totalTargetSpend)
          : null,
      achievementText:
        metrics.spendAchievementPct !== null
          ? formatRatioPercent(metrics.spendAchievementPct)
          : null,
      achievementTooltip:
        metrics.spendAchievementPct !== null
          ? `${formatRatioPercent(metrics.spendAchievementPct)} dari target budget`
          : null,
      achievementStatus:
        metrics.spendAchievementPct !== null
          ? metrics.spendAchievementPct > 105
            ? 'warning'
            : metrics.spendAchievementPct >= 90
            ? 'success'
            : 'info'
          : 'neutral',
    },
    {
      id: 'gmv',
      label: 'GMV Ads',
      value: formatCurrencyIDR(metrics.totalRevenue),
      subtitle: 'Gross Merchandise Value',
      tooltip:
        'Realisasi pendapatan penjualan kotor yang diatribusikan ke iklan berbayar sesuai model atribusi platform masing-masing.',
      icon: <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />,
      hasWarning: isPartial,
      targetLabel: 'Target GMV',
      targetValue:
        metrics.totalTargetRevenue !== null
          ? formatCurrencyIDR(metrics.totalTargetRevenue)
          : null,
      achievementText:
        metrics.revenueAchievementPct !== null
          ? formatRatioPercent(metrics.revenueAchievementPct)
          : null,
      achievementTooltip:
        metrics.revenueAchievementPct !== null
          ? `${formatRatioPercent(metrics.revenueAchievementPct)} dari target GMV tercapai`
          : null,
      achievementStatus:
        metrics.revenueAchievementPct !== null
          ? metrics.revenueAchievementPct >= 100
            ? 'success'
            : metrics.revenueAchievementPct >= 80
            ? 'info'
            : 'warning'
          : 'neutral',
    },
    {
      id: 'roas',
      label: 'Blended ROAS',
      value: formatRoas(metrics.blendedRoas),
      subtitle: 'SUM(GMV) / SUM(Spend)',
      tooltip:
        'Pengembalian riil belanja iklan terpadu (Total GMV / Total Spend). Bukan rata-rata angka ROAS masing-masing baris.',
      icon: <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />,
      targetLabel: 'Target ROAS',
      targetValue:
        metrics.targetBlendedRoas !== null
          ? formatRoas(metrics.targetBlendedRoas)
          : null,
      achievementText:
        roasDiff !== null
          ? `${roasDiff >= 0 ? '+' : ''}${roasDiff.toFixed(2)}x`
          : null,
      achievementTooltip:
        roasDiff !== null
          ? `${roasDiff >= 0 ? '+' : ''}${roasDiff.toFixed(2)}x vs target ROAS`
          : null,
      achievementStatus:
        roasDiff !== null
          ? roasDiff >= 0
            ? 'success'
            : roasDiff >= -1.0
            ? 'info'
            : 'warning'
          : 'neutral',
    },
    {
      id: 'orders',
      label: 'Paid Orders',
      value: formatNumber(metrics.totalOrders),
      subtitle: 'Volume pesanan berbayar',
      tooltip:
        'Total volume pesanan berbayar yang dihasilkan langsung melalui kampanye iklan berbayar.',
      icon: <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />,
      hasWarning: isPartial,
      targetLabel: 'Target Orders',
      targetValue:
        metrics.totalTargetOrders !== null
          ? `${formatNumber(metrics.totalTargetOrders)} order`
          : null,
      achievementText:
        metrics.ordersAchievementPct !== null
          ? formatRatioPercent(metrics.ordersAchievementPct)
          : null,
      achievementTooltip:
        metrics.ordersAchievementPct !== null
          ? `${formatRatioPercent(metrics.ordersAchievementPct)} dari target orders tercapai`
          : null,
      achievementStatus:
        metrics.ordersAchievementPct !== null
          ? metrics.ordersAchievementPct >= 100
            ? 'success'
            : metrics.ordersAchievementPct >= 80
            ? 'info'
            : 'warning'
          : 'neutral',
    },
    {
      id: 'cpo',
      label: 'Spend per Order',
      value: formatCurrencyIDR(metrics.spendPerOrder),
      subtitle: 'Biaya akuisisi per pesanan',
      tooltip:
        'Rata-rata biaya belanja iklan untuk setiap pesanan berbayar (Total Spend / Total Paid Orders).',
      icon: <Coins className="w-3.5 h-3.5" aria-hidden="true" />,
      targetLabel: 'Target CPO',
      targetValue:
        metrics.targetSpendPerOrder !== null
          ? formatCurrencyIDR(metrics.targetSpendPerOrder)
          : null,
      achievementText:
        metrics.spendPerOrder !== null && metrics.targetSpendPerOrder !== null
          ? metrics.spendPerOrder <= metrics.targetSpendPerOrder
            ? 'Efisien'
            : `+${formatRatioPercent(
                (metrics.spendPerOrder / metrics.targetSpendPerOrder - 1) * 100
              )}`
          : null,
      achievementTooltip:
        metrics.spendPerOrder !== null && metrics.targetSpendPerOrder !== null
          ? metrics.spendPerOrder <= metrics.targetSpendPerOrder
            ? 'Biaya akuisisi lebih efisien dari target CPO'
            : `Biaya akuisisi +${formatRatioPercent(
                (metrics.spendPerOrder / metrics.targetSpendPerOrder - 1) * 100
              )} di atas target CPO`
          : null,
      achievementStatus:
        metrics.spendPerOrder !== null && metrics.targetSpendPerOrder !== null
          ? metrics.spendPerOrder <= metrics.targetSpendPerOrder
            ? 'success'
            : 'warning'
          : 'neutral',
    },
    {
      id: 'coverage',
      label: 'Data Coverage',
      value: formatPercent(metrics.dataCoverage),
      subtitle: `${metrics.validRecordsCount} dari ${metrics.totalExpectedRecordsCount} slot data terverifikasi`,
      tooltip:
        'Rasio kelengkapan data aktual dari seluruh kanal dan tanggal penarikan yang diharapkan.',
      icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
      hasWarning: metrics.dataCoverage < 1,
      targetLabel: 'Target SLA',
      targetValue: '100% (4 Kanal)',
      achievementText: metrics.dataCoverage === 1 ? '100%' : 'Parsial',
      achievementTooltip:
        metrics.dataCoverage === 1
          ? '100% data lengkap dan terverifikasi'
          : 'Sebagian data kanal belum terverifikasi',
      achievementStatus: metrics.dataCoverage === 1 ? 'success' : 'warning',
    },
  ];

  return (
    <section
      aria-label="Ringkasan Indikator Kinerja Utama (KPI)"
      className="space-y-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3">
        {cards.map((card) => {
          const isTooltipOpen =
            activeTooltip === card.id || activeTooltip === `${card.id}-warn`;
          return (
            <div
              key={card.id}
              className={`relative bg-white rounded-xl border p-3 2xl:p-3.5 shadow-card transition-shadow duration-150 hover:shadow-card-hover flex flex-col justify-between overflow-visible min-h-[96px] ${
                isTooltipOpen ? 'z-30' : 'z-10'
              } ${card.hasWarning ? 'border-amber-200/90' : 'border-[#E2EBE0]'}`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="w-5 h-5 rounded-md bg-[#EAF2E8] text-[#133326] flex items-center justify-center shrink-0">
                      {card.icon}
                    </div>
                    <span
                      className="text-2xs font-semibold text-slate-600 truncate"
                      title={card.label}
                    >
                      {card.label}
                    </span>

                    {card.hasWarning && (
                      <div className="relative inline-block shrink-0">
                        <button
                          type="button"
                          aria-label={`Peringatan data parsial untuk ${card.label}`}
                          onMouseEnter={() => setActiveTooltip(`${card.id}-warn`)}
                          onMouseLeave={() => setActiveTooltip(null)}
                          onClick={() =>
                            setActiveTooltip(
                              activeTooltip === `${card.id}-warn` ? null : `${card.id}-warn`
                            )
                          }
                          className="p-0.5 rounded text-amber-600 hover:text-amber-700 hover:bg-amber-50 focus-visible:ring-2 focus-visible:ring-[#133326] transition-colors"
                        >
                          <AlertCircle className="w-3 h-3" aria-hidden="true" />
                        </button>
                        {activeTooltip === `${card.id}-warn` && (
                          <div
                            role="tooltip"
                            className="absolute z-50 bottom-full left-0 mb-1.5 w-56 p-2.5 bg-[#133326] text-white text-xs rounded-xl shadow-xl border border-amber-400/40 leading-relaxed pointer-events-none"
                          >
                            <div className="text-2xs font-bold text-amber-300 mb-0.5">
                              Data Parsial
                            </div>
                            <div className="text-emerald-50/95 font-normal text-3xs">
                              Sebagian kanal belum terverifikasi pada periode ini. Angka hanya menjumlahkan kanal dengan data valid.
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="relative inline-block shrink-0">
                    <button
                      type="button"
                      aria-label={`Informasi untuk ${card.label}`}
                      onClick={() =>
                        setActiveTooltip(activeTooltip === card.id ? null : card.id)
                      }
                      onMouseEnter={() => setActiveTooltip(card.id)}
                      onMouseLeave={() => setActiveTooltip(null)}
                      className="p-0.5 rounded text-slate-400 hover:text-[#133326] hover:bg-[#EAF2E8] focus-visible:ring-2 focus-visible:ring-[#133326] transition-colors"
                    >
                      <HelpCircle className="w-3 h-3" aria-hidden="true" />
                    </button>

                    {activeTooltip === card.id && (
                      <div
                        role="tooltip"
                        className="absolute z-50 top-full right-0 mt-1.5 w-60 p-3 bg-[#133326] text-white text-xs rounded-xl shadow-xl border border-[#2C5E4A] leading-relaxed pointer-events-none"
                      >
                        <div className="text-2xs font-bold text-white mb-1">
                          {card.label}
                        </div>
                        <div className="text-emerald-50/95 font-normal text-3xs mb-1.5">
                          {card.tooltip}
                        </div>
                        {card.subtitle && (
                          <div className="pt-1.5 border-t border-[#1E4A38] text-3xs text-emerald-200/80 font-mono">
                            {card.subtitle}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-1.5 my-1">
                  <div
                    className="text-sm sm:text-base xl:text-[15px] 2xl:text-base font-bold text-[#133326] tracking-tight font-sans tabular-nums select-all truncate"
                    title={`${card.label}: ${card.value}`}
                  >
                    {card.value}
                  </div>

                  {card.achievementText && (
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-3xs font-semibold border shrink-0 whitespace-nowrap tabular-nums ${
                        card.achievementStatus === 'success'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : card.achievementStatus === 'warning'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-[#F4F8F3] text-[#133326] border-[#DCE8DA]'
                      }`}
                      title={card.achievementTooltip || card.achievementText}
                    >
                      {card.achievementText}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-1.5 mt-1 border-t border-[#ECF2EB] flex items-center justify-between text-3xs font-mono text-slate-500">
                <div className="flex items-center gap-1 min-w-0 text-slate-500">
                  <Target className="w-2.5 h-2.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="font-sans truncate">
                    {card.targetLabel ? card.targetLabel.replace('Target ', 'Tgt ') : 'Target'}:
                  </span>
                </div>
                <span className="font-semibold text-[#133326] tabular-nums truncate ml-1 shrink-0">
                  {card.targetValue ? card.targetValue : '-'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {hasTargetData ? (
        <div className="bg-white rounded-xl border border-[#E2EBE0] p-3.5 sm:p-4 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[#ECF2EB] pb-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#EAF2E8] text-[#133326] flex items-center justify-center flex-shrink-0">
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-bold text-[#133326]">
                  Pencapaian Target vs Realisasi
                </h2>
                <p className="text-3xs text-slate-500">
                  Target operasional iklan berbayar sesuai filter periode yang dipilih
                </p>
              </div>
            </div>

            {metrics.targetBlendedRoas !== null && (
              <div className="flex items-center gap-2 bg-[#F6F9F5] px-3 py-1.5 rounded-lg border border-[#E2EBE0] self-start sm:self-auto text-2xs">
                <span className="text-slate-600 font-medium">Target ROAS:</span>
                <span className="font-mono font-bold text-[#133326] tabular-nums">
                  {formatRoas(metrics.targetBlendedRoas)}
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-600 font-medium">Realisasi:</span>
                <span className="font-mono font-bold text-emerald-700 tabular-nums">
                  {formatRoas(metrics.blendedRoas)}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-[#F8FAF7] rounded-xl p-3 border border-[#E2EBE0]">
              <div className="flex items-center justify-between text-2xs mb-2">
                <span className="font-semibold text-[#133326] flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-md bg-[#EAF2E8] text-[#133326] flex items-center justify-center">
                    <TrendingUp className="w-3 h-3" aria-hidden="true" />
                  </span>
                  GMV Ads
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-3xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono tabular-nums">
                  {metrics.revenueAchievementPct !== null
                    ? formatRatioPercent(metrics.revenueAchievementPct)
                    : '-'}
                </span>
              </div>
              <div className="w-full bg-[#DCE8DA] rounded-full h-2 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-300 bg-[#133326]"
                  style={{
                    width: `${Math.min(metrics.revenueAchievementPct || 0, 100)}%`,
                  }}
                />
              </div>
              <div className="flex justify-between items-center text-3xs text-slate-600 mt-2 font-mono tabular-nums">
                <span className="font-semibold text-[#133326]">
                  Realisasi: {formatCurrencyIDR(metrics.totalRevenue)}
                </span>
                <span className="text-slate-500">
                  Target: {formatCurrencyIDR(metrics.totalTargetRevenue)}
                </span>
              </div>
            </div>

            <div className="bg-[#F8FAF7] rounded-xl p-3 border border-[#E2EBE0]">
              <div className="flex items-center justify-between text-2xs mb-2">
                <span className="font-semibold text-[#133326] flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-md bg-[#EAF2E8] text-[#133326] flex items-center justify-center">
                    <Wallet className="w-3 h-3" aria-hidden="true" />
                  </span>
                  Spend Budget
                </span>
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-3xs font-semibold border font-mono tabular-nums ${
                    (metrics.spendAchievementPct || 0) > 105
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {metrics.spendAchievementPct !== null
                    ? formatRatioPercent(metrics.spendAchievementPct)
                    : '-'}
                </span>
              </div>
              <div className="w-full bg-[#DCE8DA] rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    (metrics.spendAchievementPct || 0) > 105
                      ? 'bg-amber-600'
                      : 'bg-[#133326]'
                  }`}
                  style={{
                    width: `${Math.min(metrics.spendAchievementPct || 0, 100)}%`,
                  }}
                />
              </div>
              <div className="flex justify-between items-center text-3xs text-slate-600 mt-2 font-mono tabular-nums">
                <span className="font-semibold text-[#133326]">
                  Realisasi: {formatCurrencyIDR(metrics.totalSpend)}
                </span>
                <span className="text-slate-500">
                  Target: {formatCurrencyIDR(metrics.totalTargetSpend)}
                </span>
              </div>
            </div>

            <div className="bg-[#F8FAF7] rounded-xl p-3 border border-[#E2EBE0]">
              <div className="flex items-center justify-between text-2xs mb-2">
                <span className="font-semibold text-[#133326] flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-md bg-[#EAF2E8] text-[#133326] flex items-center justify-center">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  </span>
                  Paid Orders
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-3xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono tabular-nums">
                  {metrics.ordersAchievementPct !== null
                    ? formatRatioPercent(metrics.ordersAchievementPct)
                    : '-'}
                </span>
              </div>
              <div className="w-full bg-[#DCE8DA] rounded-full h-2 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-300 bg-[#133326]"
                  style={{
                    width: `${Math.min(metrics.ordersAchievementPct || 0, 100)}%`,
                  }}
                />
              </div>
              <div className="flex justify-between items-center text-3xs text-slate-600 mt-2 font-mono tabular-nums">
                <span className="font-semibold text-[#133326]">
                  Realisasi: {formatNumber(metrics.totalOrders)} order
                </span>
                <span className="text-slate-500">
                  Target: {formatNumber(metrics.totalTargetOrders)} order
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#E2EBE0] px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2.5 shadow-2xs">
          <div className="w-6 h-6 rounded-lg bg-[#EAF2E8] text-[#133326] flex items-center justify-center shrink-0">
            <Target className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <span className="text-2xs">
            <strong className="text-[#133326]">Catatan Target:</strong> Kolom target belum diisi untuk rentang ini. Target aktif tercatat mulai <strong>November 2026</strong>.
          </span>
        </div>
      )}
    </section>
  );
};
