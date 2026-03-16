'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';

interface SessionUserWithRole {
  role?: string;
}

interface AspirasiHistori {
  id: number;
  judul: string;
  nama_siswa: string;
  kelas: string;
  nama_kategori: string;
  status: string;
  tingkat_urgensi: string;
  tanggal_pengaduan: string;
  persentase_progres: number;
  jumlah_umpan_balik: number;
}

interface Kategori {
  id: number;
  nama_kategori: string;
}

const BULAN_OPTIONS = [
  { value: 'all', label: 'Semua Bulan' },
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

const CURRENT_YEAR = new Date().getFullYear();
const TAHUN_OPTIONS = Array.from({ length: 5 }, (_, i) => ({
  value: String(CURRENT_YEAR - i),
  label: String(CURRENT_YEAR - i),
}));

export default function HistoriPage() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as SessionUserWithRole)?.role === 'admin';

  const [aspirasi, setAspirasi] = useState<AspirasiHistori[]>([]);
  const [filteredAspirasi, setFilteredAspirasi] = useState<AspirasiHistori[]>([]);
  const [kategoriList, setKategoriList] = useState<Kategori[]>([]);
  const [loading, setLoading] = useState(true);

  // Page filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedUrgensi, setSelectedUrgensi] = useState('all');
  const [selectedKategori, setSelectedKategori] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');

  // Export dialog state
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFilters, setExportFilters] = useState({
    status: 'all',
    kategori_id: 'all',
    bulan: 'all',
    tahun: 'all',
    urgensi: 'all',
  });
  const [exportLoading, setExportLoading] = useState<'pdf' | null>(null);

  useEffect(() => {
    fetchKategori();
    fetchAspirasi();
  }, []);

  useEffect(() => {
    filterAspirasi();
  }, [searchTerm, selectedStatus, selectedUrgensi, selectedKategori, selectedMonth, selectedYear, aspirasi]);

  const fetchKategori = async () => {
    try {
      const response = await fetch('/api/kategori');
      const data = await response.json();
      if (data.data) setKategoriList(data.data);
    } catch (error) {
      console.error('Error fetching kategori:', error);
    }
  };

  const fetchAspirasi = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/aspirasi');
      const data = await response.json();
      if (data.data) {
        const sorted = data.data.sort(
          (a: AspirasiHistori, b: AspirasiHistori) =>
            new Date(b.tanggal_pengaduan).getTime() - new Date(a.tanggal_pengaduan).getTime()
        );
        setAspirasi(sorted);
        setFilteredAspirasi(sorted);
      }
    } catch (error) {
      console.error('Error fetching aspirasi:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAspirasi = () => {
    let filtered = [...aspirasi];
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.judul.toLowerCase().includes(s) ||
          a.nama_siswa.toLowerCase().includes(s) ||
          a.nama_kategori.toLowerCase().includes(s)
      );
    }
    if (selectedStatus !== 'all') filtered = filtered.filter((a) => a.status === selectedStatus);
    if (selectedUrgensi !== 'all') filtered = filtered.filter((a) => a.tingkat_urgensi === selectedUrgensi);
    if (selectedKategori !== 'all') {
      const k = kategoriList.find((k) => String(k.id) === selectedKategori);
      if (k) filtered = filtered.filter((a) => a.nama_kategori === k.nama_kategori);
    }
    if (selectedMonth !== 'all') {
      filtered = filtered.filter((a) => String(new Date(a.tanggal_pengaduan).getMonth() + 1) === selectedMonth);
    }
    if (selectedYear !== 'all') {
      filtered = filtered.filter((a) => String(new Date(a.tanggal_pengaduan).getFullYear()) === selectedYear);
    }
    setFilteredAspirasi(filtered);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedStatus('all');
    setSelectedUrgensi('all');
    setSelectedKategori('all');
    setSelectedMonth('all');
    setSelectedYear('all');
  };

  const hasActiveFilter =
    searchTerm || selectedStatus !== 'all' || selectedUrgensi !== 'all' ||
    selectedKategori !== 'all' || selectedMonth !== 'all' || selectedYear !== 'all';

  const handleOpenExport = () => {
    setExportFilters({
      status: selectedStatus,
      kategori_id: selectedKategori,
      bulan: selectedMonth,
      tahun: selectedYear,
      urgensi: selectedUrgensi,
    });
    setExportOpen(true);
  };

  const buildExportParams = () => {
    const params = new URLSearchParams();
    Object.entries(exportFilters).forEach(([key, value]) => {
      if (value && value !== 'all') params.append(key, value);
    });
    if (searchTerm) params.append('search', searchTerm);
    return params.toString();
  };

  const handleExport = async (format:'pdf') => {
    setExportLoading(format);
    try {
      const params = buildExportParams();
      const url = `/api/export?format=${format}${params ? '&' + params : ''}`;
      if (format === 'pdf') {
        window.open(url, '_blank');
        setExportLoading(null);
        setExportOpen(false);
        return;
      }
      const response = await fetch(url);
      if (!response.ok) throw new Error('Export gagal');
      const blob = await response.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `laporan-histori-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(a.href);
      setExportOpen(false);
    } catch {
      alert('Gagal mengekspor data. Silakan coba lagi.');
    } finally {
      setExportLoading(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      diproses: 'bg-blue-100 text-blue-800',
      selesai: 'bg-green-100 text-green-800',
      ditolak: 'bg-red-100 text-red-800',
    };
    return (
      <Badge className={colors[status] || ''}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const getUrgensiColor = (urgensi: string) => {
    const colors: Record<string, string> = {
      rendah: 'text-green-600',
      sedang: 'text-yellow-600',
      tinggi: 'text-red-600',
    };
    return colors[urgensi] || '';
  };

  const groupedByMonth = filteredAspirasi.reduce((acc, item) => {
    const date = new Date(item.tanggal_pengaduan);
    const monthYear = date.toLocaleString('id-ID', { month: 'long', year: 'numeric' });
    if (!acc[monthYear]) acc[monthYear] = [];
    acc[monthYear].push(item);
    return acc;
  }, {} as Record<string, AspirasiHistori[]>);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Histori Aspirasi</h1>

        {isAdmin && (
          <Dialog open={exportOpen} onOpenChange={setExportOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" onClick={handleOpenExport} className="gap-2">
                <Download className="h-4 w-4" />
                Export Laporan
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  Export Laporan Histori
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Select value={exportFilters.status} onValueChange={(v) => setExportFilters(p => ({ ...p, status: v }))}>
                      <SelectTrigger><SelectValue placeholder="Semua" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua Status</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="diproses">Diproses</SelectItem>
                        <SelectItem value="selesai">Selesai</SelectItem>
                        <SelectItem value="ditolak">Ditolak</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Urgensi</Label>
                    <Select value={exportFilters.urgensi} onValueChange={(v) => setExportFilters(p => ({ ...p, urgensi: v }))}>
                      <SelectTrigger><SelectValue placeholder="Semua" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua Urgensi</SelectItem>
                        <SelectItem value="rendah">Rendah</SelectItem>
                        <SelectItem value="sedang">Sedang</SelectItem>
                        <SelectItem value="tinggi">Tinggi</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Kategori</Label>
                    <Select value={exportFilters.kategori_id} onValueChange={(v) => setExportFilters(p => ({ ...p, kategori_id: v }))}>
                      <SelectTrigger><SelectValue placeholder="Semua" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua Kategori</SelectItem>
                        {kategoriList.map((k) => (
                          <SelectItem key={k.id} value={String(k.id)}>{k.nama_kategori}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Tahun</Label>
                    <Select value={exportFilters.tahun} onValueChange={(v) => setExportFilters(p => ({ ...p, tahun: v }))}>
                      <SelectTrigger><SelectValue placeholder="Semua" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua Tahun</SelectItem>
                        {TAHUN_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5 col-span-2">
                    <Label>Bulan</Label>
                    <Select value={exportFilters.bulan} onValueChange={(v) => setExportFilters(p => ({ ...p, bulan: v }))}>
                      <SelectTrigger><SelectValue placeholder="Semua" /></SelectTrigger>
                      <SelectContent>
                        {BULAN_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline" size="sm"
                    className="w-full"
                    onClick={() => handleExport('pdf')}
                    disabled={exportLoading !== null}
                  >
                    <FileText className="h-4 w-4" />
                    {exportLoading === 'pdf' ? 'Membuka...' : 'PDF'}
                  </Button>
                </div>

              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cari & Filter</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2 lg:col-span-3">
              <Label>Cari Aspirasi</Label>
              <Input
                placeholder="Cari berdasarkan judul, siswa, atau kategori..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger><SelectValue placeholder="Semua Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="diproses">Diproses</SelectItem>
                  <SelectItem value="selesai">Selesai</SelectItem>
                  <SelectItem value="ditolak">Ditolak</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Tingkat Urgensi</Label>
              <Select value={selectedUrgensi} onValueChange={setSelectedUrgensi}>
                <SelectTrigger><SelectValue placeholder="Semua Urgensi" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Urgensi</SelectItem>
                  <SelectItem value="rendah">Rendah</SelectItem>
                  <SelectItem value="sedang">Sedang</SelectItem>
                  <SelectItem value="tinggi">Tinggi</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Kategori</Label>
              <Select value={selectedKategori} onValueChange={setSelectedKategori}>
                <SelectTrigger><SelectValue placeholder="Semua Kategori" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Kategori</SelectItem>
                  {kategoriList.map((k) => (
                    <SelectItem key={k.id} value={String(k.id)}>{k.nama_kategori}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Bulan</Label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger><SelectValue placeholder="Semua Bulan" /></SelectTrigger>
                <SelectContent>
                  {BULAN_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Tahun</Label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger><SelectValue placeholder="Semua Tahun" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Tahun</SelectItem>
                  {TAHUN_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasActiveFilter && (
            <div className="mt-4 flex items-center gap-4">
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Reset Filter
              </Button>
              <span className="text-sm text-gray-600">
                Menampilkan {filteredAspirasi.length} dari {aspirasi.length} aspirasi
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-gray-500">Memuat data...</p>
          </CardContent>
        </Card>
      ) : filteredAspirasi.length === 0 ? (
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-gray-500">Tidak ada data aspirasi</p>
          </CardContent>
        </Card>
      ) : (
        Object.entries(groupedByMonth).map(([month, items]) => (
          <Card key={month}>
            <CardHeader>
              <CardTitle className="text-xl">{month}</CardTitle>
              <p className="text-sm text-gray-600">{items.length} aspirasi</p>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Judul</TableHead>
                    {isAdmin && <TableHead>Siswa</TableHead>}
                    <TableHead>Kategori</TableHead>
                    <TableHead>Urgensi</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Progres</TableHead>
                    <TableHead>Umpan Balik</TableHead>
                    <TableHead>Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        {new Date(item.tanggal_pengaduan).toLocaleDateString('id-ID')}
                      </TableCell>
                      <TableCell className="font-medium">{item.judul}</TableCell>
                      {isAdmin && (
                        <TableCell>
                          {item.nama_siswa}
                          <br />
                          <span className="text-sm text-gray-500">{item.kelas}</span>
                        </TableCell>
                      )}
                      <TableCell>{item.nama_kategori}</TableCell>
                      <TableCell className={getUrgensiColor(item.tingkat_urgensi)}>
                        {item.tingkat_urgensi.charAt(0).toUpperCase() + item.tingkat_urgensi.slice(1)}
                      </TableCell>
                      <TableCell>{getStatusBadge(item.status)}</TableCell>
                      <TableCell>
                        {item.persentase_progres ? `${item.persentase_progres}%` : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.jumlah_umpan_balik}</Badge>
                      </TableCell>
                      <TableCell>
                        <Link href={`/dashboard/aspirasi/${item.id}`}>
                          <Button variant="outline" size="sm">Detail</Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
