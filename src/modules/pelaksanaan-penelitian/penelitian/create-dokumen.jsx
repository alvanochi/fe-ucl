import Button from '../../../components/Button'
import Modal from '../../../components/Modal'
import Form from '../../../components/Form'
import useModal from '../../../hooks/useModal'
import { Icon } from '@iconify-icon/react'
import useCRUD from '../../../hooks/useCRUD'
import useUser from '../../../hooks/useUser'
import { useJenisDokumen } from '../../../repo/master-penelitian'
import { toastAlert } from '../../../lib/sweetalert'

export default function CreateDokumen({ id, onSaved }) {
  const { user } = useUser()
  const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/addDokumenPenelitian`

  const INITIAL_FORM = {
    ...id,
    file: null,
    jenis_dokumen_id: '',
    nama_dok: '',
    keterangan: '',
    tautan_dok: '',
  }

  const { show, toggle, close } = useModal()
  const { formdata, isSubmit, submitHandler } = useCRUD(API_URL, INITIAL_FORM, {
    success: () => {
      close()
      reset()
      if (typeof onSaved === 'function') onSaved()
    },
  })

  const { form, inputHandler, setForm, reset } = formdata
  const { data: listJenisDokumen, isLoading: isLoadingJenisDokumen } = useJenisDokumen([user])

  const handleFileChange = e => {
    const selectedFile = e.target.files && e.target.files[0] ? e.target.files[0] : null
    if (!selectedFile) {
      setForm(state => ({ ...state, file: null }))
      return
    }

    setForm(prev => ({
      ...prev,
      file: selectedFile,
      nama_dok: prev.nama_dok ? prev.nama_dok : selectedFile.name,
    }))
  }

  const handleSubmit = e => {
    e.preventDefault()
    if (!form.nama_dok || String(form.nama_dok).trim() === '') {
      toastAlert('error', 'Nama Dokumen wajib diisi.')
      return
    }
    if (!form.file && (!form.tautan_dok || String(form.tautan_dok).trim() === '')) {
      toastAlert('error', 'Wajib mengisi minimal salah satu antara File atau Tautan Dokumen.')
      return
    }
    submitHandler(e)
  }

  const jenisDokumenOptions = (listJenisDokumen || []).map(item => ({
    label: item.nama_jenis_dokumen || item.nama || item.label,
    value: item.jenis_dokumen_id || item.id,
  }))

  return (
    <>
      <Button.Icon
        type="button"
        variant="primary"
        icon={<Icon icon="typcn:plus" width={20} height={20} />}
        onClick={toggle}
      />
      <Modal title="Unggah Dokumen" show={show} handler={toggle}>
        <p className="text-center text-sm mb-6 text-gray-600">
          (Maksimal ukuran file : 20 MB) Isi minimal salah satu antara File atau Tautan Dokumen.
        </p>
        <Form onSubmit={handleSubmit} className="space-y-4" type="formdata">
          <Form.Group>
            <Form.Label>File</Form.Label>
            <small className="text-gray-500 block mb-1">
              (Jenis file: pdf, jpg, jpeg, png, doc, docx, xls, xlsx, txt)
            </small>
            <Form.Input
              type="file"
              name="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.txt"
              onChange={handleFileChange}
            />
          </Form.Group>

          <Form.Group>
            <Form.Label>Jenis Dokumen</Form.Label>
            <Form.Combobox
              name="jenis_dokumen_id"
              value={form.jenis_dokumen_id || ''}
              options={jenisDokumenOptions}
              onChange={selected => {
                setForm(prev => ({
                  ...prev,
                  jenis_dokumen_id: selected?.value || '',
                }))
              }}
              placeholder={
                isLoadingJenisDokumen ? 'Memuat jenis dokumen...' : '-- Pilih Jenis Dokumen --'
              }
              isClearable
            />
          </Form.Group>

          <Form.Group>
            <Form.Label>
              Nama Dokumen <span className="text-danger-600">*</span>
            </Form.Label>
            <Form.Input
              type="text"
              name="nama_dok"
              placeholder="Masukkan nama/judul dokumen"
              onChange={inputHandler}
              value={form.nama_dok || ''}
              required
            />
          </Form.Group>

          <Form.Group>
            <Form.Label>Keterangan</Form.Label>
            <Form.Input
              type="text"
              name="keterangan"
              placeholder="Contoh: Proposal Penelitian / Laporan"
              onChange={inputHandler}
              value={form.keterangan || ''}
            />
          </Form.Group>

          <Form.Group>
            <Form.Label>Tautan Dokumen</Form.Label>
            <Form.Input
              type="url"
              name="tautan_dok"
              placeholder="https://..."
              onChange={inputHandler}
              value={form.tautan_dok || ''}
            />
          </Form.Group>

          <div className="flex gap-4 mt-6">
            <Button type="button" onClick={toggle} variant="secondary" className="w-full h-12">
              Batal
            </Button>
            <Button type="submit" variant="primary" className="w-full h-12" disabled={isSubmit}>
              {isSubmit ? 'Menyimpan data...' : 'Konfirmasi'}
            </Button>
          </div>
        </Form>
      </Modal>
    </>
  )
}
