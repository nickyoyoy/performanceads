import { describe, it, expect } from 'vitest';
import { analyzePerformanceDiagnostics } from '../utils/trendDiagnostics';
import { AdsDailyRecord } from '../types/ads';

function makeRecord(overrides: Partial<AdsDailyRecord>): AdsDailyRecord {
  return {
    id: `${overrides.reportDate}_${overrides.channel}_${overrides.adType}`,
    reportDate: '2026-11-01',
    timezone: 'Asia/Jakarta',
    channel: 'Shopee',
    adType: 'Shopee Ads (CPC)',
    periodStart: null,
    periodEnd: null,
    cutoff: null,
    targetSpend: null,
    actualSpend: 1000000,
    targetRevenue: null,
    actualRevenue: 10000000,
    targetOrders: null,
    actualOrders: 50,
    sourceRoas: 10,
    status: 'verified',
    rawStatus: 'Terverifikasi',
    pic: 'Marketplace',
    issueNotes: null,
    metricSource: 'API',
    evidenceUrl: null,
    pulledAt: '2026-11-02 08:00',
    ...overrides,
  };
}

describe('Performance Trend Diagnostics Engine', () => {
  it('returns hasEnoughData=false when fewer than 2 distinct dates exist', () => {
    const res = analyzePerformanceDiagnostics([
      makeRecord({ reportDate: '2026-11-01' }),
    ]);
    expect(res.hasEnoughData).toBe(false);
    expect(res.periodComparison).toBeNull();
  });

  it('decomposes daily GMV delta exactly into spendEffectRp + efficiencyEffectRp', () => {
    const records: AdsDailyRecord[] = [
      makeRecord({
        reportDate: '2026-11-01',
        actualSpend: 10_000_000,
        actualRevenue: 80_000_000, // ROAS = 8.0
        actualOrders: 400,
      }),
      makeRecord({
        reportDate: '2026-11-02',
        actualSpend: 15_000_000, // Spend +50%
        actualRevenue: 150_000_000, // ROAS = 10.0 (+2.0x)
        actualOrders: 750,
      }),
    ];

    const res = analyzePerformanceDiagnostics(records);
    expect(res.hasEnoughData).toBe(true);

    const day2 = res.dailyPoints[1];
    // Total delta = 150M - 80M = +70M
    expect(day2.revenueDelta).toBe(70_000_000);
    // Spend effect = (15M - 10M) * 8.0 = +40M
    expect(day2.spendEffectRp).toBeCloseTo(40_000_000, 1);
    // Efficiency effect = 15M * (10.0 - 8.0) = +30M
    expect(day2.efficiencyEffectRp).toBeCloseTo(30_000_000, 1);
    expect((day2.spendEffectRp ?? 0) + (day2.efficiencyEffectRp ?? 0)).toBeCloseTo(
      day2.revenueDelta ?? 0,
      1
    );
  });

  it('identifies ROAS efficiency drop when spend stays constant but GMV drops sharply', () => {
    const records: AdsDailyRecord[] = [
      makeRecord({
        reportDate: '2026-11-01',
        channel: 'Shopee',
        adType: 'Shopee Ads',
        actualSpend: 10_000_000,
        actualRevenue: 100_000_000, // ROAS 10x
        actualOrders: 500,
      }),
      makeRecord({
        reportDate: '2026-11-02',
        channel: 'Shopee',
        adType: 'Shopee Ads',
        actualSpend: 10_000_000, // Same spend
        actualRevenue: 60_000_000, // ROAS 6x
        actualOrders: 300,
      }),
    ];

    const res = analyzePerformanceDiagnostics(records);
    expect(res.dailyPoints[1].driverCategory).toBe('roas_efficiency');
    expect(res.periodComparison?.trendDirection).toBe('down');
    expect(res.periodComparison?.dominantDriver).toBe('efficiency');
    expect(res.topDrops.length).toBe(1);
    expect(res.topDrops[0].date).toBe('2026-11-02');
  });

  it('attributes growth driver and drag accurately per channel across halves', () => {
    const records: AdsDailyRecord[] = [
      // Early half: 2026-11-01, 2026-11-02
      makeRecord({
        reportDate: '2026-11-01',
        channel: 'TikTok Shop',
        adType: 'TikTok LIVE Ads',
        actualSpend: 5_000_000,
        actualRevenue: 50_000_000,
      }),
      makeRecord({
        reportDate: '2026-11-01',
        channel: 'Shopee',
        adType: 'Shopee Ads',
        actualSpend: 5_000_000,
        actualRevenue: 40_000_000,
      }),
      makeRecord({
        reportDate: '2026-11-02',
        channel: 'TikTok Shop',
        adType: 'TikTok LIVE Ads',
        actualSpend: 5_000_000,
        actualRevenue: 50_000_000,
      }),
      makeRecord({
        reportDate: '2026-11-02',
        channel: 'Shopee',
        adType: 'Shopee Ads',
        actualSpend: 5_000_000,
        actualRevenue: 40_000_000,
      }),
      // Late half: TikTok surges, Shopee drops
      makeRecord({
        reportDate: '2026-11-03',
        channel: 'TikTok Shop',
        adType: 'TikTok LIVE Ads',
        actualSpend: 8_000_000,
        actualRevenue: 96_000_000,
      }),
      makeRecord({
        reportDate: '2026-11-03',
        channel: 'Shopee',
        adType: 'Shopee Ads',
        actualSpend: 4_000_000,
        actualRevenue: 24_000_000,
      }),
      makeRecord({
        reportDate: '2026-11-04',
        channel: 'TikTok Shop',
        adType: 'TikTok LIVE Ads',
        actualSpend: 8_000_000,
        actualRevenue: 96_000_000,
      }),
      makeRecord({
        reportDate: '2026-11-04',
        channel: 'Shopee',
        adType: 'Shopee Ads',
        actualSpend: 4_000_000,
        actualRevenue: 24_000_000,
      }),
    ];

    const res = analyzePerformanceDiagnostics(records);
    const tiktok = res.channelDrivers.find((c) => c.channel === 'TikTok Shop');
    const shopee = res.channelDrivers.find((c) => c.channel === 'Shopee');

    expect(tiktok?.role).toBe('growth_driver');
    expect(tiktok?.avgRevenueDelta).toBe(46_000_000);
    expect(shopee?.role).toBe('drag');
    expect(shopee?.avgRevenueDelta).toBe(-16_000_000);
  });

  it('decomposes daily GMV delta exactly into ordersEffectRp + aovEffectRp', () => {
    const records: AdsDailyRecord[] = [
      makeRecord({
        reportDate: '2026-11-01',
        actualSpend: 10_000_000,
        actualRevenue: 100_000_000, // 500 orders @ AOV Rp200.000
        actualOrders: 500,
      }),
      makeRecord({
        reportDate: '2026-11-02',
        actualSpend: 12_000_000,
        actualRevenue: 156_000_000, // 650 orders (+150) @ AOV Rp240.000 (+Rp40.000)
        actualOrders: 650,
      }),
    ];

    const res = analyzePerformanceDiagnostics(records);
    const day2 = res.dailyPoints[1];
    // Total delta = 156M - 100M = +56M
    expect(day2.revenueDelta).toBe(56_000_000);
    // Orders effect = (650 - 500) * 200.000 = +30M
    expect(day2.ordersEffectRp).toBeCloseTo(30_000_000, 1);
    // AOV effect = 650 * (240.000 - 200.000) = +26M
    expect(day2.aovEffectRp).toBeCloseTo(26_000_000, 1);
    expect((day2.ordersEffectRp ?? 0) + (day2.aovEffectRp ?? 0)).toBeCloseTo(
      day2.revenueDelta ?? 0,
      1
    );
  });

  it('identifies AOV basket size drop when order volume remains constant but customer buys cheaper products', () => {
    const records: AdsDailyRecord[] = [
      makeRecord({
        reportDate: '2026-11-01',
        actualSpend: 10_000_000,
        actualRevenue: 100_000_000, // 500 orders @ AOV Rp200.000
        actualOrders: 500,
      }),
      makeRecord({
        reportDate: '2026-11-02',
        actualSpend: 10_000_000,
        actualRevenue: 75_000_000, // 500 orders (same orders) @ AOV Rp150.000 (-Rp50.000)
        actualOrders: 500,
      }),
    ];

    const res = analyzePerformanceDiagnostics(records);
    const day2 = res.dailyPoints[1];
    expect(day2.revenueDelta).toBe(-25_000_000);
    expect(day2.ordersEffectRp).toBe(0);
    expect(day2.aovEffectRp).toBe(-25_000_000);
    expect(day2.commerceDriverCategory).toBe('aov_basket');
  });
});
