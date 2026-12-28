import { NextRequest, NextResponse } from 'next/server'
import logger from '@/utils/logger'
import { authenticatedUserId, parsePagination } from '../../_lib'
import {
  isSectionName,
  isSectionScope,
  listSection,
  type SectionScope,
} from '../../_section'

type Context = { params: Promise<{ section: string }> }

const errorResponse = (status: number, message: string) =>
  NextResponse.json({ status: 'error', message }, { status })

// Merging the institutions of one section reads `skip + take` rows of each, so
// how deep a page can go is bounded.
const MAX_SKIP = 1000

export async function GET(request: NextRequest, { params }: Context) {
  const section = (await params).section
  if (!isSectionName(section)) return errorResponse(400, 'Invalid section')

  const scope = request.nextUrl.searchParams.get('scope') ?? 'all'
  if (!isSectionScope(scope)) return errorResponse(400, 'Invalid scope')

  const pagination = parsePagination(request.nextUrl.searchParams)
  if ('error' in pagination) return errorResponse(400, pagination.error)
  if (pagination.skip > MAX_SKIP)
    return errorResponse(400, 'Invalid pagination')

  try {
    const { userId } = await authenticatedUserId(request)
    if (!userId) return errorResponse(401, 'Unauthorized')

    const data = await listSection(
      section,
      userId,
      scope as SectionScope,
      pagination
    )
    return NextResponse.json(
      { status: 'success', data },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (error) {
    logger.error({ err: error }, 'Failed to list following section')
    return errorResponse(502, 'Unable to load following')
  }
}
