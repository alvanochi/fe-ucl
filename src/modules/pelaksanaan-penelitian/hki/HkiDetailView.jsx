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
import { useJenisDokumen } from '../../../repo/master-penelitian'
import { getHkiFieldGroup } from './HkiForm'

export default function HkiDetailView({ isAdminView = false }) {
  const router = useRouter()
  const { user } = useUser({ redirectTo: '/login' })
  const { prefix, menu, setActive } = useMenu()

  const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/hki/detailHki`
  const FILE_URL = `${process.env.NEXT_PUBLIC_API_URL}/dokumen-hki`

  const INITIAL_FORM = {
    hki_id: '',
    kategori_id: '',
    nama_kategori: '',
    point: '',
    jenis_hki: '',
    kategori_capain: '',
    penelitian_id: '',
    judul_penelitian: '',
    judul_hki: '',
    tgl_terbit_hki: '',
    nomor_paten: '',
    pemberi_paten: '',
    penerbit: '',
    isbn: '',
    jumlah_halaman: '',
    tautan_eksternal: '',
    keterangan: '',
    status: null,
    is_owner: false,
    is_creator: false,
    is_corresponding: false,
    penulis_dosen: [],
    penulis_mahasiswa: [],
    penulis_external: [],
    docs: [],
  }

  const { formdata, show } = useCRUD(API_URL, INITIAL_FORM)
  const { form } = formdata
  const { data: listJenisDokumen } = useJenisDokumen([user])

  const fetchDetail = () => {
    if (!router.isReady || !user || !router.query.id) return
    show(router.query.id, {
      transformData: data => {
        const hki = data?.dataHki?.[0] || {}
        const penulisList = Array.isArray(data?.dataPenulis) ? data.dataPenulis : []

        return {
          ...INITIAL_FORM,
          ...hki,
          tgl_terbit_hki: hki.tgl_terbit_hki ? date.formatToInput(hki.tgl_terbit_hki) : '',
          penulis_dosen: penulisList.filter(
            item =>
              !item.ext_id &&
              (item.role === ROLE_ID_DOSEN ||
                item.role === ROLE_ID_DOSEN_EXT ||
                String(item.role || '').toLowerCase().includes('dosen')),
          ),
          penulis_mahasiswa: penulisList.filter(
            item =>
              !item.ext_id &&
              (item.role === ROLE_ID_MAHASISWA ||
                String(item.role || '').toLowerCase() === 'mahasiswa'),
          ),
          penulis_external: penulisList.filter(
            item => item.ext_id || item.jenis_penulis === 'eksternal',
          ),
          docs: data?.dataDokumen || [],
        }
      },
    })
  }

  useEffect(() => {
    fetchDetail()
  }, [router.isReady, router.query.id, user])

  const approveData = async id => {
    const UPDATE_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/hki/approveStatus/${id}`
    try {
      loadingAlert()
      const response = await axios.patch(UPDATE_URL)
      MySwal.close()
      toastAlert('success', response.data?.message || 'Data HKI berhasil disetujui')
      fetchDetail()
    } catch (error) {
      MySwal.close()
      const message = error.response?.data?.message || error.message
      toastAlert('error', message)
    }
  }

  const rejectData = async id => {
    const UPDATE_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/hki/rejectStatus/${id}`
    try {
      loadingAlert()
      const response = await axios.patch(UPDATE_URL)
      MySwal.close()
      toastAlert('info', response.data?.message || 'Data HKI ditolak')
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

  const fieldGroup = getHkiFieldGroup(form.jenis_hki)
  const kategoriDisplay =
    form.nama_kategori && form.nama_kategori !== '(none)'
      ? `${form.nama_kategori}${form.point !== undefined ? ` (${form.point} Poin)` : ''}`
      : '-'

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
                onClick={() => approveData(form.hki_id)}
                pill
              >
                Setujui (Approve)
              </Button>
              <Button
                type="button"
                variant="danger"
                icon={<Icon icon="oi:x" width={16} height={16} />}
                onClick={() => rejectData(form.hki_id)}
                pill
              >
                Tolak (Reject)
              </Button>
            </div>
          )}
        </div>
      ) : (
        canEdit &&
        canEditStatus &&
        form.hki_id && (
          <div className="flex justify-center mt-4">
            <Button
              type="button"
              onClick={() =>
                window.open(`${prefix + menu.url}/hki/edit/${form.hki_id}`, '_blank')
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
            {isAdminView ? 'Detail HKI (Admin Verifikasi)' : 'Detail HKI'}
          </Card.Header>
          <Card.Body className="space-y-4">
            {isAdminView && (
              <Form.Group className="flex items-baseline gap-3">
                <Form.Label className="min-w-[18rem]">Kategori & Poin HKI</Form.Label>
                <span>:</span>
                <Form.Input type="text" className="flex-1" value={kategoriDisplay} disabled />
              </Form.Group>
            )}

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Jenis</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.jenis_hki || '-'} disabled />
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

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Aktivitas Litabmas</Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                value={form.judul_penelitian || '-'}
                disabled
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Judul Karya/Kegiatan</Form.Label>
              <span>:</span>
              <Form.Input type="text" className="flex-1" value={form.judul_hki || '-'} disabled />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Tanggal</Form.Label>
              <span>:</span>
              <Form.Input
                type="date"
                className="flex-1"
                value={form.tgl_terbit_hki || ''}
                disabled
              />
            </Form.Group>

            {fieldGroup === 'paten' && (
              <>
                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Nomor Paten</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    value={form.nomor_paten || '-'}
                    disabled
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Pemberi Paten</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    value={form.pemberi_paten || '-'}
                    disabled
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
                  value={form.penerbit || '-'}
                  disabled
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
                    value={form.penerbit || '-'}
                    disabled
                  />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">ISBN</Form.Label>
                  <span>:</span>
                  <Form.Input type="text" className="flex-1" value={form.isbn || '-'} disabled />
                </Form.Group>

                <Form.Group className="flex items-baseline gap-3">
                  <Form.Label className="min-w-[18rem]">Jumlah Halaman</Form.Label>
                  <span>:</span>
                  <Form.Input
                    type="text"
                    className="flex-1"
                    value={
                      form.jumlah_halaman !== null &&
                      form.jumlah_halaman !== undefined &&
                      form.jumlah_halaman !== ''
                        ? String(form.jumlah_halaman)
                        : '-'
                    }
                    disabled
                  />
                </Form.Group>
              </>
            )}

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Tautan Eksternal</Form.Label>
              <span>:</span>
              <div className="flex-1 flex items-center gap-2">
                <Form.Input
                  type="text"
                  className="flex-1"
                  value={form.tautan_eksternal || '-'}
                  disabled
                />
                {form.tautan_eksternal && (
                  <a
                    href={
                      form.tautan_eksternal.startsWith('http')
                        ? form.tautan_eksternal
                        : `https://${form.tautan_eksternal}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-primary-600 text-white rounded text-sm hover:bg-primary-700 whitespace-nowrap"
                  >
                    Buka URL
                  </a>
                )}
              </div>
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Keterangan/Petunjuk Akses</Form.Label>
              <span>:</span>
              <Form.Textarea
                className="flex-1"
                rows="4"
                value={form.keterangan || '-'}
                disabled
              />
            </Form.Group>

            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Dokumen</Form.Label>
              <span>:</span>
              <div className="flex-1 block">
                {(!form.docs || form.docs.length === 0) && (
                  <p className="text-sm text-gray-500 italic p-3 bg-gray-50 rounded-lg">
                    Tidak ada dokumen yang dilampirkan.
                  </p>
                )}
                <div className="space-y-3 mt-2">
                  {(form.docs || []).map((doc, index) => {
                    const matchedJenis = (listJenisDokumen || []).find(
                      jd => jd.id == doc.jenis_dokumen_id,
                    )
                    const displayJenis = doc.nama_jenis_dokumen || matchedJenis?.nama || '-'
                    const isPreviewable =
                      doc.file && /\.(pdf|png|jpg|jpeg)$/i.test(String(doc.file))

                    return (
                      <Accordion
                        key={doc.dokumen_id || `doc-${index}`}
                        title={`Dokumen ${index + 1}: ${doc.nama_dok || 'Dokumen HKI'}`}
                        show={false}
                      >
                        <Form.Group className="mb-4">
                          <Form.Label>Jenis Dokumen</Form.Label>
                          <Form.Input
                            type="text"
                            className="flex-1"
                            value={displayJenis}
                            disabled
                          />
                        </Form.Group>
                        <Form.Group className="mb-4">
                          <Form.Label>Nama Dokumen</Form.Label>
                          <Form.Input
                            type="text"
                            className="flex-1"
                            value={doc.nama_dok || ''}
                            disabled
                          />
                        </Form.Group>
                        <Form.Group className="mb-4">
                          <Form.Label>Keterangan</Form.Label>
                          <Form.Input
                            type="text"
                            className="flex-1"
                            value={doc.keterangan_dok || ''}
                            disabled
                          />
                        </Form.Group>
                        {doc.tautan_dok && (
                          <Form.Group className="mb-4">
                            <Form.Label>Tautan Dokumen</Form.Label>
                            <div className="flex items-center gap-2">
                              <Form.Input
                                type="text"
                                className="flex-1"
                                value={doc.tautan_dok}
                                disabled
                              />
                              <a
                                href={
                                  doc.tautan_dok.startsWith('http')
                                    ? doc.tautan_dok
                                    : `https://${doc.tautan_dok}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-2 bg-primary-600 text-white rounded text-sm hover:bg-primary-700 whitespace-nowrap"
                              >
                                Buka Tautan
                              </a>
                            </div>
                          </Form.Group>
                        )}
                        {doc.file && (
                          <Form.Group className="mb-4">
                            <Form.Label>Berkas File</Form.Label>
                            <div className="flex items-center justify-between p-3 bg-gray-100 rounded mb-2">
                              <span className="text-sm font-medium text-gray-700 truncate max-w-md">
                                {doc.file}
                              </span>
                              <a
                                href={`${FILE_URL}/${doc.file}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 bg-primary-600 text-white rounded text-xs hover:bg-primary-700"
                              >
                                Unduh / Lihat Berkas
                              </a>
                            </div>
                            {isPreviewable && (
                              <embed
                                src={`${FILE_URL}/${doc.file}`}
                                className="w-full h-[256px] rounded border"
                              />
                            )}
                          </Form.Group>
                        )}
                      </Accordion>
                    )
                  })}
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
              <th className="text-sm border-2 border-white bg-gray-200">Nama</th>
              <th className="text-sm border-2 border-white bg-gray-200 w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 w-44">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 w-40">
                Corresponding Author
              </th>
            </tr>
          </thead>
          <tbody>
            {(form.penulis_dosen || []).length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="text-sm text-center text-gray-500 italic border-2 border-white bg-gray-50"
                >
                  Tidak ada penulis dosen.
                </td>
              </tr>
            ) : (
              (form.penulis_dosen || []).map((item, idx) => (
                <tr key={`det-dosen-${idx}`}>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.nama_lengkap || '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.urutan ?? '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.afiliasi || '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.peran || '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50 text-center">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.correspond
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {item.correspond ? 'Ya' : 'Tidak'}
                    </span>
                  </td>
                </tr>
              ))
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
              <th className="text-sm border-2 border-white bg-gray-200">Nama</th>
              <th className="text-sm border-2 border-white bg-gray-200 w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 w-44">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 w-40">
                Corresponding Author
              </th>
            </tr>
          </thead>
          <tbody>
            {(form.penulis_mahasiswa || []).length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="text-sm text-center text-gray-500 italic border-2 border-white bg-gray-50"
                >
                  Tidak ada penulis mahasiswa.
                </td>
              </tr>
            ) : (
              (form.penulis_mahasiswa || []).map((item, idx) => (
                <tr key={`det-mhs-${idx}`}>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.nama_lengkap || '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.urutan ?? '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.afiliasi || '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.peran || '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50 text-center">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.correspond
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {item.correspond ? 'Ya' : 'Tidak'}
                    </span>
                  </td>
                </tr>
              ))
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
              <th className="text-sm border-2 border-white bg-gray-200">Nama Kolaborator</th>
              <th className="text-sm border-2 border-white bg-gray-200">Negara</th>
              <th className="text-sm border-2 border-white bg-gray-200 w-24">Urutan</th>
              <th className="text-sm border-2 border-white bg-gray-200">Afiliasi</th>
              <th className="text-sm border-2 border-white bg-gray-200 w-44">Peran</th>
              <th className="text-sm border-2 border-white bg-gray-200 w-40">
                Corresponding Author
              </th>
            </tr>
          </thead>
          <tbody>
            {(form.penulis_external || []).length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-sm text-center text-gray-500 italic border-2 border-white bg-gray-50"
                >
                  Tidak ada kolaborator external.
                </td>
              </tr>
            ) : (
              (form.penulis_external || []).map((item, idx) => (
                <tr key={`det-ext-${idx}`}>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input
                      type="text"
                      value={item.nama_external || item.nama_lengkap || '-'}
                      disabled
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.negara_external || '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.urutan ?? '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input
                      type="text"
                      value={item.afiliasi || item.instansi_external || '-'}
                      disabled
                    />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50">
                    <Form.Input type="text" value={item.peran || '-'} disabled />
                  </td>
                  <td className="text-sm border-2 border-white bg-gray-50 text-center">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.correspond
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {item.correspond ? 'Ya' : 'Tidak'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex gap-4 mt-4">
          <Button as="a" href={prefix + menu.url} variant="secondary" className="w-full h-12">
            Kembali
          </Button>
        </div>
      </Form>
    </Layout>
  )
}
