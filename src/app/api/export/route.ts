import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import pool from '@/lib/db';
import puppeteer from 'puppeteer';

interface AspirasiRow {
  id: number;
  judul: string;
  nama_siswa: string;
  kelas: string;
  nama_kategori: string;
  status: string;
  tingkat_urgensi: string;
  tanggal_pengaduan: string | Date;
  persentase_progres: number | null;
  jumlah_umpan_balik: number;
  deskripsi: string;
  lokasi: string | null;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: hanya admin yang dapat mengekspor data' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const orientation = searchParams.get('orientation') || 'portrait';
    const format = searchParams.get('format') || 'html';
    const status    = searchParams.get('status');
    const kategoriId= searchParams.get('kategori_id');
    const bulan     = searchParams.get('bulan');
    const tahun     = searchParams.get('tahun');
    const urgensi   = searchParams.get('urgensi');
    const search    = searchParams.get('search');

    let query = `
      SELECT
        a.id, a.judul, a.deskripsi, a.lokasi,
        a.status, a.tingkat_urgensi, a.tanggal_pengaduan,
        u.nama_lengkap AS nama_siswa, u.kelas,
        k.nama_kategori,
        COUNT(DISTINCT ub.id) AS jumlah_umpan_balik,
        MAX(p.persentase)     AS persentase_progres
      FROM aspirasi a
      LEFT JOIN users               u  ON a.user_id    = u.id
      LEFT JOIN kategori            k  ON a.kategori_id= k.id
      LEFT JOIN umpan_balik         ub ON a.id         = ub.aspirasi_id
      LEFT JOIN progres_perbaikan   p  ON a.id         = p.aspirasi_id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (status     && status     !== 'all') { query += ' AND a.status = ?';           params.push(status); }
    if (kategoriId && kategoriId !== 'all') { query += ' AND a.kategori_id = ?';      params.push(parseInt(kategoriId)); }
    if (bulan && bulan !== 'all' && tahun && tahun !== 'all') {
      query += ' AND MONTH(a.tanggal_pengaduan) = ? AND YEAR(a.tanggal_pengaduan) = ?';
      params.push(parseInt(bulan), parseInt(tahun));
    } else if (tahun && tahun !== 'all') {
      query += ' AND YEAR(a.tanggal_pengaduan) = ?'; params.push(parseInt(tahun));
    }
    if (urgensi && urgensi !== 'all') { query += ' AND a.tingkat_urgensi = ?'; params.push(urgensi); }
    if (search) {
      query += ' AND (a.judul LIKE ? OR u.nama_lengkap LIKE ? OR k.nama_kategori LIKE ?)';
      const sp = `%${search}%`;
      params.push(sp, sp, sp);
    }
    query += ' GROUP BY a.id ORDER BY a.tanggal_pengaduan DESC';

    const [rows] = await pool.query(query, params);
    const data = rows as AspirasiRow[];

    const BULAN_NAMES = ['Januari','Februari','Maret','April','Mei','Juni',
                         'Juli','Agustus','September','Oktober','November','Desember'];
    const filterParts: string[] = [];
    if (status     && status     !== 'all') filterParts.push(`Status: ${statusLabel(status)}`);
    if (urgensi    && urgensi    !== 'all') filterParts.push(`Urgensi: ${urgensiLabel(urgensi)}`);
    if (bulan      && bulan      !== 'all') filterParts.push(`Bulan: ${BULAN_NAMES[parseInt(bulan)-1]}`);
    if (tahun      && tahun      !== 'all') filterParts.push(`Tahun: ${tahun}`);
    if (search) filterParts.push(`Kata kunci: "${search}"`);

    if (kategoriId && kategoriId !== 'all' && data.length > 0) {
      filterParts.push(`Kategori: ${data[0].nama_kategori}`);
    } else if (kategoriId && kategoriId !== 'all') {
      filterParts.push(`Kategori ID: ${kategoriId}`);
    }

    if (format === 'pdf') {
      return await generatePDF_Puppeteer(data, filterParts, orientation);
    } else {
      return generateHTML(data, filterParts, orientation);
    }

  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Gagal mengekspor data' }, { status: 500 });
  }
}

function fmtDate(v: string | Date | null | undefined): string {
  if (!v) return '-';
  const d = new Date(v);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function fmtDateLong(v: string | Date | null | undefined): string {
  if (!v) return '-';
  const d = new Date(v);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}
function statusLabel(s: string): string {
  return ({ pending:'Pending', diproses:'Diproses', selesai:'Selesai', ditolak:'Ditolak' }[s] ?? s);
}
function urgensiLabel(u: string): string {
  return ({ rendah:'Rendah', sedang:'Sedang', tinggi:'Tinggi' }[u] ?? u);
}
function esc(s: string | null | undefined): string {
  if (!s) return '-';
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function generatePDF_Puppeteer(data: AspirasiRow[], filterParts: string[], orientation: string): Promise<NextResponse> {
  const html = generateHTMLContent(data, filterParts, orientation, true);
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    const isLandscape = orientation === 'landscape';
    const pdfBuffer = await page.pdf({
      format: 'A4',
      landscape: isLandscape,
      margin: {
        top: '15mm',
        right: '12mm',
        bottom: '15mm',
        left: '12mm'
      },
      printBackground: true,
      preferCSSPageSize: false
    });
    
    await browser.close();
    
    const filename = `Laporan-Aspirasi-${new Date().toISOString().slice(0,10)}.pdf`;
    
    return new NextResponse(Buffer.from(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    await browser.close();
    throw error;
  }
}

function generateHTML(data: AspirasiRow[], filterParts: string[], orientation: string): NextResponse {
  const html = generateHTMLContent(data, filterParts, orientation, false);
  
  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': `inline; filename="Laporan-Aspirasi-${new Date().toISOString().slice(0,10)}.html"`,
    },
  });
}

function generateHTMLContent(data: AspirasiRow[], filterParts: string[], orientation: string, forPDF: boolean): string {
  const now    = new Date();
  const nowStr = fmtDateLong(now);

  const totalPending  = data.filter(d => d.status === 'pending').length;
  const totalDiproses = data.filter(d => d.status === 'diproses').length;
  const totalSelesai  = data.filter(d => d.status === 'selesai').length;
  const totalDitolak  = data.filter(d => d.status === 'ditolak').length;
  const totalTinggi   = data.filter(d => d.tingkat_urgensi === 'tinggi').length;
  const totalSedang   = data.filter(d => d.tingkat_urgensi === 'sedang').length;
  const totalRendah   = data.filter(d => d.tingkat_urgensi === 'rendah').length;
  const avgProgress   = data.length
    ? Math.round(data.reduce((s,d) => s+(d.persentase_progres??0),0)/data.length)
    : 0;
  const selesaiPct    = data.length ? Math.round((totalSelesai/data.length)*100) : 0;

  const isLandscape = orientation === 'landscape';

  const pBar = (pct: number) => {
    const w = Math.min(pct ?? 0, 100);
    return `
      <div style="display:flex;align-items:center;gap:4px;">
        <div style="flex:1;height:5px;background:#e5e7eb;border-radius:2px;overflow:hidden;border:1px solid #d1d5db;">
          <div style="width:${w}%;height:100%;background:#374151;"></div>
        </div>
        <span style="font-size:9px;color:#6b7280;white-space:nowrap;min-width:32px;text-align:right;font-family:monospace;">${w}%</span>
      </div>`;
  };

  const tableRows = data.length === 0
    ? `<tr><td colspan="9" style="text-align:center;padding:24px;color:#9ca3af;font-style:italic;">Tidak ada data yang sesuai dengan filter</td></tr>`
    : data.map((row, i) => {
        const even = i % 2 === 0;
        return `
        <tr style="background:${even?'#ffffff':'#f9fafb'};">
          <td style="padding:8px 6px;text-align:center;color:#6b7280;font-size:10px;border-right:1px solid #e5e7eb;">${i+1}</td>
          <td style="padding:8px 8px;font-size:10px;color:#374151;white-space:nowrap;border-right:1px solid #e5e7eb;">${fmtDate(row.tanggal_pengaduan)}</td>
          <td style="padding:8px 8px;border-right:1px solid #e5e7eb;">
            <div style="font-size:10.5px;font-weight:600;color:#111827;line-height:1.3;max-width:200px;">${esc(row.judul)}</div>
            <div style="font-size:8.5px;color:#9ca3af;margin-top:2px;">ID: ${row.id}</div>
          </td>
          <td style="padding:8px 8px;border-right:1px solid #e5e7eb;">
            <div style="font-size:10px;font-weight:600;color:#1f2937;">${esc(row.nama_siswa)}</div>
            <div style="font-size:9px;color:#6b7280;margin-top:1px;">${esc(row.kelas)}</div>
          </td>
          <td style="padding:8px 8px;font-size:10px;color:#374151;border-right:1px solid #e5e7eb;">${esc(row.nama_kategori)}</td>
          <td style="padding:8px 8px;text-align:center;border-right:1px solid #e5e7eb;">
            <span style="padding:3px 8px;border:1px solid #d1d5db;border-radius:3px;font-size:9px;font-weight:600;white-space:nowrap;background:#f9fafb;color:#374151;">${urgensiLabel(row.tingkat_urgensi)}</span>
          </td>
          <td style="padding:8px 8px;text-align:center;border-right:1px solid #e5e7eb;">
            <span style="padding:3px 8px;border:1px solid #d1d5db;border-radius:3px;font-size:9px;font-weight:600;white-space:nowrap;background:#f9fafb;color:#374151;">${statusLabel(row.status)}</span>
          </td>
          <td style="padding:8px 10px;min-width:85px;border-right:1px solid #e5e7eb;">${pBar(row.persentase_progres ?? 0)}</td>
          <td style="padding:8px 8px;text-align:center;font-size:10px;color:#374151;">${row.jumlah_umpan_balik ?? 0}</td>
        </tr>`;
      }).join('');

  const filterHTML = filterParts.length > 0
    ? filterParts.map(f => `<span style="display:inline-block;background:#f3f4f6;border:1px solid #d1d5db;color:#374151;padding:3px 10px;margin:2px 4px 2px 0;border-radius:3px;font-size:10px;font-weight:500;">${esc(f)}</span>`).join('')
    : `<span style="color:#9ca3af;font-size:10px;font-style:italic;">Menampilkan semua data tanpa filter</span>`;

  const pageSize = isLandscape ? 'A4 landscape' : 'A4 portrait';
  const maxWidth = isLandscape ? '1000px' : '750px';

  const actionBarHTML = forPDF ? '' : `
  <!-- Action bar -->
  <div class="action-bar">
    <span class="action-bar-title">Pratinjau Laporan — Mode: ${isLandscape ? 'Landscape' : 'Portrait'}</span>
    <div class="btn-group">
      <button class="btn" onclick="toggleOrientation()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
          <line x1="8" y1="21" x2="16" y2="21"/>
          <line x1="12" y1="17" x2="12" y2="21"/>
        </svg>
        Ubah ke ${isLandscape ? 'Portrait' : 'Landscape'}
      </button>
      <button class="btn" onclick="downloadPDF()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        Download PDF
      </button>
      <button class="btn btn-primary" onclick="window.print()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M6 9V2h12v7"/>
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
          <rect x="6" y="14" width="12" height="8"/>
        </svg>
        Print
      </button>
    </div>
  </div>`;

  const scriptsHTML = forPDF ? '' : `
<script>
function toggleOrientation() {
  const currentUrl = new URL(window.location.href);
  const currentOrientation = currentUrl.searchParams.get('orientation') || 'portrait';
  const newOrientation = currentOrientation === 'portrait' ? 'landscape' : 'portrait';
  currentUrl.searchParams.set('orientation', newOrientation);
  window.location.href = currentUrl.toString();
}

function downloadPDF() {
  const btn = event.target.closest('.btn');
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = \`
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="animation: spin 1s linear infinite;">
      <circle cx="12" cy="12" r="10"/>
      <path d="M12 6v6l4 2"/>
    </svg>
    Memproses...
  \`;
  
  const currentUrl = new URL(window.location.href);
  currentUrl.searchParams.set('format', 'pdf');
  
  const link = document.createElement('a');
  link.href = currentUrl.toString();
  link.download = '';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  
  setTimeout(() => {
    document.body.removeChild(link);
    
    setTimeout(() => {
      window.close();
      
      setTimeout(() => {
        if (!window.closed) {
          btn.disabled = false;
          btn.innerHTML = originalHTML;
          
          const successMsg = document.createElement('div');
          successMsg.style.cssText = 'position:fixed;top:20px;right:20px;background:#10b981;color:white;padding:12px 20px;border-radius:6px;box-shadow:0 4px 6px rgba(0,0,0,0.1);z-index:9999;font-size:14px;';
          successMsg.textContent = '✓ Download PDF berhasil dimulai!';
          document.body.appendChild(successMsg);
          
          setTimeout(() => {
            successMsg.style.transition = 'opacity 0.3s';
            successMsg.style.opacity = '0';
            setTimeout(() => document.body.removeChild(successMsg), 300);
          }, 3000);
        }
      }, 100);
    }, 500);
  }, 100);
}
</script>
<style>
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>`;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Laporan Aspirasi — ${nowStr}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { font-size: 13px; }
  body {
    font-family: 'Arial', 'Helvetica', sans-serif;
    color: #111827;
    background: #ffffff;
    line-height: 1.4;
  }

  .screen-wrap {
    max-width: ${maxWidth};
    margin: 0 auto;
    padding: 20px;
  }

  .action-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    padding: 12px 16px;
    margin-bottom: 16px;
    border-radius: 4px;
  }
  .action-bar-title { 
    font-size: 12px; 
    color: #6b7280;
    font-weight: 500;
  }
  .btn-group {
    display: flex;
    gap: 8px;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: #ffffff;
    color: #374151;
    border: 1px solid #d1d5db;
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all .2s;
  }
  .btn:hover { 
    background: #f9fafb;
    border-color: #9ca3af;
  }
  .btn-primary {
    background: #374151;
    color: #ffffff;
    border-color: #374151;
  }
  .btn-primary:hover {
    background: #1f2937;
    border-color: #1f2937;
  }

