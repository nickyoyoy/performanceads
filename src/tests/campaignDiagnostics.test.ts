import { describe, it, expect } from 'vitest';
import { analyzeCampaignDiagnostics } from '../utils/campaignDiagnostics';
import { CampaignDailyRecord } from '../types/ads';

function makeCampaignRow(
  overrides: Partial<CampaignDailyRecord>
): CampaignDailyRecord {
  return {
    id: `${overrides.reportDate}_${overrides.campaignId}`,
    reportDate: '2026-11-18',
    platform: 'Shopee',
    campaignId: 'CMP-1',
    campaignName: 'SHP_HERO_CAMPAIGN',
    objective: 'Sales',
    spend: 5_000_000,
    gmv: 50_000_000,
    orders: 200,
    roas: 10,
    impressions: 200_000,
    clicks: 5_000,
    ctr: 2.5,
    cpc: 1_000,
    statusData: 'verified',
    evidenceUrl: null,
    pulledAt: null,
    ...overrides,
  };
}

describe('Campaign Diagnostics Engine', () => {
  it('returns empty portfolio summary when no records exist', () => {
    const res = analyzeCampaignDiagnostics([]);
    expect(res.totalCampaigns).toBe(0);
    expect(res.totalSpend).toBe(0);
    expect(res.topWinner).toBeNull();
    expect(res.topBurner).toBeNull();
  });

  it('aggregates multi-day metrics accurately per campaign (ROAS, CTR, CPC)', () => {
    const records: CampaignDailyRecord[] = [
      makeCampaignRow({
        reportDate: '2026-11-17',
        campaignId: 'SHP-1',
        campaignName: 'SHP_EXACT_HERO',
        spend: 4_000_000,
        gmv: 32_000_000,
        impressions: 100_000,
        clicks: 2_000,
      }),
      makeCampaignRow({
        reportDate: '2026-11-18',
        campaignId: 'SHP-1',
        campaignName: 'SHP_EXACT_HERO',
        spend: 6_000_000,
        gmv: 68_000_000,
        impressions: 300_000,
        clicks: 8_000,
      }),
    ];

    const res = analyzeCampaignDiagnostics(records);
    expect(res.totalCampaigns).toBe(1);

    const cmp = res.campaigns[0];
    expect(cmp.daysActive).toBe(2);
    expect(cmp.totalSpend).toBe(10_000_000);
    expect(cmp.totalGmv).toBe(100_000_000);
    expect(cmp.roas).toBeCloseTo(10.0, 2);
    // Total clicks = 10,000, Total impressions = 400,000 -> CTR = 2.5%
    expect(cmp.ctr).toBeCloseTo(2.5, 2);
    // CPC = 10,000,000 / 10,000 = 1,000
    expect(cmp.cpc).toBeCloseTo(1000, 1);
  });

  it('classifies winning, scaling, and burning campaigns with bottleneck diagnosis', () => {
    const records: CampaignDailyRecord[] = [
      // Winning high GMV engine
      makeCampaignRow({
        platform: 'Shopee',
        campaignId: 'SHP-WIN',
        campaignName: 'SHP_WINNING_HERO',
        spend: 15_000_000,
        gmv: 150_000_000, // ROAS 10x
        impressions: 500_000,
        clicks: 12_500, // CTR 2.5%
      }),
      // Scaling candidate (high ROAS, small spend share)
      makeCampaignRow({
        platform: 'Meta',
        campaignId: 'META-SCALE',
        campaignName: 'META_RETARGETING_GOLD',
        spend: 2_000_000, // < 20% spend share
        gmv: 28_000_000, // ROAS 14x
        impressions: 80_000,
        clicks: 2_400, // CTR 3.0%
      }),
      // Burning with creative fatigue (low CTR + low ROAS)
      makeCampaignRow({
        platform: 'TikTok Shop',
        campaignId: 'TTK-FATIGUE',
        campaignName: 'TTK_COLD_HOOK_LOW_CTR',
        spend: 6_000_000,
        gmv: 9_000_000, // ROAS 1.5x
        impressions: 500_000,
        clicks: 2_500, // CTR 0.5% -> creative fatigue
      }),
      // Burning with landing page / conversion issue (good CTR + low ROAS)
      makeCampaignRow({
        platform: 'Meta',
        campaignId: 'META-CONV',
        campaignName: 'META_CLICKY_NO_BUY',
        spend: 5_000_000,
        gmv: 10_000_000, // ROAS 2.0x
        impressions: 200_000,
        clicks: 4_400, // CTR 2.2% -> low conversion
      }),
    ];

    const res = analyzeCampaignDiagnostics(records);
    const win = res.campaigns.find((c) => c.campaignId === 'SHP-WIN');
    const scale = res.campaigns.find((c) => c.campaignId === 'META-SCALE');
    const fatigue = res.campaigns.find((c) => c.campaignId === 'TTK-FATIGUE');
    const conv = res.campaigns.find((c) => c.campaignId === 'META-CONV');

    expect(win?.tier).toBe('winning');
    expect(scale?.tier).toBe('scaling');
    expect(fatigue?.tier).toBe('burning');
    expect(fatigue?.bottleneck).toBe('creative_fatigue');
    expect(conv?.tier).toBe('burning');
    expect(conv?.bottleneck).toBe('low_conversion');

    expect(res.topWinner?.campaignId).toBe('SHP-WIN');
    expect(res.topScaleCandidate?.campaignId).toBe('META-SCALE');
    expect(res.topBurner?.campaignId).toBe('TTK-FATIGUE');
    expect(res.burningSpendTotal).toBe(11_000_000);
    expect(
      res.winningCount + res.scalingCount + res.neutralCount + res.burningCount
    ).toBe(res.totalCampaigns);
  });
});
