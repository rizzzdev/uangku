import { json, type RequestHandler } from '@sveltejs/kit';
import { container } from '#lib/container';

/**
 * Dedicated Dashboard Aggregation Endpoint (Anti N+1 Architecture)
 * Single Roundtrip Batch Aggregation: Menghasilkan seluruh metrik ringkasan,
 * saldo akun, transaksi mutasi terbaru, dan alokasi pos anggaran dalam 1 query batch terpadu.
 */
export const GET: RequestHandler = async ({ url }) => {
  const periodKey = url.searchParams.get('period') || '2026-11';

  try {
    const dashboardMetrics = await container.financialService.getDashboardMetrics(periodKey);

    return json(
      {
        success: true,
        data: {
          periodKey,
          ...dashboardMetrics
        },
        timestamp: new Date().toISOString()
      },
      {
        headers: {
          'Cache-Control': 'private, no-cache',
          'X-Aggregation-Strategy': 'single-pass-batch'
        }
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal memuat agregasi dashboard.';
    return json(
      {
        success: false,
        errorMessage: message
      },
      { status: 400 }
    );
  }
};
