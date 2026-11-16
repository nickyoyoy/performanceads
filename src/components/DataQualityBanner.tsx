import React from 'react';
import { Info, ArrowDown, ShieldAlert } from 'lucide-react';

interface DataQualityBannerProps {
  validCount: number;
  totalCount: number;
  onScrollToHealth: () => void;
}

export const DataQualityBanner: React.FC<DataQualityBannerProps> = ({
  validCount,
  totalCount,
  onScrollToHealth,
}) => {
  if (totalCount === 0 || validCount === totalCount) {
    return null;
  }

  return (
    <section
      aria-label="Status Kualitas Data"
      className="bg-[#F4F8F3] border border-[#C8DAC4] rounded-xl p-3 sm:p-3.5 shadow-2xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-[#133326] rounded-lg text-white flex-shrink-0 mt-0.5 sm:mt-0">
            <Info className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[#133326]">
                Data Belum Lengkap
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-2xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-md tabular-nums">
                <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                {validCount} dari {totalCount} sumber tersedia
              </span>
            </div>
            <p className="text-xs text-[#1E4A38] mt-1 leading-relaxed">
              Metrik total dan ROAS hanya menghitung kanal dengan data valid terverifikasi. Kanal yang gagal otentikasi tidak dihitung sebagai nol.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onScrollToHealth}
          className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1.5 text-xs font-semibold text-[#133326] bg-white hover:bg-[#EAF2E8] border border-[#DCE8DA] rounded-lg transition-colors shadow-2xs shrink-0"
        >
          <span>Lihat Kendala Data</span>
          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
