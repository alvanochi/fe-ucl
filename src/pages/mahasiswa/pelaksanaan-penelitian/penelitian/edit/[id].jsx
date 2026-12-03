import { useRouter } from 'next/router'
import PenelitianForm from '../../../../../modules/pelaksanaan-penelitian/penelitian/PenelitianForm'

export default function PenelitianEditMahasiswa() {
  const router = useRouter()
  return (
    <PenelitianForm
      mode="edit"
      penelitianId={router.isReady ? router.query.id : null}
    />
  )
}
