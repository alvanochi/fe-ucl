import { Icon } from '@iconify-icon/react'
import Button from '../../../components/Button'
import Card from '../../../components/Card'
import Form from '../../../components/Form'
import Layout from '../../../components/Layout'
import PageHeader from '../../../components/PageHeader'
import useMenu from '../../../hooks/useMenu'
import useUser from '../../../hooks/useUser'
import ModalKolaboratorEksternal from '../penelitian/kolaborator-eksternal'
import KolaboratorExternalAutocomplete from '../penelitian/kolaborator-autocomplete'
import MultiDokumenModalField from '../MultiDokumenModalField'
import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/router'
import axios from 'axios'
import useMahasiswa from '../../../repo/mahasiswa'
import useDosen from '../../../repo/dosen'
import { useOpsiPenelitian } from '../../../repo/kategori-publikasi'
import { useJenisDokumen, useKolaboratorExternal } from '../../../repo/master-penelitian'
import { ROLE_ID_DOSEN, ROLE_ID_DOSEN_EXT, ROLE_ID_MAHASISWA } from '../../../config/role'
import { Loading } from '../../../components/Loading'
import date from '../../../utils/date'
import { MySwal, loadingAlert, toastAlert } from '../../../lib/sweetalert'

// Daftar resmi Jenis Kekayaan Intelektual SISTER (/tridharma/paten/create — ID 41 s.d. 52)
export const JENIS_HKI_OPTIONS = [
  { value: 'Paten nasional', label: 'Paten nasional' },
  { value: 'Paten internasional', label: 'Paten internasional' },
  { value: 'Paten sederhana', label: 'Paten sederhana' },
  { value: 'Hak cipta nasional', label: 'Hak cipta nasional' },
  { value: 'Hak cipta internasional', label: 'Hak cipta internasional' },
  { value: 'Rancangan dan karya seni monumental', label: 'Rancangan dan karya seni monumental' },
  { value: 'Rancangan dan karya seni rupa', label: 'Rancangan dan karya seni rupa' },
  { value: 'Rancangan dan karya seni kriya', label: 'Rancangan dan karya seni kriya' },
  { value: 'Rancangan dan karya seni pertunjukan', label: 'Rancangan dan karya seni pertunjukan' },
  { value: 'Karya desain', label: 'Karya desain' },
  { value: 'Karya sastra', label: 'Karya sastra' },
  {
    value: 'Hasil penelitian/pemikiran yang tidak dipublikasikan',
    label: 'Hasil penelitian/pemikiran yang tidak dipublikasikan',
  },
  {
    value: 'Hasil kerjasama industri yang tidak dipublikasikan',
    label: 'Hasil kerjasama industri yang tidak dipublikasikan',
  },
]

const KATEGORI_CAPAIAN_OPTIONS = [
  { label: 'Produk Teknologi Tepat Guna', value: 'Produk Teknologi Tepat Guna' },
  { label: 'Jenis Luaran Lainnya', value: 'Jenis Luaran Lainnya' },
  { label: 'Publikasi', value: 'Publikasi' },
  { label: 'HKI', value: 'HKI' },
  { label: 'Buku', value: 'Buku' },
  { label: 'Pembicara', value: 'Pembicara' },
  { label: 'Visiting Scientist', value: 'Visiting Scientist' },
]

// Sesuai kode peran SISTER: A=Penulis, B=Editor, C=Penerjemah, D=Penemu
const PERAN_OPTIONS = [
  { label: 'Penulis', value: 'Penulis' },
  { label: 'Editor', value: 'Editor' },
  { label: 'Penerjemah', value: 'Penerjemah' },
  { label: 'Penemu', value: 'Penemu' },
]

export function getHkiFieldGroup(jenisHki) {
  const lower = String(jenisHki || '').trim().toLowerCase()
  if (lower.startsWith('paten')) {
    return 'paten' // Menampilkan: Nomor Paten & Pemberi Paten
  }
  if (
    lower === 'karya sastra' ||
    lower.includes('tidak dipublikasikan')
  ) {
    return 'naskah' // Menampilkan: Penerbit, ISBN, Jumlah Halaman
  }
  return 'penyelenggara' // Default (Hak Cipta, Karya Seni, Karya Desain): Menampilkan Penyelenggara
}

const INITIAL_ANGGOTA = {
  user_id: '',
  urutan: 1,
  afiliasi: '',
  peran: 'Penemu',
  correspond: false,
  role: '',
}

