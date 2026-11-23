import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { TransactionEntity } from '#lib/modules/financial';

export interface MonthlyFinancialReportData {
  periodKey: string;
  totalIncome: number;
  totalExpense: number;
  categoryBreakdown: Array<{
    name: string;
    amount: number;
    colorHex?: string;
  }>;
  transactions: TransactionEntity[];
  userName?: string;
}

function formatRupiah(numericAmount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(numericAmount);
}

function formatReadableDate(dateInput: Date | string): string {
  const parsedDate = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  return parsedDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function translateTransactionType(type: string): string {
  switch (type) {
    case 'INCOME':
      return 'Pemasukan';
    case 'EXPENSE':
      return 'Pengeluaran';
    case 'TRANSFER':
      return 'Transfer Saldo';
    case 'DEBT_PAYMENT':
      return 'Cicilan Utang';
    default:
      return type;
  }
}

export function downloadMonthlyReportPdf(reportData: MonthlyFinancialReportData): void {
  const documentInstance = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = documentInstance.internal.pageSize.getWidth();
  const pageMargin = 14;
  const currentTimestamp = new Date().toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  // Header Title & Logo Accent
  documentInstance.setFillColor(201, 169, 106); // Luxury Gold Accent
  documentInstance.rect(pageMargin, 14, 4, 16, 'F');

  documentInstance.setFont('helvetica', 'bold');
  documentInstance.setFontSize(16);
  documentInstance.setTextColor(24, 24, 28);
  documentInstance.text('UangKu — Rekapitulasi Laporan Keuangan', pageMargin + 7, 21);

  documentInstance.setFont('helvetica', 'normal');
  documentInstance.setFontSize(9);
  documentInstance.setTextColor(110, 106, 118);
  documentInstance.text(
    `Periode Bulan: ${reportData.periodKey}   |   Waktu Cetak: ${currentTimestamp}${reportData.userName ? `   |   Akun: ${reportData.userName}` : ''}`,
    pageMargin + 7,
    27
  );

  // Section 1: Ringkasan Arus Kas (Summary Table)
  documentInstance.setFont('helvetica', 'bold');
  documentInstance.setFontSize(11);
  documentInstance.setTextColor(24, 24, 28);
  documentInstance.text('Ringkasan Arus Kas', pageMargin, 38);

  const netSurplusDeficit = reportData.totalIncome - reportData.totalExpense;
  const savingsRatioPercentage =
    reportData.totalIncome > 0
      ? Math.max(0, Math.round(((reportData.totalIncome - reportData.totalExpense) / reportData.totalIncome) * 100))
      : 0;

  autoTable(documentInstance, {
    startY: 42,
    head: [['Indikator Finansial', 'Nilai Realisasi']],
    body: [
      ['Total Pemasukan Arus Kas', `+${formatRupiah(reportData.totalIncome)}`],
      ['Total Pengeluaran & Beban Utang', `-${formatRupiah(reportData.totalExpense)}`],
      ['Surplus / Defisit Bersih (Net Cashflow)', formatRupiah(netSurplusDeficit)],
      ['Rasio Tabungan Terhadap Pemasukan', `${savingsRatioPercentage}%`]
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [201, 169, 106],
      textColor: [20, 17, 10],
      fontStyle: 'bold',
      fontSize: 9
    },
    styles: { fontSize: 8.5, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'right', fontStyle: 'bold' }
    },
    margin: { left: pageMargin, right: pageMargin },
    didParseCell: (cellHookData) => {
      if (cellHookData.section === 'body') {
        if (cellHookData.row.index === 0) {
          cellHookData.cell.styles.textColor = [16, 120, 70];
        } else if (cellHookData.row.index === 1) {
          cellHookData.cell.styles.textColor = [185, 45, 45];
        } else if (cellHookData.row.index === 2) {
          cellHookData.cell.styles.textColor = netSurplusDeficit >= 0 ? [16, 120, 70] : [185, 45, 45];
          cellHookData.cell.styles.fillColor = [250, 248, 242];
        }
      }
    }
  });

  let currentVerticalPosition = (documentInstance as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Section 2: Proporsi Pengeluaran per Kategori (jika ada)
  if (reportData.categoryBreakdown.length > 0) {
    documentInstance.setFont('helvetica', 'bold');
    documentInstance.setFontSize(11);
    documentInstance.setTextColor(24, 24, 28);
    documentInstance.text('Distribusi Pengeluaran Berdasarkan Kategori', pageMargin, currentVerticalPosition);

    const categoryRows = reportData.categoryBreakdown.map((categoryItem) => {
      const categoryPercentage =
        reportData.totalExpense > 0
          ? `${Math.round((categoryItem.amount / reportData.totalExpense) * 100)}%`
          : '0%';
      return [categoryItem.name, formatRupiah(categoryItem.amount), categoryPercentage];
    });

    autoTable(documentInstance, {
      startY: currentVerticalPosition + 3,
      head: [['Kategori Pengeluaran', 'Jumlah', 'Proporsi']],
      body: categoryRows,
      theme: 'striped',
      headStyles: {
        fillColor: [35, 35, 42],
        textColor: [242, 240, 234],
        fontStyle: 'bold',
        fontSize: 8.5
      },
      styles: { fontSize: 8, cellPadding: 2.5 },
      columnStyles: {
        1: { halign: 'right', fontStyle: 'bold' },
        2: { halign: 'center' }
      },
      margin: { left: pageMargin, right: pageMargin }
    });

    currentVerticalPosition = (documentInstance as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  // Section 3: Rincian Lengkap Mutasi Transaksi
  documentInstance.setFont('helvetica', 'bold');
  documentInstance.setFontSize(11);
  documentInstance.setTextColor(24, 24, 28);
  documentInstance.text('Rincian Mutasi Transaksi', pageMargin, currentVerticalPosition);

  const transactionRows = reportData.transactions.map((txItem, indexNumber) => [
    (indexNumber + 1).toString(),
    formatReadableDate(txItem.transactionDate),
    translateTransactionType(txItem.type),
    txItem.description,
    txItem.category?.name || '-',
    txItem.account?.name || '-',
    `${txItem.type === 'INCOME' ? '+' : '-'}${formatRupiah(txItem.amount)}`
  ]);

  autoTable(documentInstance, {
    startY: currentVerticalPosition + 3,
    head: [['No', 'Tanggal', 'Tipe', 'Deskripsi', 'Kategori', 'Rekening', 'Nominal']],
    body:
      transactionRows.length > 0
        ? transactionRows
        : [['-', '-', '-', 'Tidak ada transaksi pada periode ini', '-', '-', '-']],
    theme: 'striped',
    headStyles: {
      fillColor: [35, 35, 42],
      textColor: [242, 240, 234],
      fontStyle: 'bold',
      fontSize: 8
    },
    styles: { fontSize: 7.5, cellPadding: 2.2 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { cellWidth: 20 },
      2: { cellWidth: 22 },
      3: { cellWidth: 44 },
      4: { cellWidth: 24 },
      5: { cellWidth: 24 },
      6: { halign: 'right', fontStyle: 'bold', cellWidth: 28 }
    },
    margin: { left: pageMargin, right: pageMargin },
    didParseCell: (cellHookData) => {
      if (cellHookData.section === 'body' && cellHookData.column.index === 6) {
        const cellText = cellHookData.cell.text[0] || '';
        if (cellText.startsWith('+')) {
          cellHookData.cell.styles.textColor = [16, 120, 70];
        } else if (cellText.startsWith('-')) {
          cellHookData.cell.styles.textColor = [185, 45, 45];
        }
      }
    }
  });

  // Footer / Watermark
  const finalTablePosition = (documentInstance as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const pageHeight = documentInstance.internal.pageSize.getHeight();

  if (finalTablePosition + 15 < pageHeight) {
    documentInstance.setFont('helvetica', 'italic');
    documentInstance.setFontSize(8);
    documentInstance.setTextColor(140);
    documentInstance.text(
      'Dokumen ini dicetak otomatis oleh sistem UangKu Wealth Management dan sah tanpa tanda tangan basah.',
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    );
  }

  // Trigger browser download directly without window.print()
  documentInstance.save(`Laporan_Keuangan_UangKu_${reportData.periodKey}.pdf`);
}
