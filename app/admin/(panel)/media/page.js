import { mediaConfigured } from '@/lib/server/media-store';
import { listMedia } from '@/app/admin/actions';
import MediaLibrary from '@/components/admin/MediaLibrary';
export default async function Media() {
  return <MediaLibrary initial={await listMedia()} blobReady={mediaConfigured()} />;
}
