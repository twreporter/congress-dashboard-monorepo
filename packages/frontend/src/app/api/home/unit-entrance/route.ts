import { NextResponse } from 'next/server'
// fetcher
import fetchUnitEntrance from '@/app/api/home/unit-entrance/query'
// util
import logger from '@/utils/logger'
import responseHelper, {
  getCachedSuccessStatus,
} from '@/app/api/_core/response-helper'
// constant
import { HttpStatus } from '@/app/api/_core/constants'

export async function GET() {
  try {
    const unitEntrance = await fetchUnitEntrance()
    return NextResponse.json(
      responseHelper.success(unitEntrance),
      getCachedSuccessStatus()
    )
  } catch (err) {
    logger.error({ errMsg: err }, 'failed to fetch home unit entrance')
    return NextResponse.json(responseHelper.error(err as Error), {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
    })
  }
}
