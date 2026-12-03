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
import useKategoriPublikasi, { useOpsiPenelitian } from '../../../repo/kategori-publikasi'
import { useJenisDokumen, useKolaboratorExternal } from '../../../repo/master-penelitian'
import { ROLE_ID_DOSEN, ROLE_ID_DOSEN_EXT, ROLE_ID_MAHASISWA } from '../../../config/role'
import { Loading } from '../../../components/Loading'
import date from '../../../utils/date'
import { MySwal, loadingAlert, toastAlert } from '../../../lib/sweetalert'

const INITIAL_ANGGOTA = {
  user_id: '',
  urutan: 1,
  afiliasi: '',
  peran: 'Penulis',
  correspond: false,
  role: '',
}

const INITIAL_EXTERNAL = {
  ext_id: '',
  nama: '',
  urutan: 1,
  afiliasi: '',
  peran: 'Penulis',
  correspond: false,
  role: 'External',
}

const INITIAL_FORM = {
  publikasi_id: '',
  kategori_id: '',
  jenis: '',
  penelitian_id: '',
  judul_artikel: '',
  kategori_capain: '',
  nama_jurnal: '',
  tautan_jurnal: '',
  tgl_terbit: '',
  volume: '',
  nomor: '',
  halaman: '',
  jumlah_halaman: '',
  penerbit: '',
  doi: '',
  issn: '',
  e_issn: '',
  isbn: '',
  tautan_eksternal: '',
  keterangan: '',
  status: 0,
  user_id: '',
  created_by: '',
  is_owner: false,
  is_creator: false,
  is_corresponding: false,
  penulis_dosen: [],
  penulis_mahasiswa: [],
  penulis_external: [],
  dokumen_list: [],
}

const KATEGORI_CAPAIAN_OPTIONS = [
  { label: 'Publikasi', value: 'Publikasi' },
  { label: 'Buku', value: 'Buku' },
  { label: 'HKI', value: 'HKI' },
  { label: 'Produk Teknologi Tepat Guna', value: 'Produk Teknologi Tepat Guna' },
  { label: 'Jenis Luaran Lainnya', value: 'Jenis Luaran Lainnya' },
  { label: 'Pembicara', value: 'Pembicara' },
  { label: 'Visiting Scientist', value: 'Visiting Scientist' },
]

const PERAN_OPTIONS = [
  { label: 'Penulis', value: 'Penulis' },
  { label: 'Editor', value: 'Editor' },
  { label: 'Penerjemah', value: 'Penerjemah' },
  { label: 'Penemu', value: 'Penemu' },
]

const isNoneValue = val => {
  const cleaned = String(val || '')
    .replace(/[()]/g, '')
    .trim()
    .toLowerCase()
  return cleaned === 'none' || cleaned === ''
}

