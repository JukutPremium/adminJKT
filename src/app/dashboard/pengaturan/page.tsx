'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';

interface User {
    id: number;
    username: string;
    nama_lengkap: string;
    role: string;
    kelas?: string;
    email?: string;
    created_at: string;
}

interface Kategori {
    id: number;
    nama_kategori: string;
    deskripsi?: string;
}

interface Jurusan {
    id: number;
    kode_jurusan: string;
    nama_jurusan: string;
    deskripsi?: string;
}

interface Kelas {
    id: number;
    jurusan_id: number;
    tingkat: string;
    nama_kelas: string;
    tahun_ajaran: string;
    kode_jurusan?: string;
    nama_jurusan?: string;
}

export default function PengaturanPage() {
    const { data: session } = useSession();
    const router = useRouter();
    const [users, setUsers] = useState<User[]>([]);
    const [kategori, setKategori] = useState<Kategori[]>([]);
    const [jurusan, setJurusan] = useState<Jurusan[]>([]);
    const [kelas, setKelas] = useState<Kelas[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // User form states
    const [openUserDialog, setOpenUserDialog] = useState(false);
    const [editUserId, setEditUserId] = useState<number | null>(null);
    const [userForm, setUserForm] = useState({
        username: '',
        password: '',
        nama_lengkap: '',
        role: 'siswa',
        kelas: '',
        email: '',
    });

    // Kategori form states
    const [openKategoriDialog, setOpenKategoriDialog] = useState(false);
    const [editKategoriId, setEditKategoriId] = useState<number | null>(null);
    const [kategoriForm, setKategoriForm] = useState({
        nama_kategori: '',
        deskripsi: '',
    });

    // Jurusan form states
    const [openJurusanDialog, setOpenJurusanDialog] = useState(false);
    const [editJurusanId, setEditJurusanId] = useState<number | null>(null);
    const [jurusanForm, setJurusanForm] = useState({
        kode_jurusan: '',
        nama_jurusan: '',
        deskripsi: '',
    });

    // Kelas form states
    const [openKelasDialog, setOpenKelasDialog] = useState(false);
    const [editKelasId, setEditKelasId] = useState<number | null>(null);
    const [kelasForm, setKelasForm] = useState({
        jurusan_id: '',
        tingkat: 'X',
        nama_kelas: '',
        tahun_ajaran: '2025/2026',
    });

    useEffect(() => {
        if (session?.user?.role !== 'admin') {
            router.push('/dashboard');
            return;
        }
        fetchData();
    }, [session, router]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [usersRes, kategoriRes, jurusanRes, kelasRes] = await Promise.all([
                fetch('/api/users'),
                fetch('/api/kategori'),
                fetch('/api/jurusan'),
                fetch('/api/kelas'),
            ]);

            const usersData = await usersRes.json();
            const kategoriData = await kategoriRes.json();
            const jurusanData = await jurusanRes.json();
            const kelasData = await kelasRes.json();

            if (usersData.data) setUsers(usersData.data);
            if (kategoriData.data) setKategori(kategoriData.data);
            if (jurusanData.data) setJurusan(jurusanData.data);
            if (kelasData.data) setKelas(kelasData.data);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    // User handlers
    const handleAddUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const url = '/api/users';
            const method = editUserId ? 'PUT' : 'POST';
            const body = editUserId
                ? { ...userForm, id: editUserId }
                : userForm;

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Gagal menyimpan user');
            }

            setSuccess(
                editUserId ? 'User berhasil diupdate' : 'User berhasil ditambahkan'
            );
            setOpenUserDialog(false);
            setEditUserId(null);
            setUserForm({
                username: '',
                password: '',
                nama_lengkap: '',
                role: 'siswa',
                kelas: '',
                email: '',
            });
            fetchData();
        } catch (err) {
            const error = err as Error;
            setError(error.message);
        }
    };

    const handleEditUser = (user: User) => {
        setEditUserId(user.id);
        setUserForm({
            username: user.username,
            password: '',
            nama_lengkap: user.nama_lengkap,
            role: user.role,
            kelas: user.kelas || '',
            email: user.email || '',
        });
        setOpenUserDialog(true);
    };

    const handleDeleteUser = async (id: number) => {
        if (!confirm('Yakin ingin menghapus user ini?')) return;

        setError('');
        setSuccess('');

        try {
            const response = await fetch(`/api/users?id=${id}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                throw new Error('Gagal menghapus user');
            }

            setSuccess('User berhasil dihapus');
            fetchData();
        } catch (err) {
            const error = err as Error;
            setError(error.message);
        }
    };

    // Kategori handlers
    const handleAddKategori = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const url = '/api/kategori';
            const method = editKategoriId ? 'PUT' : 'POST';
            const body = editKategoriId
                ? { ...kategoriForm, id: editKategoriId }
                : kategoriForm;

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Gagal menyimpan kategori');
            }

            setSuccess(
                editKategoriId
                    ? 'Kategori berhasil diupdate'
                    : 'Kategori berhasil ditambahkan'
            );
            setOpenKategoriDialog(false);
            setEditKategoriId(null);
            setKategoriForm({ nama_kategori: '', deskripsi: '' });
            fetchData();
        } catch (err) {
            const error = err as Error;
            setError(error.message);
        }
    };

    const handleEditKategori = (kat: Kategori) => {
        setEditKategoriId(kat.id);
        setKategoriForm({
            nama_kategori: kat.nama_kategori,
            deskripsi: kat.deskripsi || '',
        });
        setOpenKategoriDialog(true);
    };

    const handleDeleteKategori = async (id: number) => {
        if (!confirm('Yakin ingin menghapus kategori ini?')) return;

        setError('');
        setSuccess('');

        try {
            const response = await fetch(`/api/kategori?id=${id}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                throw new Error('Gagal menghapus kategori');
            }

            setSuccess('Kategori berhasil dihapus');
            fetchData();
        } catch (err) {
            const error = err as Error;
            setError(error.message);
        }
    };

    // Jurusan handlers
    const handleAddJurusan = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const url = '/api/jurusan';
            const method = editJurusanId ? 'PUT' : 'POST';
            const body = editJurusanId
                ? { ...jurusanForm, id: editJurusanId }
                : jurusanForm;

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Gagal menyimpan jurusan');
            }

            setSuccess(
                editJurusanId
                    ? 'Jurusan berhasil diupdate'
                    : 'Jurusan berhasil ditambahkan'
            );
            setOpenJurusanDialog(false);
            setEditJurusanId(null);
            setJurusanForm({ kode_jurusan: '', nama_jurusan: '', deskripsi: '' });
            fetchData();
        } catch (err) {
            const error = err as Error;
            setError(error.message);
        }
    };

    const handleEditJurusan = (jur: Jurusan) => {
        setEditJurusanId(jur.id);
        setJurusanForm({
            kode_jurusan: jur.kode_jurusan,
            nama_jurusan: jur.nama_jurusan,
            deskripsi: jur.deskripsi || '',
        });
        setOpenJurusanDialog(true);
    };

    const handleDeleteJurusan = async (id: number) => {
        if (!confirm('Yakin ingin menghapus jurusan ini? Semua kelas terkait akan ikut terhapus.')) return;

        setError('');
        setSuccess('');

        try {
            const response = await fetch(`/api/jurusan?id=${id}`, {
                method: 'DELETE',
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Gagal menghapus jurusan');
            }

            setSuccess('Jurusan berhasil dihapus');
            fetchData();
        } catch (err) {
            const error = err as Error;
            setError(error.message);
        }
    };

    // Kelas handlers
    const handleAddKelas = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const url = '/api/kelas';
            const method = editKelasId ? 'PUT' : 'POST';
            const body = editKelasId
                ? { ...kelasForm, id: editKelasId }
                : kelasForm;

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Gagal menyimpan kelas');
            }

            setSuccess(
                editKelasId ? 'Kelas berhasil diupdate' : 'Kelas berhasil ditambahkan'
            );
            setOpenKelasDialog(false);
            setEditKelasId(null);
            setKelasForm({
                jurusan_id: '',
                tingkat: 'X',
                nama_kelas: '',
                tahun_ajaran: '2025/2026',
            });
            fetchData();
        } catch (err) {
            const error = err as Error;
            setError(error.message);
        }
    };

    const handleEditKelas = (kel: Kelas) => {
        setEditKelasId(kel.id);
        setKelasForm({
            jurusan_id: kel.jurusan_id.toString(),
            tingkat: kel.tingkat,
            nama_kelas: kel.nama_kelas,
            tahun_ajaran: kel.tahun_ajaran,
        });
        setOpenKelasDialog(true);
    };

    const handleDeleteKelas = async (id: number) => {
        if (!confirm('Yakin ingin menghapus kelas ini?')) return;

        setError('');
        setSuccess('');

        try {
            const response = await fetch(`/api/kelas?id=${id}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                throw new Error('Gagal menghapus kelas');
            }

            setSuccess('Kelas berhasil dihapus');
            fetchData();
        } catch (err) {
            const error = err as Error;
            setError(error.message);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <p>Memuat data...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Pengaturan</h1>
                <p className="text-gray-600 mt-1">
                    Kelola user, kategori, jurusan, dan kelas
                </p>
            </div>

            {error && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {success && (
                <Alert className="bg-green-50 border-green-200">
                    <AlertDescription className="text-green-800">{success}</AlertDescription>
                </Alert>
            )}

            <Tabs defaultValue="users" className="space-y-4">
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="users">User</TabsTrigger>
                    <TabsTrigger value="kategori">Kategori</TabsTrigger>
                    <TabsTrigger value="jurusan">Jurusan</TabsTrigger>
                    <TabsTrigger value="kelas">Kelas</TabsTrigger>
                </TabsList>

                {/* Tab Users */}
                <TabsContent value="users">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Daftar User</CardTitle>
                            <Dialog
                                open={openUserDialog}
                                onOpenChange={(open) => {
                                    setOpenUserDialog(open);
                                    if (!open) {
                                        setEditUserId(null);
                                        setUserForm({
                                            username: '',
                                            password: '',
                                            nama_lengkap: '',
                                            role: 'siswa',
                                            kelas: '',
                                            email: '',
                                        });
                                    }
                                }}
                            >
                                <DialogTrigger asChild>
                                    <Button>+ Tambah User</Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-md">
                                    <DialogHeader>
                                        <DialogTitle>
                                            {editUserId ? 'Edit User' : 'Tambah User Baru'}
                                        </DialogTitle>
                                    </DialogHeader>
                                    <form onSubmit={handleAddUser} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Username *</Label>
                                            <Input
                                                value={userForm.username}
                                                onChange={(e) =>
                                                    setUserForm({ ...userForm, username: e.target.value })
                                                }
                                                required
                                                disabled={!!editUserId}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>
                                                Password {editUserId && '(Kosongkan jika tidak diubah)'}
                                            </Label>
                                            <Input
                                                type="password"
                                                value={userForm.password}
                                                onChange={(e) =>
                                                    setUserForm({ ...userForm, password: e.target.value })
                                                }
                                                required={!editUserId}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Nama Lengkap *</Label>
                                            <Input
                                                value={userForm.nama_lengkap}
                                                onChange={(e) =>
                                                    setUserForm({ ...userForm, nama_lengkap: e.target.value })
                                                }
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Role *</Label>
                                            <Select
                                                value={userForm.role}
                                                onValueChange={(value) =>
                                                    setUserForm({ ...userForm, role: value })
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="siswa">Siswa</SelectItem>
                                                    <SelectItem value="admin">Admin</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        {userForm.role === 'siswa' && (
                                            <div className="space-y-2">
                                                <Label>Kelas</Label>
                                                <Select
                                                    value={userForm.kelas}
                                                    onValueChange={(value) =>
                                                        setUserForm({ ...userForm, kelas: value })
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Pilih kelas" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {kelas.map((k) => (
                                                            <SelectItem key={k.id} value={k.nama_kelas}>
                                                                {k.nama_kelas} - {k.nama_jurusan}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}
                                        <div className="space-y-2">
                                            <Label>Email</Label>
                                            <Input
                                                type="email"
                                                value={userForm.email}
                                                onChange={(e) =>
                                                    setUserForm({ ...userForm, email: e.target.value })
                                                }
                                            />
                                        </div>
                                        <Button type="submit" className="w-full">
                                            {editUserId ? 'Update User' : 'Tambah User'}
                                        </Button>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Username</TableHead>
                                        <TableHead>Nama Lengkap</TableHead>
                                        <TableHead>Role</TableHead>
                                        <TableHead>Kelas</TableHead>
                                        <TableHead>Email</TableHead>
                                        <TableHead>Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {users.map((user) => (
                                        <TableRow key={user.id}>
                                            <TableCell className="font-medium">{user.username}</TableCell>
                                            <TableCell>{user.nama_lengkap}</TableCell>
                                            <TableCell>
                                                <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                                                    {user.role === 'admin' ? 'Admin' : 'Siswa'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>{user.kelas || '-'}</TableCell>
                                            <TableCell>{user.email || '-'}</TableCell>
                                            <TableCell>
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleEditUser(user)}
                                                        disabled={user.id.toString() === session?.user?.id}
                                                    >
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        onClick={() => handleDeleteUser(user.id)}
                                                        disabled={user.id.toString() === session?.user?.id}
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab Kategori */}
                <TabsContent value="kategori">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Daftar Kategori</CardTitle>
                            <Dialog
                                open={openKategoriDialog}
                                onOpenChange={(open) => {
                                    setOpenKategoriDialog(open);
                                    if (!open) {
                                        setEditKategoriId(null);
                                        setKategoriForm({ nama_kategori: '', deskripsi: '' });
                                    }
                                }}
                            >
                                <DialogTrigger asChild>
                                    <Button>+ Tambah Kategori</Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>
                                            {editKategoriId ? 'Edit Kategori' : 'Tambah Kategori Baru'}
                                        </DialogTitle>
                                    </DialogHeader>
                                    <form onSubmit={handleAddKategori} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Nama Kategori *</Label>
                                            <Input
                                                value={kategoriForm.nama_kategori}
                                                onChange={(e) =>
                                                    setKategoriForm({
                                                        ...kategoriForm,
                                                        nama_kategori: e.target.value,
                                                    })
                                                }
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Deskripsi</Label>
                                            <Textarea
                                                value={kategoriForm.deskripsi}
                                                onChange={(e) =>
                                                    setKategoriForm({
                                                        ...kategoriForm,
                                                        deskripsi: e.target.value,
                                                    })
                                                }
                                                rows={3}
                                            />
                                        </div>
                                        <Button type="submit" className="w-full">
                                            {editKategoriId ? 'Update Kategori' : 'Tambah Kategori'}
                                        </Button>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Nama Kategori</TableHead>
                                        <TableHead>Deskripsi</TableHead>
                                        <TableHead>Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {kategori.map((kat) => (
                                        <TableRow key={kat.id}>
                                            <TableCell className="font-medium">
                                                {kat.nama_kategori}
                                            </TableCell>
                                            <TableCell>{kat.deskripsi || '-'}</TableCell>
                                            <TableCell>
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleEditKategori(kat)}
                                                    >
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        onClick={() => handleDeleteKategori(kat.id)}
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab Jurusan */}
                <TabsContent value="jurusan">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Daftar Jurusan</CardTitle>
                            <Dialog
                                open={openJurusanDialog}
                                onOpenChange={(open) => {
                                    setOpenJurusanDialog(open);
                                    if (!open) {
                                        setEditJurusanId(null);
                                        setJurusanForm({ kode_jurusan: '', nama_jurusan: '', deskripsi: '' });
                                    }
                                }}
                            >
                                <DialogTrigger asChild>
                                    <Button>+ Tambah Jurusan</Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>
                                            {editJurusanId ? 'Edit Jurusan' : 'Tambah Jurusan Baru'}
                                        </DialogTitle>
                                    </DialogHeader>
                                    <form onSubmit={handleAddJurusan} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Kode Jurusan *</Label>
                                            <Input
                                                value={jurusanForm.kode_jurusan}
                                                onChange={(e) =>
                                                    setJurusanForm({
                                                        ...jurusanForm,
                                                        kode_jurusan: e.target.value.toUpperCase(),
                                                    })
                                                }
                                                placeholder="Contoh: RPL, TKJ, MM"
                                                required
                                                maxLength={10}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Nama Jurusan *</Label>
                                            <Input
                                                value={jurusanForm.nama_jurusan}
                                                onChange={(e) =>
                                                    setJurusanForm({
                                                        ...jurusanForm,
                                                        nama_jurusan: e.target.value,
                                                    })
                                                }
                                                placeholder="Contoh: Rekayasa Perangkat Lunak"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Deskripsi</Label>
                                            <Textarea
                                                value={jurusanForm.deskripsi}
                                                onChange={(e) =>
                                                    setJurusanForm({
                                                        ...jurusanForm,
                                                        deskripsi: e.target.value,
                                                    })
                                                }
                                                rows={3}
                                            />
                                        </div>
                                        <Button type="submit" className="w-full">
                                            {editJurusanId ? 'Update Jurusan' : 'Tambah Jurusan'}
                                        </Button>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Kode</TableHead>
                                        <TableHead>Nama Jurusan</TableHead>
                                        <TableHead>Deskripsi</TableHead>
                                        <TableHead>Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {jurusan.map((jur) => (
                                        <TableRow key={jur.id}>
                                            <TableCell className="font-mono font-bold">
                                                {jur.kode_jurusan}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {jur.nama_jurusan}
                                            </TableCell>
                                            <TableCell>{jur.deskripsi || '-'}</TableCell>
                                            <TableCell>
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleEditJurusan(jur)}
                                                    >
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        onClick={() => handleDeleteJurusan(jur.id)}
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab Kelas */}
                <TabsContent value="kelas">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Daftar Kelas</CardTitle>
                            <Dialog
                                open={openKelasDialog}
                                onOpenChange={(open) => {
                                    setOpenKelasDialog(open);
                                    if (!open) {
                                        setEditKelasId(null);
                                        setKelasForm({
                                            jurusan_id: '',
                                            tingkat: 'X',
                                            nama_kelas: '',
                                            tahun_ajaran: '2025/2026',
                                        });
                                    }
                                }}
                            >
                                <DialogTrigger asChild>
                                    <Button>+ Tambah Kelas</Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>
                                            {editKelasId ? 'Edit Kelas' : 'Tambah Kelas Baru'}
                                        </DialogTitle>
                                    </DialogHeader>
                                    <form onSubmit={handleAddKelas} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Jurusan *</Label>
                                            <Select
                                                value={kelasForm.jurusan_id}
                                                onValueChange={(value) =>
                                                    setKelasForm({ ...kelasForm, jurusan_id: value })
                                                }
                                                required
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Pilih jurusan" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {jurusan.map((jur) => (
                                                        <SelectItem key={jur.id} value={jur.id.toString()}>
                                                            {jur.kode_jurusan} - {jur.nama_jurusan}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Tingkat *</Label>
                                            <Select
                                                value={kelasForm.tingkat}
                                                onValueChange={(value) =>
                                                    setKelasForm({ ...kelasForm, tingkat: value })
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="X">X (Kelas 10)</SelectItem>
                                                    <SelectItem value="XI">XI (Kelas 11)</SelectItem>
                                                    <SelectItem value="XII">XII (Kelas 12)</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Nama Kelas *</Label>
                                            <Input
                                                value={kelasForm.nama_kelas}
                                                onChange={(e) =>
                                                    setKelasForm({
                                                        ...kelasForm,
                                                        nama_kelas: e.target.value,
                                                    })
                                                }
                                                placeholder="Contoh: XII RPL 1"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Tahun Ajaran *</Label>
                                            <Input
                                                value={kelasForm.tahun_ajaran}
                                                onChange={(e) =>
                                                    setKelasForm({
                                                        ...kelasForm,
                                                        tahun_ajaran: e.target.value,
                                                    })
                                                }
                                                placeholder="Contoh: 2025/2026"
                                                required
                                            />
                                        </div>
                                        <Button type="submit" className="w-full">
                                            {editKelasId ? 'Update Kelas' : 'Tambah Kelas'}
                                        </Button>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Nama Kelas</TableHead>
                                        <TableHead>Jurusan</TableHead>
                                        <TableHead>Tingkat</TableHead>
                                        <TableHead>Tahun Ajaran</TableHead>
                                        <TableHead>Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {kelas.map((kel) => (
                                        <TableRow key={kel.id}>
                                            <TableCell className="font-medium">
                                                {kel.nama_kelas}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">
                                                    {kel.kode_jurusan}
                                                </Badge>{' '}
                                                {kel.nama_jurusan}
                                            </TableCell>
                                            <TableCell>{kel.tingkat}</TableCell>
                                            <TableCell>{kel.tahun_ajaran}</TableCell>
                                            <TableCell>
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleEditKelas(kel)}
                                                    >
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        onClick={() => handleDeleteKelas(kel.id)}
                                                    >
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
