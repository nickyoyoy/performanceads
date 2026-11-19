import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { SupabaseAdsDataSource } from './services/SupabaseAdsDataSource';
import { SupabaseCampaignDataSource } from './services/SupabaseCampaignDataSource';
import { AdsDailyRecord, AdsFilters, DatePreset, CampaignFetchResult } from './types/ads';
import { AdsFetchResult } from './services/AdsDataSource';
import { calculateKpiMetrics } from './utils/kpiCalculations';
import { Header } from './components/Header';
import { FallbackIndicator } from './components/FallbackIndicator';
import { DataQualityBanner } from './components/DataQualityBanner';
import { AttributionNotice } from './components/AttributionNotice';
import { KpiSummary } from './components/KpiSummary';
import { PerformanceTrend, TrendHighlightsStrip } from './components/PerformanceTrend';
import { ChannelShareDonut } from './components/ChannelShareDonut';
import { ChannelTable } from './components/ChannelTable';
import { DetailDrawer } from './components/DetailDrawer';
import { DataHealthSection } from './components/DataHealthSection';
import { AnalyticSection } from './components/AnalyticSection';
import { LoadingView, ErrorView, EmptyFilterView } from './components/StateViews';
import { formatDateWIB } from './utils/formatters';
import { AlertTriangle } from 'lucide-react';

export type MainTab = 'overview' | 'analytics' | 'analytic' | 'health';

