import React, { useEffect } from 'react'
import Layout from '../../../../../components/Layout'
import PageHeader from '../../../../../components/PageHeader'
import Form from '../../../../../components/Form'
import Card from '../../../../../components/Card'
import { useRouter } from 'next/router'
import useUser from '../../../../../hooks/useUser'
import useMenu from '../../../../../hooks/useMenu'
import useCRUD from '../../../../../hooks/useCRUD'
import Button from '../../../../../components/Button'
import { Loading } from '../../../../../components/Loading'
import { useJenisDokumen } from '../../../../../repo/master-penelitian'

const DokumenEdit = () => {
  const router = useRouter()
  const { user } = useUser({ redirectTo: '/login' })
  const { prefix, menu, setActive } = useMenu()
  const { data: listJenisDokumen } = useJenisDokumen([user])

  const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/detailDokumen`
  const FILE_URL = `${process.env.NEXT_PUBLIC_API_URL}/dokumen-publikasi-karya`

  const INITIAL_FORM = {
    publikasi_id: '',
    dokumen_id: '',
    nama_dok: '',
    jenis_dokumen_id: '',
    keterangan_dok: '',
    tautan_dok: '',
    file: '',
  }

  const { formdata, show, submitHandler } = useCRUD(API_URL, INITIAL_FORM, {
    rules: [{ field: 'nama_dok', label: 'Nama Dokumen' }],
    success: () => router.push(`${prefix + menu.url}/publikasi-karya/edit/${formdata.form.publikasi_id}`),
  })

  const { form, inputHandler, setForm } = formdata

  const jenisDokumenOptions = (listJenisDokumen || []).map(item => ({
    label: item.nama,
    value: item.id,
  }))

  const EDIT_URL = `${process.env.NEXT_PUBLIC_API_URL}/penelitian/publikasi-karya/editDokumen`
  const EDIT_OPTION = {
    url: `${EDIT_URL}/${form.dokumen_id}`,
    method: 'PATCH',
  }

  useEffect(() => {
    if (router.isReady === false || !user) return
    show(router.query.id, { transformData: data => ({ ...data }) })
  }, [router, user])

  if ([user, menu].some(item => item == null)) return <Loading />

  return (
    <Layout>
      <PageHeader title={menu.label} icon={menu.icon} handler={setActive} />
      <Form onSubmit={event => submitHandler(event, EDIT_OPTION)} type="formdata">
        <Card className="mt-4">
          <Card.Header className="text-center font-bold">Edit Dokumen Publikasi Karya</Card.Header>
          <Card.Body className="space-y-4">
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">
                Nama Dokumen <span className="text-danger-600">*</span>
              </Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                name="nama_dok"
                value={form.nama_dok || ''}
                onChange={inputHandler}
                required
              />
            </Form.Group>
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Jenis Dokumen</Form.Label>
              <span>:</span>
              <div className="flex-1">
                <Form.Combobox
                  name="jenis_dokumen_id"
                  value={form.jenis_dokumen_id}
                  options={jenisDokumenOptions}
                  onChange={selected =>
                    setForm(prev => ({ ...prev, jenis_dokumen_id: selected?.value || '' }))
                  }
                  placeholder="-- Pilih Jenis Dokumen --"
                  isClearable
                />
              </div>
            </Form.Group>
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Keterangan</Form.Label>
              <span>:</span>
              <Form.Input
                type="text"
                className="flex-1"
                name="keterangan_dok"
                value={form.keterangan_dok || ''}
                onChange={inputHandler}
              />
            </Form.Group>
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">Tautan Dokumen (URL)</Form.Label>
              <span>:</span>
              <Form.Input
                type="url"
                className="flex-1"
                name="tautan_dok"
                value={form.tautan_dok || ''}
                onChange={inputHandler}
              />
            </Form.Group>
            <Form.Group className="flex items-baseline gap-3">
              <Form.Label className="min-w-[18rem]">File Dokumen</Form.Label>
              <span>:</span>
              <div className="block flex-1 space-y-2">
                <Form.Input
                  type="file"
                  className="flex-1"
                  name="file"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.txt"
                  onChange={inputHandler}
                />
                {form.file && typeof form.file === 'string' && /\.(pdf|png|jpg|jpeg)$/i.test(form.file) && (
                  <embed src={`${FILE_URL}/${form.file}`} className="w-full h-[256px]" />
                )}
              </div>
            </Form.Group>
          </Card.Body>
        </Card>
        <div className="flex gap-4 mt-4">
          <Button
            as="a"
            href={`${prefix + menu.url}/publikasi-karya/edit/${form.publikasi_id}`}
            variant="secondary"
            className="w-full h-12"
          >
            Batal
          </Button>
          <Button type="submit" variant="primary" className="w-full h-12">
            Konfirmasi
          </Button>
        </div>
      </Form>
    </Layout>
  )
}

export default DokumenEdit
