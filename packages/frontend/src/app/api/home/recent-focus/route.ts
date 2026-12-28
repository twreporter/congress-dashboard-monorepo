import { NextResponse } from 'next/server'
// fetcher
import fetchRecentFocus from '@/app/api/home/recent-focus/query'
// util
import logger from '@/utils/logger'
import responseHelper, {
  getCachedSuccessStatus,
} from '@/app/api/_core/response-helper'
// constant
import { HttpStatus } from '@/app/api/_core/constants'

export async function GET() {
  try {
    const { data, partial } = await fetchRecentFocus()
    return NextResponse.json(
      responseHelper.success(data),
      partial
        ? { headers: { 'Cache-Control': 'no-store' } }
        : getCachedSuccessStatus()
    )
  } catch (err) {
    logger.error({ errMsg: err }, 'failed to fetch home recent focus')
    return NextResponse.json(responseHelper.error(err as Error), {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      headers: { 'Cache-Control': 'no-store' },
    })
  }
}
