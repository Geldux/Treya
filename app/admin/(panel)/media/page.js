import { listMedia } from '@/app/admin/actions';
import { storageReady } from '@/lib/server/storage';
import MediaLibrary from '@/components/admin/MediaLibrary';
export default async function Media() {
  return <MediaLibrary initial={await listMedia()} blobReady={storageReady()} />;
}
