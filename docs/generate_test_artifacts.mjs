import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'))
const sourcePath = path.join(here, 'PENGUJIAN_STOK_BARANAG.md')
const markdown = fs.readFileSync(sourcePath, 'utf8')
const lines = markdown.split(/\r?\n/)
const modules = []
const questionnaire = []
let activeModule = null
let activeQuestionnaire = null

function cells(line) {
  return line.split('|').slice(1, -1).map((cell) => cell.trim())
}

for (let index = 0; index < lines.length; index += 1) {
  const line = lines[index]
  const moduleHeading = line.match(/^### (3\.\d+) (.+)$/)
  const questionnaireHeading = line.match(/^#### ([A-C])\. (.+)$/)
  if (moduleHeading) {
    activeModule = { heading: `${moduleHeading[1]} ${moduleHeading[2]}`, cases: [] }
    modules.push(activeModule)
    activeQuestionnaire = null
  } else if (questionnaireHeading) {
    activeQuestionnaire = { heading: `${questionnaireHeading[1]}. ${questionnaireHeading[2]}`, statements: [] }
    questionnaire.push(activeQuestionnaire)
    activeModule = null
  } else if (line.startsWith('|') && index > 0) {
    const row = cells(line)
    if (row.length === 4 && activeModule && /^[A-Z]+-\d+$/.test(row[0])) {
      activeModule.cases.push({ id: row[0], action: row[1], expected: row[2], status: row[3] })
    }
    if (row.length === 3 && activeQuestionnaire && /^[A-Z]\d+$/.test(row[0])) {
      activeQuestionnaire.statements.push({ id: row[0], statement: row[1] })
    }
  }
}

const xmlEscape = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&apos;')

function zipFiles(files, outputPath) {
  const crcTable = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let bit = 0; bit < 8; bit += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    crcTable[n] = c >>> 0
  }
  const crc32 = (buffer) => {
    let crc = 0xffffffff
    for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
    return (crc ^ 0xffffffff) >>> 0
  }
  const localParts = []
  const centralParts = []
  let offset = 0
  for (const [name, content] of Object.entries(files)) {
    const nameBytes = Buffer.from(name, 'utf8')
    const raw = Buffer.from(content, 'utf8')
    const compressed = zlib.deflateRawSync(raw)
    const checksum = crc32(raw)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0x0800, 6)
    local.writeUInt16LE(8, 8)
    local.writeUInt32LE(checksum, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(nameBytes.length, 26)
    localParts.push(local, nameBytes, compressed)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(8, 10)
    central.writeUInt32LE(checksum, 16)
    central.writeUInt32LE(compressed.length, 20)
    central.writeUInt32LE(raw.length, 24)
    central.writeUInt16LE(nameBytes.length, 28)
    central.writeUInt32LE(offset, 42)
    centralParts.push(central, nameBytes)
    offset += local.length + nameBytes.length + compressed.length
  }
  const centralDirectory = Buffer.concat(centralParts)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(Object.keys(files).length, 8)
  end.writeUInt16LE(Object.keys(files).length, 10)
  end.writeUInt32LE(centralDirectory.length, 12)
  end.writeUInt32LE(offset, 16)
  fs.writeFileSync(outputPath, Buffer.concat([...localParts, centralDirectory, end]))
}

function pptParagraph(text, { size = 1600, bold = false, color = '26364A' } = {}) {
  const value = xmlEscape(text)
  return `<a:p><a:pPr algn="l" marL="0" indent="0"><a:lnSpc><a:spcPct val="110000"/></a:lnSpc><a:spcAft><a:spcPts val="600"/></a:spcAft></a:pPr><a:r><a:rPr lang="id-ID" sz="${size}"${bold ? ' b="1"' : ''}><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="Aptos"/></a:rPr><a:t xml:space="preserve">${value}</a:t></a:r><a:endParaRPr lang="id-ID" sz="${size}"/></a:p>`
}

function pptTextShape(id, name, x, y, cx, cy, paragraphs, options = {}) {
  const fill = options.fill
    ? `<a:solidFill><a:srgbClr val="${options.fill}"/></a:solidFill>`
    : '<a:noFill/>'
  const line = options.line
    ? `<a:ln w="12700"><a:solidFill><a:srgbClr val="${options.line}"/></a:solidFill></a:ln>`
    : '<a:ln><a:noFill/></a:ln>'
  const body = paragraphs.map((paragraph) => typeof paragraph === 'string'
    ? pptParagraph(paragraph, options.text || {})
    : pptParagraph(paragraph.text, paragraph)).join('')
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xmlEscape(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${fill}${line}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="160000" rIns="160000" tIns="90000" bIns="70000" anchor="t"><a:spAutoFit/></a:bodyPr><a:lstStyle/>${body || '<a:p><a:endParaRPr lang="id-ID"/></a:p>'}</p:txBody></p:sp>`
}

function makeSlides() {
  const slides = []
  slides.push({
    title: 'STOK BARANAG',
    subtitle: 'Pengujian Black-Box & Evaluasi Kelayakan',
    paragraphs: [
      { text: 'Rencana pengujian tujuh modul aplikasi inventaris', size: 2200, color: 'FFFFFF' },
      { text: 'Instrumen ISO/IEC 25010: kesesuaian fungsional, usability, dan reliabilitas', size: 1600, color: 'DCEBFF' },
      { text: 'Status: kasus uji dan kuesioner belum dieksekusi', size: 1400, color: 'DCEBFF' },
    ],
    cover: true,
  })
  slides.push({
    title: 'Ruang lingkup & prasyarat',
    paragraphs: [
      'Black-box memeriksa masukan dan keluaran melalui UI, tanpa menguji kode internal.',
      'Modul: Dashboard; Pengelolaan Data Barang; Pengelolaan Kategori Barang; Barang Masuk; Barang Keluar; Pemantauan Stok; Pembuatan Laporan.',
      'Jalankan npm run dev dan login melalui layar demo. Login hanya simulasi UI.',
      'Muat ulang untuk mengembalikan data seed; semua perubahan hanya tersimpan selama sesi.',
      'Data seed: 8 barang, 179 unit, 5 transaksi. Kasus uji belum dijalankan.',
    ],
  })
  for (const module of modules) {
    const half = Math.ceil(module.cases.length / 2)
    for (let start = 0; start < module.cases.length; start += half) {
      const selected = module.cases.slice(start, start + half)
      const paragraphs = []
      for (const test of selected) {
        paragraphs.push({ text: `${test.id}  |  LANGKAH: ${test.action}`, size: 1450, bold: true, color: '1457A6' })
        paragraphs.push({ text: `HASIL: ${test.expected}`, size: 1300 })
        paragraphs.push({ text: `STATUS: ${test.status}`, size: 1100, color: '7A8797' })
        paragraphs.push({ text: '', size: 600 })
      }
      slides.push({ title: module.heading, subtitle: `Kasus ${start + 1}-${start + selected.length} dari ${module.cases.length}`, paragraphs })
    }
  }
  for (const section of questionnaire) {
    slides.push({
      title: section.heading,
      subtitle: 'Beri nilai 1 sampai 5 pada setiap pernyataan',
      paragraphs: section.statements.flatMap((item) => [
        { text: `${item.id}  |  ${item.statement}`, size: 1550, color: '26364A' },
        { text: 'Nilai:  1  2  3  4  5', size: 1200, color: '1457A6' },
      ]),
    })
  }
  slides.push({
    title: 'Skala, perhitungan & interpretasi',
    paragraphs: [
      'Skala: 1 Sangat Tidak Setuju; 2 Tidak Setuju; 3 Netral; 4 Setuju; 5 Sangat Setuju.',
      'Persentase per karakteristik = total nilai / (jumlah responden x 5 pernyataan x 5) x 100%.',
      'Skor keseluruhan menggunakan 15 pernyataan. Lengkapi jawaban kosong sebelum menghitung.',
      '81-100% Sangat layak | 61-80% Layak | 41-60% Cukup layak | 21-40% Kurang layak | 0-20% Tidak layak.',
      'Rentang tersebut adalah konvensi laporan ini, bukan ambang batas ISO. Jangan menyimpulkan hasil sebelum survei diisi.',
      'Kuesioner mengukur persepsi pengguna; bukan sertifikasi ISO/IEC 25010.',
    ],
  })
  slides.push({
    title: 'Catatan & batasan',
    paragraphs: [
      'CRUD kategori belum tersedia: pengujian kategori memeriksa tampilan serta pesan placeholder.',
      'Autentikasi tidak terhubung ke server; data hilang setelah halaman dimuat ulang.',
      'CSV diekspor di sisi browser; periksa file unduhan setelah pengujian laporan.',
      'Tiga karakteristik yang dipilih: kesesuaian fungsional, usability, dan reliabilitas (ISO/IEC 25010:2011).',
      'Instrumen ini merupakan adaptasi terbatas untuk prototype, bukan audit atau klaim kepatuhan penuh.',
    ],
  })
  return slides
}

function makePresentation() {
  const slideData = makeSlides()
  const files = {}
  const rels = (entries) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${entries}</Relationships>`
  const slideIds = slideData.map((_, index) => `<p:sldId id="${256 + index}" r:id="rId${index + 1}"/>`).join('')
  const slideOverrides = slideData.map((_, index) => `<Override PartName="/ppt/slides/slide${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')
  files['[Content_Types].xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>${slideOverrides}</Types>`
  files['_rels/.rels'] = rels('<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>')
  files['ppt/presentation.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId${slideData.length + 1}"/></p:sldMasterIdLst><p:sldIdLst>${slideIds}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000" type="wide"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:defPPr><a:defRPr lang="id-ID"/></a:defPPr></p:defaultTextStyle></p:presentation>`
  const presentationRels = slideData.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${index + 1}.xml"/>`).join('')
  files['ppt/_rels/presentation.xml.rels'] = rels(`${presentationRels}<Relationship Id="rId${slideData.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>`)
  files['ppt/slideMasters/slideMaster1.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld name="Master"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMap accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" bg1="lt1" bg2="lt2" tx1="dk1" tx2="dk2" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="1" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="3200" b="1"/></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="1600"/></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:defPPr><a:defRPr sz="1400"/></a:defPPr></p:otherStyle></p:txStyles></p:sldMaster>`
  files['ppt/slideMasters/_rels/slideMaster1.xml.rels'] = rels('<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>')
  files['ppt/slideLayouts/slideLayout1.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`
  files['ppt/slideLayouts/_rels/slideLayout1.xml.rels'] = rels('<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>')
  files['ppt/theme/theme1.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="StockBaranag"><a:themeElements><a:clrScheme name="StockPilot"><a:dk1><a:srgbClr val="17365D"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="26364A"/></a:dk2><a:lt2><a:srgbClr val="F3F7FC"/></a:lt2><a:accent1><a:srgbClr val="1769AA"/></a:accent1><a:accent2><a:srgbClr val="29A6D8"/></a:accent2><a:accent3><a:srgbClr val="3FA67A"/></a:accent3><a:accent4><a:srgbClr val="E0A32E"/></a:accent4><a:accent5><a:srgbClr val="7757B8"/></a:accent5><a:accent6><a:srgbClr val="D35B5B"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Aptos"><a:majorFont><a:latin typeface="Aptos Display"/></a:majorFont><a:minorFont><a:latin typeface="Aptos"/></a:minorFont></a:fontScheme><a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="accent1"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="accent1"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="lt1"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`
  slideData.forEach((slide, index) => {
    const shapeTreeStart = '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
    const cover = Boolean(slide.cover)
    const header = pptTextShape(2, 'Title', 480000, 280000, 11280000, cover ? 1120000 : 930000,
      [{ text: slide.title, size: cover ? 3800 : 2700, bold: true, color: cover ? 'FFFFFF' : '17365D' }])
    const subtitle = slide.subtitle
      ? pptTextShape(3, 'Subtitle', 510000, cover ? 1430000 : 1050000, 11000000, 640000,
        [{ text: slide.subtitle, size: cover ? 2100 : 1300, color: cover ? 'DCEBFF' : '52708D' }])
      : ''
    const bodyY = cover ? 2600000 : 1700000
    const body = pptTextShape(4, 'Content', 500000, bodyY, 11200000, 4800000, slide.paragraphs, { text: { size: 1550 } })
    const accent = pptTextShape(5, 'Accent', 0, 0, 12192000, 90000, [], { fill: cover ? '20A4D8' : '1769AA' })
    const footer = pptTextShape(6, 'Footer', 10100000, 6400000, 1800000, 300000,
      [{ text: `${index + 1} / ${slideData.length}`, size: 1000, color: cover ? 'DCEBFF' : '7A8797' }])
    const background = cover
      ? '<p:bg><p:bgPr><a:solidFill><a:srgbClr val="17365D"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>'
      : '<p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>'
    files[`ppt/slides/slide${index + 1}.xml`] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">${background}<p:cSld><p:spTree>${shapeTreeStart}${accent}${header}${subtitle}${body}${footer}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`
    files[`ppt/slides/_rels/slide${index + 1}.xml.rels`] = rels('<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>')
  })
  files['docProps/core.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Pengujian Stok Baranag</dc:title><dc:subject>Black-box dan evaluasi ISO/IEC 25010</dc:subject><dc:creator>OpenAI</dc:creator></cp:coreProperties>`
  files['[Content_Types].xml'] = files['[Content_Types].xml'].replace('</Types>', '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>')
  zipFiles(files, path.join(here, 'PENGUJIAN_STOK_BARANAG.pptx'))
  return slideData
}

function wrapText(text, maxChars) {
  const words = String(text).replaceAll('`', '').replace(/\*\*/g, '').split(/\s+/).filter(Boolean)
  const result = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (candidate.length > maxChars && line) {
      result.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) result.push(line)
  return result.length ? result : ['']
}

function pdfEscape(text) {
  return String(text).replace(/[^\x20-\x7e]/g, '?').replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)')
}

function makePdf() {
  const pages = []
  let current = []
  let currentTitle = 'STOK BARANAG'
  let y = 735
  const addPage = (title = '') => {
    if (current.length) pages.push({ title: currentTitle, ops: current })
    currentTitle = title || 'STOK BARANAG'
    current = []
    y = 735
  }
  const drawText = (text, size = 9, font = 'F1', color = '26364A', x = 48) => {
    current.push(`BT /${font} ${size} Tf ${color} rg ${x} ${y} Td (${pdfEscape(text)}) Tj ET`)
    y -= size + 4
  }
  const paragraph = (text, size = 9, color = '26364A', maxChars = 96) => {
    for (const line of wrapText(text, maxChars)) {
      if (y < 55) addPage(currentTitle)
      drawText(line, size, 'F1', color)
    }
  }
  const heading = (text, level = 2) => {
    if (level <= 3 && current.length) addPage(text)
    if (y < 90) addPage(text)
    drawText(text, level === 2 ? 17 : 12, 'F2', '17365D')
    y -= 3
  }
  let coverStarted = false
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line) continue
    if (line === '# Laporan Pengujian Sistem') {
      if (!coverStarted) {
        drawText('LAPORAN PENGUJIAN SISTEM', 13, 'F2', '20A4D8')
        y -= 34
        drawText('STOK BARANAG', 29, 'F2', '17365D')
        y -= 8
        drawText('PENGUJIAN BLACK-BOX', 16, 'F2', '1769AA')
        drawText('& EVALUASI KELAYAKAN', 16, 'F2', '1769AA')
        y -= 10
        coverStarted = true
      }
      continue
    }
    if (/^## /.test(line)) {
      heading(line.replace(/^## /, ''), 2)
      continue
    }
    if (/^### /.test(line)) {
      heading(line.replace(/^### /, ''), 3)
      continue
    }
    if (/^#### /.test(line)) {
      heading(line.replace(/^#### /, ''), 4)
      continue
    }
    if (line.startsWith('|')) {
      const tableRows = []
      while (index < lines.length && lines[index].trim().startsWith('|')) {
        const row = cells(lines[index].trim())
        if (!row.every((value) => /^:?-{2,}:?$/.test(value))) tableRows.push(row)
        index += 1
      }
      index -= 1
      if (tableRows.length < 2) continue
      const headerRow = tableRows[0]
      for (const row of tableRows.slice(1)) {
        if (row.length === 4 && /^[A-Z]+-\d+$/.test(row[0])) {
          if (y < 150) addPage(currentTitle)
          drawText(row[0], 10, 'F2', '1769AA')
          paragraph(`Langkah: ${row[1]}`, 8.5, '26364A', 105)
          paragraph(`Harapan: ${row[2]}`, 8.5, '26364A', 105)
          drawText(`Status: ${row[3]}`, 8, 'F1', '7A8797')
          y -= 7
        } else if (row.length === 3 && /^[A-Z]\d+$/.test(row[0])) {
          drawText(`${row[0]}  ${row[1]}`, 9, 'F1', '26364A')
          drawText('Nilai (1-5):  ____', 8, 'F1', '7A8797')
          y -= 3
        } else {
          paragraph(row.join(' | '), 8.5, '26364A', 104)
        }
      }
      continue
    }
    const clean = line.replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, '').replaceAll('**', '').replaceAll('`', '')
    paragraph(clean, 9, '26364A', 100)
  }
  if (current.length) pages.push({ title: currentTitle, ops: current })

  const objects = []
  const addObject = (value) => { objects.push(value); return objects.length }
  const catalogId = addObject('')
  const pagesId = addObject('')
  const fontRegularId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  const fontBoldId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
  const pageRefs = []
  for (let index = 0; index < pages.length; index += 1) {
    const page = pages[index]
    const headerText = pdfEscape(`STOK BARANAG  |  ${page.title}`)
    const content = [
      'q 0.09 0.22 0.36 rg 0 800 595 42 re f Q',
      `BT /F2 9 Tf 1 1 1 rg 48 816 Td (${headerText}) Tj ET`,
      ...page.ops,
      'BT /F1 8 Tf 0.45 0.51 0.58 rg 48 28 Td (Dokumen rencana - kasus belum dieksekusi) Tj ET',
      `BT /F1 8 Tf 0.45 0.51 0.58 rg 530 28 Td (${index + 1}/${pages.length}) Tj ET`,
    ].join('\n')
    const stream = Buffer.from(content, 'ascii')
    const streamId = addObject(`<< /Length ${stream.length} >>\nstream\n${content}\nendstream`)
    const pageId = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${streamId} 0 R >>`)
    pageRefs.push(`${pageId} 0 R`)
  }
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`
  objects[pagesId - 1] = `<< /Type /Pages /Count ${pageRefs.length} /Kids [${pageRefs.join(' ')}] >>`
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'))
    pdf += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`
  }
  const xrefOffset = Buffer.byteLength(pdf, 'ascii')
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let index = 1; index < offsets.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  fs.writeFileSync(path.join(here, 'PENGUJIAN_STOK_BARANAG.pdf'), pdf, 'ascii')
  return { pageCount: pages.length, parsedModules: modules.length, testCount: modules.reduce((sum, module) => sum + module.cases.length, 0), questionnaireCount: questionnaire.reduce((sum, group) => sum + group.statements.length, 0) }
}

const slides = makePresentation()
const summary = makePdf()
if (modules.length !== 7 || summary.testCount !== 28 || questionnaire.length !== 3 || summary.questionnaireCount !== 15) {
  throw new Error(`Laporan tidak lengkap: ${JSON.stringify(summary)}`)
}
console.log(`Generated ${summary.testCount} cases across ${summary.parsedModules} modules, ${summary.questionnaireCount} survey statements, ${summary.pageCount} PDF pages, ${slides.length} PPTX slides.`)
