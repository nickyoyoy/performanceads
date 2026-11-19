import { AdsDailyRecord } from '../types/ads';
import { formatCurrencyIDR, formatDateWIB, formatRoas, formatNumber } from './formatters';

export interface ChannelDaySnapshot {
  key: string;
  channel: string;
  adType: string;
  shortName: string;
  spend: number;
  revenue: number;
  orders: number;
  roas: number;
  aov: number;
  cpo: number;
}

export interface DailyDiagnosticPoint {
  date: string;
  prevDate: string | null;
  spend: number;
  revenue: number;
  orders: number;
  roas: number;
  cpo: number;
  aov: number;
  validChannelsCount: number;
  issueCount: number;
  operationalNotes: string[];
  channels: ChannelDaySnapshot[];
  revenueDelta: number | null;
  revenueDeltaPct: number | null;
  spendDelta: number | null;
  spendDeltaPct: number | null;
  roasDelta: number | null;
  ordersDelta: number | null;
  ordersDeltaPct: number | null;
  cpoDelta: number | null;
  cpoDeltaPct: number | null;
  aovDelta: number | null;
  aovDeltaPct: number | null;
  // Marketing funnel decomposition: spendEffectRp + efficiencyEffectRp = revenueDelta
  spendEffectRp: number | null;
  efficiencyEffectRp: number | null;
  // Commerce / basket decomposition: ordersEffectRp + aovEffectRp = revenueDelta
  ordersEffectRp: number | null;
  aovEffectRp: number | null;
  channelDeltas: Array<{
    key: string;
    channel: string;
    shortName: string;
    revenueDelta: number;
    spendDelta: number;
    roas: number;
    prevRoas: number;
  }>;
  driverCategory: 'spend_scale' | 'roas_efficiency' | 'mixed' | 'data_issue' | 'baseline';
  driverLabel: string;
  commerceDriverCategory: 'orders_volume' | 'aov_basket' | 'balanced';
  commerceDriverLabel: string;
  explanation: string;
}

export interface PeriodComparisonSummary {
  earlyRangeLabel: string;
  lateRangeLabel: string;
  earlyDaysCount: number;
  lateDaysCount: number;
  earlyAvgRevenue: number;
  lateAvgRevenue: number;
  avgRevenueDelta: number;
  avgRevenueDeltaPct: number | null;
  earlyAvgSpend: number;
  lateAvgSpend: number;
  avgSpendDelta: number;
  avgSpendDeltaPct: number | null;
  earlyRoas: number;
  lateRoas: number;
  roasDelta: number;
  earlyAvgOrders: number;
  lateAvgOrders: number;
  avgOrdersDelta: number;
  avgOrdersDeltaPct: number | null;
  earlyCpo: number;
  lateCpo: number;
  cpoDelta: number;
  cpoDeltaPct: number | null;
  earlyAov: number;
  lateAov: number;
  aovDelta: number;
  aovDeltaPct: number | null;
  // Marketing decomposition
  spendEffectRp: number;
  efficiencyEffectRp: number;
  dominantDriver: 'spend' | 'efficiency' | 'mixed';
  // Commerce decomposition
  ordersEffectRp: number;
  aovEffectRp: number;
  dominantCommerceDriver: 'orders' | 'aov' | 'mixed';
  trendDirection: 'up' | 'down' | 'flat';
  verdictTitle: string;
  verdictDescription: string;
}

export interface ChannelDriverSummary {
  key: string;
  channel: string;
  adType: string;
  shortName: string;
  earlyAvgRevenue: number;
  lateAvgRevenue: number;
  avgRevenueDelta: number;
  avgRevenueDeltaPct: number | null;
  earlyAvgSpend: number;
  lateAvgSpend: number;
  avgSpendDelta: number;
  avgSpendDeltaPct: number | null;
  earlyRoas: number;
  lateRoas: number;
  roasDelta: number;
  role: 'growth_driver' | 'drag' | 'stable';
  diagnosis: string;
}

