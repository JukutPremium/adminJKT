# Perubahan: Navbar ke Sidebar

## 🎨 Fitur Sidebar Baru

### Desktop (≥1024px)
- ✅ **Fixed Sidebar** di sebelah kiri
- ✅ **Collapsible** - Dapat diminimize/maximize dengan tombol toggle
- ✅ **Width Adaptive**:
  - Expanded: 256px (w-64)
  - Collapsed: 80px (w-20)
- ✅ **Active State** - Highlight menu yang sedang aktif
- ✅ **Smooth Transitions** - Animasi halus saat collapse/expand
- ✅ **User Info Card** - Menampilkan info user dengan avatar
- ✅ **Logout Button** - Tombol keluar di bagian bawah sidebar

### Mobile (<1024px)
- ✅ **Top Header Bar** - Header tetap di atas
- ✅ **Drawer/Sheet Menu** - Slide-in dari kiri
- ✅ **User Dropdown** - Avatar di kanan atas untuk info user
- ✅ **Same Menu Items** - Konsisten dengan desktop

## 📱 Responsive Behavior

### Desktop (lg: ≥1024px)
```
┌─────────────┬──────────────────────────┐
│             │                          │
│   SIDEBAR   │      MAIN CONTENT        │
│   (fixed)   │    (auto margin-left)    │
│             │                          │
│             │                          │
│   [Toggle]  │                          │
│             │                          │
└─────────────┴──────────────────────────┘
```

### Mobile (<1024px)
```
┌──────────────────────────────────────┐
│  [Logo]              [Avatar] [Menu] │  ← Header
├──────────────────────────────────────┤
│                                      │
│          MAIN CONTENT                │
│                                      │
│                                      │
└──────────────────────────────────────┘
```

## 🎯 Fitur-Fitur Detail

### 1. Collapsible Sidebar (Desktop)
- **Tombol Toggle**: ChevronLeft/ChevronRight di header sidebar
- **State Management**: `useState` untuk `sidebarCollapsed`
- **Collapsed State**:
  - Hanya tampil icon tanpa text
  - User info hanya tampil avatar
  - Width menjadi 80px
- **Expanded State**:
  - Icon + text label
  - User info card lengkap
  - Width 256px

### 2. Active Menu Highlighting
- Menggunakan `usePathname()` untuk deteksi route aktif
- Styling khusus untuk menu aktif:
  - Background: `bg-blue-50`
  - Text color: `text-blue-600`
  - Font weight: `font-semibold`
  - Hover: `hover:bg-blue-100`

### 3. User Info Display
**Desktop Expanded:**
```
┌────────────────────────┐
│ [Avatar]  John Doe     │
│           XII RPL 1    │
└────────────────────────┘
```

**Desktop Collapsed:**
```
┌────┐
│ JD │
└────┘
```

### 4. Menu Items
- Dashboard (semua user)
- Buat Aspirasi (siswa only)
- Histori (semua user)
- Pengaturan (admin only)
- Keluar (semua user)

## 🛠️ Perubahan Teknis

### State Management
```typescript
const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
```

### Active Detection
```typescript
const isActive = (href: string) => {
  if (href === '/dashboard') {
    return pathname === '/dashboard';
  }
  return pathname?.startsWith(href);
};
```

### Responsive Classes
```typescript
// Sidebar width
sidebarCollapsed ? 'w-20' : 'w-64'

// Main content margin
sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'
```

## 🎨 Design Tokens

### Colors
- **Primary**: Blue (blue-50, blue-100, blue-500, blue-600)
- **Text**: Gray (gray-50, gray-100, gray-600, gray-700, gray-900)
- **Borders**: gray-200
- **Active**: blue-50/blue-600
- **Logout**: red-50/red-600

### Spacing
- Sidebar padding: `p-4` atau `p-6`
- Menu item height: `h-12`
- Gap between items: `space-y-1`
- Icon-text gap: `mr-3`

### Transitions
- Duration: `duration-200` atau `duration-300`
- All transitions: `transition-all`

## 📋 Cara Penggunaan

### Toggle Sidebar (Desktop)
1. Klik tombol chevron di header sidebar
2. Sidebar akan collapse/expand dengan animasi smooth
3. Content area akan otomatis adjust margin-left

