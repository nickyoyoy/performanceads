import React from 'react';
import { AdsFilters } from '../types/ads';
import {
  RefreshCw,
  RotateCcw,
  LayoutDashboard,
  TrendingUp,
  BarChart3,
  Activity,
} from 'lucide-react';
import { formatDateWIB } from '../utils/formatters';
import { DateRangePicker } from './DateRangePicker';

export type MainTab = 'overview' | 'analytics' | 'analytic' | 'health';

interface HeaderProps {
  filters: AdsFilters;
  onFilterChange: (filters: AdsFilters) => void;
  onResetFilters: () => void;
  lastFetchedAt: Date | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  availableChannels: string[];
  availableDates: string[];
  activeDateRangeText: string;
  activeTab: MainTab;
  onTabChange: (tab: MainTab) => void;
  issueSourcesCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  filters,
  onFilterChange,
  onResetFilters,
  lastFetchedAt,
  isRefreshing,
  onRefresh,
  availableChannels,
  availableDates,
  activeDateRangeText,
  activeTab,
  onTabChange,
  issueSourcesCount,
}) => {
  const isFilterActive =
    (filters.channel && filters.channel !== 'all') ||
    (filters.status && filters.status !== 'all') ||
    (filters.datePreset && filters.datePreset !== '30d') ||
    Boolean(filters.startDate) ||
    Boolean(filters.endDate);

  const handleChannelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({ ...filters, channel: e.target.value });
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({ ...filters, status: e.target.value });
  };

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-[#E2EBE0] sticky top-0 z-30 shadow-2xs">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECF2EB]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="Logo ScentPlus"
              width={36}
              height={36}
              fetchPriority="high"
              className="w-9 h-9 rounded-2xl object-contain shadow-sm shrink-0"
            />

            <div className="min-w-0">
              <h1 className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-bold tracking-tight text-[#133326] leading-none">
                  SCENTPLUS
                </span>
                <span className="text-3xs font-semibold uppercase tracking-widest text-slate-500 border-l border-slate-300 pl-2 hidden sm:inline">
                  KPI ADS SUITE
                </span>
              </h1>
              <p className="text-2xs text-slate-600 mt-0.5 truncate">
                Dashboard Performa Iklan: Monitoring realisasi, target belanja, & atribusi kanal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 ml-auto">
            {lastFetchedAt && (
              <span className="hidden sm:inline-block text-3xs text-slate-500 font-medium">
                Diperbarui: <span className="font-mono text-slate-700 font-semibold tabular-nums">{formatDateWIB(lastFetchedAt.toISOString())}</span>
              </span>
            )}

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title={
                lastFetchedAt
                  ? `Terakhir diperbarui: ${formatDateWIB(lastFetchedAt.toISOString())}. Klik untuk menyinkronkan data.`
                  : 'Sinkronkan data terbaru'
              }
              aria-label="Sinkronkan data terbaru"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-2xs font-bold text-[#133326] bg-white hover:bg-[#EAF2E8] border border-[#E2EBE0] hover:border-[#C8DBC5] rounded-lg transition-colors active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs whitespace-nowrap shrink-0"
            >
              <RefreshCw
                aria-hidden="true"
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  isRefreshing ? 'animate-spin text-[#133326]' : 'text-slate-500'
                }`}
              />
              <span className="hidden md:inline">
                {isRefreshing ? 'Menyinkronkan...' : 'Sinkron'}
              </span>
            </button>
          </div>
        </div>

        <div className="pt-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <nav
            aria-label="Navigasi Bagian Dashboard"
            className="flex items-center overflow-x-auto sm:overflow-visible no-scrollbar shrink-0"
          >
            <div className="inline-flex items-center gap-0.5 bg-[#EEF3ED] p-1 rounded-lg border border-[#DCE8DA]">
              <button
                type="button"
                onClick={() => onTabChange('overview')}
                className={`group inline-flex items-center gap-1.5 px-2.5 2xl:px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  activeTab === 'overview'
                    ? 'bg-white text-[#133326] shadow-2xs border border-[#DCE8DA]'
                    : 'text-slate-600 hover:text-[#133326] hover:bg-white/60 border border-transparent'
                }`}
              >
                <LayoutDashboard
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                    activeTab === 'overview' ? 'text-[#133326]' : 'text-slate-500 group-hover:text-slate-700'
                  }`}
                />
                <span>Ringkasan Eksekutif</span>
              </button>

              <button
                type="button"
                onClick={() => onTabChange('analytics')}
                className={`group inline-flex items-center gap-1.5 px-2.5 2xl:px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  activeTab === 'analytics'
                    ? 'bg-white text-[#133326] shadow-2xs border border-[#DCE8DA]'
                    : 'text-slate-600 hover:text-[#133326] hover:bg-white/60 border border-transparent'
                }`}
              >
                <TrendingUp
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                    activeTab === 'analytics' ? 'text-[#133326]' : 'text-slate-500 group-hover:text-slate-700'
                  }`}
                />
                <span>Tren & Rincian Kanal</span>
              </button>

              <button
                type="button"
                onClick={() => onTabChange('analytic')}
                className={`group inline-flex items-center gap-1.5 px-2.5 2xl:px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  activeTab === 'analytic'
                    ? 'bg-white text-[#133326] shadow-2xs border border-[#DCE8DA]'
                    : 'text-slate-600 hover:text-[#133326] hover:bg-white/60 border border-transparent'
                }`}
              >
                <BarChart3
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                    activeTab === 'analytic' ? 'text-[#133326]' : 'text-slate-500 group-hover:text-slate-700'
                  }`}
                />
                <span>Analytic</span>
              </button>

              <button
                type="button"
                onClick={() => onTabChange('health')}
                className={`group inline-flex items-center gap-1.5 px-2.5 2xl:px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  activeTab === 'health'
                    ? 'bg-white text-[#133326] shadow-2xs border border-[#DCE8DA]'
                    : 'text-slate-600 hover:text-[#133326] hover:bg-white/60 border border-transparent'
                }`}
              >
                <Activity
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                    activeTab === 'health' ? 'text-[#133326]' : 'text-slate-500 group-hover:text-slate-700'
                  }`}
                />
                <span>Data Health & Integrasi</span>
                {issueSourcesCount > 0 && (
                  <span className="inline-flex items-center px-1.5 py-0.5 text-3xs font-bold rounded-full bg-rose-50 text-rose-700 border border-rose-200 leading-none">
                    {issueSourcesCount}
                  </span>
                )}
              </button>
            </div>
          </nav>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <div className="flex items-center gap-1.5 text-xs shrink-0">
              <span className="text-2xs font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap">
                Periode:
              </span>
              <DateRangePicker
                startDate={filters.startDate}
                endDate={filters.endDate}
                datePreset={filters.datePreset}
                availableDates={availableDates}
                activeDateRangeText={activeDateRangeText}
                onApply={(start, end, preset) => {
                  onFilterChange({
                    ...filters,
                    datePreset: preset,
                    startDate: start,
                    endDate: end,
                  });
                }}
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs shrink-0">
              <label
                htmlFor="filter-channel"
                className="text-2xs font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap"
              >
                Kanal:
              </label>
              <select
                id="filter-channel"
                value={filters.channel || 'all'}
                onChange={handleChannelChange}
                className="bg-white hover:bg-[#F8FAF7] border border-[#DCE8DA] hover:border-[#B5CEB2] text-[#133326] font-semibold text-xs rounded-lg px-3 py-1.5 shadow-2xs focus:ring-2 focus:ring-[#133326]/10 focus:border-[#133326] cursor-pointer transition-colors"
              >
                <option value="all">Semua Kanal</option>
                {availableChannels.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs shrink-0">
              <label
                htmlFor="filter-status"
                className="text-2xs font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap"
              >
                Status:
              </label>
              <select
                id="filter-status"
                value={filters.status || 'all'}
                onChange={handleStatusChange}
                className="bg-white hover:bg-[#F8FAF7] border border-[#DCE8DA] hover:border-[#B5CEB2] text-[#133326] font-semibold text-xs rounded-lg px-3 py-1.5 shadow-2xs focus:ring-2 focus:ring-[#133326]/10 focus:border-[#133326] cursor-pointer transition-colors"
              >
                <option value="all">Semua Status</option>
                <option value="verified">Terverifikasi (Verified)</option>
                <option value="partial">Sebagian (Partial)</option>
                <option value="authentication_required">Autentikasi Diperlukan</option>
                <option value="unavailable">Tidak Tersedia</option>
              </select>
            </div>

            {isFilterActive && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-2xs"
              >
                <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