  .paper {
    background: #ffffff;
    border: 1px solid #e5e7eb;
    box-shadow: 0 1px 3px rgba(0,0,0,.1);
  }

  /* Header Formal */
  .kop {
    padding: 24px 32px;
    border-bottom: 3px solid #111827;
  }
  .kop-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 16px;
  }
  .kop-left {
    flex: 1;
  }
  .kop-instansi {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: #6b7280;
    margin-bottom: 4px;
  }
  .kop-title {
    font-size: 20px;
    font-weight: 700;
    color: #111827;
    line-height: 1.2;
    margin-bottom: 4px;
  }
  .kop-subtitle {
    font-size: 11px;
    color: #6b7280;
  }
  .kop-right {
    text-align: right;
  }
  .kop-label { 
    font-size: 9px; 
    color: #9ca3af; 
    text-transform: uppercase;
    letter-spacing: .05em;
    font-weight: 600;
  }
  .kop-value { 
    font-size: 11px; 
    color: #111827; 
    font-weight: 600; 
    margin-top: 2px; 
  }
  .kop-doc-info {
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    padding: 10px 16px;
    display: flex;
    justify-content: space-between;
    font-size: 10px;
  }
  .kop-doc-info-item {
    display: flex;
    gap: 8px;
  }
  .kop-doc-info-label {
    color: #6b7280;
    font-weight: 600;
  }
  .kop-doc-info-value {
    color: #111827;
    font-weight: 700;
  }

  /* Body dokumen */
  .doc-body { 
    padding: 24px 32px 32px; 
  }

  /* Filter section */
  .filter-section {
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    padding: 12px 16px;
    margin-bottom: 20px;
  }
  .filter-label {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: #6b7280;
    margin-bottom: 8px;
  }
  .filter-chips { 
    display: flex; 
    flex-wrap: wrap; 
    gap: 4px; 
  }

  /* Stats grid */
  .stats-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 8px;
    margin-bottom: 24px;
  }
  .stat-card {
    background: #ffffff;
    border: 1px solid #e5e7eb;
    padding: 12px 8px;
    text-align: center;
  }
  .stat-num {
    font-size: 22px;
    font-weight: 700;
    line-height: 1;
    margin-bottom: 4px;
    color: #111827;
    font-family: 'Courier New', monospace;
  }
  .stat-lbl { 
    font-size: 9px; 
    color: #6b7280; 
    font-weight: 600; 
    text-transform: uppercase; 
    letter-spacing: .04em; 
  }

  /* Section heading */
  .section-heading {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 2px solid #e5e7eb;
  }
  .section-heading-text { 
    font-size: 13px; 
    font-weight: 700; 
    color: #111827;
    text-transform: uppercase;
    letter-spacing: .05em;
  }
  .section-heading-count {
    margin-left: auto;
    font-size: 11px;
    color: #6b7280;
    background: #f3f4f6;
    border: 1px solid #d1d5db;
    padding: 2px 10px;
    border-radius: 3px;
    font-weight: 600;
  }

  /* Tabel data */
  .data-table-wrap {
    border: 1px solid #d1d5db;
    overflow: hidden;
  }
  .data-table {
    width: 100%;
    border-collapse: collapse;
  }
  .data-table thead tr {
    background: #111827;
  }
  .data-table thead th {
    padding: 10px 8px;
    color: #ffffff;
    font-size: 9.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .06em;
    white-space: nowrap;
    border-right: 1px solid #374151;
  }
  .data-table thead th:last-child { 
    border-right: none; 
  }
  .data-table tbody tr { 
    border-bottom: 1px solid #e5e7eb; 
  }
  .data-table tbody tr:last-child  { 
    border-bottom: none; 
  }

  /* Footer dokumen */
  .doc-footer {
    margin-top: 28px;
    padding-top: 16px;
    border-top: 2px solid #e5e7eb;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 24px;
  }
  .doc-footer-note { 
    font-size: 10px; 
    color: #6b7280; 
    line-height: 1.6;
    flex: 1;
  }
  .doc-footer-sign {
    text-align: center;
    min-width: 200px;
  }
  .doc-footer-sign-label { 
    font-size: 10px; 
    color: #6b7280;
    margin-bottom: 4px;
  }
  .doc-footer-sign-space {
    height: 60px;
    margin: 8px 0;
  }
  .doc-footer-sign-line {
    border-bottom: 1px solid #111827;
    margin-bottom: 6px;
  }
  .doc-footer-sign-name { 
    font-size: 11px; 
    font-weight: 700; 
    color: #111827; 
  }
  .doc-footer-sign-role { 
    font-size: 9px; 
    color: #6b7280;
    margin-top: 2px;
  }

  /* Print rules */
  @media print {
    html { font-size: 11px; }
    body { background: #fff !important; }
    .screen-wrap { 
      padding: 0; 
      max-width: none; 
    }
    .action-bar { 
      display: none !important; 
    }
    .paper { 
      border: none;
      box-shadow: none; 
    }
    .kop { 
      padding: 16px 24px; 
    }
    .kop-title { 
      font-size: 16px; 
    }
    .doc-body { 
      padding: 16px 24px 20px; 
    }
    .stats-grid { 
      grid-template-columns: repeat(7,1fr); 
      gap:6px; 
    }
    .stat-num { 
      font-size: 18px; 
    }
    .data-table thead th { 
      font-size: 8.5px; 
      padding: 7px 6px; 
    }
    .data-table tbody td { 
      font-size: 9.5px; 
    }
    @page { 
      margin: 15mm 12mm; 
      size: ${pageSize}; 
    }
    table { 
      page-break-inside: auto; 
    }
    tr { 
      page-break-inside: avoid; 
      page-break-after: auto; 
    }
  }
</style>
${scriptsHTML}
</head>
<body>
<div class="screen-wrap">

  ${actionBarHTML}

  <div class="paper">

    <!-- KOP FORMAL -->
    <div class="kop">
      <div class="kop-header">
        <div class="kop-left">
          <div class="kop-instansi">Sistem Informasi Manajemen Sekolah</div>
          <div class="kop-title">LAPORAN ASPIRASI DAN PENGADUAN</div>
          <div class="kop-subtitle">Sarana dan Prasarana Sekolah</div>
        </div>
        <div class="kop-right">
          <div class="kop-label">Tanggal Cetak</div>
          <div class="kop-value">${nowStr}</div>
          <div style="margin-top:8px;">
            <div class="kop-label">Dicetak Oleh</div>
            <div class="kop-value">Administrator</div>
          </div>
        </div>
      </div>
      <div class="kop-doc-info">
        <div class="kop-doc-info-item">
          <span class="kop-doc-info-label">Nomor Dokumen:</span>
          <span class="kop-doc-info-value">LAP/ASP/${new Date().getFullYear()}/${String(new Date().getMonth()+1).padStart(2,'0')}/${String(new Date().getDate()).padStart(2,'0')}</span>
        </div>
        <div class="kop-doc-info-item">
          <span class="kop-doc-info-label">Total Data:</span>
          <span class="kop-doc-info-value">${data.length} Aspirasi</span>
        </div>
        <div class="kop-doc-info-item">
          <span class="kop-doc-info-label">Format:</span>
          <span class="kop-doc-info-value">${isLandscape ? 'Landscape' : 'Portrait'}</span>
        </div>
      </div>
    </div>

    <!-- BODY -->
    <div class="doc-body">

      <!-- Filter aktif -->
      <div class="filter-section">
        <div class="filter-label">Filter yang Diterapkan</div>
        <div class="filter-chips">${filterHTML}</div>
      </div>

      <!-- Statistik ringkasan -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-num">${data.length}</div>
          <div class="stat-lbl">Total</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${totalPending}</div>
          <div class="stat-lbl">Pending</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${totalDiproses}</div>
          <div class="stat-lbl">Diproses</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${totalSelesai}</div>
          <div class="stat-lbl">Selesai</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${totalDitolak}</div>
          <div class="stat-lbl">Ditolak</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${totalTinggi}</div>
          <div class="stat-lbl">Urgent</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${selesaiPct}%</div>
          <div class="stat-lbl">Selesai</div>
        </div>
      </div>

      <!-- Heading tabel -->
      <div class="section-heading">
        <div class="section-heading-text">Data Aspirasi</div>
        <div class="section-heading-count">${data.length} Entri</div>
      </div>

      <!-- Tabel data -->
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th style="text-align:center;width:32px;">No</th>
              <th>Tanggal</th>
              <th>Judul Aspirasi</th>
              <th>Siswa / Kelas</th>
              <th>Kategori</th>
              <th style="text-align:center;">Urgensi</th>
              <th style="text-align:center;">Status</th>
              <th style="text-align:center;min-width:90px;">Progres</th>
              <th style="text-align:center;">Umpan Balik</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </div>

      <!-- Footer tanda tangan -->
      <div class="doc-footer">
        <div class="doc-footer-note">
          <strong>Catatan:</strong><br>
          Dokumen ini digenerate secara otomatis oleh Sistem Informasi Pengaduan Sekolah.<br>
          Rata-rata progres: <strong>${avgProgress}%</strong> | 
          Tingkat penyelesaian: <strong>${selesaiPct}%</strong><br>
          Data per tanggal: ${nowStr}
        </div>
        <div class="doc-footer-sign">
          <div class="doc-footer-sign-label">Mengetahui,</div>
          <div class="doc-footer-sign-space"></div>
          <div class="doc-footer-sign-line"></div>
          <div class="doc-footer-sign-name">Administrator Sekolah</div>
          <div class="doc-footer-sign-role">Pengelola Sistem Pengaduan</div>
        </div>
      </div>

    </div>
  </div>
</div>
</body>
</html>`;

  return html;
}