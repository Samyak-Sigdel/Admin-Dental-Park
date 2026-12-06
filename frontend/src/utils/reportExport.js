// Builds PDF and Excel files from a report object made by the Reports page:
// {
//   title, periodLabel, generatedOn, filenameBase,
//   summary:    [{ label, value, money }],
//   breakdowns: [{ title, headers: [a, b], rows: [[name, amount], ...] }],
//   columns:    [{ header, key, width, money }],
//   rows:       [{ ...values by key, bold? }],
// }
// jspdf, jspdf-autotable and exceljs are loaded only when an export button is clicked.

const formatMoney = (value) =>
  Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const exportReportPdf = async (report) => {
  const [{ jsPDF }, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const autoTable = autoTableModule.default

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  const teal = [13, 148, 136]
  let y = 40

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('Dental Park', 40, y)
  y += 20
  doc.setFontSize(13)
  doc.text(report.title, 40, y)
  y += 16
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`Period (B.S.): ${report.periodLabel}`, 40, y)
  y += 14
  doc.text(`Generated on (B.S.): ${report.generatedOn}`, 40, y)
  y += 16

  if (report.summary.length) {
    autoTable(doc, {
      startY: y,
      head: [['Summary', 'Value']],
      body: report.summary.map((s) => [s.label, s.money ? `NPR ${formatMoney(s.value)}` : String(s.value)]),
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: teal },
      columnStyles: { 1: { halign: 'right' } },
      tableWidth: 320,
      margin: { left: 40, right: 40 },
    })
    y = doc.lastAutoTable.finalY + 16
  }

  report.breakdowns.forEach((b) => {
    if (!b.rows.length) return
    autoTable(doc, {
      startY: y,
      head: [[b.headers[0], b.headers[1]]],
      body: b.rows.map(([name, amount]) => [String(name), `NPR ${formatMoney(amount)}`]),
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [71, 85, 105] },
      columnStyles: { 1: { halign: 'right' } },
      tableWidth: 320,
      margin: { left: 40, right: 40 },
    })
    y = doc.lastAutoTable.finalY + 16
  })

  if (report.rows.length) {
    const columnStyles = {}
    report.columns.forEach((c, i) => {
      if (c.money) columnStyles[i] = { halign: 'right' }
    })
    autoTable(doc, {
      startY: y,
      head: [report.columns.map((c) => c.header)],
      body: report.rows.map((r) => report.columns.map((c) => (c.money ? formatMoney(r[c.key]) : String(r[c.key] ?? '')))),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: teal },
      columnStyles,
      margin: { left: 40, right: 40 },
      didParseCell: (data) => {
        if (data.section === 'body' && report.rows[data.row.index]?.bold) data.cell.styles.fontStyle = 'bold'
      },
    })
  } else {
    doc.setFontSize(10)
    doc.text('No records found in this period.', 40, y + 10)
  }

  const pages = doc.getNumberOfPages()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  doc.setFontSize(8)
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i)
    doc.text(`Page ${i} of ${pages}`, pageWidth - 40, pageHeight - 20, { align: 'right' })
  }

  doc.save(`${report.filenameBase}.pdf`)
}

export const exportReportExcel = async (report) => {
  const excelModule = await import('exceljs')
  const ExcelJS = excelModule.default || excelModule

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Dental Park'
  const sheet = workbook.addWorksheet('Report')

  // First column is also used for summary labels, so keep it wide enough
  sheet.columns = report.columns.map((c, i) => ({ width: i === 0 ? Math.max(c.width || 16, 28) : c.width || 16 }))

  const bold = (row) => {
    row.font = { bold: true }
  }

  bold(sheet.addRow(['Dental Park']))
  bold(sheet.addRow([report.title]))
  sheet.addRow([`Period (B.S.): ${report.periodLabel}`])
  sheet.addRow([`Generated on (B.S.): ${report.generatedOn}`])
  sheet.addRow([])

  if (report.summary.length) {
    bold(sheet.addRow(['Summary']))
    report.summary.forEach((s) => {
      const row = sheet.addRow([s.label, s.value])
      if (s.money) row.getCell(2).numFmt = '#,##0.00'
    })
    sheet.addRow([])
  }

  report.breakdowns.forEach((b) => {
    if (!b.rows.length) return
    bold(sheet.addRow([b.title]))
    bold(sheet.addRow(b.headers))
    b.rows.forEach(([name, amount]) => {
      const row = sheet.addRow([name, amount])
      row.getCell(2).numFmt = '#,##0.00'
    })
    sheet.addRow([])
  })

  if (report.rows.length) {
    const header = sheet.addRow(report.columns.map((c) => c.header))
    header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    header.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D9488' } }
    })
    report.rows.forEach((r) => {
      const row = sheet.addRow(report.columns.map((c) => (c.money ? Number(r[c.key] || 0) : r[c.key] ?? '')))
      report.columns.forEach((c, i) => {
        if (c.money) row.getCell(i + 1).numFmt = '#,##0.00'
      })
      if (r.bold) row.font = { bold: true }
    })
  } else {
    sheet.addRow(['No records found in this period.'])
  }

  const buffer = await workbook.xlsx.writeBuffer()
  downloadBlob(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${report.filenameBase}.xlsx`
  )
}