const INITIAL_EXTERNAL = {
  ext_id: '',
  nama: '',
  urutan: 1,
  afiliasi: '',
  peran: 'Penemu',
  correspond: false,
  role: 'External',
}

const INITIAL_FORM = {
  hki_id: '',
  jenis_hki: '',
  kategori_capain: 'HKI',
  penelitian_id: '',
  judul_hki: '',
  tgl_terbit_hki: '',
  nomor_paten: '',
  pemberi_paten: '',
  penerbit: '',
  isbn: '',
  jumlah_halaman: '',
  tautan_eksternal: '',
  keterangan_hki: '',
  status: 0,
  is_owner: true,
  penulis_dosen: [],
  penulis_mahasiswa: [],
  penulis_external: [],
  dokumen_list: [],
}

export default function HkiForm({ mode = 'create', hkiId = null }) {
  const isEdit = mode === 'edit'
  const router = useRouter()
  const { user } = useUser({ redirectTo: '/login' })
  const { prefix, menu, setActive } = useMenu()

  const FILE_URL = `${process.env.NEXT_PUBLIC_API_URL}/dokumen-hki`
  const ADD_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/hki/addHki`
  const DETAIL_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/hki/detailHki`
  const EDIT_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/hki/editHki`

  const [form, setForm] = useState(INITIAL_FORM)
  const [loadingDetail, setLoadingDetail] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)

  const [showModalKolab, setShowModalKolab] = useState(false)
  const [activeRowKolabIndex, setActiveRowKolabIndex] = useState(null)
  const [modalInitialNama, setModalInitialNama] = useState('')

  const { data: listPenelitian } = useOpsiPenelitian([user])
  const { data: listJenisDokumen } = useJenisDokumen([user])
  const { data: listDosen, isLoading: isDosenLoading } = useDosen([user])
  const { data: listMahasiswa, isLoading: isMahasiswaLoading } = useMahasiswa([user])
  const { data: listKolabExternal, mutate: mutateKolabExternal } = useKolaboratorExternal([user])

  const penelitianOptions = useMemo(() => {
    const arr = Array.isArray(listPenelitian?.data)
      ? listPenelitian.data
      : Array.isArray(listPenelitian)
      ? listPenelitian
      : []
    return arr.map(item => ({
      label: item.judul_kegiatan,
      value: item.penelitian_id,
    }))
  }, [listPenelitian])

  // Auto-populate penulis pembuat saat mode Create
  useEffect(() => {
    if (isEdit || !user) return
    const isDosen = user.role === ROLE_ID_DOSEN || user.role === ROLE_ID_DOSEN_EXT
    const isMhs = user.role === ROLE_ID_MAHASISWA

    setForm(prev => {
      if (
        prev.penulis_dosen.length > 0 ||
        prev.penulis_mahasiswa.length > 0 ||
        prev.penulis_external.length > 0
      ) {
        return prev
      }
      return {
        ...prev,
        penulis_dosen: isDosen
          ? [
              {
                ...INITIAL_ANGGOTA,
                user_id: user.user_id,
                urutan: 1,
                correspond: true,
                role: user.role,
              },
            ]
          : [],
        penulis_mahasiswa: isMhs
          ? [
              {
                ...INITIAL_ANGGOTA,
                user_id: user.user_id,
                urutan: 1,
                correspond: true,
                role: user.role,
              },
            ]
          : [],
      }
    })
  }, [isEdit, user])

  // Muat data detail saat mode Edit
  useEffect(() => {
    if (!isEdit || !hkiId || !user) return
    let active = true

    const fetchDetail = async () => {
      setLoadingDetail(true)
      try {
        const res = await axios.get(`${DETAIL_URL}/${hkiId}`)
        if (!active) return

        const payload = res.data?.data || res.data || {}
        const hki = Array.isArray(payload.dataHki)
          ? payload.dataHki[0] || {}
          : payload.dataHki || {}
        const penulisList = Array.isArray(payload.dataPenulis) ? payload.dataPenulis : []
        const docsList = Array.isArray(payload.dataDokumen) ? payload.dataDokumen : []

        const isCreator =
          hki.is_creator !== undefined
            ? Boolean(hki.is_creator)
            : Boolean(user?.user_id && hki.user_id === user.user_id)
        const isCorresponding =
          hki.is_corresponding !== undefined
            ? Boolean(hki.is_corresponding)
            : Boolean(
                user?.user_id &&
                  penulisList.some(p => p.user_id === user.user_id && Boolean(p.correspond)),
              )
        const canManage =
          Boolean(hki.is_owner ?? (isCreator || isCorresponding)) || user?.role === 'Admin'

        if (!canManage) {
          toastAlert(
            'error',
            'Hanya Pembuat atau Corresponding Author yang dapat mengedit data HKI ini.',
          )
          router.replace(`${prefix + menu.url}/hki/detail/${hkiId}`)
          return
        }

        const dosenList = penulisList
          .filter(
            p =>
              !p.ext_id &&
              (p.role === ROLE_ID_DOSEN ||
                p.role === ROLE_ID_DOSEN_EXT ||
                String(p.role || '').toLowerCase().includes('dosen')),
          )
          .map(p => ({
            user_id: p.user_id || '',
            urutan: p.urutan ?? 1,
            afiliasi: p.afiliasi || '',
            peran: p.peran === 'Penemu/Inventor' ? 'Penemu' : p.peran || 'Penemu',
            correspond: Boolean(p.correspond),
            role: p.role || 'Dosen',
          }))

        const mhsList = penulisList
          .filter(
            p =>
              !p.ext_id &&
              (p.role === ROLE_ID_MAHASISWA ||
                String(p.role || '').toLowerCase() === 'mahasiswa'),
          )
          .map(p => ({
            user_id: p.user_id || '',
            urutan: p.urutan ?? 1,
            afiliasi: p.afiliasi || '',
            peran: p.peran === 'Penemu/Inventor' ? 'Penemu' : p.peran || 'Penemu',
            correspond: Boolean(p.correspond),
            role: p.role || 'Mahasiswa',
          }))

        const extList = penulisList
          .filter(p => p.ext_id || p.jenis_penulis === 'eksternal')
          .map(p => ({
            ext_id: p.ext_id || '',
            nama: p.nama_external || p.nama_lengkap || '',
            urutan: p.urutan ?? 1,
            afiliasi: p.afiliasi || p.instansi_external || '',
            peran: p.peran === 'Penemu/Inventor' ? 'Penemu' : p.peran || 'Penemu',
            correspond: Boolean(p.correspond),
            role: 'External',
          }))

        setForm({
          ...INITIAL_FORM,
          ...hki,
          jenis_hki: hki.jenis_hki || '',
          kategori_capain: hki.kategori_capain || 'HKI',
          penelitian_id: hki.penelitian_id || '',
          judul_hki: hki.judul_hki || '',
          tgl_terbit_hki: hki.tgl_terbit_hki ? date.formatToInput(hki.tgl_terbit_hki) : '',
          nomor_paten: hki.nomor_paten || '',
          pemberi_paten: hki.pemberi_paten || '',
          penerbit: hki.penerbit || '',
          isbn: hki.isbn || '',
          jumlah_halaman:
            hki.jumlah_halaman !== null && hki.jumlah_halaman !== undefined
              ? String(hki.jumlah_halaman)
              : '',
          tautan_eksternal: hki.tautan_eksternal || '',
          keterangan_hki: hki.keterangan || '',
          status: hki.status ?? 0,
          is_owner: hki.is_owner !== undefined ? Boolean(hki.is_owner) : true,
          penulis_dosen: dosenList,
          penulis_mahasiswa: mhsList,
          penulis_external: extList,
          dokumen_list: docsList.map(d => ({
            dokumen_id: d.dokumen_id || '',
            nama_dok: d.nama_dok || '',
            jenis_dokumen_id: d.jenis_dokumen_id || '',
            nama_jenis_dokumen: d.nama_jenis_dokumen || '',
            keterangan: d.keterangan_dok || '',
            keterangan_dok: d.keterangan_dok || '',
            tautan_dok: d.tautan_dok || '',
            existing_file: d.file || '',
            file: null,
          })),
        })
      } catch (err) {
        toastAlert(
          'error',
          err.response?.data?.message || err.message || 'Gagal memuat detail HKI.',
        )
      } finally {
        if (active) setLoadingDetail(false)
      }
    }

    fetchDetail()
    return () => {
      active = false
    }
  }, [isEdit, hkiId, user])

  const inputHandler = e => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const updateAuthorField = (groupKey, index, field, value) => {
    setForm(prev => {
      if (field === 'correspond' && value === true) {
        const clearAll = list => list.map(item => ({ ...item, correspond: false }))
        const nextState = {
          ...prev,
          penulis_dosen: clearAll(prev.penulis_dosen || []),
          penulis_mahasiswa: clearAll(prev.penulis_mahasiswa || []),
          penulis_external: clearAll(prev.penulis_external || []),
        }
        const targetGroup = [...(nextState[groupKey] || [])]
        targetGroup[index] = { ...targetGroup[index], correspond: true }
        nextState[groupKey] = targetGroup
        return nextState
      }

      const updated = [...(prev[groupKey] || [])]
      updated[index] = { ...updated[index], [field]: value }
      return { ...prev, [groupKey]: updated }
    })
  }

  const removeAuthorRow = (groupKey, index) => {
    setForm(prev => ({
      ...prev,
      [groupKey]: (prev[groupKey] || []).filter((_, idx) => idx !== index),
    }))
  }

  const getNextUrutan = state =>
    (state.penulis_dosen?.length || 0) +
    (state.penulis_mahasiswa?.length || 0) +
    (state.penulis_external?.length || 0) +
    1

  const handleOpenModalKolab = (searchQuery = '', rowIndex = null) => {
    setModalInitialNama(searchQuery || '')
    setActiveRowKolabIndex(rowIndex)
    setShowModalKolab(true)
  }

  const handleKolabCreated = kolabData => {
    if (mutateKolabExternal) mutateKolabExternal()
    setForm(prev => {
      const current = [...(prev.penulis_external || [])]
      if (activeRowKolabIndex !== null && current[activeRowKolabIndex]) {
        current[activeRowKolabIndex] = {
          ...current[activeRowKolabIndex],
          ext_id: kolabData.ext_id || '',
          nama: kolabData.nama || '',
          afiliasi: current[activeRowKolabIndex].afiliasi || kolabData.instansi || '',
        }
      } else {
        const emptyIdx = current.findIndex(item => !item.ext_id)
        if (emptyIdx !== -1) {
          current[emptyIdx] = {
            ...current[emptyIdx],
            ext_id: kolabData.ext_id || '',
            nama: kolabData.nama || '',
            afiliasi: current[emptyIdx].afiliasi || kolabData.instansi || '',
          }
        } else {
          current.push({
            ...INITIAL_EXTERNAL,
            urutan: getNextUrutan(prev),
            ext_id: kolabData.ext_id || '',
            nama: kolabData.nama || '',
            afiliasi: kolabData.instansi || '',
          })
        }
      }
      return { ...prev, penulis_external: current }
    })
    setShowModalKolab(false)
    setActiveRowKolabIndex(null)
  }

  const fieldGroup = getHkiFieldGroup(form.jenis_hki)

  const handleSubmit = async e => {
    e.preventDefault()

    if (!form.jenis_hki) {
      toastAlert('error', 'Jenis wajib dipilih.')
      return
    }
    if (!form.judul_hki || String(form.judul_hki).trim() === '') {
      toastAlert('error', 'Judul Karya/Kegiatan wajib diisi.')
      return
    }
    if (!form.tgl_terbit_hki) {
      toastAlert('error', 'Tanggal wajib diisi.')
      return
    }

    const docs = form.dokumen_list || []
    if (docs.length === 0) {
      toastAlert('error', 'Minimal harus melampirkan 1 dokumen pendukung (klik Tambah Dokumen).')
      return
    }

    const validDosen = (form.penulis_dosen || []).filter(
      p => p.user_id && String(p.user_id).trim() !== '',
    )
    const validMhs = (form.penulis_mahasiswa || []).filter(
      p => p.user_id && String(p.user_id).trim() !== '',
    )
    const validExt = (form.penulis_external || []).filter(
      p => p.ext_id && String(p.ext_id).trim() !== '',
    )

    if (validDosen.length + validMhs.length + validExt.length === 0) {
      toastAlert(
        'error',
        'Minimal harus terdapat 1 penulis / inventor (Dosen, Mahasiswa, atau Kolaborator External).',
      )
      return
    }

    const penulisPayload = [
      ...validDosen.map(item => ({
        user_id: String(item.user_id),
        urutan: Number(item.urutan) || 1,
        afiliasi: String(item.afiliasi || '').trim(),
        peran: String(item.peran || 'Penemu'),
        correspond: Boolean(item.correspond),
      })),
      ...validMhs.map(item => ({
        user_id: String(item.user_id),
        urutan: Number(item.urutan) || 1,
        afiliasi: String(item.afiliasi || '').trim(),
        peran: String(item.peran || 'Penemu'),
        correspond: Boolean(item.correspond),
      })),
      ...validExt.map(item => ({
        ext_id: String(item.ext_id),
        urutan: Number(item.urutan) || 1,
        afiliasi: String(item.afiliasi || '').trim(),
        peran: String(item.peran || 'Penemu'),
        correspond: Boolean(item.correspond),
      })),
    ]

    const correspondCount = penulisPayload.filter(p => p.correspond).length
    if (correspondCount > 1) {
      toastAlert('error', 'Hanya boleh memilih maksimal 1 Corresponding Author.')
      return
    }

    // Sesuaikan nilai field spesifik Jenis persis seperti payload JSON SISTER (sisanya dikosongkan/null)
    const isPaten = fieldGroup === 'paten'
    const isNaskah = fieldGroup === 'naskah'

    const formData = new FormData()
    formData.append('jenis_hki', form.jenis_hki)
    formData.append('kategori_capain', form.kategori_capain || '')
    formData.append('penelitian_id', form.penelitian_id || '')
    formData.append('judul_hki', String(form.judul_hki).trim())
    formData.append('tgl_terbit_hki', form.tgl_terbit_hki)
    formData.append('nomor_paten', isPaten ? form.nomor_paten || '' : '')
    formData.append('pemberi_paten', isPaten ? form.pemberi_paten || '' : '')
    formData.append('penerbit', !isPaten ? form.penerbit || '' : '')
    formData.append('isbn', isNaskah ? form.isbn || '' : '')
    formData.append('jumlah_halaman', isNaskah ? form.jumlah_halaman || '' : '')
    formData.append('tautan_eksternal', form.tautan_eksternal || '')
    formData.append('keterangan_hki', form.keterangan_hki || '')
    formData.append('penulis', JSON.stringify(penulisPayload))

    const dokumenPayload = docs.map((d, idx) => {
      const fileKey = d.file ? `dokumen_file_${idx}` : null
      if (d.file) {
        formData.append(fileKey, d.file)
      }
      return {
        dokumen_id: d.dokumen_id || undefined,
        nama_dok: String(d.nama_dok || '').trim() || (d.file ? d.file.name : ''),
        jenis_dokumen_id: d.jenis_dokumen_id || null,
        keterangan_dok: d.keterangan_dok ?? d.keterangan ?? '',
        tautan_dok: d.tautan_dok || '',
        fileKey,
      }
    })
    formData.append('dokumen', JSON.stringify(dokumenPayload))

    setSubmitting(true)
    try {
      loadingAlert('Harap Tunggu', 'Memproses penyimpanan data Kekayaan Intelektual...')
      const response = isEdit
        ? await axios.put(`${EDIT_URL}/${form.hki_id || hkiId}`, formData)
        : await axios.post(ADD_URL, formData)
      MySwal.close()
      toastAlert('success', response.data?.message || 'Data HKI berhasil disimpan!', 2000)
      router.push(prefix + menu.url)
    } catch (error) {
      MySwal.close()
      const msg = error.response?.data?.message || error.message || 'Gagal menyimpan data HKI.'
      toastAlert('error', msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (
    [user, menu, isDosenLoading, isMahasiswaLoading].some(item => item == null) ||
    loadingDetail
  ) {
    return <Loading />
  }

  const dosenOptions = (listDosen || []).map(d => ({
    label: d.nama_lengkap,
    value: d.user_id,
  }))

  const mahasiswaOptions = (listMahasiswa || []).map(m => ({
    label: m.nama_lengkap,
    value: m.user_id,
  }))

  const kolabItems = Array.isArray(listKolabExternal)
    ? listKolabExternal
    : Array.isArray(listKolabExternal?.data)
    ? listKolabExternal.data
    : []

  return (
    <Layout>
      <PageHeader title={menu.label} icon={menu.icon} handler={setActive} />
      <Form onSubmit={handleSubmit} type="formdata">
        <Card className="mt-4">
          <Card.Header className="text-center">HKI</Card.Header>
          <Card.Body className="space-y-4">
            {/* 1. Jenis * */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Jenis <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="jenis_hki"
                  value={form.jenis_hki}
                  options={JENIS_HKI_OPTIONS}
                  onChange={selected =>
                    setForm(prev => ({ ...prev, jenis_hki: selected?.value || '' }))
                  }
                  placeholder="Pilih..."
                  isClearable
                />
              </div>
            </Form.Group>

            {/* 2. Kategori Capaian */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Kategori Capaian</Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="kategori_capain"
                  value={form.kategori_capain}
                  options={KATEGORI_CAPAIAN_OPTIONS}
                  onChange={selected =>
                    setForm(prev => ({ ...prev, kategori_capain: selected?.value || '' }))
                  }
                  placeholder="Pilih..."
                  isClearable
                />
              </div>
            </Form.Group>

            {/* 3. Aktivitas Litabmas */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Aktivitas Litabmas</Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="penelitian_id"
                  value={form.penelitian_id}
                  options={penelitianOptions}
                  onChange={selected =>
                    setForm(prev => ({ ...prev, penelitian_id: selected?.value || '' }))
                  }
                  placeholder="Pilih..."
                  isClearable
                />
              </div>
            </Form.Group>

            {/* 4. Judul Karya/Kegiatan * */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Judul Karya/Kegiatan <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                name="judul_hki"
                value={form.judul_hki}
                onChange={inputHandler}
                required
              />
            </Form.Group>

            {/* 5. Tanggal * */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Tanggal <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="date"
                className="flex-1"
                name="tgl_terbit_hki"
                value={form.tgl_terbit_hki}
                onChange={inputHandler}
                required
              />
            </Form.Group>

            {/* 6. Field Spesifik sesuai Jenis (persis SISTER /tridharma/paten/create & JSON API) */}
            {fieldGroup === 'paten' && (
              <>
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Nomor Paten</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="nomor_paten"
                    value={form.nomor_paten}
                    onChange={inputHandler}
                    placeholder="Contoh: IDP000063465"
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Pemberi Paten</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="pemberi_paten"
                    value={form.pemberi_paten}
                    onChange={inputHandler}
                    placeholder="Contoh: Direktorat Jenderal Kekayaan Intelektual / Indonesia"
                  />
                </Form.Group>
              </>
            )}

            {fieldGroup === 'penyelenggara' && (
              <Form.Group className="flex items-baseline gap-3">
                <Form.Label className="min-w-[18rem]">Penyelenggara</Form.Label>
                <span>:</span>
                <Form.Input
                  type="text"
                  className="flex-1"
                  name="penerbit"
                  value={form.penerbit}
                  onChange={inputHandler}
                  placeholder="Contoh: Direktur Hak Cipta dan Desain Industri, Kemenkumham"
                />
              </Form.Group>
            )}

            {fieldGroup === 'naskah' && (
              <>
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Penerbit</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="penerbit"
                    value={form.penerbit}
                    onChange={inputHandler}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">ISBN</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="isbn"
                    value={form.isbn}
                    onChange={inputHandler}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Jumlah Halaman</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="number"
                    min="0"
                    className="flex-1"
                    name="jumlah_halaman"
                    value={form.jumlah_halaman}
                    onChange={inputHandler}
                  />
                </Form.Group>
              </>
            )}

            {/* 7. Tautan Eksternal */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Tautan Eksternal</Form.Label>
              <span>:</span>
              <Form.Input
                type="url"
                className="flex-1"
                name="tautan_eksternal"
                value={form.tautan_eksternal}
                onChange={inputHandler}
                placeholder="https://..."
              />
            </Form.Group>

            {/* 8. Keterangan/Petunjuk Akses */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Keterangan/Petunjuk Akses</Form.Label>
              <span>:</span>
              <Form.Textarea
                className="flex-1"
                rows="4"
                name="keterangan_hki"
                value={form.keterangan_hki}
                onChange={inputHandler}
              />
            </Form.Group>

            {/* 9. Multi-Dokumen Berbasis Modal */}
            <MultiDokumenModalField
              dokumenList={form.dokumen_list || []}
              onChange={newDocs => setForm(prev => ({ ...prev, dokumen_list: newDocs }))}
              listJenisDokumen={listJenisDokumen || []}
              fileBaseUrl={FILE_URL}
            />
          </Card.Body>
        </Card>

        {/* 1. Tabel Penulis Dosen */}
        <table
          className="w-full border-collapse rounded-2xl overflow-visible shadow table-auto mt-4"
          cellPadding={10}
        >
          <thead>
            <tr>
              <th colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                Penulis Dosen
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">
                Corresponding
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-16"></th>
            </tr>
          </thead>
          <tbody>
            {(form.penulis_dosen || []).map((item, index) => {
              const usedIds = (form.penulis_dosen || [])
                .filter((_, i) => i !== index)
                .map(x => String(x.user_id))
              const rowOptions = dosenOptions.filter(
                opt =>
                  !usedIds.includes(String(opt.value)) ||
                  String(opt.value) === String(item.user_id),
              )

              return (
                <tr key={`penulis-dosen-${index}`}>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Combobox
                      name={`penulis_dosen.${index}.user_id`}
                      value={item.user_id}
                      options={rowOptions}
                      onChange={selected =>
                        updateAuthorField(
                          'penulis_dosen',
                          index,
                          'user_id',
                          selected?.value || '',
                        )
                      }
                      placeholder="-- Cari & Pilih Dosen --"
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input
                      type="number"
                      min="1"
                      value={item.urutan}
                      onChange={e =>
                        updateAuthorField('penulis_dosen', index, 'urutan', e.target.value)
                      }
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input
                      type="text"
                      value={item.afiliasi}
                      placeholder="Nama Institusi / Afiliasi"
                      onChange={e =>
                        updateAuthorField('penulis_dosen', index, 'afiliasi', e.target.value)
                      }
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Combobox
                      name={`penulis_dosen.${index}.peran`}
                      value={item.peran}
                      options={PERAN_OPTIONS}
                      onChange={selected =>
                        updateAuthorField('penulis_dosen', index, 'peran', selected?.value || '')
                      }
                      placeholder="-- Pilih Peran --"
                      isClearable
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50 text-center">
                    <Form.Label className="inline-flex items-center gap-2 cursor-pointer">
                      <Form.Checkbox
                        checked={Boolean(item.correspond)}
                        onChange={e =>
                          updateAuthorField(
                            'penulis_dosen',
                            index,
                            'correspond',
                            e.target.checked,
                          )
                        }
                      />
                      <span>Ya</span>
                    </Form.Label>
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50 text-center">
                    <Button.Icon
                      type="button"
                      variant="danger"
                      icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />}
                      onClick={() => removeAuthorRow('penulis_dosen', index)}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                <Button
                  type="button"
                  variant="primary"
                  className="mx-auto"
                  onClick={() =>
                    setForm(prev => ({
                      ...prev,
                      penulis_dosen: [
                        ...(prev.penulis_dosen || []),
                        {
                          ...INITIAL_ANGGOTA,
                          urutan: getNextUrutan(prev),
                          role: 'Dosen',
                        },
                      ],
                    }))
                  }
                >
                  Tambah Anggota Dosen
                </Button>
              </td>
            </tr>
          </tfoot>
        </table>

        {/* 2. Tabel Penulis Mahasiswa */}
        <table
          className="w-full border-collapse rounded-2xl overflow-visible shadow table-auto mt-4"
          cellPadding={10}
        >
          <thead>
            <tr>
              <th colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                Penulis Mahasiswa
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">
                Corresponding
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-16"></th>
            </tr>
          </thead>
          <tbody>
            {(form.penulis_mahasiswa || []).map((item, index) => {
              const usedIds = (form.penulis_mahasiswa || [])
                .filter((_, i) => i !== index)
                .map(x => String(x.user_id))
              const rowOptions = mahasiswaOptions.filter(
                opt =>
                  !usedIds.includes(String(opt.value)) ||
                  String(opt.value) === String(item.user_id),
              )

              return (
                <tr key={`penulis-mhs-${index}`}>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Combobox
                      name={`penulis_mahasiswa.${index}.user_id`}
                      value={item.user_id}
                      options={rowOptions}
                      onChange={selected =>
                        updateAuthorField(
                          'penulis_mahasiswa',
                          index,
                          'user_id',
                          selected?.value || '',
                        )
                      }
                      placeholder="-- Cari & Pilih Mahasiswa --"
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input
                      type="number"
                      min="1"
                      value={item.urutan}
                      onChange={e =>
                        updateAuthorField('penulis_mahasiswa', index, 'urutan', e.target.value)
                      }
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input
                      type="text"
                      value={item.afiliasi}
                      placeholder="Nama Institusi / Afiliasi"
                      onChange={e =>
                        updateAuthorField('penulis_mahasiswa', index, 'afiliasi', e.target.value)
                      }
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Combobox
                      name={`penulis_mahasiswa.${index}.peran`}
                      value={item.peran}
                      options={PERAN_OPTIONS}
                      onChange={selected =>
                        updateAuthorField(
                          'penulis_mahasiswa',
                          index,
                          'peran',
                          selected?.value || '',
                        )
                      }
                      placeholder="-- Pilih Peran --"
                      isClearable
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50 text-center">
                    <Form.Label className="inline-flex items-center gap-2 cursor-pointer">
                      <Form.Checkbox
                        checked={Boolean(item.correspond)}
                        onChange={e =>
                          updateAuthorField(
                            'penulis_mahasiswa',
                            index,
                            'correspond',
                            e.target.checked,
                          )
                        }
                      />
                      <span>Ya</span>
                    </Form.Label>
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50 text-center">
                    <Button.Icon
                      type="button"
                      variant="danger"
                      icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />}
                      onClick={() => removeAuthorRow('penulis_mahasiswa', index)}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                <Button
                  type="button"
                  variant="primary"
                  className="mx-auto"
                  onClick={() =>
                    setForm(prev => ({
                      ...prev,
                      penulis_mahasiswa: [
                        ...(prev.penulis_mahasiswa || []),
                        {
                          ...INITIAL_ANGGOTA,
                          urutan: getNextUrutan(prev),
                          role: 'Mahasiswa',
                        },
                      ],
                    }))
                  }
                >
                  Tambah Anggota Mahasiswa
                </Button>
              </td>
            </tr>
          </tfoot>
        </table>

        {/* 3. Tabel Penulis Kolaborator External (penulis_lain di SISTER) */}
        <table
          className="w-full border-collapse rounded-2xl overflow-visible shadow table-auto mt-4"
          cellPadding={10}
        >
          <thead>
            <tr>
              <th colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                Penulis Kolaborator External
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">
                Nama Kolaborator
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">
                Corresponding
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-16"></th>
            </tr>
          </thead>
          <tbody>
            {(form.penulis_external || []).map((item, index) => {
              const excludeIds = (form.penulis_external || [])
                .filter((_, i) => i !== index)
                .map(x => x.ext_id)
                .filter(Boolean)

              return (
                <tr key={`penulis-ext-${index}`}>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <KolaboratorExternalAutocomplete
                      value={item.ext_id}
                      defaultList={kolabItems}
                      onChange={selected => {
                        setForm(prev => {
                          const updated = [...(prev.penulis_external || [])]
                          updated[index] = {
                            ...updated[index],
                            ext_id: selected?.value || '',
                            nama: selected?.item?.nama || selected?.label || '',
                            afiliasi: updated[index].afiliasi || selected?.item?.instansi || '',
                          }
                          return { ...prev, penulis_external: updated }
                        })
                      }}
                      onAddNew={typedText => handleOpenModalKolab(typedText, index)}
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input
                      type="number"
                      min="1"
                      value={item.urutan}
                      onChange={e =>
                        updateAuthorField('penulis_external', index, 'urutan', e.target.value)
                      }
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input
                      type="text"
                      value={item.afiliasi}
                      placeholder="Instansi / Negara"
                      onChange={e =>
                        updateAuthorField('penulis_external', index, 'afiliasi', e.target.value)
                      }
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Combobox
                      name={`penulis_external.${index}.peran`}
                      value={item.peran}
                      options={PERAN_OPTIONS}
                      onChange={selected =>
                        updateAuthorField(
                          'penulis_external',
                          index,
                          'peran',
                          selected?.value || '',
                        )
                      }
                      placeholder="-- Pilih Peran --"
                      isClearable
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50 text-center">
                    <Form.Label className="inline-flex items-center gap-2 cursor-pointer">
                      <Form.Checkbox
                        checked={Boolean(item.correspond)}
                        onChange={e =>
                          updateAuthorField(
                            'penulis_external',
                            index,
                            'correspond',
                            e.target.checked,
                          )
                        }
                      />
                      <span>Ya</span>
                    </Form.Label>
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50 text-center">
                    <Button.Icon
                      type="button"
                      variant="danger"
                      icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />}
                      onClick={() => removeAuthorRow('penulis_external', index)}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() =>
                      setForm(prev => ({
                        ...prev,
                        penulis_external: [
                          ...(prev.penulis_external || []),
                          {
                            ...INITIAL_EXTERNAL,
                            urutan: getNextUrutan(prev),
                          },
                        ],
                      }))
                    }
                  >
                    Tambah Kolaborator External
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    icon={<Icon icon="ic:baseline-person-add" width={18} height={18} />}
                    onClick={() => handleOpenModalKolab('', null)}
                  >
                    + Buat Kolaborator Baru
                  </Button>
                </div>
              </td>
            </tr>
          </tfoot>
        </table>

        <div className="flex gap-4 mt-6">
          <Button as="a" href={prefix + menu.url} variant="secondary" className="w-full h-12">
            Batal
          </Button>
          <Button type="submit" variant="primary" className="w-full h-12" disabled={submitting}>
            {submitting ? 'Menyimpan...' : 'Konfirmasi'}
          </Button>
        </div>
      </Form>

      <ModalKolaboratorEksternal
        show={showModalKolab}
        initialNama={modalInitialNama}
        onClose={() => {
          setShowModalKolab(false)
          setActiveRowKolabIndex(null)
        }}
        onSuccess={handleKolabCreated}
      />
    </Layout>
  )
}
