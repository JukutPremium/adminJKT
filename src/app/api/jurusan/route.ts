import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import pool from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [rows] = await pool.query(
      'SELECT * FROM jurusan ORDER BY nama_jurusan ASC'
    );

    return NextResponse.json({ data: rows });
  } catch (error) {
    const err = error as Error;
    console.error('Error fetching jurusan:', err);
    return NextResponse.json(
      { error: 'Gagal mengambil data jurusan' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { kode_jurusan, nama_jurusan, deskripsi } = body;

    if (!kode_jurusan || !nama_jurusan) {
      return NextResponse.json(
        { error: 'Kode jurusan dan nama jurusan harus diisi' },
        { status: 400 }
      );
    }

    const [result] = await pool.query(
      'INSERT INTO jurusan (kode_jurusan, nama_jurusan, deskripsi) VALUES (?, ?, ?)',
      [kode_jurusan, nama_jurusan, deskripsi || null]
    );

    return NextResponse.json(
      {
        message: 'Jurusan berhasil ditambahkan',
        id: (result as { insertId: number }).insertId,
      },
      { status: 201 }
    );
  } catch (error) {
    const err = error as Error;
    console.error('Error creating jurusan:', err);
    
    // Check for duplicate kode_jurusan
    if (err.message.includes('Duplicate entry')) {
      return NextResponse.json(
        { error: 'Kode jurusan sudah digunakan' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Gagal menambahkan jurusan' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, kode_jurusan, nama_jurusan, deskripsi } = body;

    if (!id || !kode_jurusan || !nama_jurusan) {
      return NextResponse.json(
        { error: 'ID, kode jurusan, dan nama jurusan harus diisi' },
        { status: 400 }
      );
    }

    await pool.query(
      'UPDATE jurusan SET kode_jurusan = ?, nama_jurusan = ?, deskripsi = ? WHERE id = ?',
      [kode_jurusan, nama_jurusan, deskripsi || null, id]
    );

    return NextResponse.json({ message: 'Jurusan berhasil diupdate' });
  } catch (error) {
    const err = error as Error;
    console.error('Error updating jurusan:', err);
    
    if (err.message.includes('Duplicate entry')) {
      return NextResponse.json(
        { error: 'Kode jurusan sudah digunakan' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Gagal mengupdate jurusan' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID jurusan harus diisi' },
        { status: 400 }
      );
    }

    await pool.query('DELETE FROM jurusan WHERE id = ?', [id]);

    return NextResponse.json({ message: 'Jurusan berhasil dihapus' });
  } catch (error) {
    const err = error as Error;
    console.error('Error deleting jurusan:', err);
    
    if (err.message.includes('foreign key constraint')) {
      return NextResponse.json(
        { error: 'Tidak dapat menghapus jurusan yang masih memiliki kelas' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Gagal menghapus jurusan' },
      { status: 500 }
    );
  }
}
