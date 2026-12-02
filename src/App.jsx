
import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

// ==========================================
// DATA AWAL
// ==========================================

const initialRice = [
  { name: 'Panda Wangi', price: 16000, note: 'Pulen, enak', photo: '02_Foto_Beras/01_Panda_Wangi.jpg' },
  { name: 'Anak Lanang', price: 16500, note: 'Pulen sedang', photo: '02_Foto_Beras/02_Anak_Lanang.jpg' },
  { name: 'Ketan Super', price: 25000, note: 'Beras ketan', photo: '02_Foto_Beras/03_Ketan_Super.jpg' },
  { name: 'Spesial', price: 17000, note: 'Pulen, enak', photo: '02_Foto_Beras/04_Spesial.jpg' },
  { name: 'Lele Super', price: 15000, note: 'Pulen', photo: '02_Foto_Beras/05_Lele_Super.jpg' },
  { name: 'Elang Jawa', price: 16500, note: 'Pulen', photo: '02_Foto_Beras/06_Elang_Jawa.jpg' },
  { name: '99', price: 15000, note: 'Pulen', photo: '02_Foto_Beras/07_99.jpg' },
  { name: 'Stroberi', price: 15500, note: 'Pulen', photo: '02_Foto_Beras/08_Stroberi.jpg' },
  { name: 'Jangkar', price: 14500, note: 'Pulen', photo: '02_Foto_Beras/09_Jangkar.jpg' },
  { name: 'Jempol', price: 15500, note: 'Pulen', photo: '02_Foto_Beras/10_Jempol.jpg' },
];

const menus = [
  'Dashboard',
  'Registrasi Produk',
  'AI Verification',
  'Pengetahuan Lokal',
  'Verifikasi Komunitas',
  'Blockchain Registry',
  'QR Verification',
  'Dokumentasi Penelitian',
  'Produsen / UMKM',
  'Konsumen / Verifikator',
];

const initialKnowledge = [
  { indicator: 'Keutuhan butir beras', description: 'Mengamati perbandingan butir utuh dan patah', method: 'Pengamatan visual' },
  { indicator: 'Warna beras', description: 'Mengamati keseragaman warna dan perubahan warna', method: 'Pengamatan visual' },
  { indicator: 'Tekstur beras', description: 'Pengalaman lokal mengenali tekstur melalui butiran beras', method: 'Pengamatan langsung' },
  { indicator: 'Aroma beras', description: 'Mengenali aroma khas beras', method: 'Pengamatan inderawi' },
  { indicator: 'Kondisi penyimpanan', description: 'Memperhatikan kelembapan dan lama penyimpanan', method: 'Pemeriksaan kondisi' },
];

const shopPhotos = [
  { title: 'Dokumentasi Karung Beras', photo: '/images/01_Foto_Toko/Beras_karung.jpg' },
  { title: 'Dokumentasi Jenis Beras', photo: '/images/01_Foto_Toko/Semua_jenis_beras.jpg' },
  { title: 'Dokumentasi Toko', photo: '/images/01_Foto_Toko/Toko_beras.jpg' },
];

const defaultBusinesses = [
  {
    id: 'BUSINESS-AGENT-001',
    name: 'Agen Beras Dua Saudara',
    type: 'Agen / Pedagang Beras',
    address: 'Jl. Dempel Kidul Raya No.35, Semarang',
    contact: 'Belum diisi',
  },
];

const formatPrice = (value) =>
  'Rp' + Number(value || 0).toLocaleString('id-ID');

function makeId(prefix = 'CC') {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function getLocalDate() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);

  if (value && typeof value === 'object') {
    return Object.keys(value).sort().reduce((result, key) => {
      result[key] = canonicalize(value[key]);
      return result;
    }, {});
  }

  return value;
}

