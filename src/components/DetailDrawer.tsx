import React, { useEffect, useRef } from 'react';
import { AdsDailyRecord } from '../types/ads';
import {
  formatCurrencyIDR,
  formatNumber,
  formatRoas,
  formatDateWIB,
} from '../utils/formatters';
import { STATUS_CONFIG } from '../utils/statusConfig';
import {
  X,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Clock,
  User,
  Layers,
  FileText,
} from 'lucide-react';

interface DetailDrawerProps {
  record: AdsDailyRecord | null;
  onClose: () => void;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  record,
  onClose,
}) => {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (record) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
      setTimeout(() => closeButtonRef.current?.focus(), 50);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [record, onClose]);

  if (!record) return null;

  const statusMeta = STATUS_CONFIG[record.status] || STATUS_CONFIG.unknown;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      className="fixed inset-0 z-50 overflow-hidden"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#133326]/40 backdrop-blur-xs transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl border-l border-[#E2EBE0] flex flex-col justify-between overflow-y-auto">
          <div className="p-6 border-b border-[#E2EBE0] bg-[#F8FAF7]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-emerald-800">
                  {record.channel}
                </span>
                <h2
                  id="drawer-title"
                  className="text-lg font-bold text-[#133326] mt-0.5"
                >
                  {record.adType}
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Tutup panel rincian"
                className="p-1.5 text-slate-500 hover:text-[#133326] hover:bg-[#EAF2E8] rounded-lg transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${statusMeta.badgeBg} ${statusMeta.badgeText} ${statusMeta.badgeBorder}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor}`}
                />
                {statusMeta.label}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                ID: {record.id}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-6 flex-1 text-sm text-slate-700">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-bold text-[#133326]">
                  Perbandingan Realisasi & Target Metrik
                </h3>
                <span className="text-2xs text-slate-500 font-mono">
                  Sumber: Database Ads
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-[#F8FAF7] p-3.5 rounded-xl border border-[#E2EBE0]">
                <div className="bg-white p-3.5 rounded-xl border border-[#E2EBE0] flex flex-col justify-between">
                  <div className="flex items-center justify-between text-2xs font-semibold text-slate-600">
                    <span>Spend Iklan</span>
                    {record.actualSpend !== null &&
                      record.targetSpend !== null &&
                      record.targetSpend > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border ${
                            record.actualSpend / record.targetSpend > 1.05
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {(
                            (record.actualSpend / record.targetSpend) *
                            100
                          ).toFixed(0)}
                          % budget
                        </span>
                      )}
                  </div>
                  <div className="text-base font-bold text-[#133326] font-mono tabular-nums mt-1">
                    {formatCurrencyIDR(record.actualSpend)}
                  </div>
                  <div className="text-2xs text-slate-500 font-mono mt-1.5 pt-1.5 border-t border-[#ECF2EB] flex items-center justify-between tabular-nums">
                    <span className="text-slate-500">Target:</span>
                    <span className="font-semibold text-[#133326]">
                      {record.targetSpend !== null
                        ? formatCurrencyIDR(record.targetSpend)
                        : '-'}
                    </span>
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-[#E2EBE0] flex flex-col justify-between">
                  <div className="flex items-center justify-between text-2xs font-semibold text-slate-600">
                    <span>GMV Ads</span>
                    {record.actualRevenue !== null &&
                      record.targetRevenue !== null &&
                      record.targetRevenue > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border ${
                            record.actualRevenue / record.targetRevenue >= 1
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-[#F4F8F3] text-[#133326] border-[#DCE8DA]'
                          }`}
                        >
                          {(
                            (record.actualRevenue / record.targetRevenue) *
                            100
                          ).toFixed(0)}
                          % tercapai
                        </span>
                      )}
                  </div>
                  <div className="text-base font-bold text-[#133326] font-mono tabular-nums mt-1">
                    {formatCurrencyIDR(record.actualRevenue)}
                  </div>
                  <div className="text-2xs text-slate-500 font-mono mt-1.5 pt-1.5 border-t border-[#ECF2EB] flex items-center justify-between tabular-nums">
                    <span className="text-slate-500">Target:</span>
                    <span className="font-semibold text-[#133326]">
                      {record.targetRevenue !== null
                        ? formatCurrencyIDR(record.targetRevenue)
                        : '-'}
                    </span>
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-[#E2EBE0] flex flex-col justify-between">
                  <div className="flex items-center justify-between text-2xs font-semibold text-slate-600">
                    <span>Paid Order</span>
                    {record.actualOrders !== null &&
                      record.targetOrders !== null &&
                      record.targetOrders > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border ${
                            record.actualOrders / record.targetOrders >= 1
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-[#F4F8F3] text-[#133326] border-[#DCE8DA]'
                          }`}
                        >
                          {(
                            (record.actualOrders / record.targetOrders) *
                            100
                          ).toFixed(0)}
                          %
                        </span>
                      )}
                  </div>
                  <div className="text-base font-bold text-[#133326] font-mono tabular-nums mt-1">
                    {formatNumber(record.actualOrders)}
                  </div>
                  <div className="text-2xs text-slate-500 font-mono mt-1.5 pt-1.5 border-t border-[#ECF2EB] flex items-center justify-between tabular-nums">
                    <span className="text-slate-500">Target:</span>
                    <span className="font-semibold text-[#133326]">
                      {record.targetOrders !== null
                        ? `${formatNumber(record.targetOrders)} order`
                        : '-'}
                    </span>
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-[#E2EBE0] flex flex-col justify-between">
                  <div className="flex items-center justify-between text-2xs font-semibold text-slate-600">
                    <span>Blended ROAS</span>
                    {record.sourceRoas !== null &&
                      record.targetRevenue !== null &&
                      record.targetSpend !== null &&
                      record.targetSpend > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-3xs font-semibold border ${
                            record.sourceRoas >=
                            record.targetRevenue / record.targetSpend
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-[#F4F8F3] text-[#133326] border-[#DCE8DA]'
                          }`}
                        >
                          {record.sourceRoas >=
                          record.targetRevenue / record.targetSpend
                            ? 'Tercapai'
                            : 'Di bawah'}
                        </span>
                      )}
                  </div>
                  <div className="text-base font-bold text-emerald-700 font-mono tabular-nums mt-1">
                    {formatRoas(record.sourceRoas)}
                  </div>
                  <div className="text-2xs text-slate-500 font-mono mt-1.5 pt-1.5 border-t border-[#ECF2EB] flex items-center justify-between tabular-nums">
                    <span className="text-slate-500">Target:</span>
                    <span className="font-semibold text-[#133326]">
                      {record.targetRevenue !== null &&
                      record.targetSpend !== null &&
                      record.targetSpend > 0
                        ? formatRoas(record.targetRevenue / record.targetSpend)
                        : '-'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold text-[#133326]">
                Informasi Penarikan & Periode
              </h3>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#133326] mt-0.5 flex-shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-slate-500">Waktu Tarik Data</div>
                  <div className="font-semibold text-[#133326] tabular-nums">
                    {formatDateWIB(record.pulledAt)}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Layers className="w-4 h-4 text-[#133326] mt-0.5 flex-shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-slate-500">
                    Periode Observasi & Cutoff
                  </div>
                  <div className="font-semibold text-[#133326] tabular-nums">
                    {record.periodStart || '-'} s/d {record.periodEnd || '-'}
                  </div>
                  {record.cutoff && (
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Cutoff: {record.cutoff}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-[#133326] mt-0.5 flex-shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-slate-500">
                    PIC Penanggung Jawab
                  </div>
                  <div className="font-semibold text-[#133326]">
                    {record.pic || 'Belum ditugaskan'}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#133326] mb-1.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sumber Metrik</span>
              </h3>
              <div className="p-3.5 bg-[#F8FAF7] rounded-xl border border-[#E2EBE0] text-xs text-[#133326] leading-relaxed font-mono">
                {record.metricSource || 'Sumber belum tercatat'}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#133326] mb-1.5 flex items-center gap-1.5">
                {record.status === 'verified' ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                )}
                <span>Kendala / Catatan Operasional</span>
              </h3>
              <div className="p-3.5 bg-[#F4F8F3] rounded-xl border border-[#DCE8DA] text-xs text-[#133326] leading-relaxed">
                {record.issueNotes || 'Tidak ada catatan atau kendala tercatat.'}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <h3 className="text-xs font-bold text-[#133326]">
                  Bukti & Log Internal
                </h3>
                <span className="text-2xs bg-[#F4F8F3] text-[#133326] border border-[#DCE8DA] px-2 py-0.5 rounded-md font-mono font-semibold">
                  ScentPlus Internal
                </span>
              </div>

              {record.evidenceUrl ? (
                <div className="p-3.5 bg-[#F8FAF7] rounded-xl border border-[#E2EBE0] text-xs break-all">
                  <div className="text-slate-500 mb-1">Bukti Log / Tautan:</div>
                  <div className="font-mono text-[#133326] select-all">
                    {record.evidenceUrl.startsWith('http') ? (
                      <a
                        href={record.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <span>Buka Tautan Bukti</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span>{record.evidenceUrl}</span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-3.5 bg-[#F8FAF7] rounded-xl border border-[#E2EBE0] text-xs text-slate-500">
                  Tidak ada tautan atau bukti log publik yang disertakan.
                </div>
              )}
            </div>
          </div>

          <div className="p-4 border-t border-[#E2EBE0] bg-[#F8FAF7] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#133326] hover:bg-[#1E4A38] rounded-lg transition-colors"
            >
              Tutup Panel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
