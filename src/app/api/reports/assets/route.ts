import { withHandler } from "@/lib/api-handler"
import { successResponse } from "@/lib/api-response"
import { getAssetReport } from "@/features/reports/services/report.service"

export const GET = withHandler(async () => {
  const data = await getAssetReport()
  return successResponse(data)
})
