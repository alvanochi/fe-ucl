import { Icon } from '@iconify-icon/react'
import Button from '../../../../../components/Button'
import Card from '../../../../../components/Card'
import Form from '../../../../../components/Form'
import Layout from '../../../../../components/Layout'
import PageHeader from '../../../../../components/PageHeader'
import useMenu from '../../../../../hooks/useMenu'
import useUser from '../../../../../hooks/useUser'
import UploadDokumen from '../../../../../modules/pelaksanaan-penelitian/publikasi-karya/upload-dokumen'
import ModalKolaboratorEksternal from '../../../../../modules/pelaksanaan-penelitian/penelitian/kolaborator-eksternal'
import KolaboratorExternalAutocomplete from '../../../../../modules/pelaksanaan-penelitian/penelitian/kolaborator-autocomplete'
import { useRouter } from 'next/router'
import useCRUD from '../../../../../hooks/useCRUD'
import _ from 'underscore'
import useDosen from '../../../../../repo/dosen'
import useMahasiswa from '../../../../../repo/mahasiswa'
import useKategoriPublikasi, { useOpsiPenelitian } from '../../../../../repo/kategori-publikasi'
import { useKolaboratorExternal } from '../../../../../repo/master-penelitian'
import { useEffect, useState } from 'react'
import date from '../../../../../utils/date'
import { ROLE_ID_DOSEN, ROLE_ID_MAHASISWA } from '../../../../../config/role'
import Accordion from '../../../../../components/Accordion'
import { Loading } from '../../../../../components/Loading'

