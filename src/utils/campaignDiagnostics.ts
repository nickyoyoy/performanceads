import { CampaignDailyRecord } from '../types/ads';
import { formatCurrencyIDR, formatRoas } from './formatters';

export type CampaignTier = 'winning' | 'scaling' | 'burning' | 'neutral';
export type CampaignBottleneck =
  | 'none'
  | 'creative_fatigue'
  | 'high_cpc'
  | 'low_conversion';

export interface CampaignDiagnosticItem {
  key: string;
  campaignId: string;
  campaignName: string;
  platform: string;
  objective: string | null;
  daysActive: number;
  totalSpend: number;
  totalGmv: number;
  totalOrders: number;
  roas: number;
  cpo: number;
  aov: number;
  totalImpressions: number;
  totalClicks: number;
  ctr: number; // percentage, e.g. 2.45
  cpc: number; // Rp per click
  spendSharePct: number;
  gmvSharePct: number;
  tier: CampaignTier;
  tierLabel: string;
  bottleneck: CampaignBottleneck;
  diagnosis: string;
}

export interface CampaignPortfolioDiagnostics {
  totalCampaigns: number;
  totalSpend: number;
  totalGmv: number;
  totalOrders: number;
  blendedRoas: number;
  totalImpressions: number;
  totalClicks: number;
  blendedCtr: number;
  blendedCpc: number;
  campaigns: CampaignDiagnosticItem[];
  winningCount: number;
  scalingCount: number;
  neutralCount: number;
  burningCount: number;
  burningSpendTotal: number;
  topWinner: CampaignDiagnosticItem | null;
  topScaleCandidate: CampaignDiagnosticItem | null;
  topBurner: CampaignDiagnosticItem | null;
  availablePlatforms: string[];
}

function formatPct(val: number): string {
  return `${val.toFixed(2).replace('.', ',')}%`;
}

