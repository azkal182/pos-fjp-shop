import { Document, Page, View, Text } from "@react-pdf/renderer"
import { PDF_PAGE_SIZE_F4, shared, COLORS, formatRp } from "@/lib/pdf/styles"
import { PdfHeader } from "@/lib/pdf/PdfHeader"
import { PdfFooter } from "@/lib/pdf/PdfFooter"
import type { AssetReport } from "../types/report.types"

interface AssetReportPdfProps {
  data: AssetReport
  storeName: string
  storeAddress?: string
  storePhone?: string
  logoUrl?: string
}

export function AssetReportPdf({
  data,
  storeName,
  storeAddress,
  storePhone,
  logoUrl,
}: AssetReportPdfProps) {
  return (
    <Document
      title={`Laporan Assets — ${storeName}`}
      author={storeName}
      subject="Laporan Assets Produk"
    >
      <Page size={PDF_PAGE_SIZE_F4} style={shared.page}>
        <PdfHeader
          storeName={storeName}
          storeAddress={storeAddress}
          storePhone={storePhone}
          logoUrl={logoUrl}
          title="Laporan Assets"
          subtitle="Rekap Stok & Nilai Asset Produk Saat Ini"
        />

        {/* Summary cards */}
        <View style={shared.summaryRow}>
          <View style={shared.summaryCard}>
            <Text style={shared.summaryCardLabel}>Total Produk</Text>
            <Text style={shared.summaryCardValue}>{data.totalProducts.toLocaleString("id-ID")}</Text>
            <Text style={shared.summaryCardSub}>
              Total Qty: {data.totalAssetQty.toLocaleString("id-ID")}
              {data.totalReservedQty > 0 ? ` (${data.totalReservedQty.toLocaleString("id-ID")} pending)` : ""}
            </Text>
          </View>
          <View style={[shared.summaryCard, { borderLeftColor: COLORS.secondary }]}>
            <Text style={shared.summaryCardLabel}>Nilai Asset (Harga Beli)</Text>
            <Text style={[shared.summaryCardValue, { color: COLORS.accent }]}>
              {formatRp(data.totalAssetBuyValue)}
            </Text>
            <Text style={shared.summaryCardSub}>Modal stok saat ini</Text>
          </View>
          <View style={[shared.summaryCard, { borderLeftColor: COLORS.success }]}>
            <Text style={shared.summaryCardLabel}>Nilai Asset (Harga Jual)</Text>
            <Text style={[shared.summaryCardValue, { color: COLORS.success }]}>
              {formatRp(data.totalAssetSellValue)}
            </Text>
            <Text style={shared.summaryCardSub}>Estimasi nilai jual</Text>
          </View>
          <View style={[shared.summaryCard, { borderLeftColor: COLORS.primary }]}>
            <Text style={shared.summaryCardLabel}>Potensi Profit</Text>
            <Text style={[shared.summaryCardValue, { color: COLORS.primary }]}>
              {formatRp(data.potentialProfit)}
            </Text>
            <Text style={shared.summaryCardSub}>Selisih nilai jual & beli</Text>
          </View>
        </View>

        {/* Tabel detail asset */}
        <Text style={shared.sectionTitle}>Rincian Asset Produk</Text>
        <View style={shared.table}>
          {/* Header */}
          <View style={shared.tableHeader} fixed>
            <Text style={[shared.tableHeaderCell, { flex: 0.5 }]}>No</Text>
            <Text style={[shared.tableHeaderCell, { flex: 2.5 }]}>Produk</Text>
            <Text style={[shared.tableHeaderCell, { flex: 1, textAlign: "center" }]}>Status</Text>
            <Text style={[shared.tableHeaderCell, { flex: 1.2, textAlign: "right" }]}>Jml Asset</Text>
            <Text style={[shared.tableHeaderCell, { flex: 1.4, textAlign: "right" }]}>Harga Beli</Text>
            <Text style={[shared.tableHeaderCell, { flex: 1.4, textAlign: "right" }]}>Harga Jual</Text>
            <Text style={[shared.tableHeaderCell, { flex: 1.6, textAlign: "right" }]}>Nilai (Beli)</Text>
            <Text style={[shared.tableHeaderCell, { flex: 1.6, textAlign: "right" }]}>Nilai (Jual)</Text>
          </View>

          {/* Rows */}
          {data.items.map((item, i) => (
            <View
              key={item.productId}
              style={[shared.tableRow, i % 2 === 1 ? shared.tableRowAlt : {}]}
              wrap={false}
            >
              <Text style={[shared.tableCellMuted, { flex: 0.5 }]}>{i + 1}</Text>
              <View style={{ flex: 2.5, paddingRight: 4 }}>
                <Text style={shared.tableCellBold}>{item.productName}</Text>
                <Text style={[shared.tableCellMuted, { fontSize: 7 }]}>
                  {item.categoryName} · {item.productCode}
                </Text>
              </View>
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                <Text
                  style={[
                    shared.badge,
                    item.isActive ? shared.badgeGreen : shared.badgeGray,
                  ]}
                >
                  {item.isActive ? "Aktif" : "Nonaktif"}
                </Text>
              </View>
              <View style={{ flex: 1.2, alignItems: "flex-end" }}>
                <Text style={shared.tableCellBold}>
                  {item.stock.toLocaleString("id-ID")} {item.unit}
                </Text>
                {item.reservedStock > 0 && (
                  <Text style={{ fontSize: 6.5, color: COLORS.warning }}>
                    Pending: {item.reservedStock.toLocaleString("id-ID")}
                  </Text>
                )}
              </View>
              <Text style={[shared.tableCell, shared.tableCellRight, { flex: 1.4 }]}>
                {formatRp(item.buyPrice)}
              </Text>
              <Text style={[shared.tableCell, shared.tableCellRight, { flex: 1.4 }]}>
                {formatRp(item.sellPrice)}
              </Text>
              <Text style={[shared.tableCell, shared.tableCellRight, { flex: 1.6 }]}>
                {formatRp(item.totalAssetBuy)}
              </Text>
              <Text
                style={[
                  shared.tableCellBold,
                  shared.tableCellRight,
                  { flex: 1.6, color: COLORS.success },
                ]}
              >
                {formatRp(item.totalAssetSell)}
              </Text>
            </View>
          ))}

          {/* Total row */}
          <View style={shared.tableTotalRow} wrap={false}>
            <Text style={[shared.tableTotalCell, { flex: 4 }]}>TOTAL</Text>
            <Text style={[shared.tableTotalCell, shared.tableCellRight, { flex: 1.2 }]}>
              {data.totalAssetQty.toLocaleString("id-ID")}
            </Text>
            <Text style={[shared.tableTotalCell, { flex: 2.8 }]} />
            <Text style={[shared.tableTotalCell, shared.tableCellRight, { flex: 1.6 }]}>
              {formatRp(data.totalAssetBuyValue)}
            </Text>
            <Text
              style={[
                shared.tableTotalCell,
                shared.tableCellRight,
                { flex: 1.6, color: COLORS.success },
              ]}
            >
              {formatRp(data.totalAssetSellValue)}
            </Text>
          </View>
        </View>

        {/* Catatan metodologi */}
        <View
          style={{
            backgroundColor: "#f8fafc",
            borderRadius: 4,
            padding: 10,
            borderWidth: 0.5,
            borderColor: COLORS.border,
            marginTop: 8,
          }}
          wrap={false}
        >
          <Text
            style={{
              fontSize: 8,
              fontFamily: "Helvetica-Bold",
              color: COLORS.secondary,
              marginBottom: 4,
            }}
          >
            Catatan Metodologi
          </Text>
          <Text style={{ fontSize: 7.5, color: COLORS.muted, lineHeight: 1.5 }}>
            • Jumlah Asset: Stok fisik penuh saat ini (termasuk stok dalam proses penjualan/pending yang belum dikonfirmasi).{"\n"}
            • Nilai Asset (Harga Beli): Jumlah Asset × Harga Beli produk saat ini.{"\n"}
            • Nilai Asset (Harga Jual): Jumlah Asset × Harga Jual produk saat ini.
          </Text>
        </View>

        <PdfFooter storeName={storeName} note="Laporan assets per tanggal cetak" />
      </Page>
    </Document>
  )
}
