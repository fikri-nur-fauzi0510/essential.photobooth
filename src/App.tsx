import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileImage,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Package,
  QrCode,
  RotateCcw,
  Search,
  ShieldCheck,
  Upload,
  User,
  Wallet,
  X,
} from 'lucide-react';
import heroPhotoboothImg from './assets/images/hero_photobooth_luxury_1796095416306.jpg';
import servicePhotoboothPrintImg from './assets/images/service_photobooth_print_1796095416527.jpg';
import serviceSpin360Img from './assets/images/service_spin_360_1796095416690.jpg';
import {
  ADMIN_SESSION_KEY,
  BookingItem,
  BookingStatus,
  DAY_NAMES,
  MONTH_NAMES,
  PAYMENT_METHODS,
  PackageItem,
  PaymentMethodCategory,
  PhotoboothDB,
  SOCIAL_LINKS,
  STATUS_BADGE_CLASS,
  STATUS_LABELS,
  STORAGE_KEY,
  TIME_SLOTS,
  createSeedDB,
  formatRupiah,
  loadDB,
  safeStorage,
  saveDB,
  todayStr,
} from './data/photoboothData';

type PageName = 'home' | 'packages' | 'booking' | 'payment' | 'mybookings' | 'admin';
type AdminTab = 'dash' | 'book' | 'pkg' | 'block';
type ResetDemoKey = 'bookings' | 'packages' | 'blocked' | 'customer';

interface ResetSelection {
  bookings: boolean;
  packages: boolean;
  blocked: boolean;
  customer: boolean;
}

interface ToastState {
  msg: string;
  type: 'ok' | 'err';
}

interface GalleryItem {
  id: string;
  src: string;
  title: string;
  category: string;
  caption: string;
}

const PORTFOLIO_GALLERY: GalleryItem[] = [
  {
    id: 'deny-mala',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_10.33.53_fe157a86.jpeg',
    title: 'Cetak 4R, Strip 2R & Gantungan Kunci',
    category: 'Paket Pernikahan Lengkap',
    caption: 'Hasil cetak 4R, strip 2R tiga pose, dan suvenir gantungan kunci foto kustom.',
  },
  {
    id: 'ilham-nazwa',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_10.33.54_9a88179b.jpeg',
    title: 'Strip 2R Resepsi Pernikahan',
    category: 'Photobooth 2R',
    caption: 'Desain strip foto 2R tematik warna acara lengkap dengan QR unduhan softcopy.',
  },
  {
    id: 'iky-agis',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_10.33.53__1__d75a58d6.jpeg',
    title: 'Cetak 4R & Guestbook Kenangan',
    category: 'Photobooth 4R',
    caption: 'Cetakan foto 4R berbingkai dekoratif beserta buku tamu kenangan untuk pengantin.',
  },
  {
    id: 'green-sm',
    src: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_10.33.53__2__8660b9f7.jpeg',
    title: 'Acara Perusahaan & Brand Event',
    category: 'Event Korporat',
    caption: 'Template foto 2R eksklusif mengikuti identitas brand untuk acara seremonial kantor.',
  },
];

interface FaqItem {
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    q: 'Apakah cetak foto dan take video Spin 360 benar-benar unlimited?',
    a: 'Ya. Selama durasi sewa yang dipilih (1 hingga 8 jam), tamu Anda dapat berfoto dan mencetak strip 2R/4R atau merekam video Spin 360 sepuasnya tanpa batasan kuota.',
  },
  {
    q: 'Bagaimana cara mengunci tanggal agar tidak terisi acara lain?',
    a: 'Pilih paket dan tanggal yang masih tersedia pada kalender 24 jam, isi detail acara, lalu lakukan pembayaran DP 50% atau lunas melalui QRIS, Virtual Account, maupun E-Wallet. Setelah diverifikasi admin, jadwal otomatis terkunci.',
  },
  {
    q: 'Apakah desain frame foto dan overlay video bisa disesuaikan tema acara?',
    a: 'Bisa. Semua paket sudah termasuk Custom Overlay & Frame Photo gratis mengikuti warna, nama acara, tanggal, atau logo perusahaan Anda.',
  },
  {
    q: 'Bagaimana ketentuan transportasi untuk area Bogor dan sekitarnya?',
    a: 'Seluruh paket sudah termasuk gratis biaya transportasi khusus wilayah Bogor Area. Untuk acara di luar wilayah Bogor (Jakarta, Depok, Tangerang, Bekasi, atau luar kota), silakan konsultasikan melalui WhatsApp.',
  },
];