export function analyzeCampaignDiagnostics(
  records: CampaignDailyRecord[]
): CampaignPortfolioDiagnostics {
  if (!records || records.length === 0) {
    return {
      totalCampaigns: 0,
      totalSpend: 0,
      totalGmv: 0,
      totalOrders: 0,
      blendedRoas: 0,
      totalImpressions: 0,
      totalClicks: 0,
      blendedCtr: 0,
      blendedCpc: 0,
      campaigns: [],
      winningCount: 0,
      scalingCount: 0,
      neutralCount: 0,
      burningCount: 0,
      burningSpendTotal: 0,
      topWinner: null,
      topScaleCandidate: null,
      topBurner: null,
      availablePlatforms: [],
    };
  }

  const bucketMap = new Map<
    string,
    {
      campaignId: string;
      campaignName: string;
      platform: string;
      objective: string | null;
      dates: Set<string>;
      spend: number;
      gmv: number;
      orders: number;
      impressions: number;
      clicks: number;
      ctrSum: number;
      ctrCount: number;
      cpcSum: number;
      cpcCount: number;
    }
  >();

  const platformSet = new Set<string>();
  let totalSpend = 0;
  let totalGmv = 0;
  let totalOrders = 0;
  let totalImpressions = 0;
  let totalClicks = 0;

  for (const r of records) {
    const platform = r.platform || 'Unknown';
    platformSet.add(platform);

    const idPart = (r.campaignId || r.campaignName || 'unknown').trim().toLowerCase();
    const key = `${platform.trim().toLowerCase()}::${idPart}`;

    let bucket = bucketMap.get(key);
    if (!bucket) {
      bucket = {
        campaignId: r.campaignId,
        campaignName: r.campaignName,
        platform,
        objective: r.objective,
        dates: new Set<string>(),
        spend: 0,
        gmv: 0,
        orders: 0,
        impressions: 0,
        clicks: 0,
        ctrSum: 0,
        ctrCount: 0,
        cpcSum: 0,
        cpcCount: 0,
      };
      bucketMap.set(key, bucket);
    }

    if (r.reportDate && (r.spend > 0 || r.gmv > 0 || r.orders > 0 || r.clicks > 0)) {
      bucket.dates.add(r.reportDate);
    }
    if (!bucket.objective && r.objective) bucket.objective = r.objective;
    bucket.spend += r.spend;
    bucket.gmv += r.gmv;
    bucket.orders += r.orders ?? 0;
    bucket.impressions += r.impressions;
    bucket.clicks += r.clicks;
    if (r.ctr > 0) {
      bucket.ctrSum += r.ctr;
      bucket.ctrCount += 1;
    }
    if (r.cpc > 0) {
      bucket.cpcSum += r.cpc;
      bucket.cpcCount += 1;
    }

    totalSpend += r.spend;
    totalGmv += r.gmv;
    totalOrders += r.orders ?? 0;
    totalImpressions += r.impressions;
    totalClicks += r.clicks;
  }

  const blendedRoas = totalSpend > 0 ? totalGmv / totalSpend : 0;
  const blendedCtr =
    totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
  const blendedCpc = totalClicks > 0 ? totalSpend / totalClicks : 0;

  const activeEntries = Array.from(bucketMap.entries()).filter(
    ([, b]) => b.spend > 0 || b.gmv > 0 || b.orders > 0
  );

  const isLargePortfolio = activeEntries.length >= 12;

  const campaigns: CampaignDiagnosticItem[] = activeEntries
    .map(([key, b]) => {
      const roas = b.spend > 0 ? b.gmv / b.spend : 0;
      const cpo = b.orders > 0 ? b.spend / b.orders : 0;
      const aov = b.orders > 0 ? b.gmv / b.orders : 0;
      const ctr =
        b.impressions > 0
          ? (b.clicks / b.impressions) * 100
          : b.ctrCount > 0
          ? b.ctrSum / b.ctrCount
          : 0;
      const cpc =
        b.clicks > 0
          ? b.spend / b.clicks
          : b.cpcCount > 0
          ? b.cpcSum / b.cpcCount
          : 0;

      const spendSharePct = totalSpend > 0 ? (b.spend / totalSpend) * 100 : 0;
      const gmvSharePct = totalGmv > 0 ? (b.gmv / totalGmv) * 100 : 0;

      // Classify campaign tier (adapts share threshold for large 100+ campaign portfolios)
      const isSignificantSpend =
        b.spend >= 300_000 || spendSharePct >= (isLargePortfolio ? 2 : 5);
      const lowRoasThreshold =
        blendedRoas > 0 ? Math.min(3.2, blendedRoas * 0.55) : 2.5;
      const winnerShareFloor = isLargePortfolio ? 4 : 15;
      const scalingShareCap = isLargePortfolio ? 8 : 20;

      let tier: CampaignTier = 'neutral';
      let tierLabel = 'Stabil / Pantau';
      let bottleneck: CampaignBottleneck = 'none';
      let diagnosis = '';

      if (isSignificantSpend && roas < lowRoasThreshold) {
        tier = 'burning';
        tierLabel = 'Boros / Evaluasi';

        if (ctr > 0 && ctr < 1.0) {
          bottleneck = 'creative_fatigue';
          diagnosis = `CTR rendah (${formatPct(ctr)}) dengan CPC ${formatCurrencyIDR(
            Math.round(cpc)
          )} menekan ROAS ke ${formatRoas(
            roas
          )} — indikasi materi/hook iklan jenuh, perlu refresh kreatif.`;
        } else if (ctr >= 1.5) {
          bottleneck = 'low_conversion';
          diagnosis = `Iklan menarik diklik (CTR ${formatPct(
            ctr
          )}), namun ROAS hanya ${formatRoas(
            roas
          )} — evaluasi halaman produk, harga/promo, atau ketersediaan stok varian.`;
        } else if (blendedCpc > 0 && cpc > blendedCpc * 1.35) {
          bottleneck = 'high_cpc';
          diagnosis = `Biaya klik mahal (CPC ${formatCurrencyIDR(
            Math.round(cpc)
          )} vs rata-rata ${formatCurrencyIDR(
            Math.round(blendedCpc)
          )}) membebani ROAS ke ${formatRoas(roas)} — perketat bid atau target audiens.`;
        } else {
          diagnosis = `Menyerap ${spendSharePct.toFixed(1).replace('.', ',')}% budget (${formatCurrencyIDR(
            Math.round(b.spend)
          )}) dengan ROAS rendah ${formatRoas(roas)} — pertimbangkan pangkas budget atau jeda.`;
        }
      } else if (
        b.spend > 0 &&
        b.gmv > 0 &&
        roas >= Math.max(5.0, blendedRoas * 1.15) &&
        spendSharePct < scalingShareCap
      ) {
        tier = 'scaling';
        tierLabel = 'Potensi Scale-Up';
        diagnosis = `ROAS sangat efisien (${formatRoas(
          roas
        )}, CTR ${formatPct(ctr)}) sementara porsi spend baru ${spendSharePct
          .toFixed(1)
          .replace('.', ',')}% — kandidat kuat untuk naikkan budget bertahap.`;
      } else if (
        b.gmv > 0 &&
        roas >= Math.max(4.0, blendedRoas * 0.92) &&
        (gmvSharePct >= winnerShareFloor || spendSharePct >= winnerShareFloor)
      ) {
        tier = 'winning';
        tierLabel = 'Winning Campaign';
        diagnosis = `Mesin omset utama menyumbang ${gmvSharePct
          .toFixed(1)
          .replace('.', ',')}% total GMV dengan ROAS solid ${formatRoas(
          roas
        )} dan CPC hemat ${formatCurrencyIDR(Math.round(cpc))}.`;
      } else {
        tier = 'neutral';
        tierLabel = 'Stabil / Pantau';
        diagnosis = `Performa moderat (ROAS ${formatRoas(roas)}${
          ctr > 0 ? `, CTR ${formatPct(ctr)}` : ''
        }${cpc > 0 ? `, CPC ${formatCurrencyIDR(Math.round(cpc))}` : ''}) — lanjutkan monitoring rutin.`;
      }

      return {
        key,
        campaignId: b.campaignId,
        campaignName: b.campaignName,
        platform: b.platform,
        objective: b.objective,
        daysActive: Math.max(1, b.dates.size),
        totalSpend: b.spend,
        totalGmv: b.gmv,
        totalOrders: b.orders,
        roas,
        cpo,
        aov,
        totalImpressions: b.impressions,
        totalClicks: b.clicks,
        ctr,
        cpc,
        spendSharePct,
        gmvSharePct,
        tier,
        tierLabel,
        bottleneck,
        diagnosis,
      };
    })
    .sort((a, b) => b.totalGmv - a.totalGmv);

  const winningList = campaigns.filter((c) => c.tier === 'winning');
  const scalingList = campaigns.filter((c) => c.tier === 'scaling');
  const neutralList = campaigns.filter((c) => c.tier === 'neutral');
  const burningList = campaigns.filter((c) => c.tier === 'burning');

  const topWinner =
    winningList[0] ||
    [...campaigns].sort((a, b) => b.totalGmv - a.totalGmv)[0] ||
    null;

  const topScaleCandidate =
    [...scalingList].sort((a, b) => b.roas - a.roas)[0] || null;

  const topBurner =
    [...burningList].sort((a, b) => b.totalSpend - a.totalSpend)[0] || null;

  const burningSpendTotal = burningList.reduce((sum, c) => sum + c.totalSpend, 0);

  return {
    totalCampaigns: campaigns.length,
    totalSpend,
    totalGmv,
    totalOrders,
    blendedRoas,
    totalImpressions,
    totalClicks,
    blendedCtr,
    blendedCpc,
    campaigns,
    winningCount: winningList.length,
    scalingCount: scalingList.length,
    neutralCount: neutralList.length,
    burningCount: burningList.length,
    burningSpendTotal,
    topWinner,
    topScaleCandidate,
    topBurner,
    availablePlatforms: Array.from(platformSet).sort(),
  };
}
