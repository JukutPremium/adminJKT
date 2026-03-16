import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import pool from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [rows] = await pool.query(
      `SELECT k.*, j.kode_jurusan, j.nama_jurusan 
       FROM kelas k 
       JOIN jurusan j ON k.jurusan_id = j.id 
       ORDER BY k.tingkat, k.nama_kelas ASC`,
    );

    return NextResponse.json({ data: rows });
  } catch (error) {
    const err = error as Error;
    console.error("Error fetching kelas:", err);
    return NextResponse.json(
      { error: "Gagal mengambil data kelas" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { jurusan_id, tingkat, nama_kelas, tahun_ajaran } = body;

    if (!jurusan_id || !tingkat || !nama_kelas || !tahun_ajaran) {
      return NextResponse.json(
        { error: "Semua field harus diisi" },
        { status: 400 },
      );
    }

    const [result] = await pool.query(
      "INSERT INTO kelas (jurusan_id, tingkat, nama_kelas, tahun_ajaran) VALUES (?, ?, ?, ?)",
      [jurusan_id, tingkat, nama_kelas, tahun_ajaran],
    );

    return NextResponse.json(
      {
        message: "Kelas berhasil ditambahkan",
        id: (result as { insertId: number }).insertId,
      },
      { status: 201 },
    );
  } catch (error) {
    const err = error as Error;
    console.error("Error creating kelas:", err);

    if (err.message.includes("Duplicate entry")) {
      return NextResponse.json(
        {
          error:
            "Kelas sudah ada untuk kombinasi jurusan, tingkat, dan nama kelas yang sama",
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Gagal menambahkan kelas" },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, jurusan_id, tingkat, nama_kelas, tahun_ajaran } = body;

    if (!id || !jurusan_id || !tingkat || !nama_kelas || !tahun_ajaran) {
      return NextResponse.json(
        { error: "Semua field harus diisi" },
        { status: 400 },
      );
    }

    await pool.query(
      "UPDATE kelas SET jurusan_id = ?, tingkat = ?, nama_kelas = ?, tahun_ajaran = ? WHERE id = ?",
      [jurusan_id, tingkat, nama_kelas, tahun_ajaran, id],
    );

    return NextResponse.json({ message: "Kelas berhasil diupdate" });
  } catch (error) {
    const err = error as Error;
    console.error("Error updating kelas:", err);

    if (err.message.includes("Duplicate entry")) {
      return NextResponse.json(
        {
          error:
            "Kelas sudah ada untuk kombinasi jurusan, tingkat, dan nama kelas yang sama",
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Gagal mengupdate kelas" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "ID kelas harus diisi" },
        { status: 400 },
      );
    }

    await pool.query("DELETE FROM kelas WHERE id = ?", [id]);

    return NextResponse.json({ message: "Kelas berhasil dihapus" });
  } catch (error) {
    const err = error as Error;
    console.error("Error deleting kelas:", err);
    return NextResponse.json(
      { error: "Gagal menghapus kelas" },
      { status: 500 },
    );
  }
}