### Mobile Navigation
1. Klik icon menu (hamburger) di kanan atas
2. Drawer akan slide-in dari kiri
3. Pilih menu yang diinginkan
4. Drawer otomatis close setelah navigasi

### User Info
- **Desktop**: Tampil di sidebar atas (collapsed: hanya avatar)
- **Mobile**: Klik avatar di header untuk dropdown

## 🔄 Migration dari Navbar

### Yang Berubah:
- ❌ Top navbar (horizontal) → ✅ Left sidebar (vertical)
- ❌ Hamburger menu di kiri → ✅ Hamburger menu di kanan (mobile)
- ❌ User dropdown di kanan → ✅ User info card di sidebar

### Yang Tetap:
- ✅ Semua menu items (Dashboard, Buat Aspirasi, Histori, Pengaturan)
- ✅ User authentication & session
- ✅ Role-based menu visibility
- ✅ Logout functionality
- ✅ Mobile responsive dengan Sheet/Drawer
- ✅ User avatar & info display

## 🧪 Testing Checklist

### Desktop
- [ ] Sidebar muncul di kiri dengan benar
- [ ] Toggle button berfungsi (collapse/expand)
- [ ] Width berubah sesuai state (80px/256px)
- [ ] Content margin-left adjust otomatis
- [ ] Active menu ter-highlight
- [ ] Hover states berfungsi
- [ ] User info card tampil (expanded) / avatar only (collapsed)
- [ ] Logout button di bawah sidebar
- [ ] Navigasi berfungsi normal
- [ ] Smooth transitions

### Mobile
- [ ] Top header tampil
- [ ] Avatar user di kanan atas
- [ ] Hamburger menu di kanan atas
- [ ] Klik hamburger → drawer slide-in dari kiri
- [ ] User info card di dalam drawer
- [ ] Menu items lengkap
- [ ] Active menu ter-highlight
- [ ] Klik menu → navigate + drawer close
- [ ] Logout button di bawah drawer
- [ ] Dropdown user info dari avatar

### Responsive
- [ ] Breakpoint lg (1024px) berfungsi
- [ ] Transisi smooth antara mobile/desktop
- [ ] Tidak ada horizontal scroll
- [ ] Content tidak overlap dengan sidebar

## 💡 Tips Customization

### Mengubah Lebar Sidebar
```typescript
// Di className sidebar
sidebarCollapsed ? 'w-16' : 'w-72'  // Custom width

// Jangan lupa update margin content
sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-72'
```

### Mengubah Warna Theme
```typescript
// Active menu
'bg-green-50 text-green-600 hover:bg-green-100'

// Gradient
'from-green-500 to-green-600'
```

### Menambah Menu Item
```typescript
const menuItems = [
  // ... existing items
  {
    href: '/dashboard/profile',
    label: 'Profile',
    icon: User,
    show: true, // atau conditional: user.role === 'siswa'
  },
];
```

## 🐛 Troubleshooting

**Sidebar tidak muncul di desktop:**
- Check breakpoint: pastikan screen ≥1024px
- Check className: `hidden lg:flex`

**Content tertutup sidebar:**
- Check margin-left di main content
- Pastikan conditional margin sesuai state collapsed

**Toggle tidak berfungsi:**
- Check state `sidebarCollapsed`
- Check onClick handler pada button toggle

**Active state tidak muncul:**
- Check `usePathname()` hook
- Verify `isActive()` function logic

## 📝 Notes

- Sidebar menggunakan `position: fixed` untuk tetap di tempat saat scroll
- Main content menggunakan margin-left untuk memberi space untuk sidebar
- Mobile menggunakan Sheet component dari shadcn/ui untuk drawer
- Icons dari lucide-react
- Smooth transitions dengan Tailwind `transition-all`

---

**File yang Dimodifikasi:**
- `/src/app/dashboard/layout.tsx`

**Dependencies:**
- No new dependencies (menggunakan yang sudah ada)

**Compatibility:**
- ✅ Next.js 14+
- ✅ React 18+
- ✅ Tailwind CSS
- ✅ shadcn/ui components
