import React, { useMemo, useState } from 'react';
import { CampaignDailyRecord, CampaignFetchResult } from '../types/ads';
import {
  analyzeCampaignDiagnostics,
  CampaignTier,
} from '../utils/campaignDiagnostics';
import { getSimulationCampaignRecords } from '../services/SupabaseCampaignDataSource';
import {
  formatCurrencyIDR,
  formatNumber,
  formatRoas,
} from '../utils/formatters';
import {
  Target,
  Trophy,
  Flame,
  TrendingUp,
  Search,
  Database,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';

interface CampaignAnalysisSectionProps {
  campaignResult: CampaignFetchResult | null;
  isLoading: boolean;
  activeDateRangeText: string;
}

type SortKey = 'gmv_desc' | 'spend_desc' | 'roas_desc' | 'roas_asc' | 'ctr_desc';

function formatPct(val: number, decimals = 2): string {
  return `${val.toFixed(decimals).replace('.', ',')}%`;
}

export const CampaignAnalysisSection: React.FC<CampaignAnalysisSectionProps> = ({
  campaignResult,
  isLoading,
  activeDateRangeText,
}) => {
  const [showSimulation, setShowSimulation] = useState(false);
  const [tierFilter, setTierFilter] = useState<'all' | CampaignTier>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('gmv_desc');
  const [showAll, setShowAll] = useState(false);

  const liveRecords = campaignResult?.records ?? [];
  const hasLiveRecords = liveRecords.length > 0;
  const isUsingSimulation = !hasLiveRecords && showSimulation;

  const activeRecords: CampaignDailyRecord[] = useMemo(() => {
    if (hasLiveRecords) return liveRecords;
    if (showSimulation) return getSimulationCampaignRecords();
    return [];
  }, [hasLiveRecords, liveRecords, showSimulation]);

  const diagnostics = useMemo(
    () => analyzeCampaignDiagnostics(activeRecords),
    [activeRecords]
  );

  const filteredCampaigns = useMemo(() => {
    let list = diagnostics.campaigns;

    if (tierFilter !== 'all') {
      list = list.filter((c) => c.tier === tierFilter);
    }

    if (platformFilter !== 'all') {
      list = list.filter(
        (c) => c.platform.toLowerCase() === platformFilter.toLowerCase()
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.campaignName.toLowerCase().includes(q) ||
          c.campaignId.toLowerCase().includes(q) ||
          c.platform.toLowerCase().includes(q) ||
          (c.objective && c.objective.toLowerCase().includes(q))
      );
    }

    const sorted = [...list];
    switch (sortBy) {
      case 'gmv_desc':
        sorted.sort((a, b) => b.totalGmv - a.totalGmv);
        break;
      case 'spend_desc':
        sorted.sort((a, b) => b.totalSpend - a.totalSpend);
        break;
      case 'roas_desc':
        sorted.sort((a, b) => b.roas - a.roas);
        break;
      case 'roas_asc':
        sorted.sort((a, b) => a.roas - b.roas);
        break;
      case 'ctr_desc':
        sorted.sort((a, b) => b.ctr - a.ctr);
        break;
    }

    return sorted;
  }, [diagnostics.campaigns, tierFilter, platformFilter, searchQuery, sortBy]);

  const DEFAULT_VISIBLE_LIMIT = 15;
  const displayedCampaigns = showAll
    ? filteredCampaigns
    : filteredCampaigns.slice(0, DEFAULT_VISIBLE_LIMIT);

  const getTierBadgeStyle = (tier: CampaignTier) => {
    switch (tier) {
      case 'winning':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'scaling':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'burning':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <section
      aria-label="Analisa Performa dan Diagnosa Level Campaign"
      className="bg-white rounded-2xl border border-[#E2EBE0] p-4 sm:p-5 shadow-card space-y-4"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#ECF2EB]">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#EAF2E8] text-[#133326] flex items-center justify-center shrink-0 mt-0.5">
            <Target className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[#133326] tracking-tight">
                Analisa & Diagnosa Level Campaign
              </h2>
              {hasLiveRecords ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-3xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <Database className="w-3 h-3" aria-hidden="true" />
                  <span>
                    Supabase Live · {formatNumber(liveRecords.length)} baris
                  </span>
                </span>
              ) : isUsingSimulation ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-3xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  <Eye className="w-3 h-3" aria-hidden="true" />
                  <span>Mode Simulasi Preview</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-3xs font-semibold bg-[#F8FAF7] text-slate-600 border border-[#E2EBE0]">
                  <Database className="w-3 h-3" aria-hidden="true" />
                  <span>
                    {campaignResult?.isConnected
                      ? 'Supabase campaign_daily Terhubung (0 baris)'
                      : 'Menghubungkan campaign_daily...'}
                  </span>
                </span>
              )}
            </div>
            <p className="text-2xs text-slate-500 mt-0.5">
              Deteksi campaign pemenang, peluang scale-up, dan kebocoran budget dari CTR, CPC, dan ROAS ({activeDateRangeText})
            </p>
          </div>
        </div>

        {!hasLiveRecords && !isLoading && (
          <button
            type="button"
            onClick={() => setShowSimulation((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors self-start sm:self-auto shrink-0 ${
              isUsingSimulation
                ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                : 'bg-[#133326] text-white border-[#133326] hover:bg-[#1B4332]'
            }`}
          >
            {isUsingSimulation ? (
              <>
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tutup Simulasi</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lihat Simulasi Preview</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Loading State */}
      {isLoading && !hasLiveRecords && !isUsingSimulation && (
        <div className="py-8 text-center text-xs text-slate-500">
          Memuat data harian dari tabel <code className="font-mono text-[#133326]">campaign_daily</code>...
        </div>
      )}

      {/* Error State */}
      {!isLoading && campaignResult?.errorMessage && !isUsingSimulation && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Gagal memuat tabel campaign_daily</p>
            <p className="text-2xs mt-0.5 text-rose-800">{campaignResult.errorMessage}</p>
          </div>
        </div>
      )}

      {/* Connected Empty State (0 rows in Supabase) */}
      {!isLoading &&
        !campaignResult?.errorMessage &&
        !hasLiveRecords &&
        !isUsingSimulation && (
          <div className="rounded-xl border border-dashed border-[#C8DAC4] bg-[#F8FAF7] p-6 sm:p-7 text-center space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#EAF2E8] text-[#133326] flex items-center justify-center mx-auto">
              <Database className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-bold text-[#133326]">
              Tabel <code className="font-mono">campaign_daily</code> Sudah Terhubung & Siap Menerima Data
            </h3>
            <p className="text-xs text-slate-600 max-w-xl mx-auto leading-relaxed">
              {campaignResult && campaignResult.totalRowCount > 0
                ? `Terdapat ${formatNumber(
                    campaignResult.totalRowCount
                  )} baris di Supabase, namun tidak ada data campaign pada rentang filter saat ini (${activeDateRangeText}). Coba perluas filter periode atau pilih Semua Kanal.`
                : 'Akses baca Supabase telah aktif, namun tabel campaign_daily saat ini masih berisi 0 baris. Begitu data harian campaign masuk (Spend, GMV, ROAS, Impressions, Clicks, CTR, CPC), diagnosa winning & burning campaign akan muncul otomatis di sini.'}
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowSimulation(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-[#133326] border border-[#C8DAC4] hover:bg-[#EAF2E8] transition-colors"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Coba Lihat Simulasi Preview Analisa Campaign</span>
              </button>
            </div>
          </div>
        )}

      {/* Active Analysis Content (Live or Simulation) */}
      {diagnostics.totalCampaigns > 0 && (
        <>
          {isUsingSimulation && (
            <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-2xs text-amber-900 flex items-center justify-between gap-2">
              <span>
                <strong>Mode Simulasi:</strong> Menampilkan contoh data campaign untuk preview fitur. Begitu tabel{' '}
                <code className="font-mono font-semibold">campaign_daily</code> di Supabase terisi, bagian ini otomatis beralih ke data live.
              </span>
            </div>
          )}

          {/* 3 Executive Campaign Spotlight Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Top Winner */}
            <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-2xs font-semibold text-emerald-800">
                  <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Top Winning Campaign</span>
                </span>
                {diagnostics.topWinner && (
                  <span className="px-1.5 py-0.5 rounded text-3xs font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    ROAS {formatRoas(diagnostics.topWinner.roas)}
                  </span>
                )}
              </div>
              {diagnostics.topWinner ? (
                <>
                  <div
                    className="text-xs font-bold text-[#133326] truncate"
                    title={diagnostics.topWinner.campaignName}
                  >
                    {diagnostics.topWinner.campaignName}
                  </div>
                  <div className="flex items-center justify-between text-2xs font-mono tabular-nums text-slate-600">
                    <span>
                      GMV:{' '}
                      <strong className="text-[#133326]">
                        {formatCurrencyIDR(Math.round(diagnostics.topWinner.totalGmv))}
                      </strong>
                    </span>
                    <span>
                      Share {formatPct(diagnostics.topWinner.gmvSharePct, 1)}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-2xs text-slate-500">Belum ada campaign dominan.</p>
              )}
            </div>

            {/* Top Scale-Up Candidate */}
            <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-2xs font-semibold text-sky-800">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Peluang Scale-Up ({diagnostics.scalingCount})</span>
                </span>
                {diagnostics.topScaleCandidate && (
                  <span className="px-1.5 py-0.5 rounded text-3xs font-mono font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                    ROAS {formatRoas(diagnostics.topScaleCandidate.roas)}
                  </span>
                )}
              </div>
              {diagnostics.topScaleCandidate ? (
                <>
                  <div
                    className="text-xs font-bold text-[#133326] truncate"
                    title={diagnostics.topScaleCandidate.campaignName}
                  >
                    {diagnostics.topScaleCandidate.campaignName}
                  </div>
                  <div className="flex items-center justify-between text-2xs font-mono tabular-nums text-slate-600">
                    <span>
                      Spend:{' '}
                      <strong className="text-[#133326]">
                        {formatCurrencyIDR(Math.round(diagnostics.topScaleCandidate.totalSpend))}
                      </strong>
                    </span>
                    <span>
                      Porsi {formatPct(diagnostics.topScaleCandidate.spendSharePct, 1)}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-2xs text-slate-500">
                  Belum ada campaign kecil dengan ROAS di atas rata-rata.
                </p>
              )}
            </div>

            {/* Burning Budget Warning */}
            <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-2xs font-semibold text-rose-800">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Peringatan Boros ({diagnostics.burningCount})</span>
                </span>
                {diagnostics.burningCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded text-3xs font-mono font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                    {formatCurrencyIDR(Math.round(diagnostics.burningSpendTotal))}
                  </span>
                )}
              </div>
              {diagnostics.topBurner ? (
                <>
                  <div
                    className="text-xs font-bold text-[#133326] truncate"
                    title={diagnostics.topBurner.campaignName}
                  >
                    {diagnostics.topBurner.campaignName}
                  </div>
                  <div className="flex items-center justify-between text-2xs font-mono tabular-nums text-slate-600">
                    <span>
                      ROAS:{' '}
                      <strong className="text-rose-700">
                        {formatRoas(diagnostics.topBurner.roas)}
                      </strong>
                    </span>
                    <span>
                      CTR {formatPct(diagnostics.topBurner.ctr)} · CPC{' '}
                      {formatCurrencyIDR(Math.round(diagnostics.topBurner.cpc))}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-2xs text-emerald-700 font-medium">
                  Tidak ada campaign terdeteksi boros pada periode ini.
                </p>
              )}
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-1">
            <div className="inline-flex items-center rounded-lg border border-[#DCE8DA] p-1 bg-[#EEF3ED] gap-1 overflow-x-auto max-w-full">
              {(
                [
                  { id: 'all', label: `Semua (${diagnostics.totalCampaigns})` },
                  { id: 'winning', label: `Winning (${diagnostics.winningCount})` },
                  { id: 'scaling', label: `Scale-Up (${diagnostics.scalingCount})` },
                  { id: 'neutral', label: `Stabil (${diagnostics.neutralCount})` },
                  { id: 'burning', label: `Boros (${diagnostics.burningCount})` },
                ] as Array<{ id: 'all' | CampaignTier; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTierFilter(t.id);
                    setShowAll(false);
                  }}
                  className={`px-2.5 py-1 text-2xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    tierFilter === t.id
                      ? 'bg-white text-[#133326] shadow-2xs border border-[#DCE8DA]'
                      : 'text-slate-600 hover:text-[#133326] border border-transparent'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {diagnostics.availablePlatforms.length > 1 && (
                <select
                  aria-label="Filter platform campaign"
                  value={platformFilter}
                  onChange={(e) => setPlatformFilter(e.target.value)}
                  className="text-xs font-medium text-[#133326] bg-[#F8FAF7] border border-[#DCE8DA] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#133326]"
                >
                  <option value="all">Semua Platform</option>
                  {diagnostics.availablePlatforms.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Urutkan campaign"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="text-xs font-medium text-[#133326] bg-[#F8FAF7] border border-[#DCE8DA] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#133326]"
              >
                <option value="gmv_desc">Urut: GMV Tertinggi</option>
                <option value="spend_desc">Urut: Spend Terbesar</option>
                <option value="roas_desc">Urut: ROAS Tertinggi</option>
                <option value="roas_asc">Urut: ROAS Terendah</option>
                <option value="ctr_desc">Urut: CTR Tertinggi</option>
              </select>

              <div className="relative flex-1 sm:flex-initial min-w-[190px]">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama campaign..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F8FAF7] border border-[#DCE8DA] rounded-lg text-[#133326] placeholder:text-slate-400 focus:outline-none focus:border-[#133326]"
                />
              </div>
            </div>
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E2EBE0]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAF7] border-b border-[#E2EBE0] text-3xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Campaign & Platform</th>
                  <th className="py-2.5 px-3 text-right">Spend</th>
                  <th className="py-2.5 px-3 text-right">GMV Ads</th>
                  <th className="py-2.5 px-3 text-right">ROAS</th>
                  <th className="py-2.5 px-3 text-right">CTR & Klik</th>
                  <th className="py-2.5 px-3 text-right">CPC</th>
                  <th className="py-2.5 px-3">Diagnosa & Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECF2EB] text-xs">
                {filteredCampaigns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      Tidak ada campaign yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  displayedCampaigns.map((c) => (
                    <tr
                      key={c.key}
                      className="hover:bg-[#F8FAF7]/80 transition-colors align-top"
                    >
                      <td className="py-3 px-3 max-w-[270px]">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span className="px-1.5 py-0.5 rounded text-3xs font-semibold bg-[#EAF2E8] text-[#133326]">
                            {c.platform}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-3xs font-semibold border ${getTierBadgeStyle(
                              c.tier
                            )}`}
                          >
                            {c.tierLabel}
                          </span>
                        </div>
                        <div
                          className="font-bold text-[#133326] text-xs break-words"
                          title={c.campaignName}
                        >
                          {c.campaignName}
                        </div>
                        {c.objective && (
                          <div className="text-3xs text-slate-500 mt-0.5">
                            {c.objective} &bull; {c.daysActive} hr aktif
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#133326]">
                          {formatCurrencyIDR(Math.round(c.totalSpend))}
                        </div>
                        <div className="text-3xs text-slate-500">
                          {formatPct(c.spendSharePct, 1)} porsi
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-bold text-[#133326]">
                          {formatCurrencyIDR(Math.round(c.totalGmv))}
                        </div>
                        <div className="text-3xs text-slate-500">
                          {c.totalOrders > 0
                            ? `${formatNumber(c.totalOrders)} order · ${formatPct(c.gmvSharePct, 1)}`
                            : `${formatPct(c.gmvSharePct, 1)} porsi`}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md font-bold ${
                            c.tier === 'burning'
                              ? 'bg-rose-50 text-rose-700'
                              : c.tier === 'winning' || c.tier === 'scaling'
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'text-[#133326]'
                          }`}
                        >
                          {formatRoas(c.roas)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#133326]">
                          {formatPct(c.ctr)}
                        </div>
                        <div className="text-3xs text-slate-500">
                          {formatNumber(c.totalClicks)} klik
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-medium text-[#133326]">
                          {formatCurrencyIDR(Math.round(c.cpc))}
                        </div>
                        <div className="text-3xs text-slate-500">
                          {formatNumber(c.totalImpressions)} impr
                        </div>
                      </td>
                      <td className="py-3 px-3 text-3xs text-slate-600 leading-relaxed min-w-[220px] max-w-[320px]">
                        {c.diagnosis}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-2.5">
            {filteredCampaigns.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 bg-[#F8FAF7] rounded-xl border border-[#E2EBE0]">
                Tidak ada campaign yang cocok dengan filter pencarian.
              </div>
            ) : (
              displayedCampaigns.map((c) => (
                <div
                  key={c.key}
                  className="p-3 rounded-xl bg-[#F8FAF7] border border-[#E2EBE0] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded text-3xs font-semibold bg-[#EAF2E8] text-[#133326]">
                        {c.platform}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-3xs font-semibold border ${getTierBadgeStyle(
                          c.tier
                        )}`}
                      >
                        {c.tierLabel}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#133326]">
                      ROAS {formatRoas(c.roas)}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-[#133326] break-words">
                    {c.campaignName}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-3xs font-mono tabular-nums bg-white p-2 rounded-lg border border-[#ECF2EB]">
                    <div>
                      <span className="text-slate-500 block">GMV Ads</span>
                      <strong className="text-[#133326]">
                        {formatCurrencyIDR(Math.round(c.totalGmv))}
                      </strong>
                      {c.totalOrders > 0 && (
                        <span className="text-slate-500 block">
                          {formatNumber(c.totalOrders)} order
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-slate-500 block">Spend</span>
                      <strong className="text-[#133326]">
                        {formatCurrencyIDR(Math.round(c.totalSpend))}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">CTR / Klik</span>
                      <strong className="text-[#133326]">
                        {formatPct(c.ctr)} ({formatNumber(c.totalClicks)})
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">CPC</span>
                      <strong className="text-[#133326]">
                        {formatCurrencyIDR(Math.round(c.cpc))}
                      </strong>
                    </div>
                  </div>

                  <p className="text-3xs text-slate-600 leading-relaxed">
                    {c.diagnosis}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Expand / Collapse Footer for Large Campaign Lists */}
          {filteredCampaigns.length > DEFAULT_VISIBLE_LIMIT && (
            <div className="pt-1 flex items-center justify-between gap-2 text-2xs text-slate-500">
              <span>
                Menampilkan <strong>{displayedCampaigns.length}</strong> dari{' '}
                <strong>{filteredCampaigns.length}</strong> campaign aktif
              </span>
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg font-semibold text-xs text-[#133326] bg-[#F8FAF7] hover:bg-[#EAF2E8] border border-[#DCE8DA] transition-colors"
              >
                {showAll
                  ? `Ringkas (${DEFAULT_VISIBLE_LIMIT} Teratas)`
                  : `Tampilkan Semua (${filteredCampaigns.length} Campaign)`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
