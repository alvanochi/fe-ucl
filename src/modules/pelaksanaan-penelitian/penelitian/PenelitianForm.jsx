import { Icon } from '@iconify-icon/react'
import Button from '../../../components/Button'
import Card from '../../../components/Card'
import Form from '../../../components/Form'
import Layout from '../../../components/Layout'
import PageHeader from '../../../components/PageHeader'
import useMenu from '../../../hooks/useMenu'
import useUser from '../../../hooks/useUser'
import ModalKolaboratorEksternal from './kolaborator-eksternal'
import KolaboratorExternalAutocomplete from './kolaborator-autocomplete'
import MultiDokumenModalField from '../MultiDokumenModalField'
import { useRouter } from 'next/router'
import { useState, useEffect } from 'react'
import useDosen from '../../../repo/dosen'
import useMahasiswa from '../../../repo/mahasiswa'
import { ROLE_ID_DOSEN, ROLE_ID_DOSEN_EXT, ROLE_ID_MAHASISWA } from '../../../config/role'
import { Loading } from '../../../components/Loading'
import date from '../../../utils/date'
import axios from 'axios'
import { toastAlert, loadingAlert, MySwal } from '../../../lib/sweetalert'
import {
  useKelompokBidang,
  useSkimKegiatan,
  useJenisDokumen,
  useKolaboratorExternal,
} from '../../../repo/master-penelitian'

const INITIAL_ANGGOTA = {
  user_id: '',
  peran: 'anggota',
  status: true,
  role: '',
}

const INITIAL_EXTERNAL = {
  ext_id: '',
  nama: '',
  peran: 'anggota',
  status: true,
  role: 'External',
}

const INITIAL_FORM = {
  penelitian_id: '',
  kategori_id: '7d72e996-05de-4c76-99d1-8aa174e8c2e6',
  judul_kegiatan: '',
  kelompok_bidang: '',
  kelompok_bidang_id: '',
  skim_id: '',
  tahun_pelaksanaan_ke: 1,
  lokasi_kegiatan: '',
  tahun_usulan: '',
  tahun_kegiatan: '',
  tahun_pelaksanaan: '',
  dana_dikti: 0,
  dana_perguruan_tinggi: 0,
  dana_institusi_lain: 0,
  lama_kegiatan: '',
  no_sk_penugasan: '',
  tgl_sk_penugasan: '',
  anggota_penelitian_dosen: [],
  anggota_penelitian_mahasiswa: [],
  anggota_penelitian_external: [],
  dokumen_list: [],
}

const PERAN_OPTIONS = [
  { label: 'Ketua', value: 'ketua' },
  { label: 'Anggota', value: 'anggota' },
]

const toBoolean = val =>
  Boolean(val === true || val === 'Aktif' || val === '1' || val === 1 || val === 'true')

