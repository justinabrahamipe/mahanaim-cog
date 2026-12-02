import { NextRequest, NextResponse } from 'next/server';
import { getImage } from '@/lib/magazine';
import { currentUser } from '@/lib/auth';

// Magazine images live in Postgres. An image row never changes (replacing a
// picture creates a new row), so published images are cached for a year.
// Images on drafts are only shown to signed-in editors and never cached publicly.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const imageId = Number(id);
  if (!Number.isInteger(imageId) || imageId <= 0) {
    return new NextResponse('Not found', { status: 404 });
  }

  const image = await getImage(imageId);
  if (!image) return new NextResponse('Not found', { status: 404 });
  if (!image.isPublic && !(await currentUser())) {
    return new NextResponse('Not found', { status: 404 });
  }

  return new NextResponse(new Uint8Array(image.bytes), {
    headers: {
      'Content-Type': image.mimeType,
      'Cache-Control': image.isPublic
        ? 'public, max-age=31536000, immutable'
        : 'private, no-store',
    },
  });
}
