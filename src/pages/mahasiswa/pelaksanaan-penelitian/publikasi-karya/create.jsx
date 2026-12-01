import { Icon } from '@iconify-icon/react'
import Button from '../../../../components/Button'
import Card from '../../../../components/Card'
import Form from '../../../../components/Form'
import Layout from '../../../../components/Layout'
import PageHeader from '../../../../components/PageHeader'
import useMenu from '../../../../hooks/useMenu'
import useUser from '../../../../hooks/useUser'
import UploadDokumen from '../../../../modules/pelaksanaan-penelitian/publikasi-karya/upload-dokumen'
import ModalKolaboratorEksternal from '../../../../modules/pelaksanaan-penelitian/penelitian/kolaborator-eksternal'
import KolaboratorExternalAutocomplete from '../../../../modules/pelaksanaan-penelitian/penelitian/kolaborator-autocomplete'
import { useState, useEffect } from 'react'
import useMahasiswa from '../../../../repo/mahasiswa'
import useDosen from '../../../../repo/dosen'
import useCRUD from '../../../../hooks/useCRUD'
import { useRouter } from 'next/router'
import { ROLE_ID_DOSEN, ROLE_ID_MAHASISWA } from '../../../../config/role'
import _ from 'underscore'
import { Loading } from '../../../../components/Loading'
import useKategoriPublikasi, { useOpsiPenelitian } from '../../../../repo/kategori-publikasi'
import { useKolaboratorExternal } from '../../../../repo/master-penelitian'
import { toastAlert } from '../../../../lib/sweetalert'

export default function PublikasiKaryaCreateMahasiswa() {
  const router = useRouter()
  const { user } = useUser({ redirectTo: '/login' })
  const { prefix, menu, setActive } = useMenu()

  const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/addPublikasi`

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
  }

  const { formdata, submitHandler } = useCRUD(API_URL, INITIAL_FORM, {
    success: () => router.push(prefix + menu.url),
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
        ['penulis_dosen', 'penulis_mahasiswa', 'penulis_external'],
      )
    },
  })

  const { form, inputHandler, setForm } = formdata

  const { data: kategoriPublikasi, isLoading: isLoadingKategoriPublikasi } = useKategoriPublikasi([user])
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
    if (!user) return
    setForm(state => ({
      ...state,
      [`penulis_${String(user?.role).toLowerCase()}`]: [
        { ...INITIAL_ANGGOTA, user_id: user?.user_id, role: user?.role, urutan: 1, correspond: true },
      ],
    }))
  }, [user])

  if ([user, menu, isDosenLoading, isMahasiswaLoading, isLoadingKategoriPublikasi].some(item => item == null))
    return <Loading />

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
    submitHandler(event)
  }

  return (
    <Layout>
      <PageHeader title={menu.label} icon={menu.icon} handler={setActive} />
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
                  required
                />
              </div>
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
                placeholder="Masukkan judul artikel / karya"
                required
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Jenis Publikasi <span className="text-danger-600">*</span>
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
                      required
                    />
                  </div>
                </Form.Group>

                {/* Field Dinamis Berdasarkan Kelompok Jenis */}
                {isKelompokBuku ? (
                  <>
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
                        placeholder="Nama penerbit buku"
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
                        placeholder="Contoh: 978-602-..."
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
                        placeholder="Contoh: IEEE Transactions on Software Engineering"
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
                        placeholder="https://journal.example.com"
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
                          placeholder="Vol. 12"
                        />
                      </Form.Group>
                      <Form.Group className="space-y-1.5">
                        <Form.Label>Nomor</Form.Label>
                        <Form.Input
                          type="text"
                          name="nomor"
                          value={form.nomor}
                          onChange={inputHandler}
                          placeholder="No. 3"
                        />
                      </Form.Group>
                      <Form.Group className="space-y-1.5">
                        <Form.Label>Halaman</Form.Label>
                        <Form.Input
                          type="text"
                          name="halaman"
                          value={form.halaman}
                          onChange={inputHandler}
                          placeholder="101-115"
                        />
                      </Form.Group>
                      <Form.Group className="space-y-1.5">
                        <Form.Label>DOI</Form.Label>
                        <Form.Input
                          type="text"
                          name="doi"
                          value={form.doi}
                          onChange={inputHandler}
                          placeholder="10.1016/..."
                        />
                      </Form.Group>
                      <Form.Group className="space-y-1.5">
                        <Form.Label>ISSN</Form.Label>
                        <Form.Input
                          type="text"
                          name="issn"
                          value={form.issn}
                          onChange={inputHandler}
                          placeholder="1234-5678"
                        />
                      </Form.Group>
                      <Form.Group className="space-y-1.5">
                        <Form.Label>E-ISSN</Form.Label>
                        <Form.Input
                          type="text"
                          name="e_issn"
                          value={form.e_issn}
                          onChange={inputHandler}
                          placeholder="2345-6789"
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
                        placeholder="Nama institusi penerbit"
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
                    placeholder="https://..."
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
                    placeholder="Keterangan tambahan (opsional)"
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">
                    Dokumen Publikasi <span className="text-danger-600">*</span>
                  </Form.Label>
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
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Input
                    type="text"
                    index={index}
                    name="penulis_dosen.afiliasi"
                    onChange={inputHandler}
                    value={item.afiliasi}
                    placeholder="Contoh: Universitas..."
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`penulis_dosen.${index}.peran`}
                    value={item.peran}
                    options={peranOptions}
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
                    />{' '}
                    Ya
                  </Form.Label>
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {(index > 0 || user?.role != ROLE_ID_DOSEN) && (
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
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Input
                    type="text"
                    index={index}
                    name="penulis_mahasiswa.afiliasi"
                    onChange={inputHandler}
                    value={item.afiliasi}
                    placeholder="Contoh: Universitas..."
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`penulis_mahasiswa.${index}.peran`}
                    value={item.peran}
                    options={peranOptions}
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
                    />{' '}
                    Ya
                  </Form.Label>
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {(index > 0 || user?.role != ROLE_ID_MAHASISWA) && (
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
                    placeholder="Instansi / Institusi Asal"
                  />
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  <Form.Combobox
                    name={`penulis_external.${index}.peran`}
                    value={item.peran}
                    options={peranOptions}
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
                    />{' '}
                    Ya
                  </Form.Label>
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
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
                </td>
              </tr>
            ))}
          </tbody>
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
        </table>

        <div className="flex gap-4 mt-6">
          <Button as="a" href={prefix + menu.url} variant="secondary" className="w-full h-12">
            Batal
          </Button>
          <Button type="submit" variant="primary" className="w-full h-12">
            Simpan Publikasi
          </Button>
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