export default function PenelitianForm({ mode = 'create', penelitianId = null }) {
  const isEdit = mode === 'edit'
  const router = useRouter()
  const { user } = useUser({ redirectTo: '/login' })
  const { prefix, menu, setActive } = useMenu()

  const ADD_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/addPenelitian`
  const DETAIL_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/detailPenelitian`
  const EDIT_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/editPenelitian`
  const FILE_URL = `${process.env.NEXT_PUBLIC_API_URL}/dokumen-penelitian`

  const [form, setForm] = useState(INITIAL_FORM)
  const [loadingDetail, setLoadingDetail] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)

  const [showModalKolab, setShowModalKolab] = useState(false)
  const [activeRowKolabIndex, setActiveRowKolabIndex] = useState(null)
  const [modalInitialNama, setModalInitialNama] = useState('')

  const { data: listDosen, isLoading: isDosenLoading } = useDosen([user])
  const { data: listMahasiswa, isLoading: isMahasiswaLoading } = useMahasiswa([user])
  const { data: listKelompokBidang, isLoading: isLoadingKelompokBidang } = useKelompokBidang([
    user,
  ])
  const { data: listSkimKegiatan, isLoading: isLoadingSkimKegiatan } = useSkimKegiatan([user])
  const { data: listJenisDokumen } = useJenisDokumen([user])
  const { data: listKolabExternal, mutate: mutateKolabExternal } = useKolaboratorExternal([user])

  // Mode Create: otomatis tambahkan user login ke anggota sesuai role
  useEffect(() => {
    if (isEdit || !user) return
    const roleLower = String(user.role || '').toLowerCase()
    const targetKey =
      roleLower === 'mahasiswa' ? 'anggota_penelitian_mahasiswa' : 'anggota_penelitian_dosen'

    setForm(state => {
      if (
        state.anggota_penelitian_dosen.length > 0 ||
        state.anggota_penelitian_mahasiswa.length > 0
      ) {
        return state
      }
      return {
        ...state,
        [targetKey]: [
          {
            ...INITIAL_ANGGOTA,
            user_id: user.user_id,
            peran: 'ketua',
            status: true,
            role: user.role,
          },
        ],
      }
    })
  }, [isEdit, user])

  // Mode Edit: muat detail penelitian
  useEffect(() => {
    if (!isEdit || !penelitianId || !user) return

    let active = true
    async function fetchDetail() {
      setLoadingDetail(true)
      try {
        loadingAlert()
        const res = await axios.get(`${DETAIL_URL}/${penelitianId}`)
        MySwal.close()

        const payload = res.data?.data || res.data || {}
        const dataPen = Array.isArray(payload.dataPenelitian)
          ? payload.dataPenelitian[0] || {}
          : payload.dataPenelitian || {}
        const allAnggota = Array.isArray(payload.anggotaPenelitian)
          ? payload.anggotaPenelitian
          : []
        const allDokumen = Array.isArray(payload.dataDokumen) ? payload.dataDokumen : []

        const isCreator =
          dataPen.is_creator !== undefined
            ? Boolean(dataPen.is_creator)
            : Boolean(user?.user_id && dataPen.user_id === user.user_id)
        const isKetua =
          dataPen.is_ketua !== undefined
            ? Boolean(dataPen.is_ketua)
            : Boolean(
                user?.user_id &&
                  allAnggota.some(
                    a =>
                      a.user_id === user.user_id &&
                      String(a.peran || '').trim().toLowerCase() === 'ketua',
                  ),
              )
        const canManage =
          Boolean(dataPen.is_owner ?? (isCreator || isKetua)) || user?.role === 'Admin'

        if (!canManage) {
          toastAlert(
            'error',
            'Hanya Pembuat atau Ketua Penelitian yang dapat mengedit data penelitian ini.',
          )
          router.replace(`${prefix + menu.url}/penelitian/detail/${penelitianId}`)
          return
        }

        const dosenList = allAnggota
          .filter(
            item =>
              !item.ext_id &&
              (item.role === ROLE_ID_DOSEN ||
                item.role === ROLE_ID_DOSEN_EXT ||
                String(item.role || '').toLowerCase() === 'pegawai'),
          )
          .map(item => ({
            ...item,
            role: 'Dosen',
            status: toBoolean(item.status),
          }))

        const mahasiswaList = allAnggota
          .filter(item => !item.ext_id && item.role === ROLE_ID_MAHASISWA)
          .map(item => ({
            ...item,
            role: 'Mahasiswa',
            status: toBoolean(item.status),
          }))

        const externalList = allAnggota
          .filter(
            item =>
              (item.ext_id != null && String(item.ext_id).trim() !== '') ||
              (!item.user_id && (item.nama || item.nama_external || item.nama_lengkap)),
          )
          .map(item => ({
            ext_id: item.ext_id || '',
            nama: item.nama || item.nama_external || item.nama_lengkap || '',
            peran: item.peran || 'anggota',
            status: toBoolean(item.status),
            role: 'External',
          }))

        if (!active) return

        setForm({
          ...INITIAL_FORM,
          ...dataPen,
          kategori_id: dataPen.kategori_id || '7d72e996-05de-4c76-99d1-8aa174e8c2e6',
          kelompok_bidang_id: dataPen.kelompok_bidang_id || '',
          skim_id: dataPen.skim_id || '',
          tahun_pelaksanaan_ke: dataPen.tahun_pelaksanaan_ke || 1,
          dana_dikti: dataPen.dana_dikti ?? 0,
          dana_perguruan_tinggi: dataPen.dana_perguruan_tinggi ?? 0,
          dana_institusi_lain:
            dataPen.dana_institusi_lain ?? dataPen.dana_institusi_lainnya ?? 0,
          tgl_sk_penugasan: dataPen.tgl_sk_penugasan
            ? date.formatToInput(dataPen.tgl_sk_penugasan)
            : '',
          anggota_penelitian_dosen: dosenList,
          anggota_penelitian_mahasiswa: mahasiswaList,
          anggota_penelitian_external: externalList,
          dokumen_list: allDokumen.map(d => ({
            dokumen_id: d.dokumen_id || '',
            nama_dok: d.nama_dok || '',
            jenis_dokumen_id: d.jenis_dokumen_id || '',
            nama_jenis_dokumen: d.nama_jenis_dokumen || '',
            keterangan: d.keterangan || '',
            keterangan_dok: d.keterangan || '',
            tautan_dok: d.tautan_dok || '',
            existing_file: d.file || '',
            file: null,
          })),
        })
      } catch (err) {
        MySwal.close()
        toastAlert('error', err.response?.data?.message || err.message || 'Gagal memuat data.')
      } finally {
        if (active) setLoadingDetail(false)
      }
    }

    fetchDetail()
    return () => {
      active = false
    }
  }, [isEdit, penelitianId, user])

  const inputHandler = e => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const updateMemberField = (groupKey, index, field, value) => {
    setForm(state => {
      const updated = [...(state[groupKey] || [])]
      updated[index] = { ...updated[index], [field]: value }
      return { ...state, [groupKey]: updated }
    })
  }

  const removeMemberRow = (groupKey, index) => {
    setForm(state => ({
      ...state,
      [groupKey]: (state[groupKey] || []).filter((_, idx) => idx !== index),
    }))
  }

  const handleOpenModalKolab = (searchQuery = '', rowIndex = null) => {
    setModalInitialNama(searchQuery || '')
    setActiveRowKolabIndex(rowIndex)
    setShowModalKolab(true)
  }

  const handleKolabCreated = kolabData => {
    if (mutateKolabExternal) mutateKolabExternal()
    setForm(state => {
      const current = [...(state.anggota_penelitian_external || [])]
      if (activeRowKolabIndex !== null && current[activeRowKolabIndex]) {
        current[activeRowKolabIndex] = {
          ...current[activeRowKolabIndex],
          ext_id: kolabData.ext_id || '',
          nama: kolabData.nama || '',
        }
      } else {
        const emptyIdx = current.findIndex(item => !item.ext_id)
        if (emptyIdx !== -1) {
          current[emptyIdx] = {
            ...current[emptyIdx],
            ext_id: kolabData.ext_id || '',
            nama: kolabData.nama || '',
          }
        } else {
          current.push({
            ...INITIAL_EXTERNAL,
            ext_id: kolabData.ext_id || '',
            nama: kolabData.nama || '',
          })
        }
      }
      return { ...state, anggota_penelitian_external: current }
    })
    setShowModalKolab(false)
    setActiveRowKolabIndex(null)
  }

  const handleSubmit = async e => {
    e.preventDefault()

    if (!form.kelompok_bidang_id) {
      toastAlert('error', 'Kelompok Bidang wajib dipilih!')
      return
    }
    if (!form.skim_id) {
      toastAlert('error', 'Jenis Skim wajib dipilih!')
      return
    }
    if (!form.tahun_usulan || !form.tahun_kegiatan || !form.tahun_pelaksanaan) {
      toastAlert('error', 'Tahun Usulan, Tahun Kegiatan, dan Tahun Pelaksanaan wajib dipilih!')
      return
    }

    const docs = form.dokumen_list || []
    if (docs.length === 0) {
      toastAlert('error', 'Minimal harus menambahkan 1 dokumen penelitian (klik Tambah Dokumen)!')
      return
    }

    const validDosen = (form.anggota_penelitian_dosen || []).filter(
      item => item.user_id && String(item.user_id).trim() !== '',
    )
    const validMahasiswa = (form.anggota_penelitian_mahasiswa || []).filter(
      item => item.user_id && String(item.user_id).trim() !== '',
    )
    const validExternal = (form.anggota_penelitian_external || []).filter(
      item => item.ext_id && String(item.ext_id).trim() !== '',
    )

    if (validDosen.length + validMahasiswa.length + validExternal.length === 0) {
      toastAlert(
        'error',
        'Anggota penelitian wajib ditambahkan minimal 1 orang (Dosen, Mahasiswa, atau Kolaborator External)!',
      )
      return
    }

    const daftarAnggotaDipilih = [
      ...validDosen.map(item => ({
        user_id: String(item.user_id),
        peran: String(item.peran || 'anggota'),
        status: toBoolean(item.status),
      })),
      ...validMahasiswa.map(item => ({
        user_id: String(item.user_id),
        peran: String(item.peran || 'anggota'),
        status: toBoolean(item.status),
      })),
      ...validExternal.map(item => ({
        ext_id: String(item.ext_id),
        nama: String(item.nama || ''),
        peran: String(item.peran || 'anggota'),
        status: toBoolean(item.status),
        role: 'External',
      })),
    ]

    const formData = new FormData()
    formData.append('kategori_id', form.kategori_id || '7d72e996-05de-4c76-99d1-8aa174e8c2e6')
    formData.append('judul_kegiatan', form.judul_kegiatan || '')
    formData.append('kelompok_bidang_id', form.kelompok_bidang_id)
    if (form.kelompok_bidang) {
      formData.append('kelompok_bidang', form.kelompok_bidang)
    }
    formData.append('skim_id', form.skim_id)
    formData.append('tahun_pelaksanaan_ke', Number(form.tahun_pelaksanaan_ke) || 1)
    formData.append('lokasi_kegiatan', form.lokasi_kegiatan || '')
    formData.append('tahun_usulan', form.tahun_usulan || '')
    formData.append('tahun_kegiatan', form.tahun_kegiatan || '')
    formData.append('tahun_pelaksanaan', form.tahun_pelaksanaan || '')
    formData.append('dana_dikti', form.dana_dikti || 0)
    formData.append('dana_perguruan_tinggi', form.dana_perguruan_tinggi || 0)
    formData.append('dana_institusi_lain', form.dana_institusi_lain || 0)
    formData.append('lama_kegiatan', form.lama_kegiatan || '')
    formData.append('no_sk_penugasan', form.no_sk_penugasan || '')
    formData.append('tgl_sk_penugasan', form.tgl_sk_penugasan || '')
    formData.append('anggota_penelitian', JSON.stringify(daftarAnggotaDipilih))

    const dokumenPayload = docs.map((d, idx) => {
      const fileKey = d.file ? `dokumen_file_${idx}` : null
      if (d.file) {
        formData.append(fileKey, d.file)
      }
      return {
        dokumen_id: d.dokumen_id || undefined,
        nama_dok: String(d.nama_dok || '').trim() || (d.file ? d.file.name : ''),
        jenis_dokumen_id: d.jenis_dokumen_id || null,
        keterangan: d.keterangan ?? d.keterangan_dok ?? '-',
        tautan_dok: d.tautan_dok || '',
        fileKey,
      }
    })
    formData.append('dokumen', JSON.stringify(dokumenPayload))

    setSubmitting(true)
    try {
      loadingAlert('Harap Tunggu', 'Memproses penyimpanan data penelitian...')
      const response = isEdit
        ? await axios.put(`${EDIT_URL}/${form.penelitian_id}`, formData)
        : await axios.post(ADD_URL, formData)
      MySwal.close()
      toastAlert('success', response.data?.message || 'Data penelitian berhasil disimpan!', 2000)
      router.push(prefix + menu.url)
    } catch (error) {
      MySwal.close()
      const errorMsg = error.response?.data?.message || error.message || 'Internal Server Error!'
      toastAlert('error', errorMsg)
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

  const kelompokBidangOptions = (listKelompokBidang || []).map(item => ({
    label: item.nama,
    value: item.id,
  }))

  const skimKegiatanOptions = (listSkimKegiatan || []).map(item => ({
    label: item.nama,
    value: item.id,
  }))

  const kolabItems = Array.isArray(listKolabExternal)
    ? listKolabExternal
    : Array.isArray(listKolabExternal?.data)
    ? listKolabExternal.data
    : []

  const tahunOptions = Array.from({ length: 8 }, (_, i) => new Date().getFullYear() - i).map(
    item => ({
      label: String(item),
      value: String(item),
    }),
  )

  return (
    <Layout>
      <PageHeader title={menu.label} icon={menu.icon} handler={setActive} />
      <Form onSubmit={handleSubmit} type="formdata">
        <Card className="mt-4">
          <Card.Header className="text-center font-bold">Penelitian</Card.Header>
          <Card.Body className="space-y-4">
            <Form.Input type="hidden" name="kategori_id" value={form.kategori_id} />

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Judul Kegiatan <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                name="judul_kegiatan"
                onChange={inputHandler}
                value={form.judul_kegiatan}
                required
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Kelompok Bidang <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="kelompok_bidang_id"
                  value={form.kelompok_bidang_id}
                  options={kelompokBidangOptions}
                  onChange={selected => {
                    setForm(state => ({
                      ...state,
                      kelompok_bidang_id: selected?.value || '',
                      kelompok_bidang: selected?.label || '',
                    }))
                  }}
                  placeholder={
                    isLoadingKelompokBidang
                      ? 'Memuat kelompok bidang...'
                      : '-- Pilih Kelompok Bidang --'
                  }
                  isClearable
                  required
                />
              </div>
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Jenis Skim <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="skim_id"
                  value={form.skim_id}
                  options={skimKegiatanOptions}
                  onChange={selected => {
                    setForm(state => ({
                      ...state,
                      skim_id: selected?.value || '',
                    }))
                  }}
                  placeholder={
                    isLoadingSkimKegiatan ? 'Memuat jenis skim...' : '-- Pilih Jenis Skim --'
                  }
                  isClearable
                  required
                />
              </div>
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Tahun Pelaksanaan Ke <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="number"
                min="1"
                className="flex-1"
                name="tahun_pelaksanaan_ke"
                onChange={inputHandler}
                value={form.tahun_pelaksanaan_ke}
                required
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Lokasi Kegiatan <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                name="lokasi_kegiatan"
                onChange={inputHandler}
                value={form.lokasi_kegiatan}
                required
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Tahun Usulan <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="tahun_usulan"
                  value={String(form.tahun_usulan || '')}
                  options={tahunOptions}
                  onChange={selected => {
                    setForm(state => ({
                      ...state,
                      tahun_usulan: selected?.value || '',
                    }))
                  }}
                  placeholder="-- Pilih Tahun Usulan --"
                  isClearable
                  required
                />
              </div>
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Tahun Kegiatan <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="tahun_kegiatan"
                  value={String(form.tahun_kegiatan || '')}
                  options={tahunOptions}
                  onChange={selected => {
                    setForm(state => ({
                      ...state,
                      tahun_kegiatan: selected?.value || '',
                    }))
                  }}
                  placeholder="-- Pilih Tahun Kegiatan --"
                  isClearable
                  required
                />
              </div>
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Tahun Pelaksanaan <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="tahun_pelaksanaan"
                  value={String(form.tahun_pelaksanaan || '')}
                  options={tahunOptions}
                  onChange={selected => {
                    setForm(state => ({
                      ...state,
                      tahun_pelaksanaan: selected?.value || '',
                    }))
                  }}
                  placeholder="-- Pilih Tahun Pelaksanaan --"
                  isClearable
                  required
                />
              </div>
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Dana Dikti</Form.Label>
              <span>:</span>
              <Form.Input
                type="number"
                min="0"
                className="flex-1"
                name="dana_dikti"
                onChange={inputHandler}
                value={form.dana_dikti}
                placeholder="0"
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Dana Perguruan Tinggi</Form.Label>
              <span>:</span>
              <Form.Input
                type="number"
                min="0"
                className="flex-1"
                name="dana_perguruan_tinggi"
                onChange={inputHandler}
                value={form.dana_perguruan_tinggi}
                placeholder="0"
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Dana Institusi Lain</Form.Label>
              <span>:</span>
              <Form.Input
                type="number"
                min="0"
                className="flex-1"
                name="dana_institusi_lain"
                onChange={inputHandler}
                value={form.dana_institusi_lain}
                placeholder="0"
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Lama Kegiatan (Tahun) <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                name="lama_kegiatan"
                onChange={inputHandler}
                value={form.lama_kegiatan}
                required
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Nomor SK Penugasan <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                name="no_sk_penugasan"
                onChange={inputHandler}
                value={form.no_sk_penugasan}
                required
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Tanggal SK Penugasan <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="date"
                className="flex-1"
                name="tgl_sk_penugasan"
                onChange={inputHandler}
                value={form.tgl_sk_penugasan}
                required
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
            />
          </Card.Body>
        </Card>

        {/* Tabel Anggota Dosen */}
        <table
          className="w-full border-collapse rounded-2xl overflow-visible shadow table-auto mt-4"
          cellPadding={10}
        >
          <thead>
            <tr>
              <th colSpan={4} className="text-sm border-2 border-white bg-gray-50">
                Anggota Dosen
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-64">
                Nama Peran
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-28">Status</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-16"></th>
            </tr>
          </thead>
          <tbody>
            {(form.anggota_penelitian_dosen || []).map((item, index) => (
              <tr key={`anggota-dosen-${index}`}>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`anggota_penelitian_dosen.${index}.user_id`}
                    value={item.user_id}
                    options={
                      listDosen &&
                      listDosen.map(dosen => ({
                        label: dosen.nama_lengkap,
                        value: dosen.user_id,
                      }))
                    }
                    onChange={selected =>
                      updateMemberField(
                        'anggota_penelitian_dosen',
                        index,
                        'user_id',
                        selected?.value || '',
                      )
                    }
                    placeholder="-- Cari / Pilih Dosen --"
                    isClearable
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`anggota_penelitian_dosen.${index}.peran`}
                    value={item.peran}
                    options={PERAN_OPTIONS}
                    onChange={selected =>
                      updateMemberField(
                        'anggota_penelitian_dosen',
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
                  <Form.Label>
                    <Form.Checkbox
                      checked={Boolean(item.status)}
                      onChange={e =>
                        updateMemberField(
                          'anggota_penelitian_dosen',
                          index,
                          'status',
                          e.target.checked,
                        )
                      }
                    />{' '}
                    Aktif
                  </Form.Label>
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {(index > 0 || user?.role !== ROLE_ID_DOSEN) && (
                    <Button.Icon
                      type="button"
                      variant="danger"
                      icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />}
                      onClick={() => removeMemberRow('anggota_penelitian_dosen', index)}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} className="text-sm border-2 border-white bg-gray-50">
                <Button
                  type="button"
                  variant="primary"
                  className="mx-auto"
                  onClick={() =>
                    setForm(state => ({
                      ...state,
                      anggota_penelitian_dosen: [
                        ...state.anggota_penelitian_dosen,
                        { ...INITIAL_ANGGOTA, role: 'Dosen' },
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

        {/* Tabel Anggota Mahasiswa */}
        <table
          className="w-full border-collapse rounded-2xl overflow-visible shadow table-auto mt-4"
          cellPadding={10}
        >
          <thead>
            <tr>
              <th colSpan={4} className="text-sm border-2 border-white bg-gray-50">
                Anggota Mahasiswa
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-64">
                Nama Peran
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-28">Status</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-16"></th>
            </tr>
          </thead>
          <tbody>
            {(form.anggota_penelitian_mahasiswa || []).map((item, index) => (
              <tr key={`anggota-mahasiswa-${index}`}>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`anggota_penelitian_mahasiswa.${index}.user_id`}
                    value={item.user_id}
                    options={
                      listMahasiswa &&
                      listMahasiswa.map(mhs => ({
                        label: mhs.nama_lengkap,
                        value: mhs.user_id,
                      }))
                    }
                    onChange={selected =>
                      updateMemberField(
                        'anggota_penelitian_mahasiswa',
                        index,
                        'user_id',
                        selected?.value || '',
                      )
                    }
                    placeholder="-- Cari / Pilih Mahasiswa --"
                    isClearable
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`anggota_penelitian_mahasiswa.${index}.peran`}
                    value={item.peran}
                    options={PERAN_OPTIONS}
                    onChange={selected =>
                      updateMemberField(
                        'anggota_penelitian_mahasiswa',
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
                  <Form.Label>
                    <Form.Checkbox
                      checked={Boolean(item.status)}
                      onChange={e =>
                        updateMemberField(
                          'anggota_penelitian_mahasiswa',
                          index,
                          'status',
                          e.target.checked,
                        )
                      }
                    />{' '}
                    Aktif
                  </Form.Label>
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {(index > 0 || user?.role !== ROLE_ID_MAHASISWA) && (
                    <Button.Icon
                      type="button"
                      variant="danger"
                      icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />}
                      onClick={() => removeMemberRow('anggota_penelitian_mahasiswa', index)}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} className="text-sm border-2 border-white bg-gray-50">
                <Button
                  type="button"
                  variant="primary"
                  className="mx-auto"
                  onClick={() =>
                    setForm(state => ({
                      ...state,
                      anggota_penelitian_mahasiswa: [
                        ...state.anggota_penelitian_mahasiswa,
                        { ...INITIAL_ANGGOTA, role: 'Mahasiswa' },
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

        {/* Tabel Kolaborator External (Disamakan dengan Publikasi Karya) */}
        <table
          className="w-full border-collapse rounded-2xl overflow-visible shadow table-auto mt-4"
          cellPadding={10}
        >
          <thead>
            <tr>
              <th colSpan={4} className="text-sm border-2 border-white bg-gray-50">
                Kolaborator External
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">
                Nama Kolaborator
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-64">
                Nama Peran
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-28">Status</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-16"></th>
            </tr>
          </thead>
          <tbody>
            {(form.anggota_penelitian_external || []).map((item, index) => (
              <tr key={`anggota-external-${index}`}>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <KolaboratorExternalAutocomplete
                    value={item.ext_id}
                    defaultList={kolabItems}
                    onChange={selected => {
                      setForm(state => {
                        const updated = [...(state.anggota_penelitian_external || [])]
                        updated[index] = {
                          ...updated[index],
                          ext_id: selected?.value || '',
                          nama: selected?.item?.nama || selected?.label || '',
                        }
                        return { ...state, anggota_penelitian_external: updated }
                      })
                    }}
                    onAddNew={typedText => handleOpenModalKolab(typedText, index)}
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`anggota_penelitian_external.${index}.peran`}
                    value={item.peran || ''}
                    options={PERAN_OPTIONS}
                    onChange={selected =>
                      updateMemberField(
                        'anggota_penelitian_external',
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
                  <Form.Label>
                    <Form.Checkbox
                      checked={Boolean(item.status)}
                      onChange={e =>
                        updateMemberField(
                          'anggota_penelitian_external',
                          index,
                          'status',
                          e.target.checked,
                        )
                      }
                    />{' '}
                    Aktif
                  </Form.Label>
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  <Button.Icon
                    type="button"
                    variant="danger"
                    icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />}
                    onClick={() => removeMemberRow('anggota_penelitian_external', index)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} className="text-sm border-2 border-white bg-gray-50">
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() =>
                      setForm(state => ({
                        ...state,
                        anggota_penelitian_external: [
                          ...(state.anggota_penelitian_external || []),
                          { ...INITIAL_EXTERNAL },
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
