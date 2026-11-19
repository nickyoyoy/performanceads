import { CampaignDailyRecord, CampaignFetchResult, AdsFilters } from '../types/ads';
import { supabase } from './supabaseClient';
import { parseNumber, parseInteger, parseString } from './parser';

const CAMPAIGN_TABLE =
  import.meta.env.VITE_SUPABASE_CAMPAIGN_TABLE || 'campaign_daily';

function getField(row: Record<string, unknown>, aliases: string[]): unknown {
  for (const alias of aliases) {
    if (row[alias] !== undefined && row[alias] !== null) {
      return row[alias];
    }
    const lowerAlias = alias.toLowerCase().replace(/[\s_\-]+/g, '');
    for (const key of Object.keys(row)) {
      const lowerKey = key.toLowerCase().replace(/[\s_\-]+/g, '');
      if (lowerKey === lowerAlias) {
        if (row[key] !== undefined && row[key] !== null) {
          return row[key];
        }
      }
    }
  }
  return undefined;
}

function normalizeDate(val: unknown): string {
  if (!val) return '1970-01-01';
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) return str.slice(0, 10);
  const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }
  return str;
}

function parseCtr(val: unknown): number | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'number') {
    if (isNaN(val)) return null;
    // If stored as decimal fraction e.g. 0.0245 -> 2.45%
    return val > 0 && val < 0.5 ? val * 100 : val;
  }
  const str = String(val).replace(/%/g, '').trim();
  const num = parseNumber(str);
  if (num === null) return null;
  return num > 0 && num < 0.5 && !String(val).includes('%') ? num * 100 : num;
}

export class SupabaseCampaignDataSource {
  private tableName: string;

  constructor(tableName: string = CAMPAIGN_TABLE) {
    this.tableName = tableName;
  }

  async getCampaignDaily(
    filters?: AdsFilters,
    activeDateBounds?: { startDate?: string; endDate?: string }
  ): Promise<CampaignFetchResult> {
    try {
      // Paginate in chunks of 1000 to bypass PostgREST default 1000-row cap
      const rawRows: Record<string, unknown>[] = [];
      const pageSize = 1000;
      let from = 0;

      while (true) {
        const { data, error } = await supabase
          .from(this.tableName)
          .select('*')
          .range(from, from + pageSize - 1);

        if (error) {
          return {
            records: [],
            allRecords: [],
            totalRowCount: 0,
            isConnected: false,
            errorMessage: `${error.message}${error.hint ? ` (${error.hint})` : ''}`,
          };
        }

        if (!data || data.length === 0) break;
        rawRows.push(...(data as Record<string, unknown>[]));
        if (data.length < pageSize) break;
        from += pageSize;
        if (from >= 20000) break; // safety guard
      }

      const allRecords: CampaignDailyRecord[] = rawRows.map(
        (row: Record<string, unknown>, idx: number) => {
          const reportDate = normalizeDate(
            getField(row, ['Tanggal WIB', 'tanggal_wib', 'report_date', 'date'])
          );
          const platform =
            parseString(getField(row, ['Platform', 'platform', 'Kanal', 'channel'])) ||
            'Unknown';
          const campaignId =
            parseString(getField(row, ['Campaign ID', 'campaign_id', 'id_campaign'])) ||
            `cmp_${idx}`;
          const campaignName =
            parseString(
              getField(row, ['Campaign Name', 'campaign_name', 'nama_campaign', 'Campaign'])
            ) || `Campaign ${campaignId}`;
          const objective = parseString(getField(row, ['Objective', 'objective']));

          const spend =
            parseNumber(
              getField(row, ['Spend Rp', 'spend_rp', 'spend', 'actual_spend'])
            ) ?? 0;
          const gmv =
            parseNumber(
              getField(row, ['GMV Ads Rp', 'gmv_ads_rp', 'gmv', 'revenue'])
            ) ?? 0;
          const orders =
            parseInteger(
              getField(row, [
                'Paid Order Ads',
                'paid_order_ads',
                'Paid Order',
                'paid_order',
                'Orders',
                'orders',
              ])
            ) ?? 0;
          const rawRoas = parseNumber(getField(row, ['ROAS', 'roas']));
          const roas =
            rawRoas !== null ? rawRoas : spend > 0 ? gmv / spend : 0;

          const impressions =
            parseInteger(getField(row, ['Impressions', 'impressions', 'impresi'])) ?? 0;
          const clicks =
            parseInteger(getField(row, ['Clicks', 'clicks', 'klik'])) ?? 0;

          const rawCtr = parseCtr(getField(row, ['CTR', 'ctr']));
          const ctr =
            rawCtr !== null
              ? rawCtr
              : impressions > 0
              ? (clicks / impressions) * 100
              : 0;

          // Compute real CPC from spend/clicks when clicks > 0 (raw CPC column in Shopee exports can store CPO)
          const rawCpc = parseNumber(getField(row, ['CPC Rp', 'cpc_rp', 'cpc']));
          const cpc =
            clicks > 0 ? spend / clicks : rawCpc !== null ? rawCpc : 0;

          const statusData = parseString(
            getField(row, ['Status Data', 'status_data', 'status'])
          );
          const evidenceUrl = parseString(
            getField(row, ['Link Bukti', 'link_bukti', 'evidence_url'])
          );
          const pulledAt = parseString(
            getField(row, ['Waktu Tarik WIB', 'waktu_tarik_wib', 'pulled_at'])
          );

          return {
            id: `${reportDate}_${platform.toLowerCase()}_${campaignId}_${idx}`,
            reportDate,
            platform,
            campaignId,
            campaignName,
            objective,
            spend,
            gmv,
            orders,
            roas,
            impressions,
            clicks,
            ctr,
            cpc,
            statusData,
            evidenceUrl,
            pulledAt,
          };
        }
      );

      allRecords.sort((a, b) => a.reportDate.localeCompare(b.reportDate));

      // Apply date bounds and channel filter
      const targetStart = activeDateBounds?.startDate || filters?.startDate;
      const targetEnd = activeDateBounds?.endDate || filters?.endDate;
      const filterChannel = filters?.channel;

      const filtered = allRecords.filter((rec) => {
        if (targetStart && rec.reportDate < targetStart) return false;
        if (targetEnd && rec.reportDate > targetEnd) return false;
        if (
          filterChannel &&
          filterChannel !== 'all' &&
          !rec.platform.toLowerCase().includes(filterChannel.toLowerCase()) &&
          !filterChannel.toLowerCase().includes(rec.platform.toLowerCase())
        ) {
          return false;
        }
        return true;
      });

      return {
        records: filtered,
        allRecords,
        totalRowCount: allRecords.length,
        isConnected: true,
      };
    } catch (err: unknown) {
      return {
        records: [],
        allRecords: [],
        totalRowCount: 0,
        isConnected: false,
        errorMessage:
          err instanceof Error ? err.message : 'Gagal menghubungi campaign_daily',
      };
    }
  }
}