async function createSHA256(data) {
  if (!window.crypto?.subtle) {
    throw new Error('SHA-256 membutuhkan localhost atau HTTPS.');
  }

  const content = JSON.stringify(canonicalize(data));
  const encoded = new TextEncoder().encode(content);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved !== null ? JSON.parse(saved) : initialValue;
    } catch (error) {
      console.error(`Gagal membaca ${key}:`, error);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Gagal menyimpan ${key}:`, error);
      window.alert('Penyimpanan browser gagal. Periksa kapasitas Local Storage.');
    }
  }, [key, value]);

  return [value, setValue];
}

// Menambahkan ID pada catatan lama yang belum memiliki ID.
function migrateIds(items, prefix) {
  let changed = false;

  const migrated = items.map((item) => {
    if (item.id) return item;
    changed = true;
    return { ...item, id: makeId(prefix) };
  });

  return changed ? migrated : items;
}

// ==========================================
// KOMPONEN BANTU
// ==========================================

function Field({ label, children }) {
  return (
    <label className="cc-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Panel({ title, description, children }) {
  return (
    <section className="panel cc-panel">
      <div className="cc-panel-heading">
        <h3>{title}</h3>
        {description && <p className="muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Empty({ children = 'Belum ada data.' }) {
  return <div className="empty">{children}</div>;
}

function PhotoCard({ title, photo }) {
  const [failed, setFailed] = useState(false);

  return (
    <article className="rice-card">
      <div className="rice-image">
        {failed ? (
          <div className="muted">Foto tidak ditemukan</div>
        ) : (
          <img src={photo} alt={title} onError={() => setFailed(true)} />
        )}
      </div>
      <h4>{title}</h4>
    </article>
  );
}

function ActionButtons({ onEdit, onDelete }) {
  return (
    <div className="cc-actions">
      <button type="button" className="cc-secondary-button" onClick={onEdit}>
        Edit
      </button>
      <button type="button" className="cc-secondary-button" onClick={onDelete}>
        Hapus
      </button>
    </div>
  );
}

// ==========================================
// APLIKASI
// ==========================================

export default function App() {
  const [activeMenu, setActiveMenu] = useState('Dashboard');

  const [rices, setRices] = usePersistentState('certichain-rices', initialRice);
  const [products, setProducts] = usePersistentState('certichain-products', []);
  const [knowledge, setKnowledge] = usePersistentState('certichain-knowledge', initialKnowledge);
  const [validations, setValidations] = usePersistentState('certichain-validations', []);
  const [blockchain, setBlockchain] = usePersistentState('certichain-blockchain', []);
  const [documents, setDocuments] = usePersistentState('certichain-documents', []);
  const [businesses, setBusinesses] = usePersistentState('certichain-businesses', defaultBusinesses);

  const [registration, setRegistration] = useState({
    name: '', variety: '', origin: '', supplier: '',
    date: getLocalDate(), quantity: '', buyPrice: '', sellPrice: '', note: '',
  });

  const [knowledgeForm, setKnowledgeForm] = useState({
    indicator: '', description: '', method: 'Pengamatan visual',
  });

  const [communityForm, setCommunityForm] = useState({
    productId: '', validator: '',
    result: 'Menunggu pemeriksaan', note: '',
  });

  const [businessForm, setBusinessForm] = useState({
    name: '', type: 'Produsen', address: '', contact: '',
  });

  const [consumerCode, setConsumerCode] = useState('');
  const [consumerResult, setConsumerResult] = useState(null);
  const [aiFile, setAiFile] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [documentType, setDocumentType] = useState('Foto wawancara');

  const [qrCodes, setQrCodes] = useState({});
  const [integrityChecks, setIntegrityChecks] = useState({});
  const [checkingHash, setCheckingHash] = useState('');

  // Form edit menggunakan ID dan data sementara.
  const [editing, setEditing] = useState(null);

  // Migrasi ID untuk data lama tanpa mengubah ID batch produk.
  useEffect(() => {
    setKnowledge((current) => migrateIds(current, 'KNOW'));
    setValidations((current) => migrateIds(current, 'VAL'));
    setDocuments((current) => migrateIds(current, 'DOC'));
    setBusinesses((current) => migrateIds(current, 'BUS'));
  }, [setKnowledge, setValidations, setDocuments, setBusinesses]);

  // QR Code otomatis untuk setiap batch.
  useEffect(() => {
    let cancelled = false;

    async function generateQRCodes() {
      try {
        const entries = await Promise.all(products.map(async (product) => {
          const url =
            `${window.location.origin}${window.location.pathname}` +
            `?batch=${encodeURIComponent(product.id)}`;

          const image = await QRCode.toDataURL(url, {
            width: 220,
            margin: 2,
            errorCorrectionLevel: 'H',
          });

          return [product.id, image];
        }));

        if (!cancelled) setQrCodes(Object.fromEntries(entries));
      } catch (error) {
        console.error('Gagal membuat QR:', error);
      }
    }

    generateQRCodes();
    return () => { cancelled = true; };
  }, [products]);

  // Buka data batch jika URL memiliki parameter ?batch=
  useEffect(() => {
    const batchId = new URLSearchParams(window.location.search).get('batch');
    if (!batchId) return;

    setActiveMenu('QR Verification');
    setConsumerCode(batchId);

    const found = products.find(
      (product) => product.id.toLowerCase() === batchId.toLowerCase()
    );

    if (found) setConsumerResult(found);
    else if (products.length > 0) setConsumerResult(false);
  }, [products]);

  // ==========================================
  // FUNGSI UMUM CRUD
  // ==========================================

  function confirmDelete(label) {
    return window.confirm(`Yakin ingin menghapus ${label}? Tindakan ini tidak dapat dibatalkan.`);
  }

  function updateItem(setter, id, updatedData) {
    setter((current) =>
      current.map((item) => item.id === id ? { ...item, ...updatedData } : item)
    );
    setEditing(null);
  }

  // ==========================================
  // PRODUK BERAS DAN HARGA
  // ==========================================

  function updatePrice(index) {
    const rice = rices[index];
    if (!rice) return;

    const value = window.prompt(
      `Masukkan harga baru per kg untuk ${rice.name}:`,
      String(rice.price)
    );

    if (value === null) return;

    const normalized = value.replace(/[^0-9]/g, '');
    const price = Number(normalized);

    if (!normalized || !Number.isSafeInteger(price) || price <= 0) {
      window.alert('Masukkan harga berupa angka lebih dari 0.');
      return;
    }

    setRices((current) =>
      current.map((item, i) => i === index ? { ...item, price } : item)
    );
  }

  // ==========================================
  // CRUD REGISTRASI PRODUK
  // ==========================================

  function registerProduct(event) {
    event.preventDefault();

    const name = registration.name.trim();
    const quantity = registration.quantity === '' ? '' : Number(registration.quantity);
    const buyPrice = registration.buyPrice === '' ? '' : Number(registration.buyPrice);
    const sellPrice = registration.sellPrice === '' ? '' : Number(registration.sellPrice);

    if (!name) return window.alert('Nama produk wajib diisi.');

    if (quantity !== '' && (!Number.isFinite(quantity) || quantity <= 0)) {
      return window.alert('Berat harus lebih dari 0.');
    }

    if (buyPrice !== '' && (!Number.isFinite(buyPrice) || buyPrice < 0)) {
      return window.alert('Harga beli tidak valid.');
    }

    if (sellPrice !== '' && (!Number.isFinite(sellPrice) || sellPrice < 0)) {
      return window.alert('Harga jual tidak valid.');
    }

    const product = {
      ...registration,
      name,
      variety: registration.variety.trim(),
      origin: registration.origin.trim(),
      supplier: registration.supplier.trim(),
      quantity,
      buyPrice,
      sellPrice,
      note: registration.note.trim(),
      id: makeId(),
      status: 'Terdaftar',
      createdAt: new Date().toLocaleString('id-ID'),
    };

    setProducts((current) => [product, ...current]);

    setRegistration({
      name: '', variety: '', origin: '', supplier: '',
      date: getLocalDate(), quantity: '', buyPrice: '', sellPrice: '', note: '',
    });

    window.alert('Produk berhasil didaftarkan.');
  }

  function editProduct(product) {
    setEditing({ type: 'product', id: product.id, data: { ...product } });
  }

  function saveProductEdit(event) {
    event.preventDefault();
    const data = editing.data;

    if (!data.name.trim()) return window.alert('Nama produk wajib diisi.');

    setProducts((current) =>
      current.map((item) =>
        item.id === editing.id
          ? { ...data, name: data.name.trim() }
          : item
      )
    );

    setEditing(null);
    window.alert('Data batch berhasil diperbarui.');
  }

  function deleteProduct(product) {
    if (!confirmDelete(`batch ${product.id}`)) return;

    setProducts((current) => current.filter((item) => item.id !== product.id));
    setConsumerResult((current) =>
      current?.id === product.id ? false : current
    );

    window.alert('Batch produk berhasil dihapus. Snapshot registry lama tetap disimpan sebagai riwayat.');
  }

  // ==========================================
  // CRUD PENGETAHUAN LOKAL
  // ==========================================

  function addKnowledge(event) {
    event.preventDefault();

    const indicator = knowledgeForm.indicator.trim();
    const description = knowledgeForm.description.trim();

    if (!indicator || !description) {
      return window.alert('Indikator dan deskripsi wajib diisi.');
    }

    const duplicate = knowledge.some(
      (item) => item.indicator.toLowerCase() === indicator.toLowerCase()
    );

    if (duplicate) return window.alert('Indikator tersebut sudah ada.');

    setKnowledge((current) => [
      ...current,
      { ...knowledgeForm, indicator, description, id: makeId('KNOW') },
    ]);

    setKnowledgeForm({
      indicator: '', description: '', method: 'Pengamatan visual',
    });
  }

  function editKnowledge(item) {
    setEditing({ type: 'knowledge', id: item.id, data: { ...item } });
  }

  function saveKnowledgeEdit(event) {
    event.preventDefault();
    if (!editing.data.indicator.trim() || !editing.data.description.trim()) {
      return window.alert('Indikator dan deskripsi wajib diisi.');
    }

    updateItem(setKnowledge, editing.id, editing.data);
  }

  function deleteKnowledge(item) {
    if (!confirmDelete(`indikator ${item.indicator}`)) return;
    setKnowledge((current) => current.filter((x) => x.id !== item.id));
  }

  // ==========================================
  // CRUD VERIFIKASI KOMUNITAS
  // ==========================================

  function addValidation(event) {
    event.preventDefault();

    const product = products.find((item) => item.id === communityForm.productId);
    if (!product) return window.alert('Pilih produk terlebih dahulu.');
    if (!communityForm.validator.trim()) return window.alert('Nama pemeriksa wajib diisi.');

    setValidations((current) => [{
      ...communityForm,
      validator: communityForm.validator.trim(),
      note: communityForm.note.trim(),
      id: makeId('VAL'),
      productName: product.name,
      date: new Date().toLocaleString('id-ID'),
    }, ...current]);

    setCommunityForm({
      productId: '', validator: '',
      result: 'Menunggu pemeriksaan', note: '',
    });
  }

  function editValidation(item) {
    setEditing({ type: 'validation', id: item.id, data: { ...item } });
  }

  function saveValidationEdit(event) {
    event.preventDefault();

    const product = products.find((p) => p.id === editing.data.productId);
    if (!product) return window.alert('Produk yang dipilih tidak ditemukan.');
    if (!editing.data.validator.trim()) return window.alert('Nama pemeriksa wajib diisi.');

    updateItem(setValidations, editing.id, {
      ...editing.data,
      productName: product.name,
      validator: editing.data.validator.trim(),
    });
  }

  function deleteValidation(item) {
    if (!confirmDelete('catatan verifikasi komunitas')) return;
    setValidations((current) => current.filter((x) => x.id !== item.id));
  }

  // ==========================================
  // CRUD PRODUSEN / UMKM
  // ==========================================

  function addBusiness(event) {
    event.preventDefault();

    const name = businessForm.name.trim();
    const address = businessForm.address.trim();

    if (!name) return window.alert('Nama usaha wajib diisi.');

    const duplicate = businesses.some((item) =>
      item.name.trim().toLowerCase() === name.toLowerCase() &&
      item.address.trim().toLowerCase() === address.toLowerCase()
    );

    if (duplicate) return window.alert('Usaha dengan nama dan alamat tersebut sudah terdaftar.');

    setBusinesses((current) => [...current, {
      ...businessForm,
      id: makeId('BUS'),
      name,
      address,
      contact: businessForm.contact.trim(),
    }]);

    setBusinessForm({ name: '', type: 'Produsen', address: '', contact: '' });
  }

  function editBusiness(item) {
    setEditing({ type: 'business', id: item.id, data: { ...item } });
  }

  function saveBusinessEdit(event) {
    event.preventDefault();

    if (!editing.data.name.trim()) return window.alert('Nama usaha wajib diisi.');

    updateItem(setBusinesses, editing.id, {
      ...editing.data,
      name: editing.data.name.trim(),
      address: editing.data.address.trim(),
      contact: editing.data.contact.trim(),
    });
  }

  function deleteBusiness(item) {
    if (item.name === 'Agen Beras Dua Saudara') {
      return window.alert('Data utama Agen Beras Dua Saudara dilindungi agar tidak terhapus.');
    }

    if (!confirmDelete(`usaha ${item.name}`)) return;
    setBusinesses((current) => current.filter((x) => x.id !== item.id));
  }

  // ==========================================
  // CRUD DOKUMENTASI
  // ==========================================

  function addDocument(event) {
    event.preventDefault();

    const title = documentTitle.trim();
    if (!title) return window.alert('Nama dokumentasi wajib diisi.');

    setDocuments((current) => [{
      id: makeId('DOC'),
      title,
      type: documentType,
      date: new Date().toLocaleString('id-ID'),
    }, ...current]);

    setDocumentTitle('');
  }

  function editDocument(item) {
    setEditing({ type: 'document', id: item.id, data: { ...item } });
  }

  function saveDocumentEdit(event) {
    event.preventDefault();
    if (!editing.data.title.trim()) return window.alert('Judul dokumentasi wajib diisi.');

    updateItem(setDocuments, editing.id, {
      ...editing.data,
      title: editing.data.title.trim(),
    });
  }

  function deleteDocument(item) {
    if (!confirmDelete(`dokumentasi ${item.title}`)) return;
    setDocuments((current) => current.filter((x) => x.id !== item.id));
  }

  // ==========================================
  // AI SIMULASI
  // ==========================================

  function runAI() {
    if (!aiFile) return window.alert('Pilih foto sampel terlebih dahulu.');

    setAiResult(
      `Simulasi pemeriksaan dibuat untuk file ${aiFile}. ` +
      'AI terlatih belum diaktifkan. Hasil ini bukan bukti keaslian atau asal beras.'
    );
  }

  // ==========================================
  // BLOCKCHAIN SIMULASI SHA-256
  // ==========================================

  async function createBlockchainRecord(product) {
    try {
      const snapshot = JSON.parse(JSON.stringify(product));
      const hash = await createSHA256(snapshot);

      const record = {
        id: makeId('TX'),
        product: product.name,
        productId: product.id,
        date: new Date().toLocaleString('id-ID'),
        snapshot,
        hash,
        status: 'Hash SHA-256 tercatat',
      };

      setBlockchain((current) => [record, ...current]);
      window.alert('Snapshot dan hash SHA-256 berhasil disimpan.');
    } catch (error) {
      window.alert(error.message || 'Gagal membuat hash.');
    }
  }

  async function verifyIntegrity(record) {
    setCheckingHash(record.id);

    try {
      const currentProduct = products.find((p) => p.id === record.productId);

      if (!currentProduct) {
        setIntegrityChecks((current) => ({
          ...current,
          [record.id]: 'Produk tidak ditemukan',
        }));
        return;
      }

      const currentHash = await createSHA256(currentProduct);

      setIntegrityChecks((current) => ({
        ...current,
        [record.id]: currentHash === record.hash
          ? 'Data sesuai snapshot'
          : 'Data berubah setelah snapshot',
      }));
    } catch (error) {
      window.alert(error.message || 'Gagal memeriksa integritas.');
    } finally {
      setCheckingHash('');
    }
  }

  // ==========================================
  // VERIFIKASI KONSUMEN
  // ==========================================

  function verifyConsumer() {
    const code = consumerCode.trim();

    if (!code) {
      setConsumerResult(null);
      return window.alert('Masukkan ID batch terlebih dahulu.');
    }

    const found = products.find(
      (product) => product.id.toLowerCase() === code.toLowerCase()
    );

    setConsumerResult(found || false);
  }

  // ==========================================
  // FORM EDIT DATA
  // ==========================================

  function renderEditForm() {
    if (!editing) return null;

    const data = editing.data;
    const setData = (field, value) =>
      setEditing((current) => ({
        ...current,
        data: { ...current.data, [field]: value },
      }));

    let submit;
    let title;

    if (editing.type === 'product') {
      title = 'Edit Batch Produk';
      submit = saveProductEdit;
    } else if (editing.type === 'knowledge') {
      title = 'Edit Pengetahuan Lokal';
      submit = saveKnowledgeEdit;
    } else if (editing.type === 'validation') {
      title = 'Edit Verifikasi Komunitas';
      submit = saveValidationEdit;
    } else if (editing.type === 'business') {
      title = 'Edit Data Usaha';
      submit = saveBusinessEdit;
    } else {
      title = 'Edit Dokumentasi';
      submit = saveDocumentEdit;
    }

    return (
      <Panel title={title} description="Simpan perubahan atau batalkan pengeditan.">
        <form className="cc-form" onSubmit={submit}>
          {editing.type === 'product' && (
            <>
              <div className="cc-form-grid">
                {[
                  ['name', 'Nama Produk'],
                  ['variety', 'Jenis / Varietas'],
                  ['origin', 'Asal Daerah'],
                  ['supplier', 'Pemasok'],
                  ['date', 'Tanggal Penerimaan'],
                  ['quantity', 'Berat (kg)'],
                  ['buyPrice', 'Harga Beli'],
                  ['sellPrice', 'Harga Jual'],
                ].map(([key, label]) => (
                  <Field key={key} label={label}>
                    <input
                      type={key === 'date' ? 'date' : ['quantity', 'buyPrice', 'sellPrice'].includes(key) ? 'number' : 'text'}
                      value={data[key] ?? ''}
                      onChange={(e) => setData(key, e.target.value)}
                    />
                  </Field>
                ))}
              </div>
              <Field label="Catatan">
                <textarea rows="3" value={data.note || ''} onChange={(e) => setData('note', e.target.value)} />
              </Field>
            </>
          )}

          {editing.type === 'knowledge' && (
            <>
              <Field label="Nama Indikator">
                <input value={data.indicator} onChange={(e) => setData('indicator', e.target.value)} required />
              </Field>
              <Field label="Deskripsi">
                <textarea rows="3" value={data.description} onChange={(e) => setData('description', e.target.value)} required />
              </Field>
              <Field label="Metode">
                <select value={data.method} onChange={(e) => setData('method', e.target.value)}>
                  <option>Pengamatan visual</option>
                  <option>Pengamatan langsung</option>
                  <option>Pengamatan inderawi</option>
                  <option>Pemeriksaan kondisi</option>
                  <option>Dokumen pendukung</option>
                  <option>Uji laboratorium</option>
                </select>
              </Field>
            </>
          )}

          {editing.type === 'validation' && (
            <>
              <Field label="Produk">
                <select value={data.productId} onChange={(e) => setData('productId', e.target.value)}>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.id}</option>)}
                </select>
              </Field>
              <Field label="Nama Pemeriksa">
                <input value={data.validator} onChange={(e) => setData('validator', e.target.value)} required />
              </Field>
              <Field label="Hasil Penilaian">
                <select value={data.result} onChange={(e) => setData('result', e.target.value)}>
                  <option>Menunggu pemeriksaan</option>
                  <option>Sesuai pengamatan komunitas</option>
                  <option>Perlu pemeriksaan lanjutan</option>
                  <option>Tidak sesuai pengamatan</option>
                </select>
              </Field>
              <Field label="Catatan">
                <textarea rows="3" value={data.note || ''} onChange={(e) => setData('note', e.target.value)} />
              </Field>
            </>
          )}

          {editing.type === 'business' && (
            <>
              <Field label="Nama Usaha">
                <input value={data.name} onChange={(e) => setData('name', e.target.value)} required />
              </Field>
              <Field label="Jenis Usaha">
                <select value={data.type} onChange={(e) => setData('type', e.target.value)}>
                  <option>Produsen</option>
                  <option>Pabrik Penggilingan</option>
                  <option>Pemasok</option>
                  <option>Agen / Pedagang Beras</option>
                  <option>UMKM</option>
                </select>
              </Field>
              <Field label="Alamat">
                <input value={data.address || ''} onChange={(e) => setData('address', e.target.value)} />
              </Field>
              <Field label="Kontak">
                <input value={data.contact || ''} onChange={(e) => setData('contact', e.target.value)} />
              </Field>
            </>
          )}

          {editing.type === 'document' && (
            <>
              <Field label="Nama Dokumentasi">
                <input value={data.title} onChange={(e) => setData('title', e.target.value)} required />
              </Field>
              <Field label="Jenis Dokumentasi">
                <select value={data.type} onChange={(e) => setData('type', e.target.value)}>
                  <option>Foto wawancara</option>
                  <option>Foto toko</option>
                  <option>Foto sampel beras</option>
                  <option>Catatan penelitian</option>
                  <option>Dokumen pendukung</option>
                </select>
              </Field>
            </>
          )}

          <div className="cc-actions">
            <button className="cc-primary-button" type="submit">Simpan Perubahan</button>
            <button className="cc-secondary-button" type="button" onClick={() => setEditing(null)}>Batal</button>
          </div>
        </form>
      </Panel>
    );
  }

  // ==========================================
  // DASHBOARD
  // ==========================================

  function renderDashboard() {
    return (
      <>
        <section className="welcome">
          <h2>Agen Beras Dua Saudara</h2>
          <p>Sistem dokumentasi dan verifikasi kualitas beras lokal Semarang.</p>
        </section>

        <section className="stats">
          <div className="stat-card"><p>Total Varietas Beras</p><h3>{rices.length}</h3></div>
          <div className="stat-card"><p>Batch Terdaftar</p><h3>{products.length}</h3></div>
          <div className="stat-card"><p>Validasi Komunitas</p><h3>{validations.length}</h3></div>
          <div className="stat-card"><p>Catatan Registry</p><h3>{blockchain.length}</h3></div>
        </section>

        <Panel title="Daftar Produk Beras" description="Harga per kilogram dapat diperbarui oleh Admin.">
          <div className="rice-grid">
            {rices.map((rice, index) => (
              <article className="rice-card" key={rice.name}>
                <div className="rice-image">
                  <img src={`/images/${rice.photo}`} alt={rice.name} />
                </div>
                <h4>{rice.name}</h4>
                <div className="price">{formatPrice(rice.price)}/kg</div>
                <div className="muted">{rice.note}</div>
                <span className="status">Produk terdaftar</span>
                <button className="edit-price-button" type="button" onClick={() => updatePrice(index)}>Edit Harga</button>
              </article>
            ))}
          </div>
        </Panel>

        <Panel title="Dokumentasi Agen Beras Dua Saudara">
          <div className="rice-grid">
            {shopPhotos.map((photo) => <PhotoCard key={photo.photo} {...photo} />)}
          </div>
        </Panel>

        <Panel title="Aktivitas Sistem">
          <div className="cc-summary-list">
            <div>Produk terdaftar <strong>{products.length}</strong></div>
            <div>Dokumentasi penelitian <strong>{documents.length}</strong></div>
            <div>Data komunitas <strong>{validations.length}</strong></div>
            <div>Data simulasi registry <strong>{blockchain.length}</strong></div>
          </div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // REGISTRASI PRODUK
  // ==========================================

  function renderRegistration() {
    return (
      <>
        <Panel title="Form Registrasi Produk" description="Masukkan data batch beras yang diterima agen.">
          <form onSubmit={registerProduct} className="cc-form">
            <div className="cc-form-grid">
              <Field label="Nama Produk *"><input required value={registration.name} onChange={(e) => setRegistration({ ...registration, name: e.target.value })} /></Field>
              <Field label="Jenis / Varietas Beras"><input value={registration.variety} onChange={(e) => setRegistration({ ...registration, variety: e.target.value })} /></Field>
              <Field label="Asal Daerah"><input value={registration.origin} onChange={(e) => setRegistration({ ...registration, origin: e.target.value })} /></Field>
              <Field label="Pemasok / Pabrik"><input value={registration.supplier} onChange={(e) => setRegistration({ ...registration, supplier: e.target.value })} /></Field>
              <Field label="Tanggal Penerimaan"><input type="date" value={registration.date} onChange={(e) => setRegistration({ ...registration, date: e.target.value })} /></Field>
              <Field label="Jumlah / Berat (kg)"><input type="number" min="0" step="any" value={registration.quantity} onChange={(e) => setRegistration({ ...registration, quantity: e.target.value })} /></Field>
              <Field label="Harga Beli per kg (Rp)"><input type="number" min="0" value={registration.buyPrice} onChange={(e) => setRegistration({ ...registration, buyPrice: e.target.value })} /></Field>
              <Field label="Harga Jual per kg (Rp)"><input type="number" min="0" value={registration.sellPrice} onChange={(e) => setRegistration({ ...registration, sellPrice: e.target.value })} /></Field>
            </div>
            <Field label="Catatan Ciri-ciri / Kondisi Beras">
              <textarea rows="3" value={registration.note} onChange={(e) => setRegistration({ ...registration, note: e.target.value })} />
            </Field>
            <button className="cc-primary-button" type="submit">+ Daftarkan Produk</button>
          </form>
        </Panel>

        {renderEditForm()}

        <Panel title="Produk yang Sudah Didaftarkan">
          {products.length === 0 ? <Empty>Belum ada batch produk.</Empty> : (
            <div className="cc-table-wrap">
              <table className="cc-table">
                <thead><tr><th>ID Batch</th><th>Nama Produk</th><th>Asal</th><th>Jumlah</th><th>Status</th><th>Aksi</th></tr></thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>{p.id}</td><td>{p.name}</td><td>{p.origin || '-'}</td>
                      <td>{p.quantity || '-'} kg</td><td><span className="status">{p.status}</span></td>
                      <td><ActionButtons onEdit={() => editProduct(p)} onDelete={() => deleteProduct(p)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </>
    );
  }

  // ==========================================
  // AI VERIFICATION
  // ==========================================

  function renderAI() {
    return (
      <>
        <Panel title="AI Verification" description="Area simulasi pemeriksaan visual sampel beras.">
          <div className="cc-notice">
            <strong>Catatan prototype:</strong> Modul ini belum menggunakan model AI terlatih. Hasil simulasi tidak membuktikan varietas, keaslian, maupun asal geografis beras.
          </div>
          <div className="cc-form">
            <Field label="Unggah Foto Sampel Beras">
              <input type="file" accept="image/*" onChange={(e) => { setAiFile(e.target.files?.[0]?.name || ''); setAiResult(''); }} />
            </Field>
            {aiFile && <p className="muted">File dipilih: {aiFile}</p>}
            <button type="button" className="cc-primary-button" onClick={runAI}>Jalankan Simulasi Pemeriksaan</button>
            {aiResult && <div className="cc-result">{aiResult}</div>}
          </div>
        </Panel>

        <Panel title="Dokumentasi Sampel Penelitian">
          <div className="rice-grid">
            <PhotoCard title="Nasi Spesial Pulen Sudah Matang" photo="/images/04_Foto_Sampel/Nasi_spesial_pulen_sudah_matang.JPG" />
          </div>
          <p className="muted">Foto ini merupakan dokumentasi nasi matang, bukan foto butiran beras mentah.</p>
        </Panel>

        <Panel title="Parameter Pengamatan Visual">
          <div className="cc-feature-grid">
            <div className="cc-feature"><strong>Keutuhan Butir</strong><p>Pengamatan butir utuh dan patah.</p></div>
            <div className="cc-feature"><strong>Warna Beras</strong><p>Pengamatan keseragaman warna.</p></div>
            <div className="cc-feature"><strong>Keseragaman</strong><p>Pengamatan bentuk dan ukuran butir.</p></div>
            <div className="cc-feature"><strong>Kondisi Sampel</strong><p>Pengamatan visual kondisi sampel.</p></div>
          </div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // PENGETAHUAN LOKAL
  // ==========================================

  function renderKnowledge() {
    return (
      <>
        <Panel title="Pengetahuan Lokal Beras" description="Indikator berdasarkan pengalaman dan pengamatan pelaku usaha.">
          <form className="cc-form" onSubmit={addKnowledge}>
            <div className="cc-form-grid">
              <Field label="Nama Indikator"><input required value={knowledgeForm.indicator} onChange={(e) => setKnowledgeForm({ ...knowledgeForm, indicator: e.target.value })} /></Field>
              <Field label="Metode Pengamatan">
                <select value={knowledgeForm.method} onChange={(e) => setKnowledgeForm({ ...knowledgeForm, method: e.target.value })}>
                  <option>Pengamatan visual</option><option>Pengamatan langsung</option><option>Pengamatan inderawi</option><option>Pemeriksaan kondisi</option><option>Dokumen pendukung</option><option>Uji laboratorium</option>
                </select>
              </Field>
            </div>
            <Field label="Deskripsi Indikator"><textarea required rows="3" value={knowledgeForm.description} onChange={(e) => setKnowledgeForm({ ...knowledgeForm, description: e.target.value })} /></Field>
            <button className="cc-primary-button" type="submit">+ Tambah Pengetahuan Lokal</button>
          </form>
        </Panel>

        {editing?.type === 'knowledge' && renderEditForm()}

        <Panel title="Daftar Indikator Pengetahuan Lokal">
          {knowledge.length === 0 ? <Empty /> : (
            <div className="cc-table-wrap">
              <table className="cc-table">
                <thead><tr><th>Indikator</th><th>Deskripsi</th><th>Metode</th><th>Aksi</th></tr></thead>
                <tbody>
                  {knowledge.map((item) => (
                    <tr key={item.id || item.indicator}>
                      <td><strong>{item.indicator}</strong></td><td>{item.description}</td><td>{item.method}</td>
                      <td>
                        <ActionButtons
                          onEdit={() => editKnowledge(item)}
                          onDelete={() => deleteKnowledge(item)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </>
    );
  }

  // ==========================================
  // VERIFIKASI KOMUNITAS
  // ==========================================

  function renderCommunity() {
    return (
      <>
        <Panel title="Verifikasi Komunitas" description="Catat penilaian dari pelaku usaha atau anggota komunitas.">
          {products.length === 0 ? <Empty>Daftarkan batch produk terlebih dahulu.</Empty> : (
            <form className="cc-form" onSubmit={addValidation}>
              <Field label="Pilih Produk">
                <select required value={communityForm.productId} onChange={(e) => setCommunityForm({ ...communityForm, productId: e.target.value })}>
                  <option value="">Pilih batch produk</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.id}</option>)}
                </select>
              </Field>
              <div className="cc-form-grid">
                <Field label="Nama Pemeriksa"><input required value={communityForm.validator} onChange={(e) => setCommunityForm({ ...communityForm, validator: e.target.value })} /></Field>
                <Field label="Hasil Penilaian">
                  <select value={communityForm.result} onChange={(e) => setCommunityForm({ ...communityForm, result: e.target.value })}>
                    <option>Menunggu pemeriksaan</option><option>Sesuai pengamatan komunitas</option><option>Perlu pemeriksaan lanjutan</option><option>Tidak sesuai pengamatan</option>
                  </select>
                </Field>
              </div>
              <Field label="Catatan Pemeriksa"><textarea rows="3" value={communityForm.note} onChange={(e) => setCommunityForm({ ...communityForm, note: e.target.value })} /></Field>
              <button className="cc-primary-button" type="submit">Simpan Hasil Verifikasi</button>
            </form>
          )}
        </Panel>

        {editing?.type === 'validation' && renderEditForm()}

        <Panel title="Riwayat Verifikasi Komunitas">
          {validations.length === 0 ? <Empty /> : validations.map((v) => (
            <div className="cc-list-item" key={v.id}>
              <strong>{v.productName}</strong>
              <span>{v.result}</span>
              <p className="muted">ID Batch: {v.productId} · Pemeriksa: {v.validator} · {v.date}</p>
              <p>{v.note}</p>
              <ActionButtons onEdit={() => editValidation(v)} onDelete={() => deleteValidation(v)} />
            </div>
          ))}
        </Panel>
      </>
    );
  }

  // ==========================================
  // BLOCKCHAIN REGISTRY
  // ==========================================

  function renderBlockchain() {
    return (
      <>
        <Panel title="Blockchain Registry" description="Pencatatan snapshot data dan pemeriksaan integritas SHA-256.">
          <div className="cc-notice">
            Modul ini masih berupa simulasi registry lokal, bukan transaksi blockchain publik. Hash membandingkan data saat ini dengan snapshot dan tidak membuktikan kebenaran informasi awal produk.
          </div>
          {products.length === 0 ? <Empty>Belum ada produk.</Empty> : products.map((p) => (
            <div className="cc-list-item" key={p.id}>
              <div className="cc-list-row">
                <div><strong>{p.name}</strong><p className="muted">{p.id}</p></div>
                <button type="button" className="cc-secondary-button" onClick={() => createBlockchainRecord(p)}>Buat Snapshot SHA-256</button>
              </div>
            </div>
          ))}
        </Panel>

        <Panel title="Riwayat Registry">
          {blockchain.length === 0 ? <Empty /> : blockchain.map((record) => (
            <div className="cc-list-item" key={record.id}>
              <strong>{record.product}</strong>
              <p className="muted">{record.id} · Batch: {record.productId} · {record.date}</p>
              <div className="cc-hash">{record.hash}</div>
              <span className="status">{record.status}</span>
              <p className="muted">Pemeriksaan: {integrityChecks[record.id] || 'Belum diperiksa'}</p>
              <button type="button" className="cc-secondary-button" disabled={checkingHash === record.id} onClick={() => verifyIntegrity(record)}>
                {checkingHash === record.id ? 'Memeriksa...' : 'Periksa Integritas Data'}
              </button>
            </div>
          ))}
          <div className="cc-notice">Snapshot tidak disediakan untuk diedit atau dihapus agar riwayat integritas tetap terjaga.</div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // QR VERIFICATION
  // ==========================================

  function renderQR() {
    return (
      <>
        <Panel title="QR Verification" description="Cari identitas batch menggunakan ID batch.">
          <div className="cc-form">
            <Field label="Masukkan ID Batch Produk">
              <input value={consumerCode} onChange={(e) => { setConsumerCode(e.target.value); setConsumerResult(null); }} placeholder="Contoh: CC-..." />
            </Field>
            <button type="button" className="cc-primary-button" onClick={verifyConsumer}>Periksa Produk</button>
          </div>

          {consumerResult === false && <div className="cc-result cc-warning">Produk tidak ditemukan pada data lokal browser ini.</div>}

          {consumerResult && consumerResult !== false && (
            <div className="cc-result">
              <h3>Informasi Produk</h3>
              <p><strong>{consumerResult.name}</strong></p>
              <p>ID Batch: {consumerResult.id}</p>
              <p>Jenis beras: {consumerResult.variety || 'Belum diisi'}</p>
              <p>Asal daerah: {consumerResult.origin || 'Belum diisi'}</p>
              <p>Pemasok: {consumerResult.supplier || 'Belum diisi'}</p>
              <p>Tanggal penerimaan: {consumerResult.date}</p>
              <p>Jumlah: {consumerResult.quantity || 'Belum diisi'} kg</p>
              <p>Catatan: {consumerResult.note || 'Belum diisi'}</p>
              <span className="status">Terdaftar dalam prototype</span>
              {qrCodes[consumerResult.id] && <div style={{ marginTop: 18 }}><p><strong>QR Code Batch</strong></p><img src={qrCodes[consumerResult.id]} alt={`QR ${consumerResult.id}`} style={{ width: 180, maxWidth: '100%', background: '#fff', padding: 8, borderRadius: 8 }} /></div>}
            </div>
          )}
        </Panel>

        <Panel title="Daftar QR Code Produk">
          {products.length === 0 ? <Empty /> : products.map((p) => (
            <div className="cc-list-item" key={p.id}>
              <div className="cc-list-row">
                <div><strong>{p.name}</strong><p className="muted">{p.id}</p></div>
                <button type="button" className="cc-secondary-button" onClick={() => { setConsumerCode(p.id); setConsumerResult(p); }}>Lihat Data</button>
              </div>
              {qrCodes[p.id] ? <img src={qrCodes[p.id]} alt={`QR ${p.name}`} style={{ width: 160, maxWidth: '100%', marginTop: 12, padding: 7, background: '#fff', border: '1px solid #E2E8F0', borderRadius: 8 }} /> : <p className="muted">QR Code sedang dibuat...</p>}
            </div>
          ))}
          <div className="cc-notice">QR Code lokal menggunakan URL aplikasi dan ID batch. Agar dapat diverifikasi lintas perangkat, aplikasi memerlukan database online dan deployment.</div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // DOKUMENTASI PENELITIAN
  // ==========================================

  function renderDocuments() {
    return (
      <>
        <Panel title="Dokumentasi Penelitian" description="Catat daftar bukti wawancara, foto, dan sampel penelitian.">
          <form className="cc-form" onSubmit={addDocument}>
            <Field label="Nama Dokumentasi"><input required value={documentTitle} onChange={(e) => setDocumentTitle(e.target.value)} /></Field>
            <Field label="Jenis Dokumentasi">
              <select value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
                <option>Foto wawancara</option><option>Foto toko</option><option>Foto sampel beras</option><option>Catatan penelitian</option><option>Dokumen pendukung</option>
              </select>
            </Field>
            <button className="cc-primary-button" type="submit">+ Tambah Dokumentasi</button>
          </form>
        </Panel>

        {editing?.type === 'document' && renderEditForm()}

        <Panel title="Bukti Wawancara">
          <div className="rice-grid">
            <PhotoCard title="Foto Bukti Wawancara" photo="/images/03_Foto_Wawancara/Foto_bukti_wawancara.jpg" />
          </div>
        </Panel>

        <Panel title="Daftar Dokumentasi">
          {documents.length === 0 ? <Empty /> : documents.map((doc) => (
            <div className="cc-list-item" key={doc.id}>
              <strong>{doc.title}</strong>
              <p className="muted">{doc.type} · {doc.date}</p>
              <ActionButtons onEdit={() => editDocument(doc)} onDelete={() => deleteDocument(doc)} />
            </div>
          ))}
          <div className="cc-notice">Modul ini mencatat daftar dokumentasi. File foto tetap dibaca dari folder public/images.</div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // PRODUSEN / UMKM
  // ==========================================

  function renderBusinesses() {
    return (
      <>
        <Panel title="Data Produsen / UMKM" description="Catat pemasok, pabrik, produsen, atau pelaku usaha terkait.">
          <form className="cc-form" onSubmit={addBusiness}>
            <div className="cc-form-grid">
              <Field label="Nama Usaha"><input required value={businessForm.name} onChange={(e) => setBusinessForm({ ...businessForm, name: e.target.value })} /></Field>
              <Field label="Jenis Pelaku Usaha">
                <select value={businessForm.type} onChange={(e) => setBusinessForm({ ...businessForm, type: e.target.value })}>
                  <option>Produsen</option><option>Pabrik Penggilingan</option><option>Pemasok</option><option>Agen / Pedagang Beras</option><option>UMKM</option>
                </select>
              </Field>
              <Field label="Alamat"><input value={businessForm.address} onChange={(e) => setBusinessForm({ ...businessForm, address: e.target.value })} /></Field>
              <Field label="Kontak"><input value={businessForm.contact} onChange={(e) => setBusinessForm({ ...businessForm, contact: e.target.value })} /></Field>
            </div>
            <button className="cc-primary-button" type="submit">+ Tambah Data Usaha</button>
          </form>
        </Panel>

        {editing?.type === 'business' && renderEditForm()}

        <Panel title="Daftar Pelaku Usaha">
          {businesses.length === 0 ? <Empty /> : businesses.map((b) => (
            <div className="cc-list-item" key={b.id || b.name}>
              <strong>{b.name}</strong>
              <span className="status">{b.type}</span>
              <p className="muted">{b.address}</p>
              {b.name === 'Agen Beras Dua Saudara' && <p><a href="https://www.google.com/maps/search/?api=1&query=AGEN+BERAS+DUA+SAUDARA+Jl.+Dempel+Kidul+Raya+No.35+Tlogosari+Kulon+Semarang" target="_blank" rel="noopener noreferrer">Lihat lokasi di Google Maps</a></p>}
              <p className="muted">Kontak: {b.contact || 'Belum diisi'}</p>
              <ActionButtons onEdit={() => editBusiness(b)} onDelete={() => deleteBusiness(b)} />
            </div>
          ))}
        </Panel>
      </>
    );
  }

  // ==========================================
  // KONSUMEN / VERIFIKATOR
  // ==========================================

  function renderConsumer() {
    return (
      <>
        <Panel title="Konsumen / Verifikator" description="Periksa informasi produk menggunakan kode batch.">
          <div className="cc-form">
            <Field label="Masukkan Kode Batch Produk">
              <input value={consumerCode} onChange={(e) => { setConsumerCode(e.target.value); setConsumerResult(null); }} placeholder="Masukkan ID batch produk" />
            </Field>
            <button type="button" className="cc-primary-button" onClick={verifyConsumer}>Verifikasi Produk</button>
          </div>

          {consumerResult === false && <div className="cc-result cc-warning">Data produk tidak ditemukan. Periksa kembali kode batch.</div>}

          {consumerResult && consumerResult !== false && (
            <div className="cc-result">
              <h3>{consumerResult.name}</h3>
              <p>ID Batch: {consumerResult.id}</p>
              <p>Asal: {consumerResult.origin || 'Belum tersedia'}</p>
              <p>Pemasok: {consumerResult.supplier || 'Belum tersedia'}</p>
              <p>Status registrasi: {consumerResult.status}</p>
              <p className="muted">Informasi berasal dari data yang dimasukkan ke prototype.</p>
            </div>
          )}
        </Panel>

        <Panel title="Panduan Konsumen">
          <div className="cc-feature-grid">
            <div className="cc-feature">1. <strong>Periksa kode batch</strong><p>Gunakan kode yang diberikan penjual.</p></div>
            <div className="cc-feature">2. <strong>Lihat informasi produk</strong><p>Periksa data yang tercatat.</p></div>
            <div className="cc-feature">3. <strong>Perhatikan status</strong><p>Bedakan data terdaftar dan hasil verifikasi.</p></div>
            <div className="cc-feature">4. <strong>Laporkan ketidaksesuaian</strong><p>Hubungi pihak penjual jika ada perbedaan.</p></div>
          </div>
        </Panel>
      </>
    );
  }

  // ==========================================
  // NAVIGASI
  // ==========================================

  function renderContent() {
    switch (activeMenu) {
      case 'Dashboard': return renderDashboard();
      case 'Registrasi Produk': return renderRegistration();
      case 'AI Verification': return renderAI();
      case 'Pengetahuan Lokal': return renderKnowledge();
      case 'Verifikasi Komunitas': return renderCommunity();
      case 'Blockchain Registry': return renderBlockchain();
      case 'QR Verification': return renderQR();
      case 'Dokumentasi Penelitian': return renderDocuments();
      case 'Produsen / UMKM': return renderBusinesses();
      case 'Konsumen / Verifikator': return renderConsumer();
      default: return renderDashboard();
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">🌾 CertiChain Local</div>
        <div className="brand-subtitle">Sistem Verifikasi Produk Beras Lokal</div>
        <nav>
          <div className="menu-label">MENU UTAMA</div>
          {menus.map((item) => (
            <button
              key={item}
              type="button"
              className={`menu-item ${activeMenu === item ? 'active' : ''}`}
              onClick={() => { setActiveMenu(item); setEditing(null); }}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="mobile-menu-hint">
          <span>→ Geser ke kanan untuk melihat menu lainnya</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1 className="page-title">{activeMenu}</h1>
            <div className="muted">Platform verifikasi produk beras lokal</div>
          </div>
          <div className="profile">Admin</div>
        </header>

        {renderContent()}

        <footer className="muted cc-footer">
          CertiChain Local · Prototype UTS · Agen Beras Dua Saudara
        </footer>
      </main>
    </div>
  );
}
