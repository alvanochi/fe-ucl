import { useRouter } from 'next/router'
import HkiForm from '../../../../../modules/pelaksanaan-penelitian/hki/HkiForm'

export default function HkiEdit() {
  const router = useRouter()
  return <HkiForm mode="edit" hkiId={router.isReady ? router.query.id : null} />
}