export default function PublikasiKaryaEditMahasiswa() {
  const router = useRouter()
  const { user } = useUser({ redirectTo: '/login' })
  const { prefix, menu, setActive } = useMenu()

  const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/detailPublikasi`
  const FILE_URL = `${process.env.NEXT_PUBLIC_API_URL}/dokumen-publikasi-karya`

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
    judul_artikel: '',
    penelitian_id: '',
    jenis: '',
    kategori_capain: '',
    nama_jurnal: '',
    tautan_jurnal: '',
    tgl_terbit: '',
    penerbit: '',
    tautan_eksternal: '',
    keterangan: '',
    volume: '',
    nomor: '',
    halaman: '',
    doi: '',
    issn: '',
    e_issn: '',
    isbn: '',
    jumlah_halaman: '',
    nama_dok: '',
    keterangan_dok: '',
    tautan_dok: '',
    penulis_dosen: [],
    penulis_mahasiswa: [],
    penulis_external: [],
    docs: [],
    status: null,
    user_id: '',
    created_by: '',
    is_owner: false,
    is_corresponding: false,
    is_creator: false,
  }

  const { formdata, show, submitHandler } = useCRUD(API_URL, INITIAL_FORM, {
    transformData: data => {
      const allAuthors = [
        ...(data.penulis_dosen || [])
          .filter(item => item.user_id)
          .map(item => ({
            user_id: item.user_id,
            urutan: parseInt(item.urutan, 10) || 1,
            afiliasi: item.afiliasi || '',
            peran: item.peran || 'Penulis',
            correspond: Boolean(item.correspond),
          })),
        ...(data.penulis_mahasiswa || [])
          .filter(item => item.user_id)
          .map(item => ({
            user_id: item.user_id,
            urutan: parseInt(item.urutan, 10) || 1,
            afiliasi: item.afiliasi || '',
            peran: item.peran || 'Penulis',
            correspond: Boolean(item.correspond),
          })),
        ...(data.penulis_external || [])
          .filter(item => item.ext_id)
          .map(item => ({
            ext_id: item.ext_id,
            urutan: parseInt(item.urutan, 10) || 1,
            afiliasi: item.afiliasi || '',
            peran: item.peran || 'Penulis',
            correspond: Boolean(item.correspond),
          })),
      ]

      return _.omit(
        {
          ...data,
          penulis: JSON.stringify(allAuthors),
        },
        [
          'penulis_dosen',
          'penulis_mahasiswa',
          'penulis_external',
          'docs',
          'status',
          'user_id',
          'created_by',
          'is_owner',
          'is_corresponding',
          'is_creator',
          'nama_kategori',
          'tingkatan',
          'point',
        ],
      )
    },
    success: () => router.push(prefix + menu.url),
  })

  const { form, inputHandler, setForm } = formdata

  const { data: kategoriPublikasi } = useKategoriPublikasi([user])
  const { data: listDosen, isLoading: isDosenLoading } = useDosen([user])
  const { data: listMahasiswa, isLoading: isMahasiswaLoading } = useMahasiswa([user])
  const { data: resOpsiPenelitian } = useOpsiPenelitian([user])
  const { data: listKolabExternal, mutate: mutateKolabExternal } = useKolaboratorExternal([user])

  const [showModalKolab, setShowModalKolab] = useState(false)
  const [activeRowKolabIndex, setActiveRowKolabIndex] = useState(null)
  const [modalInitialNama, setModalInitialNama] = useState('')

  const handleOpenModalKolab = (typedText, rowIndex) => {
    setModalInitialNama(typedText || '')
    setActiveRowKolabIndex(rowIndex)
    setShowModalKolab(true)
  }

  const handleSuccessModalKolab = newKolab => {
    mutateKolabExternal()
    if (activeRowKolabIndex !== null) {
      setForm(state => {
        const updated = [...(state.penulis_external || [])]
        updated[activeRowKolabIndex] = {
          ...updated[activeRowKolabIndex],
          ext_id: newKolab.ext_id,
          nama: newKolab.nama,
          afiliasi: newKolab.instansi || updated[activeRowKolabIndex]?.afiliasi || '',
        }
        return { ...state, penulis_external: updated }
      })
    }
    setShowModalKolab(false)
    setActiveRowKolabIndex(null)
  }

  const EDIT_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/editPublikasi`
  const EDIT_OPTION = {
    url: `${EDIT_URL}/${form.publikasi_id}`,
    method: 'PATCH',
  }

  const removeFromUser = (key, index, role) =>
    setForm(state => ({
      ...state,
      [key]: state[key].filter((item, idx) => (role ? item.role == role : true) && idx != index),
    }))

  const isNoneValue = val => {
    const cleaned = String(val || '').replace(/[()]/g, '').trim().toLowerCase()
    return cleaned === 'none' || cleaned === ''
  }

  const kategoriPublikasiOptions = (kategoriPublikasi || [])
    .filter(item => !isNoneValue(item.nama_kategori) && !isNoneValue(item.tingkatan))
    .map(item => ({
      label: `${item.nama_kategori} - ${item.tingkatan}`,
      value: item.id,
    }))

  const opsiPenelitianList = Array.isArray(resOpsiPenelitian?.data)
    ? resOpsiPenelitian.data
    : Array.isArray(resOpsiPenelitian)
    ? resOpsiPenelitian
    : []

  const opsiPenelitianOptions = opsiPenelitianList.map(item => ({
    label: item.judul_kegiatan,
    value: item.penelitian_id,
  }))

  const jenisOptions = [
    { label: 'Jurnal internasional', value: 'Jurnal internasional' },
    { label: 'Jurnal internasional bereputasi', value: 'Jurnal internasional bereputasi' },
    { label: 'Makalah ilmiah', value: 'Makalah ilmiah' },
    { label: 'Tulisan ilmiah', value: 'Tulisan ilmiah' },
    { label: 'Prosiding seminar internasional', value: 'Prosiding seminar internasional' },
    { label: 'Artikel ilmiah', value: 'Artikel ilmiah' },
    { label: 'Buku referensi', value: 'Buku referensi' },
    { label: 'Buku lainnya', value: 'Buku lainnya' },
  ]

  const kategoriCapainOptions = [
    { label: 'Pembicara', value: 'Pembicara' },
    { label: 'Visiting Scientist', value: 'Visiting Scientist' },
    { label: 'Produk Teknologi Tepat Guna', value: 'Produk Teknologi Tepat Guna' },
    { label: 'Jenis Luaran Lainnya', value: 'Jenis Luaran Lainnya' },
    { label: 'Publikasi', value: 'Publikasi' },
    { label: 'HKI', value: 'HKI' },
    { label: 'Buku', value: 'Buku' },
  ]

  const peranOptions = [
    { label: 'Penulis', value: 'Penulis' },
    { label: 'Editor', value: 'Editor' },
    { label: 'Penerjemah', value: 'Penerjemah' },
    { label: 'Penemu/Inventor', value: 'Penemu/Inventor' },
  ]

  const isKelompokBuku = form.jenis === 'Buku referensi' || form.jenis === 'Buku lainnya'

  useEffect(() => {
    if (router.isReady === false || !user) return
    show(router.query.id, {
      transformData: data => {
        const pub = data?.dataPublikasi?.[0] || {}
        const penulisList = Array.isArray(data?.dataPenulis) ? data.dataPenulis : []
        const isCreator =
          pub.is_creator !== undefined
            ? Boolean(pub.is_creator)
            : Boolean(user?.user_id && (pub.created_by === user.user_id || pub.user_id === user.user_id))
        const isCorresponding =
          pub.is_corresponding !== undefined
            ? Boolean(pub.is_corresponding)
            : Boolean(user?.user_id && penulisList.some(item => item.user_id === user.user_id && Boolean(item.correspond)))
        const isOwner =
          pub.is_owner !== undefined ? Boolean(pub.is_owner) : isCreator || isCorresponding

        return {
          ...INITIAL_FORM,
          ...pub,
          status: pub.status,
          user_id: pub.user_id || '',
          created_by: pub.created_by || pub.user_id || '',
          tgl_terbit: pub.tgl_terbit ? date.formatToInput(pub.tgl_terbit) : '',
          penulis_dosen: penulisList.filter(item => item.user_id && item.role == ROLE_ID_DOSEN),
          penulis_mahasiswa: penulisList.filter(item => item.user_id && item.role == ROLE_ID_MAHASISWA),
          penulis_external: penulisList
            .filter(item => item.ext_id || item.jenis_penulis === 'eksternal')
            .map(item => ({
              ...item,
              nama: item.nama_lengkap || item.nama || '',
            })),
          docs: data?.dataDokumen || [],
          is_owner: isOwner,
          is_corresponding: isCorresponding,
          is_creator: isCreator,
        }
      },
    })
  }, [router, user])

  const DELETE_FILE_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/deleteDokumen`
  const { destroy } = useCRUD(DELETE_FILE_URL)

  if ([user, menu, isDosenLoading, isMahasiswaLoading].some(item => item == null))
    return <Loading />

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
  const canEdit =
    isCreator || isCorrespondingAuthor || Boolean(form.is_owner) || user?.role === 'Admin'

  const handleCustomSubmit = event => {
    event.preventDefault()
    if (!form.jenis) {
      toastAlert('error', 'Silakan pilih Jenis Publikasi terlebih dahulu.')
      return
    }
    if (!form.kategori_capain || String(form.kategori_capain).trim() === '') {
      toastAlert('error', 'Kategori Capaian wajib diisi.')
      return
    }
    submitHandler(event, EDIT_OPTION)
  }

  return (
    <Layout>
      <PageHeader title={menu.label} icon={menu.icon} handler={setActive} />

      {!canEdit && (
        <div className="bg-amber-50 border border-amber-300 text-amber-800 px-4 py-3 rounded-xl mt-4 flex items-center gap-3">
          <Icon icon="solar:info-circle-bold-duotone" width={24} height={24} className="text-amber-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-sm">Mode Pratinjau (Hanya Baca):</p>
            <p className="text-xs">Anda tidak memiliki hak akses untuk mengubah data publikasi ini (hanya pembuat publikasi asli, corresponding author, atau Admin).</p>
          </div>
        </div>
      )}

      <Form onSubmit={handleCustomSubmit} type="formdata">
        <Card className="mt-4">
          <Card.Header className="text-center font-bold">Publikasi Karya</Card.Header>
          <Card.Body className="space-y-4">
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Kategori Publikasi <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="kategori_id"
                  value={form.kategori_id}
                  options={kategoriPublikasiOptions}
                  onChange={selected => {
                    setForm(state => ({
                      ...state,
                      kategori_id: selected?.value || '',
                    }))
                  }}
                  placeholder="-- Pilih Kategori Publikasi --"
                  isClearable
                  disabled={!canEdit}
                  required
                />
              </div>
            </Form.Group>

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
                disabled={!canEdit}
                required
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Penelitian Terkait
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
                  disabled={!canEdit}
                />
              </div>
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Jenis <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="jenis"
                  value={form.jenis}
                  options={jenisOptions}
                  onChange={selected => {
                    setForm(state => ({
                      ...state,
                      jenis: selected?.value || '',
                    }))
                  }}
                  placeholder="-- Pilih Jenis Publikasi --"
                  isClearable
                  disabled={!canEdit}
                  required
                />
              </div>
            </Form.Group>

            {!form.jenis ? (
              <div className="py-6 px-4 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-center text-gray-500 mt-4">
                <Icon icon="solar:info-circle-bold-duotone" width={32} height={32} className="mx-auto mb-2 text-primary-500" />
                <p className="font-medium text-gray-700">Pilih Jenis Publikasi Terlebih Dahulu</p>
                <p className="text-xs text-gray-500 mt-1">
                  Field rincian capaian, jurnal/buku, tanggal terbit, dan dokumen akan terbuka setelah Jenis Publikasi dipilih.
                </p>
              </div>
            ) : (
              <>
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Kategori Capaian <span className="text-danger-600">*</span>
                  </Form.Label>
                  <span>:</span>
                  <div className="flex-1">
                    <Form.Combobox
                      name="kategori_capain"
                      value={form.kategori_capain}
                      options={kategoriCapainOptions}
                      onChange={selected => {
                        setForm(state => ({
                          ...state,
                          kategori_capain: selected?.value || '',
                        }))
                      }}
                      placeholder="-- Pilih Kategori Capaian --"
                      isClearable
                      disabled={!canEdit}
                      required
                    />
                  </div>
                </Form.Group>

            {/* Field Dinamis Berdasarkan Kelompok Jenis */}
            {isKelompokBuku ? (
              <>
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Nama Jurnal / Seri Buku
                  </Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="nama_jurnal"
                    value={form.nama_jurnal}
                    onChange={inputHandler}
                    disabled={!canEdit}
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Penerbit <span className="text-danger-600">*</span>
                  </Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="penerbit"
                    value={form.penerbit}
                    onChange={inputHandler}
                    disabled={!canEdit}
                    required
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
                    disabled={!canEdit}
                  />
                </Form.Group>
              </>
            ) : (
              <>
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Nama Jurnal <span className="text-danger-600">*</span>
                  </Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="nama_jurnal"
                    value={form.nama_jurnal}
                    onChange={inputHandler}
                    disabled={!canEdit}
                    required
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
                    disabled={!canEdit}
                  />
                </Form.Group>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  <Form.Group className="space-y-1.5">
                    <Form.Label>Volume</Form.Label>
                    <Form.Input
                      type="text"
                      name="volume"
                      value={form.volume}
                      onChange={inputHandler}
                      disabled={!canEdit}
                    />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>Nomor</Form.Label>
                    <Form.Input
                      type="text"
                      name="nomor"
                      value={form.nomor}
                      onChange={inputHandler}
                      disabled={!canEdit}
                    />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>Halaman</Form.Label>
                    <Form.Input
                      type="text"
                      name="halaman"
                      value={form.halaman}
                      onChange={inputHandler}
                      disabled={!canEdit}
                    />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>DOI</Form.Label>
                    <Form.Input
                      type="text"
                      name="doi"
                      value={form.doi}
                      onChange={inputHandler}
                      disabled={!canEdit}
                    />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>ISSN</Form.Label>
                    <Form.Input
                      type="text"
                      name="issn"
                      value={form.issn}
                      onChange={inputHandler}
                      disabled={!canEdit}
                    />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>E-ISSN</Form.Label>
                    <Form.Input
                      type="text"
                      name="e_issn"
                      value={form.e_issn}
                      onChange={inputHandler}
                      disabled={!canEdit}
                    />
                  </Form.Group>
                </div>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Penerbit</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    name="penerbit"
                    value={form.penerbit}
                    onChange={inputHandler}
                    disabled={!canEdit}
                  />
                </Form.Group>
              </>
            )}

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
              <Form.Label className="min-w-[18rem]">Tautan Eksternal</Form.Label>
              <span>:</span>
              <Form.Input
                type="url"
                className="flex-1"
                name="tautan_eksternal"
                value={form.tautan_eksternal}
                onChange={inputHandler}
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
                disabled={!canEdit}
              />
            </Form.Group>

                {canEdit && (
                  <Form.Group className="flex items-baseline gap-3">
                    <Form.Label className="min-w-[18rem]">Tambah Dokumen Baru</Form.Label>
                    <span>:</span>
                    <div className="flex-1 flex items-center gap-3 flex-wrap">
                      <UploadDokumen form={form} inputHandler={inputHandler} setForm={setForm} />
                      {form?.file && (
                        <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                          Berkas siap: <strong>{form.file?.name || form.nama_dok || 'File'}</strong>
                        </span>
                      )}
                    </div>
                  </Form.Group>
                )}
              </>
            )}
          </Card.Body>
        </Card>

        {/* Tabel Penulis Dosen */}
        <table className="w-full border-collapse rounded-2xl overflow-visible shadow table-auto mt-4" cellPadding={10}>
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
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">Corresponding</th>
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
                    isDisabled={!canEdit}
                    options={
                      listDosen &&
                      listDosen.map(dosen => ({
                        label: dosen.nama_lengkap,
                        value: dosen.user_id,
                      }))
                    }
                    onChange={selected => {
                      setForm(state => {
                        const updated = [...state.penulis_dosen]
                        updated[index] = {
                          ...updated[index],
                          user_id: selected?.value || '',
                        }
                        return { ...state, penulis_dosen: updated }
                      })
                    }}
                    placeholder="-- Cari / Pilih Dosen --"
                    isClearable
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Input
                    type="number"
                    min="1"
                    index={index}
                    name="penulis_dosen.urutan"
                    onChange={inputHandler}
                    value={item.urutan}
                    disabled={!canEdit}
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Input
                    type="text"
                    index={index}
                    name="penulis_dosen.afiliasi"
                    onChange={inputHandler}
                    value={item.afiliasi}
                    disabled={!canEdit}
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`penulis_dosen.${index}.peran`}
                    value={item.peran}
                    options={peranOptions}
                    isDisabled={!canEdit}
                    onChange={selected => {
                      setForm(state => {
                        const updated = [...state.penulis_dosen]
                        updated[index] = {
                          ...updated[index],
                          peran: selected?.value || '',
                        }
                        return { ...state, penulis_dosen: updated }
                      })
                    }}
                    placeholder="-- Pilih Peran --"
                    isClearable
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  <Form.Label>
                    <Form.Checkbox
                      index={index}
                      name="penulis_dosen.correspond"
                      onChange={inputHandler}
                      checked={Boolean(item.correspond)}
                      disabled={!canEdit}
                    />{' '}
                    Ya
                  </Form.Label>
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {canEdit && (index > 0 || user?.role != ROLE_ID_DOSEN) && (
                    <Button.Icon
                      type="button"
                      variant="danger"
                      icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />}
                      onClick={() => removeFromUser('penulis_dosen', index, 'Dosen')}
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
                            urutan:
                              (state.penulis_dosen.length || 0) +
                              (state.penulis_mahasiswa.length || 0) +
                              (state.penulis_external.length || 0) +
                              1,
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

        {/* Tabel Penulis Mahasiswa */}
        <table className="w-full border-collapse rounded-2xl overflow-visible shadow table-auto mt-4" cellPadding={10}>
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
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">Corresponding</th>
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
                    isDisabled={!canEdit}
                    options={
                      listMahasiswa &&
                      listMahasiswa.map(mhs => ({
                        label: mhs.nama_lengkap,
                        value: mhs.user_id,
                      }))
                    }
                    onChange={selected => {
                      setForm(state => {
                        const updated = [...state.penulis_mahasiswa]
                        updated[index] = {
                          ...updated[index],
                          user_id: selected?.value || '',
                        }
                        return { ...state, penulis_mahasiswa: updated }
                      })
                    }}
                    placeholder="-- Cari / Pilih Mahasiswa --"
                    isClearable
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Input
                    type="number"
                    min="1"
                    index={index}
                    name="penulis_mahasiswa.urutan"
                    onChange={inputHandler}
                    value={item.urutan}
                    disabled={!canEdit}
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Input
                    type="text"
                    index={index}
                    name="penulis_mahasiswa.afiliasi"
                    onChange={inputHandler}
                    value={item.afiliasi}
                    disabled={!canEdit}
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`penulis_mahasiswa.${index}.peran`}
                    value={item.peran}
                    options={peranOptions}
                    isDisabled={!canEdit}
                    onChange={selected => {
                      setForm(state => {
                        const updated = [...state.penulis_mahasiswa]
                        updated[index] = {
                          ...updated[index],
                          peran: selected?.value || '',
                        }
                        return { ...state, penulis_mahasiswa: updated }
                      })
                    }}
                    placeholder="-- Pilih Peran --"
                    isClearable
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  <Form.Label>
                    <Form.Checkbox
                      index={index}
                      name="penulis_mahasiswa.correspond"
                      onChange={inputHandler}
                      checked={Boolean(item.correspond)}
                      disabled={!canEdit}
                    />{' '}
                    Ya
                  </Form.Label>
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {canEdit && (index > 0 || user?.role != ROLE_ID_MAHASISWA) && (
                    <Button.Icon
                      type="button"
                      variant="danger"
                      icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />}
                      onClick={() => removeFromUser('penulis_mahasiswa', index, 'Mahasiswa')}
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
                            urutan:
                              (state.penulis_dosen.length || 0) +
                              (state.penulis_mahasiswa.length || 0) +
                              (state.penulis_external.length || 0) +
                              1,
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

        {/* Tabel Penulis Kolaborator External */}
        <table className="w-full border-collapse rounded-2xl overflow-visible shadow table-auto mt-4" cellPadding={10}>
          <thead>
            <tr>
              <th colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                Penulis Kolaborator External
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama Kolaborator</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">Corresponding</th>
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
                      defaultList={listKolabExternal || []}
                      onChange={selected => {
                        setForm(state => {
                          const updated = [...(state.penulis_external || [])]
                          updated[index] = {
                            ...updated[index],
                            ext_id: selected?.value || '',
                            nama: selected?.item?.nama || selected?.label || '',
                            afiliasi: selected?.item?.instansi || updated[index]?.afiliasi || '',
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
                    name={`penulis_external.${index}.urutan`}
                    onChange={e => {
                      const val = e.target.value
                      setForm(state => {
                        const updated = [...(state.penulis_external || [])]
                        updated[index] = { ...updated[index], urutan: val }
                        return { ...state, penulis_external: updated }
                      })
                    }}
                    value={item.urutan}
                    disabled={!canEdit}
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Input
                    type="text"
                    name={`penulis_external.${index}.afiliasi`}
                    onChange={e => {
                      const val = e.target.value
                      setForm(state => {
                        const updated = [...(state.penulis_external || [])]
                        updated[index] = { ...updated[index], afiliasi: val }
                        return { ...state, penulis_external: updated }
                      })
                    }}
                    value={item.afiliasi}
                    disabled={!canEdit}
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`penulis_external.${index}.peran`}
                    value={item.peran}
                    options={peranOptions}
                    isDisabled={!canEdit}
                    onChange={selected => {
                      setForm(state => {
                        const updated = [...(state.penulis_external || [])]
                        updated[index] = { ...updated[index], peran: selected?.value || '' }
                        return { ...state, penulis_external: updated }
                      })
                    }}
                    placeholder="-- Pilih Peran --"
                    isClearable
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  <Form.Label>
                    <Form.Checkbox
                      checked={Boolean(item.correspond)}
                      onChange={e => {
                        const val = e.target.checked
                        setForm(state => {
                          const updated = [...(state.penulis_external || [])]
                          updated[index] = { ...updated[index], correspond: val }
                          return { ...state, penulis_external: updated }
                        })
                      }}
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
                      icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={20} height={20} />}
                      onClick={() =>
                        setForm(state => ({
                          ...state,
                          penulis_external: state.penulis_external.filter((_, idx) => idx !== index),
                        }))
                      }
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
                        penulis_external: [
                          ...(state.penulis_external || []),
                          {
                            ...INITIAL_EXTERNAL,
                            urutan:
                              (state.penulis_dosen.length || 0) +
                              (state.penulis_mahasiswa.length || 0) +
                              ((state.penulis_external || []).length || 0) +
                              1,
                          },
                        ],
                      }))
                    }
                  >
                    Tambah Penulis Eksternal
                  </Button>
                </td>
              </tr>
            </tfoot>
          )}
        </table>

        {/* Daftar Dokumen Terunggah */}
        {form.docs && form.docs.length > 0 && (
          <Accordion className="mt-4">
            <Accordion.Item key={1}>
              <Accordion.Header>Daftar Dokumen Publikasi</Accordion.Header>
              <Accordion.Body>
                <div className="space-y-3">
                  {form.docs.map((doc, idx) => (
                    <div
                      key={`doc-${idx}`}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200"
                    >
                      <div>
                        <p className="font-semibold text-sm text-gray-800">{doc.nama_dok}</p>
                        <p className="text-xs text-gray-500">{doc.keterangan_dok || '-'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {doc.file && (
                          <Button
                            as="a"
                            href={`${FILE_URL}/${doc.file}`}
                            target="_blank"
                            variant="secondary"
                            size="sm"
                            icon={<Icon icon="solar:file-download-bold" width={16} height={16} />}
                          >
                            Unduh
                          </Button>
                        )}
                        {canEdit && form.docs.length > 1 && (
                          <Button.Icon
                            type="button"
                            variant="danger"
                            icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={18} height={18} />}
                            onClick={() => destroy(doc.dokumen_id).then(() => router.reload())}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Accordion.Body>
            </Accordion.Item>
          </Accordion>
        )}

        <div className="flex gap-4 mt-6">
          <Button as="a" href={prefix + menu.url} variant="secondary" className="w-full h-12">
            Batal
          </Button>
          {canEdit && (
            <Button type="submit" variant="primary" className="w-full h-12">
              Perbarui Publikasi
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