export default function App() {
  const [db, setDb] = useState<PhotoboothDB>(() => {
    const initial = loadDB();
    saveDB(initial);
    return initial;
  });
  const [page, setPage] = useState<PageName>('home');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [heroImgErr, setHeroImgErr] = useState<boolean>(false);
  const [printImgErr, setPrintImgErr] = useState<boolean>(false);
  const [spinImgErr, setSpinImgErr] = useState<boolean>(false);
  const [galleryImgErrs, setGalleryImgErrs] = useState<Record<string, boolean>>({});
  const [activeGalleryItem, setActiveGalleryItem] = useState<GalleryItem | null>(null);
  const [pkgCategoryFilter, setPkgCategoryFilter] = useState<string>('all');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Booking state
  const [selPkgId, setSelPkgId] = useState<number>(() => db.packages[0]?.id ?? 1);
  const [selDate, setSelDate] = useState<string | null>(null);
  const [calYear, setCalYear] = useState<number>(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState<number>(() => new Date().getMonth());
  const [bTime, setBTime] = useState<string>('17:00');
  const [bName, setBName] = useState<string>(() => db.customer.name || '');
  const [bPhone, setBPhone] = useState<string>(() => db.customer.phone || '');
  const [bLoc, setBLoc] = useState<string>('');
  const [bNotes, setBNotes] = useState<string>('');
  const [pendingBooking, setPendingBooking] = useState<BookingItem | null>(null);
  const [paymentCategory, setPaymentCategory] = useState<PaymentMethodCategory>('qris');
  const [selectedPaymentId, setSelectedPaymentId] = useState<string>('qris');
  const [paymentType, setPaymentType] = useState<'dp' | 'full'>('dp');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentProofName, setPaymentProofName] = useState<string>('');
  const [paymentProofDataUrl, setPaymentProofDataUrl] = useState<string>('');
  const [copiedAccount, setCopiedAccount] = useState<boolean>(false);
  const [qrisDataUrl, setQrisDataUrl] = useState<string>('');
  const [inspectProofBooking, setInspectProofBooking] = useState<BookingItem | null>(null);

  // Admin state
  const [admOk, setAdmOk] = useState<boolean>(
    () => safeStorage.get('sessionStorage', ADMIN_SESSION_KEY) === 'active'
  );
  const [admTab, setAdmTab] = useState<AdminTab>('dash');
  const [aUser, setAUser] = useState<string>('');
  const [aPass, setAPass] = useState<string>('');
  const [showPass, setShowPass] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string>('');
  const [failedAttempts, setFailedAttempts] = useState<number>(0);
  const [lockUntil, setLockUntil] = useState<number>(0);
  const [lockRemaining, setLockRemaining] = useState<number>(0);
  const [admBookSearch, setAdmBookSearch] = useState<string>('');
  const [admBookStatusFilter, setAdmBookStatusFilter] = useState<'all' | BookingStatus>('all');

  // Admin add package form
  const [npName, setNpName] = useState<string>('');
  const [npPrice, setNpPrice] = useState<string>('');
  const [npDur, setNpDur] = useState<string>('');

  // Admin calendar / block date controls
  const [nbDate, setNbDate] = useState<string>('');
  const [nbEndDate, setNbEndDate] = useState<string>('');
  const [nbNote, setNbNote] = useState<string>('');
  const [admCalYear, setAdmCalYear] = useState<number>(() => new Date().getFullYear());
  const [admCalMonth, setAdmCalMonth] = useState<number>(() => new Date().getMonth());
  const [admCalNote, setAdmCalNote] = useState<string>('Ditutup oleh admin');

  // Reset confirmation modal
  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [resetSelection, setResetSelection] = useState<ResetSelection>({
    bookings: false,
    packages: false,
    blocked: false,
    customer: false,
  });

  const updateDB = (updater: (prev: PhotoboothDB) => PhotoboothDB) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDB(next);
      return next;
    });
  };

  const notify = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
  };

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (lockUntil <= Date.now()) {
      setLockRemaining(0);
      return;
    }
    const updateRemaining = () => {
      const rem = Math.max(0, Math.ceil((lockUntil - Date.now()) / 1000));
      setLockRemaining(rem);
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 500);
    return () => window.clearInterval(timer);
  }, [lockUntil]);

  useEffect(() => {
    if (!pendingBooking || paymentCategory !== 'qris') {
      setQrisDataUrl('');
      return;
    }
    const payAmount =
      paymentType === 'full'
        ? pendingBooking.total
        : Math.round(pendingBooking.total * 0.5);
    const qrisPayload = `00020101021226580014ID.CO.QRIS.WWW011893600914310260081928370303UMI51440014ID.CO.QRIS.WWW0215${PAYMENT_METHODS[0].accountNumber}0303UMI520472215303360540${String(payAmount).length}${payAmount}5802ID5927ESSENTIAL PHOTOBOOTH INDO6007JAKARTA62200116${pendingBooking.code}6304`;

    let cancelled = false;
    QRCode.toDataURL(qrisPayload, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrisDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrisDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [pendingBooking, paymentCategory, paymentType]);

  const go = (target: PageName) => {
    setPage(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getPkg = (id: number): PackageItem | undefined =>
    db.packages.find((p) => p.id === id);

  const activePackages = useMemo(
    () => db.packages.filter((p) => p.active),
    [db.packages]
  );

  const packageCategories = useMemo(
    () => Array.from(new Set(activePackages.map((p) => p.cat))),
    [activePackages]
  );

  const visiblePackageCategories = useMemo(
    () =>
      pkgCategoryFilter === 'all'
        ? packageCategories
        : packageCategories.filter((c) => c === pkgCategoryFilter),
    [packageCategories, pkgCategoryFilter]
  );

  const handleGalleryNav = (delta: number) => {
    if (!activeGalleryItem) return;
    const idx = PORTFOLIO_GALLERY.findIndex((item) => item.id === activeGalleryItem.id);
    if (idx < 0) return;
    const nextIdx = (idx + delta + PORTFOLIO_GALLERY.length) % PORTFOLIO_GALLERY.length;
    setActiveGalleryItem(PORTFOLIO_GALLERY[nextIdx]);
  };

  const openPackagesWithCategory = (category: string) => {
    setPkgCategoryFilter(category);
    go('packages');
  };

  const isDateBlocked = (ds: string) =>
    db.blocked.some((b) => b.date === ds);

  const getBookingCountOnDate = (ds: string) =>
    db.bookings.filter((b) => b.date === ds && b.status !== 'cancelled').length;

  const startBooking = (pkgId: number) => {
    setSelPkgId(pkgId);
    setSelDate(null);
    if (db.customer.name) setBName(db.customer.name);
    if (db.customer.phone) setBPhone(db.customer.phone);
    go('booking');
  };

  const shiftCal = (delta: number) => {
    let nextM = calMonth + delta;
    let nextY = calYear;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setCalMonth(nextM);
    setCalYear(nextY);
  };

  const shiftAdmCal = (delta: number) => {
    let nextM = admCalMonth + delta;
    let nextY = admCalYear;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setAdmCalMonth(nextM);
    setAdmCalYear(nextY);
  };

  const selectedPkg = getPkg(selPkgId) ?? activePackages[0];

  const handleSubmitBooking = () => {
    const name = bName.trim();
    const phone = bPhone.trim();
    const loc = bLoc.trim();
    if (!name || !phone || !loc) {
      notify('Lengkapi nama, WhatsApp & lokasi dulu ya', 'err');
      return;
    }
    if (!selDate) {
      notify('Pilih tanggal acara dulu', 'err');
      return;
    }
    if (isDateBlocked(selDate)) {
      notify('Tanggal tersebut ditutup oleh admin, silakan pilih tanggal lain', 'err');
      return;
    }
    if (!selectedPkg) {
      notify('Paket tidak ditemukan', 'err');
      return;
    }

    const code = `EP-${selDate.replace(/-/g, '')}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    const newBooking: BookingItem = {
      code,
      name,
      phone,
      pkgId: selectedPkg.id,
      date: selDate,
      time: bTime,
      loc,
      notes: bNotes.trim(),
      status: 'pending',
      total: selectedPkg.price,
    };

    updateDB((prev) => ({
      ...prev,
      bookings: [newBooking, ...prev.bookings],
      customer: { name, phone },
    }));
    setPendingBooking(newBooking);
    notify('Booking tersimpan (Belum Bayar). Selesaikan pembayaran sebelum konfirmasi.');
    go('payment');
  };

  const selectedPaymentMethod =
    PAYMENT_METHODS.find((m) => m.id === selectedPaymentId) ?? PAYMENT_METHODS[0];

  const handleSelectPaymentCategory = (category: PaymentMethodCategory) => {
    setPaymentCategory(category);
    const firstInCat = PAYMENT_METHODS.find((m) => m.category === category);
    if (firstInCat) setSelectedPaymentId(firstInCat.id);
    setCopiedAccount(false);
  };

  const handleCopyAccount = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAccount(true);
      notify('Nomor tujuan pembayaran disalin');
      window.setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      notify('Gagal menyalin otomatis, silakan salin manual', 'err');
    }
  };

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Pilih file gambar (JPG/PNG) untuk bukti pembayaran', 'err');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPaymentProofName(file.name);
      setPaymentProofDataUrl(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsDataURL(file);
  };

  const resetPaymentDraft = () => {
    setPaymentType('dp');
    setPaymentRef('');
    setPaymentProofName('');
    setPaymentProofDataUrl('');
    setCopiedAccount(false);
  };

  const handlePay = () => {
    if (!pendingBooking) return;
    if (!paymentProofDataUrl && !paymentRef.trim()) {
      notify(
        'Harap unggah bukti transfer atau isi nama pengirim/kode referensi setelah membayar',
        'err'
      );
      return;
    }

    const fraction = paymentType === 'full' ? 1 : 0.5;
    const paidAmount = Math.round(pendingBooking.total * fraction);
    const paidBooking: BookingItem = {
      ...pendingBooking,
      status: 'paid',
      paid: fraction,
      paymentType,
      paymentAmount: paidAmount,
      paymentMethod: selectedPaymentMethod.name,
      paymentRef: paymentRef.trim() || undefined,
      paymentProofName: paymentProofName || undefined,
      paymentProofDataUrl: paymentProofDataUrl || undefined,
      paidAt: new Date().toLocaleString('id-ID'),
    };

    updateDB((prev) => {
      const exists = prev.bookings.some((b) => b.code === paidBooking.code);
      const nextBookings = exists
        ? prev.bookings.map((b) => (b.code === paidBooking.code ? paidBooking : b))
        : [paidBooking, ...prev.bookings];
      return {
        ...prev,
        bookings: nextBookings,
      };
    });
    notify(
      `Bukti pembayaran ${paymentType === 'full' ? 'Penuh' : 'DP 50%'} via ${selectedPaymentMethod.name} terkirim — menunggu verifikasi admin`
    );
    setPendingBooking(null);
    resetPaymentDraft();
    go('mybookings');
  };

  const handleCustomerCancel = (code: string) => {
    const booking = db.bookings.find((b) => b.code === code);
    if (!booking) return;
    updateDB((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.code === code ? { ...b, status: 'cancelled' } : b
      ),
    }));
    notify(`Booking ${code} dibatalkan`);
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockRemaining > 0) return;
    setLoginError('');

    const u = aUser.trim();
    if (!u || !aPass) {
      setLoginError('Username dan password wajib diisi.');
      return;
    }

    if (u === 'admin' && aPass === 'admin123') {
      setAdmOk(true);
      setFailedAttempts(0);
      safeStorage.set('sessionStorage', ADMIN_SESSION_KEY, 'active');
      setAPass('');
      notify('Login berhasil. Selamat datang, Admin!');
    } else {
      const nextAttempts = failedAttempts + 1;
      if (nextAttempts >= 5) {
        setLockUntil(Date.now() + 30000);
        setFailedAttempts(0);
        setLoginError('Login dikunci sementara karena terlalu banyak percobaan gagal.');
      } else {
        setFailedAttempts(nextAttempts);
        setLoginError(
          `Username atau password tidak sesuai. Sisa percobaan: ${5 - nextAttempts} kali.`
        );
      }
      setAPass('');
    }
  };

  const handleAdminLogout = () => {
    setAdmOk(false);
    safeStorage.remove('sessionStorage', ADMIN_SESSION_KEY);
    setAUser('');
    setAPass('');
    notify('Anda telah keluar dari panel admin');
  };

  const handleAdminStatus = (code: string, status: BookingStatus) => {
    const booking = db.bookings.find((b) => b.code === code);
    if (!booking) return;
    if (status === 'confirmed' && booking.status === 'pending') {
      notify('Pesanan belum dibayar sehingga tidak dapat dikonfirmasi.', 'err');
      return;
    }

    updateDB((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.code === code
          ? status === 'pending'
            ? {
                ...b,
                status: 'pending',
                paid: undefined,
                paymentAmount: undefined,
              }
            : { ...b, status }
          : b
      ),
    }));
    notify(
      status === 'pending'
        ? `${code} dikembalikan ke Belum Bayar (pembayaran belum masuk)`
        : `${code} → ${STATUS_LABELS[status]}`
    );
  };

  const handleAddPackage = () => {
    const name = npName.trim();
    if (!name) return;
    const newPkg: PackageItem = {
      id: Date.now(),
      name,
      price: Number(npPrice) || 0,
      duration: npDur.trim() || '-',
      cat: 'Paket Tambahan',
      features: ['Fasilitas menyesuaikan'],
      active: true,
    };
    updateDB((prev) => ({
      ...prev,
      packages: [...prev.packages, newPkg],
    }));
    setNpName('');
    setNpPrice('');
    setNpDur('');
    notify('Paket ditambahkan');
  };

  const handleEditPackage = <K extends keyof PackageItem>(
    id: number,
    field: K,
    value: PackageItem[K]
  ) => {
    updateDB((prev) => ({
      ...prev,
      packages: prev.packages.map((p) =>
        p.id === id ? { ...p, [field]: value } : p
      ),
    }));
    notify('Paket diperbarui');
  };

  const handleDeletePackage = (id: number) => {
    updateDB((prev) => ({
      ...prev,
      packages: prev.packages.filter((p) => p.id !== id),
    }));
    notify('Paket dihapus');
  };

  const handleToggleAdminDate = (ds: string) => {
    const existing = db.blocked.find((b) => b.date === ds);
    if (existing) {
      updateDB((prev) => ({
        ...prev,
        blocked: prev.blocked.filter((b) => b.date !== ds),
      }));
      notify(`Tanggal ${ds} dibuka kembali untuk pemesanan`);
    } else {
      const reason = admCalNote.trim() || 'Ditutup oleh admin';
      updateDB((prev) => ({
        ...prev,
        blocked: [...prev.blocked, { date: ds, note: reason }].sort((a, b) =>
          a.date.localeCompare(b.date)
        ),
      }));
      notify(`Tanggal ${ds} ditutup`);
    }
  };

  const handleAddBlock = () => {
    if (!nbDate) {
      notify('Pilih tanggal mulai terlebih dahulu', 'err');
      return;
    }
    const start = new Date(nbDate + 'T00:00:00');
    const end = nbEndDate && nbEndDate >= nbDate ? new Date(nbEndDate + 'T00:00:00') : start;
    const reason = nbNote.trim() || 'Ditutup oleh admin';

    const datesToBlock: string[] = [];
    const cursor = new Date(start);
    let safety = 0;
    while (cursor <= end && safety < 90) {
      const ds = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(cursor.getDate()).padStart(2, '0')}`;
      datesToBlock.push(ds);
      cursor.setDate(cursor.getDate() + 1);
      safety += 1;
    }

    updateDB((prev) => {
      const nextBlocked = [...prev.blocked];
      for (const ds of datesToBlock) {
        if (!nextBlocked.some((b) => b.date === ds)) {
          nextBlocked.push({ date: ds, note: reason });
        }
      }
      nextBlocked.sort((a, b) => a.date.localeCompare(b.date));
      return { ...prev, blocked: nextBlocked };
    });

    notify(
      datesToBlock.length > 1
        ? `${datesToBlock.length} tanggal (${nbDate} s.d. ${nbEndDate}) ditutup`
        : `Tanggal ${nbDate} ditutup`
    );
    setNbDate('');
    setNbEndDate('');
    setNbNote('');
  };

  const handleDeleteBlock = (dateStr: string) => {
    updateDB((prev) => ({
      ...prev,
      blocked: prev.blocked.filter((b) => b.date !== dateStr),
    }));
    notify(`Tanggal ${dateStr} dibuka kembali`);
  };

  const openResetModal = () => {
    setResetSelection({
      bookings: false,
      packages: false,
      blocked: false,
      customer: false,
    });
    setShowResetModal(true);
  };

  const toggleResetOption = (key: ResetDemoKey) => {
    setResetSelection((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const allResetSelected =
    resetSelection.bookings &&
    resetSelection.packages &&
    resetSelection.blocked &&
    resetSelection.customer;

  const selectedResetCount = (
    Object.values(resetSelection) as boolean[]
  ).filter(Boolean).length;

  const toggleAllResetOptions = () => {
    const nextVal = !allResetSelected;
    setResetSelection({
      bookings: nextVal,
      packages: nextVal,
      blocked: nextVal,
      customer: nextVal,
    });
  };

  const handleConfirmResetDemo = () => {
    if (selectedResetCount === 0) {
      notify('Pilih minimal satu bagian demo yang ingin direset', 'err');
      return;
    }

    const seeded = createSeedDB();
    updateDB((prev) => ({
      bookings: resetSelection.bookings ? seeded.bookings : prev.bookings,
      packages: resetSelection.packages ? seeded.packages : prev.packages,
      blocked: resetSelection.blocked ? seeded.blocked : prev.blocked,
      customer: resetSelection.customer ? seeded.customer : prev.customer,
    }));

    if (resetSelection.packages) {
      setSelPkgId(seeded.packages[0]?.id ?? 1);
    }
    if (resetSelection.bookings) {
      setPendingBooking(null);
      setInspectProofBooking(null);
      setAdmBookSearch('');
      setAdmBookStatusFilter('all');
    }
    if (resetSelection.customer) {
      setBName('');
      setBPhone('');
    }

    const resetLabels: string[] = [];
    if (resetSelection.bookings) resetLabels.push('Data Booking');
    if (resetSelection.packages) resetLabels.push('Katalog Paket');
    if (resetSelection.blocked) resetLabels.push('Kalender / Tanggal Ditutup');
    if (resetSelection.customer) resetLabels.push('Profil Pelanggan');

    setShowResetModal(false);
    notify(
      allResetSelected
        ? 'Semua data demo berhasil direset ke awal'
        : `Berhasil mereset: ${resetLabels.join(', ')}`
    );
  };

  // Customer Calendar grid generation (hanya blokir tanggal lewat & tanggal yang ditutup Admin)
  const calendarCells = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const totalDays = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; ds?: string; disabled?: boolean }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null });
    const today = todayStr();
    for (let d = 1; d <= totalDays; d++) {
      const ds = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const past = ds < today;
      const closedByAdmin = isDateBlocked(ds);
      cells.push({ day: d, ds, disabled: past || closedByAdmin });
    }
    return cells;
  }, [calYear, calMonth, db.blocked]);

  // Admin Calendar grid generation (menampilkan status tutup/tersedia + jumlah booking per tanggal)
  const adminCalendarCells = useMemo(() => {
    const firstDay = new Date(admCalYear, admCalMonth, 1).getDay();
    const totalDays = new Date(admCalYear, admCalMonth + 1, 0).getDate();
    const cells: Array<{
      day: number | null;
      ds?: string;
      past?: boolean;
      blocked?: boolean;
      bookingCount?: number;
    }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null });
    const today = todayStr();
    for (let d = 1; d <= totalDays; d++) {
      const ds = `${admCalYear}-${String(admCalMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        ds,
        past: ds < today,
        blocked: isDateBlocked(ds),
        bookingCount: getBookingCountOnDate(ds),
      });
    }
    return cells;
  }, [admCalYear, admCalMonth, db.blocked, db.bookings]);

  const myBookings = useMemo(
    () =>
      db.bookings.filter(
        (b) => b.phone === db.customer.phone || db.customer.phone === ''
      ),
    [db.bookings, db.customer.phone]
  );

  const filteredAdminBookings = useMemo(() => {
    const q = admBookSearch.trim().toLowerCase();
    return db.bookings.filter((b) => {
      if (admBookStatusFilter !== 'all' && b.status !== admBookStatusFilter) {
        return false;
      }
      if (!q) return true;
      const pkgName = (db.packages.find((p) => p.id === b.pkgId)?.name ?? '').toLowerCase();
      return (
        b.code.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.loc.toLowerCase().includes(q) ||
        b.date.toLowerCase().includes(q) ||
        b.time.toLowerCase().includes(q) ||
        pkgName.includes(q) ||
        (b.paymentMethod ?? '').toLowerCase().includes(q) ||
        (b.paymentRef ?? '').toLowerCase().includes(q)
      );
    });
  }, [db.bookings, db.packages, admBookSearch, admBookStatusFilter]);

  const doneBookings = db.bookings.filter((b) => b.status === 'done');
  const pendingCount = db.bookings.filter((b) => b.status === 'pending').length;
  const totalRevenue = doneBookings.reduce((sum, b) => sum + b.total, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-[#1e293b]">
      {/* TOP NAVIGATION (3-Zone Contract) */}
      <nav className="sticky top-0 z-50 bg-[#0b1120]/95 backdrop-blur-md border-b border-white/10 px-[5vw] py-3.5 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => go('home')}
          className="font-serif-display text-white text-lg tracking-tight whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0"
        >
          Essential Photobooth
        </button>

        <div className="hidden md:flex items-center gap-7">
          {(
            [
              ['home', 'Beranda'],
              ['packages', 'Paket'],
              ['mybookings', 'Pesanan'],
              ['admin', 'Admin'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => go(key)}
              className={`text-sm py-1 cursor-pointer bg-transparent border-0 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                page === key
                  ? 'text-white font-semibold border-[#c9a227]'
                  : 'text-[#cbd5e1] hover:text-white border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go('packages')}
            className="bg-[#c9a227] hover:bg-[#b08d1e] text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Booking Sekarang
          </button>
        </div>
      </nav>

      {/* MOBILE SUB-NAV */}
      <div className="md:hidden bg-[#0f172a] border-b border-white/10 px-[5vw] py-2 flex items-center gap-5 overflow-x-auto">
        {(
          [
            ['home', 'Beranda'],
            ['packages', 'Paket'],
            ['mybookings', 'Pesanan'],
            ['admin', 'Admin'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => go(key)}
            className={`text-xs py-1 cursor-pointer bg-transparent border-0 whitespace-nowrap shrink-0 ${
              page === key ? 'text-[#c9a227] font-semibold' : 'text-[#cbd5e1]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col">
        {/* HOME PAGE */}
        {page === 'home' && (
          <section>
            {/* EDITORIAL SPLIT HERO */}
            <div className="relative bg-[#0b1120] text-white border-b border-white/10 overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 right-[-10%] w-[520px] h-[520px] rounded-full opacity-20 blur-3xl"
                style={{
                  background: 'radial-gradient(circle, #c9a227 0%, transparent 70%)',
                }}
              />
              <div className="relative max-w-[1200px] mx-auto px-[5vw] py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-12 items-stretch">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col justify-center"
                >
                  <p className="text-xs font-semibold tracking-wider text-[#e2c265] mb-3">
                    Essential Photobooth · Area Bogor &amp; Sekitarnya
                  </p>
                  <h1 className="font-serif-display text-[clamp(2.35rem,4.2vw,3.75rem)] leading-[1.1] font-bold tracking-tight text-white">
                    Abadikan Momen <span className="text-[#c9a227]">Berharga Anda</span>
                  </h1>
                  <p className="text-[#cbd5e1] mt-5 mb-8 max-w-[520px] text-base leading-relaxed">
                    Hadirkan pengalaman photobooth cetak instan 2R/4R dan Videobooth Spin 360°
                    kualitas studio untuk pernikahan, ulang tahun, hingga acara perusahaan. Cek
                    tanggal tersedia secara real-time dan kunci jadwal langsung secara online.
                  </p>
                  <div className="flex items-center gap-4 flex-wrap">
                    <button
                      type="button"
                      onClick={() => openPackagesWithCategory('all')}
                      className="bg-[#c9a227] hover:bg-[#b08d1e] text-white font-semibold text-sm px-6 py-3.5 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <span>Pilih Paket &amp; Cek Jadwal</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => go('mybookings')}
                      className="text-sm font-semibold text-[#e2e8f0] hover:text-[#c9a227] border border-white/20 hover:border-[#c9a227] px-5 py-3.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Cek Pesanan
                    </button>
                  </div>

                  <div className="mt-9 pt-6 border-t border-white/10 flex items-center gap-3 flex-wrap text-xs text-[#94a3b8]">
                    <span>Cetak Instan 2R &amp; 4R</span>
                    <span aria-hidden="true">·</span>
                    <span>Videobooth Spin 360°</span>
                    <span aria-hidden="true">·</span>
                    <span>Mulai Rp 999.000</span>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="relative rounded-2xl overflow-hidden border border-white/15 bg-[#131d33] min-h-[280px] lg:min-h-[430px]"
                >
                  {!heroImgErr ? (
                    <>
                      <img
                        src={heroPhotoboothImg}
                        alt="Setup photobooth studio Essential Photobooth pada acara resepsi"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgErr(true)}
                        className="w-full h-full object-cover block"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120]/80 via-transparent to-transparent pointer-events-none" />
                      <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                        <div className="text-xs text-white/95 font-medium leading-relaxed">
                          Kamera DSLR Studio · Pencahayaan Profesional · Cetak Unlimited
                        </div>
                        <button
                          type="button"
                          onClick={() => openPackagesWithCategory('all')}
                          className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#e2c265] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>Daftar Harga</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#131d33] to-[#1e293b]">
                      <Camera className="w-10 h-10 text-[#c9a227] mb-3" />
                      <p className="font-serif-display text-lg text-white">Essential Photobooth</p>
                      <p className="text-xs text-[#94a3b8] mt-1">Kualitas Studio untuk Setiap Momen</p>
                    </div>
                  )}
                </motion.div>
              </div>
            </div>

            {/* FULL-WIDTH 4-COLUMN VALUE PROPOSITION STRIP */}
            <div className="bg-white border-b border-[#e2e8f0]">
              <div className="max-w-[1200px] mx-auto px-[5vw] py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="flex items-start gap-3">
                  <Camera className="w-5 h-5 text-[#c9a227] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-[#0f172a]">Unlimited Print &amp; Video</div>
                    <p className="text-xs text-[#64748b] mt-0.5 leading-relaxed">
                      Cetak foto dan take video sepuasnya selama jam layanan acara.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#c9a227] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-[#0f172a]">Gratis Transport Bogor</div>
                    <p className="text-xs text-[#64748b] mt-0.5 leading-relaxed">
                      Bebas ongkos antar &amp; instalasi peralatan untuk wilayah Bogor Area.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FileImage className="w-5 h-5 text-[#c9a227] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-[#0f172a]">Custom Overlay &amp; Frame</div>
                    <p className="text-xs text-[#64748b] mt-0.5 leading-relaxed">
                      Template desain eksklusif sesuai tema acara plus soft copy &amp; boomerang.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#c9a227] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-[#0f172a]">Booking Jadwal 24 Jam</div>
                    <p className="text-xs text-[#64748b] mt-0.5 leading-relaxed">
                      Pilih jam mulai fleksibel 00:00–23:00 dengan pembayaran QRIS, VA, atau E-Wallet.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* SERVICES SHOWCASE */}
            <div className="max-w-[1200px] mx-auto px-[5vw] py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div>
                  <h2 className="font-serif-display text-[1.9rem] font-bold text-[#0f172a]">
                    Layanan Utama Kami
                  </h2>
                  <p className="text-[#64748b] mt-1.5 text-sm max-w-[560px]">
                    Setiap paket dilengkapi kru profesional, desain frame kustom sesuai tema acara,
                    dan properti foto lengkap agar tamu betah mengabadikan momen.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openPackagesWithCategory('all')}
                  className="text-sm font-semibold text-[#b08d1e] hover:text-[#0f172a] inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto whitespace-nowrap shrink-0"
                >
                  <span>Jelajahi Semua Paket</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-16">
                <article className="group bg-white border border-[#e2e8f0] hover:border-[#c9a227] rounded-2xl overflow-hidden flex flex-col transition-colors">
                  <div className="aspect-[4/3] bg-[#f1f5f9] overflow-hidden relative">
                    {!printImgErr ? (
                      <img
                        src={servicePhotoboothPrintImg}
                        alt="Hasil cetak instan Photobooth 2R dan 4R dengan kamera DSLR"
                        referrerPolicy="no-referrer"
                        onError={() => setPrintImgErr(true)}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 block"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-[#64748b]">
                        <Camera className="w-8 h-8 text-[#c9a227] mb-2" />
                        <span className="text-sm font-medium">Photobooth Cetak Instan 2R &amp; 4R</span>
                      </div>
                    )}
                  </div>
                  <div className="p-6 sm:p-7 flex-1 flex flex-col">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-serif-display text-xl font-bold text-[#0f172a]">
                        01. Photobooth Cetak Instan 2R &amp; 4R
                      </h3>
                      <span className="text-xs font-bold text-[#b08d1e] tabular-nums whitespace-nowrap">
                        Mulai Rp 1.650.000
                      </span>
                    </div>
                    <p className="text-sm text-[#64748b] mt-2.5 leading-relaxed flex-1">
                      Kamera DSLR dengan studio lighting menghasilkan cetakan foto strip 2R maupun
                      postcard 4R yang tajam, warna konsisten, dan langsung jadi dalam hitungan detik
                      sebagai suvenir tamu.
                    </p>
                    <div className="mt-5 pt-4 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#475569] gap-3">
                      <span>Unlimited Print · Custom Frame · Soft Copy</span>
                      <button
                        type="button"
                        onClick={() => openPackagesWithCategory('Photobooth 2R')}
                        className="font-semibold text-[#0f172a] hover:text-[#c9a227] cursor-pointer whitespace-nowrap"
                      >
                        Lihat Paket 2R &amp; 4R →
                      </button>
                    </div>
                  </div>
                </article>

                <article className="group bg-white border border-[#e2e8f0] hover:border-[#c9a227] rounded-2xl overflow-hidden flex flex-col transition-colors">
                  <div className="aspect-[4/3] bg-[#f1f5f9] overflow-hidden relative">
                    {!spinImgErr ? (
                      <img
                        src={serviceSpin360Img}
                        alt="Platform Videobooth Spin 360 di ruang acara modern"
                        referrerPolicy="no-referrer"
                        onError={() => setSpinImgErr(true)}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 block"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-[#64748b]">
                        <Camera className="w-8 h-8 text-[#c9a227] mb-2" />
                        <span className="text-sm font-medium">Videobooth Spin 360</span>
                      </div>
                    )}
                  </div>
                  <div className="p-6 sm:p-7 flex-1 flex flex-col">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-serif-display text-xl font-bold text-[#0f172a]">
                        02. Videobooth Spin 360°
                      </h3>
                      <span className="text-xs font-bold text-[#b08d1e] tabular-nums whitespace-nowrap">
                        Mulai Rp 999.000
                      </span>
                    </div>
                    <p className="text-sm text-[#64748b] mt-2.5 leading-relaxed flex-1">
                      Rekaman video slow-motion 360 derajat dengan pencahayaan ring lighting dan
                      overlay grafis musik/acara yang langsung siap diunduh serta dibagikan ke
                      media sosial tamu.
                    </p>
                    <div className="mt-5 pt-4 border-t border-[#e2e8f0] flex items-center justify-between text-xs text-[#475569] gap-3">
                      <span>Unlimited Video · Custom Overlay · Boomerang</span>
                      <button
                        type="button"
                        onClick={() => openPackagesWithCategory('Videobooth Spin 360')}
                        className="font-semibold text-[#0f172a] hover:text-[#c9a227] cursor-pointer whitespace-nowrap"
                      >
                        Lihat Paket Spin 360 →
                      </button>
                    </div>
                  </div>
                </article>
              </div>

              {/* REAL PORTFOLIO GALLERY */}
              <div className="border-t border-[#e2e8f0] pt-14 mb-16">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                  <div>
                    <h2 className="font-serif-display text-2xl font-bold text-[#0f172a]">
                      Portofolio &amp; Hasil Cetak Nyata
                    </h2>
                    <p className="text-sm text-[#64748b] mt-1.5 max-w-[560px]">
                      Dokumentasi asli hasil cetak 2R, 4R, buku tamu kenangan, hingga template acara
                      perusahaan dari event Essential Photobooth.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#64748b]">
                    Klik foto untuk memperbesar
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {PORTFOLIO_GALLERY.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveGalleryItem(item)}
                      className="group text-left bg-white border border-[#e2e8f0] hover:border-[#c9a227] rounded-2xl overflow-hidden flex flex-col transition-colors cursor-pointer"
                    >
                      <div className="relative aspect-square w-full bg-[#f1f5f9] overflow-hidden">
                        {!galleryImgErrs[item.id] ? (
                          <>
                            <img
                              src={item.src}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setGalleryImgErrs((prev) => ({ ...prev, [item.id]: true }))
                              }
                              className="w-full h-full object-cover object-[center_48%] group-hover:scale-[1.04] transition-transform duration-300 block"
                            />
                            <div className="absolute inset-0 bg-[#0f172a]/0 group-hover:bg-[#0f172a]/20 transition-colors flex items-end justify-end p-3">
                              <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/95 text-[#0f172a] text-[11px] font-semibold px-2.5 py-1 rounded-md">
                                Perbesar
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-[#64748b]">
                            <Camera className="w-7 h-7 text-[#c9a227] mb-2" />
                            <span className="text-xs font-medium text-center">{item.title}</span>
                          </div>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="text-[11px] font-semibold text-[#b08d1e] mb-1">
                          {item.category}
                        </div>
                        <h3 className="font-semibold text-sm text-[#0f172a] leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#64748b] mt-1.5 leading-relaxed">
                          {item.caption}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* EVENT TYPES + 3-STEP WORKFLOW */}
              <div className="border-t border-[#e2e8f0] pt-14 mb-16">
                <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.4fr] gap-10 items-start">
                  <div>
                    <h2 className="font-serif-display text-2xl font-bold text-[#0f172a] mb-2">
                      Cocok untuk Berbagai Acara
                    </h2>
                    <p className="text-sm text-[#64748b] leading-relaxed mb-5">
                      Mulai dari acara keluarga hingga seremonial kantor, tim kami menyesuaikan tata
                      letak booth, properti, dan desain cetakan dengan suasana acara Anda.
                    </p>
                    <ul className="space-y-2.5 text-sm text-[#334155]">
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#c9a227] shrink-0" />
                        <span>Pernikahan, Resepsi &amp; Acara Lamaran</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#c9a227] shrink-0" />
                        <span>Ulang Tahun, Sweet Seventeen &amp; Aqiqah</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#c9a227] shrink-0" />
                        <span>Acara Perusahaan, Gathering &amp; Launching Produk</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#c9a227] shrink-0" />
                        <span>Wisuda, Prom Night &amp; Reuni Sekolah</span>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-serif-display text-xl font-bold text-[#0f172a] mb-4">
                      3 Langkah Mudah Mengunci Jadwal
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5">
                        <div className="text-xs font-semibold text-[#b08d1e] mb-2">Langkah 01</div>
                        <h4 className="font-semibold text-sm text-[#0f172a] mb-1.5">
                          Pilih Paket &amp; Tanggal
                        </h4>
                        <p className="text-xs text-[#64748b] leading-relaxed">
                          Tentukan paket 2R, 4R, atau Spin 360 lalu pilih tanggal dan jam mulai 24
                          jam yang masih tersedia.
                        </p>
                      </div>
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5">
                        <div className="text-xs font-semibold text-[#b08d1e] mb-2">Langkah 02</div>
                        <h4 className="font-semibold text-sm text-[#0f172a] mb-1.5">
                          Bayar DP &amp; Unggah Bukti
                        </h4>
                        <p className="text-xs text-[#64748b] leading-relaxed">
                          Bayar DP 50% atau lunas via QRIS, Virtual Account, maupun E-Wallet dan
                          kirim bukti transfer.
                        </p>
                      </div>
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5">
                        <div className="text-xs font-semibold text-[#b08d1e] mb-2">Langkah 03</div>
                        <h4 className="font-semibold text-sm text-[#0f172a] mb-1.5">
                          Tim Hadir di Venue
                        </h4>
                        <p className="text-xs text-[#64748b] leading-relaxed">
                          Setelah terkonfirmasi, jadwal Anda terkunci dan tim kami siap bertugas di
                          lokasi acara.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* FAQ ACCORDION */}
              <div className="border-t border-[#e2e8f0] pt-14 mb-16">
                <div className="max-w-[820px] mx-auto">
                  <div className="text-center mb-8">
                    <h2 className="font-serif-display text-2xl font-bold text-[#0f172a]">
                      Pertanyaan yang Sering Diajukan
                    </h2>
                    <p className="text-sm text-[#64748b] mt-1.5">
                      Informasi penting seputar layanan photobooth, desain kustom, dan jadwal booking.
                    </p>
                  </div>
                  <div className="space-y-3">
                    {FAQ_ITEMS.map((faq, idx) => {
                      const isOpen = openFaqIdx === idx;
                      return (
                        <div
                          key={faq.q}
                          className={`bg-white rounded-2xl border transition-colors ${
                            isOpen ? 'border-[#c9a227]' : 'border-[#e2e8f0]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                            aria-expanded={isOpen}
                            className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                          >
                            <span className="font-semibold text-sm text-[#0f172a]">{faq.q}</span>
                            <ChevronDown
                              className={`w-4 h-4 text-[#64748b] shrink-0 transition-transform duration-200 ${
                                isOpen ? 'rotate-180 text-[#c9a227]' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <div className="px-6 pb-5 pt-1 text-sm text-[#475569] leading-relaxed border-t border-[#f1f5f9]">
                              {faq.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* FINAL CONVERSION CALLOUT */}
              <div className="bg-[#0b1120] text-white rounded-2xl p-8 sm:p-10 mb-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-white/10">
                <div className="max-w-[580px]">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#e2c265] mb-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Jadwal Aman &amp; Tanpa Biaya Tersembunyi</span>
                  </div>
                  <h2 className="font-serif-display text-2xl sm:text-[1.85rem] font-bold text-white leading-snug">
                    Siap Mengabadikan Momen Spesial Anda?
                  </h2>
                  <p className="text-sm text-[#cbd5e1] mt-2 leading-relaxed">
                    Amankan tanggal acara Anda sebelum penuh. Pilih paket yang sesuai atau tanyakan
                    kebutuhan khusus acara Anda bersama tim kami.
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => openPackagesWithCategory('all')}
                    className="bg-[#c9a227] hover:bg-[#b08d1e] text-white font-semibold text-sm px-6 py-3 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>Booking Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href={SOCIAL_LINKS.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border border-white/25 hover:border-[#c9a227] text-white hover:text-[#e2c265] font-semibold text-sm px-5 py-3 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Konsultasi WhatsApp
                  </a>
                </div>
              </div>

              {/* LOGO-ONLY SOCIAL LINKS */}
              <div className="text-center pt-8 px-5 pb-2 border-t border-[#e2e8f0]">
                <h3 className="font-serif-display text-[1.35rem] font-bold text-[#0f172a] mb-4">
                  Ikuti &amp; Hubungi Kami
                </h3>
                <div className="flex justify-center items-stretch gap-3.5 flex-wrap">
                  <a
                    href={SOCIAL_LINKS.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="flex items-center justify-center w-12 h-12 p-2 border border-[#e2e8f0] rounded-xl bg-white text-[#16a34a] hover:border-[#16a34a] transition-colors"
                  >
                    <svg viewBox="0 0 32 32" className="w-6 h-6 block">
                      <path
                        fill="currentColor"
                        d="M16 3.2A12.5 12.5 0 0 0 5.25 22.1L3.5 28.5l6.55-1.72A12.5 12.5 0 1 0 16 3.2Zm0 22.7a10.1 10.1 0 0 1-5.15-1.4l-.37-.22-3.88 1.02 1.04-3.78-.24-.39A10.2 10.2 0 1 1 16 25.9Zm5.6-7.63c-.3-.15-1.78-.88-2.06-.98-.28-.1-.48-.15-.68.15-.2.3-.78.98-.95 1.18-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.46-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.68-1.64-.93-2.25-.24-.59-.49-.51-.68-.52h-.58c-.2 0-.52.08-.8.37-.28.3-1.05 1.03-1.05 2.52s1.08 2.92 1.23 3.12c.15.2 2.12 3.23 5.13 4.53.72.31 1.28.5 1.72.64.72.23 1.38.2 1.9.12.58-.09 1.78-.73 2.03-1.44.25-.71.25-1.32.17-1.44-.08-.13-.28-.2-.58-.35Z"
                      />
                    </svg>
                  </a>
                  <a
                    href={SOCIAL_LINKS.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="flex items-center justify-center w-12 h-12 p-2 border border-[#e2e8f0] rounded-xl bg-white text-[#db2777] hover:border-[#db2777] transition-colors"
                  >
                    <svg viewBox="0 0 24 24" className="w-5 h-5 block">
                      <rect
                        x="3"
                        y="3"
                        width="18"
                        height="18"
                        rx="5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                      <circle
                        cx="12"
                        cy="12"
                        r="4.2"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                      <circle cx="17.7" cy="6.5" r="1.25" fill="currentColor" />
                    </svg>
                  </a>
                  <a
                    href={SOCIAL_LINKS.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok"
                    className="flex items-center justify-center w-12 h-12 p-2 border border-[#e2e8f0] rounded-xl bg-white text-[#0f172a] hover:border-[#0f172a] transition-colors"
                  >
                    <svg viewBox="0 0 24 24" className="w-5 h-5 block">
                      <path
                        fill="currentColor"
                        d="M19.6 8.2a7.1 7.1 0 0 1-4.35-1.48v8.05a6.1 6.1 0 1 1-5.28-6.04v3.13a3.02 3.02 0 1 0 2.15 2.9V2.5h3.13c.16 1.75 1.16 3.27 2.68 4.1.5.27 1.06.45 1.67.53v1.07Z"
                      />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* PACKAGES PAGE */}
        {page === 'packages' && (
          <section className="max-w-[1160px] mx-auto px-[5vw] py-14 w-full">
            <div className="mb-8 border-b border-[#e2e8f0] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div>
                <h2 className="font-serif-display text-[1.9rem] font-bold text-[#0f172a]">
                  Katalog Paket Layanan
                </h2>
                <p className="text-[#64748b] mt-1.5 text-sm">
                  Harga transparan tanpa biaya tersembunyi — seluruh paket mencakup operator,
                  desain kustom, dan gratis transport wilayah Bogor Area.
                </p>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#f1f5f9] border border-[#e2e8f0] rounded-xl self-start lg:self-auto flex-wrap">
                <button
                  type="button"
                  onClick={() => setPkgCategoryFilter('all')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    pkgCategoryFilter === 'all'
                      ? 'bg-[#0f172a] text-white'
                      : 'text-[#475569] hover:text-[#0f172a]'
                  }`}
                >
                  Semua Paket
                </button>
                {packageCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPkgCategoryFilter(cat)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      pkgCategoryFilter === cat
                        ? 'bg-[#0f172a] text-white'
                        : 'text-[#475569] hover:text-[#0f172a]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {visiblePackageCategories.map((category) => {
              const items = activePackages.filter((p) => p.cat === category);
              return (
                <div key={category} className="mb-12 last:mb-0">
                  <div className="flex items-baseline justify-between gap-4 mb-5">
                    <h3 className="font-serif-display text-xl font-bold text-[#0f172a]">
                      {category}
                    </h3>
                    <span className="text-xs text-[#64748b] font-medium">
                      {items.length} Pilihan Paket
                    </span>
                  </div>
                  <div
                    className={`grid grid-cols-1 md:grid-cols-2 ${
                      items.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                    } gap-6`}
                  >
                    {items.map((p) => {
                      const isFeatured = p.duration === '3 Jam';
                      return (
                        <div
                          key={p.id}
                          className={`bg-white rounded-2xl p-7 flex flex-col transition-colors ${
                            isFeatured
                              ? 'border-2 border-[#c9a227]'
                              : 'border border-[#e2e8f0] hover:border-[#cbd5e1]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs text-[#64748b] mb-2">
                            <span className="font-medium">{p.cat}</span>
                            {isFeatured ? (
                              <span className="font-semibold text-[#b08d1e]">Pilihan Favorit</span>
                            ) : (
                              <span>{p.duration}</span>
                            )}
                          </div>
                          <h4 className="font-serif-display text-xl font-bold text-[#0f172a]">
                            {p.name}
                          </h4>
                          <div className="text-2xl font-bold text-[#c9a227] mt-3 mb-1 tabular-nums">
                            {formatRupiah(p.price)}
                          </div>
                          <div className="text-xs text-[#64748b] mb-5">Durasi layanan {p.duration}</div>
                          <ul className="list-none text-left text-sm text-[#475569] mb-6 space-y-2 flex-1 border-t border-[#e2e8f0] pt-4">
                            {p.features.map((feat, fIdx) => (
                              <li key={fIdx} className="flex items-start gap-2">
                                <Check className="w-4 h-4 text-[#c9a227] shrink-0 mt-0.5" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                          <button
                            type="button"
                            onClick={() => startBooking(p.id)}
                            className={`w-full font-semibold px-5 py-2.5 rounded-[10px] text-sm transition-colors cursor-pointer ${
                              isFeatured
                                ? 'bg-[#c9a227] hover:bg-[#b08d1e] text-white'
                                : 'bg-[#0f172a] hover:bg-[#1e293b] text-white'
                            }`}
                          >
                            Pilih Paket
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* BOOKING FORM PAGE */}
        {page === 'booking' && (
          <section className="max-w-[960px] mx-auto px-[5vw] py-14 w-full">
            <h2 className="font-serif-display text-[1.9rem] font-bold mb-1.5 text-[#0f172a]">
              Form Pemesanan
            </h2>
            <p className="text-[#64748b] mb-8 text-sm">
              Pilih tanggal tersedia pada kalender dan lengkapi detail acara Anda di bawah ini.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Left column: Package & Calendar */}
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6 flex flex-col">
                <h4 className="font-semibold text-[#0f172a] mb-4">01. Paket &amp; Jadwal</h4>

                <div className="mb-4">
                  <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                    Paket
                  </label>
                  <select
                    value={selPkgId}
                    onChange={(e) => setSelPkgId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm bg-white focus:outline-none focus:border-[#c9a227]"
                  >
                    {packageCategories.map((cat) => (
                      <optgroup key={cat} label={cat}>
                        {activePackages
                          .filter((p) => p.cat === cat)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} — {formatRupiah(p.price)} ({p.duration})
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                    Pilih Tanggal Acara
                  </label>
                  <div className="border-[1.5px] border-[#e2e8f0] rounded-xl p-3 bg-white">
                    <div className="flex justify-between items-center mb-2.5">
                      <button
                        type="button"
                        onClick={() => shiftCal(-1)}
                        className="border-[1.5px] border-[#e2e8f0] hover:border-[#0f172a] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer bg-white"
                      >
                        ‹
                      </button>
                      <strong className="text-sm text-[#0f172a]">
                        {MONTH_NAMES[calMonth]} {calYear}
                      </strong>
                      <button
                        type="button"
                        onClick={() => shiftCal(1)}
                        className="border-[1.5px] border-[#e2e8f0] hover:border-[#0f172a] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer bg-white"
                      >
                        ›
                      </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {DAY_NAMES.map((d) => (
                        <div key={d} className="text-[0.72rem] text-[#94a3b8] py-1">
                          {d}
                        </div>
                      ))}
                      {calendarCells.map((cell, idx) =>
                        cell.day === null ? (
                          <div key={`empty-${idx}`} />
                        ) : (
                          <button
                            key={cell.ds}
                            type="button"
                            disabled={cell.disabled}
                            onClick={() => cell.ds && setSelDate(cell.ds)}
                            className={`rounded-lg py-2 text-xs font-medium transition-colors ${
                              cell.disabled
                                ? 'bg-[#fef2f2] text-[#dc2626] line-through cursor-not-allowed'
                                : selDate === cell.ds
                                ? 'bg-[#c9a227] text-white font-bold cursor-pointer'
                                : 'bg-white hover:bg-[#fef3c7] text-[#1e293b] cursor-pointer'
                            }`}
                          >
                            {cell.day}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-[#64748b] mt-2">
                    {selDate ? (
                      <>
                        Terpilih: <strong className="text-[#0f172a]">{selDate}</strong> ✓
                      </>
                    ) : (
                      'Tanggal dicoret merah = sudah penuh / diblokir.'
                    )}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                    Jam Mulai
                  </label>
                  <select
                    value={bTime}
                    onChange={(e) => setBTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm bg-white focus:outline-none focus:border-[#c9a227]"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Right column: Event & Customer Info */}
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6 flex flex-col">
                <h4 className="font-semibold text-[#0f172a] mb-4">
                  02. Detail Acara &amp; Pelanggan
                </h4>

                <div className="mb-4">
                  <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                    Nama Lengkap
                  </label>
                  <input
                    value={bName}
                    onChange={(e) => setBName(e.target.value)}
                    placeholder="cth: Budi Santoso"
                    className="w-full px-3.5 py-2.5 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm bg-white focus:outline-none focus:border-[#c9a227]"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                    No. WhatsApp
                  </label>
                  <input
                    value={bPhone}
                    onChange={(e) => setBPhone(e.target.value)}
                    placeholder="cth: 0812xxxxxxx"
                    className="w-full px-3.5 py-2.5 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm bg-white focus:outline-none focus:border-[#c9a227]"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                    Lokasi Acara
                  </label>
                  <input
                    value={bLoc}
                    onChange={(e) => setBLoc(e.target.value)}
                    placeholder="cth: Gedung Serbaguna, Jl. Merdeka No. 1"
                    className="w-full px-3.5 py-2.5 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm bg-white focus:outline-none focus:border-[#c9a227]"
                  />
                </div>

                <div className="mb-5">
                  <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                    Catatan (opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={bNotes}
                    onChange={(e) => setBNotes(e.target.value)}
                    placeholder="Tema acara, warna backdrop, dsb."
                    className="w-full px-3.5 py-2.5 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm bg-white focus:outline-none focus:border-[#c9a227]"
                  />
                </div>

                <div className="mt-auto border-t-[1.5px] border-[#e2e8f0] pt-4">
                  <div className="flex justify-between items-center mb-3.5">
                    <strong className="text-[#0f172a]">Total</strong>
                    <strong className="text-2xl font-bold text-[#c9a227] tabular-nums">
                      {selectedPkg ? formatRupiah(selectedPkg.price) : 'Rp 0'}
                    </strong>
                  </div>
                  <button
                    type="button"
                    disabled={!selDate}
                    onClick={handleSubmitBooking}
                    className="w-full bg-[#c9a227] hover:bg-[#b08d1e] disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-[10px] text-sm transition-colors cursor-pointer"
                  >
                    Buat Booking
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* PAYMENT PAGE */}
        {page === 'payment' && pendingBooking && (
          <section className="max-w-[600px] mx-auto px-[5vw] py-14 w-full">
            <div className="bg-white border border-[#e2e8f0] rounded-2xl p-7">
              <h2 className="font-serif-display text-2xl font-bold text-[#0f172a]">
                Pembayaran Pesanan
              </h2>
              <p className="text-[#64748b] text-sm mt-1.5 mb-4">
                Selesaikan transfer / QRIS sesuai nominal di bawah, lalu kirim bukti pembayaran agar
                pesanan dapat diverifikasi &amp; dikonfirmasi.
              </p>

              <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <strong className="block text-amber-950 mb-0.5">
                    Status Pesanan: Belum Dibayar
                  </strong>
                  Pesanan <strong>belum terkonfirmasi</strong> dan jadwal belum dikunci sebelum Anda
                  menyelesaikan pembayaran serta mengunggah bukti pembayaran / referensi transfer.
                </div>
              </div>

              <table className="w-full border-collapse text-sm">
                <tbody>
                  <tr className="border-b border-[#e2e8f0]">
                    <td className="py-2.5 text-[#64748b]">Kode Booking</td>
                    <td className="py-2.5 text-right font-semibold text-[#0f172a]">
                      {pendingBooking.code}
                    </td>
                  </tr>
                  <tr className="border-b border-[#e2e8f0]">
                    <td className="py-2.5 text-[#64748b]">Paket</td>
                    <td className="py-2.5 text-right text-[#0f172a]">
                      {getPkg(pendingBooking.pkgId)?.name ?? '-'}
                    </td>
                  </tr>
                  <tr className="border-b border-[#e2e8f0]">
                    <td className="py-2.5 text-[#64748b]">Tanggal</td>
                    <td className="py-2.5 text-right text-[#0f172a]">
                      {pendingBooking.date} · {pendingBooking.time}
                    </td>
                  </tr>
                  <tr className="border-b border-[#e2e8f0]">
                    <td className="py-2.5 text-[#64748b]">Lokasi</td>
                    <td className="py-2.5 text-right text-[#0f172a]">{pendingBooking.loc}</td>
                  </tr>
                  <tr>
                    <td className="py-3 font-bold text-[#0f172a]">Total Harga Paket</td>
                    <td className="py-3 text-right font-bold text-lg text-[#0f172a] tabular-nums">
                      {formatRupiah(pendingBooking.total)}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* 1. Pilih Jenis Pembayaran */}
              <div className="mt-5 pt-5 border-t border-[#e2e8f0]">
                <h4 className="font-semibold text-sm text-[#0f172a] mb-2.5">
                  1. Pilih Nominal Pembayaran
                </h4>
                <div className="grid grid-cols-2 gap-2.5 mb-5">
                  <button
                    type="button"
                    onClick={() => setPaymentType('dp')}
                    className={`p-3 rounded-xl border-[1.5px] text-left transition-colors cursor-pointer ${
                      paymentType === 'dp'
                        ? 'border-[#c9a227] bg-[#fffbeb]/70'
                        : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#64748b]">DP 50%</div>
                    <div className="text-base font-bold text-[#0f172a] tabular-nums mt-0.5">
                      {formatRupiah(Math.round(pendingBooking.total * 0.5))}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentType('full')}
                    className={`p-3 rounded-xl border-[1.5px] text-left transition-colors cursor-pointer ${
                      paymentType === 'full'
                        ? 'border-[#c9a227] bg-[#fffbeb]/70'
                        : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#64748b]">Bayar Penuh (100%)</div>
                    <div className="text-base font-bold text-[#0f172a] tabular-nums mt-0.5">
                      {formatRupiah(pendingBooking.total)}
                    </div>
                  </button>
                </div>

                {/* 2. Pilih Metode Pembayaran */}
                <h4 className="font-semibold text-sm text-[#0f172a] mb-2.5">
                  2. Pilih Metode Pembayaran
                </h4>

                <div className="grid grid-cols-3 gap-2 mb-3.5">
                  {(
                    [
                      { key: 'qris', label: 'QRIS', Icon: QrCode },
                      { key: 'bank', label: 'Transfer / VA', Icon: Building2 },
                      { key: 'ewallet', label: 'E-Wallet', Icon: Wallet },
                    ] as const
                  ).map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectPaymentCategory(key)}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        paymentCategory === key
                          ? 'bg-[#0f172a] text-white border-[#0f172a]'
                          : 'bg-white text-[#334155] border-[#e2e8f0] hover:border-[#0f172a]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2 mb-4">
                  {PAYMENT_METHODS.filter((m) => m.category === paymentCategory).map((method) => {
                    const active = selectedPaymentId === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => {
                          setSelectedPaymentId(method.id);
                          setCopiedAccount(false);
                        }}
                        className={`w-full text-left p-3 rounded-xl border-[1.5px] transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                          active
                            ? 'border-[#c9a227] bg-[#fffbeb]/60'
                            : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#0f172a]">{method.name}</div>
                          <div className="text-xs text-[#64748b] mt-0.5">{method.detail}</div>
                        </div>
                        <span
                          className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                            active ? 'border-[#c9a227] bg-[#c9a227]' : 'border-[#cbd5e1]'
                          }`}
                        >
                          {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Instruksi Tujuan Pembayaran */}
                <div className="p-4 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] mb-5">
                  {selectedPaymentMethod.category === 'qris' && (
                    <div className="mb-4 p-4 rounded-2xl bg-white border border-[#e2e8f0] text-center">
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <span className="inline-block px-2 py-0.5 rounded bg-[#0f172a] text-white text-[10px] font-bold tracking-wider">
                          QRIS
                        </span>
                        <span className="text-xs font-bold text-[#0f172a]">
                          {selectedPaymentMethod.accountName}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#64748b] mb-3">
                        NMID: {selectedPaymentMethod.accountNumber}
                      </div>

                      {qrisDataUrl ? (
                        <div className="inline-block p-2.5 rounded-2xl border-2 border-[#0f172a]/10 bg-white shadow-sm">
                          <img
                            src={qrisDataUrl}
                            alt={`QRIS Pembayaran ${pendingBooking.code}`}
                            className="w-48 h-48 mx-auto block"
                          />
                        </div>
                      ) : (
                        <div className="w-48 h-48 mx-auto rounded-xl bg-slate-100 flex items-center justify-center text-xs text-[#64748b]">
                          Memuat QR Code...
                        </div>
                      )}

                      <p className="text-[11px] text-[#64748b] mt-3 max-w-[300px] mx-auto leading-relaxed">
                        Scan kode QR di atas menggunakan GoPay, OVO, DANA, ShopeePay, BCA Mobile,
                        Livin’, BRImo, atau aplikasi pembayaran lainnya.
                      </p>

                      {qrisDataUrl && (
                        <a
                          href={qrisDataUrl}
                          download={`QRIS-${pendingBooking.code}.png`}
                          className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] hover:border-[#0f172a] text-xs font-semibold text-[#0f172a] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Unduh QRIS
                        </a>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-medium text-[#64748b]">
                      {selectedPaymentMethod.category === 'qris'
                        ? 'Merchant ID QRIS'
                        : selectedPaymentMethod.category === 'bank'
                        ? 'Nomor Virtual Account / Rekening'
                        : 'Nomor Tujuan E-Wallet'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyAccount(selectedPaymentMethod.accountNumber)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#b08d1e] hover:text-[#0f172a] cursor-pointer"
                    >
                      {copiedAccount ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Disalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Salin
                        </>
                      )}
                    </button>
                  </div>
                  <div className="font-mono text-sm font-bold text-[#0f172a] tracking-wide">
                    {selectedPaymentMethod.accountNumber}
                  </div>
                  <div className="text-xs text-[#64748b] mt-0.5">
                    a.n. {selectedPaymentMethod.accountName}
                  </div>
                  <div className="mt-3 pt-3 border-t border-[#e2e8f0] flex items-center justify-between">
                    <span className="text-xs text-[#64748b]">Nominal yang harus dibayar:</span>
                    <strong className="text-base text-[#c9a227] tabular-nums">
                      {formatRupiah(
                        paymentType === 'full'
                          ? pendingBooking.total
                          : Math.round(pendingBooking.total * 0.5)
                      )}
                    </strong>
                  </div>
                </div>

                {/* 3. Kirim Bukti Pembayaran */}
                <h4 className="font-semibold text-sm text-[#0f172a] mb-2">
                  3. Kirim Bukti Pembayaran
                </h4>
                <p className="text-xs text-[#64748b] mb-3">
                  Unggah screenshot/foto bukti transfer atau masukkan nama pengirim/kode referensi
                  setelah Anda melakukan pembayaran.
                </p>

                <div className="space-y-3 mb-5">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                      Upload Bukti Pembayaran (Gambar/Screenshot)
                    </label>
                    <label className="flex items-center justify-center gap-2 w-full px-4 py-3 border-[1.5px] border-dashed border-[#cbd5e1] hover:border-[#c9a227] rounded-xl text-xs font-semibold text-[#334155] bg-[#f8fafc] cursor-pointer transition-colors">
                      <Upload className="w-4 h-4 text-[#c9a227]" />
                      <span>
                        {paymentProofName ? paymentProofName : 'Pilih foto / screenshot bukti bayar'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProofFileChange}
                        className="hidden"
                      />
                    </label>
                    {paymentProofDataUrl && (
                      <div className="mt-2.5 flex items-center gap-3 p-2.5 rounded-xl border border-[#e2e8f0] bg-white">
                        <img
                          src={paymentProofDataUrl}
                          alt="Preview bukti pembayaran"
                          className="w-12 h-12 rounded-lg object-cover border border-[#e2e8f0]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-[#0f172a] truncate">
                            {paymentProofName}
                          </div>
                          <div className="text-[11px] text-emerald-600">Siap dikirim</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentProofName('');
                            setPaymentProofDataUrl('');
                          }}
                          className="text-xs text-[#dc2626] font-semibold cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                      Nama Pengirim / No. Referensi Transaksi
                    </label>
                    <input
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="cth: Budi Santoso / REF-982312"
                      className="w-full px-3.5 py-2.5 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm bg-white focus:outline-none focus:border-[#c9a227]"
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!paymentProofDataUrl && !paymentRef.trim()}
                onClick={handlePay}
                className="w-full bg-[#c9a227] hover:bg-[#b08d1e] disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold py-3.5 px-4 rounded-[10px] text-sm transition-colors cursor-pointer"
              >
                Saya Sudah Bayar &amp; Kirim Bukti (
                {formatRupiah(
                  paymentType === 'full'
                    ? pendingBooking.total
                    : Math.round(pendingBooking.total * 0.5)
                )}
                )
              </button>

              {!paymentProofDataUrl && !paymentRef.trim() && (
                <p className="text-[11px] text-amber-700 text-center mt-2">
                  Tombol aktif setelah Anda mengunggah bukti transfer atau mengisi referensi
                  pembayaran.
                </p>
              )}

              <div className="mt-5 p-4 border border-[#e2e8f0] rounded-2xl bg-[#f8fafc]">
                <h4 className="font-semibold text-base text-[#0f172a] mb-1.5">
                  Konfirmasi Pesanan
                </h4>
                <p className="text-xs text-[#64748b] leading-relaxed">
                  Pesanan masih berstatus <strong>Belum Bayar</strong> sampai Anda menyelesaikan
                  pembayaran dan mengirim bukti di atas. Setelah bukti dikirim, admin akan
                  memverifikasi pembayaran terlebih dahulu sebelum jadwal dikonfirmasi.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* MY BOOKINGS PAGE */}
        {page === 'mybookings' && (
          <section className="max-w-[920px] mx-auto px-[5vw] py-14">
            <div className="flex justify-between items-center flex-wrap gap-3 mb-5">
              <h2 className="font-serif-display text-[1.7rem] font-bold text-[#0f172a]">
                Pesanan
              </h2>
              <button
                type="button"
                onClick={() => go('packages')}
                className="bg-[#c9a227] hover:bg-[#b08d1e] text-white font-semibold px-3.5 py-2 rounded-lg text-xs cursor-pointer"
              >
                + Booking Baru
              </button>
            </div>

            {myBookings.some((b) => b.status === 'pending') && (
              <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm leading-relaxed">
                  <strong className="block text-amber-950">
                    Ada pesanan yang belum dibayar
                  </strong>
                  Pesanan berstatus <strong>Belum Bayar</strong> belum dikonfirmasi dan jadwalnya
                  belum dikunci. Klik <strong>Bayar Sekarang</strong> untuk menyelesaikan
                  pembayaran sebelum menghubungi admin.
                </div>
              </div>
            )}

            {myBookings.length === 0 ? (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-8 text-center text-[#64748b]">
                Belum ada pesanan.{' '}
                <button
                  type="button"
                  onClick={() => go('packages')}
                  className="text-[#c9a227] font-semibold cursor-pointer bg-transparent border-0"
                >
                  Pilih paket sekarang →
                </button>
              </div>
            ) : (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl px-5 py-3 overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#e2e8f0] text-left text-xs text-[#64748b] uppercase tracking-wider">
                      <th className="py-2.5 px-2">Paket</th>
                      <th className="py-2.5 px-2">Acara</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2">Total</th>
                      <th className="py-2.5 px-2">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myBookings.map((b) => (
                      <tr key={b.code} className="border-b border-[#e2e8f0] last:border-0">
                        <td className="py-3 px-2">
                          <strong className="text-[#0f172a]">
                            {getPkg(b.pkgId)?.name ?? '-'}
                          </strong>
                          <br />
                          <small className="text-[#64748b]">{b.code}</small>
                        </td>
                        <td className="py-3 px-2 tabular-nums">
                          {b.date} · {b.time}
                          <br />
                          <small className="text-[#64748b]">{b.loc}</small>
                        </td>
                        <td className="py-3 px-2">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                              STATUS_BADGE_CLASS[b.status]
                            }`}
                          >
                            {STATUS_LABELS[b.status]}
                          </span>
                          {b.status === 'pending' && (
                            <div className="text-[11px] text-amber-700 font-medium mt-1">
                              Belum dibayar · belum dikonfirmasi
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-2 tabular-nums font-medium">
                          {formatRupiah(b.total)}
                          {(b.paymentMethod || b.paid) && (
                            <>
                              <br />
                              <small className="text-[#64748b] font-normal">
                                {b.paid === 0.5 ? 'DP 50%' : b.paid === 1 ? 'Lunas' : ''}
                                {b.paid && b.paymentMethod ? ' · ' : ''}
                                {b.paymentMethod || ''}
                              </small>
                            </>
                          )}
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap space-x-1.5">
                          {b.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => {
                                resetPaymentDraft();
                                setPendingBooking(b);
                                go('payment');
                              }}
                              className="bg-[#c9a227] hover:bg-[#b08d1e] text-white font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                            >
                              Bayar Sekarang
                            </button>
                          )}
                          {(b.status === 'paid' || b.status === 'confirmed') && (
                            <a
                              href={SOCIAL_LINKS.whatsapp}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block bg-[#dcfce7] text-[#166534] hover:brightness-95 font-semibold px-3 py-1.5 rounded-lg text-xs"
                            >
                              Konfirmasi WA
                            </a>
                          )}
                          {['pending', 'paid', 'confirmed'].includes(b.status) ? (
                            <button
                              type="button"
                              onClick={() => handleCustomerCancel(b.code)}
                              className="bg-[#fee2e2] text-[#b91c1c] hover:bg-[#fecaca] font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                            >
                              Batalkan
                            </button>
                          ) : b.status === 'done' ? (
                            <span className="text-emerald-600 text-xs font-medium">
                              ✓ Terima kasih!
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ADMIN PAGE */}
        {page === 'admin' && (
          <section
            className={
              admOk
                ? 'w-full flex-1 flex flex-col md:flex-row items-stretch'
                : 'max-w-[1000px] mx-auto px-[5vw] py-14'
            }
          >
            {!admOk ? (
              <div className="max-w-[440px] mx-auto mt-4">
                <div className="flex items-center justify-between text-xs text-[#64748b] mb-4">
                  <span>AREA KHUSUS ADMIN</span>
                  <span>Essential Photobooth</span>
                </div>
                <div className="relative overflow-hidden border border-[#e8edf4] rounded-3xl p-7 sm:p-8 bg-gradient-to-br from-white to-[#fbfcff] shadow-[0_22px_65px_rgba(15,23,42,0.13)]">
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#c9a227] via-[#f3d477] to-[#c9a227]" />
                  <div className="w-16 h-16 mx-auto mb-4 rounded-[20px] bg-gradient-to-br from-[#0f172a] to-[#243b5c] flex items-center justify-center text-[#f3cf65] text-2xl shadow-[0_10px_25px_rgba(15,23,42,0.2)]">
                    ✦
                  </div>
                  <h3 className="font-serif-display text-center text-[1.7rem] text-[#0f172a] font-bold">
                    Selamat Datang
                  </h3>
                  <p className="text-center text-[#64748b] text-sm leading-relaxed mt-2 mb-6 max-w-[300px] mx-auto">
                    Masuk ke panel administrator untuk mengelola booking, paket layanan, dan jadwal
                    Essential Photobooth.
                  </p>

                  {loginError && (
                    <div
                      role="alert"
                      className="p-3 border border-[#fecaca] bg-[#fef2f2] text-[#b91c1c] rounded-[10px] text-xs mb-4 leading-relaxed"
                    >
                      {loginError}
                    </div>
                  )}

                  <form onSubmit={handleAdminLogin} autoComplete="on">
                    <div className="mb-4">
                      <label
                        htmlFor="aUser"
                        className="block text-xs font-semibold text-[#334155] mb-1.5"
                      >
                        Username Admin
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#94a3b8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="aUser"
                          name="username"
                          autoComplete="username"
                          value={aUser}
                          onChange={(e) => setAUser(e.target.value)}
                          placeholder="Masukkan username"
                          required
                          className="w-full h-12 pl-10 pr-4 border-[1.5px] border-[#e2e8f0] rounded-xl text-sm bg-white focus:outline-none focus:border-[#c9a227]"
                        />
                      </div>
                    </div>

                    <div className="mb-5">
                      <label
                        htmlFor="aPass"
                        className="block text-xs font-semibold text-[#334155] mb-1.5"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#94a3b8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="aPass"
                          name="password"
                          type={showPass ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={aPass}
                          onChange={(e) => setAPass(e.target.value)}
                          placeholder="Masukkan password"
                          required
                          className="w-full h-12 pl-10 pr-12 border-[1.5px] border-[#e2e8f0] rounded-xl text-sm bg-white focus:outline-none focus:border-[#c9a227]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((v) => !v)}
                          aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a] rounded-lg cursor-pointer"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={lockRemaining > 0}
                      className="w-full h-12 bg-[#c9a227] hover:bg-[#b08d1e] disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-sm shadow-[0_8px_18px_rgba(201,162,39,0.2)] transition-colors cursor-pointer"
                    >
                      Masuk ke Dashboard →
                    </button>
                  </form>

                  {lockRemaining > 0 && (
                    <div className="mt-3 text-center text-[#b91c1c] text-xs">
                      Terlalu banyak percobaan. Coba lagi dalam {lockRemaining} detik.
                    </div>
                  )}

                  <div className="flex items-center justify-center gap-1.5 mt-5 text-[#94a3b8] text-xs">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Akses terbatas · Pastikan akun Anda aman</span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <aside className="w-full md:w-60 lg:w-64 shrink-0 bg-white border-b md:border-b-0 md:border-r border-[#e2e8f0] px-4 py-5 md:py-7 flex flex-col justify-between gap-6">
                  <div>
                    <h2 className="font-serif-display text-xl font-bold text-[#0f172a] px-2 mb-4">
                      Dashboard Admin
                    </h2>
                    <nav aria-label="Menu Admin" className="flex flex-col gap-1.5">
                      {(
                        [
                          ['dash', 'Dashboard', LayoutDashboard],
                          ['book', 'Booking', ClipboardList],
                          ['pkg', 'Paket', Package],
                          ['block', 'Atur Kalender', CalendarDays],
                        ] as const
                      ).map(([key, label, Icon]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setAdmTab(key)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-[10px] text-sm font-semibold transition-colors cursor-pointer flex items-center gap-2.5 ${
                            admTab === key
                              ? 'bg-[#0f172a] text-white'
                              : 'bg-transparent text-[#1e293b] hover:bg-[#f1f5f9]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </nav>
                  </div>

                  <div className="pt-4 border-t border-[#e2e8f0] flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={openResetModal}
                      className="w-full text-left px-3.5 py-2.5 rounded-[10px] text-sm font-semibold text-[#1e293b] hover:bg-[#f1f5f9] transition-colors cursor-pointer flex items-center gap-2.5"
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" />
                      <span>Reset Demo</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAdminLogout}
                      className="w-full text-left px-3.5 py-2.5 rounded-[10px] text-sm font-semibold text-[#b91c1c] hover:bg-[#fef2f2] transition-colors cursor-pointer flex items-center gap-2.5"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </aside>

                <div className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 md:py-8">
                  <div className="max-w-[1160px]">

                {/* ADMIN DASHBOARD TAB */}
                {admTab === 'dash' && (
                  <div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5">
                        <small className="text-[#64748b] text-xs font-medium">Total Booking</small>
                        <h3 className="text-2xl font-bold mt-1 text-[#0f172a] tabular-nums">
                          {db.bookings.length}
                        </h3>
                      </div>
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5">
                        <small className="text-[#64748b] text-xs font-medium">Menunggu Konfirmasi</small>
                        <h3 className="text-2xl font-bold mt-1 text-amber-600 tabular-nums">
                          {pendingCount}
                        </h3>
                      </div>
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5">
                        <small className="text-[#64748b] text-xs font-medium">Tanggal Ditutup Admin</small>
                        <h3 className="text-2xl font-bold mt-1 text-blue-600 tabular-nums">
                          {db.blocked.length}
                        </h3>
                      </div>
                      <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5">
                        <small className="text-[#64748b] text-xs font-medium">Pendapatan (selesai)</small>
                        <h3 className="text-2xl font-bold mt-1 text-emerald-600 tabular-nums">
                          {formatRupiah(totalRevenue)}
                        </h3>
                      </div>
                    </div>

                    <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6 overflow-x-auto">
                      <h4 className="font-semibold text-[#0f172a] mb-3">Booking Terbaru</h4>
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#e2e8f0] text-left text-xs text-[#64748b] uppercase tracking-wider">
                            <th className="py-2.5 px-2">Kode</th>
                            <th className="py-2.5 px-2">Pelanggan</th>
                            <th className="py-2.5 px-2">Acara</th>
                            <th className="py-2.5 px-2">Paket</th>
                            <th className="py-2.5 px-2">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {db.bookings.slice(0, 6).map((b) => (
                            <tr key={b.code} className="border-b border-[#e2e8f0] last:border-0 hover:bg-[#f8fafc] transition-colors">
                              <td className="py-2.5 px-2 font-mono text-xs font-semibold">{b.code}</td>
                              <td className="py-2.5 px-2">{b.name}</td>
                              <td className="py-2.5 px-2 tabular-nums">
                                {b.date} {b.time}
                              </td>
                              <td className="py-2.5 px-2">{getPkg(b.pkgId)?.name ?? '-'}</td>
                              <td className="py-2.5 px-2">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                    STATUS_BADGE_CLASS[b.status]
                                  }`}
                                >
                                  {STATUS_LABELS[b.status]}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ADMIN BOOKINGS TAB */}
                {admTab === 'book' && (
                  <div className="bg-white border border-[#e2e8f0] rounded-2xl px-5 py-4 overflow-x-auto">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-2 border-b border-[#e2e8f0]">
                      <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={admBookSearch}
                          onChange={(e) => setAdmBookSearch(e.target.value)}
                          placeholder="Cari kode, nama, WhatsApp, tanggal, paket, atau lokasi..."
                          aria-label="Cari booking"
                          className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border border-[#e2e8f0] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#c9a227] transition-colors"
                        />
                        {admBookSearch && (
                          <button
                            type="button"
                            onClick={() => setAdmBookSearch('')}
                            aria-label="Hapus pencarian"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a] p-1 rounded-md cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 flex-wrap">
                        <select
                          value={admBookStatusFilter}
                          onChange={(e) =>
                            setAdmBookStatusFilter(e.target.value as 'all' | BookingStatus)
                          }
                          aria-label="Filter status booking"
                          className="px-3.5 py-2.5 text-sm rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a] focus:bg-white focus:outline-none focus:border-[#c9a227] cursor-pointer"
                        >
                          <option value="all">Semua Status</option>
                          {(Object.keys(STATUS_LABELS) as BookingStatus[]).map((statusKey) => (
                            <option key={statusKey} value={statusKey}>
                              {STATUS_LABELS[statusKey]}
                            </option>
                          ))}
                        </select>
                        <span className="text-xs font-medium text-[#64748b] whitespace-nowrap">
                          Menampilkan {filteredAdminBookings.length} dari {db.bookings.length} booking
                        </span>
                      </div>
                    </div>

                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-[#e2e8f0] text-left text-xs text-[#64748b] uppercase tracking-wider">
                          <th className="py-2.5 px-2">Kode</th>
                          <th className="py-2.5 px-2">Pelanggan</th>
                          <th className="py-2.5 px-2">Acara</th>
                          <th className="py-2.5 px-2">Total</th>
                          <th className="py-2.5 px-2">Status</th>
                          <th className="py-2.5 px-2">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAdminBookings.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-10 px-4 text-center text-sm text-[#64748b]">
                              <div className="flex flex-col items-center gap-2.5">
                                <Search className="w-6 h-6 text-[#94a3b8]" />
                                <p>Tidak ada data booking yang sesuai dengan pencarian.</p>
                                {(admBookSearch || admBookStatusFilter !== 'all') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAdmBookSearch('');
                                      setAdmBookStatusFilter('all');
                                    }}
                                    className="bg-slate-100 hover:bg-slate-200 text-[#0f172a] font-semibold px-3.5 py-1.5 rounded-lg text-xs cursor-pointer"
                                  >
                                    Reset Pencarian
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ) : (
                          filteredAdminBookings.map((b) => (
                          <tr key={b.code} className="border-b border-[#e2e8f0] last:border-0 hover:bg-[#f8fafc] transition-colors">
                            <td className="py-3 px-2">
                              <span className="font-mono text-xs font-semibold text-[#0f172a]">{b.code}</span>
                              <br />
                              <small className="text-[#64748b] tabular-nums">{b.phone}</small>
                            </td>
                            <td className="py-3 px-2">{b.name}</td>
                            <td className="py-3 px-2 tabular-nums">
                              {b.date} · {b.time}
                              <br />
                              <small className="text-[#64748b]">{b.loc}</small>
                            </td>
                            <td className="py-3 px-2 tabular-nums">
                              {formatRupiah(b.total)}
                              {(b.paymentMethod || b.paid) && (
                                <>
                                  <br />
                                  <small className="text-[#64748b]">
                                    {b.paid === 0.5 ? 'DP 50%' : b.paid === 1 ? 'Lunas' : ''}
                                    {b.paid && b.paymentMethod ? ' · ' : ''}
                                    {b.paymentMethod || ''}
                                  </small>
                                </>
                              )}
                            </td>
                            <td className="py-3 px-2">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                  STATUS_BADGE_CLASS[b.status]
                                }`}
                              >
                                {STATUS_LABELS[b.status]}
                              </span>
                            </td>
                            <td className="py-3 px-2 whitespace-nowrap space-x-1.5">
                              {b.status === 'pending' && (
                                <span className="inline-block text-[11px] font-medium text-amber-700 mr-1">
                                  Belum bayar · tunggu pembayaran
                                </span>
                              )}
                              {b.status === 'paid' && (
                                <>
                                  {(b.paymentProofDataUrl || b.paymentRef) && (
                                    <button
                                      type="button"
                                      onClick={() => setInspectProofBooking(b)}
                                      className="bg-slate-100 hover:bg-slate-200 text-[#0f172a] font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer inline-flex items-center gap-1"
                                    >
                                      <FileImage className="w-3.5 h-3.5" />
                                      Bukti Bayar
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleAdminStatus(b.code, 'confirmed')}
                                    className="bg-[#c9a227] hover:bg-[#b08d1e] text-white font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                                  >
                                    Verifikasi &amp; Konfirmasi
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAdminStatus(b.code, 'pending')}
                                    className="bg-amber-100 text-amber-800 hover:bg-amber-200 font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                                  >
                                    Belum Masuk
                                  </button>
                                </>
                              )}
                              {b.status === 'confirmed' && (
                                <button
                                  type="button"
                                  onClick={() => handleAdminStatus(b.code, 'done')}
                                  className="bg-[#0f172a] hover:bg-[#1e293b] text-white font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                                >
                                  Selesai
                                </button>
                              )}
                              {['pending', 'paid', 'confirmed'].includes(b.status) && (
                                <button
                                  type="button"
                                  onClick={() => handleAdminStatus(b.code, 'cancelled')}
                                  className="bg-[#fee2e2] text-[#b91c1c] hover:bg-[#fecaca] font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                                >
                                  Batal
                                </button>
                              )}
                            </td>
                          </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* ADMIN PACKAGES TAB */}
                {admTab === 'pkg' && (
                  <div>
                    <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6 mb-5">
                      <h4 className="font-semibold text-[#0f172a] mb-3">+ Tambah Paket</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_auto] gap-2.5">
                        <input
                          value={npName}
                          onChange={(e) => setNpName(e.target.value)}
                          placeholder="Nama paket"
                          className="px-3 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                        />
                        <input
                          type="number"
                          value={npPrice}
                          onChange={(e) => setNpPrice(e.target.value)}
                          placeholder="Harga"
                          className="px-3 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                        />
                        <input
                          value={npDur}
                          onChange={(e) => setNpDur(e.target.value)}
                          placeholder="Durasi"
                          className="px-3 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                        />
                        <button
                          type="button"
                          onClick={handleAddPackage}
                          className="bg-[#c9a227] hover:bg-[#b08d1e] text-white font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer"
                        >
                          + Tambah
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {db.packages.map((p) => (
                        <div
                          key={p.id}
                          className="bg-white border border-[#e2e8f0] rounded-2xl px-5 py-4"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_auto_auto] gap-2.5 items-center">
                            <input
                              value={p.name}
                              onChange={(e) => handleEditPackage(p.id, 'name', e.target.value)}
                              className="px-3 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                            />
                            <input
                              type="number"
                              value={p.price}
                              onChange={(e) =>
                                handleEditPackage(p.id, 'price', Number(e.target.value) || 0)
                              }
                              className="px-3 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                            />
                            <input
                              value={p.duration}
                              onChange={(e) =>
                                handleEditPackage(p.id, 'duration', e.target.value)
                              }
                              className="px-3 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                            />
                            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#334155] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={p.active}
                                onChange={(e) =>
                                  handleEditPackage(p.id, 'active', e.target.checked)
                                }
                                className="w-4 h-4 accent-[#c9a227]"
                              />
                              Aktif
                            </label>
                            <button
                              type="button"
                              onClick={() => handleDeletePackage(p.id)}
                              className="bg-[#fee2e2] text-[#b91c1c] hover:bg-[#fecaca] font-semibold px-3 py-2 rounded-lg text-xs cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ADMIN CALENDAR MANAGEMENT TAB */}
                {admTab === 'block' && (
                  <div className="space-y-5">
                    <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6">
                      <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
                        <div>
                          <h4 className="font-semibold text-[#0f172a] flex items-center gap-2">
                            <CalendarDays className="w-4 h-4 text-[#c9a227]" />
                            Kelola Kalender Ketersediaan (Kontrol Penuh Admin)
                          </h4>
                          <p className="text-xs text-[#64748b] mt-1">
                            Sistem tidak menutup tanggal otomatis saat ada pesanan. Klik tanggal
                            pada kalender di bawah untuk menutup atau membuka kembali ketersediaan.
                          </p>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-[#475569]">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded border border-[#cbd5e1] bg-white inline-block" />
                            Tersedia
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded border border-red-300 bg-[#fef2f2] inline-block" />
                            Ditutup Admin
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#c9a227] inline-block" />
                            Ada pesanan
                          </span>
                        </div>
                      </div>

                      <div className="mb-4">
                        <label className="block text-xs font-semibold mb-1.5 text-[#334155]">
                          Catatan / Alasan saat klik tutup tanggal
                        </label>
                        <input
                          value={admCalNote}
                          onChange={(e) => setAdmCalNote(e.target.value)}
                          placeholder="cth: Penuh / Acara internal / Libur"
                          className="w-full sm:max-w-sm px-3.5 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                        />
                      </div>

                      <div className="border-[1.5px] border-[#e2e8f0] rounded-2xl p-4 bg-[#f8fafc]/40">
                        <div className="flex justify-between items-center mb-3">
                          <button
                            type="button"
                            onClick={() => shiftAdmCal(-1)}
                            className="border-[1.5px] border-[#e2e8f0] hover:border-[#0f172a] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer bg-white"
                          >
                            ‹ Bulan Lalu
                          </button>
                          <strong className="text-sm text-[#0f172a]">
                            {MONTH_NAMES[admCalMonth]} {admCalYear}
                          </strong>
                          <button
                            type="button"
                            onClick={() => shiftAdmCal(1)}
                            className="border-[1.5px] border-[#e2e8f0] hover:border-[#0f172a] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer bg-white"
                          >
                            Bulan Depan ›
                          </button>
                        </div>

                        <div className="grid grid-cols-7 gap-1.5 text-center">
                          {DAY_NAMES.map((d) => (
                            <div key={d} className="text-[0.72rem] font-semibold text-[#64748b] py-1">
                              {d}
                            </div>
                          ))}
                          {adminCalendarCells.map((cell, idx) =>
                            cell.day === null ? (
                              <div key={`adm-empty-${idx}`} />
                            ) : (
                              <button
                                key={cell.ds}
                                type="button"
                                disabled={cell.past}
                                onClick={() => cell.ds && handleToggleAdminDate(cell.ds)}
                                title={
                                  cell.past
                                    ? 'Tanggal sudah lewat'
                                    : cell.blocked
                                    ? 'Klik untuk membuka kembali tanggal ini'
                                    : 'Klik untuk menutup tanggal ini'
                                }
                                className={`relative rounded-xl py-2.5 px-1 text-xs font-semibold border transition-colors ${
                                  cell.past
                                    ? 'bg-slate-100 text-slate-300 border-transparent cursor-not-allowed'
                                    : cell.blocked
                                    ? 'bg-[#fef2f2] text-[#dc2626] border-red-200 hover:bg-red-100 cursor-pointer'
                                    : 'bg-white text-[#0f172a] border-[#e2e8f0] hover:border-[#c9a227] hover:bg-[#fffbeb] cursor-pointer'
                                }`}
                              >
                                <span className={cell.blocked ? 'line-through' : ''}>
                                  {cell.day}
                                </span>
                                {(cell.bookingCount ?? 0) > 0 && (
                                  <span className="block text-[10px] font-medium text-[#b08d1e] mt-0.5 leading-none">
                                    {cell.bookingCount} order
                                  </span>
                                )}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6">
                      <h4 className="font-semibold text-[#0f172a] mb-3">
                        + Tutup Tanggal / Rentang Tanggal
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1.5fr_auto] gap-2.5 items-end">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#64748b] mb-1">
                            Dari Tanggal
                          </label>
                          <input
                            type="date"
                            min={todayStr()}
                            value={nbDate}
                            onChange={(e) => setNbDate(e.target.value)}
                            className="w-full px-3 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#64748b] mb-1">
                            Sampai (opsional)
                          </label>
                          <input
                            type="date"
                            min={nbDate || todayStr()}
                            value={nbEndDate}
                            onChange={(e) => setNbEndDate(e.target.value)}
                            className="w-full px-3 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#64748b] mb-1">
                            Alasan (opsional)
                          </label>
                          <input
                            value={nbNote}
                            onChange={(e) => setNbNote(e.target.value)}
                            placeholder="cth: Libur / Penuh"
                            className="w-full px-3 py-2 border-[1.5px] border-[#e2e8f0] rounded-[10px] text-sm focus:outline-none focus:border-[#c9a227]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleAddBlock}
                          className="bg-[#c9a227] hover:bg-[#b08d1e] text-white font-semibold px-4 py-2.5 rounded-[10px] text-xs cursor-pointer"
                        >
                          Tutup Tanggal
                        </button>
                      </div>
                    </div>

                    <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6 overflow-x-auto">
                      <h4 className="font-semibold text-[#0f172a] mb-3">
                        Daftar Tanggal Ditutup ({db.blocked.length})
                      </h4>
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#e2e8f0] text-left text-xs text-[#64748b] uppercase tracking-wider">
                            <th className="py-2.5 px-2">Tanggal</th>
                            <th className="py-2.5 px-2">Alasan</th>
                            <th className="py-2.5 px-2">Pesanan di Tanggal Ini</th>
                            <th className="py-2.5 px-2 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {db.blocked.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-4 text-center text-[#64748b]">
                                Semua tanggal tersedia (belum ada tanggal yang ditutup admin)
                              </td>
                            </tr>
                          ) : (
                            db.blocked.map((b) => {
                              const ordersCount = getBookingCountOnDate(b.date);
                              return (
                                <tr
                                  key={b.date}
                                  className="border-b border-[#e2e8f0] last:border-0"
                                >
                                  <td className="py-2.5 px-2 tabular-nums font-medium">
                                    {b.date}
                                  </td>
                                  <td className="py-2.5 px-2">{b.note || '-'}</td>
                                  <td className="py-2.5 px-2 text-xs text-[#64748b]">
                                    {ordersCount > 0 ? `${ordersCount} pesanan` : 'Tidak ada'}
                                  </td>
                                  <td className="py-2.5 px-2 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteBlock(b.date)}
                                      className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                                    >
                                      Buka Kembali
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                  </div>
                </div>
              </>
            )}
          </section>
        )}
      </main>

      {/* FOOTER (WhatsApp, Instagram, and TikTok links removed as requested) */}
      <footer className="text-center p-6 text-[#94a3b8] text-xs bg-[#0f172a] mt-10">
        Abadikan Momen Berharga Anda
      </footer>

      {/* TOAST */}
      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-xl text-white text-sm font-medium shadow-[0_8px_30px_rgba(0,0,0,0.3)] z-50 ${
            toast.type === 'err' ? 'bg-[#dc2626]' : 'bg-[#059669]'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* RESET DEMO CONFIRMATION MODAL */}
      {showResetModal && (
        <div className="fixed inset-0 bg-[#0f172a]/60 flex items-center justify-center z-50 p-5">
          <div className="bg-white rounded-[18px] p-6 sm:p-7 max-w-[480px] w-full shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div>
                <h4 className="font-serif-display text-lg font-bold text-[#0f172a]">
                  Pilih Data Demo untuk Direset
                </h4>
                <p className="text-xs text-[#64748b] mt-1">
                  Centang bagian demo yang ingin dikembalikan ke kondisi awal tanpa menghapus data lainnya.
                </p>
              </div>
              <button
                type="button"
                onClick={toggleAllResetOptions}
                className="text-xs font-semibold text-[#c9a227] hover:text-[#b08d1e] whitespace-nowrap cursor-pointer pt-0.5"
              >
                {allResetSelected ? 'Batal Semua' : 'Pilih Semua'}
              </button>
            </div>

            <div className="space-y-2.5 my-5">
              {(
                [
                  {
                    key: 'bookings' as ResetDemoKey,
                    title: 'Data Booking',
                    desc: `Kosongkan data booking kembali ke kondisi awal (saat ini: ${db.bookings.length} booking)`,
                  },
                  {
                    key: 'packages' as ResetDemoKey,
                    title: 'Katalog Paket',
                    desc: `Kembalikan ke 13 paket Photobooth & Spin 360 bawaan (saat ini: ${db.packages.length} paket)`,
                  },
                  {
                    key: 'blocked' as ResetDemoKey,
                    title: 'Kalender & Tanggal Ditutup',
                    desc: `Kembalikan ke 1 jadwal terblokir demo awal (saat ini: ${db.blocked.length} tanggal)`,
                  },
                  {
                    key: 'customer' as ResetDemoKey,
                    title: 'Profil Pelanggan Browser',
                    desc:
                      db.customer.name || db.customer.phone
                        ? `Hapus riwayat sesi pelanggan (${db.customer.name || db.customer.phone})`
                        : 'Kosongkan data nama & WhatsApp pelanggan yang tersimpan di browser',
                  },
                ] as const
              ).map((item) => {
                const checked = resetSelection[item.key];
                return (
                  <label
                    key={item.key}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border-[1.5px] cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#c9a227] bg-[#c9a227]/5'
                        : 'border-[#e2e8f0] hover:border-[#cbd5e1] bg-[#f8fafc]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleResetOption(item.key)}
                      className="mt-0.5 h-4 w-4 rounded border-[#cbd5e1] accent-[#c9a227] cursor-pointer"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0f172a]">{item.title}</div>
                      <div className="text-xs text-[#64748b] mt-0.5">{item.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-semibold border border-[#e2e8f0] text-[#1e293b] hover:border-[#0f172a] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={selectedResetCount === 0}
                onClick={handleConfirmResetDemo}
                className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors ${
                  selectedResetCount === 0
                    ? 'bg-slate-300 cursor-not-allowed'
                    : 'bg-[#dc2626] hover:bg-[#b91c1c] cursor-pointer'
                }`}
              >
                {selectedResetCount > 0
                  ? `Reset Terpilih (${selectedResetCount})`
                  : 'Pilih Data Demo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN PAYMENT PROOF MODAL */}
      {inspectProofBooking && (
        <div className="fixed inset-0 bg-[#0f172a]/60 flex items-center justify-center z-50 p-5">
          <div className="bg-white rounded-[18px] p-6 max-w-[460px] w-full shadow-2xl">
            <h4 className="font-serif-display text-lg font-bold text-[#0f172a] mb-1">
              Verifikasi Bukti Pembayaran
            </h4>
            <p className="text-xs text-[#64748b] mb-4">
              {inspectProofBooking.code} · {inspectProofBooking.name}
            </p>

            <div className="space-y-2 text-xs bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3.5 mb-4">
              <div className="flex justify-between">
                <span className="text-[#64748b]">Metode</span>
                <strong className="text-[#0f172a]">
                  {inspectProofBooking.paymentMethod || '-'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Nominal Dibayar</span>
                <strong className="text-[#c9a227] tabular-nums">
                  {formatRupiah(
                    inspectProofBooking.paymentAmount ??
                      Math.round(
                        inspectProofBooking.total * (inspectProofBooking.paid ?? 1)
                      )
                  )}
                </strong>
              </div>
              {inspectProofBooking.paymentRef && (
                <div className="flex justify-between">
                  <span className="text-[#64748b]">Pengirim / Referensi</span>
                  <strong className="text-[#0f172a]">{inspectProofBooking.paymentRef}</strong>
                </div>
              )}
              {inspectProofBooking.paidAt && (
                <div className="flex justify-between">
                  <span className="text-[#64748b]">Waktu Kirim</span>
                  <span className="text-[#0f172a]">{inspectProofBooking.paidAt}</span>
                </div>
              )}
            </div>

            {inspectProofBooking.paymentProofDataUrl && (
              <div className="mb-4">
                <img
                  src={inspectProofBooking.paymentProofDataUrl}
                  alt="Bukti transfer pelanggan"
                  className="w-full max-h-[260px] object-contain rounded-xl border border-[#e2e8f0] bg-[#f8fafc]"
                />
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setInspectProofBooking(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-[#e2e8f0] text-[#1e293b] hover:border-[#0f172a] cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  handleAdminStatus(inspectProofBooking.code, 'pending');
                  setInspectProofBooking(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-100 text-amber-800 hover:bg-amber-200 cursor-pointer"
              >
                Pembayaran Belum Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  handleAdminStatus(inspectProofBooking.code, 'confirmed');
                  setInspectProofBooking(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#c9a227] hover:bg-[#b08d1e] text-white cursor-pointer"
              >
                Verifikasi &amp; Konfirmasi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GALLERY LIGHTBOX MODAL */}
      {activeGalleryItem && (
        <div
          className="fixed inset-0 bg-[#0f172a]/80 flex items-center justify-center z-50 p-4 sm:p-6"
          onClick={() => setActiveGalleryItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-[540px] w-full overflow-hidden border border-[#e2e8f0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-square w-full bg-[#0f172a] overflow-hidden">
              <img
                src={activeGalleryItem.src}
                alt={activeGalleryItem.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-[center_48%] block"
              />
              <button
                type="button"
                onClick={() => handleGalleryNav(-1)}
                aria-label="Foto sebelumnya"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0f172a]/70 hover:bg-[#0f172a] text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleGalleryNav(1)}
                aria-label="Foto berikutnya"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0f172a]/70 hover:bg-[#0f172a] text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#b08d1e] mb-1">
                  {activeGalleryItem.category}
                </div>
                <h4 className="font-serif-display text-lg font-bold text-[#0f172a]">
                  {activeGalleryItem.title}
                </h4>
                <p className="text-xs text-[#64748b] mt-1 leading-relaxed">
                  {activeGalleryItem.caption}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveGalleryItem(null)}
                aria-label="Tutup pratinjau foto"
                className="p-2 rounded-lg border border-[#e2e8f0] text-[#475569] hover:text-[#0f172a] hover:border-[#0f172a] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 pb-5 pt-3 border-t border-[#f1f5f9] flex items-center justify-between gap-3">
              <span className="text-xs text-[#64748b] tabular-nums">
                {PORTFOLIO_GALLERY.findIndex((i) => i.id === activeGalleryItem.id) + 1} /{' '}
                {PORTFOLIO_GALLERY.length} Dokumentasi
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveGalleryItem(null);
                  openPackagesWithCategory('all');
                }}
                className="bg-[#c9a227] hover:bg-[#b08d1e] text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
              >
                Lihat Paket Ini →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
