import { Icon } from '@iconify-icon/react'
import Button from '../../../components/Button'
import Card from '../../../components/Card'
import Form from '../../../components/Form'
import Layout from '../../../components/Layout'
import PageHeader from '../../../components/PageHeader'
import useMenu from '../../../hooks/useMenu'
import useUser from '../../../hooks/useUser'
import { useRouter } from 'next/router'
import useCRUD from '../../../hooks/useCRUD'
import { useEffect } from 'react'
import date from '../../../utils/date'
import { ROLE_ID_DOSEN, ROLE_ID_DOSEN_EXT, ROLE_ID_MAHASISWA } from '../../../config/role'
import Accordion from '../../../components/Accordion'
import { Loading } from '../../../components/Loading'
import axios from 'axios'
import { MySwal, loadingAlert, toastAlert } from '../../../lib/sweetalert'

export default function PublikasiKaryaDetailView({ isAdminView = false }) {
  const router = useRouter()
  const { user } = useUser({ redirectTo: '/login' })
  const { prefix, menu, setActive } = useMenu()

  const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/detailPublikasi`
  const FILE_URL = `${process.env.NEXT_PUBLIC_API_URL}/dokumen-publikasi-karya`

  const INITIAL_FORM = {
    publikasi_id: '',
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
    penelitian_id: '',
    judul_penelitian: '',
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

  const { formdata, show } = useCRUD(API_URL, INITIAL_FORM)
  const { form } = formdata

  const fetchDetail = () => {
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
            : Boolean(
                user?.user_id &&
                  penulisList.some(item => item.user_id === user.user_id && Boolean(item.correspond)),
              )
        const isInternalAuthor = penulisList.some(item => item.user_id === user?.user_id)
        const isOwner =
          pub.is_owner !== undefined
            ? Boolean(pub.is_owner)
            : isCreator || isCorresponding || isInternalAuthor

        return {
          ...INITIAL_FORM,
          ...pub,
          status: pub.status,
          user_id: pub.user_id || '',
          created_by: pub.created_by || pub.user_id || '',
          tgl_terbit: pub.tgl_terbit ? date.formatToInput(pub.tgl_terbit) : '',
          penulis_dosen: penulisList.filter(
            item =>
              item.user_id &&
              (item.role === ROLE_ID_DOSEN || item.role === ROLE_ID_DOSEN_EXT),
          ),
          penulis_mahasiswa: penulisList.filter(
            item => item.user_id && item.role === ROLE_ID_MAHASISWA,
          ),
          penulis_external: penulisList.filter(
            item => item.ext_id || item.jenis_penulis === 'eksternal',
          ),
          docs: data?.dataDokumen || [],
          is_owner: isOwner,
          is_corresponding: isCorresponding,
          is_creator: isCreator,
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
      const response = await axios.patch(UPDATE_URL)
      MySwal.close()
      toastAlert('success', response.data?.message || 'Publikasi karya berhasil disetujui')
      fetchDetail()
    } catch (error) {
      MySwal.close()
      const message = error.response?.data?.message || error.message
      toastAlert('error', message)
    }
  }

  const rejectData = async id => {
    const UPDATE_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/rejectStatus/${id}`
    try {
      loadingAlert()
      const response = await axios.patch(UPDATE_URL)
      MySwal.close()
      toastAlert('info', response.data?.message || 'Publikasi karya ditolak')
      fetchDetail()
    } catch (error) {
      MySwal.close()
      const message = error.response?.data?.message || error.message
      toastAlert('error', message)
    }
  }

  if ([user, menu].some(item => item == null)) return <Loading />

  const canEdit =
    Boolean(form.is_owner) ||
    Boolean(form.is_creator) ||
    Boolean(form.is_corresponding) ||
    user?.role === 'Admin'
  const canEditStatus =
    form.status === 0 || form.status === 2 || form.status === '0' || form.status === '2'

  const kategoriDisplay = form.nama_kategori || form.jenis || '-'

  return (
    <Layout>
      <PageHeader title={menu.label} icon={menu.icon} handler={setActive} />

      {isAdminView ? (
        <div className="flex justify-between items-center mt-4 flex-wrap gap-2">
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
                type="button"
                variant="success"
                icon={<Icon icon="oi:check" width={16} height={16} />}
                onClick={() => approveData(form.publikasi_id)}
                pill
              >
                Setujui (Approve)
              </Button>
              <Button
                type="button"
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
      ) : (
        canEdit &&
        canEditStatus && (
          <div className="flex justify-center mt-4">
            <Button
              type="button"
              onClick={() =>
                window.open(
                  `${prefix + menu.url}/publikasi-karya/edit/${form.publikasi_id}`,
                  '_blank',
                )
              }
              variant="secondary"
              icon={<Icon icon="bx:edit" width={20} height={20} />}
              pill
            >
              Edit
            </Button>
          </div>
        )
      )}

      <Form className="mt-4">
        <Card>
          <Card.Header className="text-center font-semibold text-lg">
            {isAdminView
              ? 'Detail Publikasi Karya (Admin Verifikasi)'
              : 'Detail Publikasi Karya'}
          </Card.Header>
          <Card.Body className="space-y-4">
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Kategori Publikasi</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={kategoriDisplay} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Jenis / Tingkatan Publikasi</Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                value={`${form.tingkatan || '-'} (Poin: ${form.point || 0})`}
                disabled
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Penelitian Terkait / Aktivitas Litabmas
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                value={form.judul_penelitian || '-'}
                disabled
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Judul Artikel</Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                value={form.judul_artikel || '-'}
                disabled
              />
            </Form.Group>

            <hr className="border-gray-200 my-2" />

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

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Nama Jurnal / Prosiding / Seri Buku</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.nama_jurnal || '-'} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Tautan Laman Jurnal</Form.Label>
              <span>:</span>
              {form.tautan_jurnal ? (
                <a
                  href={form.tautan_jurnal}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 text-primary-600 underline truncate hover:text-primary-800"
                >
                  {form.tautan_jurnal}
                </a>
              ) : (
                <Form.Input type="text" className="flex-1" value="-" disabled />
              )}
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Tanggal Terbit</Form.Label>
              <span>:</span>
              <Form.Input type="date" className="flex-1" value={form.tgl_terbit || ''} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Volume</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.volume || '-'} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Nomor / Edisi</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.nomor || '-'} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Halaman</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.halaman || '-'} disabled />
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

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Penerbit / Penyelenggara</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.penerbit || '-'} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">DOI</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.doi || '-'} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">ISSN</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.issn || '-'} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">E-ISSN</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.e_issn || '-'} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">ISBN</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.isbn || '-'} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Tautan Eksternal</Form.Label>
              <span>:</span>
              {form.tautan_eksternal ? (
                <a
                  href={form.tautan_eksternal}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 text-primary-600 underline truncate hover:text-primary-800"
                >
                  {form.tautan_eksternal}
                </a>
              ) : (
                <Form.Input type="text" className="flex-1" value="-" disabled />
              )}
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Keterangan / Petunjuk Akses</Form.Label>
              <span>:</span>
              <Form.Textarea
                className="flex-1"
                rows="3"
                value={form.keterangan || '-'}
                disabled
              />
            </Form.Group>

            {/* Dokumen Pendukung */}
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Dokumen Pendukung</Form.Label>
              <span>:</span>
              <div className="flex-1 block">
                <div className="space-y-3 mt-2">
                  {form.docs.map((doc, index) => (
                    <Accordion
                      key={`doc-${index}`}
                      title={`${doc.nama_dok || `Dokumen ${index + 1}`}${
                        doc.nama_jenis_dokumen ? ` — [${doc.nama_jenis_dokumen}]` : ''
                      }`}
                      show={true}
                    >
                      <div className="space-y-2 p-2">
                        <div className="flex justify-between items-center flex-wrap gap-2">
                          <div className="space-y-0.5">
                            <p className="text-sm font-semibold">{doc.nama_dok}</p>
                            {doc.nama_jenis_dokumen && (
                              <span className="inline-block text-xs bg-primary-50 text-primary-700 border border-primary-200 px-2 py-0.5 rounded-md font-medium">
                                Jenis: {doc.nama_jenis_dokumen}
                              </span>
                            )}
                          </div>
                          {doc.file && (
                            <Button
                              as="a"
                              href={`${FILE_URL}/${doc.file}`}
                              target="_blank"
                              variant="secondary"
                              size="sm"
                              icon={
                                <Icon icon="solar:file-download-bold" width={16} height={16} />
                              }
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
                            <a
                              href={doc.tautan_dok}
                              target="_blank"
                              rel="noreferrer"
                              className="text-primary-600 underline"
                            >
                              {doc.tautan_dok}
                            </a>
                          </p>
                        )}
                        {doc.file &&
                          /\.(pdf|png|jpg|jpeg)$/i.test(String(doc.file)) && (
                            <embed
                              src={`${FILE_URL}/${doc.file}`}
                              className="w-full h-[300px] rounded-lg border border-gray-200 mt-2"
                            />
                          )}
                      </div>
                    </Accordion>
                  ))}
                  {form.docs.length === 0 && (
                    <span className="text-sm text-gray-500 italic">
                      Tidak ada dokumen terlampir
                    </span>
                  )}
                </div>
              </div>
            </Form.Group>
          </Card.Body>
        </Card>

        {/* Tabel Penulis Dosen */}
        <table
          className="w-full border-collapse rounded-2xl overflow-hidden shadow table-auto mt-4"
          cellPadding={10}
        >
          <thead>
            <tr>
              <th colSpan={5} className="text-sm border-2 border-white bg-gray-50">
                Penulis Dosen
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama Lengkap</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">
                Urutan
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">
                Corresponding
              </th>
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
                <td className="text-sm border-2 border-white bg-gray-50">{item.peran || '-'}</td>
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
        <table
          className="w-full border-collapse rounded-2xl overflow-hidden shadow table-auto mt-4"
          cellPadding={10}
        >
          <thead>
            <tr>
              <th colSpan={5} className="text-sm border-2 border-white bg-gray-50">
                Penulis Mahasiswa
              </th>
            </tr>
            <tr>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Nama Lengkap</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">
                Urutan
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">
                Corresponding
              </th>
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
                <td className="text-sm border-2 border-white bg-gray-50">{item.peran || '-'}</td>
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
        <table
          className="w-full border-collapse rounded-2xl overflow-hidden shadow table-auto mt-4"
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
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Negara</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-24">
                Urutan
              </th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-left w-48">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 text-center w-36">
                Corresponding
              </th>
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
                <td className="text-sm border-2 border-white bg-gray-50">{item.peran || '-'}</td>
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
          {!isAdminView && canEdit && canEditStatus && (
            <Button
              type="button"
              onClick={() =>
                window.open(
                  `${prefix + menu.url}/publikasi-karya/edit/${form.publikasi_id}`,
                  '_blank',
                )
              }
              variant="primary"
              className="w-full h-12 flex items-center justify-center gap-2"
            >
              <Icon icon="bx:edit" width={20} height={20} />
              Edit Publikasi
            </Button>
          )}
        </div>
      </Form>
    </Layout>
  )
}
