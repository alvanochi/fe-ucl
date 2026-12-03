import { useState } from 'react'
import { Icon } from '@iconify-icon/react'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import Form from '../../components/Form'
import { toastAlert } from '../../lib/sweetalert'

const EMPTY_DRAFT = {
  dokumen_id: '',
  nama_dok: '',
  jenis_dokumen_id: '',
  keterangan: '',
  tautan_dok: '',
  existing_file: '',
  file: null,
}

export default function MultiDokumenModalField({
  dokumenList = [],
  onChange,
  listJenisDokumen = [],
  fileBaseUrl = '',
  disabled = false,
  label = 'Dokumen',
  required = true,
}) {
  const [show, setShow] = useState(false)
  const [editingIndex, setEditingIndex] = useState(null)
  const [draft, setDraft] = useState(EMPTY_DRAFT)

  const jenisDokumenOptions = (listJenisDokumen || []).map(item => ({
    label: item.nama_jenis_dokumen || item.nama || item.label,
    value: item.jenis_dokumen_id || item.id,
  }))

  const getJenisLabel = id => {
    if (!id) return ''
    const found = jenisDokumenOptions.find(opt => String(opt.value) === String(id))
    return found ? found.label : ''
  }

  const openAddModal = () => {
    setEditingIndex(null)
    setDraft({ ...EMPTY_DRAFT })
    setShow(true)
  }

  const openEditModal = index => {
    const item = dokumenList[index]
    if (!item) return
    setEditingIndex(index)
    setDraft({
      dokumen_id: item.dokumen_id || '',
      nama_dok: item.nama_dok || '',
      jenis_dokumen_id: item.jenis_dokumen_id || '',
      keterangan: item.keterangan ?? item.keterangan_dok ?? '',
      tautan_dok: item.tautan_dok || '',
      existing_file: item.existing_file || '',
      file: item.file || null,
    })
    setShow(true)
  }

  const closeModal = () => {
    setShow(false)
    setEditingIndex(null)
    setDraft({ ...EMPTY_DRAFT })
  }

  const handleFileChange = e => {
    const selectedFile = e.target.files && e.target.files[0] ? e.target.files[0] : null
    if (!selectedFile) {
      setDraft(prev => ({ ...prev, file: null }))
      return
    }
    setDraft(prev => ({
      ...prev,
      file: selectedFile,
      nama_dok: prev.nama_dok && prev.nama_dok.trim() !== '' ? prev.nama_dok : selectedFile.name,
    }))
  }

  const handleConfirm = () => {
    const resolvedNama = String(draft.nama_dok || '').trim() || (draft.file ? draft.file.name : '')
    if (!resolvedNama) {
      toastAlert('error', 'Nama Dokumen wajib diisi!')
      return
    }

    const hasFile = Boolean(draft.file || draft.existing_file)
    const hasLink = Boolean(draft.tautan_dok && String(draft.tautan_dok).trim() !== '')
    if (!hasFile && !hasLink) {
      toastAlert('error', 'Wajib mengisi salah satu atau keduanya antara File atau Tautan Dokumen!')
      return
    }

    const normalizedItem = {
      dokumen_id: draft.dokumen_id || '',
      nama_dok: resolvedNama,
      jenis_dokumen_id: draft.jenis_dokumen_id || '',
      keterangan: String(draft.keterangan || '').trim(),
      keterangan_dok: String(draft.keterangan || '').trim(),
      tautan_dok: String(draft.tautan_dok || '').trim(),
      existing_file: draft.existing_file || '',
      file: draft.file || null,
    }

    if (editingIndex !== null) {
      const updated = [...dokumenList]
      updated[editingIndex] = normalizedItem
      onChange(updated)
    } else {
      onChange([...dokumenList, normalizedItem])
    }

    closeModal()
  }

  const handleRemove = index => {
    onChange(dokumenList.filter((_, idx) => idx !== index))
  }

  return (
    <>
      <Form.Group className="flex items-baseline gap-3">
        <Form.Label className="min-w-[18rem]">
          {label} {required && <span className="text-danger-600">*</span>}
        </Form.Label>
        <span>:</span>
        <div className="flex-1 space-y-3">
          {!disabled && (
            <div className="flex items-center gap-3 flex-wrap">
              <Button
                type="button"
                variant="primary"
                icon={<Icon icon="ic:baseline-plus" width={20} height={20} />}
                onClick={openAddModal}
              >
                Tambah Dokumen
              </Button>
              <span className="text-xs text-gray-500">
                {dokumenList.length > 0
                  ? `${dokumenList.length} dokumen dilampirkan`
                  : 'Belum ada dokumen dilampirkan'}
              </span>
            </div>
          )}

          {dokumenList.length > 0 && (
            <div className="space-y-2">
              {dokumenList.map((doc, idx) => {
                const jenisNama = doc.nama_jenis_dokumen || getJenisLabel(doc.jenis_dokumen_id)
                const ketText = doc.keterangan || doc.keterangan_dok || ''
                return (
                  <div
                    key={`doc-item-${idx}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-gray-800 truncate">
                          {idx + 1}. {doc.nama_dok}
                        </span>
                        {jenisNama && (
                          <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded-md font-medium">
                            {jenisNama}
                          </span>
                        )}
                      </div>
                      {ketText && <p className="text-xs text-gray-500 truncate">{ketText}</p>}
                      <div className="flex items-center gap-3 flex-wrap text-xs">
                        {doc.file && (
                          <span className="text-primary-700 font-medium">
                            File baru: {doc.file.name}
                          </span>
                        )}
                        {!doc.file && doc.existing_file && fileBaseUrl && (
                          <a
                            href={`${fileBaseUrl}/${doc.existing_file}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary-600 underline hover:text-primary-800"
                          >
                            Lihat Berkas Tersimpan
                          </a>
                        )}
                        {doc.tautan_dok && (
                          <a
                            href={doc.tautan_dok}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary-600 underline hover:text-primary-800 truncate max-w-xs"
                          >
                            {doc.tautan_dok}
                          </a>
                        )}
                      </div>
                    </div>

                    {!disabled && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button.Icon
                          type="button"
                          variant="secondary"
                          icon={<Icon icon="bx:edit" width={18} height={18} />}
                          onClick={() => openEditModal(idx)}
                          title="Edit"
                        />
                        <Button.Icon
                          type="button"
                          variant="danger"
                          icon={<Icon icon="solar:trash-bin-2-bold-duotone" width={18} height={18} />}
                          onClick={() => handleRemove(idx)}
                          title="Hapus"
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Form.Group>

      <Modal
        title={editingIndex !== null ? 'Edit Dokumen' : 'Unggah Dokumen Baru'}
        show={show}
        handler={closeModal}
      >
        <p className="text-center text-sm mb-6 text-gray-600">
          (Maksimal ukuran file sekali unggah : 20 MB) Isi salah satu atau keduanya antara{' '}
          <strong>File</strong> atau <strong>Tautan Dokumen</strong>.
        </p>
        <div className="space-y-4">
          <Form.Group>
            <Form.Label>File</Form.Label>
            <small className="text-gray-500 block mb-1">
              (Jenis file: pdf, jpg, jpeg, png, doc, docx, xls, xlsx, txt)
            </small>
            <Form.Input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.txt"
              onChange={handleFileChange}
            />
            {draft.file && (
              <p className="text-xs text-primary-700 mt-1">
                Berkas dipilih: <strong>{draft.file.name}</strong>
              </p>
            )}
            {!draft.file && draft.existing_file && (
              <p className="text-xs text-gray-500 mt-1">
                Berkas saat ini: <strong>{draft.existing_file}</strong>
              </p>
            )}
          </Form.Group>

          <Form.Group>
            <Form.Label>Jenis Dokumen</Form.Label>
            <Form.Combobox
              name="modal_jenis_dokumen_id"
              value={draft.jenis_dokumen_id}
              options={jenisDokumenOptions}
              onChange={selected =>
                setDraft(prev => ({ ...prev, jenis_dokumen_id: selected?.value || '' }))
              }
              placeholder="-- Pilih Jenis Dokumen --"
              isClearable
            />
          </Form.Group>

          <Form.Group>
            <Form.Label>
              Nama Dokumen <span className="text-danger-600">*</span>
            </Form.Label>
            <Form.Input
              type="text"
              placeholder="Masukkan nama / judul dokumen"
              value={draft.nama_dok}
              onChange={e => setDraft(prev => ({ ...prev, nama_dok: e.target.value }))}
            />
          </Form.Group>

          <Form.Group>
            <Form.Label>Keterangan</Form.Label>
            <Form.Input
              type="text"
              placeholder="Keterangan singkat dokumen"
              value={draft.keterangan}
              onChange={e => setDraft(prev => ({ ...prev, keterangan: e.target.value }))}
            />
          </Form.Group>

          <Form.Group>
            <Form.Label>Tautan Dokumen</Form.Label>
            <Form.Input
              type="url"
              placeholder="https://..."
              value={draft.tautan_dok}
              onChange={e => setDraft(prev => ({ ...prev, tautan_dok: e.target.value }))}
            />
          </Form.Group>

          <div className="flex gap-4 mt-6">
            <Button type="button" onClick={closeModal} variant="secondary" className="w-full h-12">
              Batal
            </Button>
            <Button type="button" onClick={handleConfirm} variant="primary" className="w-full h-12">
              {editingIndex !== null ? 'Simpan Perubahan' : 'Konfirmasi'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