export default function PublikasiKaryaForm({ mode = 'create', publikasiId = null }) {
  const isEdit = mode === 'edit'
  const router = useRouter()
  const { user } = useUser({ redirectTo: '/login' })
  const { prefix, menu, setActive } = useMenu()

  const FILE_URL = `${process.env.NEXT_PUBLIC_API_URL}/dokumen-publikasi-karya`
  const ADD_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/addPublikasi`
  const DETAIL_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/detailPublikasi`
  const EDIT_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/editPublikasi`

  const [form, setForm] = useState(INITIAL_FORM)
  const [loadingDetail, setLoadingDetail] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)

  const [showModalKolab, setShowModalKolab] = useState(false)
  const [activeRowKolabIndex, setActiveRowKolabIndex] = useState(null)
  const [modalInitialNama, setModalInitialNama] = useState('')

  const { data: kategoriPublikasi, isLoading: isLoadingKategoriPublikasi } = useKategoriPublikasi([
    user,
  ])
  const { data: listDosen, isLoading: isDosenLoading } = useDosen([user])
  const { data: listMahasiswa, isLoading: isMahasiswaLoading } = useMahasiswa([user])
  const { data: resOpsiPenelitian } = useOpsiPenelitian([user])
  const { data: listJenisDokumen } = useJenisDokumen([user])
  const { data: listKolabExternal, mutate: mutateKolabExternal } = useKolaboratorExternal([user])

  const validKategoriList = useMemo(
    () =>
      (kategoriPublikasi || []).filter(
        item => !isNoneValue(item.nama_kategori) && !isNoneValue(item.tingkatan),
      ),
    [kategoriPublikasi],
  )

  const kategoriUtamaOptions = useMemo(() => {
    const order = ['JURNAL', 'BUKU', 'PROSIDING']
    const unique = Array.from(new Set(validKategoriList.map(i => i.nama_kategori)))
    unique.sort((a, b) => {
      const ia = order.indexOf(a)
      const ib = order.indexOf(b)
      if (ia !== -1 && ib !== -1) return ia - ib
      if (ia !== -1) return -1
      if (ib !== -1) return 1
      return a.localeCompare(b)
    })
    return unique.map(name => ({ label: name, value: name }))
  }, [validKategoriList])

  const jenisTingkatanOptions = useMemo(() => {
    if (!form.jenis) return []
    return validKategoriList
      .filter(item => item.nama_kategori === form.jenis)
      .sort((a, b) => Number(a.point || 0) - Number(b.point || 0))
      .map(item => ({
        label: `${item.tingkatan} (${item.point || 0} Poin)`,
        value: item.id,
        nama_kategori: item.nama_kategori,
      }))
  }, [validKategoriList, form.jenis])

  const opsiPenelitianOptions = useMemo(() => {
    const list = Array.isArray(resOpsiPenelitian?.data)
      ? resOpsiPenelitian.data
      : Array.isArray(resOpsiPenelitian)
      ? resOpsiPenelitian
      : []
    return list.map(item => ({
      label: item.judul_kegiatan,
      value: item.penelitian_id,
    }))
  }, [resOpsiPenelitian])

  // Mode Create: otomatis isi user login ke tabel penulis sesuai role
  useEffect(() => {
    if (isEdit || !user) return
    const roleLower = String(user.role || '').toLowerCase()
    const targetKey = roleLower === 'mahasiswa' ? 'penulis_mahasiswa' : 'penulis_dosen'

    setForm(state => {
      if (state.penulis_dosen.length > 0 || state.penulis_mahasiswa.length > 0) {
        return state
      }
      return {
        ...state,
        [targetKey]: [
          {
            ...INITIAL_ANGGOTA,
            user_id: user.user_id,
            role: user.role,
            urutan: 1,
            correspond: true,
          },
        ],
      }
    })
  }, [isEdit, user])

  // Mode Edit: ambil detail publikasi dari backend & deteksi otomatis nama_kategori
  useEffect(() => {
    if (!isEdit || !publikasiId || !user) return

    let active = true
    async function fetchDetail() {
      setLoadingDetail(true)
      try {
        loadingAlert()
        const res = await axios.get(`${DETAIL_URL}/${publikasiId}`)
        MySwal.close()

        const data = res.data?.data || {}
        const pub = data?.dataPublikasi?.[0] || {}
        const penulisList = Array.isArray(data?.dataPenulis) ? data.dataPenulis : []
        const docsList = Array.isArray(data?.dataDokumen) ? data.dataDokumen : []

        let detectedKategori = !isNoneValue(pub.nama_kategori) ? pub.nama_kategori : ''
        if (!detectedKategori && pub.jenis) {
          const upperJenis = String(pub.jenis).trim().toUpperCase()
          if (upperJenis === 'BUKU' || upperJenis.includes('BUKU')) {
            detectedKategori = 'BUKU'
          } else if (upperJenis === 'PROSIDING' || upperJenis.includes('PROSIDING')) {
            detectedKategori = 'PROSIDING'
          } else {
            detectedKategori = 'JURNAL'
          }
        }

        const isCreator =
          pub.is_creator !== undefined
            ? Boolean(pub.is_creator)
            : Boolean(user?.user_id && pub.user_id === user.user_id)
        const isCorresponding =
          pub.is_corresponding !== undefined
            ? Boolean(pub.is_corresponding)
            : Boolean(
                user?.user_id &&
                  penulisList.some(item => item.user_id === user.user_id && Boolean(item.correspond)),
              )
        const isOwner =
          pub.is_owner !== undefined
            ? Boolean(pub.is_owner)
            : isCreator || isCorresponding

        if (!active) return

        setForm({
          ...INITIAL_FORM,
          ...pub,
          kategori_id: pub.kategori_id || '',
          jenis: detectedKategori || '',
          penelitian_id: pub.penelitian_id || '',
          judul_artikel: pub.judul_artikel || '',
          kategori_capain: pub.kategori_capain || '',
          nama_jurnal: pub.nama_jurnal || '',
          tautan_jurnal: pub.tautan_jurnal || '',
          tgl_terbit: pub.tgl_terbit ? date.formatToInput(pub.tgl_terbit) : '',
          volume: pub.volume || '',
          nomor: pub.nomor || '',
          halaman: pub.halaman || '',
          jumlah_halaman: pub.jumlah_halaman ?? '',
          penerbit: pub.penerbit || '',
          doi: pub.doi || '',
          issn: pub.issn || '',
          e_issn: pub.e_issn || '',
          isbn: pub.isbn || '',
          tautan_eksternal: pub.tautan_eksternal || '',
          keterangan: pub.keterangan || '',
          status: pub.status,
          user_id: pub.user_id || '',
          created_by: pub.created_by || pub.user_id || '',
          is_owner: isOwner,
          is_creator: isCreator,
          is_corresponding: isCorresponding,
          penulis_dosen: penulisList
            .filter(
              item =>
                item.user_id &&
                (item.role === ROLE_ID_DOSEN || item.role === ROLE_ID_DOSEN_EXT),
            )
            .map(item => ({
              ...item,
              peran: item.peran === 'Penemu/Inventor' ? 'Penemu' : item.peran,
            })),
          penulis_mahasiswa: penulisList
            .filter(item => item.user_id && item.role === ROLE_ID_MAHASISWA)
            .map(item => ({
              ...item,
              peran: item.peran === 'Penemu/Inventor' ? 'Penemu' : item.peran,
            })),
          penulis_external: penulisList
            .filter(item => item.ext_id || item.jenis_penulis === 'eksternal')
            .map(item => ({
              ...item,
              nama: item.nama_lengkap || item.nama || '',
              peran: item.peran === 'Penemu/Inventor' ? 'Penemu' : item.peran,
            })),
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
        MySwal.close()
        const msg = err.response?.data?.message || err.message || 'Gagal memuat detail publikasi.'
        toastAlert('error', msg)
      } finally {
        if (active) setLoadingDetail(false)
      }
    }

    fetchDetail()
    return () => {
      active = false
    }
  }, [isEdit, publikasiId, user])

  useEffect(() => {
    if (!isEdit || !form.kategori_id || validKategoriList.length === 0) return
    const matched = validKategoriList.find(k => k.id === form.kategori_id)
    if (matched && matched.nama_kategori && form.jenis !== matched.nama_kategori) {
      setForm(prev => ({ ...prev, jenis: matched.nama_kategori }))
    }
  }, [isEdit, form.kategori_id, validKategoriList])

  const inputHandler = e => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSetCorrespond = (groupKey, targetIndex, checked) => {
    setForm(state => {
      const updateGroup = (arr, key) =>
        (arr || []).map((item, idx) => ({
          ...item,
          correspond: checked
            ? key === groupKey && idx === targetIndex
            : key === groupKey && idx === targetIndex
            ? false
            : Boolean(item.correspond),
        }))

      return {
        ...state,
        penulis_dosen: updateGroup(state.penulis_dosen, 'penulis_dosen'),
        penulis_mahasiswa: updateGroup(state.penulis_mahasiswa, 'penulis_mahasiswa'),
        penulis_external: updateGroup(state.penulis_external, 'penulis_external'),
      }
    })
  }

  const updateAuthorField = (groupKey, index, field, value) => {
    setForm(state => {
      const updated = [...(state[groupKey] || [])]
      updated[index] = { ...updated[index], [field]: value }
      return { ...state, [groupKey]: updated }
    })
  }

  const removeAuthorRow = (groupKey, index) => {
    setForm(state => ({
      ...state,
      [groupKey]: (state[groupKey] || []).filter((_, idx) => idx !== index),
    }))
  }

  const nextUrutan = state =>
    (state.penulis_dosen?.length || 0) +
    (state.penulis_mahasiswa?.length || 0) +
    (state.penulis_external?.length || 0) +
    1

  const handleOpenModalKolab = (typedText, rowIndex = null) => {
    setModalInitialNama(typedText || '')
    setActiveRowKolabIndex(rowIndex)
    setShowModalKolab(true)
  }

  const handleSuccessModalKolab = newKolab => {
    mutateKolabExternal()
    setForm(state => {
      const current = [...(state.penulis_external || [])]
      if (activeRowKolabIndex !== null && current[activeRowKolabIndex]) {
        current[activeRowKolabIndex] = {
          ...current[activeRowKolabIndex],
          ext_id: newKolab.ext_id,
          nama: newKolab.nama,
          afiliasi: newKolab.instansi || current[activeRowKolabIndex]?.afiliasi || '',
        }
      } else {
        const emptyIdx = current.findIndex(item => !item.ext_id)
        if (emptyIdx !== -1) {
          current[emptyIdx] = {
            ...current[emptyIdx],
            ext_id: newKolab.ext_id,
            nama: newKolab.nama,
            afiliasi: newKolab.instansi || current[emptyIdx]?.afiliasi || '',
          }
        } else {
          current.push({
            ...INITIAL_EXTERNAL,
            ext_id: newKolab.ext_id,
            nama: newKolab.nama,
            afiliasi: newKolab.instansi || '',
            urutan: nextUrutan(state),
          })
        }
      }
      return { ...state, penulis_external: current }
    })
    setShowModalKolab(false)
    setActiveRowKolabIndex(null)
  }

  const isBuku = form.jenis === 'BUKU'
  const isProsiding = form.jenis === 'PROSIDING'

  const isCreator =
    Boolean(form.is_creator) ||
    (Boolean(user?.user_id) &&
      (form.created_by === user.user_id || form.user_id === user.user_id))
  const isCorrespondingAuthor =
    Boolean(form.is_corresponding) ||
    (Boolean(user?.user_id) &&
      [...(form.penulis_dosen || []), ...(form.penulis_mahasiswa || [])].some(
        item => item.user_id === user.user_id && Boolean(item.correspond),
      ))
  const canEdit = !isEdit
    ? true
    : isCreator || isCorrespondingAuthor || Boolean(form.is_owner) || user?.role === 'Admin'

  const handleSubmit = async event => {
    event.preventDefault()
    if (isEdit && !canEdit) return

    if (!form.jenis) {
      toastAlert('error', 'Silakan pilih Kategori Publikasi terlebih dahulu.')
      return
    }
    if (!form.kategori_id) {
      toastAlert('error', 'Silakan pilih Jenis Publikasi terlebih dahulu.')
      return
    }
    if (!form.judul_artikel || String(form.judul_artikel).trim() === '') {
      toastAlert('error', 'Judul Artikel wajib diisi.')
      return
    }
    if (!form.kategori_capain || String(form.kategori_capain).trim() === '') {
      toastAlert('error', 'Kategori Capaian wajib diisi.')
      return
    }
    if (!form.tgl_terbit) {
      toastAlert('error', 'Tanggal Terbit wajib diisi.')
      return
    }

    if (isBuku && (!form.penerbit || String(form.penerbit).trim() === '')) {
      toastAlert('error', 'Penerbit wajib diisi untuk kategori Buku.')
      return
    }

    let resolvedNamaJurnal = String(form.nama_jurnal || '').trim()
    if (!isBuku && resolvedNamaJurnal === '') {
      toastAlert('error', 'Nama Jurnal / Prosiding wajib diisi.')
      return
    }
    if (isBuku && resolvedNamaJurnal === '') {
      resolvedNamaJurnal = String(form.penerbit || '').trim() || '-'
    }

    const docs = form.dokumen_list || []
    if (docs.length === 0) {
      toastAlert('error', 'Minimal harus menambahkan 1 dokumen pendukung (klik Tambah Dokumen).')
      return
    }

    const allAuthors = [
      ...(form.penulis_dosen || [])
        .filter(item => item.user_id)
        .map(item => ({
          user_id: item.user_id,
          urutan: parseInt(item.urutan, 10) || 1,
          afiliasi: item.afiliasi || '',
          peran: item.peran || 'Penulis',
          correspond: Boolean(item.correspond),
        })),
      ...(form.penulis_mahasiswa || [])
        .filter(item => item.user_id)
        .map(item => ({
          user_id: item.user_id,
          urutan: parseInt(item.urutan, 10) || 1,
          afiliasi: item.afiliasi || '',
          peran: item.peran || 'Penulis',
          correspond: Boolean(item.correspond),
        })),
      ...(form.penulis_external || [])
        .filter(item => item.ext_id)
        .map(item => ({
          ext_id: item.ext_id,
          urutan: parseInt(item.urutan, 10) || 1,
          afiliasi: item.afiliasi || '',
          peran: item.peran || 'Penulis',
          correspond: Boolean(item.correspond),
        })),
    ]

    if (allAuthors.length === 0) {
      toastAlert('error', 'Minimal harus ada 1 penulis yang dipilih.')
      return
    }

    const correspondTotal = allAuthors.filter(a => a.correspond).length
    if (correspondTotal > 1) {
      toastAlert('error', 'Hanya boleh ada 1 Corresponding Author di seluruh blok penulis.')
      return
    }

    const formData = new FormData()
    formData.append('kategori_id', form.kategori_id)
    formData.append('jenis', form.jenis)
    formData.append('penelitian_id', form.penelitian_id || '')
    formData.append('judul_artikel', form.judul_artikel.trim())
    formData.append('kategori_capain', form.kategori_capain)
    formData.append('nama_jurnal', resolvedNamaJurnal)
    formData.append('tautan_jurnal', form.tautan_jurnal || '')
    formData.append('tgl_terbit', form.tgl_terbit)
    formData.append('volume', form.volume || '')
    formData.append('nomor', form.nomor || '')
    formData.append('halaman', form.halaman || '')
    formData.append(
      'jumlah_halaman',
      form.jumlah_halaman !== '' && form.jumlah_halaman !== null ? form.jumlah_halaman : '',
    )
    formData.append('penerbit', form.penerbit || '')
    formData.append('doi', form.doi || '')
    formData.append('issn', form.issn || '')
    formData.append('e_issn', form.e_issn || '')
    formData.append('isbn', form.isbn || '')
    formData.append('tautan_eksternal', form.tautan_eksternal || '')
    formData.append('keterangan', form.keterangan || '')
    formData.append('penulis', JSON.stringify(allAuthors))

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
      loadingAlert('Harap Tunggu', 'Menyimpan data publikasi karya...')
      const res = isEdit
        ? await axios.put(`${EDIT_URL}/${form.publikasi_id}`, formData)
        : await axios.post(ADD_URL, formData)
      MySwal.close()
      toastAlert('success', res.data?.message || 'Data publikasi berhasil disimpan.', 2000)
      router.push(prefix + menu.url)
    } catch (error) {
      MySwal.close()
      const msg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Internal Server Error!'
      toastAlert('error', msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (
    [user, menu, isDosenLoading, isMahasiswaLoading, isLoadingKategoriPublikasi].some(
      item => item == null,
    ) ||
    loadingDetail
  ) {
    return <Loading />
  }

  const kolabItems = Array.isArray(listKolabExternal)
    ? listKolabExternal
    : Array.isArray(listKolabExternal?.data)
    ? listKolabExternal.data
    : []

  return (
    <Layout>
      <PageHeader title={menu.label} icon={menu.icon} handler={setActive} />

      {isEdit && !canEdit && (
        <div className="bg-amber-50 border border-amber-300 text-amber-800 px-4 py-3 rounded-xl mt-4 flex items-center gap-3">
          <Icon
            icon="solar:info-circle-bold-duotone"
            width={24}
            height={24}
            className="text-amber-600 flex-shrink-0"
          />
          <div>
            <p className="font-semibold text-sm">Mode Pratinjau (Hanya Baca):</p>
            <p className="text-xs">
              Anda tidak memiliki hak akses untuk mengubah data publikasi ini.
            </p>
          </div>
        </div>
      )}

      <Form onSubmit={handleSubmit} type="formdata">
        <Card className="mt-4">
          <Card.Header className="text-center font-bold">Publikasi Karya</Card.Header>
          <Card.Body className="space-y-4">
            {/* 1. KATEGORI PUBLIKASI */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Kategori Publikasi <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="jenis"
                  value={form.jenis}
                  options={kategoriUtamaOptions}
                  onChange={selected => {
                    const nextJenis = selected?.value || ''
                    setForm(state => {
                      const currentStillValid = validKategoriList.some(
                        k => k.id === state.kategori_id && k.nama_kategori === nextJenis,
                      )
                      return {
                        ...state,
                        jenis: nextJenis,
                        kategori_id: currentStillValid ? state.kategori_id : '',
                      }
                    })
                  }}
                  placeholder="-- Pilih Kategori Publikasi --"
                  isClearable
                  isDisabled={!canEdit}
                  required
                />
              </div>
            </Form.Group>

            {!form.jenis ? (
              <div className="py-8 px-4 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-center text-gray-600 mt-4">
                <Icon
                  icon="solar:info-circle-bold-duotone"
                  width={36}
                  height={36}
                  className="mx-auto mb-2 text-primary-600"
                />
                <p className="font-semibold text-gray-800">
                  Pilih Kategori Publikasi Terlebih Dahulu
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Seluruh isian Jenis Publikasi, Penelitian Terkait, metadata, Dokumen, dan Penulis
                  akan terbuka otomatis setelah Kategori Publikasi dipilih.
                </p>
              </div>
            ) : (
              <>
                {/* 2. JENIS PUBLIKASI */}
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Jenis Publikasi <span className="text-danger-600">*</span>
                  </Form.Label>
                  <span>:</span>
                  <div className="flex-1">
                    <Form.Combobox
                      name="kategori_id"
                      value={form.kategori_id}
                      options={jenisTingkatanOptions}
                      onChange={selected => {
                        setForm(state => ({
                          ...state,
                          kategori_id: selected?.value || '',
                          jenis: selected?.nama_kategori || state.jenis,
                        }))
                      }}
                      placeholder={`-- Pilih Jenis Publikasi (${form.jenis}) --`}
                      isClearable
                      isDisabled={!canEdit}
                      required
                    />
                  </div>
                </Form.Group>

                {/* 3. PENELITIAN TERKAIT */}
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Penelitian Terkait / Aktivitas Litabmas
                  </Form.Label>
                  <span>:</span>
                  <div className="flex-1">
                    <Form.Combobox
                      name="penelitian_id"
                      value={form.penelitian_id}
                      options={opsiPenelitianOptions}
                      onChange={selected => {
                        setForm(state => ({
                          ...state,
                          penelitian_id: selected?.value || '',
                        }))
                      }}
                      placeholder="-- Pilih Penelitian Terkait (Opsional) --"
                      isClearable
                      isDisabled={!canEdit}
                    />
                  </div>
                </Form.Group>

                {/* 4. JUDUL ARTIKEL */}
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Judul Artikel <span className="text-danger-600">*</span>
                  </Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="judul_artikel"
                    value={form.judul_artikel}
                    onChange={inputHandler}
                    placeholder="Masukkan judul artikel / buku / prosiding"
                    disabled={!canEdit}
                    required
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Kategori Capaian <span className="text-danger-600">*</span>
                  </Form.Label>
                  <span>:</span>
                  <div className="flex-1">
                    <Form.Combobox
                      name="kategori_capain"
                      value={form.kategori_capain}
                      options={KATEGORI_CAPAIAN_OPTIONS}
                      onChange={selected => {
                        setForm(state => ({
                          ...state,
                          kategori_capain: selected?.value || '',
                        }))
                      }}
                      placeholder="-- Pilih Kategori Capaian --"
                      isClearable
                      isDisabled={!canEdit}
                      required
                    />
                  </div>
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    {isBuku
                      ? 'Nama Jurnal / Seri Buku'
                      : isProsiding
                      ? 'Nama Jurnal / Prosiding'
                      : 'Nama Jurnal'}{' '}
                    {!isBuku && <span className="text-danger-600">*</span>}
                  </Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="nama_jurnal"
                    value={form.nama_jurnal}
                    onChange={inputHandler}
                    placeholder={
                      isBuku
                        ? "Opsional untuk Buku (otomatis diisi Penerbit atau '-' bila kosong)"
                        : 'Masukkan nama jurnal / prosiding'
                    }
                    disabled={!canEdit}
                    required={!isBuku}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Tautan Jurnal</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="url"
                    className="flex-1"
                    name="tautan_jurnal"
                    value={form.tautan_jurnal}
                    onChange={inputHandler}
                    placeholder="https://..."
                    disabled={!canEdit}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Tanggal Terbit <span className="text-danger-600">*</span>
                  </Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="date"
                    className="flex-1"
                    name="tgl_terbit"
                    value={form.tgl_terbit}
                    onChange={inputHandler}
                    disabled={!canEdit}
                    required
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Volume</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="volume"
                    value={form.volume}
                    onChange={inputHandler}
                    placeholder="Contoh: 12"
                    disabled={!canEdit}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    {isBuku ? 'Nomor / Edisi' : 'Nomor'}
                  </Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="nomor"
                    value={form.nomor}
                    onChange={inputHandler}
                    placeholder={isBuku ? 'Contoh: Edisi 1' : 'Contoh: 3'}
                    disabled={!canEdit}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Halaman</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="halaman"
                    value={form.halaman}
                    onChange={inputHandler}
                    placeholder="Contoh: 48-53"
                    disabled={!canEdit}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Jumlah Halaman</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="number"
                    min="1"
                    className="flex-1"
                    name="jumlah_halaman"
                    value={form.jumlah_halaman}
                    onChange={inputHandler}
                    placeholder="Contoh: 250"
                    disabled={!canEdit}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Penerbit / Penyelenggara{' '}
                    {isBuku && <span className="text-danger-600">*</span>}
                  </Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="penerbit"
                    value={form.penerbit}
                    onChange={inputHandler}
                    placeholder="Nama penerbit atau penyelenggara"
                    disabled={!canEdit}
                    required={isBuku}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">DOI</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="doi"
                    value={form.doi}
                    onChange={inputHandler}
                    placeholder="Contoh: 10.1016/..."
                    disabled={!canEdit}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">ISSN</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="issn"
                    value={form.issn}
                    onChange={inputHandler}
                    placeholder="Contoh: 1234-5678"
                    disabled={!canEdit}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">E-ISSN</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="e_issn"
                    value={form.e_issn}
                    onChange={inputHandler}
                    placeholder="Contoh: 2345-6789"
                    disabled={!canEdit}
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
                    placeholder="Contoh: 978-602-..."
                    disabled={!canEdit}
                  />
                </Form.Group>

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
                    disabled={!canEdit}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Keterangan</Form.Label>
                  <span>:</span>
                  <Form.Textarea
                    className="flex-1"
                    rows="4"
                    name="keterangan"
                    value={form.keterangan}
                    onChange={inputHandler}
                    placeholder="Keterangan / petunjuk akses"
                    disabled={!canEdit}
                  />
                </Form.Group>

                {/* UPLOAD MULTI-DOKUMEN VIA MODAL */}
                <MultiDokumenModalField
                  label="Dokumen"
                  required={true}
                  dokumenList={form.dokumen_list || []}
                  onChange={newList => setForm(prev => ({ ...prev, dokumen_list: newList }))}
                  listJenisDokumen={listJenisDokumen || []}
                  fileBaseUrl={FILE_URL}
                  disabled={!canEdit}
                />
              </>
            )}
          </Card.Body>
        </Card>

        {form.jenis && (
          <>
            {/* TABEL 1: PENULIS DOSEN */}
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
                  <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">
                    Urutan
                  </th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">
                    Peran
                  </th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">
                    Corresponding
                  </th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-center w-16"></th>
                </tr>
              </thead>
              <tbody>
                {(form.penulis_dosen || []).map((item, index) => (
                  <tr key={`penulis-dosen-${index}`}>
                    <td className="text-sm border-2 border-white bg-gray-50">
                      <Form.Combobox
                        name={`penulis_dosen.${index}.user_id`}
                        value={item.user_id}
                        options={
                          listDosen &&
                          listDosen.map(dosen => ({
                            label: dosen.nama_lengkap,
                            value: dosen.user_id,
                          }))
                        }
                        onChange={selected =>
                          updateAuthorField('penulis_dosen', index, 'user_id', selected?.value || '')
                        }
                        placeholder="-- Cari / Pilih Dosen --"
                        isClearable
                        isDisabled={!canEdit}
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
                        disabled={!canEdit}
                      />
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50">
                      <Form.Input
                        type="text"
                        value={item.afiliasi || ''}
                        onChange={e =>
                          updateAuthorField('penulis_dosen', index, 'afiliasi', e.target.value)
                        }
                        placeholder="Contoh: Universitas..."
                        disabled={!canEdit}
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
                        isDisabled={!canEdit}
                      />
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50 text-center">
                      <Form.Label>
                        <Form.Checkbox
                          checked={Boolean(item.correspond)}
                          onChange={e =>
                            handleSetCorrespond('penulis_dosen', index, e.target.checked)
                          }
                          disabled={!canEdit}
                        />{' '}
                        Ya
                      </Form.Label>
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50 text-center">
                      {canEdit && (index > 0 || user?.role !== ROLE_ID_DOSEN) && (
                        <Button.Icon
                          type="button"
                          variant="danger"
                          icon={
                            <Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />
                          }
                          onClick={() => removeAuthorRow('penulis_dosen', index)}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              {canEdit && (
                <tfoot>
                  <tr>
                    <td colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                      <Button
                        type="button"
                        variant="primary"
                        className="mx-auto"
                        onClick={() =>
                          setForm(state => ({
                            ...state,
                            penulis_dosen: [
                              ...state.penulis_dosen,
                              {
                                ...INITIAL_ANGGOTA,
                                role: 'Dosen',
                                urutan: nextUrutan(state),
                              },
                            ],
                          }))
                        }
                      >
                        Tambah Penulis Dosen
                      </Button>
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>

            {/* TABEL 2: PENULIS MAHASISWA */}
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
                  <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">
                    Urutan
                  </th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">
                    Peran
                  </th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">
                    Corresponding
                  </th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-center w-16"></th>
                </tr>
              </thead>
              <tbody>
                {(form.penulis_mahasiswa || []).map((item, index) => (
                  <tr key={`penulis-mahasiswa-${index}`}>
                    <td className="text-sm border-2 border-white bg-gray-50">
                      <Form.Combobox
                        name={`penulis_mahasiswa.${index}.user_id`}
                        value={item.user_id}
                        options={
                          listMahasiswa &&
                          listMahasiswa.map(mhs => ({
                            label: mhs.nama_lengkap,
                            value: mhs.user_id,
                          }))
                        }
                        onChange={selected =>
                          updateAuthorField(
                            'penulis_mahasiswa',
                            index,
                            'user_id',
                            selected?.value || '',
                          )
                        }
                        placeholder="-- Cari / Pilih Mahasiswa --"
                        isClearable
                        isDisabled={!canEdit}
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
                        disabled={!canEdit}
                      />
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50">
                      <Form.Input
                        type="text"
                        value={item.afiliasi || ''}
                        onChange={e =>
                          updateAuthorField('penulis_mahasiswa', index, 'afiliasi', e.target.value)
                        }
                        placeholder="Contoh: Universitas..."
                        disabled={!canEdit}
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
                        isDisabled={!canEdit}
                      />
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50 text-center">
                      <Form.Label>
                        <Form.Checkbox
                          checked={Boolean(item.correspond)}
                          onChange={e =>
                            handleSetCorrespond('penulis_mahasiswa', index, e.target.checked)
                          }
                          disabled={!canEdit}
                        />{' '}
                        Ya
                      </Form.Label>
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50 text-center">
                      {canEdit && (index > 0 || user?.role !== ROLE_ID_MAHASISWA) && (
                        <Button.Icon
                          type="button"
                          variant="danger"
                          icon={
                            <Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />
                          }
                          onClick={() => removeAuthorRow('penulis_mahasiswa', index)}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              {canEdit && (
                <tfoot>
                  <tr>
                    <td colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                      <Button
                        type="button"
                        variant="primary"
                        className="mx-auto"
                        onClick={() =>
                          setForm(state => ({
                            ...state,
                            penulis_mahasiswa: [
                              ...state.penulis_mahasiswa,
                              {
                                ...INITIAL_ANGGOTA,
                                role: 'Mahasiswa',
                                urutan: nextUrutan(state),
                              },
                            ],
                          }))
                        }
                      >
                        Tambah Penulis Mahasiswa
                      </Button>
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>

            {/* TABEL 3: PENULIS KOLABORATOR EXTERNAL */}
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
                  <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">
                    Urutan
                  </th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">
                    Peran
                  </th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">
                    Corresponding
                  </th>
                  <th className="text-sm border-2 border-white bg-gray-200 text-center w-16"></th>
                </tr>
              </thead>
              <tbody>
                {(form.penulis_external || []).map((item, index) => (
                  <tr key={`penulis-external-${index}`}>
                    <td className="text-sm border-2 border-white bg-gray-50">
                      {canEdit ? (
                        <KolaboratorExternalAutocomplete
                          value={item.ext_id}
                          defaultList={kolabItems}
                          onChange={selected => {
                            setForm(state => {
                              const updated = [...(state.penulis_external || [])]
                              updated[index] = {
                                ...updated[index],
                                ext_id: selected?.value || '',
                                nama: selected?.item?.nama || selected?.label || '',
                                afiliasi:
                                  selected?.item?.instansi || updated[index]?.afiliasi || '',
                              }
                              return { ...state, penulis_external: updated }
                            })
                          }}
                          onAddNew={typedText => handleOpenModalKolab(typedText, index)}
                        />
                      ) : (
                        <span>{item.nama_lengkap || item.nama}</span>
                      )}
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50">
                      <Form.Input
                        type="number"
                        min="1"
                        value={item.urutan}
                        onChange={e =>
                          updateAuthorField('penulis_external', index, 'urutan', e.target.value)
                        }
                        disabled={!canEdit}
                      />
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50">
                      <Form.Input
                        type="text"
                        value={item.afiliasi || ''}
                        onChange={e =>
                          updateAuthorField('penulis_external', index, 'afiliasi', e.target.value)
                        }
                        placeholder="Instansi / Institusi Asal"
                        disabled={!canEdit}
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
                        isDisabled={!canEdit}
                      />
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50 text-center">
                      <Form.Label>
                        <Form.Checkbox
                          checked={Boolean(item.correspond)}
                          onChange={e =>
                            handleSetCorrespond('penulis_external', index, e.target.checked)
                          }
                          disabled={!canEdit}
                        />{' '}
                        Ya
                      </Form.Label>
                    </td>
                    <td className="text-sm border-2 border-white bg-gray-50 text-center">
                      {canEdit && (
                        <Button.Icon
                          type="button"
                          variant="danger"
                          icon={
                            <Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />
                          }
                          onClick={() => removeAuthorRow('penulis_external', index)}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              {canEdit && (
                <tfoot>
                  <tr>
                    <td colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                      <div className="flex items-center justify-center gap-3 flex-wrap">
                        <Button
                          type="button"
                          variant="primary"
                          onClick={() =>
                            setForm(state => ({
                              ...state,
                              penulis_external: [
                                ...(state.penulis_external || []),
                                {
                                  ...INITIAL_EXTERNAL,
                                  urutan: nextUrutan(state),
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
              )}
            </table>
          </>
        )}

        <div className="flex gap-4 mt-6">
          <Button as="a" href={prefix + menu.url} variant="secondary" className="w-full h-12">
            Batal
          </Button>
          {canEdit && form.jenis && (
            <Button
              type="submit"
              variant="primary"
              className="w-full h-12"
              disabled={submitting}
            >
              {submitting ? 'Menyimpan...' : 'Konfirmasi'}
            </Button>
          )}
        </div>
      </Form>

      <ModalKolaboratorEksternal
        show={showModalKolab}
        onClose={() => {
          setShowModalKolab(false)
          setActiveRowKolabIndex(null)
        }}
        initialNama={modalInitialNama}
        onSuccess={handleSuccessModalKolab}
      />
    </Layout>
  )
}