export interface PerformanceDiagnosticsResult {
  hasEnoughData: boolean;
  totalDays: number;
  dailyPoints: DailyDiagnosticPoint[];
  periodComparison: PeriodComparisonSummary | null;
  channelDrivers: ChannelDriverSummary[];
  topSpikes: DailyDiagnosticPoint[];
  topDrops: DailyDiagnosticPoint[];
  defaultFocusDate: string | null;
}

function getShortAdType(adType: string): string {
  return adType.split('(')[0].trim() || adType;
}

function safePctChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

function formatSignedPct(val: number | null): string {
  if (val === null || isNaN(val)) return '0,0%';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1).replace('.', ',')}%`;
}

function formatSignedRp(val: number): string {
  const absFormatted = formatCurrencyIDR(Math.abs(Math.round(val)));
  if (val > 0) return `+${absFormatted}`;
  if (val < 0) return `-${absFormatted}`;
  return absFormatted;
}

export function analyzePerformanceDiagnostics(
  records: AdsDailyRecord[]
): PerformanceDiagnosticsResult {
  const byDate = new Map<
    string,
    {
      spend: number;
      revenue: number;
      orders: number;
      validChannelsCount: number;
      issueCount: number;
      operationalNotes: Set<string>;
      channelMap: Map<string, ChannelDaySnapshot>;
    }
  >();

  for (const r of records) {
    if (!r.reportDate) continue;
    let bucket = byDate.get(r.reportDate);
    if (!bucket) {
      bucket = {
        spend: 0,
        revenue: 0,
        orders: 0,
        validChannelsCount: 0,
        issueCount: 0,
        operationalNotes: new Set<string>(),
        channelMap: new Map<string, ChannelDaySnapshot>(),
      };
      byDate.set(r.reportDate, bucket);
    }

    const hasValidMetric =
      r.actualSpend !== null || r.actualRevenue !== null || r.actualOrders !== null;
    if (hasValidMetric) {
      bucket.validChannelsCount += 1;
    }

    if (
      r.status === 'authentication_required' ||
      r.status === 'unavailable' ||
      r.status === 'api_error'
    ) {
      bucket.issueCount += 1;
    }

    if (r.issueNotes && r.status !== 'verified') {
      bucket.operationalNotes.add(`${r.channel}: ${r.issueNotes}`);
    }

    const spend = r.actualSpend ?? 0;
    const revenue = r.actualRevenue ?? 0;
    const orders = r.actualOrders ?? 0;

    bucket.spend += spend;
    bucket.revenue += revenue;
    bucket.orders += orders;

    const shortName = getShortAdType(r.adType);
    const chKey = `${r.channel.trim().toLowerCase()}_${shortName.toLowerCase()}`;
    const existingCh = bucket.channelMap.get(chKey);
    if (!existingCh) {
      bucket.channelMap.set(chKey, {
        key: chKey,
        channel: r.channel,
        adType: r.adType,
        shortName,
        spend,
        revenue,
        orders,
        roas: spend > 0 ? revenue / spend : 0,
        aov: orders > 0 ? revenue / orders : 0,
        cpo: orders > 0 ? spend / orders : 0,
      });
    } else {
      existingCh.spend += spend;
      existingCh.revenue += revenue;
      existingCh.orders += orders;
      existingCh.roas = existingCh.spend > 0 ? existingCh.revenue / existingCh.spend : 0;
      existingCh.aov = existingCh.orders > 0 ? existingCh.revenue / existingCh.orders : 0;
      existingCh.cpo = existingCh.orders > 0 ? existingCh.spend / existingCh.orders : 0;
    }
  }

  const sortedDates = Array.from(byDate.keys()).sort((a, b) => a.localeCompare(b));

  if (sortedDates.length < 2) {
    return {
      hasEnoughData: false,
      totalDays: sortedDates.length,
      dailyPoints: [],
      periodComparison: null,
      channelDrivers: [],
      topSpikes: [],
      topDrops: [],
      defaultFocusDate: sortedDates[0] || null,
    };
  }

  const dailyPoints: DailyDiagnosticPoint[] = [];

  for (let i = 0; i < sortedDates.length; i++) {
    const date = sortedDates[i];
    const cur = byDate.get(date)!;
    const roas = cur.spend > 0 ? cur.revenue / cur.spend : 0;
    const cpo = cur.orders > 0 ? cur.spend / cur.orders : 0;
    const channels = Array.from(cur.channelMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    );

    const aov = cur.orders > 0 ? cur.revenue / cur.orders : 0;

    if (i === 0) {
      dailyPoints.push({
        date,
        prevDate: null,
        spend: cur.spend,
        revenue: cur.revenue,
        orders: cur.orders,
        roas,
        cpo,
        aov,
        validChannelsCount: cur.validChannelsCount,
        issueCount: cur.issueCount,
        operationalNotes: Array.from(cur.operationalNotes),
        channels,
        revenueDelta: null,
        revenueDeltaPct: null,
        spendDelta: null,
        spendDeltaPct: null,
        roasDelta: null,
        ordersDelta: null,
        ordersDeltaPct: null,
        cpoDelta: null,
        cpoDeltaPct: null,
        aovDelta: null,
        aovDeltaPct: null,
        spendEffectRp: null,
        efficiencyEffectRp: null,
        ordersEffectRp: null,
        aovEffectRp: null,
        channelDeltas: [],
        driverCategory: 'baseline',
        driverLabel: 'Titik Awal Periode',
        commerceDriverCategory: 'balanced',
        commerceDriverLabel: 'Titik Awal Periode',
        explanation: `Titik awal periode: GMV ${formatCurrencyIDR(cur.revenue)}, ROAS ${formatRoas(
          roas
        )}${cur.orders > 0 ? `, ${formatNumber(cur.orders)} order (AOV ${formatCurrencyIDR(Math.round(aov))}, CPO ${formatCurrencyIDR(Math.round(cpo))})` : ''}.`,
      });
      continue;
    }

    const prev = dailyPoints[i - 1];
    const revenueDelta = cur.revenue - prev.revenue;
    const revenueDeltaPct = safePctChange(cur.revenue, prev.revenue);
    const spendDelta = cur.spend - prev.spend;
    const spendDeltaPct = safePctChange(cur.spend, prev.spend);
    const roasDelta = roas - prev.roas;
    const ordersDelta = cur.orders - prev.orders;
    const ordersDeltaPct = safePctChange(cur.orders, prev.orders);
    const cpoDelta = cur.orders > 0 && prev.orders > 0 ? cpo - prev.cpo : null;
    const cpoDeltaPct = cur.orders > 0 && prev.orders > 0 ? safePctChange(cpo, prev.cpo) : null;
    const aovDelta = cur.orders > 0 && prev.orders > 0 ? aov - prev.aov : null;
    const aovDeltaPct = cur.orders > 0 && prev.orders > 0 ? safePctChange(aov, prev.aov) : null;

    // Exact algebraic Marketing GMV decomposition: spendEffect + efficiencyEffect = revenueDelta
    const spendEffectRp = (cur.spend - prev.spend) * prev.roas;
    const efficiencyEffectRp = cur.spend * (roas - prev.roas);

    // Exact algebraic Commerce GMV decomposition: ordersEffect + aovEffect = revenueDelta
    let ordersEffectRp: number | null = null;
    let aovEffectRp: number | null = null;
    if (cur.orders > 0 && prev.orders > 0) {
      ordersEffectRp = (cur.orders - prev.orders) * prev.aov;
      aovEffectRp = cur.orders * (aov - prev.aov);
    } else {
      ordersEffectRp = 0;
      aovEffectRp = 0;
    }

    const absOrdersEff = Math.abs(ordersEffectRp ?? 0);
    const absAovEff = Math.abs(aovEffectRp ?? 0);
    let commerceDriverCategory: DailyDiagnosticPoint['commerceDriverCategory'] = 'balanced';
    let commerceDriverLabel = 'Volume & Keranjang Seimbang';

    if (absOrdersEff >= absAovEff * 1.35) {
      commerceDriverCategory = 'orders_volume';
      commerceDriverLabel = (ordersDelta ?? 0) >= 0 ? 'Kenaikan Volume Order' : 'Penurunan Volume Order';
    } else if (absAovEff >= absOrdersEff * 1.35) {
      commerceDriverCategory = 'aov_basket';
      commerceDriverLabel = (aovDelta ?? 0) >= 0 ? 'Penguatan Nilai Keranjang (AOV)' : 'Penurunan Nilai Keranjang (AOV)';
    }

    const allChKeys = new Set<string>([
      ...cur.channelMap.keys(),
      ...prev.channels.map((c) => c.key),
    ]);
    const prevChMap = new Map(prev.channels.map((c) => [c.key, c]));

    const channelDeltas = Array.from(allChKeys)
      .map((key) => {
        const cNow = cur.channelMap.get(key);
        const cPrev = prevChMap.get(key);
        const revNow = cNow?.revenue ?? 0;
        const revPrev = cPrev?.revenue ?? 0;
        const spendNow = cNow?.spend ?? 0;
        const spendPrev = cPrev?.spend ?? 0;
        return {
          key,
          channel: cNow?.channel || cPrev?.channel || 'Unknown',
          shortName: cNow?.shortName || cPrev?.shortName || 'Unknown',
          revenueDelta: revNow - revPrev,
          spendDelta: spendNow - spendPrev,
          roas: cNow?.roas ?? 0,
          prevRoas: cPrev?.roas ?? 0,
        };
      })
      .sort((a, b) => Math.abs(b.revenueDelta) - Math.abs(a.revenueDelta));

    const topMover = channelDeltas[0];
    const absSpendEff = Math.abs(spendEffectRp);
    const absEffEff = Math.abs(efficiencyEffectRp);

    let driverCategory: DailyDiagnosticPoint['driverCategory'] = 'mixed';
    let driverLabel = 'Kombinasi Spend & ROAS';
    let explanation = '';

    if (cur.validChannelsCount < prev.validChannelsCount) {
      driverCategory = 'data_issue';
      driverLabel = 'Cakupan Kanal Berkurang';
      explanation = `Jumlah kanal terdata turun dari ${prev.validChannelsCount} menjadi ${cur.validChannelsCount} kanal dibanding ${formatDateWIB(
        prev.date
      )}, sehingga total GMV berubah ${formatSignedRp(revenueDelta)}.`;
    } else if (cur.validChannelsCount > prev.validChannelsCount) {
      driverCategory = 'data_issue';
      driverLabel = 'Cakupan Kanal Bertambah';
      explanation = `Jumlah kanal terdata bertambah dari ${prev.validChannelsCount} menjadi ${cur.validChannelsCount} kanal dibanding ${formatDateWIB(
        prev.date
      )}, mendorong kenaikan GMV ${formatSignedRp(revenueDelta)}.`;
    } else {
      if (absSpendEff >= absEffEff * 1.35) {
        driverCategory = 'spend_scale';
        driverLabel = spendDelta >= 0 ? 'Skala Spend Naik' : 'Penurunan Spend';
      } else if (absEffEff >= absSpendEff * 1.35) {
        driverCategory = 'roas_efficiency';
        driverLabel = roasDelta >= 0 ? 'Efisiensi ROAS Menguat' : 'Efisiensi ROAS Melemah';
      } else {
        driverCategory = 'mixed';
        driverLabel = 'Spend & Efisiensi Bersamaan';
      }

      const directionWord = revenueDelta >= 0 ? 'naik' : 'turun';
      const moverText = topMover
        ? `, dengan dampak terbesar dari ${topMover.shortName} (${formatSignedRp(topMover.revenueDelta)})`
        : '';

      let adsClause = '';
      if (driverCategory === 'spend_scale') {
        const spendWord = spendDelta >= 0 ? 'dinaikkan' : 'dipangkas';
        adsClause = `terutama karena belanja iklan ${spendWord} ${formatSignedPct(spendDeltaPct)}`;
      } else if (driverCategory === 'roas_efficiency') {
        const roasWord = roasDelta >= 0 ? 'menguat' : 'melemah';
        adsClause = `dipicu efisiensi ROAS yang ${roasWord} dari ${formatRoas(prev.roas)} ke ${formatRoas(roas)}`;
      } else {
        adsClause = `akibat perubahan spend (${formatSignedPct(spendDeltaPct)}) bersamaan dengan perubahan ROAS ke ${formatRoas(roas)}`;
      }

      let commerceClause = '';
      if (cur.orders > 0 && prev.orders > 0) {
        const orderSign = ordersDelta >= 0 ? '+' : '';
        commerceClause = ` (${orderSign}${formatNumber(ordersDelta)} order, AOV ${formatCurrencyIDR(Math.round(aov))}/order)`;
      }

      explanation = `GMV ${directionWord} ${formatSignedRp(revenueDelta)} (${formatSignedPct(revenueDeltaPct)}) ${adsClause}${commerceClause}${moverText}.`;
    }

    if (cur.operationalNotes.size > 0) {
      explanation += ` Kendala operasional: ${Array.from(cur.operationalNotes).join('; ')}.`;
    }

    dailyPoints.push({
      date,
      prevDate: prev.date,
      spend: cur.spend,
      revenue: cur.revenue,
      orders: cur.orders,
      roas,
      cpo,
      aov,
      validChannelsCount: cur.validChannelsCount,
      issueCount: cur.issueCount,
      operationalNotes: Array.from(cur.operationalNotes),
      channels,
      revenueDelta,
      revenueDeltaPct,
      spendDelta,
      spendDeltaPct,
      roasDelta,
      ordersDelta,
      ordersDeltaPct,
      cpoDelta,
      cpoDeltaPct,
      aovDelta,
      aovDeltaPct,
      spendEffectRp,
      efficiencyEffectRp,
      ordersEffectRp,
      aovEffectRp,
      channelDeltas,
      driverCategory,
      driverLabel,
      commerceDriverCategory,
      commerceDriverLabel,
      explanation,
    });
  }

  // Split period into Early Half vs Late Half using daily averages for fair comparison
  const splitIdx = Math.floor(dailyPoints.length / 2);
  const earlySlice = dailyPoints.slice(0, splitIdx);
  const lateSlice = dailyPoints.slice(splitIdx);

  const sumSlice = (slice: DailyDiagnosticPoint[]) => {
    const spend = slice.reduce((acc, d) => acc + d.spend, 0);
    const revenue = slice.reduce((acc, d) => acc + d.revenue, 0);
    const orders = slice.reduce((acc, d) => acc + d.orders, 0);
    const days = slice.length;
    return {
      days,
      spend,
      revenue,
      orders,
      avgSpend: days > 0 ? spend / days : 0,
      avgRevenue: days > 0 ? revenue / days : 0,
      avgOrders: days > 0 ? orders / days : 0,
      roas: spend > 0 ? revenue / spend : 0,
      cpo: orders > 0 ? spend / orders : 0,
    };
  };

  const early = sumSlice(earlySlice);
  const late = sumSlice(lateSlice);

  const avgRevenueDelta = late.avgRevenue - early.avgRevenue;
  const avgRevenueDeltaPct = safePctChange(late.avgRevenue, early.avgRevenue);
  const avgSpendDelta = late.avgSpend - early.avgSpend;
  const avgSpendDeltaPct = safePctChange(late.avgSpend, early.avgSpend);
  const roasDelta = late.roas - early.roas;
  const avgOrdersDelta = late.avgOrders - early.avgOrders;
  const avgOrdersDeltaPct = safePctChange(late.avgOrders, early.avgOrders);
  const cpoDelta = late.cpo - early.cpo;
  const cpoDeltaPct = safePctChange(late.cpo, early.cpo);

  const earlyAov = early.orders > 0 ? early.revenue / early.orders : 0;
  const lateAov = late.orders > 0 ? late.revenue / late.orders : 0;
  const aovDelta = lateAov - earlyAov;
  const aovDeltaPct = safePctChange(lateAov, earlyAov);

  const spendEffectRp = (late.avgSpend - early.avgSpend) * early.roas;
  const efficiencyEffectRp = late.avgSpend * (late.roas - early.roas);

  const ordersEffectRp = (late.avgOrders - early.avgOrders) * earlyAov;
  const aovEffectRp = late.avgOrders * (lateAov - earlyAov);

  let dominantDriver: 'spend' | 'efficiency' | 'mixed' = 'mixed';
  if (Math.abs(spendEffectRp) >= Math.abs(efficiencyEffectRp) * 1.35) {
    dominantDriver = 'spend';
  } else if (Math.abs(efficiencyEffectRp) >= Math.abs(spendEffectRp) * 1.35) {
    dominantDriver = 'efficiency';
  }

  let dominantCommerceDriver: 'orders' | 'aov' | 'mixed' = 'mixed';
  if (Math.abs(ordersEffectRp) >= Math.abs(aovEffectRp) * 1.35) {
    dominantCommerceDriver = 'orders';
  } else if (Math.abs(aovEffectRp) >= Math.abs(ordersEffectRp) * 1.35) {
    dominantCommerceDriver = 'aov';
  }

  let trendDirection: 'up' | 'down' | 'flat' = 'flat';
  if (avgRevenueDeltaPct !== null) {
    if (avgRevenueDeltaPct >= 2) trendDirection = 'up';
    else if (avgRevenueDeltaPct <= -2) trendDirection = 'down';
  }

  // Compute channel-level drivers across Early vs Late halves
  const allChannelMeta = new Map<
    string,
    { channel: string; adType: string; shortName: string }
  >();
  for (const pt of dailyPoints) {
    for (const ch of pt.channels) {
      if (!allChannelMeta.has(ch.key)) {
        allChannelMeta.set(ch.key, {
          channel: ch.channel,
          adType: ch.adType,
          shortName: ch.shortName,
        });
      }
    }
  }

  const channelDrivers: ChannelDriverSummary[] = Array.from(allChannelMeta.entries())
    .map(([key, meta]) => {
      const earlyRevTotal = earlySlice.reduce(
        (acc, d) => acc + (d.channels.find((c) => c.key === key)?.revenue ?? 0),
        0
      );
      const earlySpendTotal = earlySlice.reduce(
        (acc, d) => acc + (d.channels.find((c) => c.key === key)?.spend ?? 0),
        0
      );
      const lateRevTotal = lateSlice.reduce(
        (acc, d) => acc + (d.channels.find((c) => c.key === key)?.revenue ?? 0),
        0
      );
      const lateSpendTotal = lateSlice.reduce(
        (acc, d) => acc + (d.channels.find((c) => c.key === key)?.spend ?? 0),
        0
      );

      const earlyAvgRev = early.days > 0 ? earlyRevTotal / early.days : 0;
      const lateAvgRev = late.days > 0 ? lateRevTotal / late.days : 0;
      const earlyAvgSpd = early.days > 0 ? earlySpendTotal / early.days : 0;
      const lateAvgSpd = late.days > 0 ? lateSpendTotal / late.days : 0;

      const chRevDelta = lateAvgRev - earlyAvgRev;
      const chRevDeltaPct = safePctChange(lateAvgRev, earlyAvgRev);
      const chSpendDelta = lateAvgSpd - earlyAvgSpd;
      const chSpendDeltaPct = safePctChange(lateAvgSpd, earlyAvgSpd);
      const chEarlyRoas = earlySpendTotal > 0 ? earlyRevTotal / earlySpendTotal : 0;
      const chLateRoas = lateSpendTotal > 0 ? lateRevTotal / lateSpendTotal : 0;
      const chRoasDelta = chLateRoas - chEarlyRoas;

      let role: ChannelDriverSummary['role'] = 'stable';
      if (chRevDelta > 500000 && (chRevDeltaPct === null || chRevDeltaPct >= 2)) {
        role = 'growth_driver';
      } else if (chRevDelta < -500000 && (chRevDeltaPct === null || chRevDeltaPct <= -2)) {
        role = 'drag';
      }

      let diagnosis = 'Performa harian relatif stabil antar paruh periode.';
      if (role === 'growth_driver') {
        if (chSpendDelta > 0 && chRoasDelta >= 0) {
          diagnosis = `Spend harian naik ${formatSignedPct(
            chSpendDeltaPct
          )} disertai ROAS menguat ke ${formatRoas(chLateRoas)}.`;
        } else if (chSpendDelta > 0) {
          diagnosis = `Didorong kenaikan spend ${formatSignedPct(
            chSpendDeltaPct
          )} meski ROAS turun ${Math.abs(chRoasDelta).toFixed(2).replace('.', ',')}x.`;
        } else {
          diagnosis = `Efisiensi ROAS meningkat dari ${formatRoas(
            chEarlyRoas
          )} ke ${formatRoas(chLateRoas)} dengan budget lebih hemat.`;
        }
      } else if (role === 'drag') {
        if (chSpendDelta < 0 && chRoasDelta < 0) {
          diagnosis = `Spend harian turun ${formatSignedPct(
            chSpendDeltaPct
          )} dan ROAS melemah ke ${formatRoas(chLateRoas)}.`;
        } else if (chSpendDelta < 0) {
          diagnosis = `Belanja iklan berkurang ${formatSignedPct(
            chSpendDeltaPct
          )}, sehingga volume GMV ikut turun.`;
        } else {
          diagnosis = `Efisiensi ROAS melemah dari ${formatRoas(
            chEarlyRoas
          )} ke ${formatRoas(chLateRoas)} walau spend tetap berjalan.`;
        }
      }

      return {
        key,
        channel: meta.channel,
        adType: meta.adType,
        shortName: meta.shortName,
        earlyAvgRevenue: earlyAvgRev,
        lateAvgRevenue: lateAvgRev,
        avgRevenueDelta: chRevDelta,
        avgRevenueDeltaPct: chRevDeltaPct,
        earlyAvgSpend: earlyAvgSpd,
        lateAvgSpend: lateAvgSpd,
        avgSpendDelta: chSpendDelta,
        avgSpendDeltaPct: chSpendDeltaPct,
        earlyRoas: chEarlyRoas,
        lateRoas: chLateRoas,
        roasDelta: chRoasDelta,
        role,
        diagnosis,
      };
    })
    .sort((a, b) => Math.abs(b.avgRevenueDelta) - Math.abs(a.avgRevenueDelta));

  const topPositiveChannel = channelDrivers.find((c) => c.avgRevenueDelta > 0);
  const topNegativeChannel = channelDrivers.find((c) => c.avgRevenueDelta < 0);

  let verdictTitle = 'Performa GMV Harian Relatif Stabil';
  if (trendDirection === 'up') {
    verdictTitle = `Rata-rata GMV Harian Naik ${formatSignedPct(avgRevenueDeltaPct)} di Paruh Akhir`;
  } else if (trendDirection === 'down') {
    verdictTitle = `Rata-rata GMV Harian Turun ${formatSignedPct(avgRevenueDeltaPct)} di Paruh Akhir`;
  }

  let driverClause = '';
  if (dominantDriver === 'spend') {
    driverClause =
      avgSpendDelta >= 0
        ? `Faktor utama adalah peningkatan belanja iklan harian (${formatSignedPct(
            avgSpendDeltaPct
          )}, efek ${formatSignedRp(spendEffectRp)}/hari)`
        : `Faktor utama adalah penurunan belanja iklan harian (${formatSignedPct(
            avgSpendDeltaPct
          )}, efek ${formatSignedRp(spendEffectRp)}/hari)`;
  } else if (dominantDriver === 'efficiency') {
    driverClause =
      roasDelta >= 0
        ? `Faktor utama adalah peningkatan efisiensi ROAS dari ${formatRoas(
            early.roas
          )} ke ${formatRoas(late.roas)} (efek ${formatSignedRp(efficiencyEffectRp)}/hari)`
        : `Faktor utama adalah penurunan efisiensi ROAS dari ${formatRoas(
            early.roas
          )} ke ${formatRoas(late.roas)} (efek ${formatSignedRp(efficiencyEffectRp)}/hari)`;
  } else {
    driverClause = `Dipengaruhi kombinasi perubahan belanja iklan (${formatSignedPct(
      avgSpendDeltaPct
    )}) dan pergerakan ROAS (${formatRoas(early.roas)} ke ${formatRoas(late.roas)})`;
  }

  let commerceClause = '';
  if (early.orders > 0 && late.orders > 0) {
    if (dominantCommerceDriver === 'orders') {
      commerceClause = ` Dari sisi penjualan, dipengaruhi pergeseran volume order (${formatSignedPct(
        avgOrdersDeltaPct
      )}, efek ${formatSignedRp(ordersEffectRp)}/hari) dengan nilai keranjang belanja (AOV) rata-rata ${formatCurrencyIDR(
        Math.round(lateAov)
      )}.`;
    } else if (dominantCommerceDriver === 'aov') {
      commerceClause = ` Dari sisi perilaku pembeli, ditentukan oleh perubahan nilai keranjang belanja (${formatSignedPct(
        aovDeltaPct
      )} ke ${formatCurrencyIDR(Math.round(lateAov))}, efek ${formatSignedRp(aovEffectRp)}/hari).`;
    } else {
      commerceClause = ` Sisi penjualan mencatat kombinasi pergeseran volume order (${formatSignedPct(
        avgOrdersDeltaPct
      )}) dan keranjang belanja AOV (${formatCurrencyIDR(Math.round(lateAov))}).`;
    }
  }

  let channelClause = '';
  if (trendDirection === 'up' && topPositiveChannel) {
    channelClause = ` Pendorong terbesar dari ${
      topPositiveChannel.shortName
    } (${formatSignedRp(topPositiveChannel.avgRevenueDelta)}/hari).`;
  } else if (trendDirection === 'down' && topNegativeChannel) {
    channelClause = ` Tekanan terbesar dari ${
      topNegativeChannel.shortName
    } (${formatSignedRp(topNegativeChannel.avgRevenueDelta)}/hari).`;
  }

  const earlyRangeLabel =
    earlySlice.length === 1
      ? formatDateWIB(earlySlice[0].date)
      : `${formatDateWIB(earlySlice[0].date)} s/d ${formatDateWIB(
          earlySlice[earlySlice.length - 1].date
        )}`;
  const lateRangeLabel =
    lateSlice.length === 1
      ? formatDateWIB(lateSlice[0].date)
      : `${formatDateWIB(lateSlice[0].date)} s/d ${formatDateWIB(
          lateSlice[lateSlice.length - 1].date
        )}`;

  const periodComparison: PeriodComparisonSummary = {
    earlyRangeLabel,
    lateRangeLabel,
    earlyDaysCount: early.days,
    lateDaysCount: late.days,
    earlyAvgRevenue: early.avgRevenue,
    lateAvgRevenue: late.avgRevenue,
    avgRevenueDelta,
    avgRevenueDeltaPct,
    earlyAvgSpend: early.avgSpend,
    lateAvgSpend: late.avgSpend,
    avgSpendDelta,
    avgSpendDeltaPct,
    earlyRoas: early.roas,
    lateRoas: late.roas,
    roasDelta,
    earlyAvgOrders: early.avgOrders,
    lateAvgOrders: late.avgOrders,
    avgOrdersDelta,
    avgOrdersDeltaPct,
    earlyCpo: early.cpo,
    lateCpo: late.cpo,
    cpoDelta,
    cpoDeltaPct,
    earlyAov,
    lateAov,
    aovDelta,
    aovDeltaPct,
    spendEffectRp,
    efficiencyEffectRp,
    dominantDriver,
    ordersEffectRp,
    aovEffectRp,
    dominantCommerceDriver,
    trendDirection,
    verdictTitle,
    verdictDescription: `${driverClause}.${commerceClause}${channelClause}`.trim(),
  };

  const withDeltas = dailyPoints.filter((d) => d.revenueDelta !== null);
  const topSpikes = [...withDeltas]
    .filter((d) => (d.revenueDelta ?? 0) > 0)
    .sort((a, b) => (b.revenueDelta ?? 0) - (a.revenueDelta ?? 0))
    .slice(0, 3);

  const topDrops = [...withDeltas]
    .filter((d) => (d.revenueDelta ?? 0) < 0)
    .sort((a, b) => (a.revenueDelta ?? 0) - (b.revenueDelta ?? 0))
    .slice(0, 3);

  const biggestMover = [...withDeltas].sort(
    (a, b) => Math.abs(b.revenueDelta ?? 0) - Math.abs(a.revenueDelta ?? 0)
  )[0];

  return {
    hasEnoughData: true,
    totalDays: dailyPoints.length,
    dailyPoints,
    periodComparison,
    channelDrivers,
    topSpikes,
    topDrops,
    defaultFocusDate:
      biggestMover?.date || dailyPoints[dailyPoints.length - 1]?.date || null,
  };
}