const adsDataSource = new SupabaseAdsDataSource();
const campaignDataSource = new SupabaseCampaignDataSource();

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MainTab>('overview');

  const [filters, setFilters] = useState<AdsFilters>(() => {
    const params = new URLSearchParams(window.location.search);
    const preset = (params.get('preset') as DatePreset) || '30d';
    return {
      datePreset: preset,
      startDate: params.get('startDate') || undefined,
      endDate: params.get('endDate') || undefined,
      channel: params.get('channel') || 'all',
      status: params.get('status') || 'all',
    };
  });

  const [fetchResult, setFetchResult] = useState<AdsFetchResult | null>(null);
  const [campaignResult, setCampaignResult] = useState<CampaignFetchResult | null>(null);
  const [campaignLoading, setCampaignLoading] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<AdsDailyRecord | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.datePreset && filters.datePreset !== '30d') {
      params.set('preset', filters.datePreset);
    }
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    if (filters.channel && filters.channel !== 'all')
      params.set('channel', filters.channel);
    if (filters.status && filters.status !== 'all')
      params.set('status', filters.status);

    const newUrl = `${window.location.pathname}${
      params.toString() ? `?${params.toString()}` : ''
    }`;
    window.history.replaceState(null, '', newUrl);
  }, [filters]);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setCampaignLoading(true);
      setError(null);

      try {
        const result = await adsDataSource.getDailyPerformance(filters);
        setFetchResult(result);

        // Compute active date bounds from filtered ads records so campaign_daily stays in sync
        const activeDates = result.records
          .map((r) => r.reportDate)
          .filter(Boolean)
          .sort();
        const dateBounds =
          filters.datePreset === 'all'
            ? undefined
            : activeDates.length > 0
            ? {
                startDate: activeDates[0],
                endDate: activeDates[activeDates.length - 1],
              }
            : {
                startDate: filters.startDate,
                endDate: filters.endDate,
              };

        const campRes = await campaignDataSource.getCampaignDaily(
          filters,
          dateBounds
        );
        setCampaignResult(campRes);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat memuat data.';
        setError(msg);
      } finally {
        setIsLoading(false);
        setCampaignLoading(false);
        setIsRefreshing(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const availableChannels = useMemo(() => {
    if (!fetchResult) return ['Shopee', 'TikTok Shop', 'Meta'];
    const set = new Set<string>();
    fetchResult.allRecords.forEach((r) => {
      if (r.channel) set.add(r.channel);
    });
    return Array.from(set);
  }, [fetchResult]);

  const kpiMetrics = useMemo(() => {
    return calculateKpiMetrics(fetchResult?.records || []);
  }, [fetchResult]);

  const issueSourcesCount = useMemo(() => {
    if (!fetchResult) return 0;
    return fetchResult.records.filter(
      (r) =>
        r.status === 'authentication_required' ||
        r.status === 'unavailable' ||
        r.status === 'api_error'
    ).length;
  }, [fetchResult]);

  const activeDateRangeText = useMemo(() => {
    if (!fetchResult || fetchResult.records.length === 0) return 'Tidak ada data';
    const dates = fetchResult.records
      .map((r) => r.reportDate)
      .filter(Boolean)
      .sort();
    if (dates.length === 0) return '-';
    const minD = dates[0];
    const maxD = dates[dates.length - 1];
    if (minD === maxD) return formatDateWIB(minD);
    return `${formatDateWIB(minD)} s/d ${formatDateWIB(maxD)}`;
  }, [fetchResult]);

  const handleResetFilters = () => {
    setFilters({
      datePreset: '30d',
      startDate: undefined,
      endDate: undefined,
      channel: 'all',
      status: 'all',
    });
  };

  const handleNavigateToHealth = () => {
    setActiveTab('health');
    setTimeout(() => {
      const el = document.getElementById('data-health');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  return (
    <div className="min-h-screen bg-[#ECF2EB] text-[#133326] flex flex-col">
      <Header
        filters={filters}
        onFilterChange={setFilters}
        onResetFilters={handleResetFilters}
        lastFetchedAt={fetchResult?.fetchedAt || null}
        isRefreshing={isRefreshing}
        onRefresh={() => loadData(true)}
        availableChannels={availableChannels}
        availableDates={fetchResult?.availableDates || []}
        activeDateRangeText={activeDateRangeText}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        issueSourcesCount={issueSourcesCount}
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-6 xl:px-7 2xl:px-8 py-4 sm:py-5">
        {isLoading && !fetchResult && <LoadingView />}

        {error && !fetchResult && (
          <ErrorView message={error} onRetry={() => loadData(false)} />
        )}

        {fetchResult && (
          <>
            <FallbackIndicator
              isFallback={fetchResult.isFallback}
              sourceUrl={fetchResult.sourceUrl}
            />

            {fetchResult.records.length === 0 ? (
              <EmptyFilterView onReset={handleResetFilters} />
            ) : (
              <>
                {activeTab === 'overview' && (
                  <div className="space-y-4">
                    <DataQualityBanner
                      validCount={kpiMetrics.validRecordsCount}
                      totalCount={kpiMetrics.totalExpectedRecordsCount}
                      onScrollToHealth={handleNavigateToHealth}
                    />

                    <AttributionNotice />

                    <KpiSummary
                      metrics={kpiMetrics}
                      periodLabel={`Periode Aktif: ${activeDateRangeText}`}
                    />

                    <TrendHighlightsStrip records={fetchResult.records} />

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch mb-4">
                      <div className="xl:col-span-8">
                        <PerformanceTrend
                          records={fetchResult.records}
                          hideHighlights={true}
                        />
                      </div>
                      <div className="xl:col-span-4">
                        <ChannelShareDonut
                          records={fetchResult.records}
                          onSelectChannel={setSelectedRecord}
                        />
                      </div>
                    </div>

                    <ChannelTable
                      records={fetchResult.records}
                      onSelectRecord={setSelectedRecord}
                    />
                  </div>
                )}

                {activeTab === 'analytics' && (
                  <div className="space-y-4">
                    <div className="bg-white border border-[#E2EBE0] rounded-xl p-3 sm:p-3.5 text-xs text-slate-600 shadow-2xs">
                      <strong className="text-[#133326]">Analisis Mendalam:</strong> Telaah dinamika pergerakan belanja iklan, pendapatan GMV, serta fluktuasi ROAS harian lintas kanal. Anda dapat beralih antara grafik terpadu dan memeriksa tabel rincian harian hingga per tanggal.
                    </div>

                    <TrendHighlightsStrip records={fetchResult.records} />

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch mb-4">
                      <div className="xl:col-span-8">
                        <PerformanceTrend
                          records={fetchResult.records}
                          hideHighlights={true}
                        />
                      </div>
                      <div className="xl:col-span-4">
                        <ChannelShareDonut
                          records={fetchResult.records}
                          onSelectChannel={setSelectedRecord}
                        />
                      </div>
                    </div>

                    <ChannelTable
                      records={fetchResult.records}
                      onSelectRecord={setSelectedRecord}
                    />
                  </div>
                )}

                {activeTab === 'analytic' && (
                  <AnalyticSection
                    records={fetchResult.records}
                    activeDateRangeText={activeDateRangeText}
                    campaignResult={campaignResult}
                    campaignLoading={campaignLoading}
                  />
                )}

                {activeTab === 'health' && (
                  <div className="space-y-4">
                    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 sm:p-3.5 text-xs text-amber-950 flex items-center gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Pusat Pemantauan Operasional (PIC & Data Integrator):</strong> Halaman ini memuat status otentikasi API resmi, sesi login Seller Center (kebutuhan OTP), serta kendala Ads Manager Meta CPAS untuk ditindaklanjuti PIC terkait.
                      </span>
                    </div>

                    <DataHealthSection
                      records={fetchResult.records}
                      onSelectRecord={setSelectedRecord}
                    />
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      <DetailDrawer
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />

      <footer className="border-t border-[#E2EBE0] bg-white/80 px-6 py-4 mt-auto text-xs text-slate-600">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#133326]">
              Copyright &copy; 2026 ScentPlus
            </span>
            <span className="text-slate-300">&bull;</span>
            <span>Performance Marketing Suite</span>
          </div>
          <div className="flex items-center gap-4 text-2xs text-slate-600">
            <span>Supabase PostgreSQL Live</span>
            <span>&bull;</span>
            <span>Broad Attribution 7-Day</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