/**
 * Sample campaign records ONLY used when the user explicitly activates
 * "Simulasi Preview" while campaign_daily table still has 0 rows.
 */
export function getSimulationCampaignRecords(): CampaignDailyRecord[] {
  return [
    {
      id: 'sim_1',
      reportDate: '2026-11-18',
      platform: 'Shopee',
      campaignId: 'SHP-101',
      campaignName: 'SHP_SEARCH_EXACT_SCENTPLUS_HERO_35ML',
      objective: 'GMV Max / Product Ads',
      spend: 12_500_000,
      gmv: 131_250_000,
      orders: 580,
      roas: 10.5,
      impressions: 420_000,
      clicks: 11_760,
      ctr: 2.8,
      cpc: 1063,
      statusData: 'Simulasi',
      evidenceUrl: null,
      pulledAt: null,
    },
    {
      id: 'sim_2',
      reportDate: '2026-11-18',
      platform: 'TikTok Shop',
      campaignId: 'TTK-204',
      campaignName: 'TTK_LIVE_GMV_MAX_BUNDLING_COUPLE_1111',
      objective: 'LIVE Shopping',
      spend: 8_400_000,
      gmv: 82_320_000,
      orders: 350,
      roas: 9.8,
      impressions: 510_000,
      clicks: 12_240,
      ctr: 2.4,
      cpc: 686,
      statusData: 'Simulasi',
      evidenceUrl: null,
      pulledAt: null,
    },
    {
      id: 'sim_3',
      reportDate: '2026-11-18',
      platform: 'Meta',
      campaignId: 'META-309',
      campaignName: 'META_CPAS_RETARGETING_ATC_7D_SHOPEE',
      objective: 'Catalog Sales (CPAS)',
      spend: 3_200_000,
      gmv: 35_840_000,
      orders: 160,
      roas: 11.2,
      impressions: 145_000,
      clicks: 4_060,
      ctr: 2.8,
      cpc: 788,
      statusData: 'Simulasi',
      evidenceUrl: null,
      pulledAt: null,
    },
    {
      id: 'sim_4',
      reportDate: '2026-11-18',
      platform: 'TikTok Shop',
      campaignId: 'TTK-215',
      campaignName: 'TTK_VIDEO_BROAD_COLD_TEST_HOOK_V4',
      objective: 'Product Shopping',
      spend: 6_800_000,
      gmv: 14_960_000,
      orders: 75,
      roas: 2.2,
      impressions: 480_000,
      clicks: 2_880,
      ctr: 0.6,
      cpc: 2361,
      statusData: 'Simulasi',
      evidenceUrl: null,
      pulledAt: null,
    },
    {
      id: 'sim_5',
      reportDate: '2026-11-18',
      platform: 'Meta',
      campaignId: 'META-312',
      campaignName: 'META_CPAS_BROAD_NEW_SCENT_LAUNCH',
      objective: 'Catalog Sales (CPAS)',
      spend: 5_500_000,
      gmv: 12_650_000,
      orders: 62,
      roas: 2.3,
      impressions: 210_000,
      clicks: 4_620,
      ctr: 2.2,
      cpc: 1190,
      statusData: 'Simulasi',
      evidenceUrl: null,
      pulledAt: null,
    },
    {
      id: 'sim_6',
      reportDate: '2026-11-18',
      platform: 'Shopee',
      campaignId: 'SHP-108',
      campaignName: 'SHP_DISCOVERY_SIMILAR_PRODUCTS_AUTO',
      objective: 'Discovery Ads',
      spend: 4_100_000,
      gmv: 26_650_000,
      orders: 130,
      roas: 6.5,
      impressions: 290_000,
      clicks: 4_640,
      ctr: 1.6,
      cpc: 884,
      statusData: 'Simulasi',
      evidenceUrl: null,
      pulledAt: null,
    },
  ];
}
