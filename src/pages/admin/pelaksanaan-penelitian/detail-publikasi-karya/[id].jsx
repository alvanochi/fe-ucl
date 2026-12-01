import { Icon } from '@iconify-icon/react'
import Button from '../../../../components/Button'
import Card from '../../../../components/Card'
import Form from '../../../../components/Form'
import Layout from '../../../../components/Layout'
import PageHeader from '../../../../components/PageHeader'
import useMenu from '../../../../hooks/useMenu'
import useUser from '../../../../hooks/useUser'
import { useRouter } from 'next/router'
import useCRUD from '../../../../hooks/useCRUD'
import _ from 'underscore'
import useDosen from '../../../../repo/dosen'
import useMahasiswa from '../../../../repo/mahasiswa'
import { useEffect } from 'react'
import date from '../../../../utils/date'
import { ROLE_ID_DOSEN, ROLE_ID_MAHASISWA } from '../../../../config/role'
import Accordion from '../../../../components/Accordion'
import { Loading } from '../../../../components/Loading'
import axios from 'axios'
import { MySwal, loadingAlert, toastAlert } from '../../../../lib/sweetalert'

export default function PublikasiKaryaDetailAdmin() {
  const router = useRouter()
  const { user } = useUser({ redirectTo: '/login' })
  const { prefix, menu, setActive } = useMenu()

  const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/detailPublikasi`
  const FILE_URL = `${process.env.NEXT_PUBLIC_API_URL}/dokumen-publikasi-karya`

  const INITIAL_FORM = {
    publikasi_id: '',
    status: 0,
    judul_artikel: '',
    nama_kategori: '',
    tingkatan: '',
    point: '',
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
    penulis_dosen: [],
    penulis_mahasiswa: [],
    penulis_external: [],
    docs: [],
  }

  const { formdata, show } = useCRUD(API_URL, INITIAL_FORM)
  const { form, setForm } = formdata

  const { data: listDosen, isLoading: isDosenLoading } = useDosen([user])
  const { data: listMahasiswa, isLoading: isMahasiswaLoading } = useMahasiswa([user])

  const fetchDetail = () => {
    if (router.isReady === false || !user) return
    show(router.query.id, {
      transformData: data => {
        const pub = data.dataPublikasi[0] || {}
        return {
          ...INITIAL_FORM,
          ...pub,
          tgl_terbit: pub.tgl_terbit ? date.formatToInput(pub.tgl_terbit) : '',
          penulis_dosen: (data.dataPenulis || []).filter(item => item.user_id && item.role == ROLE_ID_DOSEN),
          penulis_mahasiswa: (data.dataPenulis || []).filter(item => item.user_id && item.role == ROLE_ID_MAHASISWA),
          penulis_external: (data.dataPenulis || []).filter(item => item.ext_id || item.jenis_penulis === 'eksternal'),
          docs: data.dataDokumen || [],
        }
      },
    })
  }

  useEffect(() => {
    fetchDetail()
  }, [router, user])

  const approveData = async id => {
    const UPDATE_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/approveStatus/${id}`
    try {
      loadingAlert()
      const response = await axios({
        url: UPDATE_URL,
        method: 'PATCH',
      })
      MySwal.close()
      toastAlert('success', response.data.message || 'Publikasi karya berhasil disetujui')
      fetchDetail()
    } catch (error) {
      if (error.name === 'AxiosError') {
        const message = error.response?.data?.message || error.message
        toastAlert('error', message)
        return
      }
      toastAlert('error', error.message)
    }
  }

  const rejectData = async id => {
    const UPDATE_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/rejectStatus/${id}`
    try {
      loadingAlert()
      const response = await axios({
        url: UPDATE_URL,
        method: 'PATCH',
      })
      MySwal.close()
      toastAlert('info', response.data.message || 'Publikasi karya ditolak')
      fetchDetail()
    } catch (error) {
      if (error.name === 'AxiosError') {
        const message = error.response?.data?.message || error.message
        toastAlert('error', message)
        return
      }
      toastAlert('error', error.message)
    }
  }

  if ([user, menu, isDosenLoading, isMahasiswaLoading].some(item => item == null))
    return <Loading />

  const isKelompokBuku = form.jenis === 'Buku referensi' || form.jenis === 'Buku lainnya'

  return (
    <Layout>
      <PageHeader title={menu.label} icon={menu.icon} handler={setActive} />

      <div className="flex justify-between items-center mt-4">
        <div className="flex items-center gap-2">
          {form.status == 0 && (
            <span className="text-xs bg-yellow-100 text-yellow-800 font-bold px-3 py-1.5 rounded-full border border-yellow-300">
              Status: Menunggu Persetujuan
            </span>
          )}
          {form.status == 1 && (
            <span className="text-xs bg-green-100 text-green-800 font-bold px-3 py-1.5 rounded-full border border-green-300">
              Status: Disetujui (Approved)
            </span>
          )}
          {form.status == 2 && (
            <span className="text-xs bg-red-100 text-red-800 font-bold px-3 py-1.5 rounded-full border border-red-300">
              Status: Ditolak (Rejected)
            </span>
          )}
        </div>

        {form.status === 0 && (
          <div className="flex gap-2">
            <Button
              variant="success"
              icon={<Icon icon="oi:check" width={16} height={16} />}
              onClick={() => approveData(form.publikasi_id)}
              pill
            >
              Setujui (Approve)
            </Button>
            <Button
              variant="danger"
              icon={<Icon icon="oi:x" width={16} height={16} />}
              onClick={() => rejectData(form.publikasi_id)}
              pill
            >
              Tolak (Reject)
            </Button>
          </div>
        )}
      </div>

      <Form className="mt-4">
        <Card>
          <Card.Header className="text-center font-semibold text-lg">Detail Publikasi Karya (Admin Verifikasi)</Card.Header>
          <Card.Body className="space-y-4">
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Kategori Publikasi</Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                value={`${form.nama_kategori || '-'} ${form.tingkatan ? `(${form.tingkatan})` : ''} - Point: ${form.point || 0}`}
                disabled
              />
            </Form.Group>

            {form.judul_penelitian && (
              <Form.Group className="flex items-baseline gap-3">
                <Form.Label className="min-w-[18rem]">Penelitian Terkait</Form.Label>
                <span>:</span>
                <Form.Input
                  type="text"
                  className="flex-1"
                  value={form.judul_penelitian}
                  disabled
                />
              </Form.Group>
            )}

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Judul Artikel</Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                name="judul_artikel"
                value={form.judul_artikel || ''}
                disabled
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Jenis Publikasi</Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                value={form.jenis || ''}
                disabled
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Kategori Capaian</Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                value={form.kategori_capain || '-'}
                disabled
              />
            </Form.Group>

            {isKelompokBuku ? (
              <>
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Penerbit</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    value={form.penerbit || '-'}
                    disabled
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">ISBN</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    value={form.isbn || '-'}
                    disabled
                  />
                </Form.Group>
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Jumlah Halaman</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    value={form.jumlah_halaman ? `${form.jumlah_halaman} Halaman` : '-'}
                    disabled
                  />
                </Form.Group>
              </>
            ) : (
              <>
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Nama Jurnal</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    value={form.nama_jurnal || '-'}
                    disabled
                  />
                </Form.Group>

                {form.tautan_jurnal && (
                  <Form.Group className="flex items-baseline gap-3">
                    <Form.Label className="min-w-[18rem]">Tautan Jurnal</Form.Label>
                    <span>:</span>
                    <a
                      href={form.tautan_jurnal}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 text-primary-600 underline truncate hover:text-primary-800"
                    >
                      {form.tautan_jurnal}
                    </a>
                  </Form.Group>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  <Form.Group className="space-y-1.5">
                    <Form.Label>Volume</Form.Label>
                    <Form.Input type="text" value={form.volume || '-'} disabled />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>Nomor</Form.Label>
                    <Form.Input type="text" value={form.nomor || '-'} disabled />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>Halaman</Form.Label>
                    <Form.Input type="text" value={form.halaman || '-'} disabled />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>DOI</Form.Label>
                    <Form.Input type="text" value={form.doi || '-'} disabled />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>ISSN</Form.Label>
                    <Form.Input type="text" value={form.issn || '-'} disabled />
                  </Form.Group>
                  <Form.Group className="space-y-1.5">
                    <Form.Label>E-ISSN</Form.Label>
                    <Form.Input type="text" value={form.e_issn || '-'} disabled />
                  </Form.Group>
                </div>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Penerbit</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    value={form.penerbit || '-'}
                    disabled
                  />
                </Form.Group>
              </>
            )}

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Tanggal Terbit</Form.Label>
              <span>:</span>
              <Form.Input
                type="date"
                className="flex-1"
                value={form.tgl_terbit || ''}
                disabled
              />
            </Form.Group>

            {form.tautan_eksternal && (
              <Form.Group className="flex items-baseline gap-3">
                <Form.Label className="min-w-[18rem]">Tautan Eksternal</Form.Label>
                <span>:</span>
                <a
                  href={form.tautan_eksternal}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 text-primary-600 underline truncate hover:text-primary-800"
                >
                  {form.tautan_eksternal}
                </a>
              </Form.Group>
            )}

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Keterangan</Form.Label>
              <span>:</span>
              <Form.Textarea
                className="flex-1"
                rows="4"
                value={form.keterangan || '-'}
                disabled
              />
            </Form.Group>

            {/* Dokumen */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Dokumen Terlampir</Form.Label>
              <span>:</span>
              <div className="flex-1 block">
                <div className="space-y-3 mt-2">
                  {form.docs.map((doc, index) => (
                    <Accordion key={`doc-${index}`} title={`${doc.nama_dok || `Dokumen ${index + 1}`}`} show={true}>
                      <div className="space-y-3 p-2">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-semibold">{doc.nama_dok}</p>
                          {doc.file && (
                            <Button
                              as="a"
                              href={`${FILE_URL}/${doc.file}`}
                              target="_blank"
                              variant="secondary"
                              size="sm"
                              icon={<Icon icon="solar:file-download-bold" width={16} height={16} />}
                            >
                              Unduh Dokumen
                            </Button>
                          )}
                        </div>
                        {doc.keterangan_dok && (
                          <p className="text-xs text-gray-600">{doc.keterangan_dok}</p>
                        )}
                        {doc.tautan_dok && (
                          <p className="text-xs">
                            Tautan:{' '}
                            <a href={doc.tautan_dok} target="_blank" rel="noreferrer" className="text-primary-600 underline">
                              {doc.tautan_dok}
                            </a>
                          </p>
                        )}
                        {doc.file && (
                          <embed src={`${FILE_URL}/${doc.file}`} className="w-full h-[300px] rounded-lg border border-gray-200 mt-2" />
                        )}
                      </div>
                    </Accordion>
                  ))}
                  {form.docs.length === 0 && (
                    <span className="text-sm text-gray-500 italic">Tidak ada dokumen terlampir</span>
                  )}
                </div>
              </div>
            </Form.Group>
          </Card.Body>
        </Card>

        {/* Tabel Penulis Dosen */}
        <table className="w-full border-collapse rounded-2xl overflow-hidden shadow table-auto mt-4" cellPadding={10}>
          <thead>
            <tr>
              <th colSpan={5} className="text-sm border-2 border-white bg-gray-50">
                Penulis Dosen
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama Lengkap</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">Corresponding</th>
            </tr>
          </thead>
          <tbody>
            {(form.penulis_dosen || []).map((item, index) => (
              <tr key={`penulis-dosen-${index}`}>
                <td className="text-sm border-2 border-white bg-gray-50 font-medium">
                  {item.nama_lengkap || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {item.urutan}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  {item.afiliasi || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  {item.peran || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {item.correspond ? (
                    <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full">
                      Ya
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">Tidak</span>
                  )}
                </td>
              </tr>
            ))}
            {(form.penulis_dosen || []).length === 0 && (
              <tr>
                <td colSpan={5} className="text-center text-sm py-4 text-gray-500 bg-gray-50">
                  Tidak ada penulis dosen
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Tabel Penulis Mahasiswa */}
        <table className="w-full border-collapse rounded-2xl overflow-hidden shadow table-auto mt-4" cellPadding={10}>
          <thead>
            <tr>
              <th colSpan={5} className="text-sm border-2 border-white bg-gray-50">
                Penulis Mahasiswa
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama Lengkap</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">Corresponding</th>
            </tr>
          </thead>
          <tbody>
            {(form.penulis_mahasiswa || []).map((item, index) => (
              <tr key={`penulis-mhs-${index}`}>
                <td className="text-sm border-2 border-white bg-gray-50 font-medium">
                  {item.nama_lengkap || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {item.urutan}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  {item.afiliasi || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  {item.peran || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {item.correspond ? (
                    <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full">
                      Ya
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">Tidak</span>
                  )}
                </td>
              </tr>
            ))}
            {(form.penulis_mahasiswa || []).length === 0 && (
              <tr>
                <td colSpan={5} className="text-center text-sm py-4 text-gray-500 bg-gray-50">
                  Tidak ada penulis mahasiswa
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Tabel Penulis Kolaborator External */}
        <table className="w-full border-collapse rounded-2xl overflow-hidden shadow table-auto mt-4" cellPadding={10}>
          <thead>
            <tr>
              <th colSpan={6} className="text-sm border-2 border-white bg-gray-50">
                Penulis Kolaborator External
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama Kolaborator</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Negara</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">Corresponding</th>
            </tr>
          </thead>
          <tbody>
            {(form.penulis_external || []).map((item, index) => (
              <tr key={`penulis-ext-${index}`}>
                <td className="text-sm border-2 border-white bg-gray-50 font-medium">
                  {item.nama_lengkap || item.nama || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  {item.negara_external || item.negara || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {item.urutan}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  {item.afiliasi || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50">
                  {item.peran || '-'}
                </td>
                <td className="text-sm border-2 border-white bg-gray-50 text-center">
                  {item.correspond ? (
                    <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full">
                      Ya
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">Tidak</span>
                  )}
                </td>
              </tr>
            ))}
            {(form.penulis_external || []).length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-sm py-4 text-gray-500 bg-gray-50">
                  Tidak ada penulis eksternal
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="flex gap-4 mt-6">
          <Button as="a" href={prefix + menu.url} variant="secondary" className="w-full h-12">
            Kembali
          </Button>
        </div>
      </Form>
    </Layout>
  )
}
