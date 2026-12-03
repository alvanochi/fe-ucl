import { useRouter } from 'next/router'
import PublikasiKaryaForm from '../../../../../modules/pelaksanaan-penelitian/publikasi-karya/PublikasiKaryaForm'

export default function PublikasiKaryaEditMahasiswa() {
  const router = useRouter()
  return <PublikasiKaryaForm mode="edit" publikasiId={router.isReady ? router.query.id : null} />
}
