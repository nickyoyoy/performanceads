import React, { useMemo } from 'react';
import { AdsDailyRecord } from '../types/ads';
import { STATUS_CONFIG } from '../utils/statusConfig';
import { formatDateWIB, formatPercent } from '../utils/formatters';
import {
  Activity,
  ShieldCheck,
  AlertTriangle,
  Clock,
  User,
  ChevronRight,
} from 'lucide-react';

interface DataHealthSectionProps {
  records: AdsDailyRecord[];
  onSelectRecord: (record: AdsDailyRecord) => void;
}

export const DataHealthSection: React.FC<DataHealthSectionProps> = ({
  records,
  onSelectRecord,
}) => {
  const sortedRecords = useMemo(() => {
    return [...records].sort((a, b) => {
      const dateCmp = (b.reportDate || '').localeCompare(a.reportDate || '');
      if (dateCmp !== 0) return dateCmp;

      const pullA = a.pulledAt ? Date.parse(a.pulledAt) : 0;
      const pullB = b.pulledAt ? Date.parse(b.pulledAt) : 0;
      const safePullA = Number.isNaN(pullA) ? 0 : pullA;
      const safePullB = Number.isNaN(pullB) ? 0 : pullB;
      if (safePullB !== safePullA) return safePullB - safePullA;

      return (a.channel || '').localeCompare(b.channel || '');
    });
  }, [records]);

  const totalSources = sortedRecords.length;
  const verifiedSources = sortedRecords.filter((r) => r.status === 'verified').length;
  const issueSources = sortedRecords.filter(
    (r) =>
      r.status === 'authentication_required' ||
      r.status === 'unavailable' ||
      r.status === 'api_error'
  ).length;
  const coveragePercent = totalSources > 0 ? verifiedSources / totalSources : 0;

  const verifiedRecords = sortedRecords.filter(
    (r) => r.status === 'verified' && r.pulledAt
  );
  const lastSuccessfulPull =
    verifiedRecords.length > 0 ? verifiedRecords[0].pulledAt : null;

  return (
    <section
      id="data-health"
      aria-label="Kesehatan Data dan Integrasi Sistem"
      className="bg-white rounded-2xl border border-[#E2EBE0] p-5 sm:p-6 shadow-card mb-6 scroll-mt-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EAF2E8] text-[#133326] flex items-center justify-center">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#133326] tracking-tight">
              Data Health & Status Integrasi Operasional
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Diagnostik ketersediaan data, kegagalan otentikasi API, dan eskalasi PIC penanggung jawab penarikan
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs bg-[#F8FAF7] border border-[#E2EBE0] px-3 py-1.5 rounded-lg text-slate-600 self-start sm:self-auto">
          <Clock className="w-3.5 h-3.5 text-[#133326]" aria-hidden="true" />
          <span>Penarikan Terakhir: </span>
          <strong className="text-[#133326] font-mono tabular-nums">
            {formatDateWIB(lastSuccessfulPull)}
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <div className="bg-[#F8FAF7] border border-[#E2EBE0] rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-600">
            Total Sumber Diharapkan
          </div>
          <div className="text-2xl font-bold text-[#133326] mt-1 font-mono tabular-nums">
            {totalSources}
          </div>
        </div>

        <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-emerald-900 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            <span>Terverifikasi (Aktif)</span>
          </div>
          <div className="text-2xl font-bold text-[#133326] mt-1 font-mono tabular-nums">
            {verifiedSources}
          </div>
        </div>

        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
          <div className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
            <span>Perlu Penanganan</span>
          </div>
          <div className="text-2xl font-bold text-amber-800 mt-1 font-mono tabular-nums">
            {issueSources}
          </div>
        </div>

        <div className="bg-[#F4F8F3] border border-[#DCE8DA] rounded-xl p-4">
          <div className="text-xs font-semibold text-[#133326]">
            Data Coverage
          </div>
          <div className="text-2xl font-bold text-[#133326] mt-1 font-mono tabular-nums">
            {formatPercent(coveragePercent)}
          </div>
        </div>
      </div>

      <div className="divide-y divide-[#ECF2EB] border border-[#E2EBE0] rounded-xl overflow-hidden">
        {sortedRecords.map((record) => {
          const statusMeta =
            STATUS_CONFIG[record.status] || STATUS_CONFIG.unknown;
          const isHealthy = record.status === 'verified';

          let shortIssue = 'Tidak ada kendala, penarikan API berjalan normal.';
          if (record.status === 'verified') {
            if (record.metricSource) {
              shortIssue = `Data API terverifikasi normal (${record.metricSource}).`;
            } else if (record.channel.toLowerCase().includes('shopee')) {
              shortIssue = 'Data API terverifikasi normal (Shopee Open API v2).';
            } else if (record.channel.toLowerCase().includes('tiktok')) {
              shortIssue = 'Data API terverifikasi normal (TikTok Shop Ads).';
            } else if (record.channel.toLowerCase().includes('meta')) {
              shortIssue = 'Data API terverifikasi normal (Meta Marketing API).';
            } else {
              shortIssue = `Data API terverifikasi normal (${record.channel}).`;
            }
          } else if (record.channel.toLowerCase().includes('meta')) {
            shortIssue =
              'Sesi Ads Manager tidak tersedia (login wall Facebook / butuh relogin PIC Azhar).';
          } else if (record.channel.toLowerCase().includes('tiktok')) {
            shortIssue = 'Login Seller Center membutuhkan OTP SMS.';
          } else if (record.issueNotes) {
            shortIssue = record.issueNotes;
          }

          return (
            <div
              key={record.id}
              className="p-4 hover:bg-[#F8FAF7] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
            >
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-bold text-sm text-[#133326]">
                    {record.channel} &bull; {record.adType}
                  </span>
                  <span className="text-2xs font-mono text-slate-500 tabular-nums">
                    ({record.reportDate})
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${statusMeta.badgeBg} ${statusMeta.badgeText} ${statusMeta.badgeBorder}`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor}`}
                    />
                    {statusMeta.label}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-slate-600">
                  <div className="flex items-center gap-1 font-mono tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span>Penarikan: {formatDateWIB(record.pulledAt)}</span>
                  </div>

                  <div className="flex items-center gap-1 truncate max-w-sm">
                    <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" aria-hidden="true" />
                    <span className="truncate">PIC: {record.pic || '-'}</span>
                  </div>
                </div>

                <div className="mt-2 text-xs">
                  <span className="font-semibold text-[#133326]">
                    Status Operasional:{' '}
                  </span>
                  <span
                    className={
                      isHealthy
                        ? 'text-emerald-700 font-medium'
                        : 'text-amber-800'
                    }
                  >
                    {shortIssue}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectRecord(record)}
                className="self-start sm:self-center inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#133326] bg-white hover:bg-[#EAF2E8] border border-[#DCE8DA] hover:border-[#B5CEB2] rounded-lg shadow-2xs transition-colors shrink-0"
              >
                <span>Periksa Log</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
